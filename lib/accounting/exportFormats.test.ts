// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΡΧΕΙΟ ΤΟΥ ΛΟΓΙΣΤΗ, ΣΤΗ ΜΟΡΦΗ ΠΟΥ ΔΙΑΛΕΞΕ ΕΚΕΙΝΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Ονόματα και ΑΦΜ επινοημένα· το 000000000 είναι το «χωρίς ΑΦΜ» της μορφής.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, readdirSync } from 'node:fs';
import {
  EXPORT_FORMATS, DEFAULT_FORMAT, resolveFormat, readyFormatIds, movementsFromBook, buildExport,
  type BookLine, type ExportMovement,
} from './exportFormats';
import { EXPORT_FORMAT_WORDS } from '@/lib/analytics/events';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const book: BookLine[] = [
  { date: '2025-01-05', type: 'income', category: 'Ενοίκιο', description: 'Ενοίκιο Ιαν 2025', amount: 450, source: 'rent' },
  { date: '2025-02-05', type: 'income', category: 'Ενοίκιο', description: 'Ενοίκιο Φεβ 2025', amount: 450, source: 'rent' },
  { date: '2025-03-10', type: 'expense', category: 'Συντήρηση', description: 'Επισκευή θερμοσίφωνα', amount: 124, source: 'expense', supplier_afm: '999999999', vendor: 'Υδραυλικός Δοκιμής', vat: 24 },
  { date: '2025-04-01', type: 'expense', category: 'Κοινόχρηστα', description: '', amount: 35.5, source: 'expense', supplier_afm: '12345', vendor: null },
];

// ── ΑΠΟ ΤΟ ΒΙΒΛΙΟ ΣΕ ΚΙΝΗΣΕΙΣ ─────────────────────────────────────────────
const mv = movementsFromBook(book, { owner: 'Ελένη Δοκιμαστική' });
{
  const none = {} as ExportMovement;
  const [r1 = none, r2 = none, e1 = none, e2 = none] = mv;
  ok('ενοίκιο: παραστατικό ΕΝΟΙΚΙΟ με αύξοντα', r1.doc === 'ΕΝΟΙΚΙΟ 1' && r2.doc === 'ΕΝΟΙΚΙΟ 2');
  ok('ενοίκιο: χωρίς αντισυμβαλλόμενο', r1.counterparty === 'ΧΩΡΙΣ ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ' && r1.afm === '000000000');
  ok('ενοίκιο: αιτιολογία ο εκμισθωτής', r1.reason === 'Ελένη Δοκιμαστική');
  ok('ενοίκιο: καθαρή = σύνολο, ΦΠΑ 0', r1.net === 450 && r1.vat === 0 && r1.total === 450);
  ok('δαπάνη: ο προμηθευτής και το ΑΦΜ του', e1.counterparty === 'Υδραυλικός Δοκιμής' && e1.afm === '999999999');
  ok('δαπάνη: καθαρή = σύνολο μείον ΦΠΑ', e1.net === 100 && e1.vat === 24 && e1.total === 124);
  ok('δαπάνη: αιτιολογία η περιγραφή', e1.reason === 'Επισκευή θερμοσίφωνα');
  ok('δαπάνη: ΑΦΜ που δεν είναι εννέα ψηφία γίνεται 000000000', e2.afm === '000000000');
  ok('δαπάνη χωρίς περιγραφή: αιτιολογία η κατηγορία', e2.reason === 'Κοινόχρηστα');
  ok('δαπάνη χωρίς προμηθευτή: χωρίς αντισυμβαλλόμενο', e2.counterparty === 'ΧΩΡΙΣ ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ');
  ok('δαπάνη χωρίς ΦΠΑ: καθαρή = σύνολο', e2.net === 35.5 && e2.vat === 0);
  ok('δαπάνη: δεν επινοείται αριθμός παραστατικού', e1.doc === '' && e2.doc === '');
}
{
  const [r = {} as ExportMovement] = movementsFromBook([book[0]], {});
  ok('χωρίς όνομα εκμισθωτή: αιτιολογία η περιγραφή', r.reason === 'Ενοίκιο Ιαν 2025');
  const [x = {} as ExportMovement] = movementsFromBook([{ ...book[2], vat: 500 }], {});
  ok('ΦΠΑ πάνω από το σύνολο: δεν βγαίνει αρνητική καθαρή', x.vat === 0 && x.net === 124);
}

// ── Ο ΚΑΤΑΛΟΓΟΣ ─────────────────────────────────────────────────────────────
ok('προεπιλογή: το ουδέτερο αρχείο', DEFAULT_FORMAT === 'neutral_csv');
ok('έτοιμες μορφές: Pylon και ουδέτερο', readyFormatIds().join(',') === 'pylon_kiniseis,neutral_csv');
ok('άγνωστη μορφή: η προεπιλογή', resolveFormat('kati_allo').id === 'neutral_csv');
ok('κενή μορφή: η προεπιλογή', resolveFormat(null).id === 'neutral_csv');
ok('μορφή «σύντομα»: η προεπιλογή, ποτέ ψεύτικο αρχείο', resolveFormat('epsilon').id === 'neutral_csv');
ok('Pylon: βρίσκεται', resolveFormat('pylon_kiniseis').id === 'pylon_kiniseis');
{
  const soon = EXPORT_FORMATS.filter(f => f.status === 'soon');
  ok('οι άλλοι πάροχοι: σημειωμένοι «σύντομα»', soon.length >= 3);
  ok('«σύντομα»: χωρίς κατασκευαστή αρχείου', soon.every(f => !('build' in f)));
}
{
  // Ο έλεγχος της βάσης δέχεται ΑΚΡΙΒΩΣ τις έτοιμες μορφές.
  const dir = 'supabase/migrations';
  const f = readdirSync(dir).find(n => n.includes('o_logistis_dialegei_ti_morfi_pairnei'));
  const sql = f ? readFileSync(`${dir}/${f}`, 'utf8') : '';
  const m = /check \(format in \(([^)]*)\)\)/.exec(sql);
  const ids = m ? m[1].split(',').map(s => s.trim().replace(/'/g, '')) : [];
  ok('η βάση και ο κατάλογος δέχονται τις ίδιες μορφές', ids.join(',') === readyFormatIds().join(','));
}

ok('η μέτρηση ξέρει κάθε έτοιμη μορφή', EXPORT_FORMAT_WORDS.join(',') === readyFormatIds().join(','));

// ── PYLON «ΚΙΝΗΣΕΙΣ» ───────────────────────────────────────────────────────
{
  const file = buildExport('pylon_kiniseis', { year: 2025, owner: 'Ελένη Δοκιμαστική', movements: mv });
  ok('Pylon: αρχείο xlsx', file.kind === 'xlsx' && file.filename.endsWith('.xlsx'));
  if (file.kind === 'xlsx') {
    const rows = file.rows;
    ok('Pylon: εννέα στήλες στην επικεφαλίδα', rows[0].length === 9);
    ok('Pylon: η επικεφαλίδα με τη σειρά της μορφής', JSON.stringify(rows[0]) === JSON.stringify([
      '', '', 'Παραστατικό', 'Όνομα Συναλλασσόμενου', 'ΑΦΜ Συναλλασσόμενου', 'Αιτιολογία',
      'Καθαρή Αξία Εγγραφής', 'Αξία Φ.Π.Α. Εγγραφής', 'Συνολική Αξία Εγγραφής',
    ]));
    ok('Pylon: πρώτα η ομάδα των εσόδων', rows[1][0] === 'Κωδικός Κίνησης: ΕΣ - Έσοδο');
    ok('Pylon: γραμμή ενοικίου όπως στο παράδειγμα της μορφής', JSON.stringify(rows[2]) === JSON.stringify([
      '2025-01-05 00:00:00', '', 'ΕΝΟΙΚΙΟ 1', 'ΧΩΡΙΣ ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ', '000000000', 'Ελένη Δοκιμαστική', 450, 0, 450,
    ]));
    ok('Pylon: μετά η ομάδα των εξόδων', rows[4][0] === 'Κωδικός Κίνησης: ΕΞ - Έξοδο');
    ok('Pylon: γραμμή δαπάνης', JSON.stringify(rows[5]) === JSON.stringify([
      '2025-03-10 00:00:00', '', '', 'Υδραυλικός Δοκιμής', '999999999', 'Επισκευή θερμοσίφωνα', 100, 24, 124,
    ]));
    ok('Pylon: τα ποσά είναι αριθμοί, όχι κείμενο', typeof rows[5][6] === 'number');
    ok('Pylon: όλες οι γραμμές', rows.length === 7);
  }
  const onlyIncome = buildExport('pylon_kiniseis', { year: 2025, owner: '', movements: mv.slice(0, 2) });
  ok('Pylon: ομάδα χωρίς γραμμές δεν γράφεται', onlyIncome.kind === 'xlsx' && !onlyIncome.rows.some(r => r[0] === 'Κωδικός Κίνησης: ΕΞ - Έξοδο'));
}

// ── ΟΥΔΕΤΕΡΟ CSV ──────────────────────────────────────────────────────────
{
  const file = buildExport('neutral_csv', { year: 2025, owner: 'Ελένη Δοκιμαστική', movements: mv });
  ok('CSV: αρχείο csv', file.kind === 'csv' && file.filename.endsWith('.csv'));
  if (file.kind === 'csv') {
    ok('CSV: ξεκινά με BOM', file.text.charCodeAt(0) === 0xFEFF);
    const lines = file.text.slice(1).split('\r\n');
    ok('CSV: επικεφαλίδα', lines[0] === 'Ημερομηνία;Είδος;Παραστατικό;Αντισυμβαλλόμενος;ΑΦΜ;Αιτιολογία;Καθαρή αξία;ΦΠΑ;Σύνολο');
    ok('CSV: ελληνικά δεκαδικά, χωρίς διαχωριστικό χιλιάδων', lines[3] === '10/03/2025;Έξοδο;;Υδραυλικός Δοκιμής;999999999;Επισκευή θερμοσίφωνα;100,00;24,00;124,00');
    ok('CSV: έσοδο', lines[1] === '05/01/2025;Έσοδο;ΕΝΟΙΚΙΟ 1;ΧΩΡΙΣ ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ;000000000;Ελένη Δοκιμαστική;450,00;0,00;450,00');
    ok('CSV: μία γραμμή ανά κίνηση', lines.length === 5);
  }
  const big: ExportMovement = { kind: 'expense', date: '2025-05-01', doc: '', counterparty: '=HYPERLINK("x")', afm: '000000000', reason: 'Α;Β', net: 1234.5, vat: 0, total: 1234.5 };
  const f2 = buildExport('neutral_csv', { year: 2025, owner: '', movements: [big] });
  const line = (f2.kind === 'csv' ? f2.text.slice(1).split('\r\n')[1] : '') ?? '';
  ok('CSV: ο τύπος δεν εκτελείται', line.includes(`"'=HYPERLINK(""x"")"`));
  ok('CSV: το ερωτηματικό μέσα σε κελί δεν σπάει στήλη', line.includes('"Α;Β"'));
  ok('CSV: χιλιάδες χωρίς τελεία', line.endsWith(';1234,50;0,00;1234,50'));
}

console.log(`accounting/exportFormats.test.ts: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
