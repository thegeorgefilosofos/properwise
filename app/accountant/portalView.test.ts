// npx tsx app/accountant/portalView.test.ts
//
// Η ΟΘΟΝΗ ΤΟΥ ΠΕΛΑΤΗ ΣΤΗΝ ΠΥΛΗ: ό,τι υπολογιζόταν μέσα στο JSX βγαίνει εδώ και
// δοκιμάζεται. Οι δαπάνες ανά κατηγορία (ήταν reduce μέσα στο map της σελίδας),
// το ποσό όπως επικολλάται στο TAXISnet και οι στήλες του πίνακα ανά ακίνητο.
import { expensesByCategory, taxisAmount, propertyRows, afmChangedLine, clientCounts, answeredLabel, NO_CATEGORY } from './portalView';
import { propertyLines, statementTotals, type PortalProperty } from './statement';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

// ── Δαπάνες ανά κατηγορία ──────────────────────────────────────────────────
const cats = expensesByCategory([
  { category: 'Συντήρηση', amount: 100.1, date: '2026-01-01' },
  { category: '', amount: 5, date: '2026-01-02' },
  { category: 'Συντήρηση', amount: 0.2, date: '2026-01-03' },
  { category: 'Ασφάλιστρα', amount: 212.4, date: '2026-01-04' },
]);
ok('μεγαλύτερη πρώτη', cats[0][0] === 'Ασφάλιστρα');
ok('άθροισμα στο λεπτό, όχι 100.30000000000001', cats[1][0] === 'Συντήρηση' && cats[1][1] === 100.3);
ok('κενή κατηγορία γίνεται «Χωρίς κατηγορία»', cats[2][0] === NO_CATEGORY && cats[2][1] === 5);
ok('ο κωδικός λογαριασμού ενώνεται με τη λέξη της δαπάνης', JSON.stringify(expensesByCategory([
  { category: 'electricity', amount: 45.5, date: '' }, { category: 'Ρεύμα', amount: 120.4, date: '' },
])) === JSON.stringify([['Ρεύμα', 165.9]]));
const count = (t: number, g: number) => clientCounts(t, g).join(' · ').replace(/\u00a0/g, ' ');
ok('έξι με κενά: κανένα «κανένας» και κανένα μηδέν', count(6, 6) === '6 πελάτες · 6 με ελλείψεις');
ok('μερικοί έτοιμοι', count(3, 2) === '3 πελάτες · 2 με ελλείψεις · 1 έτοιμος');
ok('ένας, έτοιμος', count(1, 0) === '1 πελάτης · 1 έτοιμος');
ok('η απάντηση με ημερομηνία', answeredLabel('done', '30/12/2026') === 'Απάντησε στις 30/12/2026');
ok('κενή λίστα', expensesByCategory([]).length === 0);
ok('ίσα ποσά: αλφαβητικά, σταθερή σειρά', (() => {
  const t = expensesByCategory([{ category: 'Ρεύμα', amount: 10, date: '' }, { category: 'Νερό', amount: 10, date: '' }]);
  return t[0][0] === 'Νερό' && t[1][0] === 'Ρεύμα';
})());

// ── Το ποσό για επικόλληση στο TAXISnet ─────────────────────────────────────
// Χωρίς διαχωριστικό χιλιάδων και χωρίς σύμβολο: η τελεία των χιλιάδων σε πεδίο
// ποσού διαβάζεται ως υποδιαστολή.
ok('9600 → 9600,00', taxisAmount(9600) === '9600,00');
ok('1238.4 → 1238,40', taxisAmount(1238.4) === '1238,40');
ok('0.1 + 0.2 → 0,30', taxisAmount(0.1 + 0.2) === '0,30');
ok('μισό λεπτό στρογγυλεύει πάνω', taxisAmount(2.005) === '2,01');
ok('μηδέν', taxisAmount(0) === '0,00');

// ── Οι στήλες του πίνακα ανά ακίνητο ────────────────────────────────────────
const P = (o: Partial<PortalProperty>): PortalProperty => ({
  name: 'Α', atak: '1', address: null, prop_type: null, sqm: 50, ownership: 100,
  rent_due: 0, rent_collected: 0, rent_months: 0, rent_monthly: null, expenses: [], stays: [], ...o,
});
const props = [
  P({ name: 'Διαμέρισμα', ownership: 50, rent_due: 9600, rent_collected: 8800, rent_months: 12,
      expenses: [{ category: 'Συντήρηση', amount: 640, date: '2026-03-01' }] }),
  P({ name: 'Στούντιο', atak: null, stays: [{ check_in: '2026-06-03', check_out: '2026-06-10', nights: 7, total: 812, gross_guest_paid: 812, climate_levy: 14, amount_basis: 'gross' }] }),
];
const lines = propertyLines(props, 2026);
const rows = propertyRows(lines);
const t = statementTotals(lines);
ok('μία γραμμή ανά ακίνητο', rows.length === 2);
ok('ενοίκια Ε2 = δεδουλευμένα', rows[0].rent === 9600);
ok('ανείσπρακτα = δεδουλευμένα − εισπραγμένα', rows[0].unpaid === 800);
ok('βραχυχρόνια από το δηλωτέο ακαθάριστο', rows[1].shortGross === lines[1].shortGross && rows[1].shortGross > 0);
ok('αναλογία μόνο όπου υπάρχει συνιδιοκτησία', rows[0].share === 50 && rows[1].share === null);
ok('έσοδα αναλογίας στο 50%', rows[0].incomeShare === 4800);
ok('χωρίς ΑΤΑΚ σημαδεύεται', rows[1].missingAtak && !rows[0].missingAtak);
ok('το άθροισμα των γραμμών είναι τα σύνολα της κατάστασης',
  Math.abs(rows.reduce((s, r) => s + r.income, 0) - t.income) < 0.005
  && Math.abs(rows.reduce((s, r) => s + r.expenses, 0) - t.expenses) < 0.005);
ok('ανείσπρακτα άγνωστα όταν η βάση δεν τα ξεχωρίζει',
  propertyRows(propertyLines([P({ rent_due: undefined, rent_collected: 500 })], 2026))[0].unpaid === null);

// ── Η αλλαγή ΑΦΜ στη λίστα ──────────────────────────────────────────────────
// Ηταν «άλλαξε το ΑΦΜ του σε 23/11/2026»: η ημερομηνία διαβαζόταν ως το νέο ΑΦΜ.
ok('η ημερομηνία είναι πότε, όχι σε τι',
  afmChangedLine('23/11/2026') === 'Ο πελάτης άλλαξε το ΑΦΜ του στις 23/11/2026. Για το myDATA χρειάζεται έλεγχος στο myAADE του γραφείου.');
ok('χωρίς «σε» πριν από την ημερομηνία', !/ σε \d/.test(afmChangedLine('01/02/2026')));

console.log(`portalView: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
