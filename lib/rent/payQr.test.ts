// npx tsx lib/rent/payQr.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Το QR της πύλης σαρώνεται από ΟΘΟΝΗ, με την κάμερα ενός άλλου
// κινητού. Δύο πράγματα το χαλάνε χωρίς να σπάσει κανένα build:
//   1. Το κείμενο: μία γραμμή στη λάθος θέση και η τράπεζα διαβάζει τον IBAN ως
//      όνομα. Εδώ ελέγχεται byte προς byte για πραγματικές περιπτώσεις (τόνοι,
//      μακρύ όνομα, λεπτά, άλλος IBAN, τετραψήφιο ποσό).
//   2. Η γεωμετρία: ζώνη ησυχίας 4 modules (ISO/IEC 18004) σε λευκό και κάθε
//      module τουλάχιστον 3 εικονοστοιχεία CSS ακόμη και στο μεγαλύτερο QR που
//      επιτρέπει το EPC069-12 (331 byte). Σε οθόνη 2x αυτό είναι 6 φυσικά.
// Η αποκωδικοποίηση από πραγματικό στιγμιότυπο γίνεται έξω από το αποθετήριο
// (ανεξάρτητος αποκωδικοποιητής) και το αποτέλεσμα μπαίνει στο PR.
import qrcode from 'qrcode-generator'
import { drawQrToCanvas } from '../qr'
import { epcPayload, PAY_QR, EPC_MAX_BYTES } from './epcQr'
import { makeRf } from './reference'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const GR = 'GR1601101250000000012300695'
// Δεύτερος έγκυρος ελληνικός IBAN, φτιαγμένος εδώ (ψηφία ελέγχου από mod 97), όχι λογαριασμός κανενός.
const ibanWith = (bban: string) => {
  const digits = [...(bban + 'GR00')].map(c => (c >= 'A' && c <= 'Z' ? String(c.charCodeAt(0) - 55) : c)).join('')
  let r = 0; for (const d of digits) r = (r * 10 + Number(d)) % 97
  return `GR${String(98 - r).padStart(2, '0')}${bban}`
}
const GR2 = ibanWith('02600000000000000000123')
const RF = makeRf('2612ABCDEF0123')
const head = 'BCD\n002\n1\nSCT\n\n'

const CASES: Array<[string, Parameters<typeof epcPayload>[0], string]> = [
  ['τόνοι και διαλυτικά', { name: 'Ευφροσύνη Παπαϊωάννου', iban: GR, amount: 650, reference: RF },
    `${head}Ευφροσύνη Παπαϊωάννου\n${GR}\nEUR650.00\nRENT\n${RF}`],
  ['λεπτά', { name: 'Νίκος Δοκιμή', iban: GR, amount: 487.5, reference: RF },
    `${head}Νίκος Δοκιμή\n${GR}\nEUR487.50\nRENT\n${RF}`],
  ['τετραψήφιο, χωρίς χωριστικό χιλιάδων', { name: 'Α', iban: GR2, amount: 1250.05, reference: RF },
    `${head}Α\n${GR2}\nEUR1250.05\nRENT\n${RF}`],
  ['μακρύ όνομα κόβεται στους 70 χαρακτήρες', { name: 'Ω'.repeat(80), iban: GR, amount: 10, reference: RF },
    `${head}${'Ω'.repeat(70)}\n${GR}\nEUR10.00\nRENT\n${RF}`],
  ['IBAN με κενά και πεζά', { name: 'Β', iban: GR2.toLowerCase().replace(/(.{4})/g, '$1 '), amount: 0.01, reference: RF },
    `${head}Β\n${GR2}\nEUR0.01\nRENT\n${RF}`],
]
for (const [n, input, want] of CASES) {
  const got = epcPayload(input)
  ok(`κείμενο: ${n}`, got === want)
  ok(`χωρά στα ${EPC_MAX_BYTES} byte: ${n}`, new TextEncoder().encode(got || '').length <= EPC_MAX_BYTES)
}
ok('άκυρος IBAN δεν γίνεται ποτέ QR', epcPayload({ name: 'Α', iban: GR.slice(0, -1) + '6', amount: 10, reference: RF }) === null)

// ── Η γεωμετρία ────────────────────────────────────────────────────────────
interface Rect { x: number; y: number; w: number; h: number; fill: string }
function drawn(text: string) {
  const rects: Rect[] = []
  let fill = '#000'
  const ctx = { get fillStyle() { return fill }, set fillStyle(v: string) { fill = v }, fillRect(x: number, y: number, w: number, h: number) { rects.push({ x, y, w, h, fill }) } }
  const canvas = { width: 0, height: 0, style: {} as Record<string, string>, getContext: () => ctx } as unknown as HTMLCanvasElement
  drawQrToCanvas(canvas, text, PAY_QR)
  return { rects, px: canvas.width }
}
// Τα bytes UTF-8, όπως τα γράφει το lib/qr.ts (το ίδιο override, εδώ ρητά).
;(qrcode as unknown as { stringToBytes: (s: string) => number[] }).stringToBytes = s => Array.from(new TextEncoder().encode(s))
const modules = (text: string) => { const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make(); return q.getModuleCount() }

ok('ζώνη ησυχίας 4 modules', PAY_QR.margin === 4)
const worst = epcPayload({ name: 'Ψ'.repeat(70), iban: GR, amount: 999999999.99, text: 'Ξ'.repeat(140) }) || ''
ok('το χειρότερο QR είναι στο όριο byte', new TextEncoder().encode(worst).length >= EPC_MAX_BYTES - 2)
for (const [n, text] of [['συνηθισμένο', epcPayload(CASES[0][1]) || ''], ['μέγιστο', worst]] as const) {
  const count = modules(text)
  const cssModule = PAY_QR.size / (count + 2 * PAY_QR.margin)
  ok(`${n}: module ≥ 3 εικονοστοιχεία CSS (είναι ${cssModule.toFixed(2)})`, cssModule >= 3)
  const { rects, px } = drawn(text)
  const cell = px / (count + 2 * PAY_QR.margin)
  const dark = rects.slice(1)
  ok(`${n}: λευκό φόντο σε όλο το πλαίσιο`, rects[0].fill === '#ffffff' && rects[0].w === px && rects[0].h === px)
  ok(`${n}: κανένα σκούρο μέσα στη ζώνη ησυχίας`, dark.length > 0
    && dark.every(r => r.x >= Math.floor(4 * cell) && r.y >= Math.floor(4 * cell) && r.x + r.w <= Math.ceil(px - 4 * cell) && r.y + r.h <= Math.ceil(px - 4 * cell)))
  ok(`${n}: σκούρο σε υψηλή αντίθεση`, dark.every(r => r.fill === '#0b1b33'))
}

console.log(`payQr.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
