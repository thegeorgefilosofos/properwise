// npx tsx lib/inventory/photoRequest.test.ts
// «Ανέβασμα» στη γραμμή εξοπλισμού του Φακέλου: η καρτέλα του εξοπλισμού
// ανοίγει το ίδιο αντικείμενο, μία φορά, μόνο στο ίδιο ακίνητο, λίγο μετά.
import { askForPhoto, takePhotoRequest } from './photoRequest'

let passed = 0, failed = 0
const ok = (n: string, c: boolean) => { if (c) passed++; else { failed++; console.log('  ✗ ' + n) } }

askForPhoto('p0', 'inv12')
ok('άλλο ακίνητο: τίποτα', takePhotoRequest('p1') === null)
askForPhoto('p0', 'inv12')
ok('το ίδιο ακίνητο: το αντικείμενο', takePhotoRequest('p0') === 'inv12')
ok('μία φορά: η δεύτερη ανάγνωση είναι κενή', takePhotoRequest('p0') === null)
askForPhoto('p0', 'a'); askForPhoto('p0', 'b')
ok('η τελευταία ζήτηση κερδίζει', takePhotoRequest('p0') === 'b')

// Η ζήτηση λήγει: ένα «Ανέβασμα» χωρίς επίσκεψη στην καρτέλα δεν ανοίγει
// αντικείμενο μισή ώρα αργότερα.
askForPhoto('p0', 'old', 1_000)
ok('μετά από 30 δευτερόλεπτα: τίποτα', takePhotoRequest('p0', 31_000) === null)
askForPhoto('p0', 'fresh', 1_000)
ok('μέσα σε 30 δευτερόλεπτα: το αντικείμενο', takePhotoRequest('p0', 20_000) === 'fresh')
askForPhoto('p0', 'gone', 1_000)
takePhotoRequest('p1', 2_000)
ok('άλλο ακίνητο ζήτησε: η ζήτηση σβήνει', takePhotoRequest('p0', 3_000) === null)

console.log(`inventory/photoRequest: ${passed} ✓ · ${failed} ✗`)
if (failed) process.exit(1)
