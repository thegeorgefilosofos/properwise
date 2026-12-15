// Οι πραγματικές οθόνες του καμαριού «Γραφήματα» (14/12/2026), φωτεινό θέμα, δεδομένα επίδειξης του πάγκου.
//
//   BENCH_MODE=light BENCH_NOW=2026-12-14T10:00:00+02:00 node scripts/perf-bench/build-mobile.mjs
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-14-grafimata/capture.mjs
//
// Δύο σκηνές του πάγκου (scripts/perf-bench/mobile.tsx), όπως τις αποδίδει ο κώδικας του main στο 3c1bb34:
//   · `overview`: η Επισκόπηση με την κάρτα της πρόβλεψης (ForecastCard, lib/home/forecast12.ts). Πάτημα στη γραμμή της
//     κάρτας → ανοίγει, οι ράβδοι μεγαλώνουν μία μία (charts/marks.ts, `ch-grow`). Πάτημα σε δύο μήνες → η λεπτομέρεια.
//   · `wizard`: ο οδηγός ακινήτου (AddPropertyWizard). Ιδιοχρησία → βήμα «ΕΝΦΙΑ» → «Δεν το ξέρω, υπολογισμός» → εμβαδόν
//     και αντικειμενική από το OVERVIEW_PROPERTY του πάγκου → η εκτίμηση της estimateENFIAFromFacts (lib/billing/enfia.ts).
// Τι αλλάζει στη λήψη (γράφεται και στο plan.md): τα ονόματα τραπεζών των δεδομένων επίδειξης γίνονται ουδέτερα (NEUTRAL).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, scene, FPS, VW, VH } from '../2026-12-14-mydata-syntoma/capkit.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const out = join(here, 'work/shots');
const b = await launch();
const boxes = { vw: VW, vh: VH, dsf: 4, fps: FPS, seq: {}, still: {} };

// ── 1. Η πρόβλεψη ─────────────────────────────────────────────────────────
{
  const S = await scene(b, root, 'overview', out);
  const { p } = S;
  await S.neutral();
  // Η κάρτα κάτω από τη σταθερή κεφαλίδα της σελίδας.
  let head = await p.evaluate(() => {
    const fixed = [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); return (s.position === 'fixed' || s.position === 'sticky') && e.getBoundingClientRect().top <= 1 && e.getBoundingClientRect().height < 200; });
    return Math.max(0, ...fixed.map((e) => e.getBoundingClientRect().bottom));
  });
  // Η σελίδα κυλά μέσα σε κοντέινερ (όχι στο window): το πρώτο πρόγονο που κυλά.
  await p.evaluate(() => { let e = document.querySelector('section.fc'); while (e && !(e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; window.__sc = e || document.scrollingElement; });
  head = Math.max(head, await p.evaluate(() => Math.max(0, window.__sc.getBoundingClientRect().top)));
  const scrollBy = (dy) => p.evaluate((dy) => { window.__sc.scrollTop += dy; }, Math.round(dy));
  const topOf = (sel) => p.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().top, sel);
  await scrollBy(await topOf('section.fc') - head - 8);
  await S.step(0);
  boxes.head = Math.round(head);
  boxes.row = await S.box(p.locator('section.fc .po-row-btn').first());
  boxes.still.home = await S.shot('b-home');
  // Πάτημα → η κάρτα ανοίγει και οι ράβδοι μεγαλώνουν (0,6″ η καθεμία, 28 ms η μία μετά την άλλη).
  const open = await S.seq('b-open', 1600, async () => { await p.locator('section.fc .po-row-btn').first().click(); await p.waitForTimeout(30); await S.neutral(); });
  await S.neutral();
  open[open.length - 1] = await S.shot('b-open-end');
  boxes.seq.open = open;
  const r = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel); const q = e.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)]; }, sel);
  boxes.hero = await r('section.fc .fc-hero');
  boxes.big = await r('section.fc .fc-big');
  boxes.chart = await r('section.fc [data-chart]');
  // Δεύτερη θέση: το γράφημα ψηλά, η λεπτομέρεια του μήνα από κάτω (η κύλιση γίνεται μέσα σε βύθιση της ταινίας).
  await scrollBy(await topOf('section.fc [data-chart]') - head - 12);
  await S.step(0);
  boxes.still.chart = await S.shot('b-chart');
  boxes.chart2 = await r('section.fc [data-chart]');
  boxes.detail = await r('section.fc .fc-detail');
  const col = (name) => p.locator(`section.fc button[aria-label^="${name}"]`).first();
  const months = await p.locator('section.fc [data-chart] button[aria-label]').count();
  // Δύο πατήματα, σε ζυγές θέσεις του δωδεκαμήνου (6 και 2). ΓΙΑΤΙ ΖΥΓΕΣ: οι ετικέτες μηνών γράφονται ανά δύο με άγκυρα
  // τον επιλεγμένο (labelledMonths). Με μονό μήνα φαίνεται και ο δωδέκατος, του οποίου η στήλη βγαίνει 20 px έξω από την
  // κάρτα και κόβεται («Νο…»): σφάλμα της εφαρμογής, όχι του κάδρου. Το globals.css:3108 δίνει min-width 44px σε κάθε
  // button του .app-content και νικά το `.chc-col { min-width: 0 }` (ColumnChart.tsx:252-254)· στα 390 px οι 12 στήλες
  // έχουν θέση 23,8 px αλλά κουμπί 44 px και η κάρτα (.fc, overflow hidden, ForecastCard.tsx:316) κόβει την τελευταία.
  const names = await p.evaluate(() => [...document.querySelectorAll('section.fc [data-chart] button[aria-label]')].map((e) => e.getAttribute('aria-label').split(':')[0]));
  boxes.taps = [];
  for (const [i, nm] of [[6, 'b-tapA'], [2, 'b-tapB']]) {
    boxes.taps.push(await S.box(col(names[i])));
    boxes.seq[nm] = await S.seq(nm, 600, async () => { await col(names[i]).click(); await p.waitForTimeout(30); await S.neutral(); });
    await S.neutral(); boxes.seq[nm][boxes.seq[nm].length - 1] = await S.shot(nm + '-end');
  }
  boxes.detail2 = await r('section.fc .fc-detail');
  boxes.facts = await p.evaluate(() => ({
    big: document.querySelector('section.fc .fc-big').textContent.trim(),
    kicker: document.querySelector('section.fc .fc-kicker').textContent.trim(),
    detail: document.querySelector('section.fc .fc-detail').innerText.split('\n').filter(Boolean).slice(0, 12),
  }));
  boxes.facts.months = months;
  boxes.facts.tapped = [names[6], names[2]];
  await S.close();
}

// ── 2. Ο οδηγός ακινήτου: «Δεν το ξέρω, υπολογισμός» ────────────────────────
{
  // Εμβαδόν και αντικειμενική: τα δεδομένα επίδειξης της Επισκόπησης του πάγκου (OVERVIEW_PROPERTY), όχι πληκτρολόγηση εδώ.
  const src = readFileSync(join(root, 'scripts/perf-bench/mobile.tsx'), 'utf8');
  const prop = /const OVERVIEW_PROPERTY = \{([\s\S]*?)\n\};/.exec(src)[1];
  const SQM = /\bsqm: (\d+)/.exec(prop)[1], OBJ = /\bobj_value: (\d+)/.exec(prop)[1];
  const S = await scene(b, root, 'wizard', out);
  const { p } = S;
  await p.getByText('Ιδιοχρησία', { exact: true }).first().click();
  await S.step(400);
  await p.getByRole('button', { name: 'Συνέχεια' }).click();
  await S.step(900);
  const est = p.getByRole('button', { name: 'Δεν το ξέρω, υπολογισμός' });
  boxes.est = await S.box(est);
  boxes.still.wiz = await S.shot('w-0');
  boxes.seq.estOpen = await S.seq('w-open', 500, () => est.click());
  const inputs = p.locator('input[type=number]');
  boxes.sqmIn = await S.box(inputs.nth(1));
  boxes.objIn = await S.box(inputs.nth(2));
  boxes.seq.sqm = [];
  for (const [i, c] of [...SQM].entries()) boxes.seq.sqm.push(...await S.seq(`w-sqm${i}`, 167, () => p.keyboard.type(c)));
  boxes.seq.objFocus = await S.seq('w-objf', 167, () => inputs.nth(2).click());
  boxes.seq.obj = [];
  for (const [i, c] of [...OBJ].entries()) boxes.seq.obj.push(...await S.seq(`w-obj${i}`, 167, () => p.keyboard.type(c)));
  boxes.still.wizEnd = await S.shot('w-end');
  boxes.estCard = await p.evaluate(() => {
    const el = [...document.querySelectorAll('body *')].find((e) => /^ΕΝΦΙΑ \d{4}, εκτίμηση/.test(e.textContent.trim()) && e.getBoundingClientRect().height > 60 && e.getBoundingClientRect().height < 200);
    const q = el.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)];
  });
  boxes.enfiaField = await S.box(inputs.nth(0));
  boxes.facts.enfia = await p.evaluate(() => [...document.querySelectorAll('body *')].find((e) => /^ΕΝΦΙΑ \d{4}, εκτίμηση/.test(e.textContent.trim()) && e.children.length >= 1 && e.getBoundingClientRect().height < 200).innerText.split('\n'));
  boxes.facts.sqm = SQM; boxes.facts.obj = OBJ;
  await S.close();
}
writeFileSync(join(here, 'work/boxes.json'), JSON.stringify(boxes, null, 1));
console.log(JSON.stringify(boxes.facts, null, 1));
await b.close();
process.exit(0);
