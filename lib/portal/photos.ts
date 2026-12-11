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
 * Ποια από τα αρχεία που διαλέχτηκαν μπαίνουν (δείκτες) και ποια σημείωση
 * γράφεται για όσα έμειναν έξω. `have`: πόσες φωτογραφίες έχει ήδη η φόρμα.
 */
export function screenPhotos(have: number, files: readonly { type: string; size: number }[], max: number): { take: number[]; note: PhotoNote } {
  const take: number[] = [];
  let note: PhotoNote = null;
  for (let i = 0; i < files.length; i++) {
    if (have + take.length >= max) { note = 'max'; break; }
    const f = files[i];
    if (!PHOTO_TYPES.includes(f.type.toLowerCase())) { note = 'type'; continue; }
    if (f.size <= 0 || f.size > PHOTO_MAX_BYTES) { note = 'size'; continue; }
    take.push(i);
  }
  return { take, note };
}

/** Το όριο μεγέθους σε MB, για το κείμενο της φόρμας. */
export const PHOTO_MAX_MB = Math.round(PHOTO_MAX_BYTES / (1024 * 1024));

/** Πόσες φωτογραφίες ανά αίτημα: όσες κρατά και η βάση (submit_maintenance_request, `limit 5`). */
export const PHOTO_MAX_COUNT = 5;
