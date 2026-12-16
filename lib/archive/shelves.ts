// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΡΑΦΙΑ ΚΑΤΩ ΑΠΟ ΤΟΥΣ ΟΚΤΩ ΦΑΚΕΛΟΥΣ
// ─────────────────────────────────────────────────────────────────────────
// Τα ράφια (ARCHIVE_CATEGORIES) μένουν ίδια: είναι αποθηκευμένα στο
// property_documents.category. Αλλάζει μόνο κάτω από ποια επικεφαλίδα
// φαίνονται: ο φάκελος βγαίνει από το είδος του ραφιού (folders.ts), όπως στο
// δέντρο και στο Excel. Οι ετικέτες των ραφιών έρχονται από το `shelfLabel`
// (lib/billing/documents.ts), ώστε να μην υπάρχει δεύτερη γραφή τους.
// ═══════════════════════════════════════════════════════════════════════════
import { ARCHIVE_CATEGORIES, shelfLabel, type Choice } from '../billing/documents';
import { kindOfShelf } from './naming';
import { ARCHIVE_FOLDERS, folderLabel, folderOfKind, type ArchiveFolder } from './folders';

/** Ο φάκελος ενός ραφιού. */
export const shelfFolder = (shelf: string): ArchiveFolder => folderOfKind(kindOfShelf(shelf));

/** «Λογαριασμοί › Ρεύμα»: το ράφι με τον φάκελό του. */
export const shelfPathOf = (shelf: string): string => `${folderLabel(shelfFolder(shelf))} › ${shelfLabel(shelf)}`;

/**
 * Τα ράφια ομαδοποιημένα στους οκτώ φακέλους, για τη φόρμα σάρωσης και τη
 * διόρθωση. `current`: η τιμή που έχει ήδη το χαρτί, όταν δεν είναι ένα από τα
 * 17 ράφια (χαρτί λογαριασμού με κατηγορία το είδος του, `shelfForKind`):
 * μπαίνει κάτω από τον φάκελό της, ώστε η λίστα να τη δείχνει.
 */
export function shelfChoices(current?: string | null): Choice[] {
  const extra = current && !(ARCHIVE_CATEGORIES as readonly string[]).includes(current) ? current : null;
  const out: Choice[] = [];
  for (const f of ARCHIVE_FOLDERS) {
    const shelves: string[] = ARCHIVE_CATEGORIES.filter(c => shelfFolder(c) === f.key);
    if (extra && shelfFolder(extra) === f.key) shelves.push(extra);
    shelves.forEach((c, i) => out.push({ value: c, label: shelfLabel(c), ...(i === 0 ? { header: f.label } : {}) }));
  }
  return out;
}

/**
 * Το ράφι για το χαρτί ενός είδους («Ρεύμα» → «Λογαριασμός Ρεύματος»). Οι φόροι
 * χωρίς δικό τους ράφι πάνε στα φορολογικά. Ό,τι άλλο δεν έχει ράφι
 * (Κλιματισμός, Συνδρομές) κρατά ως κατηγορία το ΙΔΙΟ το είδος· τα Λοιπά το
 * «Τιμολόγιο». Το «Άλλο Έγγραφο» θα το έστελνε στο Ακίνητο, μακριά από τον
 * λογαριασμό του.
 */
export function shelfForKind(kind: string): string {
  return ARCHIVE_CATEGORIES.find(c => kindOfShelf(c) === kind)
    ?? ARCHIVE_CATEGORIES.find(c => folderOfKind(kindOfShelf(c)) === 'taxes' && folderOfKind(kind) === 'taxes')
    // Τα «Λοιπά» ως κατηγορία εγγράφου είναι παλιά ελεύθερη τιμή (Ακίνητο)· το
    // χαρτί ενός λογαριασμού «Λοιπά» μπαίνει ως «Τιμολόγιο», στις Δαπάνες.
    ?? (kind === 'Λοιπά' ? 'Τιμολόγιο' : kindOfShelf(kind) === kind ? kind : 'Άλλο Έγγραφο');
}
