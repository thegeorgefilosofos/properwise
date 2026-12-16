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

/** Τα γενικά είδη (και το ράφι των φορολογικών) δεν λένε ποιο ακριβώς χαρτί είναι· ταιριάζουν με κάθε είδος. */
const GENERIC = new Set(['Λογαριασμός', 'Τιμολόγιο', 'Έγγραφο', 'Λοιπά', 'Φορολογικά']);
/** Πόσες μέρες χωρίζουν το χαρτί από τη λήξη του λογαριασμού του, το πολύ. */
const NEAR_DAYS = 62;
const day = (iso: string | null | undefined): number | null => {
  const t = iso ? Date.parse(iso.slice(0, 10)) : NaN;
  return Number.isFinite(t) ? t / 86_400_000 : null;
};
const periodOf = (raw: unknown): { from: number | null; to: number | null } => {
  const r = (raw && typeof raw === 'object' ? raw : {}) as { period_from?: string | null; period_to?: string | null };
  return { from: day(r.period_from), to: day(r.period_to) };
};

/**
 * ΤΟ ΧΑΡΤΙ ΚΑΙ Η ΕΓΓΡΑΦΗ ΤΟΥ. Η σάρωση ενός λογαριασμού γράφει έγγραφο ΚΑΙ
 * λογαριασμό (planDocSave) χωρίς στήλη που να τα δένει. Είναι το ίδιο όταν:
 * το είδος είναι ίδιο (ή γενικό), το ποσό ίδιο στο λεπτό και η ημερομηνία της
 * εγγραφής μέσα στην περίοδο του χαρτιού ή ως δύο μήνες από την έκδοσή του.
 */
export function paperMatches(file: PaperInput, rec: PaperInput): boolean {
  if (file.source !== 'document' && file.source !== 'expense') return false;
  if (file.value == null || rec.value == null || !(file.value > 0) || Math.abs(file.value - rec.value) >= 0.005) return false;
  const a = file.kind || '', b = rec.kind || '';
  if (a !== b && !GENERIC.has(a) && !GENERIC.has(b)) return false;
  const at = day(rec.date);
  if (at == null) return false;
  const p = periodOf(file.raw);
  if (p.from != null && p.to != null && at >= p.from && at <= p.to + NEAR_DAYS) return true;
  const d = day(file.date);
  return d != null && Math.abs(at - d) <= NEAR_DAYS;
}

/**
 * Χωρίζει αρχεία και εγγραφές χωρίς χαρτί, κρατώντας τη σειρά. Μια εγγραφή που
 * το χαρτί της ήδη ανέβηκε (`paperMatches`) δεν είναι «Λείπει το χαρτί»· κάθε
 * χαρτί καλύπτει ΜΙΑ εγγραφή, ώστε δύο ίδιοι λογαριασμοί να μη σβήνουν μαζί.
 */
export function splitPaper<T extends PaperInput>(xs: readonly T[]): { files: T[]; missing: T[] } {
  const files: T[] = []; const rest: T[] = [];
  for (const x of xs) (hasPaper(x) ? files : rest).push(x);
  const used = new Set<T>();
  const missing = rest.filter(r => {
    const f = files.find(x => !used.has(x) && paperMatches(x, r));
    if (f) used.add(f);
    return !f;
  });
  return { files, missing };
}
