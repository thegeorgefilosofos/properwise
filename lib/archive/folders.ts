// ═══════════════════════════════════════════════════════════════════════════
// ΦΑΚΕΛΟΣ 2.0: ΟΚΤΩ ΦΑΚΕΛΟΙ ΠΟΥ ΒΛΕΠΕΙ Ο ΧΡΗΣΤΗΣ, ΥΠΟΛΟΓΙΣΜΕΝΟΙ
// ─────────────────────────────────────────────────────────────────────────
// Δύο ταξινομίες, όχι τρεις: τα 17 ράφια που αποθηκεύονται στη βάση
// (ARCHIVE_CATEGORIES, lib/billing/documents.ts) και τα είδη του λεξιλογίου
// (KINDS, naming.ts). Οι οκτώ φάκελοι βγαίνουν εδώ από το είδος και είναι οι
// ίδιοι παντού: φόρμα σάρωσης (shelves.ts), στήλη «Φάκελος» του Excel, πρώτο
// επίπεδο του δέντρου (tree.ts). Δεν αποθηκεύεται τίποτα καινούργιο.
//
// Εδώ ζει και ο ΕΝΑΣ μετρητής («αρχείο είναι ό,τι έχει χαρτί») μαζί με το
// ταίριασμα λογαριασμού και σαρωμένου χαρτιού του.
//
// Καθαρή λογική, χωρίς React ή Supabase.
// ═══════════════════════════════════════════════════════════════════════════
import { foldKey, type ArchiveKind } from './naming';

export type ArchiveFolder =
  | 'lease' | 'taxes' | 'bills' | 'expenses' | 'insurance' | 'property' | 'warranties' | 'photos';

/** Οι οκτώ φάκελοι, με τη σειρά που φαίνονται. */
export const ARCHIVE_FOLDERS: readonly { key: ArchiveFolder; label: string }[] = [
  { key: 'lease',      label: 'Μίσθωση' },
  { key: 'taxes',      label: 'Φόροι' },
  { key: 'bills',      label: 'Λογαριασμοί' },
  { key: 'expenses',   label: 'Δαπάνες' },
  { key: 'insurance',  label: 'Ασφάλιση' },
  { key: 'property',   label: 'Ακίνητο' },
  { key: 'warranties', label: 'Εγγυήσεις' },
  { key: 'photos',     label: 'Φωτογραφίες' },
];

// Κάθε είδος σε ΕΝΑΝ φάκελο. Ο τύπος `Record<ArchiveKind, …>` κάνει τον
// μεταγλωττιστή να ζητά φάκελο για κάθε νέο είδος του λεξιλογίου.
const FOLDER_OF_KIND: Record<ArchiveKind, ArchiveFolder> = {
  'Ρεύμα': 'bills', 'Νερό': 'bills', 'Φυσικό αέριο': 'bills', 'Internet': 'bills', 'Κοινόχρηστα': 'bills',
  'Συνδρομές': 'bills', 'Λογαριασμός': 'bills',
  'Δημοτικά τέλη': 'taxes', 'ΕΝΦΙΑ': 'taxes', 'Ε1': 'taxes', 'Ε2': 'taxes', 'Ε3': 'taxes', 'Ε9': 'taxes',
  'Εκκαθαριστικό φόρου': 'taxes', 'Φορολογικά': 'taxes',
  'Συντήρηση ασανσέρ': 'expenses', 'Συντήρηση πισίνας': 'expenses', 'Ηλεκτρολόγος': 'expenses',
  'Υδραυλικός': 'expenses', 'Κηπουρός': 'expenses', 'Καθαρισμός': 'expenses', 'Απεντόμωση': 'expenses',
  'Κλιματισμός': 'expenses', 'Ασφάλεια και φύλαξη': 'expenses', 'Συντήρηση': 'expenses',
  'Ανακαίνιση': 'expenses', 'Τιμολόγιο': 'expenses', 'Προμήθεια πλατφόρμας': 'expenses', 'Λοιπά': 'expenses',
  'Μισθωτήριο': 'lease', 'Είσπραξη ενοικίου': 'lease', 'Μισθωτής': 'lease',
  'Ασφαλιστήριο': 'insurance',
  'Τίτλος ιδιοκτησίας': 'property', 'Τεχνική έκθεση': 'property', 'ΠΕΑ': 'property', 'Έγγραφο': 'property',
  'Εξοπλισμός': 'warranties',
};

/** Ο φάκελος ενός είδους. Οι φωτογραφίες χώρων πάνε πάντα στις Φωτογραφίες. */
export function folderOfKind(kind: string | null | undefined, isPhoto = false): ArchiveFolder {
  if (isPhoto) return 'photos';
  return (kind && FOLDER_OF_KIND[kind as ArchiveKind]) || 'property';
}

const LABEL = ARCHIVE_FOLDERS.reduce((a, f) => { a[f.key] = f.label; return a; }, {} as Record<ArchiveFolder, string>);
/** Το όνομα του φακέλου, όπως το βλέπει ο χρήστης. */
export const folderLabel = (k: ArchiveFolder): string => LABEL[k];
/** Η θέση του φακέλου στη σειρά (για ταξινόμηση). */
export const folderRank = (label: string): number => {
  const i = ARCHIVE_FOLDERS.findIndex(f => f.label === label);
  return i < 0 ? ARCHIVE_FOLDERS.length : i;
};

// ── Δάνεια και τράπεζα ──────────────────────────────────────────────────
// Η δόση δανείου και τα τραπεζικά δεν είναι δαπάνη συντήρησης: είναι χαρτιά του
// ακινήτου, όπως ο τίτλος του. Το λεξιλόγιο δεν έχει είδος γι' αυτά (πέφτουν
// στα «Λοιπά»), οπότε ο φάκελος κρίνεται από το κείμενο της δαπάνης.
const BANK = /δανει|δανεισ|τραπεζ|(^|[^a-z])(loan|bank)([^a-z]|$)/u;

/** Ο φάκελος μιας δαπάνης: δάνεια και τράπεζα στο Ακίνητο, αλλιώς από το είδος. */
export function folderOfExpense(kind: string, ...texts: (string | null | undefined)[]): ArchiveFolder {
  return texts.some(t => BANK.test(foldKey(t || ''))) ? 'property' : folderOfKind(kind);
}

// ── ΕΝΑΣ ΜΕΤΡΗΤΗΣ ──────────────────────────────────────────────────────────
// «20 αρχεία» στους Μήνες και «6» στους Φακέλους: οι Μήνες μετρούσαν και τους
// λογαριασμούς χωρίς χαρτί. Αρχείο είναι ό,τι έχει χαρτί: ανεβασμένο έγγραφο
// (ακόμη κι αν ο σύνδεσμός του δεν υπογράφηκε τώρα) ή συνημμένο. Τα υπόλοιπα
// είναι εγγραφές που περιμένουν το χαρτί τους.
export const hasPaper = (i: { raw?: unknown; url?: string | null }): boolean => !!(i.raw || i.url);

/** Ό,τι χρειάζεται το ταίριασμα χαρτιού και εγγραφής· όλα προαιρετικά. */
export interface PaperInput {
  raw?: unknown;
  url?: string | null;
  source?: string;
  kind?: string;
  value?: number | null;
  /** ISO ημερομηνία: έκδοση του χαρτιού, λήξη του λογαριασμού. */
  date?: string | null;
}

/** Τα γενικά είδη δεν λένε ποιο ακριβώς χαρτί είναι· ταιριάζουν με κάθε είδος. */
const GENERIC = new Set(['Λογαριασμός', 'Τιμολόγιο', 'Έγγραφο', 'Λοιπά']);
/** Το ράφι των φορολογικών είναι γενικό ΜΟΝΟ μέσα στους Φόρους (δόση ΕΝΦΙΑ, δημοτικά τέλη). */
const TAX_GENERIC = 'Φορολογικά';
const sameKind = (a: string, b: string): boolean =>
  a === b || GENERIC.has(a) || GENERIC.has(b)
  || (a === TAX_GENERIC && folderOfKind(b) === 'taxes') || (b === TAX_GENERIC && folderOfKind(a) === 'taxes');
/** Πόσες μέρες χωρίζουν το χαρτί από τη λήξη του λογαριασμού του, το πολύ. */
const NEAR_DAYS = 62;
const day = (iso: string | null | undefined): number | null => {
  const t = iso ? Date.parse(iso.slice(0, 10)) : NaN;
  return Number.isFinite(t) ? Math.round(t / 86_400_000) : null;
};
const rawOf = (raw: unknown) =>
  (raw && typeof raw === 'object' ? raw : {}) as { period_from?: string | null; period_to?: string | null; doc_date?: string | null };

/**
 * ΤΟ ΧΑΡΤΙ ΚΑΙ Η ΕΓΓΡΑΦΗ ΤΟΥ. Η σάρωση ενός λογαριασμού γράφει έγγραφο ΚΑΙ
 * λογαριασμό (planDocSave) χωρίς στήλη που να τα δένει. Είναι το ίδιο όταν το
 * είδος είναι ίδιο (ή γενικό), το ποσό ίδιο στο λεπτό και η ημερομηνία της
 * εγγραφής μέσα στην περίοδο του χαρτιού ή ως δύο μήνες από αυτήν ή από την
 * ημερομηνία του χαρτιού. Εγγραφή χωρίς ποσό (ή με μηδέν, «δεν διαβάστηκε»)
 * ταιριάζει μόνο με ΙΔΙΟ είδος και ΙΔΙΑ μέρα.
 *
 * Επιστρέφει την ΑΠΟΣΤΑΣΗ σε μέρες (0: ίδια μέρα ή μέσα στην περίοδο) ή null
 * όταν δεν ταιριάζουν. Μικρότερη απόσταση, καλύτερο ζευγάρι.
 */
export function paperDistance(file: PaperInput, rec: PaperInput): number | null {
  if (file.source !== 'document' && file.source !== 'expense') return null;
  const at = day(rec.date);
  if (at == null) return null;
  const a = file.kind || '', b = rec.kind || '';
  const r = rawOf(file.raw);
  const dates = [day(file.date), day(r.doc_date)].filter((d): d is number => d != null);
  if (rec.value == null || !(rec.value > 0)) {
    return a === b && a !== '' && !GENERIC.has(a) && dates.includes(at) ? 0 : null;
  }
  if (file.value == null || !(file.value > 0) || Math.abs(file.value - rec.value) >= 0.005) return null;
  if (!sameKind(a, b)) return null;
  const gaps: number[] = dates.map(d => Math.abs(at - d));
  const from = day(r.period_from), to = day(r.period_to);
  if (from != null && to != null) gaps.push(at >= from && at <= to ? 0 : at > to ? at - to : from - at);
  const best = gaps.length ? Math.min(...gaps) : Infinity;
  return best <= NEAR_DAYS ? best : null;
}

/**
 * Χωρίζει αρχεία και εγγραφές χωρίς χαρτί, κρατώντας τη σειρά. Μια εγγραφή που
 * το χαρτί της ήδη ανέβηκε δεν είναι «Λείπει το χαρτί».
 *
 * ΤΟ ΚΟΝΤΙΝΟΤΕΡΟ ΖΕΥΓΑΡΙ ΠΡΩΤΑ, ΟΧΙ ΤΟ ΠΡΩΤΟ. Με πέντε ίσες δόσεις ΕΝΦΙΑ, το
 * χαρτί της 30/6 «ταιριάζει» και με την 30/4· η πρώτη που έβρισκε η λίστα
 * έσβηνε τη λάθος δόση. Τώρα: όλα τα ζευγάρια, ταξινομημένα κατά απόσταση,
 * και κάθε χαρτί και κάθε εγγραφή χρησιμοποιείται μία φορά.
 */
export function splitPaper<T extends PaperInput>(xs: readonly T[]): { files: T[]; missing: T[] } {
  const files: T[] = []; const rest: T[] = [];
  for (const x of xs) (hasPaper(x) ? files : rest).push(x);
  const pairs: { f: number; r: number; d: number }[] = [];
  rest.forEach((rec, r) => files.forEach((file, f) => {
    const d = paperDistance(file, rec);
    if (d != null) pairs.push({ f, r, d });
  }));
  pairs.sort((x, y) => x.d - y.d || x.r - y.r || x.f - y.f);
  const usedF = new Set<number>(); const covered = new Set<number>();
  for (const p of pairs) {
    if (usedF.has(p.f) || covered.has(p.r)) continue;
    usedF.add(p.f); covered.add(p.r);
  }
  return { files, missing: rest.filter((_, r) => !covered.has(r)) };
}

/**
 * «ΑΝΕΒΑΣΜΑ» ΣΕ ΕΓΓΡΑΦΗ: ΤΟ ΧΑΡΤΙ ΛΕΕΙ ΤΗΝ ΑΛΗΘΕΙΑ. Ποσό και ημερομηνία που
 * διαβάστηκαν μένουν ως έχουν· της εγγραφής μπαίνουν ΜΟΝΟ όπου η ανάγνωση δεν
 * βρήκε τίποτα (το μηδέν είναι «δεν διαβάστηκε»). Αν το χαρτί λέει άλλο ποσό,
 * δεν ταιριάζει (`paperDistance`) και η εγγραφή μένει στο «Λείπει το χαρτί».
 */
export function fillFromRecord(scan: { amount?: number | null; doc_date?: string | null }, rec: { value: number | null; date: string | null }): { amount: number | null; doc_date: string | null } {
  return {
    amount: scan.amount != null && scan.amount > 0 ? scan.amount : rec.value,
    doc_date: scan.doc_date || rec.date,
  };
}

/** Η εγγραφή που περιμένει χαρτί: λογαριασμός ή αγορά εξοπλισμού. */
export type RecordSource = 'bill' | 'inventory';
/**
 * Η ειδοποίηση της διαφοράς, με τα ποσά ήδη μορφοποιημένα (fe). Το ουσιαστικό
 * ακολουθεί την εγγραφή: ο εξοπλισμός έχει τιμή αγοράς, όχι λογαριασμό.
 */
export const mismatchText = (paper: string, record: string, source: RecordSource): string =>
  `Το χαρτί γράφει ${paper}, ${source === 'inventory' ? 'η αγορά' : 'ο λογαριασμός'} ${record}`;

/** Το χαρτί που ανέβηκε για μια εγγραφή γράφει άλλο ποσό: και τα δύο, για να το πει η οθόνη. */
export function amountMismatch(scan: { amount?: number | null }, rec: { value: number | null }): { paper: number; record: number } | null {
  const paper = scan.amount, record = rec.value;
  if (paper == null || record == null || !(paper > 0) || !(record > 0) || Math.abs(paper - record) < 0.005) return null;
  return { paper, record };
}
