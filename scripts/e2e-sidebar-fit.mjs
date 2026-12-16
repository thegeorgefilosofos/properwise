#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΛΑΪΝΗ ΜΠΑΡΑ ΧΩΡΑ ΣΤΗΝ ΟΘΟΝΗ, Η ΕΠΙΣΚΟΠΗΣΗ ΕΧΕΙ ΕΝΑ ΓΡΑΦΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (ιδιοκτήτης, 16/12/2026). Στον υπολογιστή η πλαϊνή μπάρα
// κυλούσε: στα 1280×720 το μενού ήταν 735 ψηλό σε 720, με «δείξε όλες» ακόμη
// περισσότερο. Ο λογαριασμός στο κάτω μέρος έφευγε από την οθόνη.
//
// ΤΙ ΕΛΕΓΧΕΙ. Ο πάγκος των κλικ (scripts/perf-bench/klik.tsx) αποδίδει ολόκληρο
// το app/dashboard/page.tsx. Σε κάθε μέγεθος υπολογιστή, με το μενού όπως
// ανοίγει και με «Όλες οι καρτέλες»:
//   1. η `.app-sidebar` δεν κυλά (scrollHeight <= clientHeight) και κάθε γραμμή
//      της είναι μέσα στην οθόνη·
//   2. η Επισκόπηση έχει ΕΝΑ γράφημα πρόβλεψης (`[data-chart="forecast"]`).
//
// Τρέχει στο CI με το `npm run e2e:rendered` (βήμα «Rendered checks»).
// Κάτω από τα 1025 η μπάρα γίνεται συρτάρι (globals.css, max-width: 1024).
// ═══════════════════════════════════════════════════════════════════════════
import { chromePath } from './lib/chrome.mjs';
import { chromium } from 'playwright-core';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
if (!process.env.NO_BUILD) execSync('node scripts/perf-bench/build-klik.mjs', { cwd: root, stdio: 'inherit' });

const dir = join(root, '.perf-bench');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = join(dir, url === '/' ? 'klik.html' : url);
  if (!file.startsWith(dir) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/klik.html?dpa=accepted`;

const SIZES = [[1025, 700], [1280, 720], [1440, 800], [1366, 768], [1536, 864], [1920, 1080]];
const browser = await chromium.launch({ executablePath: chromePath() });
const fails = [];
for (const mode of ['light', 'dark']) {
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'el-GR', colorScheme: mode });
    const page = await ctx.newPage();
    const dupKeys = [];
    page.on('console', msg => { if (/same key/i.test(msg.text())) dupKeys.push(msg.text().slice(0, 160)); });
    await page.goto(BASE);
    await page.getByText('Εκκρεμότητες', { exact: true }).first().waitFor({ timeout: 20000 });
    await page.evaluate(m => { document.documentElement.dataset.mode = m; }, mode);
    await page.waitForTimeout(600);
    const measure = () => page.evaluate(() => {
      const sb = document.querySelector('.app-sidebar');
      const rows = [...sb.querySelectorAll('.sidebar-item, .user-row, .quick-add-btn')]
        .filter(e => e.offsetParent !== null)
        .map(e => ({ t: (e.textContent || '').trim(), bottom: Math.round(e.getBoundingClientRect().bottom) }));
      return { sh: sb.scrollHeight, ch: sb.clientHeight, vh: innerHeight, out: rows.filter(r => r.bottom > innerHeight).map(r => r.t), n: rows.length,
        charts: document.querySelectorAll('[data-chart="forecast"]').length };
    });
    for (const state of ['μενού', 'όλες οι καρτέλες']) {
      if (state !== 'μενού') {
        const all = page.locator('.app-sidebar').getByRole('button', { name: /Όλες οι καρτέλες/ });
        if (!(await all.count())) continue;
        await all.first().click();
        await page.waitForTimeout(300);
      }
      const m = await measure();
      const tag = `${w}×${h} ${mode}, ${state}`;
      const ok = m.sh <= m.ch && m.out.length === 0;
      console.log(`  ${ok ? '✓' : '✗'} ${tag}: μπάρα ${m.sh}/${m.ch}, ${m.n} γραμμές${m.out.length ? `, έξω από την οθόνη: ${m.out.join(', ')}` : ''}`);
      if (!ok) fails.push(`${tag}: η πλαϊνή μπάρα κυλά (${m.sh} > ${m.ch})`);
      // ΚΑΙ ΜΕΤΑ ΑΠΟ ΑΛΛΑΓΗ ΣΤΟ ΜΕΝΟΥ: η κάρτα «Σύνδεση Airbnb / Booking» και η
      // πρόβλεψη είχαν το ίδιο `key` (το id του ακινήτου) δίπλα δίπλα στην
      // Επισκόπηση. Με την επόμενη απόδοση η React κρατούσε και την παλιά
      // πρόβλεψη: δύο γραφήματα, το ένα κάτω από το άλλο.
      const one = m.charts === 1;
      console.log(`  ${one ? '✓' : '✗'} ${tag}: γραφήματα πρόβλεψης στην Επισκόπηση ${m.charts}`);
      if (!one) fails.push(`${tag}: ${m.charts} γραφήματα πρόβλεψης, όχι 1`);
    }
    if (dupKeys.length) { console.log(`  ✗ ${w}×${h} ${mode}: διπλό key στη React: ${dupKeys[0]}`); fails.push(`${w}×${h} ${mode}: διπλό key (${dupKeys.length})`); }
    await ctx.close();
  }
}
await browser.close();
server.close();
if (fails.length) { console.error(`\n✗ ${fails.length} ευρήματα:\n  ${fails.join('\n  ')}`); process.exit(1); }
console.log('\n✓ η πλαϊνή μπάρα χωρά χωρίς κύλιση σε κάθε μέγεθος υπολογιστή, με ένα γράφημα πρόβλεψης');
