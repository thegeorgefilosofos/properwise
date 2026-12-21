#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΓΡΑΦΗΜΑ ΣΕ SVG ΖΕΙ ΣΤΟ ΚΟΙΝΟ ΣΥΣΤΗΜΑ (app/dashboard/components/charts)
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ (21/12/2026). Επτά γραφήματα σε τέσσερα αρχεία
// (δάνειο ×4, Euribor, ιστορικό τιμών, δαχτυλίδι της χρονιάς) ζωγράφιζαν το
// δικό τους SVG: επτά άξονες, πέντε πλαίσια υπόδειξης γραμμένα από την αρχή,
// τρεις αποχρώσεις οδηγού (0,45 · 0,4 · 0,9 του --border-subtle), μπλε της
// κύριας ενέργειας σε δύο υπομνήματα που δεν αντιστοιχούσαν σε κανένα σημάδι,
// και δείκτης που δούλευε με ποντίκι ή δάχτυλο αλλά ΟΧΙ με πληκτρολόγιο. Κάθε
// διόρθωση έπρεπε να γραφτεί επτά φορές· οι προηγούμενες γράφτηκαν δύο ή τρεις.
//
// Ολα πέρασαν στο κοινό σύστημα (Line, StressBars, Spark, Ring). Ο φύλακας
// κρατά το επόμενο γράφημα εκεί: όποιος θέλει νέα γραμμή τη ζητά από το
// `charts/Line`, δεν τη ζωγραφίζει.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ. Στα app/**/*.tsx και components/**/*.tsx, έξω από
// τον φάκελο του συστήματος, τρία σημάδια σχεδίου ΑΠΟ ΔΕΔΟΜΕΝΑ:
//   1. `viewBox={`…`}`: καμβάς με μέγεθος που μετριέται ή υπολογίζεται.
//   2. `<line|circle|rect|polyline|polygon …>` με συντεταγμένη από έκφραση
//      (`x1={…}`, `cy={…}`, `points={…}`).
//   3. `<path d={`…`}>` ή `d={κάτι(…)}`: διαδρομή χτισμένη από τιμές.
// Τα εικονίδια γράφουν σταθερές συντεταγμένες («M14 2H6…») ή περνούν μια
// έτοιμη διαδρομή με όνομα (`d={d}`) και ΔΕΝ πιάνονται.
//
// ΕΞΑΙΡΕΣΕΙΣ ΚΑΙ ΓΙΑΤΙ.
//   · app/dashboard/components/charts/**: εκεί ζει το σύστημα.
//   · app/og/**: εικόνες κοινοποίησης που αποδίδονται στον διακομιστή σε PNG·
//     δεν φτάνουν ποτέ στην οθόνη ως γράφημα.
//   · `.test.`: οι σουίτες γράφουν το μοτίβο για να το ψάξουν.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'

const KIT = 'app/dashboard/components/charts/'
const files = projectFiles("'app/**/*.tsx' 'components/**/*.tsx'")
  .filter(f => !f.startsWith(KIT) && !f.startsWith('app/og/') && !f.includes('.test.'))

// Ενα στοιχείο μπορεί να απλώνεται σε πολλές γραμμές: το μοτίβο διαβάζει ως
// το επόμενο `<`, όχι ως το τέλος της γραμμής.
const RULES = [
  { re: /viewBox=\{`/g, ti: 'καμβάς με υπολογισμένο viewBox' },
  { re: /<(?:line|circle|rect|polyline|polygon)\b[^<]{0,600}?\s(?:x1|x2|y1|y2|cx|cy|points)=\{/g, ti: 'σχήμα με συντεταγμένη από έκφραση' },
  { re: /<path\b[^<]{0,600}?\sd=\{(?:`|[A-Za-z_$][\w$.]*\()/g, ti: 'διαδρομή χτισμένη από τιμές' },
]

const provlimata = []
for (const f of files) {
  const src = readFileSync(f, 'utf8')
  for (const r of RULES) for (const m of src.matchAll(r.re)) {
    provlimata.push({ arxeio: f, grammi: src.slice(0, m.index).split('\n').length, ti: r.ti })
  }
}

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} γραφήματα σε SVG έξω από το κοινό σύστημα:\n`)
  for (const p of provlimata.slice(0, 30)) console.error(`  ${p.arxeio}:${p.grammi}  «${p.ti}»`)
  if (provlimata.length > 30) console.error(`  … και ${provlimata.length - 30} ακόμη`)
  console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: γραμμή στον χρόνο → <Line> (${KIT}Line.tsx), γρήγορη τάση → <Spark>,`)
  console.error(`  «πόσο το καθένα» → <ColumnChart>, μέρος από το όλο → <Bar> του Theme ή <Ring>.`)
  console.error(`  Αν το σύστημα δεν έχει το σχήμα που χρειάζεσαι, πρόσθεσέ το ΕΚΕΙ, με τους ίδιους`)
  console.error(`  οδηγούς (--hairline), τον ίδιο τόνο (--chart-accent) και πληκτρολόγιο.\n`)
  process.exit(1)
}
console.log(`✓ Γραφήματα: κανένα SVG από δεδομένα έξω από το ${KIT} (${files.length} αρχεία)`)
