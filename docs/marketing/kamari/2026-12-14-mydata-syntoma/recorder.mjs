// v3: ο καταγραφέας μιας συνεχούς διαδρομής μέσα στην εφαρμογή, καρέ καρέ στα 60 fps.
//
// Οι σελίδες είναι οι πάγκοι του κλαδιού (.perf-bench): η πραγματική σελίδα σύνδεσης (login.html, build-login.mjs),
// ολόκληρος ο πίνακας (klik.html, scripts/perf-bench/build-klik.mjs) και ο πάγκος κινητού (mobile.html). Δεδομένα
// επίδειξης, κανένας λογαριασμός, κανένα διαπιστευτήριο. Κάθε σελίδα έχει δικό της ψεύτικο ρολόι (Playwright clock)
// και οι κινήσεις CSS της παγώνουν και τοποθετούνται στον εικονικό χρόνο: κάθε καρέ είναι η εφαρμογή στο ακριβές t.
// Η κύλιση είναι πραγματική (scrollTop του κοντέινερ της σελίδας), με ομαλή επιτάχυνση, ένα ακέραιο px ανά καρέ.
//
// Έξοδος: work/shots/*.png και work/journey.json = { fps, frames: [αρχείο ανά καρέ], marks: [{ f, name, box? }] }.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

export const VW = 390, VH = 844;
/** Ονόματα υπαρκτών εταιρειών στα δεδομένα του πάγκου: στην ταινία μπαίνουν ουδέτερα. */
// v4.1: το όνομα του ακινήτου του πάγκου («Ακίνητο 1») γίνεται ρεαλιστική περιοχή, χωρίς οδό και αριθμό.
export const NEUTRAL = [['Ακίνητο 1', 'Διαμέρισμα Παγκράτι'], ['Τράπεζα Πειραιώς', 'στεγαστικό'], ['Eurobank', 'ανακαίνιση'], ['ΕΥΔΑΠ', 'Πάροχος Νερού'], ['ΔΕΗ', 'Πάροχος Ενέργειας']];

/** Λέξεις σφάλματος, χωρίς σύνδεση ή προειδοποίησης που δεν πρέπει να φανούν σε κανένα καρέ. */
/** Λέξεις εκπρόθεσμης κατάστασης (v4.4). */
export const HOT = /έληξε|εκπρόθεσμ|ληξιπρόθεσμ|καθυστέρ/;
export const BAD = /δεν έγινε|διαδίκτυο|σφάλμα|δοκίμασε ξανά|απέτυχε|χωρίς σύνδεση|εκτός σύνδεσης|κάτι πήγε στραβά|offline|error/;

export async function recorder({ root, out, fps = 60, dsf = 2 }) {
  mkdirSync(out, { recursive: true });
  const dir = join(root, '.perf-bench');
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
  const server = createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]); const f = join(dir, u);
    if (!f.startsWith(dir) || !existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); createReadStream(f).pipe(r);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-dev-shm-usage', '--disable-gpu', '--disable-partial-raster'] });
  const frames = [], marks = [], alerts = [];
  let cur = null, prev = null, prevName = null, n = 0;
  const DT = 1000 / fps;

  async function open(path) {
    const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: dsf, colorScheme: 'light', locale: 'el-GR', isMobile: true, hasTouch: true });
    await ctx.clock.install({ time: new Date('2026-12-14T10:00:00+02:00') });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.error('pageerror', path, e.message));
    // v4.2: κανένα αίτημα δεν βγαίνει από τον υπολογιστή· ό,τι δεν είναι ο τοπικός διακομιστής ή /api/ απαντά «εντάξει»,
    // ώστε καμία οθόνη να μη δείξει σφάλμα δικτύου.
    await p.route('**/*', (r) => { const u = new URL(r.request().url());
      if (u.origin === new URL(base).origin && !u.pathname.startsWith('/api/')) return r.continue();
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
    await p.goto(base + path);
    for (let i = 0; i < 40; i++) { await ctx.clock.runFor(100); await p.waitForTimeout(40); }
    await p.evaluate(() => document.fonts.ready);
    await ctx.clock.pauseAt(new Date('2026-12-14T10:05:00+02:00'));
    await p.evaluate(() => { window.__vt = 0; window.__an = new Map(); for (const a of document.getAnimations()) { try { a.finish(); } catch { a.cancel(); } } });
    const pg = { p, ctx, vt: 0 };
    pg.sync = () => p.evaluate(() => { for (const a of document.getAnimations()) { if (!window.__an.has(a)) window.__an.set(a, window.__vt); a.pause(); a.currentTime = window.__vt - window.__an.get(a); } });
    pg.neutral = () => p.evaluate((pairs) => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let t; while ((t = w.nextNode())) { let s = t.textContent; for (const [a, c] of pairs) s = s.split(a).join(c); if (s !== t.textContent) t.textContent = s; }
    }, NEUTRAL);
    return pg;
  }
  const switchTo = (pg, name) => { cur = pg; marks.push({ f: n, name: 'page:' + name }); };
  async function advance(ms) {
    const to = cur.vt + ms, k = Math.round(to) - Math.round(cur.vt); cur.vt = to;
    if (k > 0) await cur.ctx.clock.runFor(k);
    await cur.p.evaluate((v) => { window.__vt = v; }, Math.round(cur.vt));
    await cur.p.waitForTimeout(12);
    await cur.sync();
  }
  async function frame() {
    await cur.neutral(); await cur.sync();
    const buf = await cur.p.screenshot({ caret: 'hide' });
    let name;
    if (prev && buf.equals(prev)) name = prevName;
    else {
      name = 'f' + String(n).padStart(5, '0'); writeFileSync(join(out, name + '.png'), buf); prev = buf; prevName = name;
      // v4.2: κάθε νέο καρέ ελέγχεται για μήνυμα σφάλματος, ειδοποίηση ή αναδυόμενο (role=alert/status) που φαίνεται.
      const bad = await cur.p.evaluate((re) => { const R = new RegExp(re, 'i'); const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
        const hits = [...document.querySelectorAll('[role=alert]')].filter((e) => vis(e) && e.textContent.trim()).map((e) => 'ρόλος: ' + e.textContent.trim().slice(0, 80));
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
        while ((t = w.nextNode())) if (R.test(t.textContent) && t.parentElement && vis(t.parentElement)) hits.push('κείμενο: ' + t.textContent.trim().slice(0, 80));
        return hits; }, BAD.source);
      // v4.4: καμία κόκκινη ή πορτοκαλί κατάσταση (σήμα, λωρίδα, τελεία, κείμενο) σε κανένα ορατό στοιχείο.
      const hot = await cur.p.evaluate((re) => { const R = new RegExp(re, 'i'); const out = [];
        const rgb = (c) => { let m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c); if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
          m = /color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?/.exec(c); if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]]; return null; };
        const warm = (c) => { const v = rgb(c); if (!v || v[3] < 0.05) return false; const [r, g, b] = v, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          if (mx - mn < 40 || mx !== r) return false; const h = 60 * (((g - b) / (mx - mn)) % 6); const hh = h < 0 ? h + 360 : h; return hh < 50 || hh > 335; };
        for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight)) continue;
          const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
          if (e.closest('[data-google],.google-btn') || /Google/.test(e.closest('button')?.textContent || '')) continue;
          const own = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
          const hits = [own && warm(cs.color) ? 'χρώμα' : '', warm(cs.backgroundColor) ? 'φόντο' : '', ['Left', 'Top', 'Right', 'Bottom'].some((k) => parseFloat(cs['border' + k + 'Width']) > 0 && warm(cs['border' + k + 'Color'])) ? 'περίγραμμα' : '',
            e instanceof SVGElement && warm(cs.fill) && cs.fill !== 'none' ? 'γέμισμα' : ''].filter(Boolean);
          if (hits.length) out.push(hits.join('+') + ': ' + (e.textContent.trim().slice(0, 40) || e.tagName.toLowerCase()));
          if (own && R.test(e.textContent)) out.push('λέξη: ' + e.textContent.trim().slice(0, 40)); }
        return [...new Set(out)]; }, HOT.source);
      if (hot.length) bad.push(...hot.map((h) => 'θερμό ' + h));
      if (bad.length) { alerts.push({ f: n, bad }); console.error('⚠ καρέ', n, bad.join(' | ')); }
    }
    frames.push(name); n++;
    await advance(DT);
  }
  const hold = async (ms) => { for (let i = 0, k = Math.round(ms / DT); i < k; i++) await frame(); };
  const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
  const mark = async (name, loc) => { marks.push({ f: n, name, box: loc ? await box(loc) : undefined }); };
  /** Πάτημα: σημάδι με το κουτί τη στιγμή του πατήματος, το πάτημα, μετά `after` ms καρέ. */
  async function tap(loc, name, after = 400) { await loc.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {}); await mark('tap:' + name, loc); await loc.click(); await cur.p.waitForTimeout(30); await hold(after); }
  /** Πληκτρολόγηση χαρακτήρα χαρακτήρα, `per` ms ο καθένας. */
  async function type(text, per = 85) { for (const ch of text) { marks.push({ f: n, name: 'key' }); await cur.p.keyboard.type(ch); await cur.p.waitForTimeout(10); await hold(per); } }
  /** Πραγματική κύλιση του κοντέινερ ώστε το στοιχείο να φτάσει στο y (CSS px της θύρας), με ομαλή επιτάχυνση. */
  async function scrollTo(loc, y, ms) {
    await loc.evaluate((el) => { let e = el; while (e && !(e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; window.__sc = e || document.scrollingElement; });
    const from = await cur.p.evaluate(() => window.__sc.scrollTop);
    const dy = (await box(loc))[1] - y, k = Math.round(ms / DT);
    const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    for (let i = 1; i <= k; i++) { await cur.p.evaluate((v) => { window.__sc.scrollTop = v; }, Math.round(from + dy * ease(i / k))); await frame(); }
  }
  async function done(file) {
    // Η ώρα της γραμμής κατάστασης: το ρολόι της σελίδας (Playwright clock), όχι γραμμένη με το χέρι.
    const clock = await cur.p.evaluate(() => new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Athens' }));
    writeFileSync(file, JSON.stringify({ fps, vw: VW, vh: VH, clock, frames, marks, alerts }, null, 1));
    await browser.close(); server.close();
    console.log(`✓ ${frames.length} καρέ (${(frames.length / fps).toFixed(2)}″), ${new Set(frames).size} διαφορετικά, ${marks.length} σημάδια`);
  }
  return { open, switchTo, frame, hold, tap, type, scrollTo, mark, done, get page() { return cur.p; }, get n() { return n; } };
}
