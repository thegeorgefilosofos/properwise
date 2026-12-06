// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΡΧΕΙΟ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ, ΣΤΗ ΜΟΡΦΗ ΠΟΥ ΔΙΑΛΕΞΕ Ο ΛΟΓΙΣΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΠΟΙΟΣ ΔΙΑΛΕΓΕΙ. Ο λογιστής, μία φορά, στον χώρο του
// (`accountant_export_prefs`, 20261130100000). Ο ιδιοκτήτης δεν βλέπει ποτέ
// επιλογή προγράμματος: πατά ένα κουμπί και το αρχείο βγαίνει στη μορφή του
// λογιστή του. Χωρίς λογιστή ή χωρίς επιλογή, βγαίνει το ουδέτερο CSV.
//
// ΚΑΤΑΛΟΓΟΣ, ΟΧΙ ΔΙΑΚΛΑΔΩΣΗ. Κάθε μορφή είναι μία εγγραφή με τον δικό της
// κατασκευαστή. Ο επόμενος πάροχος μπαίνει ως εγγραφή, όταν ξέρουμε τη δομή
// του από τον ίδιο ή από λογιστή που την εισάγει. Ως τότε φαίνεται ως
// «σύντομα», χωρίς κατασκευαστή: καμία στήλη δεν επινοείται.
//
// ΤΙ ΞΕΡΟΥΜΕ ΓΙΑ ΤΟ PYLON. Μόνο τη δομή του αρχείου «Κινήσεις» που έστειλε
// λογιστής (εννέα στήλες, ομάδες ΕΣ/ΕΞ, «ΕΝΟΙΚΙΟ ν» με «ΧΩΡΙΣ
// ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ» και ΑΦΜ 000000000). Καμία κλήση σε πρόγραμμα παρόχου και
// καμία αποσυμπίληση. Μένει ανοιχτό ότι ο λογιστής πρέπει να επιβεβαιώσει πως
// η ίδια μορφή είναι και μορφή ΕΙΣΑΓΩΓΗΣ.
//
// ΚΑΘΑΡΟ ΑΡΧΕΙΟ. Χωρίς βιβλιοθήκη Excel και χωρίς DOM: εδώ βγαίνουν γραμμές
// και κείμενο· τα γράφει σε αρχείο η οθόνη (app/dashboard/components/accountantFile.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { cents } from '@/lib/core/money';
import { csvCell } from '@/lib/core/csv';
import { safeFilename } from '@/lib/core/download';

/** Μία γραμμή του βιβλίου της Λογιστικής (lib/accounting/ledger `LedgerInput`). */
export interface BookLine {
  date: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  source?: string;
  supplier_afm?: string | null;
  /** Ο προμηθευτής της δαπάνης (`expenses.store_vendor`). */
  vendor?: string | null;
  /** Ο ΦΠΑ μέσα στο ποσό (`expenses.vat_amount`). */
  vat?: number | null;
}

/** Μία κίνηση, ουδέτερη ως προς τη μορφή. Κάθε μορφή τη γράφει με τον τρόπο της. */
export interface ExportMovement {
  kind: 'income' | 'expense';
  /** YYYY-MM-DD */
  date: string;
  /** Σειρά και αριθμός παραστατικού. Κενό όταν δεν τον ξέρουμε. */
  doc: string;
  counterparty: string;
  /** Εννέα ψηφία· `000000000` όταν δεν υπάρχει. */
  afm: string;
  reason: string;
  net: number;
  vat: number;
  total: number;
}

export interface ExportInput { year: number; owner: string; movements: readonly ExportMovement[] }

export type ExportFile =
  | { kind: 'xlsx'; filename: string; sheet: string; rows: (string | number)[][] }
  | { kind: 'csv'; filename: string; text: string };

export interface ReadyFormat {
  id: string;
  label: string;
  /** Μία φράση για τον λογιστή, κάτω από την επιλογή. */
  note: string;
  status: 'ready';
  build: (input: ExportInput) => ExportFile;
}
export interface SoonFormat { id: string; label: string; status: 'soon' }
export type ExportFormat = ReadyFormat | SoonFormat;

/** Χωρίς αντισυμβαλλόμενο, όπως στο αρχείο «Κινήσεις». */
export const NO_PARTY = 'ΧΩΡΙΣ ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ';
export const NO_AFM = '000000000';

const afmOr0 = (v: string | null | undefined) => {
  const s = String(v ?? '').trim();
  return /^\d{9}$/.test(s) ? s : NO_AFM;
};

/**
 * Από το βιβλίο σε κινήσεις.
 *
 *   · ενοίκιο: «ΕΝΟΙΚΙΟ ν», χωρίς αντισυμβαλλόμενο, αιτιολογία ο εκμισθωτής,
 *     ΦΠΑ μηδέν (όπως το παράδειγμα της μορφής)·
 *   · άλλο έσοδο (κράτηση): «ΕΣΟΔΟ ν», ίδια λογική·
 *   · δαπάνη: ο προμηθευτής και το ΑΦΜ του, καθαρή = σύνολο μείον ΦΠΑ. Αριθμός
 *     παραστατικού ΔΕΝ επινοείται: η εφαρμογή δεν τον κρατά ακόμη.
 */
export function movementsFromBook(book: readonly BookLine[], opts: { owner?: string }): ExportMovement[] {
  let rentNo = 0, incomeNo = 0;
  const owner = String(opts.owner ?? '').trim();
  return book.map(b => {
    const total = cents(Number(b.amount) || 0);
    if (b.type === 'income') {
      const doc = b.source === 'rent' ? `ΕΝΟΙΚΙΟ ${++rentNo}` : `ΕΣΟΔΟ ${++incomeNo}`;
      return { kind: 'income', date: b.date, doc, counterparty: NO_PARTY, afm: NO_AFM, reason: owner || b.description, net: total, vat: 0, total };
    }
    const v = cents(Number(b.vat) || 0);
    const vat = v > 0 && v <= total ? v : 0;
    return {
      kind: 'expense', date: b.date, doc: '',
      counterparty: String(b.vendor ?? '').trim() || NO_PARTY,
      afm: afmOr0(b.supplier_afm),
      reason: String(b.description ?? '').trim() || b.category,
      net: cents(total - vat), vat, total,
    };
  });
}

// ── PYLON «ΚΙΝΗΣΕΙΣ» ───────────────────────────────────────────────────────
const PYLON_HEAD = [
  '', '', 'Παραστατικό', 'Όνομα Συναλλασσόμενου', 'ΑΦΜ Συναλλασσόμενου', 'Αιτιολογία',
  'Καθαρή Αξία Εγγραφής', 'Αξία Φ.Π.Α. Εγγραφής', 'Συνολική Αξία Εγγραφής',
];
const PYLON_GROUPS: { kind: ExportMovement['kind']; title: string }[] = [
  { kind: 'income', title: 'Κωδικός Κίνησης: ΕΣ - Έσοδο' },
  { kind: 'expense', title: 'Κωδικός Κίνησης: ΕΞ - Έξοδο' },
];

function pylon(input: ExportInput): ExportFile {
  const rows: (string | number)[][] = [PYLON_HEAD];
  for (const g of PYLON_GROUPS) {
    const ms = input.movements.filter(m => m.kind === g.kind);
    if (!ms.length) continue;
    rows.push([g.title]);
    for (const m of ms) rows.push([`${m.date} 00:00:00`, '', m.doc, m.counterparty, m.afm, m.reason, m.net, m.vat, m.total]);
  }
  return { kind: 'xlsx', sheet: 'Κινήσεις', rows, filename: `${safeFilename(`Κινήσεις Pylon ${input.year} ${input.owner}`)}.xlsx` };
}

// ── ΟΥΔΕΤΕΡΟ CSV ──────────────────────────────────────────────────────────
// Ελληνικό ερωτηματικό ως διαχωριστικό, κόμμα στα δεκαδικά, καμία τελεία
// χιλιάδων (ένας αναλυτής την παίρνει για υποδιαστολή), BOM για το Excel.
const CSV_HEAD = ['Ημερομηνία', 'Είδος', 'Παραστατικό', 'Αντισυμβαλλόμενος', 'ΑΦΜ', 'Αιτιολογία', 'Καθαρή αξία', 'ΦΠΑ', 'Σύνολο'];
const csvAmount = (n: number) => cents(n).toFixed(2).replace('.', ',');
const csvDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

function neutral(input: ExportInput): ExportFile {
  const lines = [CSV_HEAD, ...input.movements.map(m => [
    csvDate(m.date), m.kind === 'income' ? 'Έσοδο' : 'Έξοδο', m.doc, m.counterparty, m.afm, m.reason,
    csvAmount(m.net), csvAmount(m.vat), csvAmount(m.total),
  ])].map(cells => cells.map(c => csvCell(c)).join(';'));
  return { kind: 'csv', text: '﻿' + lines.join('\r\n'), filename: `${safeFilename(`Κινήσεις ${input.year} ${input.owner}`)}.csv` };
}

// ── Ο ΚΑΤΑΛΟΓΟΣ ───────────────────────────────────────────────────────────
export const EXPORT_FORMATS: readonly ExportFormat[] = [
  { id: 'pylon_kiniseis', label: 'Pylon (Κινήσεις)', note: 'Εννέα στήλες, ομάδες ΕΣ και ΕΞ, για μία εισαγωγή στο Pylon.', status: 'ready', build: pylon },
  { id: 'neutral_csv', label: 'Excel / CSV για κάθε πρόγραμμα', note: 'Ελληνικά δεκαδικά, UTF-8. Ανοίγει σε κάθε λογιστικό πρόγραμμα.', status: 'ready', build: neutral },
  { id: 'epsilon', label: 'Epsilon Net', status: 'soon' },
  { id: 'softone', label: 'SoftOne', status: 'soon' },
  { id: 'singular', label: 'Singular / Entersoft', status: 'soon' },
];

export const DEFAULT_FORMAT = 'neutral_csv';

const isReady = (f: ExportFormat): f is ReadyFormat => f.status === 'ready';

/** Οι μορφές που βγάζουν αρχείο. Ιδιες ακριβώς με τον έλεγχο της βάσης. */
export const readyFormatIds = (): string[] => EXPORT_FORMATS.filter(isReady).map(f => f.id);

/** Η μορφή που θα βγει. Αγνωστη, κενή ή «σύντομα»: η προεπιλογή. */
export function resolveFormat(id: string | null | undefined): ReadyFormat {
  const f = EXPORT_FORMATS.find(x => x.id === id);
  if (f && isReady(f)) return f;
  return EXPORT_FORMATS.find(x => x.id === DEFAULT_FORMAT) as ReadyFormat;
}

export const buildExport = (id: string | null | undefined, input: ExportInput): ExportFile => resolveFormat(id).build(input);
