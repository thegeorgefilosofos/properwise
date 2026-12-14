// Οι πραγματικές οθόνες του reel «Τρία βήματα» (v13), σε φωτεινό θέμα, με δεδομένα επίδειξης.
//
//   E9_ROOT=<worktree του claude/e9-prota στο 6f41d8c> CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-06-tria-patimata/capture.mjs
//
// Δύο πάγκοι, κανένας δεν δεσμεύεται εδώ:
//   · E9_ROOT/.perf-bench/e9flow.html: ολόκληρο το app/dashboard/page.tsx του claude/e9-prota στο 6f41d8c (PR #682,
//     πρόχειρο, χωρίς καμία πρόσθετη αλλαγή), διπλός της βάσης, συνθετικό Ε9 τριών ακινήτων (e9Fixture.ts).
//     Χτίζεται με το build-e9flow.mjs του scratchpad. Πραγματικά πατήματα του Playwright στα κουμπιά.
//   · .perf-bench/mobile.html αυτού του κλαδιού (node scripts/perf-bench/build-mobile.mjs): Εισερχόμενα «Από το
//     myDATA» (MydataInbox, η σύνδεση myDATA ΕΡΧΕΤΑΙ: FEATURE_MIN_PLAN.mydata_sync), ιστορικό πληρωμών του
//     ενοικιαστή (PaymentBars) και η κάρτα «Για τον λογιστή» της Λογιστικής (MeetingPackCard, «Στείλε»).
// Τι αλλάζει στη λήψη σε σχέση με την οθόνη της εφαρμογής (γράφεται και στο plan.md):
//   · οι οδοί επίδειξης γίνονται αληθοφανείς (Διαμαντοπούλου, Ζαππείου, Σκουφά), όπως στη v12·
//   · στα Εισερχόμενα του myDATA κρύβονται η γραμμή-σύνοψη («… καταχωρήθηκαν αυτόματα …») και η προειδοποίηση
//     λήξης: η ταινία δεν υπόσχεται αυτόματη καταχώρηση·
//   · τα παραστατικά των Εισερχομένων κρύβονται (visibility) για τα καρέ «πριν φτάσουν»·
//   · η ανάγνωση του PDF τελειώνει στα READ_MS (ο πάγκος δεν διαβάζει πραγματικό αρχείο)· όλα τα άλλα σε πραγματικό χρόνο.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const E9_ROOT = process.env.E9_ROOT;
if (!E9_ROOT) throw new Error('Δώσε E9_ROOT');
const out = join(here, 'work/shots');
mkdirSync(out, { recursive: true });
const DSF = 4, VW = 390, VH = 844;
const STREETS = [['Οδός Παραδείγματος', 'Διαμαντοπούλου'], ['Διαμέρισμα Παραδείγματος', 'Διαμέρισμα Διαμαντοπούλου'], ['Παραδείγματος', 'Διαμαντοπούλου']];
const boxes = { vw: VW, vh: VH, dsf: DSF, dsfE9: 8 };
// v15: χωρίς ράστερ με κάρτα γραφικών και χωρίς μερικό ράστερ: σε dsf 8 η σκιά του σήματος ελέγχου (στρώμα που κλιμακώνεται
// με κίνηση) έβγαινε σε πλακίδια με ορατές ραφές.
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-dev-shm-usage', '--disable-gpu', '--disable-gpu-rasterization', '--disable-partial-raster'] });
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
const shot = async (p, name) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(350); await p.screenshot({ path: join(out, name + '.png') }); console.log('·', name); };
const streets = (p) => p.evaluate((pairs) => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) { let s = n.textContent; for (const [a, c] of pairs) s = s.split(a).join(c); if (s !== n.textContent) n.textContent = s; }
}, STREETS);

// ── 1. Η πρώτη είσοδος από το Ε9 (E9Onboard, claude/e9-prota 6f41d8c, χωρίς patch) ─────────
// v14: ΚΙΝΗΣΗ, ΟΧΙ ΜΟΝΟ ΣΤΙΓΜΙΟΤΥΠΑ. Οι χρονομετρητές της εφαρμογής (τσεκ ανά TICK_MS, μετάβαση μετά από ADVANCE_MS,
// «Έτοιμα.» για DONE_MS) τρέχουν σε ψεύτικο ρολόι (Playwright clock) και οι κινήσεις CSS (ελατήριο της επιλογής, τσεκ,
// σύρσιμο του επόμενου ακινήτου, σήμα ελέγχου) παγώνουν με το Web Animations API και τοποθετούνται στον ίδιο εικονικό χρόνο.
// Κάθε καρέ της ακολουθίας είναι η εφαρμογή στο ακριβές t = k/30″ από την ενέργεια, στην πραγματική της ταχύτητα.
// Μόνη επέμβαση: η ανάγνωση του PDF (πάγκος) τελειώνει όταν το πούμε (READ_MS), αφού ο πάγκος δεν διαβάζει πραγματικό PDF.
async function e9pass(DSF9, LO) {
  const FPS = 30, READ_MS = 560;
  const dir = join(E9_ROOT, '.perf-bench');
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
  const server = createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = join(dir, url === '/' ? 'e9flow.html' : url);
    if (!file.startsWith(dir) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  // v15: η ροή του Ε9 σε dsf 8 (3120 px πλάτος): η ταινία πλησιάζει την οθόνη ως 2× και τα γράμματα μένουν καθαρά.
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF9, locale: 'el-GR', hasTouch: true, isMobile: true });
  await ctx.clock.install({ time: new Date('2026-11-24T10:00:00+02:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.error('pageerror', e.message));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.goto(`http://127.0.0.1:${server.address().port}/e9flow.html?rows=3`);
  const pick = p.getByRole('button', { name: 'Διάλεξε PDF ή φωτογραφία' }).first();
  for (let i = 0; i < 100 && !(await pick.isVisible().catch(() => false)); i++) { await ctx.clock.runFor(100); await p.waitForTimeout(50); }
  await p.evaluate(() => document.fonts.ready);
  // Το ρολόι σταματά εδώ: από τώρα προχωρά ΜΟΝΟ με το runFor (αλλιώς τρέχει σε πραγματικό χρόνο όσο βγαίνουν οι λήψεις).
  await ctx.clock.pauseAt(new Date('2026-11-24T10:05:00+02:00'));
  // Ο εικονικός χρόνος της σελίδας και οι κινήσεις CSS πάνω του.
  await p.evaluate(() => { window.__vt = 0; window.__an = new Map(); });
  const sync = () => p.evaluate(() => {
    for (const a of document.getAnimations()) {
      if (!window.__an.has(a)) window.__an.set(a, window.__vt);
      a.pause(); a.currentTime = window.__vt - window.__an.get(a);
    }
  });
  let vt = 0;
  const step = async (ms) => {
    const to = vt + ms; const n = Math.round(to) - Math.round(vt); vt = to;
    if (n > 0) await ctx.clock.runFor(n);
    await p.evaluate((v) => { window.__vt = v; }, Math.round(vt));
    await p.waitForTimeout(25);   // ό,τι προγραμμάτισε το React (MessageChannel, όχι ψεύτικο) γράφεται στο DOM
    await sync();
  };
  const frame = async (name) => {
    await sync();
    if (LO && !/^e9-(done|read|welcome)/.test(name)) return;   // το δεύτερο πέρασμα: καλωσόρισμα, ανάγνωση, «Έτοιμα.»
    await p.waitForTimeout(40); await p.screenshot({ path: join(out, (LO ? 'lo-' : '') + name + '.png') });
  };
  // Μια ακολουθία: η ενέργεια στο t = 0, μετά N καρέ στα 30 fps. `at` = ενέργειες σε συγκεκριμένα ms της ακολουθίας.
  const seq = async (name, ms, act, at = {}) => {
    const n = Math.round(ms * FPS / 1000);
    if (act) { await act(); await p.waitForTimeout(25); }
    await sync();
    for (let k = 0; k < n; k++) {
      await frame(`${name}-${String(k).padStart(3, '0')}`);
      const t0 = (k * 1000) / FPS, t1 = ((k + 1) * 1000) / FPS;
      for (const [ms2, fn] of Object.entries(at)) if (+ms2 >= t0 && +ms2 < t1) { await step(+ms2 - t0); await fn(); await p.waitForTimeout(25); await step(t1 - +ms2); continue; }
      if (!Object.keys(at).some((m) => +m >= t0 && +m < t1)) await step(1000 / FPS);
    }
    boxes.seq[name] = n;
    console.log('·', name, n, 'καρέ');
  };
  boxes.seq = {};
  await step(0);
  boxes.upload = await box(pick);
  await frame('e9-welcome');
  // Ανέβασμα → ανάγνωση (το αρχείο, η μπάρα) → τσεκ → το πρώτο ακίνητο σέρνεται μέσα.
  await seq('e9-read', 2300, () => p.locator('input[type=file]').first().setInputFiles({ name: 'E9_2026.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 bench '.repeat(5000)) }),
    { [READ_MS]: () => p.evaluate(() => window.__releaseRead()) });
  const tile = (name) => p.locator('.e9o-opt', { hasText: name }).first();
  boxes.picks = [];
  // v15: το περιεχόμενο της επιλογής (τίτλος ακινήτου ως πλακίδια), για το πλησίασμα της κάμερας.
  const union = (sel) => p.evaluate((sel) => { const rs = sel.map((q) => document.querySelector(q)).filter(Boolean).map((e) => e.getBoundingClientRect());
    const x0 = Math.min(...rs.map((r) => r.left)), y0 = Math.min(...rs.map((r) => r.top)), x1 = Math.max(...rs.map((r) => r.right)), y1 = Math.max(...rs.map((r) => r.bottom));
    return [Math.round(x0), Math.round(y0), Math.round(x1 - x0), Math.round(y1 - y0)]; }, sel);
  boxes.choiceBox = await union(['.e9o h1, .e9o h2', '.e9o-grid']);
  // Ένα ακίνητο τη φορά: πάτημα → ελατήριο και τσεκ → μόνο του στο επόμενο (ADVANCE_MS) → το επόμενο σέρνεται μέσα.
  for (const [i, name] of [[0, 'Το νοικιάζω'], [1, 'Airbnb'], [2, 'Μένω εγώ']]) {
    boxes.picks.push(await box(tile(name)));
    await seq(`e9-pick${i + 1}`, i < 2 ? 900 : 760, () => tile(name).click());
  }
  const go = p.getByRole('button', { name: 'Συνέχεια' });
  boxes.go = await box(go);
  // «Συνέχεια» → καταχώρηση → «Έτοιμα.» (σήμα ελέγχου, δαχτυλίδι, τίτλος, οι καταστάσεις σε chips).
  await seq('e9-done', 1500, () => go.click());
  boxes.doneBox = await union(['.e9o-check', '.e9o-done-t', '.e9o-chips']);
  // Τα κομμάτια με γράμματα και το σήμα ελέγχου, για τη μάσκα της σύνθεσης (πιο κάτω).
  boxes.doneSharp = await p.evaluate(() => {
    const q = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
    return { check: q(document.querySelector('.e9o-check')), text: [q(document.querySelector('.e9o-done-t')), ...[...document.querySelectorAll('.e9o-chip')].map(q)] };
  });
  await ctx.close();
  server.close();
}
// v15: ΔΥΟ ΠΕΡΑΣΜΑΤΑ ΓΙΑ ΤΟ «Έτοιμα.». Σε dsf 6 και 8 το Chromium (Skia) αποδίδει τη μεγάλη θολή σκιά του σήματος ελέγχου σε
// πλακίδια με ορατές ραφές· σε dsf 4 όχι (μετρημένο: chk-4/6/8 στο scratchpad reel-v15). Το πρώτο πέρασμα (dsf 8) δίνει καθαρά
// γράμματα για το πλησίασμα της κάμερας, το δεύτερο (dsf 4, η ίδια ντετερμινιστική ροή) την ίδια σκιά χωρίς ραφές. Η σύνθεση
// κρατά από το dsf 8 μόνο το σήμα ελέγχου (κύκλος), τον τίτλο και τα chips και από το dsf 4, μεγεθυσμένο ×2, όλα τα άλλα.
await e9pass(boxes.dsfE9, false);
await e9pass(4, true);
{
  const K = boxes.dsfE9, Wd = VW * K, Hd = VH * K, F = 4 * K;   // απαλή άκρη 2 px της εφαρμογής (θόλωμα F/2)
  const { check: [cx, cy, cw, ch], text } = boxes.doneSharp;
  const mp = await b.newPage({ viewport: { width: Wd, height: Hd }, deviceScaleFactor: 1 });
  await mp.setContent(`<body style="margin:0;background:#000"><canvas id="c" width="${Wd}" height="${Hd}"></canvas></body>`);
  await mp.evaluate(({ K, F, cx, cy, cw, ch, text }) => {
    const g = document.getElementById('c').getContext('2d');
    g.filter = `blur(${F / 2}px)`; g.fillStyle = '#fff';
    g.beginPath(); g.arc((cx + cw / 2) * K, (cy + ch / 2) * K, (cw / 2 + 2) * K, 0, 2 * Math.PI); g.fill();
    // Ο τίτλος: η πάνω άκρη σφιχτή (τα γράμματα αρχίζουν ~6 px κάτω από το κουτί), ώστε η σκιά του σήματος να μένει στο dsf 4.
    text.forEach(([x, y, w, h], i) => g.fillRect((x - 10) * K, (y + (i ? -8 : 3)) * K, (w + 20) * K, (h + (i ? 16 : 8)) * K));
  }, { K, F, cx, cy, cw, ch, text });
  const mask = join(out, 'done-mask.png');
  await mp.screenshot({ path: mask }); await mp.close();
  const { spawnSync } = await import('node:child_process');
  for (let k = 0; k < boxes.seq['e9-done']; k++) {
    const n = String(k).padStart(3, '0'), hi = join(out, `e9-done-${n}.png`), lo = join(out, `lo-e9-done-${n}.png`);
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', lo, '-i', hi, '-i', mask, '-filter_complex',
      `[0]scale=${Wd}:${Hd}:flags=lanczos,format=gbrp[a];[1]format=gbrp[b];[2]scale=${Wd}:${Hd},format=gbrp[mm];[a][b][mm]maskedmerge,format=rgb24`, hi + '.tmp.png'], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('σύνθεση ' + n);
    spawnSync('mv', [hi + '.tmp.png', hi]);
  }
  console.log('· σύνθεση «Έτοιμα.»', boxes.seq['e9-done'], 'καρέ');
  // Καλωσόρισμα και ανάγνωση: η κάμερα δεν τα πλησιάζει, οπότε μένουν ολόκληρα από το dsf 4 (η σκιά του σήματος της
  // πρώτης οθόνης έβγαζε τις ίδιες ραφές σε dsf 8).
  const { readdirSync, renameSync } = await import('node:fs');
  for (const f of readdirSync(out)) if (/^lo-e9-(read|welcome)/.test(f)) renameSync(join(out, f), join(out, f.slice(3)));
  boxes.lo = ['e9-welcome', 'e9-read'];
}

// ── 2. Πάγκος κινητού αυτού του κλαδιού ───────────────────────────────────────
async function open(scene) {
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, colorScheme: 'light' });
  await ctx.clock.setFixedTime(new Date('2026-11-23T09:41:00+02:00'));
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(join(root, '.perf-bench/mobile.html')).href + `?c=${scene}&n=6`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
  await p.waitForTimeout(1500);
  await streets(p);
  return { p, ctx };
}
// Το μικρότερο στοιχείο που περιέχει το κείμενο (το κείμενο μπορεί να είναι σε πολλούς κόμβους).
const own = (p, text) => p.evaluateHandle((text) => { const all = [...document.querySelectorAll('body *')].filter((e) => e.textContent.includes(text)); const el = all.find((e) => ![...e.children].some((c) => c.textContent.includes(text))); if (!el) throw new Error('δεν βρέθηκε: ' + text); return el; }, text);
const hideSel = (p) => p.evaluate(() => { if (!document.getElementById('film-hide')) { const s = document.createElement('style'); s.id = 'film-hide'; s.textContent = '[data-film-hide]{visibility:hidden!important}'; document.head.appendChild(s); } });

// Εισερχόμενα «Από το myDATA»: τα παραστατικά φτάνουν ένα ένα.
{
  const { p, ctx } = await open('mydataInbox');
  for (const t of ['για έλεγχο', 'σβήνει μέσα σε']) {
    const h = await own(p, t);
    await h.evaluate((el) => { let e = el; while (e.parentElement && e.parentElement.children.length === 1) e = e.parentElement; e.style.display = 'none'; });
  }
  await p.waitForTimeout(200);
  const first = await own(p, 'ΔΕΗ');
  const docs = await first.evaluateHandle((el) => { let e = el; while (e.parentElement && e.getBoundingClientRect().height < 200) e = e.parentElement; return [...e.parentElement.children].filter((c) => c.getBoundingClientRect().height > 40); });
  const n = await docs.evaluate((a) => a.length);
  await hideSel(p);
  boxes.inbox = [];
  for (let k = 0; k <= Math.min(n, 3); k++) {
    await docs.evaluate((a, k) => a.forEach((el, i) => { if (i < k) el.removeAttribute('data-film-hide'); else el.setAttribute('data-film-hide', ''); }), k);
    await shot(p, `my-${k}`);
  }
  boxes.inbox = await docs.evaluate((a) => a.slice(0, 3).map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));
  await ctx.close();
}

// Το ιστορικό πληρωμών του ενοικιαστή (PaymentBars): το γράφημα 12 μηνών.
{
  const { p, ctx } = await open('tenant');
  await p.getByText('Λεπτομέρειες').first().click(); await p.waitForTimeout(1200);
  await p.getByText('Επισκόπηση', { exact: true }).first().click(); await p.waitForTimeout(1200);
  const h = p.getByText('Ιστορικό πληρωμών', { exact: false }).first();
  await h.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await p.evaluate(() => { const s = [...document.querySelectorAll('*')].find((e) => e.scrollTop > 0); if (s) s.scrollTop -= 120; });
  await p.waitForTimeout(400);
  await streets(p);
  await shot(p, 'chart');
  await ctx.close();
}

// Η κάρτα «Για τον λογιστή» της Λογιστικής και το «Στείλε».
{
  const { p, ctx } = await open('accounting');
  const send = p.getByRole('button', { name: 'Στείλε', exact: true }).first();
  await send.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(400);
  boxes.send = await box(send);
  await shot(p, 'acc-0');
  await send.click();
  await p.waitForTimeout(2500);
  await shot(p, 'acc-1');
  await ctx.close();
}

writeFileSync(join(out, 'boxes.json'), JSON.stringify(boxes, null, 1));
console.log(JSON.stringify(boxes));
await b.close();
