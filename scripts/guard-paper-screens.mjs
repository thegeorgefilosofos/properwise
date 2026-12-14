#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΟΘΟΝΗ ΣΤΟ «ΧΑΡΤΙ» ΔΕΝ ΓΡΑΦΕΙ ΔΙΚΑ ΤΗΣ ΜΕΓΕΘΗ ΚΑΙ ΔΕΝ ΓΥΡΙΖΕΙ ΣΤΙΣ ΚΑΡΤΕΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ. Πριν από το σύστημα «Χαρτί» (11/12/2026) οι
// τέσσερις οθόνες που πέρασαν πρώτες έγραφαν ενσωματωμένα 282 ωμά μεγέθη,
// κενά, γωνίες και σκιές (με το μοτίβο αυτού του φύλακα, στο origin/main
// 2b15117): 79 το Αρχείο, 76 η Απογραφή, 69 οι Επαφές, 45 ο Λογαριασμός, 13 η
// Συντήρηση. Κάθε μία είχε δική της «κάρτα με σκιά», δικό της τίτλο ενότητας
// και δικό της κενό ανάμεσά τους: στη σάρωση της ίδιας μέρας τα κενά
// ενοτήτων ήταν 10, 12, 14, 16, 20 και 24. Ο ιδιοκτήτης το απέρριψε.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ. Κάθε αρχείο σε app/ και components/ που εισάγει από
// το '@/components/Paper' (δηλαδή δήλωσε ότι η οθόνη του είναι στο σύστημα):
//
//   1. ΑΠΟΛΥΤΟ: δεν χρησιμοποιεί τα παλιά σχήματα σελίδας που το σύστημα
//      αντικατέστησε: `<PageTitle`, `<SecHdr`, `<KPIGrid`, `<Card`,
//      `pageShell(`. Ενα από αυτά μέσα σε οθόνη «Χαρτί» είναι δεύτερο σύστημα.
//   2. ΚΑΣΤΑΝΙΑ: το πλήθος των ωμών τιμών στυλ (fontSize, borderRadius,
//      padding*, margin*, gap*, height/minHeight με αριθμό, boxShadow) δεν
//      ανεβαίνει πάνω από το scripts/paper-screens-baseline.json. Αρχείο που
//      δεν είναι στη βάση έχει όριο ΜΗΔΕΝ: μια νέα οθόνη μπαίνει στο σύστημα
//      καθαρή. Το όριο κάθε αρχείου μόνο κατεβαίνει (scripts/lib/ratchet.mjs).
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'
import { tightened } from './lib/ratchet.mjs'

const BASE_FILE = 'scripts/paper-screens-baseline.json'
const BASE = JSON.parse(readFileSync(BASE_FILE, 'utf8'))
const LEGACY = /<(PageTitle|SecHdr|KPIGrid|Card)\b|\bpageShell\(/g
// Ωμή τιμή: αριθμός ή συμβολοσειρά με px. Τα tokens (T.sp.*, var(--…)) περνούν.
const RAW = /\b(fontSize|borderRadius|padding(?:Top|Right|Bottom|Left|Inline|Block)?|margin(?:Top|Right|Bottom|Left|Inline|Block)?|gap|rowGap|columnGap|height|minHeight)\s*:\s*(?:-?\d+(?:\.\d+)?\b|'[^']*\d+px[^']*')|\bboxShadow\s*:/g

const adopters = projectFiles("'app/**/*.tsx' 'components/**/*.tsx'")
  .filter(f => !f.includes('.test.') && f !== 'components/Paper.tsx')
  .filter(f => /from ['"]@\/components\/Paper['"]/.test(readFileSync(f, 'utf8')))

const legacy = [], over = [], now = {}
for (const f of adopters) {
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(LEGACY)) legacy.push(`${f}:${src.slice(0, m.index).split('\n').length}  «${m[0]}»`)
  const n = [...src.matchAll(RAW)].length
  now[f] = n
  const max = BASE.files?.[f] ?? 0
  if (n > max) over.push(`${f}  ${n} ωμές τιμές, όριο ${max}`)
}

if (legacy.length || over.length) {
  if (legacy.length) {
    console.error(`\n✗ ${legacy.length} παλιά σχήματα σελίδας μέσα σε οθόνες του συστήματος «Χαρτί»:\n`)
    for (const l of legacy.slice(0, 30)) console.error(`  ${l}`)
    console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: PageTitle → <PaperHead>, SecHdr και Card → <Section>, KPIGrid →
  <Figures>/<Figure>, pageShell → <Paper> (components/Paper.tsx).`)
  }
  if (over.length) {
    console.error(`\n✗ ${over.length} οθόνες «Χαρτί» με περισσότερες ωμές τιμές στυλ από τη βάση:\n`)
    for (const o of over.slice(0, 30)) console.error(`  ${o}`)
    console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: γράψε το κενό, το μέγεθος ή τη γωνία με τα primitives του
  components/Paper.tsx ή με κλάση \`.ds-*\` (tokens \`--ds-*\`). Νέα οθόνη στο σύστημα
  ξεκινά από το μηδέν· η βάση (${BASE_FILE}) μόνο κατεβαίνει.`)
  }
  console.error('')
  process.exit(1)
}
// Η βάση κλείνει και προς τα κάτω: όποιο αρχείο καθάρισε, κατεβάζει το όριό του.
let loose = false
for (const [f, max] of Object.entries(BASE.files || {})) {
  if (!tightened({ total: now[f] ?? 0, max, what: `ωμές τιμές στυλ στο ${f}`, file: BASE_FILE, key: `files.${f}` })) loose = true
}
if (loose) process.exit(1)
const total = Object.values(now).reduce((a, b) => a + b, 0)
console.log(`✓ «Χαρτί»: ${adopters.length} οθόνες στο σύστημα, κανένα παλιό σχήμα σελίδας, ${total} ωμές τιμές μέσα στη βάση`)
