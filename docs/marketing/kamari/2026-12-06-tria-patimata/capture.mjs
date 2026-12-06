// Οι πραγματικές οθόνες του reel «Τρία βήματα» (v13), σε φωτεινό θέμα, με δεδομένα επίδειξης.
//
//   E9_ROOT=<worktree του claude/e9-prota με το v3> CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-06-tria-patimata/capture.mjs
//
// Δύο πάγκοι, κανένας δεν δεσμεύεται εδώ:
//   · E9_ROOT/.perf-bench/e9flow.html: ολόκληρο το app/dashboard/page.tsx του claude/e9-prota (με το σχέδιο v3,
//     που δεν έχει συγχωνευτεί), διπλός της βάσης, συνθετικό Ε9 τριών ακινήτων (scripts/perf-bench/e9Fixture.ts).
//     Χτίζεται με το build-e9flow.mjs του scratchpad. Πραγματικά πατήματα του Playwright στα κουμπιά.
//   · .perf-bench/mobile.html αυτού του κλαδιού (node scripts/perf-bench/build-mobile.mjs): Εισερχόμενα «Από το
//     myDATA» (MydataInbox, η σύνδεση myDATA ΕΡΧΕΤΑΙ: FEATURE_MIN_PLAN.mydata_sync), ιστορικό πληρωμών του
//     ενοικιαστή (PaymentBars) και η κάρτα «Για τον λογιστή» της Λογιστικής (MeetingPackCard, «Στείλε»).
// Τι αλλάζει στη λήψη σε σχέση με την οθόνη της εφαρμογής (γράφεται και στο plan.md):
//   · οι οδοί επίδειξης γίνονται αληθοφανείς (Διαμαντοπούλου, Ζαππείου, Σκουφά), όπως στη v12·
//   · στα Εισερχόμενα του myDATA κρύβονται η γραμμή-σύνοψη («… καταχωρήθηκαν αυτόματα …») και η προειδοποίηση
//     λήξης: η ταινία δεν υπόσχεται αυτόματη καταχώρηση·
//   · τα παραστατικά των Εισερχομένων κρύβονται (visibility) για τα καρέ «πριν φτάσουν»·
//   · το «Έτοιμα.» και η ανάγνωση είναι επιβραδυμένα στον πάγκο για να πιαστούν (στην εφαρμογή < 1″).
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
const boxes = { vw: VW, vh: VH, dsf: DSF };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-dev-shm-usage'] });
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
const shot = async (p, name) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(350); await p.screenshot({ path: join(out, name + '.png') }); console.log('·', name); };
const streets = (p) => p.evaluate((pairs) => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) { let s = n.textContent; for (const [a, c] of pairs) s = s.split(a).join(c); if (s !== n.textContent) n.textContent = s; }
}, STREETS);
const slow = (p, k) => p.evaluate((k) => { const o = window.__st || (window.__st = window.setTimeout); window.setTimeout = (f, ms, ...r) => o(f, (ms || 0) * k, ...r); }, k);

// ── 1. Η πρώτη είσοδος από το Ε9 (E9Onboard, claude/e9-prota + v3) ────────────────
{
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
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, locale: 'el-GR', hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.error('pageerror', e.message));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.goto(`http://127.0.0.1:${server.address().port}/e9flow.html?rows=3`);
  const up = p.getByText('Βγάλε φωτογραφία ή διάλεξε αρχείο').first();
  await up.waitFor({ timeout: 15000 });
  await p.waitForTimeout(600);
  boxes.upload = await box(p.getByRole('button', { name: /Βγάλε φωτογραφία/ }).first().or(up));
  await shot(p, 'e9-0-upload');
  await p.locator('input[type=file]').first().setInputFiles({ name: 'e9.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 bench') });
  await p.getByText('Διαβάζω το Ε9…').first().waitFor({ timeout: 8000 });
  await shot(p, 'e9-1-reading');
  await slow(p, 12);
  await p.evaluate(() => window.__releaseRead());
  await p.locator('.e9o-found li[data-state="yes"]').nth(2).waitFor({ timeout: 20000 });
  await shot(p, 'e9-2-found');
  await slow(p, 1);
  await p.getByText('Τι κάνει το καθένα;').first().waitFor({ timeout: 20000 });
  await p.waitForTimeout(500);
  await streets(p);
  await shot(p, 'e9-3-choose');
  const groups = p.getByRole('group');
  const picks = [[0, 'Το νοικιάζω'], [1, 'Airbnb'], [2, 'Μένω εγώ']];
  boxes.picks = [];
  for (let i = 0; i < picks.length; i++) {
    const btn = groups.nth(picks[i][0]).getByRole('button', { name: picks[i][1] });
    boxes.picks.push(await box(btn));
    await btn.click();
    await shot(p, `e9-${4 + i}-pick`);
  }
  const go = p.getByRole('button', { name: 'Συνέχεια' });
  boxes.go = await box(go);
  await slow(p, 30);
  await go.click();
  await p.locator('.e9o-done').waitFor({ timeout: 15000 });
  await p.waitForTimeout(600);
  await shot(p, 'e9-7-done');
  // Μετά το «Έτοιμα.»: η Επισκόπηση του πρώτου ακινήτου, με την κατάσταση που διάλεξε ο χρήστης.
  await slow(p, 1);
  await p.locator('.e9o-done').click();
  await p.getByText('Εκκρεμότητες', { exact: true }).first().waitFor({ timeout: 15000 });
  await p.waitForTimeout(1200);
  await streets(p);
  await shot(p, 'e9-8-overview');
  await ctx.close();
  server.close();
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
