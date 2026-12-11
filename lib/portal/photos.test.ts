// npx tsx lib/portal/photos.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Η φόρμα βλάβης δέχεται μόνο ό,τι δέχεται και ο χώρος των
// φωτογραφιών (PHOTO_TYPES, PHOTO_MAX_BYTES). Πριν, το `image/*` άφηνε να
// περάσει AVIF, BMP ή SVG: η διαδρομή ανεβάσματος τα αρνιόταν και η
// επιβεβαίωση έλεγε «μάλλον λόγω σύνδεσης». Ο ενοικιαστής ξανάστελνε με
// καλύτερο σήμα και η φωτογραφία χανόταν ξανά. Και το όριο μεγέθους ήταν 8 MB
// γραμμένο με το χέρι, ενώ ο διακομιστής δέχεται 10.
import { screenPhotos } from './photos'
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
  const r = screenPhotos(0, [f('image/png', PHOTO_MAX_BYTES), f('image/png', PHOTO_MAX_BYTES + 1)], 5)
  ok('όριο μεγέθους από τον διακομιστή', r.take.length === 1 && r.take[0] === 0 && r.note === 'size')
}
{
  const r = screenPhotos(4, [f('image/png'), f('image/png')], 5)
  ok('ταβάνι πλήθους', r.take.length === 1 && r.note === 'max')
}
ok('ίδιοι τύποι με τον χώρο', PHOTO_TYPES.includes('image/jpeg') && !PHOTO_TYPES.includes('image/avif'))

console.log(`photos: ${pass} ✓, ${fail} ✗`)
if (fail) process.exit(1)
