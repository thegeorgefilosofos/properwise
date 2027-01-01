// npx tsx lib/facts/lastYear.test.ts
import { lastYear, FLOW_CATEGORIES } from './lastYear';
import { rentIncome } from './income';
import { propertyStatus } from './status';
import { yearExpenses } from './expenses';
import { mergeLedger, type LedgerBill, type LedgerExpense } from '@/lib/expenses/ledger';
import type { IncomeRent } from '@/lib/income/propertyIncome';
import type { StayAmountLike } from '@/lib/clients/stayAmounts';

let pass = 0, fail = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++; else { fail++; console.error(`✗ ${name}: ${JSON.stringify(got)} αντί για ${JSON.stringify(want)}`); }
};
const rent = (y: number, m: number, paid: boolean, paid_date?: string): IncomeRent => ({
  amount: 650, paid, period_year: y, period_month: m, due_date: `${y}-${String(m).padStart(2, '0')}-05`, paid_date: paid ? paid_date ?? `${y}-${String(m).padStart(2, '0')}-05` : null });
const exp = (id: string, date: string, amount: number, category: string, over: Partial<LedgerExpense> = {}) => ({ id, date, amount, category, paid: true, ...over }) as LedgerExpense;
const led = (e: LedgerExpense[], b: LedgerBill[] = []) => mergeLedger(b, e).entries;

const expenses = [exp('a', '2026-02-18', 800, 'electricity'), exp('b', '2026-09-12', 120.1, 'ΔΕΗ'), exp('c', '2026-10-03', 90.2, 'water'), exp('d', '2025-12-30', 55, 'water')];
const rents = [...Array.from({ length: 11 }, (_, k) => rent(2026, k + 1, true)), rent(2026, 12, false), rent(2025, 12, true)];

// 1. Στο τέλος της χρονιάς, ίδια σύνολα με τις κοινές συναρτήσεις.
const dec = lastYear({ rents, stays: [], entries: led(expenses), today: '2026-12-31' });
eq('έσοδα ίδια με rentIncome', dec.income, rentIncome({ status: propertyStatus({ status_detail: 'rented', rental_mode: 'long_term' }), rents: rents.filter(r => r.period_year === 2026), stays: [], year: 2026, today: '2026-12-31', value: null, estimateMonthly: 650 }).received);
eq('έξοδα ίδια με yearExpenses', dec.expenses, yearExpenses([], expenses, 2026, '2026-12-31').total);
eq('καθαρό', dec.net, 7150 - 1010.3);
eq('πάροχος και κατηγορία μαζί', dec.categories.map(c => [c.label, c.amount]), [['Ρεύμα', 920.1], ['Νερό', 90.2]]);

// 2. Τον Ιανουάριο η εικόνα δεν είναι άδεια.
const jan = lastYear({ rents, stays: [], entries: led(expenses), today: '2027-01-01' });
eq('δώδεκα μήνες, Φεβρουάριος ως Ιανουάριος', [jan.months.length, jan.months[0].key, jan.months[11].key], [12, '2026-02', '2027-01']);
eq('έσοδα Ιανουαρίου', jan.income, 6500);

// 3. Τίποτα από το μέλλον: προπληρωμή με αυριανή ημερομηνία, προγραμματισμένη δαπάνη.
const mid = lastYear({ rents: [rent(2026, 10, true, '2026-10-20')], stays: [], entries: led([exp('x', '2026-10-25', 40, 'water')]), today: '2026-10-05' });
eq('μελλοντικά έξω', [mid.income, mid.expenses], [0, 0]);

// 4. Διαμονή πάνω στην Πρωτοχρονιά: κάθε έτος τις νύχτες του, τίποτα δύο φορές.
const stay = { check_in: '2026-12-30', check_out: '2027-01-03', total_amount: 400, total: 400, amount: 400 } as unknown as StayAmountLike;
const s = lastYear({ rents: [], stays: [stay], entries: [], today: '2027-01-10' });
const whole = s.income;
eq('Δεκέμβριος και Ιανουάριος μισά', [s.months[10].in, s.months[11].in], [whole / 2, whole / 2]);
eq('η διαμονή μετρήθηκε', whole > 0, true);

// 5. Οι πολλές κατηγορίες κλείνουν στο σύνολο.
const many = lastYear({ rents: [], stays: [], today: '2026-12-31',
  entries: led(['electricity', 'water', 'gas', 'internet', 'insurance', 'cleaning', 'Δώρο στον θυρωρό'].map((c, n) => exp(`m${n}`, '2026-05-01', 10.01 * (n + 1), c))) });
eq('τέσσερις και τα υπόλοιπα', [many.categories.length, many.categories.at(-1)?.raw], [FLOW_CATEGORIES + 1, null]);
eq('οι κατηγορίες κάνουν το σύνολο', Math.round(many.categories.reduce((a, c) => a + c.amount, 0) * 100), Math.round(many.expenses * 100));
eq('χωρίς δεδομένα, μηδέν', lastYear({ rents: [], stays: [], entries: [], today: '2026-05-05' }).categories, []);

console.log(`${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
