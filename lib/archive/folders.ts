// ═══════════════════════════════════════════════════════════════════════════
// ΦΑΚΕΛΟΣ 2.0: ΟΚΤΩ ΦΑΚΕΛΟΙ ΠΟΥ ΒΛΕΠΕΙ Ο ΧΡΗΣΤΗΣ, ΥΠΟΛΟΓΙΣΜΕΝΟΙ
// ─────────────────────────────────────────────────────────────────────────
// Το Αρχείο είχε τρεις ταξινομίες που διαφωνούσαν: τα 17 ράφια που
// αποθηκεύονται (ARCHIVE_CATEGORIES), δέκα φακέλους για τη σάρωση και το Excel
// (FOLDERS) και τα 37 είδη του δέντρου (KINDS). Ο ίδιος λογαριασμός ρεύματος
// ήταν «Λογαριασμοί» στη φόρμα και «Ρεύμα» στους φακέλους.
//
// Τώρα ο χρήστης βλέπει ΟΚΤΩ φακέλους, παντού τους ίδιους: φόρμα σάρωσης,
// στήλη «Φάκελος» του Excel, πρώτο επίπεδο του δέντρου. Ο φάκελος βγαίνει από
// το ΕΙΔΟΣ (naming.ts), που βγαίνει ήδη από ό,τι είναι αποθηκευμένο. Δεν
// αποθηκεύεται τίποτα καινούργιο και δεν αλλάζει καμία γραμμή της βάσης.
//
// Καθαρή λογική, χωρίς React ή Supabase.
// ═══════════════════════════════════════════════════════════════════════════
import type { ArchiveKind } from './naming';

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

// ── ΕΝΑΣ ΜΕΤΡΗΤΗΣ ──────────────────────────────────────────────────────────
// «20 αρχεία» στους Μήνες και «6» στους Φακέλους: οι Μήνες μετρούσαν και τους
// λογαριασμούς χωρίς χαρτί. Αρχείο είναι ό,τι έχει χαρτί: ανεβασμένο έγγραφο
// (ακόμη κι αν ο σύνδεσμός του δεν υπογράφηκε τώρα) ή συνημμένο. Τα υπόλοιπα
// είναι εγγραφές που περιμένουν το χαρτί τους.
export const hasPaper = (i: { raw?: unknown; url?: string | null }): boolean => !!(i.raw || i.url);

/** Χωρίζει αρχεία και εγγραφές χωρίς χαρτί, κρατώντας τη σειρά. */
export function splitPaper<T extends { raw?: unknown; url?: string | null }>(xs: readonly T[]): { files: T[]; missing: T[] } {
  const files: T[] = []; const missing: T[] = [];
  for (const x of xs) (hasPaper(x) ? files : missing).push(x);
  return { files, missing };
}
