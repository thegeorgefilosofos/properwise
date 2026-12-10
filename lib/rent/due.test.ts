// npx tsx lib/rent/due.test.ts
//
// ΑΝΕΙΣΠΡΑΚΤΟ ΕΙΝΑΙ ΜΟΝΟ ΟΤΙ ΕΧΕΙ ΗΔΗ ΛΗΞΕΙ. Η Λογιστική μετρούσε ως
// «Ανείσπρακτα» κάθε γραμμή του έτους μαζί με τον Δεκέμβριο: στις 24/11/2026 ο
// πάγκος (accounting-owner, p1, 450€ τον μήνα, εξοφλημένοι Ιαν.-Αυγ.) έγραφε
// 1.800,00€ (4 × 450) εκεί που οι ληξιπρόθεσμες είναι τρεις (Σεπ., Οκτ., Νοε.).
import { rentDueSplit } from './due';
import { portfolio } from '../../scripts/perf-bench/data';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, extra = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (extra ? ` (${extra})` : '')); } };

// Η σκηνή του πάγκου, γραμμένη με το χέρι: 12 δόσεις των 450€ με λήξη στις 5 του μήνα, εξοφλημένες ως τον Αύγουστο.
const year = 2026;
const rows = Array.from({ length: 12 }, (_, i) => ({
  period_year: year, period_month: i + 1, amount: 450, paid: i + 1 <= 8,
  due_date: `${year}-${String(i + 1).padStart(2, '0')}-05`,
}));

const nov24 = rentDueSplit(rows, year, '2026-11-24');
ok('24/11: ληξιπρόθεσμα 1.350€ (Σεπ., Οκτ., Νοε.)', nov24.uncollected === 1350, String(nov24.uncollected));
ok('24/11: ο Δεκέμβριος αναμένεται, δεν μετρά', nov24.notYetDue === 450, String(nov24.notYetDue));
ok('24/11: οφειλόμενα ως σήμερα 11 × 450', nov24.due === 4950, String(nov24.due));
ok('24/11: εισπραγμένα 8 × 450', nov24.collected === 3600, String(nov24.collected));

// Λήξη μέσα στον τρέχοντα μήνα αλλά μετά από σήμερα: η περίοδος έχει έρθει, μετρά.
const late = rentDueSplit([{ period_year: year, period_month: 11, amount: 500, paid: false, due_date: '2026-11-28' }], year, '2026-11-24');
ok('περίοδος του τρέχοντος μήνα: οφειλόμενη', late.uncollected === 500 && late.notYetDue === 0);

// Προκαταβολή: λήξη πριν από την περίοδο της (π.χ. Δεκέμβριος με λήξη 20/11).
const early = rentDueSplit([{ period_year: year, period_month: 12, amount: 300, paid: false, due_date: '2026-11-20' }], year, '2026-11-24');
ok('λήξη πριν από σήμερα: οφειλόμενη ακόμη κι αν η περίοδος είναι μελλοντική', early.uncollected === 300);

// Χρήση που έκλεισε: όλα οφειλόμενα.
const past = rentDueSplit(rows.map(r => ({ ...r, period_year: 2025, due_date: r.due_date.replace('2026', '2025') })), 2025, '2026-11-24');
ok('κλειστή χρήση: όλες οι ανεξόφλητες μετρούν', past.uncollected === 1800 && past.notYetDue === 0);

// Μελλοντική χρήση: τίποτα οφειλόμενο.
const fut = rentDueSplit(rows.map(r => ({ ...r, period_year: 2027, paid: false, due_date: r.due_date.replace('2026', '2027') })), 2027, '2026-11-24');
ok('μελλοντική χρήση: μηδέν ανείσπρακτα', fut.uncollected === 0 && fut.notYetDue === 5400);

// Εξοφλημένη δόση πριν λήξει: εισπραγμένη, όχι «αναμένεται».
const prepaid = rentDueSplit([{ period_year: year, period_month: 12, amount: 450, paid: true, due_date: '2026-12-05' }], year, '2026-11-24');
ok('προπληρωμένος Δεκέμβριος: ούτε ανείσπρακτο ούτε αναμενόμενο', prepaid.uncollected === 0 && prepaid.notYetDue === 0);

// Προπληρωμένος Δεκέμβριος δεν σβήνει ανεξόφλητο Νοέμβριο.
const mixed = rentDueSplit([
  { period_year: year, period_month: 11, amount: 450, paid: false, due_date: '2026-11-05' },
  { period_year: year, period_month: 12, amount: 450, paid: true, due_date: '2026-12-05' },
], year, '2026-11-24');
ok('προπληρωμή δεν συμψηφίζει ληξιπρόθεσμη δόση', mixed.uncollected === 450, String(mixed.uncollected));

// Το μίσθωμα, όχι η δόση: οι υπηρεσίες δεν είναι ενοίκιο.
const split = rentDueSplit([{ period_year: year, period_month: 10, amount: 500, base_rent: 450, paid: false, due_date: '2026-10-05' }], year, '2026-11-24');
ok('μετρά το base_rent', split.uncollected === 450);

// Ο ΙΔΙΟΣ Ο ΠΑΓΚΟΣ (scripts/perf-bench/data.ts), ακίνητο p1 της σκηνής accounting-owner,
// στο «σήμερα» του πάγκου (BENCH_NOW, scripts/perf-bench/build-mobile.mjs).
type BenchRent = { property_id: string; period_year: number; period_month: number; amount: number; paid: boolean; due_date: string };
const benchRent = (portfolio(6).rows.rent_payments as BenchRent[]).filter(r => r.property_id === 'p1');
const bench = rentDueSplit(benchRent, 2026, '2026-11-24');
ok('πάγκος accounting-owner 24/11/2026: ανείσπρακτα 1.350,00€', bench.uncollected === 1350, String(bench.uncollected));
ok('πάγκος accounting-owner 24/11/2026: αναμένονται 450,00€ (Δεκέμβριος)', bench.notYetDue === 450, String(bench.notYetDue));

ok('κενό: μηδέν', rentDueSplit([], year, '2026-11-24').uncollected === 0);
ok('άλλο έτος αγνοείται', rentDueSplit(rows, 2025, '2026-11-24').due === 0);

console.log(fail === 0 ? `✓ rent/due: ${pass} έλεγχοι πέρασαν` : `✗ rent/due: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);
