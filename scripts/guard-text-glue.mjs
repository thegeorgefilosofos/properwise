#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΑΡΙΘΜΟΣ ΔΕΝ ΧΩΡΙΖΕΤΑΙ ΑΠΟ ΤΗ ΜΟΝΑΔΑ ΤΟΥ ΚΑΙ ΚΑΘΕ ΤΙΤΛΟΣ ΖΥΓΙΖΕΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (29/10/2026). Ο ιδιοκτήτης: «η ζύγιση και η στοίχιση δεν
// είναι πλήρεις, σπάει λάθος». Η σάρωση ζύγισης (40 σκηνές του πάγκου και 31
// δημόσιες σελίδες, 11 πλάτη από 320 ώς 1.440, δύο θέματα) βρήκε δύο
// κατηγορίες που γίνονται μηχανικά:
//
//   1. ΑΡΙΘΜΟΣ ΚΑΙ ΜΟΝΑΔΑ ΣΕ ΔΥΟ ΓΡΑΜΜΕΣ. «…τις πρώτες 30» στο τέλος της
//      γραμμής και «ημέρες.» στην αρχή της επόμενης, στην κάρτα κάθε
//      υπολογιστή· «άνω των 80» / «τ.μ.» σε τέσσερις οδηγούς. Ο λόγος ήταν ένας:
//      517 σημεία σε 111 αρχεία έγραφαν αριθμό ή `{έκφραση}` και μονάδα με
//      ΑΠΛΟ κενό, που είναι επιτρεπτό σημείο αλλαγής γραμμής. Διορθώθηκαν όλα
//      με αδιάσπαστο (U+00A0). Ο φύλακας κρατά το μηδέν.
//
//   2. ΤΙΤΛΟΙ ΠΟΥ ΔΕΝ ΕΙΝΑΙ <h> ΜΕ ΜΙΑ ΛΕΞΗ ΜΟΝΗ ΣΤΗ ΔΕΥΤΕΡΗ ΓΡΑΜΜΗ. «Πρόσθεσε
//      ενοικιαστή και / ενοίκιο», «ΔΟΣΗ ΔΑΝΕΙΟΥ / / ΜΗΝΑ». Το `balance` ζούσε
//      μόνο στα <h1>–<h4>. Η ρίζα είναι δύο κανόνες με μηδενική εξειδίκευση στο
//      app/globals.css· αν σβηστούν, ξαναγυρίζουν σε όλες τις οθόνες μαζί και
//      κανένας άλλος έλεγχος δεν το βλέπει (το κείμενο είναι σωστό, σπάει μόνο
//      η εικόνα). Ο φύλακας απαιτεί να υπάρχουν.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ.
//   · τα .tsx του app/** και του components/**, εκτός από δοκιμές και το
//     app/api/** (απαντήσεις JSON και email, όχι σελίδα)· οι γραμμές σχολίων
//     εξαιρούνται. ΟΧΙ τα σκέτα .ts: εκεί ζουν και τα κείμενα που πάνε στη Νόα
//     (prompt), στις εξαγωγές και στις δοκιμές, όπου το U+00A0 δεν βοηθά
//     καμία οθόνη και αλλάζει συγκρίσεις κειμένου. Ο,τι .ts γράφει μόνο για
//     σελίδα δένεται με το χέρι (app/landingContent.ts).
//     Απαγορεύεται: ψηφίο ή `}` (τέλος έκφρασης JSX ή `${…}`) + ΑΠΛΟ κενό +
//     μονάδα χρόνου, επιφάνειας, ενέργειας ή πλήθους (βλ. UNIT).
//   · app/globals.css: ο κανόνας `:where([class*="-title"], [class*="-label"] …)
//     { text-wrap-style: balance }` και ο `:where(p, li, dd, blockquote)…
//     { text-wrap-style: pretty }`. ΜΕ ΤΟ LONGHAND: το shorthand `text-wrap`
//     γράφει και `text-wrap-mode: wrap` και ακύρωνε το `nowrap` που
//     κληρονομούν τα ποσά των πινάκων («Αγορά 615,00€» σε τέσσερις σειρές).
//
// ΤΟ € ΔΕΝ ΕΙΝΑΙ ΕΔΩ: γράφεται κολλητά στο ποσό («1.234,56€», guard-euro-space)
// και ο αλγόριθμος αλλαγής γραμμής (UAX #14, LB25) δεν σπάει ποτέ ανάμεσα σε
// αριθμό και σύμβολο νομίσματος.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'

const UNIT = '(?:ημέρες|ημέρα|ημερών|μέρες|μήνες|μήνα|μηνών|έτη|ετών|χρόνια|χρόνο|ώρες|εβδομάδες|εργάσιμες|δόσεις|δόση|τ\\.μ\\.|kWh|ακίνητα|ακίνητο|νύχτες|λεπτά)'
const RE = new RegExp(`(\\d|\\}) (?=${UNIT}(?!\\p{L}))`, 'gu')

const files = projectFiles("'app/**/*.tsx' 'components/**/*.tsx'")
  .filter(f => !/\.test\.tsx?$|testkit|^app\/api\//.test(f))

const provlimata = []
for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n')
  lines.forEach((line, i) => {
    const t = line.trim()
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return
    for (const m of line.matchAll(RE)) {
      provlimata.push({ arxeio: f, grammi: i + 1, ti: line.slice(Math.max(0, m.index - 25), m.index + 22).trim() })
    }
  })
}

const css = readFileSync('app/globals.css', 'utf8')
const kanones = [
  { re: /:where\(\[class\*="-title"\], \[class\*="-label"\][^{]*\)\s*\{\s*text-wrap-style:\s*balance;?\s*\}/, ti: 'ο κανόνας `:where([class*="-title"], [class*="-label"] …) { text-wrap-style: balance }`' },
  { re: /:where\(p, li, dd, blockquote\)[^{]*\{\s*text-wrap-style:\s*pretty;?\s*\}/, ti: 'ο κανόνας `:where(p, li, dd, blockquote)… { text-wrap-style: pretty }`' },
]
// 2β. ΚΑΙ ΟΣΑ ΔΕΝ ΕΧΟΥΝ ΟΥΤΕ ΚΛΑΣΗ ΟΥΤΕ <p> (15/12/2026). Η σάρωση γραμμής
// (scripts/e2e-allagi-grammis.mjs) μέτρησε 116 μπλοκ με μία λέξη μόνη στην
// τελευταία γραμμή σε 111 σκηνές × 390/1440: <div> και <span> με στυλ στο
// στοιχείο, που οι δύο κανόνες από πάνω δεν βλέπουν. Τα πιάνει η κληρονομιά:
// `pretty` από το <body>, `balance` μέσα στην εφαρμογή, `pretty` ξανά σε ό,τι ο
// στοιχειοθέτης σημαδεύει παράγραφο. Αν σβηστεί ένας, ξαναγυρίζουν.
kanones.push(
  { re: /:where\(body\)\s*\{\s*text-wrap-style:\s*pretty;?\s*\}/, ti: 'ο κανόνας `:where(body) { text-wrap-style: pretty }`' },
  { re: /:where\(\.app-content\)\s*\{\s*text-wrap-style:\s*balance;?\s*\}/, ti: 'ο κανόνας `:where(.app-content) { text-wrap-style: balance }`' },
  { re: /:where\(\.app-content \[data-ts="j"\]\)\s*\{\s*text-wrap-style:\s*pretty;?\s*\}/, ti: 'ο κανόνας `:where(.app-content [data-ts="j"]) { text-wrap-style: pretty }`' },
  // Και τα πεδία έξω από τη ζύγιση: αλλιώς το κείμενο χορεύει όσο γράφεται
  // (LG_FIELD=1 στο scripts/e2e-allagi-grammis.mjs).
  { re: /:where\(\.app-content\) :where\(textarea, \[contenteditable\], input, select\)\s*\{\s*text-wrap-style:\s*auto;?\s*\}/, ti: 'ο κανόνας `:where(.app-content) :where(textarea, [contenteditable], input, select) { text-wrap-style: auto }`' },
)
const leipoun = kanones.filter(k => !k.re.test(css))

// 3. ΟΙ ΜΙΚΡΕΣ ΛΕΞΕΙΣ ΚΑΤΕΒΑΙΝΟΥΝ ΜΕ ΤΗΝ ΕΠΟΜΕΝΗ (14/11/2026). Στην Πολιτική
// απορρήτου στα 375, 179 από 488 γραμμές τελείωναν σε «και», «σε», «στο»,
// «του». Η πρόζα περνά από το `walk` του components/Hyphen.tsx (`hy()` και
// `refsOnly()`: νομικές σελίδες, οδηγοί, δημόσιες παράγραφοι) και εκεί το
// `bindShortWords` (lib/core/hyphenate.ts) κάνει αδιάσπαστο το κενό μετά από
// κάθε μικρή λέξη. Αν σβηστεί η κλήση ή λείψει λέξη από τη λίστα, η εικόνα
// χαλά σε όλες τις σελίδες μαζί και το κείμενο μένει σωστό: κανένας άλλος
// έλεγχος δεν το βλέπει.
const MIKRES = ['και', 'σε', 'στο', 'στη', 'στην', 'στον', 'την', 'τον', 'του', 'της', 'τη', 'τα', 'οι', 'με', 'για', 'ή', 'ο', 'η', 'το', 'να', 'θα', 'δεν', 'από']
const hyphenSrc = readFileSync('components/Hyphen.tsx', 'utf8')
const libSrc = readFileSync('lib/core/hyphenate.ts', 'utf8')
const lista = (/export const SHORT_WORDS = \[([\s\S]*?)\]/.exec(libSrc) || [])[1] || ''
const stiLista = new Set([...lista.matchAll(/'([^']+)'/g)].map(m => m[1]))
if (!/bindRefs\(bindShortWords\(node\)\)/.test(hyphenSrc)) {
  leipoun.push({ ti: 'το components/Hyphen.tsx δεν περνά την πρόζα από το `bindShortWords` (`bindRefs(bindShortWords(node))` στο `walk`)' })
}
// Και στην εφαρμογή: ο στοιχειοθέτης (lib/ui/typeset.ts) δένει τις μικρές λέξεις
// στις παραγράφους του `.app-content`, όπως το `walk` στις δημόσιες σελίδες.
const typesetSrc = readFileSync('lib/ui/typeset.ts', 'utf8')
if (!/bindRefs\(bindShortWords\(raw/.test(typesetSrc)) {
  leipoun.push({ ti: 'το lib/ui/typeset.ts δεν περνά τις παραγράφους της εφαρμογής από το `bindShortWords` (`bindRefs(bindShortWords(raw…))` στο `proseText`)' })
}
const xoris = MIKRES.filter(w => !stiLista.has(w))
if (xoris.length) leipoun.push({ ti: `από το SHORT_WORDS του lib/core/hyphenate.ts λείπουν: ${xoris.map(w => `«${w}»`).join(', ')}` })

if (provlimata.length || leipoun.length) {
  if (provlimata.length) {
    console.error(`\n✗ ${provlimata.length} αριθμοί χωρισμένοι από τη μονάδα τους με απλό κενό:\n`)
    for (const p of provlimata.slice(0, 30)) console.error(`  ${p.arxeio}:${p.grammi}  «${p.ti}»`)
    if (provlimata.length > 30) console.error(`  … και άλλα ${provlimata.length - 30}`)
    console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: γράψε αδιάσπαστο κενό (U+00A0) ανάμεσα στον αριθμό και τη μονάδα:`)
    console.error(`  «{n} ημέρες», «\${n} τ.μ.». Στο τερματικό φαίνεται ίδιο· ο περιηγητής δεν σπάει εκεί.\n`)
  }
  for (const k of leipoun) {
    if (k.re) {
      console.error(`\n✗ Λείπει από το app/globals.css ${k.ti}.`)
      console.error(`  ΤΙ ΝΑ ΚΑΝΕΙΣ: ξαναβάλ' τον (βλ. «ΚΑΙ ΟΙ ΤΙΤΛΟΙ ΠΟΥ ΔΕΝ ΕΙΝΑΙ <h>» στο ίδιο αρχείο).\n`)
    } else {
      console.error(`\n✗ ${k.ti}.`)
      console.error(`  ΤΙ ΝΑ ΚΑΝΕΙΣ: ξαναβάλ' το (βλ. «ΟΙ ΜΙΚΡΕΣ ΛΕΞΕΙΣ ΔΕΝ ΜΕΝΟΥΝ ΣΤΟ ΤΕΛΟΣ ΤΗΣ ΓΡΑΜΜΗΣ» στο lib/core/hyphenate.ts).\n`)
    }
  }
  process.exit(1)
}
console.log(`✓ κανένας αριθμός χωρίς τη μονάδα του σε ${files.length} αρχεία · οι κανόνες ζύγισης τίτλων και παραγράφων στη θέση τους · οι μικρές λέξεις δεμένες στην πρόζα`)
