// npx tsx app/ypologismos-stegastikou-daneiou/shownPlan.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΠΟΣΑ ΤΗΣ ΚΑΡΤΑΣ ΚΛΕΙΝΟΥΝ ΜΕ ΤΟ ΧΕΡΙ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο έλεγχος των υπολογιστών (#870) βρήκε: δόση 750,94 × 300 − 150.000 = 75.282,00,
// ενώ η κάρτα έγραφε τόκους 75.280,61, από τη δόση πριν από τη στρογγυλοποίηση.
// Η μηχανή (lib/tools/stegastiko.ts) μένει ίδια· η όψη γράφει σύνολα από τη
// δόση όπως φαίνεται, ώστε δόση × δόσεις = σύνολο = κεφάλαιο + τόκοι, στο λεπτό.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { mortgagePlan } from '@/lib/tools/stegastiko';
import { shownPlan } from './shownPlan';

let pass = 0; const fail: string[] = [];
const ok = (what: string, cond: boolean) => { if (cond) pass++; else fail.push(what); };
const cents = (x: number) => Math.round(x * 100);

{
  const s = shownPlan(mortgagePlan(150_000, 3.5, 25));
  ok('η δόση όπως φαίνεται: 750,94', cents(s.monthly) === 75_094);
  ok('τόκοι 750,94 × 300 − 150.000 = 75.282,00', cents(s.totalInterest) === 7_528_200);
  ok('σύνολο 750,94 × 300 = 225.282,00', cents(s.totalPaid) === 22_528_200);
}
for (const [a, r, y] of [[150_000, 3.5, 25], [200_000, 4, 30], [120_000, 0, 20], [87_350, 2.87, 17], [300_000, 5.25, 35]] as const) {
  const s = shownPlan(mortgagePlan(a, r, y));
  ok(`${a}/${r}%/${y}: δόση × δόσεις = σύνολο`, cents(s.monthly) * s.months === cents(s.totalPaid));
  ok(`${a}/${r}%/${y}: κεφάλαιο + τόκοι = σύνολο`, cents(a) + cents(s.totalInterest) === cents(s.totalPaid));
}
// Η κάρτα, η γραμμή εκτύπωσης και τα κείμενα της σελίδας παίρνουν τα σύνολα από εδώ.
for (const f of ['app/ypologismos-stegastikou-daneiou/MortgageCalculator.tsx', 'app/ypologismos-stegastikou-daneiou/page.tsx', 'app/en/mortgage-calculator/view.tsx']) {
  const src = readFileSync(f, 'utf8');
  ok(`${f}: τα σύνολα από τη δόση όπως φαίνεται`, src.includes('shownPlan(mortgagePlan('));
  ok(`${f}: κανένα σύνολο απευθείας από τη μηχανή`, !/=\s*mortgagePlan\(/.test(src.replace(/shownPlan\(mortgagePlan\(/g, '')));
}

if (fail.length) { console.error(`\n✗ shownPlan: ${fail.length} αποτυχίες\n`); for (const f of fail) console.error('  ' + f); process.exit(1); }
console.log(`✓ shownPlan: ${pass} έλεγχοι πέρασαν`);
