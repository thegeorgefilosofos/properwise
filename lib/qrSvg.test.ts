// npx tsx lib/qrSvg.test.ts
//
// ΤΟ QR ΩΣ SVG, ΓΙΑ ΣΕΛΙΔΑ ΤΟΥ ΔΙΑΚΟΜΙΣΤΗ ΚΑΙ ΓΙΑ ΤΟΝ ΧΩΡΟ ΤΟΥ ΛΟΓΙΣΤΗ.
// Το `drawQrToCanvas` θέλει περιηγητή. Η σελίδα /logistes και η κάρτα του
// συνδέσμου θέλουν QR χωρίς canvas και χωρίς εξωτερική υπηρεσία. Εδώ το SVG
// ξαναγίνεται εικόνα κελί προς κελί και το διαβάζει ο ίδιος αναγνώστης QR
// που χρησιμοποιεί η εφαρμογή (jsQR): ό,τι γράφτηκε, αυτό διαβάζεται.
import jsQR from 'jsqr'
import { qrSvg } from './qr'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

/** Ξαναζωγραφίζει τα «M x y h1v1h-1z» του SVG σε εικόνα RGBA, `px` εικονοστοιχεία ανά κελί. */
function raster(svg: { d: string; size: number }, px = 6) {
  const W = svg.size * px
  const data = new Uint8ClampedArray(W * W * 4).fill(255)
  for (const m of svg.d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) {
    const [x, y, w] = [Number(m[1]), Number(m[2]), Number(m[3])]
    for (let yy = y * px; yy < (y + 1) * px; yy++)
      for (let xx = x * px; xx < (x + w) * px; xx++) {
        const i = (yy * W + xx) * 4
        data[i] = data[i + 1] = data[i + 2] = 0
      }
  }
  return { data, W }
}

for (const text of [
  'https://properwise.gr/logistis/PO0ABCDEF?utm_source=qr&utm_medium=logistis',
  'Ενοίκιο Ιουλίου · Γραφείο Παπαδόπουλος',
]) {
  const svg = qrSvg(text)
  ok(`${text.slice(0, 24)}: υπάρχει`, svg !== null)
  if (!svg) continue
  ok('μόνο οριζόντια τμήματα της μορφής του SVG', svg.d.replace(/M\d+ \d+h\d+v1h-\d+z/g, '') === '')
  ok('ζώνη ησυχίας 4 κελιών: τίποτα στις πρώτες 4 γραμμές ή στήλες', [...svg.d.matchAll(/M(\d+) (\d+)/g)].every(m => Number(m[1]) >= 4 && Number(m[2]) >= 4))
  const { data, W } = raster(svg)
  const read = jsQR(data, W, W)
  ok(`διαβάζεται και λέει ακριβώς το κείμενο: ${text.slice(0, 24)}`, read?.data === text)
}
ok('κείμενο που δεν χωρά: null, όχι εξαίρεση', qrSvg('x'.repeat(5000)) === null)

console.log(`${fail ? '✗' : '✓'} QR σε SVG: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
