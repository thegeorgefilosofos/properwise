// ═══════════════════════════════════════════════════════════════════════════
// EPSILON NET «FAST IMPORT»: ΤΟ ΦΥΛΛΟ «ΕΓΓΡΑΦΕΣ / ΑΡΘΡΑ»
// ─────────────────────────────────────────────────────────────────────────
// Το δείγμα φτιάχνεται από την προδιαγραφή του κατασκευαστή:
//   Epsilon Net, «Fast Import», https://kb.epsilonnet.gr/ld/wp-content/uploads/2022/10/Fast-Import-Hl.pdf
//   (ανέβηκε 10/2022· PDF της 01/12/2015, 27 σελίδες)
//   · σ. 7, §4.1.2: ξεχωριστό φύλλο ανά τύπο, κεφαλίδα ΜΟΝΟ η πρώτη γραμμή,
//     υποδιαστολή το κόμμα·
//   · σ. 8-9, §4.1.3.1: τα ονόματα των πεδίων· Κύκλωμα 0 = Γενικής, Ημερομηνία
//     DD/MM/YYYY, Χρέωση/Πίστωση 0 = Χρέωση, 1 = Πίστωση.
// Οι λογαριασμοί, τα ποσά και τα ονόματα είναι επινοημένα.
// ═══════════════════════════════════════════════════════════════════════════
import { epsilonFastImport } from './exportFormats';
import { buildJournal, type JournalLine } from './journal';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const lines: JournalLine[] = [
  { art: 1, date: '2025-01-05', code: '38', account: 'Ταμειακά διαθέσιμα', description: 'Είσπραξη ενοικίου Ιανουαρίου', debit: 450, credit: 0, doc: 'ΕΝΟΙΚΙΟ 1' },
  { art: 1, date: '2025-01-05', code: '71.04', account: 'Άλλα λειτουργικά έσοδα', description: 'Είσπραξη ενοικίου Ιανουαρίου', debit: 0, credit: 450, doc: 'ΕΝΟΙΚΙΟ 1' },
  { art: 2, date: '2025-03-10', code: '64.09', account: 'Επισκευές', description: 'Επισκευή θερμοσίφωνα', debit: 1234.5, credit: 0 },
  { art: 2, date: '2025-03-10', code: '38', account: 'Ταμειακά διαθέσιμα', description: 'Επισκευή θερμοσίφωνα', debit: 0, credit: 1234.5 },
];

const HEAD = [
  'Κύκλωμα Λογιστικής', 'Κωδικός', 'Κωδικός είδους Κίνησης', 'Ημερομηνία', 'Αιτιολογία', 'Παραστατικό',
  'Κωδικός Υποκαταστήματος', 'Λογαριασμός', 'Χρέωση/Πίστωση Άρθρου Γενικής Λογιστικής',
  'Ποσό Άρθρου Γενικής Λογιστικής', 'Αιτιολογία Άρθρου Γενικής Λογιστικής',
];

{
  const file = epsilonFastImport({ year: 2025, label: 'Μάρτιος', lines });
  ok('αρχείο xlsx', file.kind === 'xlsx' && file.filename.endsWith('.xlsx'));
  ok('όνομα αρχείου με χρονιά και περίοδο, στα ελληνικά', file.filename.includes('Epsilon') && file.filename.includes('2025') && file.filename.includes('Μάρτιος'));
  if (file.kind === 'xlsx') {
    const rows = file.rows;
    ok('φύλλο εγγραφών/άρθρων (το «/» δεν επιτρέπεται σε όνομα φύλλου)', file.sheet === 'Εγγραφές - Άρθρα');
    ok('κεφαλίδα: τα ονόματα των πεδίων του §4.1.3.1, αυτούσια', JSON.stringify(rows[0]) === JSON.stringify(HEAD));
    ok('κεφαλίδα μόνο στην πρώτη γραμμή, μία γραμμή ανά κίνηση', rows.length === 5);
    ok('χρέωση ενοικίου', JSON.stringify(rows[1]) === JSON.stringify([
      0, 1, 14, '05/01/2025', 'Είσπραξη ενοικίου Ιανουαρίου', 'ΕΝΟΙΚΙΟ 1', 0, '38', 0, '450,00', 'Είσπραξη ενοικίου Ιανουαρίου',
    ]));
    ok('πίστωση ενοικίου, ίδιος κωδικός άρθρου', JSON.stringify(rows[2]) === JSON.stringify([
      0, 1, 14, '05/01/2025', 'Είσπραξη ενοικίου Ιανουαρίου', 'ΕΝΟΙΚΙΟ 1', 0, '71.04', 1, '450,00', 'Είσπραξη ενοικίου Ιανουαρίου',
    ]));
    ok('δαπάνη χωρίς παραστατικό: κενό, όχι επινοημένο', rows[3][5] === '' && rows[3][1] === 2);
    ok('ποσό με κόμμα υποδιαστολής, χωρίς διαχωριστικό χιλιάδων', rows[3][9] === '1234,50');
    ok('ημερομηνία DD/MM/YYYY ως κείμενο, όχι αριθμός του Excel', rows[3][3] === '10/03/2025');
    ok('κανένα ποσό με τελεία', rows.slice(1).every(r => !String(r[9]).includes('.')));
    const sum = (art: number, side: number) => rows.slice(1)
      .filter(r => r[1] === art && r[8] === side)
      .reduce((s, r) => s + Math.round(Number(String(r[9]).replace(',', '.')) * 100), 0);
    ok('κάθε άρθρο ισοσκελίζεται: χρέωση = πίστωση', [1, 2].every(a => sum(a, 0) === sum(a, 1) && sum(a, 0) > 0));
  }
}

{
  // Από το πραγματικό ημερολόγιο: δόση δανείου με τρία σκέλη, ένα άρθρο.
  const j = buildJournal({
    incomes: [{ date: '2025-02-05', amount: 450 }],
    expenses: [],
    loanPayments: [{ date: '2025-02-28', amount: 300, interest: 80.25 }],
  });
  const file = epsilonFastImport({ year: 2025, label: '', lines: j });
  const rows = file.kind === 'xlsx' ? file.rows.slice(1) : [];
  ok('δόση δανείου: τρεις γραμμές με τον ίδιο κωδικό άρθρου', rows.filter(r => r[1] === 2).length === 3);
  ok('δόση δανείου: τόκος 80,25, χρεολύσιο 219,75, ταμείο 300,00', JSON.stringify(rows.filter(r => r[1] === 2).map(r => [r[7], r[8], r[9]])) === JSON.stringify([
    ['65.01', 0, '80,25'], ['52', 0, '219,75'], ['38', 1, '300,00'],
  ]));
  const total = (side: number) => rows.filter(r => r[8] === side).reduce((s, r) => s + Math.round(Number(String(r[9]).replace(',', '.')) * 100), 0);
  ok('όλο το αρχείο ισοσκελίζεται', total(0) === total(1) && total(0) === 75000);
}

console.log(`accounting/epsilonFastImport.test.ts: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
