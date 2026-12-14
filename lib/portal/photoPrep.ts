// ═══════════════════════════════════════════════════════════════════════════
// Η ΦΩΤΟΓΡΑΦΙΑ ΤΗΣ ΒΛΑΒΗΣ ΠΡΙΝ ΦΥΓΕΙ ΑΠΟ ΤΗ ΣΥΣΚΕΥΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΑ ΔΥΟ ΚΕΝΑ ΠΟΥ ΚΛΕΙΝΟΥΝ.
//   1. Η φωτογραφία του κινητού κουβαλά EXIF: συντεταγμένες GPS του σπιτιού,
//      μοντέλο συσκευής, ώρα λήψης. Ανέβαινε αυτούσια στον ιδιοκτήτη και από
//      εκεί σε όποιον τεχνίτη τη στείλει.
//   2. Ο έλεγχος τύπου κοίταζε μόνο το `type` του περιηγητή, που βγαίνει από
//      την κατάληξη. Ενα PDF μετονομασμένο σε .jpg περνούσε.
//
// ΤΩΡΑ: τα πρώτα bytes λένε αν είναι εικόνα (JPEG, PNG, WebP, HEIC, GIF) και
// η εικόνα ξαναζωγραφίζεται σε canvas και βγαίνει JPEG. Το canvas κρατά μόνο
// εικονοστοιχεία, άρα κάθε μεταδεδομένο μένει πίσω. Ο προσανατολισμός της
// λήψης εφαρμόζεται πριν (`imageOrientation: 'from-image'`), οπότε η
// φωτογραφία δεν γυρίζει στο πλάι όταν χαθεί η σημαία του EXIF.
//
// Τα όρια μεγέθους μένουν αυτά του χώρου (PHOTO_MAX_BYTES, uploadSlot.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { PHOTO_MAX_BYTES } from './uploadSlot';

/** Πόσα bytes χρειάζονται για να αναγνωριστεί κάθε μορφή. */
export const SNIFF_BYTES = 16;

/** Η μεγάλη πλευρά μετά την επανακωδικοποίηση. Αρκεί για να φανεί μια ρωγμή. */
export const PHOTO_MAX_EDGE = 2560;

/**
 * Το φόντο πίσω από διάφανο PNG πριν γίνει JPEG (που δεν έχει διαφάνεια· χωρίς
 * φόντο τα διάφανα σημεία βγαίνουν μαύρα). Είναι εικονοστοιχεία της
 * φωτογραφίας που φεύγει, όχι χρώμα της οθόνης, οπότε δεν ακολουθεί το θέμα.
 */
const JPEG_BACKDROP = 'white';

/** Ποιότητα JPEG: πρώτη προσπάθεια και δεύτερη όταν η πρώτη βγει βαριά. */
const QUALITY = [0.85, 0.7] as const;

export type ImageKind = 'jpeg' | 'png' | 'webp' | 'heic' | 'gif';

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1', 'avci']);

const ascii = (b: Uint8Array, from: number, len: number) =>
  String.fromCharCode(...Array.from(b.subarray(from, from + len)));

/** Τι εικόνα είναι, από τα πρώτα της bytes. `null`: όχι εικόνα που δεχόμαστε. */
export function sniffImage(b: Uint8Array): ImageKind | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 3) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'png';
  if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'webp';
  if (b.length >= 12 && ascii(b, 4, 4) === 'ftyp' && HEIF_BRANDS.has(ascii(b, 8, 4))) return 'heic';
  if (b.length >= 6 && (ascii(b, 0, 6) === 'GIF87a' || ascii(b, 0, 6) === 'GIF89a')) return 'gif';
  return null;
}

/** Οι διαστάσεις μέσα στο όριο, με τις αναλογίες. Δεν μεγαλώνει ποτέ. */
export function fitWithin(w: number, h: number, max: number): { width: number; height: number } {
  const W = Math.max(1, Math.round(w) || 1), H = Math.max(1, Math.round(h) || 1);
  const k = Math.min(1, max / Math.max(W, H));
  return { width: Math.max(1, Math.round(W * k)), height: Math.max(1, Math.round(H * k)) };
}

/** Το όνομα του νέου αρχείου: ίδιο, με κατάληξη .jpg. */
export function jpegName(name: string): string {
  const base = name.replace(/\.[^./\\]*$/, '');
  return `${base || 'photo'}.jpg`;
}

/** Τα κείμενα της φόρμας για όσα δεν μπαίνουν. Ουδέτερη φωνή. */
export const PHOTO_SAY = {
  notImage: 'Κάποιο αρχείο δεν είναι φωτογραφία και δεν προστέθηκε.',
  unreadable: 'Κάποια φωτογραφία δεν μπόρεσε να ανοίξει σε αυτή τη συσκευή. Μια λήψη σε JPEG ή PNG περνά κανονικά.',
} as const;

export type PrepResult = { file: File } | { reason: 'notImage' | 'unreadable' | 'size' };

/** Ζωγραφίζει την εικόνα σε canvas και τη βγάζει JPEG. Μόνο στον περιηγητή. */
async function encode(bmp: ImageBitmap, q: number): Promise<Blob | null> {
  const { width, height } = fitWithin(bmp.width, bmp.height, PHOTO_MAX_EDGE);
  if (typeof OffscreenCanvas !== 'undefined') {
    const c = new OffscreenCanvas(width, height);
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = JPEG_BACKDROP; ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bmp, 0, 0, width, height);
    return c.convertToBlob({ type: 'image/jpeg', quality: q });
  }
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = JPEG_BACKDROP; ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bmp, 0, 0, width, height);
  return new Promise(res => c.toBlob(b => res(b), 'image/jpeg', q));
}

/**
 * Ελέγχει τα πρώτα bytes και ξανακωδικοποιεί σε JPEG χωρίς μεταδεδομένα.
 * Ο,τι δεν αποκωδικοποιείται (π.χ. HEIC σε περιηγητή που δεν το ξέρει) ΔΕΝ
 * ανεβαίνει ακατέργαστο: θα κουβαλούσε το GPS που ήρθαμε να σβήσουμε.
 */
export async function preparePhoto(f: File): Promise<PrepResult> {
  const head = new Uint8Array(await f.slice(0, SNIFF_BYTES).arrayBuffer());
  if (!sniffImage(head)) return { reason: 'notImage' };
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch { return { reason: 'unreadable' }; }
  try {
    for (const q of QUALITY) {
      const blob = await encode(bmp, q);
      if (!blob) return { reason: 'unreadable' };
      if (blob.size > 0 && blob.size <= PHOTO_MAX_BYTES) {
        return { file: new File([blob], jpegName(f.name), { type: 'image/jpeg', lastModified: Date.now() }) };
      }
    }
    return { reason: 'size' };
  } finally { bmp.close(); }
}
