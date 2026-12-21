// Αντίγραφο του capkit.mjs του 2026-12-19-teleutaio-savvato, για ΦΟΡΗΤΟ: οθόνη 1280×800, χωρίς αφή, ρολόι 22/12/2026
// (ίδιο με το BENCH_NOW του πάγκου). Το `url` ανοίγει σελίδα του διακομιστή ανάπτυξης αντί για σκηνή του πάγκου.
//
// Οι οθόνες είναι ο πάγκος κινητού του κλαδιού (`.perf-bench/mobile.html`, scripts/perf-bench/build-mobile.mjs) σε
// φωτεινό θέμα, με τα δεδομένα επίδειξης του πάγκου. Κάθε λήψη είναι η εφαρμογή στο ακριβές t από ένα πάτημα:
//   · οι χρονομετρητές της σελίδας τρέχουν σε ψεύτικο ρολόι (Playwright clock) και προχωρούν μόνο με το `step`·
//   · οι κινήσεις και οι μεταβάσεις CSS παγώνουν (Web Animations API) και τοποθετούνται στον ίδιο εικονικό χρόνο.
// Ετσι μια ακολουθία καρέ δείχνει την κίνηση της ίδιας της εφαρμογής, στην ταχύτητά της, χωρίς τρεμόπαιγμα.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Η οθόνη του φορητού στην ταινία: 1280×800 (16:10).
// Η σελίδα μέσα στο παράθυρο του φυλλομετρητή: 1440×830. Η γραμμή καρτελών και διεύθυνσης (70) τη συμπληρώνει
// σε οθόνη 1440×900 (16:10, η προεπιλογή ενός φορητού 13″).
export const VW = 1440, VH = 830, FPS = 30;

/** Ονόματα υπαρκτών εταιρειών στα δεδομένα του πάγκου: στην ταινία μπαίνουν ουδέτερα (κανένα σήμα τρίτου). */
export const NEUTRAL = [
  ['Τράπεζα Πειραιώς', 'στεγαστικό'], ['Eurobank', 'ανακαίνιση'], ['ΕΥΔΑΠ', 'Πάροχος Νερού'], ['ΔΕΗ', 'Πάροχος Ενέργειας'],
];

export async function launch() {
  return chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-dev-shm-usage', '--disable-gpu', '--disable-partial-raster'] });
}

/** Μια σκηνή του πάγκου σε τηλέφωνο VW×VH, με ψεύτικο ρολόι σταματημένο μετά τη φόρτωση. */
export async function scene(b, root, name, out, { dsf = 2, q = '', url = null } = {}) {
  mkdirSync(out, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: dsf, colorScheme: 'light', locale: 'el-GR', isMobile: false, hasTouch: false });
  await ctx.clock.install({ time: new Date('2026-12-22T10:00:00+02:00') });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.error('pageerror', name, e.message));
  await p.goto(url ?? pathToFileURL(join(root, '.perf-bench/mobile.html')).href + `?c=${name}${q}`);
  for (let i = 0; i < 30; i++) { await ctx.clock.runFor(100); await p.waitForTimeout(40); }
  await p.evaluate(() => document.fonts.ready);
  await ctx.clock.pauseAt(new Date('2026-12-22T10:05:00+02:00'));
  await p.evaluate(() => { window.__vt = 0; window.__an = new Map(); });
  let vt = 0;
  const sync = () => p.evaluate(() => {
    for (const a of document.getAnimations()) {
      if (!window.__an.has(a)) window.__an.set(a, window.__vt);
      a.pause(); a.currentTime = window.__vt - window.__an.get(a);
    }
  });
  const step = async (ms) => {
    const to = vt + ms; const n = Math.round(to) - Math.round(vt); vt = to;
    if (n > 0) await ctx.clock.runFor(n);
    await p.evaluate((v) => { window.__vt = v; }, Math.round(vt));
    await p.waitForTimeout(25);
    await sync();
  };
  // Ολες οι κινήσεις που υπάρχουν ήδη: τέλος τους (η σκηνή φορτώθηκε, ό,τι έπαιζε έχει τελειώσει).
  await p.evaluate(() => { for (const a of document.getAnimations()) { try { a.finish(); } catch { /* άπειρη */ a.cancel(); } } });
  let prev = null, prevName = null;
  const S = {
    p, ctx, step, sync,
    /** Κείμενο: ουδέτερα ονόματα αντί για υπαρκτές εταιρείες. */
    async neutral(pairs = NEUTRAL) {
      await p.evaluate((pairs) => {
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n; while ((n = w.nextNode())) { let s = n.textContent; for (const [a, c] of pairs) s = s.split(a).join(c); if (s !== n.textContent) n.textContent = s; }
        for (const el of document.querySelectorAll('[aria-label]')) { let s = el.getAttribute('aria-label'); for (const [a, c] of pairs) s = s.split(a).join(c); el.setAttribute('aria-label', s); }
      }, pairs);
    },
    /** Το κουτί ενός στοιχείου στη θύρα προβολής, σε CSS px. */
    async box(loc) { return loc.evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }); },
    /** Ενα καρέ. Ιδιο με το προηγούμενο → το ίδιο αρχείο (η ταινία φορτώνει λιγότερα). */
    async shot(nm) {
      await sync(); await p.waitForTimeout(30);
      const buf = await p.screenshot();
      if (prev && buf.equals(prev)) return prevName;
      writeFileSync(join(out, nm + '.png'), buf); prev = buf; prevName = nm; return nm;
    },
    /** Πάτημα (ή άλλη ενέργεια) στο t = 0 και `ms` καρέ στα 30 fps. Επιστρέφει το αρχείο κάθε καρέ. */
    async seq(nm, ms, act) {
      const n = Math.round(ms * FPS / 1000), files = [];
      if (act) { await act(); await p.waitForTimeout(30); }
      await sync();
      for (let k = 0; k < n; k++) { files.push(await S.shot(`${nm}-${String(k).padStart(3, '0')}`)); await step(1000 / FPS); }
      console.log('·', nm, n, 'καρέ,', new Set(files).size, 'διαφορετικά');
      return files;
    },
    async close() { await ctx.close(); },
  };
  return S;
}

/** Κρύβει το μικρότερο κοντέινερ που κρατά μόνο αυτό το κείμενο. */
export async function hideText(p, text) {
  await p.evaluate((text) => {
    const all = [...document.querySelectorAll('body *')].filter((e) => e.textContent.includes(text));
    const el = all.find((e) => ![...e.children].some((c) => c.textContent.includes(text)));
    if (!el) throw new Error('δεν βρέθηκε: ' + text);
    let e = el; while (e.parentElement && e.parentElement.children.length === 1) e = e.parentElement;
    e.style.display = 'none';
  }, text);
}
