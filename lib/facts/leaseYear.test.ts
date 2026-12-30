// npx tsx lib/facts/leaseYear.test.ts
import { lastLeaseMonth, leaseMonthsOf, leaseYearIncome } from './leaseYear';
import { annualIncomeForTax } from './taxIncome';

let n = 0, fail = 0;
const ok = (name: string, c: boolean) => { n++; if (!c) { fail++; console.error('✗ ' + name); } };
const ym = (y: number, m: number) => y * 12 + m - 1;
const rent = (m: number, amount: number, paid = true) => ({ amount, paid, period_year: 2026, period_month: m, due_date: `2026-${String(m).padStart(2, '0')}-01`, paid_date: paid ? `2026-${String(m).padStart(2, '0')}-01` : null });
const run = (from: number, to: number, amount: number, paid = true) => Array.from({ length: to - from + 1 }, (_, i) => rent(from + i, amount, paid));

ok('30/09 μετά από 01/10: τελευταίος ο Σεπτέμβριος', lastLeaseMonth('2023-10-01', '2026-09-30') === ym(2026, 9));
ok('λήξη γραμμένη 01/10: κανένας μήνας παραπάνω', lastLeaseMonth('2023-10-01', '2026-10-01') === ym(2026, 9));
ok('15/12 έως 14/12', lastLeaseMonth('2024-12-15', '2026-12-14') === ym(2026, 11));
ok('31/01 έως 28/02: ένας μήνας', lastLeaseMonth('2026-01-31', '2026-02-28') === ym(2026, 1));
ok('μήνες έτους', leaseMonthsOf({ monthly: 1, start: '2026-03-01' }, 2026).length === 10 && leaseMonthsOf({ monthly: 1, start: '2027-01-01' }, 2026).length === 0 && leaseMonthsOf({ monthly: 1 }, 2026).length === 12);

ok('από 01/03, 550,50€: 5.505€', leaseYearIncome({ rents: run(3, 12, 550.5), leases: [{ monthly: 550.5, start: '2026-03-01' }], year: 2026 }) === 5505);
ok('χωρίς δόσεις ακόμη, οι μήνες της', leaseYearIncome({ rents: [], leases: [{ monthly: 620, start: '2026-09-01' }], year: 2026 }) === 2480);
ok('αύξηση μέσα στη χρονιά', leaseYearIncome({ rents: [...run(1, 9, 480), ...run(10, 12, 500)], leases: [{ monthly: 500, start: '2025-01-01' }], year: 2026 }) === 5820);
ok('καθυστερημένη δόση δεν μικραίνει το έτος', leaseYearIncome({ rents: [...run(1, 9, 650), rent(10, 650, false)], leases: [{ monthly: 650, start: '2020-01-01' }], year: 2026 }) === 7800);
ok('δύο συγκάτοικοι', leaseYearIncome({ rents: [], leases: [{ monthly: 400, start: '2026-10-01' }, { monthly: 400, start: '2026-10-01' }], year: 2026 }) === 2400);
ok('τριμηνιαία, μία δόση στο έτος', leaseYearIncome({ rents: [rent(10, 1500)], leases: [{ monthly: 500, start: '2026-10-01' }], year: 2026 }) === 1500);
ok('τριμηνιαίες όλο το έτος', leaseYearIncome({ rents: [rent(1, 1500), rent(4, 1500), rent(7, 1500), rent(10, 1500)], leases: [{ monthly: 500, start: '2025-01-01' }], year: 2026 }) === 6000);

const tax = (leases: { monthly: number; start?: string; end?: string }[], rents = [] as ReturnType<typeof rent>[]) => annualIncomeForTax({ status: 'rent_long', rents, stays: [], year: 2026, today: '2026-12-30', leaseMonthly: leases[0].monthly, leases });
ok('ο φόρος πατά στους μήνες της μίσθωσης', tax([{ monthly: 550.5, start: '2026-03-01' }], run(3, 12, 550.5)).annual === 5505);
ok('μίσθωση από του χρόνου: μηδέν φέτος', tax([{ monthly: 700, start: '2027-01-01' }]).annual === 0);
ok('ολόκληρη χρονιά όπως πριν', tax([{ monthly: 650, start: '2020-01-01' }]).annual === 7800);
console.log(`${n - fail} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
