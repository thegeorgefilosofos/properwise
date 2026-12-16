// npx tsx lib/inventory/photoRequest.test.ts
// «Ανέβασμα» στη γραμμή εξοπλισμού του Φακέλου: η καρτέλα του εξοπλισμού
// ανοίγει το ίδιο αντικείμενο, μία φορά, μόνο στο ίδιο ακίνητο.
import { askForPhoto, takePhotoRequest } from './photoRequest'

let passed = 0, failed = 0
const ok = (n: string, c: boolean) => { if (c) passed++; else { failed++; console.log('  ✗ ' + n) } }

askForPhoto('p0', 'inv12')
ok('άλλο ακίνητο: τίποτα', takePhotoRequest('p1') === null)
ok('το ίδιο ακίνητο: το αντικείμενο', takePhotoRequest('p0') === 'inv12')
ok('μία φορά: η δεύτερη ανάγνωση είναι κενή', takePhotoRequest('p0') === null)
askForPhoto('p0', 'a'); askForPhoto('p0', 'b')
ok('η τελευταία ζήτηση κερδίζει', takePhotoRequest('p0') === 'b')

console.log(`inventory/photoRequest: ${passed} ✓ · ${failed} ✗`)
if (failed) process.exit(1)
