// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΞΙΑ ΠΟΥ ΚΡΙΝΕΙ ΜΕΙΩΣΗ, ΠΡΟΣΑΥΞΗΣΗ ΚΑΙ ΠΡΟΣΘΕΤΟ ΦΟΡΟ ΤΟΥ ΕΝΦΙΑ (27/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Οι περιπτώσεις είναι λυμένες στο χέρι από το ΦΕΚ Α΄ 130/18.07.2025 (Κώδικας
// Φορολογίας Περιουσίας): αξία από το άρθρο 6 παρ. 8.1 (σελ. 3217-3218), κύριος
// φόρος από το άρθρο 11 Ενότητα Α΄ (σελ. 3230-3231), πρόσθετος φόρος Ενότητα Γ΄,
// προσαύξηση Ενότητα Ε΄, αυτόματη μείωση άρθρο 13 παρ. 3 (σελ. 3236-3237).
// Πριν, η αξία ήταν τ.μ. × τιμή ζώνης και έλειπε ο συντελεστής πρόσοψης: καμία από
// τις περιπτώσεις δεν έβγαινε σωστή. Τα αναμενόμενα ποσά βγήκαν και με ανεξάρτητο
// υπολογισμό από τους πίνακες του ΦΕΚ, έξω από τη μηχανή.
//   npx tsx lib/billing/enfiaArt6.test.ts
// ═══════════════════════════════════════════════════════════════════════════
import { estimateENFIA, taxableValueArt6, enfiaAgeKeyFromYears, ENFIA_FLOOR_COEF, enfiaFloorKeyFromValue, type EnfiaCommerciality } from './enfia';
import { enfiaInputs, enfiaPublicEstimate, enfiaCarrySettings, type EnfiaValues } from '../tools/enfiaCarry';
import { enfiaFromSettings } from '../facts/enfiaForm';
import { SPEC } from '../tools/enfiaSpec';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, extra?: unknown) => { if (c) pass++; else { fail++; console.error(`✗ ${n}`, extra ?? ''); } };
const vals = (v: Partial<Record<keyof typeof SPEC, string>>) => ({ ...SPEC, ...v }) as EnfiaValues;

// τ.μ., τιμή ζώνης, έτη, όροφος, αξία άρθρου 6, ετήσιος ΕΝΦΙΑ · η πράξη στο χέρι
const CASES: [number, number, number, string, number, number, string][] = [
  [90, 2000, 12, 'third', 148_500, 292.99, '180.000 × 1,10 × 1,00 × 0,75 · 90 × 3,70 × 1,01 × 1,15 × 1,01 = 390,65 · −25%'],
  [110, 3200, 3, 'fifth_plus', 415_800, 1118.71, '352.000 × 1,25 × 1,05 × 0,90 · 1.087,11 + 15.800 × 0,20% = 31,60 · καμία μείωση'],
  [90, 1200, 30, 'second', 68_040, 179.95, '108.000 × 1,05 × 0,60 · 257,07 · −30%'],
  [85, 1500, 20, 'first', 82_875, 176.68, '127.500 × 1,00 × 0,65 (κλιμάκιο 20-25) · 252,40 · −30%'],
  [100, 2501, 14, 'fifth', 225_090, 426.50, '250.100 × 1,20 × 0,75 · 533,13 · −20%'],
  [150, 2000, 40, 'second', 198_450, 452.93, '300.000 × 1,05 × 1,05 × 0,60 · 566,16 · −20%'],
  [120, 4200, 30, 'third', 349_272, 1222.89, '504.000 × 1,10 × 1,05 × 0,60 · 1.358,77 · −10%'],
  [130, 5001, 8, 'first', 546_109.2, 3035.34, '650.130 × 1,05 × 0,80 · 2.552,47 + 338,33 = 2.890,80 · +5%'],
  [100, 3000, 30, 'second', 189_000, 367.24, '300.000 × 1,05 × 0,60 · 459,05 · −20%'],
  [80, 3700, 50, 'first', 177_600, 594.69, '296.000 × 0,60 · 743,36 · −20%'],
  [200, 2000, 30, 'ground', 226_800, 597.92, '400.000 × 0,90 × 1,05 × 0,60 · 747,40 · −20%'],
  [260, 2000, 3, 'third', 566_280, 1706.79, '520.000 × 1,10 × 1,10 × 0,90 · 1.226,67 + 398,84 = 1.625,51 · +5%'],
  // Εδώ το κλιμάκιο της μείωσης έμενε ίδιο: αλλάζει μόνο ο συντελεστής πρόσοψης.
  [70, 1200, 30, 'ground', 45_360, 138.57, '84.000 × 0,90 × 0,60 · 70 × 2,80 × 1,01 = 197,96 · −30%'],
  [85, 1400, 30, 'second', 74_970, 169.95, '119.000 × 1,05 × 0,60 · 85 × 2,80 × 1,01 × 1,01 = 242,78 · −30%'],
];
for (const [sqm, price, years, floor, value, annual, hand] of CASES) {
  const i = enfiaInputs(vals({ tm: String(sqm), zoni: String(price), orofos: floor, palaiotita: enfiaAgeKeyFromYears(years, 2026)! }))!;
  const tag = `${sqm} τ.μ. / ${price} / ${years} έτη / ${floor}`;
  ok(`${tag}: αξία ${value} (${hand})`, Math.abs(i.value - value) < 0.005, i.value);
  ok(`${tag}: ΕΝΦΙΑ ${annual}`, enfiaPublicEstimate(i)?.annual === annual, enfiaPublicEstimate(i));
}

// ── ΟΙ ΠΙΝΑΚΕΣ, ΚΑΘΕ ΚΕΛΙ (άρθρο 6 παρ. 8.1.1 έως 8.1.6) ───────────────────
const v = (o: Partial<Parameters<typeof taxableValueArt6>[0]>) => taxableValueArt6({ sqm: 100, pricePerSqm: 1000, floor: 'first', ageYears: 0, ...o });
const FLOORS = ['basement', 'ground', 'first', 'second', 'third', 'fourth', 'fifth', 'fifth_plus'];
const TABLE: Record<EnfiaCommerciality, number[]> = {
  under1_5: [0.60, 0.90, 1.00, 1.05, 1.10, 1.15, 1.20, 1.25],
  under3: [0.60, 1.20, 1.10, 1.05, 1.10, 1.15, 1.20, 1.25],
  under5: [0.60, 1.25, 1.15, 1.10, 1.10, 1.15, 1.20, 1.25],
  from5: [0.60, 1.30, 1.20, 1.15, 1.15, 1.15, 1.20, 1.25],
};
for (const [se, coefs] of Object.entries(TABLE) as [EnfiaCommerciality, number[]][])
  coefs.forEach((c, k) => ok(`όροφος ${FLOORS[k]}, εμπορικότητα ${se}: ${c}`, Math.abs(v({ floor: FLOORS[k], commerciality: se }) - 100_000 * c) < 0.005, v({ floor: FLOORS[k], commerciality: se })));
// Η μονοκατοικία κάθεται στο ίδιο πεδίο: 1,02 στη θέση του ορόφου (άρθρο 11 Ενότητα Α΄ παρ. 2 περ. ε΄).
ok('οι επιλογές της φόρμας είναι οι όροφοι του πίνακα και η μονοκατοικία', JSON.stringify(Object.keys(ENFIA_FLOOR_COEF)) === JSON.stringify([...FLOORS, 'house']));
ok('αξία μονοκατοικίας χωρίς όροφο: ως ισόγειο σε κάθε βαθμίδα', (Object.keys(TABLE) as EnfiaCommerciality[]).every(se => v({ floor: 'house', commerciality: se }) === v({ floor: 'ground', commerciality: se })));
ok('4ος και 5ος: χωριστά κλειδιά, ίδιος συντελεστής στον κύριο φόρο', enfiaFloorKeyFromValue(4) === 'fourth' && enfiaFloorKeyFromValue('5ος') === 'fifth' && ENFIA_FLOOR_COEF.fourth === ENFIA_FLOOR_COEF.fifth);

const per = (sqm: number) => v({ sqm }) / (sqm * 1000);
for (const [sqm, c] of [[25, 1.05], [25.01, 1], [100, 1], [100.01, 1.05], [200, 1.05], [200.01, 1.10], [300, 1.10], [300.01, 1.20], [500, 1.20], [500.01, 1.30]] as const)
  ok(`επιφάνεια ${sqm}: ${c}`, Math.abs(per(sqm) - c) < 1e-6, per(sqm));
for (const [y, c] of [[0, 1], [1, 0.90], [5, 0.90], [6, 0.80], [10, 0.80], [11, 0.75], [15, 0.75], [16, 0.70], [20, 0.70], [21, 0.65], [25, 0.65], [26, 0.60], [120, 0.60]] as const)
  ok(`παλαιότητα ${y} έτη: ${c}`, Math.abs(v({ ageYears: y }) - 100_000 * c) < 0.005, v({ ageYears: y }));
ok('πρόσοψη: δύο και πάνω 1,05, καμία 0,80', v({ facades: 2 }) === 105_000 && v({ facades: 0 }) === 80_000 && v({ facades: 1 }) === 100_000);
ok('διατηρητέο 0,80, απαλλοτριωτέο 0,75, ημιτελές 0,40', v({ special: 'listed' }) === 80_000 && v({ special: 'expropriated' }) === 75_000 && v({ special: 'unfinished' }) === 40_000);
ok('βοηθητικοί χώροι: το 20% του εμβαδού, με τους ίδιους συντελεστές', Math.abs(v({ auxSqm: 10, floor: 'third', ageYears: 30 }) - (100 + 2) * 1000 * 1.10 * 0.60) < 0.005);
ok('χωρίς τετραγωνικά ή τιμή ζώνης: 0', v({ sqm: 0 }) === 0 && v({ pricePerSqm: 0 }) === 0);
// Η φόρμα ξέρει κλιμάκιο, όχι έτος: μετρά ο συντελεστής των περισσότερων ετών του.
for (const [key, c] of [['y0_4', 0.90], ['y5_9', 0.80], ['y10_14', 0.75], ['y15_19', 0.70], ['y20_25', 0.65], ['y26_plus', 0.60], ['pre1930', 0.60], ['over100', 0.60]] as const)
  ok(`κλιμάκιο ${key}: ${c}`, Math.abs(v({ ageYears: undefined, ageKey: key }) - 100_000 * c) < 0.005);

// ── Ο ΣΥΝΤΕΛΕΣΤΗΣ ΠΡΟΣΟΨΗΣ ΤΟΥ ΚΥΡΙΟΥ ΦΟΡΟΥ (άρθρο 11 Ενότητα Α΄ παρ. 2 περ. στ΄) ──
{
  const e = (facades?: 0 | 1 | 2) => estimateENFIA({ sqm: 100, auxSqm: 10, zone: '1501_2500', facades })!;
  ok('πρόσοψη: 0 → 370,00 · 1 → 373,70 · 2 → 377,40', e(0).basic === 370 && e(1).basic === 373.7 && e(2).basic === 377.4);
  ok('χωρίς στοιχείο: μία πρόσοψη', e().basic === e(1).basic);
  ok('δεν εφαρμόζεται στους βοηθητικούς χώρους', e(0).auxiliary === 3.7 && e(2).auxiliary === 3.7);
}

// ── Η ΑΞΙΑ ΤΟΥ ΕΚΚΑΘΑΡΙΣΤΙΚΟΥ ΥΠΕΡΙΣΧΥΕΙ ──────────────────────────────────
{
  const base = { tm: '90', zoni: '2000', orofos: 'third', palaiotita: 'y10_14' };
  const own = enfiaInputs(vals({ ...base, axia: '155.000' }))!;
  ok('αξία από το εκκαθαριστικό: 155.000€', own.value === 155_000 && own.valueFrom === 'statement', own);
  ok('και κρίνει το κλιμάκιο: 20%, 312,52€', enfiaPublicEstimate(own)?.annual === 312.52, enfiaPublicEstimate(own));
  ok('κενή ή μηδέν: υπολογίζεται', enfiaInputs(vals({ ...base, axia: '0' }))!.valueFrom === 'article6');
  const half = enfiaInputs(vals({ ...base, pososto: '50' }))!;
  ok('μερίδιο 50%: η μισή αξία κρίνει τη μείωση', half.share === 74_250 && half.value === 148_500);
  // ΙΔΙΟ ΠΟΣΟ ΣΤΟΝ ΠΙΝΑΚΑ: η συνέχεια γράφει τις ίδιες αξίες στις ρυθμίσεις.
  for (const i of [own, half, enfiaInputs(vals(base))!]) {
    const s = enfiaCarrySettings(i, { sqm: i.sqm, ownership: i.own }, 2026);
    ok('ο πίνακας ελέγχου βγάζει το ίδιο ετήσιο', !!s && enfiaFromSettings(s, 2026, null)?.annual === enfiaPublicEstimate(i)?.annual);
  }
}

console.log(`enfiaArt6: ${pass} έλεγχοι πέρασαν${fail ? `, ${fail} απέτυχαν` : ''}`);
if (fail) process.exit(1);
