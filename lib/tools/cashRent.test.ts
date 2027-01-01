// npx tsx lib/tools/cashRent.test.ts
// Ενοίκιο στο χέρι: τα ποσά του reel και της σελίδας βγαίνουν από την ίδια κλίμακα
// και την ίδια επιστροφή ενοικίου με κάθε άλλη οθόνη.
import { cashRentLoss, CASH_RENT_YEAR } from './cashRent';
import { REBATE } from '../guides/rentRebate';
import { rentalIncomeTax, rentalBracketsForYear } from '../billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '../billing/presumptive';

let pass = 0, fail = 0;
const ok = (c: boolean, m: string) => { if (c) pass++; else { fail++; console.log(`  ✗ ${m}`); } };

for (const [monthly, total] of [[400, 436], [500, 545], [600, 654], [700, 763], [800, 872], [1000, 890]]) {
  const got = cashRentLoss({ monthly, rebate: true }).total;
  ok(got === total, `${monthly}€ τον μήνα: περίμενα ${total}, βγήκε ${got}`);
}

// Ο ιδιοκτήτης χάνει τη διαφορά φόρου με και χωρίς την έκπτωση και όταν αλλάζει κλιμάκιο.
const b = rentalBracketsForYear(CASH_RENT_YEAR);
for (const monthly of [700, 1020, 1800, 3100]) {
  const g = monthly * 12;
  const want = rentalIncomeTax(g, b) - rentalIncomeTax(g * (1 - PRESUMPTIVE_DEDUCTION_RATE), b);
  ok(Math.abs(cashRentLoss({ monthly, rebate: false }).owner - want) < 0.006, `${monthly}€: φόρος ιδιοκτήτη`);
}

const none = cashRentLoss({ monthly: 700, rebate: false });
ok(none.tenant === 0 && none.owner === 63 && none.total === 63, 'χωρίς δικαίωμα επιστροφής ο ενοικιαστής δεν χάνει τίποτα');
ok(cashRentLoss({ monthly: 2000, rebate: true }).tenant === REBATE.cap, 'πάνω από το πλαφόν χάνεται το πλαφόν');
for (const monthly of [0, -5, NaN]) ok(cashRentLoss({ monthly, rebate: true }).total === 0, `${monthly} δίνει μηδέν`);

console.log(`${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
