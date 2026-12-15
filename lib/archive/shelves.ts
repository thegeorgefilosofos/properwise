// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΡΑΦΙΑ ΚΑΤΩ ΑΠΟ ΤΟΥΣ ΟΚΤΩ ΦΑΚΕΛΟΥΣ
// ─────────────────────────────────────────────────────────────────────────
// Τα ράφια (ARCHIVE_CATEGORIES) μένουν ίδια: είναι αποθηκευμένα στο
// property_documents.category. Αλλάζει μόνο κάτω από ποια επικεφαλίδα
// φαίνονται: ο φάκελος βγαίνει από το είδος του ραφιού (folders.ts), όπως στο
// δέντρο και στο Excel. Οι ετικέτες των ραφιών έρχονται από το archiveOptions,
// ώστε να μην υπάρχει δεύτερη γραφή τους.
// ═══════════════════════════════════════════════════════════════════════════
import { ARCHIVE_CATEGORIES, archiveOptions, type Choice } from '../billing/documents';
import { kindOfShelf } from './naming';
import { ARCHIVE_FOLDERS, folderLabel, folderOfKind, type ArchiveFolder } from './folders';

/** Ο φάκελος ενός ραφιού. */
export const shelfFolder = (shelf: string): ArchiveFolder => folderOfKind(kindOfShelf(shelf));

let labels: Map<string, string> | null = null;
const shelfLabel = (shelf: string): string => {
  labels ??= new Map(archiveOptions().map(o => [o.value, o.label]));
  return labels.get(shelf) ?? shelf;
};

/** «Λογαριασμοί › Ρεύμα»: το ράφι με τον φάκελό του. */
export const shelfPathOf = (shelf: string): string => `${folderLabel(shelfFolder(shelf))} › ${shelfLabel(shelf)}`;

/** Τα ράφια ομαδοποιημένα στους οκτώ φακέλους, για τη φόρμα σάρωσης και τη διόρθωση. */
export function shelfChoices(): Choice[] {
  const out: Choice[] = [];
  for (const f of ARCHIVE_FOLDERS) {
    const shelves = ARCHIVE_CATEGORIES.filter(c => shelfFolder(c) === f.key);
    shelves.forEach((c, i) => out.push({ value: c, label: shelfLabel(c), ...(i === 0 ? { header: f.label } : {}) }));
  }
  return out;
}
