// npx tsx lib/portal/photos.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Η φόρμα βλάβης δέχεται μόνο ό,τι δέχεται και ο χώρος των
// φωτογραφιών (PHOTO_TYPES, PHOTO_MAX_BYTES). Πριν, το `image/*` άφηνε να
// περάσει AVIF, BMP ή SVG: η διαδρομή ανεβάσματος τα αρνιόταν και η
// επιβεβαίωση έλεγε «μάλλον λόγω σύνδεσης». Ο ενοικιαστής ξανάστελνε με
// καλύτερο σήμα και η φωτογραφία χανόταν ξανά. Και το όριο μεγέθους ήταν 8 MB
// γραμμένο με το χέρι, ενώ ο διακομιστής δέχεται 10.
import { screenPhotos, PHOTO_INPUT_MAX_BYTES } from './photos'
import { PHOTO_TYPES, PHOTO_MAX_BYTES } from './uploadSlot'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }
const f = (type: string, size = 1000) => ({ type, size });

{
  const r = screenPhotos(0, [f('image/avif'), f('image/jpeg')], 5)
  ok('AVIF έξω, JPEG μέσα', r.take.length === 1 && r.take[0] === 1 && r.note === 'type')
}
{
  const r = screenPhotos(0, [f('image/HEIC')], 5)
  ok('κεφαλαία στον τύπο: μέσα', r.take.length === 1 && r.note === null)
}
{
  // ΤΟ ΟΡΙΟ ΜΕΓΕΘΟΥΣ ΚΡΙΝΕΙ ΤΟ ΑΡΧΕΙΟ ΠΟΥ ΑΝΕΒΑΙΝΕΙ. Μια φωτογραφία 14 MB από
  // την κάμερα βγαίνει λίγα MB μετά την επανακωδικοποίηση σε JPEG
  // (lib/portal/photoPrep.ts, preparePhoto), που ελέγχει το PHOTO_MAX_BYTES
  // στο αποτέλεσμα. Εδώ δεν κόβεται πια.
  const r = screenPhotos(0, [f('image/png', PHOTO_MAX_BYTES * 2)], 5)
  ok('μεγάλο πρωτότυπο: μέσα, το όριο κρίνεται μετά την επανακωδικοποίηση', r.take.length === 1 && r.note === null)
  const z = screenPhotos(0, [f('image/png', 0)], 5)
  ok('κενό αρχείο: έξω', z.take.length === 0 && z.note === 'size')
}
{
  // ΑΝΩ ΟΡΙΟ ΠΡΙΝ ΑΠΟ ΤΗΝ ΑΠΟΚΩΔΙΚΟΠΟΙΗΣΗ: ένα αρχείο εκατοντάδων MB θα γέμιζε
  // τη μνήμη του κινητού στο createImageBitmap πριν κριθεί.
  ok('το ανώτατο όριο εισόδου είναι περίπου 40 MB', PHOTO_INPUT_MAX_BYTES === 40 * 1024 * 1024)
  const r = screenPhotos(0, [f('image/jpeg', PHOTO_INPUT_MAX_BYTES + 1), f('image/jpeg', PHOTO_INPUT_MAX_BYTES)], 5)
  ok('πάνω από το όριο εισόδου: έξω πριν από την αποκωδικοποίηση', r.take.length === 1 && r.take[0] === 1 && r.note === 'size')
}
{
  // Κάποια Android δίνουν HEIC με κενό `type`: τα πρώτα bytes κρίνουν (sniffImage).
  const r = screenPhotos(0, [f('')], 5)
  ok('κενός τύπος: μέσα, κρίνει το sniff', r.take.length === 1 && r.note === null)
}
{
  const r = screenPhotos(4, [f('image/png'), f('image/png')], 5)
  ok('ταβάνι πλήθους', r.take.length === 1 && r.note === 'max')
}
ok('ίδιοι τύποι με τον χώρο', PHOTO_TYPES.includes('image/jpeg') && !PHOTO_TYPES.includes('image/avif'))

console.log(`photos: ${pass} ✓, ${fail} ✗`)
if (fail) process.exit(1)
