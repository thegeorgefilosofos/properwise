// npx tsx lib/home/firstLook.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΜΑΤΙΑ: ΤΑ ΝΟΥΜΕΡΑ ΜΕ ΠΑΡΑΔΕΙΓΜΑΤΑ ΓΡΑΜΜΕΝΑ ΜΕ ΤΟ ΧΕΡΙ ΚΑΙ ΜΕ ΤΗ ΜΗΧΑΝΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο φόρος ελέγχεται δύο φορές: ως ίδιος με τον υπολογιστή φόρου ενοικίων
// (rentTaxFigures) και απέναντι σε λογαριασμό στο χέρι, κλιμάκιο προς
// κλιμάκιο, με την τεκμαρτή έκπτωση 5%. Η προθεσμία είναι η πρώτη του
// ημερολογίου από σήμερα και ο φάκελος ο μετρητής της οθόνης του λογιστή.
// ═══════════════════════════════════════════════════════════════════════════
import { firstLookTax } from './firstLook';
import { firstLookFacts, firstLookFolder } from './firstLookFacts';
import { rentTaxFigures } from '@/lib/tools/rentTax';
import { rentalBracketsForYear } from '@/lib/billing/greekTax';
import { taxObligationsHorizon } from '@/lib/tax/greekTaxCalendar';
import { dossierCompleteness } from '@/lib/facts/completeness';
import { fmtFor } from '@/lib/core/format';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const cents = (a: number, b: number) => Math.abs(a - b) < 0.005;

// ── 1. Ο ΦΟΡΟΣ: Η ΜΗΧΑΝΗ ΚΑΙ ΤΟ ΧΕΡΙ ────────────────────────────────────────
// Η κλίμακα του 2026 (ν. 5246/2025): 15% ως 12.000, 25% ως 24.000, 35% ως
// 36.000, 45% πάνω. Η δοκιμή κοκκινίζει αν αλλάξει η κλίμακα χωρίς να
// ξαναγραφτούν τα παραδείγματα.
ok('η κλίμακα του 2026 είναι αυτή που μετρούν τα παραδείγματα',
  JSON.stringify(rentalBracketsForYear(2026).map(b => [b.to, b.rate])) === JSON.stringify([[12000, 0.15], [24000, 0.25], [36000, 0.35], [null, 0.45]]));
const HAND: [number, number, string][] = [
  // 600 × 12 = 7.200· −5% = 6.840· × 15% = 1.026,00
  [600, 1026, '1.026,00€'],
  // 1.500 × 12 = 18.000· −5% = 17.100· 1.800 + 5.100 × 25% = 3.075,00
  [1500, 3075, '3.075,00€'],
  // 4.000 × 12 = 48.000· −5% = 45.600· 1.800 + 3.000 + 4.200 + 9.600 × 45% = 13.320,00
  [4000, 13320, '13.320,00€'],
  // 180,28 × 12 = 2.163,36· −5% = 2.055,192· × 15% = 308,2788 → 308,28€
  [180.28, 308.2788, '308,28€'],
];
for (const [rent, tax, shown] of HAND) {
  ok(`${rent}€/μήνα: ίδιος με τον υπολογιστή`, firstLookTax(rent, 2026) === rentTaxFigures(rent, 12, 2026, true).tax);
  ok(`${rent}€/μήνα: ${shown} στο χέρι`, cents(firstLookTax(rent, 2026), tax));
  ok(`${rent}€/μήνα: γράφεται «${shown}»`, fmtFor('el').fe(firstLookTax(rent, 2026)) === shown);
}
ok('μηδέν και αρνητικό: μηδέν φόρος', firstLookTax(0, 2026) === 0 && firstLookTax(-100, 2026) === 0);
ok('στα αγγλικά με τη γραφή της γλώσσας', fmtFor('en').fe(firstLookTax(600, 2026)) === '€1,026.00');

// ── 2. Η ΠΡΟΘΕΣΜΙΑ ───────────────────────────────────────────────────────────
for (const today of ['2026-12-23', '2027-03-01', '2027-07-15']) {
  const f = firstLookFacts(o => o.title, today);
  const first = taxObligationsHorizon(today, 'long_term').find(o => o.date >= today);
  ok(`${today}: η πρώτη προθεσμία του ημερολογίου`, !!f.deadline && f.deadline.date === first?.date && f.deadline.title === first?.title);
  const ms = Date.parse(`${f.deadline?.date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`);
  ok(`${today}: οι ημέρες ως εκεί (${f.deadline?.days})`, f.deadline?.days === Math.round(ms / 86_400_000) && (f.deadline?.days ?? -1) >= 0);
}
{
  // Ένα παράδειγμα στο χέρι: 23/12/2026 → 31/12/2026, οκτώ ημέρες.
  const f = firstLookFacts(o => o.title, '2026-12-23');
  ok('23/12/2026: 31/12/2026 σε 8 ημέρες', f.deadline?.date === '2026-12-31' && f.deadline.days === 8);
  ok('23/12/2026: χρονιά εισοδήματος 2026', f.year === 2026);
}

// ── 3. Ο ΦΑΚΕΛΟΣ ─────────────────────────────────────────────────────────────
{
  const e = firstLookFolder(false), r = firstLookFolder(true);
  const engine = dossierCompleteness({ form: 'individual', books: 'none', properties: [{ name: '', status: 'rent_long' }], ticked: [], data: { rent: true, stays: false, costs: false } });
  ok('ο ίδιος μετρητής με την οθόνη του λογιστή', r.done === engine.done && r.total === engine.total);
  ok('με το ενοίκιο ο φάκελος προχωρά', r.done > e.done && r.total === e.total);
  ok('κανένα έτοιμο χωρίς ενοίκιο', e.done === 0);
  ok('όσα λείπουν για τη δήλωση είναι υποσύνολο', r.blockingYours <= r.blocking && r.blocking <= r.total - r.done);
}

console.log(`firstLook: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
