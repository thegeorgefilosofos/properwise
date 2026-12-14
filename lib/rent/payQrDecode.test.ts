// npx tsx lib/rent/payQrDecode.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Ότι το QR της πύλης ΔΙΑΒΑΖΕΤΑΙ, όχι μόνο ότι φτιάχνεται. Το
// lib/rent/payQr.test.ts ελέγχει κείμενο και γεωμετρία· εδώ τα εικονοστοιχεία
// που ζωγραφίζει το ίδιο το `drawQrToCanvas` (ίδιο μέγεθος, ζώνη ησυχίας και
// χρώματα με την πύλη) περνούν από ανεξάρτητο αποκωδικοποιητή (jsQR) και ό,τι
// βγαίνει πρέπει να είναι, byte προς byte σε UTF-8, το κείμενο του EPC069-12.
//
// Το αναμενόμενο γράφεται ΑΠΟ ΤΟ ΠΡΟΤΥΠΟ, όχι από τον κώδικα: γραμμές BCD,
// 002, 1, SCT, κενό BIC, δικαιούχος, IBAN, EUR με τελεία και δύο δεκαδικά,
// RENT, αναφορά RF. Δοκιμάζεται σε πυκνότητα οθόνης 1, 2 και 3· και για το
// μεγαλύτερο QR που επιτρέπουν τα 331 byte.
import jsQR from 'jsqr'
import { drawQrToCanvas } from '../qr'
import { epcPayload, PAY_QR, EPC_MAX_BYTES } from './epcQr'
import { rentRf } from './reference'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

/** Καμβάς στη μνήμη: το fillRect γράφει σε RGBA, όπως ο πραγματικός. */
function raster(text: string, dpr: number): { data: Uint8ClampedArray; px: number } {
  ;(globalThis as { window?: unknown }).window = { devicePixelRatio: dpr }
  let data = new Uint8ClampedArray(0), px = 0, fill = [0, 0, 0]
  const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const ctx = {
    set fillStyle(v: string) { fill = hex(v) },
    fillRect(x: number, y: number, w: number, h: number) {
      for (let j = y; j < Math.min(px, y + h); j++) for (let i = x; i < Math.min(px, x + w); i++) {
        const o = (j * px + i) * 4
        data[o] = fill[0]; data[o + 1] = fill[1]; data[o + 2] = fill[2]; data[o + 3] = 255
      }
    },
  }
  const canvas = {
    get width() { return px }, set width(v: number) { px = v; data = new Uint8ClampedArray(v * v * 4) },
    height: 0, style: {} as Record<string, string>, getContext: () => ctx,
  } as unknown as HTMLCanvasElement
  drawQrToCanvas(canvas, text, PAY_QR)
  delete (globalThis as { window?: unknown }).window
  return { data, px }
}

// Από το πρότυπο: ο ελληνικός IBAN της ΤτΕ (παράδειγμα, όχι λογαριασμός) και
// ένας δεύτερος με ψηφία ελέγχου από mod 97.
const ibanOf = (bban: string) => {
  const d = [...(bban + 'GR00')].map(c => (c >= 'A' && c <= 'Z' ? String(c.charCodeAt(0) - 55) : c)).join('')
  let r = 0; for (const x of d) r = (r * 10 + Number(x)) % 97
  return `GR${String(98 - r).padStart(2, '0')}${bban}`
}
const spec = (name: string, iban: string, eur: string, ref: string) => ['BCD', '002', '1', 'SCT', '', name, iban, `EUR${eur}`, 'RENT', ref].join('\n')

const CASES = [
  { n: 'τόνοι και διαλυτικά', name: 'Ευφροσύνη Παπαϊωάννου', iban: 'GR1601101250000000012300695', amount: 650, eur: '650.00', id: '7f3a9c12-4b8e-4d21-9e0f-123456789abc', y: 2026, m: 12 },
  { n: 'όνομα 70 χαρακτήρων', name: 'Αικατερίνη-Μαρία Κωνσταντινοπούλου-Χατζηγεωργίου Ανώνυμη Εταιρεία Ακινήτων', iban: ibanOf('02600000000000000000123'), amount: 487.5, eur: '487.50', id: '0b5e1c77-2f4a-4c1e-8d3b-aaaaaaaaaaaa', y: 2027, m: 1 },
  { n: 'τετραψήφιο με λεπτά', name: 'Δημήτρης Ξ. Ψαράς', iban: ibanOf('01400000000000000004567'), amount: 1250.05, eur: '1250.05', id: 'c0ffee00-1111-2222-3333-444444444444', y: 2026, m: 11 },
]

for (const c of CASES) {
  const rf = rentRf(c.id, c.y, c.m)
  const want = spec([...c.name].slice(0, 70).join(''), c.iban, c.eur, rf)
  const got = epcPayload({ name: c.name, iban: c.iban, amount: c.amount, reference: rf })
  ok(`${c.n}: το κείμενο είναι του προτύπου`, got === want)
  for (const dpr of [1, 2, 3]) {
    const { data, px } = raster(want, dpr)
    const r = jsQR(data, px, px, { inversionAttempts: 'dontInvert' })
    const text = r ? new TextDecoder().decode(new Uint8Array(r.binaryData)) : ''
    ok(`${c.n}, DPR ${dpr}: σαρώνεται και δίνει ακριβώς το κείμενο`, text === want)
  }
}

// Το χειρότερο: όσο χωρούν τα 331 byte, σε πυκνότητα 1.
{
  const worst = epcPayload({ name: 'Ψ'.repeat(70), iban: 'GR1601101250000000012300695', amount: 999999999.99, text: 'Ξ'.repeat(140) }) || ''
  ok('το μεγαλύτερο QR είναι στο όριο byte', new TextEncoder().encode(worst).length >= EPC_MAX_BYTES - 2)
  for (const dpr of [1, 2]) {
    const { data, px } = raster(worst, dpr)
    const r = jsQR(data, px, px, { inversionAttempts: 'dontInvert' })
    ok(`μέγιστο QR, DPR ${dpr}: σαρώνεται`, !!r && new TextDecoder().decode(new Uint8Array(r.binaryData)) === worst)
  }
}

console.log(`payQrDecode.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
