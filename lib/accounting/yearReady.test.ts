// ═══════════════════════════════════════════════════════════════════════════
// «ΕΤΟΙΜΗ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ»: Ο ΜΕΤΡΗΤΗΣ ΚΑΙ ΤΑ ΤΡΙΑ ΒΗΜΑΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Οι αναμενόμενες τιμές είναι γραμμένες με το χέρι, μετρημένες από τα δεδομένα
// κάθε σκηνής. Κανένα ποσό δεν μπαίνει εδώ: ο μετρητής μετρά ΤΙ λείπει, όχι πόσα.
// ═══════════════════════════════════════════════════════════════════════════
import { yearReady, throughMonthFor, groupRentGaps, type YearReadyInput, type ReadyProperty, type ReadyItem } from './yearReady';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const months = (from: number, to: number, paid = true) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ month: from + i, paid }));

const flat = (over: Partial<ReadyProperty> = {}): ReadyProperty => ({
  id: 'p1', name: 'Διαμέρισμα Α', longTerm: true, rent: months(1, 12), atak: '01234567890', ...over,
});

const base = (over: Partial<YearReadyInput> = {}): YearReadyInput => ({
  year: 2025, throughMonth: 12,
  properties: [flat()],
  expenses: [{ category: 'Συντήρηση' }],
  docs: [{ id: 'd1', title: 'Χαρτί 1', done: true }, { id: 'd2', title: 'Χαρτί 2', done: true }],
  ...over,
});

// ── Ο ΤΕΛΕΥΤΑΙΟΣ ΜΗΝΑΣ ΠΟΥ ΜΕΤΡΑ ─────────────────────────────────────────
ok('περασμένη χρήση: και οι δώδεκα μήνες', throughMonthFor(2025, '2026-11-30') === 12);
ok('φετινή χρήση: ως τον τρέχοντα μήνα', throughMonthFor(2026, '2026-11-30') === 11);
ok('μελλοντική χρήση: κανένας μήνας', throughMonthFor(2027, '2026-11-30') === 0);

// ── ΟΛΑ ΣΤΗ ΘΕΣΗ ΤΟΥΣ ─────────────────────────────────────────────────────
{
  const r = yearReady(base());
  // Ελεγχοι: ενοίκια (1) + κατηγορίες (1) + ΑΤΑΚ/Ε9 (1) + δικαιολογητικά (2) = 5.
  ok('έτοιμη: ready', r.ready === true);
  ok('έτοιμη: 5 από 5', r.done === 5 && r.total === 5);
  ok('έτοιμη: λόγος 1', r.ratio === 1);
  ok('έτοιμη: κανένα βήμα', r.items.length === 0);
  ok('έτοιμη: η φράση λέει τη χρονιά', r.headline === 'Η χρονιά 2025 είναι έτοιμη για τον λογιστή');
}

// ── ΕΝΟΙΚΙΑ ΠΟΥ ΔΕΝ ΕΙΣΠΡΑΧΘΗΚΑΝ ΚΑΤΑ ΜΗΝΑ ─────────────────────────────
// Οι περίοδοι γεννιούνται από τη μίσθωση: ό,τι δεν έχει περίοδο μετά την
// τελευταία δεν ήταν μισθωμένο. Λείπει ο μήνας που έχει περίοδο απλήρωτη, ή
// που λείπει ανάμεσα σε δύο περιόδους.
{
  const rent = [...months(1, 3), { month: 4, paid: false }, ...months(6, 8), { month: 9, paid: false }];
  const r = yearReady(base({ properties: [flat({ rent })] }));
  ok('ενοίκια: όχι έτοιμη', r.ready === false);
  ok('ενοίκια: 4 από 5', r.done === 4 && r.total === 5);
  ok('ενοίκια: πρώτο βήμα στα ενοίκια', r.items[0]?.fix === 'rent' && r.items[0]?.propertyId === 'p1');
  // Απρίλιος (απλήρωτος), Μάιος (κενό ανάμεσα), Σεπτέμβριος (απλήρωτος).
  ok('ενοίκια: λέει πόσοι μήνες λείπουν', r.items[0]?.label === 'Διαμέρισμα Α: 3 μήνες χωρίς είσπραξη');
}
{
  // Η μίσθωση άρχισε τον Απρίλιο: Ιανουάριος ως Μάρτιος δεν λείπουν.
  const r = yearReady(base({ properties: [flat({ rent: months(4, 12) })] }));
  ok('μίσθωση από τον Απρίλιο: έτοιμη', r.ready === true);
}
{
  // Η μίσθωση έληξε τον Ιούνιο: μετά δεν περιμένουμε τίποτα.
  const r = yearReady(base({ properties: [flat({ rent: months(1, 6) })] }));
  ok('μίσθωση ως τον Ιούνιο: έτοιμη', r.ready === true);
}
{
  // Φετινή χρήση: ο Δεκέμβριος έχει περίοδο αλλά δεν έχει έρθει ακόμη.
  const rent = [...months(1, 11), { month: 12, paid: false }];
  const r = yearReady(base({ properties: [flat({ rent })], throughMonth: 11, year: 2026 }));
  ok('φετινή χρήση: ο Δεκέμβριος δεν λείπει ακόμη', r.ready === true);
}
{
  const rent = [...months(1, 11), { month: 12, paid: false }];
  const r = yearReady(base({ properties: [flat({ rent })] }));
  ok('ένας μήνας: ενικός αριθμός', r.items[0]?.label === 'Διαμέρισμα Α: 1 μήνας χωρίς είσπραξη');
}
{
  const r = yearReady(base({ properties: [flat({ rent: [] })] }));
  ok('μίσθωση χωρίς ενοίκια: ζητά να μπουν', r.items[0]?.label === 'Διαμέρισμα Α: πρόσθεσε τα ενοίκια');
}
{
  // Κενό ή ιδιοχρησία: δεν περιμένουμε ενοίκιο, δεν μετρά ως έλεγχος.
  const r = yearReady(base({ properties: [flat({ longTerm: false, rent: [] })] }));
  ok('κενό ακίνητο: χωρίς έλεγχο ενοικίου', r.total === 4 && r.ready === true);
}

// ── ΔΑΠΑΝΕΣ ΧΩΡΙΣ ΚΑΤΗΓΟΡΙΑ (ίδιος κανόνας με τη βάση: κενή κατηγορία) ─────
{
  const r = yearReady(base({ expenses: [{ category: '' }, { category: '  ' }, { category: null }, { category: 'ΔΕΗ' }] }));
  ok('κατηγορίες: όχι έτοιμη', r.ready === false);
  ok('κατηγορίες: βήμα στις Δαπάνες', r.items[0]?.fix === 'expenses');
  ok('κατηγορίες: πλήθος', r.items[0]?.label === '3 δαπάνες χωρίς κατηγορία');
}
{
  const r = yearReady(base({ expenses: [{ category: null }] }));
  ok('μία δαπάνη: ενικός', r.items[0]?.label === '1 δαπάνη χωρίς κατηγορία');
}
{
  const r = yearReady(base({ expenses: [] }));
  ok('καμία δαπάνη: δεν μετρά ως έλεγχος', r.total === 4 && r.ready === true);
}

// ── Ε9: ΤΟ ΑΤΑΚ ΚΑΘΕ ΑΚΙΝΗΤΟΥ ──────────────────────────────────────────────
{
  const r = yearReady(base({ properties: [flat(), flat({ id: 'p2', name: 'Αποθήκη', longTerm: false, rent: [], atak: null })] }));
  ok('ΑΤΑΚ: όχι έτοιμη', r.ready === false);
  ok('ΑΤΑΚ: βήμα στο ακίνητο που λείπει', r.items[0]?.fix === 'property' && r.items[0]?.propertyId === 'p2');
  ok('ΑΤΑΚ: η φράση', r.items[0]?.label === 'Φέρε το Ε9: λείπει το ΑΤΑΚ σε 1 ακίνητο');
}
{
  // Η λίστα των ακινήτων ήρθε χωρίς ΑΤΑΚ: δεν ξέρουμε, άρα δεν κρίνουμε.
  const r = yearReady(base({ properties: [flat({ atak: undefined })] }));
  ok('ΑΤΑΚ άγνωστο: χωρίς έλεγχο', r.total === 4 && r.ready === true);
}
{
  // Το ΑΤΑΚ το κρίνει ο έλεγχος του Ε9· στα δικαιολογητικά δεν μετρά δεύτερη φορά.
  const r = yearReady(base({ docs: [{ id: 'd1', title: 'Χαρτί 1', done: true }, { id: 'd2', title: 'Χαρτί 2', done: true }, { id: 'atak', title: 'ΑΤΑΚ', done: false }] }));
  ok('ΑΤΑΚ μία φορά', r.total === 5 && r.ready === true);
}

// ── myDATA ─────────────────────────────────────────────────────────────────
{
  const r = yearReady(base({ mydata: false }));
  ok('myDATA κλειστό: βήμα', r.items[0]?.fix === 'mydata' && r.total === 6);
  ok('myDATA: η φράση', r.items[0]?.label === 'Σύνδεσε το myDATA μέσω του λογιστή');
}
{
  ok('myDATA χωρίς σημαία: χωρίς έλεγχο', yearReady(base()).total === 5);
  ok('myDATA συνδεδεμένο: μετρά έτοιμο', yearReady(base({ mydata: true })).done === 6);
}

// ── ΔΙΚΑΙΟΛΟΓΗΤΙΚΑ ─────────────────────────────────────────────────────────
{
  const r = yearReady(base({ docs: [{ id: 'd1', title: 'Χαρτί 1', done: true }, { id: 'd2', title: 'Χαρτί 2', done: true }, { id: 'enfia', title: 'Εκκαθαριστικό ΕΝΦΙΑ', done: false }, { id: 'lease', title: 'Δήλωση μίσθωσης', done: false }] }));
  ok('δικαιολογητικά: 2 από 4 λείπουν', r.done === 5 && r.total === 7);
  ok('δικαιολογητικά: το πρώτο με το όνομά του', r.items[0]?.label === 'Εκκαθαριστικό ΕΝΦΙΑ' && r.items[0]?.fix === 'documents');
}

// ── ΤΟ ΠΟΛΥ ΤΡΙΑ ΒΗΜΑΤΑ, ΜΕ ΣΕΙΡΑ ─────────────────────────────────────────
{
  const r = yearReady(base({
    properties: [flat({ rent: [] }), flat({ id: 'p2', name: 'Στούντιο', rent: [...months(1, 5), { month: 6, paid: false }], atak: null })],
    expenses: [{ category: '' }],
    docs: [{ id: 'd1', title: 'Χαρτί 1', done: true }, { id: 'enfia', title: 'Εκκαθαριστικό ΕΝΦΙΑ', done: false }],
    mydata: false,
  }));
  ok('τρία βήματα το πολύ', r.items.length === 3);
  ok('σειρά: ενοίκια, ενοίκια, κατηγορίες', r.items.map(i => i.fix).join(',') === 'rent,rent,expenses');
  // ΚΥΜΑ 1: με δύο ακίνητα η φράση μετρά ακίνητα, όχι βήματα («155 βήματα» στον πάγκο).
  ok('φράση: πόσα ακίνητα είναι έτοιμα και πόσα κοινά βήματα μένουν', r.headline === '0 από 2 ακίνητα έτοιμα για τον λογιστή · 3 κοινά βήματα');
}
{
  const r = yearReady(base({ expenses: [{ category: '' }] }));
  ok('ένα βήμα: ενικός', r.headline === '1 βήμα ως τον λογιστή');
}

// ── ΧΩΡΙΣ ΑΚΙΝΗΤΑ ──────────────────────────────────────────────────────────
{
  const r = yearReady(base({ properties: [], expenses: [], docs: [] }));
  ok('χωρίς ακίνητο: ποτέ «έτοιμη»', r.ready === false && r.ratio === 0);
  ok('χωρίς ακίνητο: ένα βήμα', r.items.length === 1 && r.items[0].fix === 'property');
}

// ── Τα κενά ενοικίων σε μία γραμμή ─────────────────────────────────────────
{
  const gap = (id: string): ReadyItem => ({ key: `rent:${id}`, label: `${id}: 3 μήνες χωρίς είσπραξη`, fix: 'rent', propertyId: id });
  const doc: ReadyItem = { key: 'doc:e2', label: 'Ε2', fix: 'documents' };
  const g = groupRentGaps([gap('A'), doc, gap('B'), gap('C')], n => `${n} ακίνητα με μήνες χωρίς είσπραξη`);
  ok('τρία κενά: μία γραμμή με πλήθος', g.length === 2 && g[0].label === '3 ακίνητα με μήνες χωρίς είσπραξη');
  ok('η γραμμή κρατά τη θέση του πρώτου και ανοίγει το πρώτο ακίνητο', g[0].fix === 'rent' && g[0].propertyId === 'A');
  ok('τα άλλα βήματα μένουν όπως ήταν', g[1] === doc);
  const one = groupRentGaps([gap('A'), doc], n => `${n}`);
  ok('ένα κενό: μένει όπως ήταν', one.length === 2 && one[0].label === 'A: 3 μήνες χωρίς είσπραξη');
}
// ═══ ΚΥΜΑ 1: ΠΟΛΛΑ ΑΚΙΝΗΤΑ, Η ΦΡΑΣΗ ΜΕΤΡΑ ΑΚΙΝΗΤΑ ═══════════════════════════
{
  const r = yearReady(base({
    properties: [flat(), flat({ id: 'p2', name: 'Στούντιο', rent: [...months(1, 9), { month: 10, paid: false }, { month: 11, paid: false }, { month: 12, paid: false }], atak: '' })],
  }));
  ok('πολλά ακίνητα: «1 από 2 ακίνητα έτοιμα»', r.headline === '1 από 2 ακίνητα έτοιμα για τον λογιστή');
  ok('πολλά ακίνητα: τα πλήθη', r.propsReady === 1 && r.propsTotal === 2);
  const g = r.groups ?? [];
  ok('βήματα ανά ακίνητο: μία ομάδα για όποιο δεν είναι έτοιμο', g.length === 1 && g[0].propertyId === 'p2' && g[0].name === 'Στούντιο');
  ok('βήματα ανά ακίνητο: ενοίκια και ΑΤΑΚ του ίδιου', g[0]?.items.map(i => i.key).join() === 'rent:p2,e9:p2');
  ok('βήματα ανά ακίνητο: χωρίς το όνομα μπροστά, το λέει η ομάδα', g[0]?.items[0].label === '3 μήνες χωρίς είσπραξη');
  ok('βήματα ανά ακίνητο: ο αναγνώστης οθόνης ακούει και το ακίνητο', g[0]?.items[0].aria === 'Στούντιο: 3 μήνες χωρίς είσπραξη');
  ok('ο δακτύλιος μένει ίδιος: ένα βήμα Ε9 για όλα', r.total === 6 && r.done === 4);
}
{
  const r = yearReady(base({ properties: [flat(), flat({ id: 'p2', name: 'Στούντιο' })], mydata: false }));
  ok('όλα τα ακίνητα έτοιμα, μένει κοινό βήμα', r.headline === '2 από 2 ακίνητα έτοιμα για τον λογιστή · 1 κοινό βήμα');
  ok('κοινά βήματα: δική τους ομάδα χωρίς ακίνητο', (r.groups ?? []).length === 1 && r.groups![0].propertyId === undefined && r.groups![0].items[0].fix === 'mydata');
}
{
  const r = yearReady(base({ properties: [flat(), flat({ id: 'p2', name: 'Στούντιο', rent: [] })] }), {
    firstProperty: '', addRent: n => `${n}: add the rent`, monthsUnpaid: () => '', uncategorised: () => '', doc: () => undefined,
    e9: () => '', mydata: '', ready: () => '', steps: () => '',
    props: (x, n, common) => `${x} of ${n} properties ready for your accountant${common ? ` · ${common} shared` : ''}`,
    addRentShort: 'Add the rent', monthsUnpaidShort: () => '', e9Short: 'Bring in form E9: the ATAK is missing', commonGroup: 'All properties',
  });
  ok('αγγλικά: ίδια πλήθη, άλλο κείμενο', r.headline === '1 of 2 properties ready for your accountant');
  ok('αγγλικά: το βήμα της ομάδας', r.groups?.[0].items[0].label === 'Add the rent');
}
{
  const r = yearReady(base({ expenses: [{ category: '' }] }));
  ok('ένα ακίνητο: η φράση μένει σε βήματα', r.headline === '1 βήμα ως τον λογιστή' && r.groups === undefined);
}

console.log(`accounting/yearReady.test.ts: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
