// npx tsx lib/expenses/openFirst.test.ts
//
// Οι Δαπάνες ανοίγουν στις «Ανοιχτές» όποτε υπάρχουν, με τις ληξιπρόθεσμες
// πρώτες· και το πλακίδιο του μήνα, όταν ο μήνας είναι μηδέν, λέει την επόμενη.
import { openBillsFirst, nextBill } from './openFirst';
import type { LedgerEntry } from './ledger';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const e = (key: string, o: Partial<LedgerEntry>): LedgerEntry => ({
  key, billId: null, expenseId: null, date: '2026-11-01', due: null, title: key, amount: 10, paid: false,
  category: 'Ρεύμα', group: null, recurring: false, vendor: null, ...o,
});
const TODAY = '2026-11-25';
const list = [
  e('paid', { paid: true, due: null, date: '2026-11-02' }),
  e('later', { due: '2026-12-20', date: '2026-12-01' }),
  e('late-new', { due: '2026-11-20' }),
  e('soon', { due: '2026-11-28', vendor: 'ΕΥΔΑΠ', amount: 45.5 }),
  e('late-old', { due: '2026-10-28' }),
];

{
  const r = openBillsFirst(list, TODAY).map(x => x.key).join();
  ok(r === 'late-old,late-new,soon,later', `ληξιπρόθεσμες πρώτες, μετά με τη λήξη (${r})`);
  ok(!openBillsFirst(list, TODAY).some(x => x.paid), 'οι πληρωμένες δεν είναι ανοιχτές');
  ok(openBillsFirst([], TODAY).length === 0, 'χωρίς γραμμές, κενό');
  const keep = openBillsFirst(list, TODAY, k => k.key === 'paid').map(x => x.key);
  ok(keep[keep.length - 1] === 'paid', 'η μόλις πληρωμένη μένει, τελευταία, για να φανεί το «Πληρώθηκε»');
}
{
  const n = nextBill(list, TODAY);
  ok(n?.key === 'soon', 'επόμενη: η πιο κοντινή που δεν έληξε');
  ok(nextBill(list.filter(x => x.key !== 'soon' && x.key !== 'later'), TODAY) === null, 'μόνο ληξιπρόθεσμες: καμία επόμενη');
  ok(nextBill([e('nodue', { due: null, date: '2026-12-03' })], TODAY)?.key === 'nodue', 'χωρίς λήξη μετρά η ημερομηνία');
  ok(nextBill([e('today', { due: TODAY })], TODAY)?.key === 'today', 'λήγει σήμερα: είναι επόμενη');
}

console.log(`\nexpenses/openFirst.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
