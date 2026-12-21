// Οι πραγματικές οθόνες του «Δύο προσφορές» (22/12/2026), φωτεινό θέμα, οθόνη φορητού 1440×936.
//
//   BENCH_MODE=light BENCH_NOW=2026-12-22T10:00:00+02:00 node scripts/perf-bench/build-mobile.mjs
//   npx next dev -p 3100            (μόνο για τη σελίδα σύνδεσης)
//   npx tsx docs/marketing/kamari/2026-12-22-dyo-prosfores/facts.ts
//   CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/marketing/kamari/2026-12-22-dyo-prosfores/capture.mjs
//
// 0. Η δημόσια σελίδα του υπολογιστή στεγαστικού (εκεί φτάνει η αναζήτηση) και το «Σύνδεση» της κεφαλίδας.
// 1. Η σελίδα σύνδεσης (/login) όπως είναι, με το «Συνέχεια με Google» της εφαρμογής.
// 2. Ο υπολογιστής δανείου της εφαρμογής (σκηνή `loan` του πάγκου, TabLoanCalculator): επιτόκιο Α, «+ Σενάριο»,
//    επιτόκιο Β, «+ Σενάριο», η «Σύγκριση σεναρίων». Τα σενάρια λέγονται «Προσφορά Α» και «Προσφορά Β».
// 3. Οι προσκλήσεις (σκηνή `referral`, TabReferral).
// Κάθε οθόνη ελέγχεται ότι γράφει τους αριθμούς του work/facts.json.
import { writeFileSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, scene, VW, VH } from './capkit.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const F = JSON.parse(readFileSync(join(here, 'work/facts.json'), 'utf8'));
const root = resolve(here, '../../../..');
const out = join(here, 'work/shots');
const b = await launch();
const boxes = { vw: VW, vh: VH, still: {} };
// Το κουτί του ίδιου του κειμένου (όχι του κελιού): για δαχτυλίδι που κάθεται ίσια γύρω από έναν αριθμό.
const RT = (loc) => loc.evaluate((el) => { const g = document.createRange(); g.selectNodeContents(el); const r = g.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
const R = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
const need = async (p, list) => { const t = (await p.evaluate(() => document.body.innerText)).replace(/\u00ad/g, '').replace(/[\u00a0\u202f]/g, ' '); for (const n of list) if (!t.includes(n)) throw new Error('Η οθόνη δεν γράφει: ' + n); };
// Το κουτί της κάρτας που κρατά ένα κείμενο: ο πρώτος πρόγονος με πλαίσιο ή σκιά.
const cardOf = (loc) => loc.evaluate((el) => {
  let e = el; while (e && e.parentElement) { const cs = getComputedStyle(e); if ((cs.boxShadow !== 'none' || cs.borderTopWidth !== '0px') && e.getBoundingClientRect().width > 200) break; e = e.parentElement; }
  const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
});
const DEV = process.env.DEV || 'http://localhost:3100';

// ── 0. Η δημόσια σελίδα ──
{
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'el-GR' });
  const p = await ctx.newPage();
  await p.goto(DEV + '/ypologismos-stegastikou-daneiou', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const ok = p.getByRole('button', { name: 'Το κατάλαβα' });
  if (await ok.count()) await ok.first().click();
  await p.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; } nextjs-portal { display: none !important; }' });
  await p.waitForTimeout(300);
  boxes.siteLogin = await R(p.locator('header a', { hasText: 'Σύνδεση' }).first());
  await p.screenshot({ path: join(out, 'site.png') });
  await ctx.close();
}

// ── 1. Σύνδεση ──────────────────────────────────────────────────────────
{
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'el-GR' });
  const p = await ctx.newPage();
  await p.goto(DEV + '/login', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const ok = p.getByRole('button', { name: 'Το κατάλαβα' });
  if (await ok.count()) await ok.first().click();
  await p.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; } nextjs-portal { display: none !important; }' });
  await p.evaluate(() => document.activeElement?.blur());
  await p.waitForTimeout(300);
  const email = p.locator('input[type=email]').first();
  const pass = p.locator('input[type=password]').first();
  boxes.google = await R(p.locator('button', { hasText: 'Google' }).first());
  boxes.email = await R(email);
  boxes.pass = await R(pass);
  const submit = p.locator('form button[type=submit]').first();
  boxes.submit = await R(submit);
  await p.screenshot({ path: join(out, 'login-0.png') });
  await email.fill('maria@example.gr'); await p.evaluate(() => document.activeElement?.blur());
  await p.screenshot({ path: join(out, 'login-1.png') });
  if (await pass.count()) { await pass.fill('••••••••••'.replace(/•/g, 'x')); await p.evaluate(() => document.activeElement?.blur()); }
  await p.screenshot({ path: join(out, 'login-2.png') });
  boxes.loginText = await p.evaluate(() => document.body.innerText.slice(0, 400));
  await ctx.close();
}

// ── 2. Ο υπολογιστής δανείου ────────────────────────────────────────────
{
  const S = await scene(b, root, 'loan', out);
  const { p } = S;
  await p.addStyleTag({ content: 'input { caret-color: transparent !important; }' });
  const field = (label) => p.locator('label', { hasText: label }).locator('xpath=..').locator('input').first();
  const rate = field('Ετήσιο επιτόκιο');
  const typeRate = async (v) => { await rate.click(); await rate.fill(v); await rate.press('Tab'); for (let i = 0; i < 6; i++) await S.step(100); await p.evaluate(() => document.activeElement?.blur()); };
  boxes.rate = await R(rate);
  boxes.add = await R(p.getByRole('button', { name: /Σενάριο/ }).first());
  await typeRate(F.rateAField);
  await need(p, [F.monthlyA, F.interestA]);
  // Η πρώτη κάρτα των τεσσάρων: ο πρόγονος της ετικέτας που έχει και το νούμερο, πριν από το πλέγμα.
  boxes.kpi = await p.locator('.loan-kpis').getByText('Μηνιαία δόση', { exact: true }).first().evaluate((el) => {
    let e = el; while (e.parentElement && e.parentElement.getBoundingClientRect().width < 400) e = e.parentElement;
    const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  });
  await S.shot('loan-a');
  await p.getByRole('button', { name: /Σενάριο/ }).first().click(); await S.step(300);
  await typeRate(F.rateBField);
  await need(p, [F.monthlyB, F.interestB]);
  await S.shot('loan-b');
  await p.getByRole('button', { name: /Σενάριο/ }).first().click(); await S.step(300);
  await S.neutral([['Σενάριο 1', 'Προσφορά Α'], ['Σενάριο 2', 'Προσφορά Β']]);
  const card = p.locator('text=Σύγκριση σεναρίων').first();
  await card.scrollIntoViewIfNeeded();
  await card.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await p.evaluate(() => { const sc = [...document.querySelectorAll('*')].find((e) => e.scrollTop > 0); if (sc) sc.scrollTop -= 24; });
  for (let i = 0; i < 10; i++) await S.step(100);
  await need(p, ['Προσφορά Α', 'Προσφορά Β', F.monthlyA, F.monthlyB]);
  boxes.scenText = await p.evaluate(() => document.body.innerText);
  boxes.best = await R(p.getByText('Βέλτιστο', { exact: true }).first());
  boxes.diff = await RT(p.locator('td', { hasText: F.interestDiff.replace(/[−-]/, '') }).first());
  boxes.scenTable = await cardOf(p.getByText('Σύγκριση σεναρίων', { exact: true }).first());
  await S.shot('scen');
  await S.close();
}

// ── 3. Προσκλήσεις ──────────────────────────────────────────────────────
{
  const S = await scene(b, root, 'referral', out);
  for (let i = 0; i < 30; i++) await S.step(100);
  await need(S.p, ['Για κάθε φίλο που']);
  boxes.refText = await S.p.evaluate(() => document.body.innerText.slice(0, 1200));
  boxes.refYou = await cardOf(S.p.getByText('Εσύ κερδίζεις', { exact: true }).first());
  boxes.refLede = await R(S.p.getByText('Ξέρεις κι άλλον ιδιοκτήτη;', { exact: true }).first());
  await S.shot('ref');
  await S.close();
}
// ── 4. Ο δημόσιος υπολογιστής, χωρίς εγγραφή (v5): ποσό και διάρκεια, μετά το επιτόκιο Α, μετά το Β ──
{
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'el-GR' });
  const p = await ctx.newPage();
  await p.goto(DEV + '/ypologismos-stegastikou-daneiou', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const ok = p.getByRole('button', { name: 'Το κατάλαβα' });
  if (await ok.count()) await ok.first().click();
  await p.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; } nextjs-portal { display: none !important; }' });
  const poso = p.getByLabel('Ποσό δανείου', { exact: true }), eti = p.getByLabel('Διάρκεια', { exact: true });
  await poso.fill(F.amountField); await eti.fill(String(F.years));
  const fixed = p.getByRole('radio', { name: 'Σταθερό' });
  if (await fixed.count()) await fixed.first().click();
  const rate = p.getByLabel('Σταθερό επιτόκιο', { exact: true });
  await rate.fill('');
  // Το κάδρο: το πεδίο του ποσού λίγο κάτω από την κορυφή, ώστε να χωρά και η κάρτα της δόσης.
  await poso.evaluate((el) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - 120));
  await p.evaluate(() => document.activeElement?.blur());
  await p.waitForTimeout(400);
  boxes.calcRate = await R(rate);
  await p.screenshot({ path: join(out, 'calc-0.png') });
  for (const [nm, v, mon, int] of [['calc-a', F.rateAField, F.monthlyA, F.interestA], ['calc-b', F.rateBField, F.monthlyB, F.interestB]]) {
    await rate.fill(v); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(500);
    await need(p, [mon, int]);
    await p.screenshot({ path: join(out, nm + '.png') });
  }
  boxes.calcMonthly = await cardOf(p.getByText('Μηνιαία δόση', { exact: true }).first());
  boxes.calcInterest = await RT(p.getByText(F.interestB, { exact: true }).first());
  boxes.calcInterestLabel = await RT(p.getByText('Σύνολο τόκων', { exact: true }).first());
  boxes.calcMonthlyVal = await RT(p.getByText(F.monthlyB, { exact: true }).first());
  boxes.calcText = (await p.evaluate(() => document.body.innerText)).slice(0, 600);
  await ctx.close();
}

writeFileSync(join(here, 'work/boxes.json'), JSON.stringify(boxes, null, 1));
console.log('✓ λήψεις');
await b.close();
process.exit(0);
