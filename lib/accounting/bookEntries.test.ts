// npx tsx lib/accounting/bookEntries.test.ts
//
// ΤΟ ΑΡΧΕΙΟ ΤΟΥ ΛΟΓΙΣΤΗ ΜΕΣΑ ΣΤΟ ΠΑΚΕΤΟ. Το βιβλίο της χρήσης βγαίνει με τον
// ίδιο κανόνα στη Λογιστική και στο πακέτο ανά ΑΦΜ· γράφεται στη μορφή που
// διάλεξε ο λογιστής. Στο Pylon η δαπάνη μένει χωρίς αριθμό παραστατικού.
import { bookEntries, propertyBook, accountantYearFile } from './bookEntries';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const rent = [
  { paid: true, amount: 500, paid_date: '2026-03-04', due_date: '2026-03-01', period_year: 2026, period_month: 3 },
  { paid: false, amount: 500, paid_date: null, due_date: '2026-04-01', period_year: 2026, period_month: 4 },
  // Δεκέμβριος 2025 που εισπράχθηκε τον Ιανουάριο: ταμειακά ανήκει στο 2026.
  { paid: true, amount: 480, paid_date: '2026-01-08', due_date: '2025-12-01', period_year: 2025, period_month: 12 },
  { paid: true, amount: 0, paid_date: '2026-05-02', due_date: '2026-05-01', period_year: 2026, period_month: 5 },
];
const stays = [
  { check_in: '2026-07-10', total: 300, channel: 'airbnb', gross_guest_paid: 300, platform_fee: 45, climate_levy: 0 },
  { check_in: '2025-08-10', total: 200, channel: 'direct' },
];
const expenses = [
  { date: '2026-02-10', amount: 124, category: 'Ηλεκτρισμός', description: 'ΔΕΗ', supplier_afm: '090000045', store_vendor: 'ΔΕΗ Α.Ε.', vat_amount: 24 },
  { date: '2026-06-01', amount: 0, category: 'Επισκευές', description: 'Μηδέν' },
  { date: '2025-06-01', amount: 99, category: 'Επισκευές', description: 'Πέρσι' },
];

// ── Ο κανόνας του βιβλίου (ίδιος με τη Λογιστική) ─────────────────────────
{
  const e = bookEntries({ rent, stays, expenses, platformFees: [{ date: '2026-07-10', amount: 45, category: 'Προμήθεια πλατφόρμας', description: 'Προμήθεια Airbnb' }] });
  ok('μόνο εισπραγμένα ενοίκια με ποσό', e.filter(x => x.source === 'rent').length === 2);
  ok('ημερομηνία είσπραξης, όχι περιόδου', e.some(x => x.source === 'rent' && x.date === '2026-01-08'));
  ok('η κράτηση μπαίνει με το ακαθάριστο', e.some(x => x.source === 'stay' && x.amount === 300 && x.date === '2026-07-10'));
  ok('η δαπάνη κρατά προμηθευτή, ΑΦΜ και ΦΠΑ', e.some(x => x.type === 'expense' && x.vendor === 'ΔΕΗ Α.Ε.' && x.supplier_afm === '090000045' && x.vat === 24));
  ok('δαπάνη χωρίς ποσό δεν μπαίνει', !e.some(x => x.description === 'Μηδέν'));
  ok('η προμήθεια μπαίνει ως δαπάνη', e.some(x => x.type === 'expense' && x.description === 'Προμήθεια Airbnb'));
}

// ── Το βιβλίο ενός ακινήτου για τη χρήση ─────────────────────────────────
{
  const b = propertyBook({ rent, stays, expenses }, 2026);
  ok('μόνο η χρήση', b.every(x => x.date.startsWith('2026')));
  ok('η περσινή δαπάνη μένει έξω', !b.some(x => x.description === 'Πέρσι'));
  ok('η προμήθεια βγαίνει από τη διαμονή', b.some(x => x.type === 'expense' && x.amount === 45));
  const own = propertyBook({ rent, stays, expenses: [...expenses, { date: '2026-07-31', amount: 40, category: 'Προμήθεια πλατφόρμας', description: 'Δική μου' }] }, 2026);
  ok('δική του προμήθεια τον ίδιο μήνα: καμία δεύτερη', own.filter(x => x.type === 'expense' && /Προμήθεια/.test(x.category)).length === 1);
  ok('σε σειρά ημερομηνίας', b.every((x, i) => i === 0 || b[i - 1].date <= x.date));
}

// ── Το αρχείο στη μορφή του λογιστή ──────────────────────────────────────
{
  const props = [{ rent, stays, expenses }, { rent: [{ paid: true, amount: 700, paid_date: '2026-02-03', due_date: '2026-02-01', period_year: 2026, period_month: 2 }], stays: [], expenses: [] }];
  const csv = accountantYearFile({ year: 2026, owner: 'Μαρία Π.', formatId: null, properties: props });
  ok('χωρίς επιλογή λογιστή: ουδέτερο CSV', csv?.kind === 'csv');
  ok('το CSV έχει και τα δύο ακίνητα', csv?.kind === 'csv' && csv.text.includes('700,00') && csv.text.includes('500,00'));
  ok('το όνομα του αρχείου λέει χρονιά', !!csv && csv.filename.includes('2026'));

  const py = accountantYearFile({ year: 2026, owner: 'Μαρία Π.', formatId: 'pylon_kiniseis', properties: props });
  ok('ο λογιστής διάλεξε Pylon: Pylon', py?.kind === 'xlsx' && py.sheet === 'Κινήσεις');
  if (py?.kind === 'xlsx') {
    const ex = py.rows.filter(r => r.length === 9 && r[5] === 'ΔΕΗ');
    ok('η δαπάνη υπάρχει στο Pylon', ex.length === 1);
    ok('Pylon: η δαπάνη ΧΩΡΙΣ αριθμό παραστατικού', ex[0]?.[2] === '');
    ok('Pylon: τα ενοίκια αριθμούνται σε όλο το ΑΦΜ', py.rows.some(r => r[2] === 'ΕΝΟΙΚΙΟ 3'));
  }
  ok('άγνωστη μορφή: ουδέτερο CSV', accountantYearFile({ year: 2026, owner: 'Χ', formatId: 'kati_allo', properties: props })?.kind === 'csv');
  ok('χρονιά χωρίς κίνηση: κανένα αρχείο', accountantYearFile({ year: 2024, owner: 'Χ', formatId: null, properties: props }) === null);
  ok('χωρίς ακίνητα: κανένα αρχείο', accountantYearFile({ year: 2026, owner: 'Χ', formatId: null, properties: [] }) === null);
}

// ── Συνιδιοκτησία 50%: όλος ο φάκελος στο μερίδιο ─────────────────────────
{
  const lease = Array.from({ length: 11 }, (_, i) => ({ paid: true, amount: 425.5, paid_date: `2026-${String(i + 2).padStart(2, '0')}-01`, due_date: null, period_year: 2026, period_month: i + 2, tenant_id: 't' }));
  const tenants = new Map([['t', { full_name: 'Ενοικιαστής Α', afm: '090000045' }]]);
  const b = propertyBook({ rent: lease, stays: [], ownershipPct: 50, tenants, expenses: [
    { date: '2026-02-10', amount: 124, category: 'Επισκευές', vat_amount: 24 },
    { date: '2026-02-11', amount: 80, category: 'Επισκευές', paid_by: 'tenant' },
    { date: '2026-02-12', amount: 100, category: 'Επισκευές', paid_by: 'co_owner', share_percent: 30 },
  ] }, 2026);
  const sum = (t: string) => Math.round(b.filter(x => x.type === t).reduce((s, x) => s + x.amount, 0) * 100) / 100;
  ok('τα ενοίκια στο μερίδιο, όπως το Ε2', sum('income') === 2340.25);
  ok('οι δαπάνες με τον κανόνα της Λογιστικής', sum('expense') === 92);
  ok('ο ΦΠΑ ακολουθεί το μερίδιο', b.some(x => x.amount === 62 && x.vat === 12));
  ok('το χαρτί ταιριάζει με όλο το ποσό', b.filter(x => x.type === 'income').every(x => x.full === 425.5));
  const f = (formatId: string | null) => accountantYearFile({ year: 2026, owner: 'Ι. Δοκιμής', formatId, properties: [{ rent: lease, stays: [], expenses: [], ownershipPct: 50, tenants }] });
  const csv = f(null);
  ok('CSV: ο ενοικιαστής με το ΑΦΜ του', csv?.kind === 'csv' && csv.text.includes(';Ενοικιαστής Α;090000045;') && csv.text.includes('212,75') && !csv.text.includes('ΧΩΡΙΣ'));
  const py = f('pylon_kiniseis');
  ok('Pylon: το έσοδο μένει χωρίς συναλλασσόμενο', py?.kind === 'xlsx' && py.rows.some(r => r[3] === 'ΧΩΡΙΣ ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ') && !py.rows.some(r => r[3] === 'Ενοικιαστής Α'));
  const none = accountantYearFile({ year: 2026, owner: 'Χ', formatId: null, properties: [{ rent: lease, stays: [], expenses: [] }] });
  ok('άγνωστος ενοικιαστής: τίποτα επινοημένο', none?.kind === 'csv' && none.text.includes('ΧΩΡΙΣ ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ;000000000'));
}

console.log(`bookEntries: ${pass} ok, ${fail} λάθος`);
if (fail) process.exit(1);
