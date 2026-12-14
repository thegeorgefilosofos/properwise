// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΕΣ ΦΩΤΟΓΡΑΦΙΕΣ ΔΕΧΕΤΑΙ Η ΦΟΡΜΑ ΒΛΑΒΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Τα ίδια όρια με τη διαδρομή ανεβάσματος και τον χώρο των φωτογραφιών
// (lib/portal/uploadSlot.ts). Ό,τι θα αρνιόταν ο διακομιστής δεν μπαίνει καν
// στη φόρμα, ώστε η επιβεβαίωση να μη λέει «μάλλον λόγω σύνδεσης» για μια
// φωτογραφία που δεν θα ανέβαινε ποτέ.
// ═══════════════════════════════════════════════════════════════════════════
import { PHOTO_TYPES, PHOTO_MAX_BYTES } from './uploadSlot';

export type PhotoNote = 'max' | 'type' | 'size' | null;

/**
 * Ανώτατο μέγεθος αρχείου ΠΡΙΝ από την αποκωδικοποίηση. Το όριο του χώρου
 * (PHOTO_MAX_BYTES) κρίνει το JPEG που βγαίνει· αυτό εδώ φυλάει τη μνήμη του
 * κινητού από αρχείο εκατοντάδων MB στο createImageBitmap.
 */
export const PHOTO_INPUT_MAX_BYTES = 40 * 1024 * 1024;

/**
 * Ποια από τα αρχεία που διαλέχτηκαν μπαίνουν (δείκτες) και ποια σημείωση
 * γράφεται για όσα έμειναν έξω. `have`: πόσες φωτογραφίες έχει ήδη η φόρμα.
 */
export function screenPhotos(have: number, files: readonly { type: string; size: number }[], max: number): { take: number[]; note: PhotoNote } {
  const take: number[] = [];
  let note: PhotoNote = null;
  for (let i = 0; i < files.length; i++) {
    if (have + take.length >= max) { note = 'max'; break; }
    const f = files[i];
    // Κενός τύπος (κάποια HEIC από Android): περνά, κρίνουν τα πρώτα bytes
    // στο preparePhoto. Δηλωμένος τύπος εκτός λίστας: έξω από εδώ.
    const type = f.type.toLowerCase();
    if (type && !PHOTO_TYPES.includes(type)) { note = 'type'; continue; }
    // ΤΟ ΟΡΙΟ ΜΕΓΕΘΟΥΣ ΚΡΙΝΕΤΑΙ ΜΕΤΑ ΤΗΝ ΕΠΑΝΑΚΩΔΙΚΟΠΟΙΗΣΗ (preparePhoto): μια
    // φωτογραφία κάμερας πάνω από το όριο βγαίνει μικρότερη σε JPEG. Εδώ
    // κόβεται μόνο το κενό αρχείο.
    if (f.size <= 0 || f.size > PHOTO_INPUT_MAX_BYTES) { note = 'size'; continue; }
    take.push(i);
  }
  return { take, note };
}

/** Το όριο μεγέθους σε MB, για το κείμενο της φόρμας. Ισχύει για το αρχείο που ανεβαίνει. */
export const PHOTO_MAX_MB = Math.round(PHOTO_MAX_BYTES / (1024 * 1024));

/** Πόσες φωτογραφίες ανά αίτημα: όσες κρατά και η βάση (submit_maintenance_request, `limit 5`). */
export const PHOTO_MAX_COUNT = 5;
