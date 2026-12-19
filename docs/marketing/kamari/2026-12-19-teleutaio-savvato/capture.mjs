// Οι πραγματικές οθόνες του καμαριού «Η τελευταία Κυριακή» (20/12/2026), φωτεινό θέμα, δεδομένα επίδειξης του πάγκου.
//
//   BENCH_MODE=light BENCH_NOW=2026-12-20T10:00:00+02:00 node scripts/perf-bench/build-mobile.mjs
//   npx tsx docs/marketing/kamari/2026-12-19-teleutaio-savvato/facts.ts
//   CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/marketing/kamari/2026-12-19-teleutaio-savvato/capture.mjs
//
// Μία σκηνή του πάγκου (scripts/perf-bench/mobile.tsx), `todayFlow&prop=p1`, χωρίς κοψίματα. Το «Σήμερα» της
// Επισκόπησης (TodayPanel) με τις ενέργειες που υπολογίζει η εφαρμογή για τις 20/12/2026 (lib/home/today.ts):
//   1. «Ανείσπρακτα ενοίκια» → το παράθυρο «Είσπραξη ενοικίων» (RentReceived) → «Επιλογή όλων (2)» → «Καταχώρηση».
//   2. «Πληρώθηκε» στο ενοίκιο του Δεκεμβρίου (payFromTap).
//   3. «Πληρώθηκε» στη δόση του ΕΝΦΙΑ (markDone).
// Τα μηνύματα επιβεβαίωσης είναι της εφαρμογής (components/Toast.tsx) και φεύγουν χωρίς κίνηση όταν λήξει ο χρόνος
// τους. Μετά από κάθε βήμα το ρολόι της σελίδας προχωρά ως ότου αδειάσει η περιοχή των μηνυμάτων και κρατιέται ένα
// καρέ «μετά»: η ταινία δείχνει το μήνυμα όσο διαβάζεται ο υπότιτλος και την οθόνη χωρίς αυτό, όπως η εφαρμογή.
import { writeFileSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, scene, FPS, VW, VH } from './capkit.mjs';

const here = dirname(fileURLToPath(import.meta.url));
// Οι ημέρες ως τη λήξη της δόσης, από το work/facts.json (facts.ts): η οθόνη πρέπει να γράφει ακριβώς αυτό.
const FACTS = JSON.parse(readFileSync(join(here, 'work/facts.json'), 'utf8'));
const DAYS = Math.round((Date.parse(FACTS.enfia.due) - Date.parse(FACTS.today)) / 864e5);
const root = resolve(here, '../../../..');
const out = join(here, 'work/shots');
const b = await launch();
const boxes = { vw: VW, vh: VH, dsf: 4, fps: FPS, seq: {}, still: {} };
const R = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
const noToast = async (S) => {
  for (let i = 0; i < 120; i++) {
    // Η περιοχή των μηνυμάτων (components/Toast.tsx) είναι η σταθερή (fixed): η κάρτα των 12 μηνών έχει δική της.
    if (await S.p.evaluate(() => ![...document.querySelectorAll('[aria-live=polite]')].some((e) => getComputedStyle(e).position === 'fixed' && e.children.length))) return;
    await S.step(100);
  }
  throw new Error('Το μήνυμα δεν έφυγε');
};
const union = (a, z) => [a[0], a[1], Math.max(a[0] + a[2], z[0] + z[2]) - a[0], z[1] + z[3] - a[1]];

{
  const S = await scene(b, root, 'todayFlow', out, { q: '&prop=p1' });
  const { p } = S;
  const text = await p.evaluate(() => document.body.innerText);
  for (const need of ['Στούντιο στο κέντρο', 'Μακροχρόνια μίσθωση', 'Ανείσπρακτα ενοίκια', 'Ενοίκιο Δεκεμβρίου', 'ΕΝΦΙΑ, 10η δόση', `Σε ${DAYS} ημέρες`, '800,00€']) {
    if (!text.includes(need)) throw new Error('Η οθόνη δεν γράφει: ' + need);
  }
  // Οι 12 μήνες ανοιχτοί από πριν, όπως τους αφήνει ανοιχτούς ο χρήστης: όταν οι γραμμές του «Σήμερα» φύγουν,
  // το γράφημα ανεβαίνει και η οθόνη δεν μένει άδεια κάτω από το Ταμείο.
  // Η είσοδος των ενοτήτων της Επισκόπησης (ov-settle) παίζει μόνο στο άνοιγμα της οθόνης, που έχει ήδη γίνει.
  // Οταν το Ταμείο μαζεύεται, αλλάζει η σειρά των παιδιών και ο φυλλομετρητής την ξαναπαίζει στην κάρτα των 12
  // μηνών· με το παγωμένο ρολόι της λήψης η κάρτα έμενε αόρατη. Στην εφαρμογή διαρκεί 0,38″ και δεν φαίνεται.
  await p.addStyleTag({ content: '.ov-root > :is(div, section) { animation: none !important; }' });
  await p.getByText('Οι επόμενοι 12 μήνες', { exact: true }).click();
  for (let i = 0; i < 10; i++) await S.step(100);
  await p.evaluate(() => document.activeElement?.blur());
  await S.sync();
  boxes.still.s0 = await S.shot('s0');
  const covers = p.locator('button.today-cover');
  boxes.rows = union(await R(covers.nth(0)), await R(covers.nth(2)));
  boxes.late = await R(p.locator('.today-t').first());

  // 1. Τα ανείσπρακτα: το παράθυρο ανοίγει, «Επιλογή όλων», «Καταχώρηση · 800,00€».
  boxes.seq.open = await S.seq('open', 900, () => covers.first().click());
  const all = p.locator('[role=dialog] button', { hasText: 'Επιλογή όλων' });
  boxes.all = await R(all);
  boxes.seq.all = await S.seq('all', 500, () => all.click());
  const save = p.locator('[role=dialog] button', { hasText: 'Καταχώρηση' });
  const saveText = await save.innerText();
  if (!saveText.includes('800,00€')) throw new Error('Το κουμπί γράφει: ' + saveText);
  boxes.save = await R(save);
  boxes.picked = union(await R(p.locator('[role=dialog] button', { hasText: 'Ενοίκιο Οκτωβρίου' })), await R(p.locator('[role=dialog] button', { hasText: 'Ενοίκιο Νοεμβρίου' })));
  boxes.seq.save = await S.seq('save', 1500, () => save.click());
  await noToast(S);
  boxes.still.saveOut = await S.shot('save-out');

  // 2. Το ενοίκιο του Δεκεμβρίου.
  const rent = p.locator('button.today-do').first();
  boxes.rent = await R(rent);
  boxes.seq.rent = await S.seq('rent', 1500, () => rent.click());
  await noToast(S);
  boxes.still.rentOut = await S.shot('rent-out');

  // 3. Η δόση του ΕΝΦΙΑ.
  const enfia = p.locator('button.today-do').first();
  if (!(await p.locator('.today-t').first().innerText()).startsWith('ΕΝΦΙΑ')) throw new Error('Η τρίτη γραμμή δεν είναι ο ΕΝΦΙΑ');
  boxes.enfia = await R(enfia);
  boxes.seq.enfia = await S.seq('enfia', 1500, () => enfia.click());
  // Το κουτί του ΙΔΙΟΥ του κειμένου (Range), όχι της παραγράφου που πιάνει όλο το πλάτος: το δαχτυλίδι
  // κάθεται γύρω από τις λέξεις με ίσο περιθώριο δεξιά και αριστερά.
  boxes.calm = await p.getByText('Όλα εντάξει για σήμερα.', { exact: true }).evaluate((el) => {
    const g = document.createRange(); g.selectNodeContents(el); const r = g.getBoundingClientRect();
    const f = (v) => Math.round(v * 10) / 10; return [f(r.x), f(r.y), f(r.width), f(r.height)];
  });
  await noToast(S);
  boxes.still.calm = await S.shot('calm');
  await S.close();
}
writeFileSync(join(here, 'work/boxes.json'), JSON.stringify(boxes, null, 1));
console.log('✓ λήψεις', Object.keys(boxes.still).length, 'στιγμιότυπα,', Object.keys(boxes.seq).length, 'ακολουθίες');
await b.close();
process.exit(0);
