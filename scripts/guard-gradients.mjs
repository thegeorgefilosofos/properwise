#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΔΙΑΒΑΘΜΙΣΗ ΜΟΝΟ ΜΕΣΑ ΣΤΑ ΣΗΜΑΔΙΑ ΤΩΝ ΓΡΑΦΗΜΑΤΩΝ, ΠΟΥΘΕΝΑ ΑΛΛΟΥ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ. Η κατεύθυνση «Χαρτί» (docs/ux/kateuthynsi.md,
// αρχή 5) λέει «χωρίς διαβαθμίσεις και λάμψεις» και ο κανόνας ζούσε μόνο εκεί,
// σε κείμενο. Στις 14/12/2026 το app/, τα components και το app/globals.css
// είχαν 73 διαβαθμίσεις σε 17 αρχεία: οι 8 ήταν στα
// γραφήματα του δανείου και της απόδοσης, σε τρεις γραφές του
// μπλε· και μία «λάμψη» κάτω από τη γραμμή της απόδοσης. Κανένας φύλακας δεν
// τις μετρούσε, οπότε η επόμενη έμπαινε χωρίς να το δει κανείς.
//
// Ο ιδιοκτήτης ενέκρινε ΜΙΑ εξαίρεση (14/12/2026): ήπια διαβάθμιση ΜΕΣΑ στα
// σημάδια των γραφημάτων (ράβδος, περιοχή κάτω από γραμμή), για βάθος χωρίς
// 3D. Πουθενά αλλού.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ.
//   · Αρχεία: app/**/*.{ts,tsx} (πίνακας ελέγχου, δημόσιες σελίδες, εικόνες
//     κοινοποίησης), components/**/*.{ts,tsx} και το app/globals.css. Οι σουίτες (`.test.`) όχι: ένας έλεγχος που απαιτεί
//     «καμία διαβάθμιση» γράφει τη λέξη για να την ψάξει.
//   · Μοτίβο: `linear-gradient(`, `radial-gradient(`, `conic-gradient(`
//     (και `repeating-`), `<linearGradient`, `<radialGradient`.
//   · ΕΞΑΙΡΕΣΗ, ΟΝΟΜΑΣΤΙΚΗ: ΔΥΟ ΑΡΧΕΙΑ, όχι φάκελος. Το charts/marks.ts (οι
//     ράβδοι σε CSS) και το charts/fills.tsx (οι γεμίσεις σε SVG) του
//     app/dashboard/components. Ένας φάκελος θα άφηνε και ένα κουμπί με
//     διαβάθμιση να περάσει, αρκεί να ζούσε δίπλα στα γραφήματα· ένα γράφημα
//     που θέλει διαβάθμιση την παίρνει από αυτά τα δύο, δεν τη γράφει.
//   · ΚΑΣΤΑΝΙΑ για ό,τι υπήρχε πριν (scripts/gradient-baseline.json): όριο ανά
//     αρχείο, η μέτρηση της πρώτης ημέρας, μόνο προς τα κάτω. Αρχείο εκτός
//     βάσης έχει όριο ΜΗΔΕΝ. Οι δημόσιες σελίδες (αρχική, βιτρίνα, εικόνες
//     κοινοποίησης) μπήκαν στη βάση με ό,τι είχαν: η αρχή 5 μιλά για την
//     εφαρμογή, αλλά καμία ΝΕΑ διαβάθμιση δεν μπαίνει ούτε εκεί αθόρυβα.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'
import { tightened } from './lib/ratchet.mjs'

const BASE_FILE = 'scripts/gradient-baseline.json'
const BASE = JSON.parse(readFileSync(BASE_FILE, 'utf8'))
const ALLOW = ['app/dashboard/components/charts/marks.ts', 'app/dashboard/components/charts/fills.tsx']
const GRAD = /(?:repeating-)?(?:linear|radial|conic)-gradient\(|<(?:linear|radial)Gradient\b/g

const files = [
  ...projectFiles("'app/**/*.tsx' 'app/**/*.ts' 'components/**/*.tsx' 'components/**/*.ts'"),
  'app/globals.css',
].filter(f => !f.includes('.test.') && !ALLOW.includes(f))

const over = [], now = {}
for (const f of files) {
  const src = readFileSync(f, 'utf8')
  const hits = [...src.matchAll(GRAD)]
  if (!hits.length) continue
  now[f] = hits.length
  const max = BASE.files?.[f] ?? 0
  if (hits.length > max) {
    const first = hits[max] ?? hits[0]
    over.push({ f, n: hits.length, max, line: src.slice(0, first.index).split('\n').length, what: first[0] })
  }
}

if (over.length) {
  console.error(`\n✗ ${over.length} αρχεία με διαβάθμιση έξω από τα σημάδια των γραφημάτων:\n`)
  for (const o of over.slice(0, 30)) console.error(`  ${o.f}:${o.line}  «${o.what}»  ${o.n} διαβαθμίσεις, όριο ${o.max}`)
  if (over.length > 30) console.error(`  … και ${over.length - 30} ακόμη`)
  console.error(`
  ΤΙ ΝΑ ΚΑΝΕΙΣ: επίπεδο γέμισμα από token (κατεύθυνση «Χαρτί», αρχή 5). Αν είναι
  σημάδι γραφήματος (ράβδος, περιοχή κάτω από γραμμή), πάρε τη γέμιση από το
  ${ALLOW.join(' ή ')} (.ch-bar, .ch-hbar, .ch-seg· BarFill, AreaFill,
  ArcFill). Η βάση (${BASE_FILE}) μόνο κατεβαίνει.
`)
  process.exit(1)
}
let loose = false
for (const [f, max] of Object.entries(BASE.files || {})) {
  if (!tightened({ total: now[f] ?? 0, max, what: `διαβαθμίσεις στο ${f}`, file: BASE_FILE, key: `files.${f}` })) loose = true
}
if (loose) process.exit(1)
const total = Object.values(now).reduce((a, b) => a + b, 0)
console.log(`✓ διαβαθμίσεις μόνο στα σημάδια των γραφημάτων (${ALLOW.join(', ')}) · ${total} παλιές μέσα στη βάση, σε ${files.length} αρχεία`)
