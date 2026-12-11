// npx tsx lib/expenses/openFirst.test.ts
//
// Οι Δαπάνες ανοίγουν στις «Ανοιχτές» όποτε υπάρχουν, με τις ληξιπρόθεσμες
// πρώτες· και το πλακίδιο του μήνα, όταν ο μήνας είναι μηδέν, λέει την επόμενη.
import { openBillsFirst, nextUp, nextUpTile, dayIn, type NextUp } from './openFirst';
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
  const n = nextUp(list, TODAY);
  ok(n?.title === 'soon', 'επόμενη: η πιο κοντινή που δεν έληξε');
  ok(nextUp([e('nodue', { due: null, date: '2026-12-03' })], TODAY)?.title === 'nodue', 'χωρίς λήξη μετρά η ημερομηνία');
  ok(nextUp([e('today', { due: TODAY })], TODAY)?.title === 'today', 'λήγει σήμερα: είναι επόμενη');
}

// «Επόμενη»: χωρίς ανεξόφλητη μπροστά, η επόμενη αναμενόμενη πάγια χρέωση.
{
  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  const hist = months.map(m => e(`dei${m}`, { paid: true, date: `${m}-12`, vendor: 'ΔΕΗ', title: 'ΔΕΗ', amount: 60 }));
  const n = nextUp(hist, '2026-11-25');
  ok(n !== null && n.date === '2026-12-12' && n.amount === 60 && n.vendor === 'ΔΕΗ', `αναμενόμενη πάγια (${JSON.stringify(n)})`);
  const withBill = nextUp([...hist, e('soon', { due: '2026-11-28', vendor: 'ΕΥΔΑΠ', amount: 45.5 })], '2026-11-25');
  ok(withBill?.date === '2026-11-28' && withBill.vendor === 'ΕΥΔΑΠ', 'ανεξόφλητη μπροστά: προηγείται');
  ok(nextUp([], '2026-11-25') === null, 'τίποτα: κενό');
}

// Αξιολόγηση #748 (R2): η πρόβλεψη λέγεται πρόβλεψη· και καμία 31η Φεβρουαρίου.
{
  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  const hist = months.map(m => e(`x${m}`, { paid: true, date: `${m}-12`, vendor: 'ΔΕΗ', title: 'ΔΕΗ', amount: 60 }));
  ok(nextUp(hist, '2026-11-25')?.predicted === true, 'από το ιστορικό: predicted');
  ok(nextUp([e('soon', { due: '2026-11-28' })], '2026-11-25')?.predicted === false, 'ανεξόφλητη: όχι predicted');
  const late = ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01'].map(m => e(`y${m}`, { paid: true, date: `${m}-${m === '2026-09' || m === '2026-11' ? '30' : '31'}`, vendor: 'Νερό', title: 'Νερό', amount: 20, category: 'Νερό' }));
  const n = nextUp(late, '2027-01-31');
  ok(n !== null && n.date === '2027-02-28', `τέλος μήνα: κόβεται στην τελευταία μέρα (${n?.date})`);
}

// Αξιολόγηση #748 (F4): η μέρα κόβεται απευθείας, όχι επειδή το ιστορικό δίνει ως 28.
{
  ok(dayIn('2027-02', 31) === '2027-02-28', `31 Φεβρουαρίου → 28 (${dayIn('2027-02', 31)})`);
  ok(dayIn('2028-02', 30) === '2028-02-29', `δίσεκτο: 30 Φεβρουαρίου → 29 (${dayIn('2028-02', 30)})`);
  ok(dayIn('2027-04', 31) === '2027-04-30', `31 Απριλίου → 30 (${dayIn('2027-04', 31)})`);
  ok(dayIn('2027-03', 31) === '2027-03-31', 'ο Μάρτιος κρατά την 31η');
}
// Το πλακίδιο: πρόβλεψη με «Αναμένεται» και «≈», χρέωση με «Επόμενη» και σκέτο ποσό.
{
  const words = { next: 'Επόμενη', expected: 'Αναμένεται' };
  const money = (n: number) => `${n},00€`;
  const base: NextUp = { title: 'Νερό', vendor: 'Νερό', category: 'Νερό', amount: 20, date: '2027-02-28', predicted: true };
  const t = nextUpTile(base, words, money);
  ok(t.label === 'Αναμένεται' && t.value === '≈\u00a020,00€', `πρόβλεψη: «${t.label}» «${t.value}»`);
  const b = nextUpTile({ ...base, predicted: false }, words, money);
  ok(b.label === 'Επόμενη' && b.value === '20,00€', `χρέωση: «${b.label}» «${b.value}»`);
}

console.log(`\nexpenses/openFirst.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
