#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΛΩΡΙΔΑ ΤΗΣ ΝΟΑΣ: ΟΣΟ ΤΟ ΚΟΥΜΠΙ ΚΑΙ ΟΥΤΕ ΕΝΑ ΕΙΚΟΝΟΣΤΟΙΧΕΙΟ ΠΑΡΑΠΑΝΩ
// ───────────────────────────────────────────────────────────────────────────
// ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ (11/12/2026): «τίποτα πάνω σε τίποτα, ούτε στην κύλιση».
// Το πλωτό κουμπί της Νόας σκέπαζε περιεχόμενο στην ηρεμία και στο τέλος της
// κύλισης. Στο τηλέφωνο η στήλη τελειώνει πλέον πάνω από το κουμπί: η
// `.app-main` κρατά κάτω από τη στήλη το ύψος της πλοήγησης ΚΑΙ μια λωρίδα
// (`--fab-lane` = ύψος κουμπιού + 16px) όπου κάθεται μόνο το κουμπί.
//
// Το `scripts/e2e-noa-cover.mjs` δεχόταν άδεια ζώνη 1px ανάμεσα στη στήλη και
// την πλοήγηση. Με τη λωρίδα δέχεται `lane + 1`. Αυτή η χαλάρωση στέκει μόνο
// αν η λωρίδα (α) υπάρχει μόνο για το κουμπί και (β) δεν μεγαλώνει ούτε
// μικραίνει σιωπηλά. Το e2e θέλει φυλλομετρητή και το βήμα των φυλάκων στο CI
// δεν έχει· γι' αυτό ο φύλακας διαβάζει την ίδια γεωμετρία από τις πηγές της:
//
//   1. Ο κανόνας του τηλεφώνου για την `.app-main` κρατά πέρα από την
//      πλοήγηση ΑΚΡΙΒΩΣ `var(--fab-lane)`. Επιπλέον όρος = άδεια ζώνη
//      μεγαλύτερη από τη λωρίδα. Όρος που λείπει = περιεχόμενο κάτω από το
//      κουμπί.
//   2. Η λωρίδα ξεπερνά την απόσταση του κουμπιού από την πλοήγηση
//      (`--fab-bottom`): αλλιώς η στήλη τελειώνει κάτω από την κορυφή του.
//   3. Το e2e μετρά τη λωρίδα με τα ίδια px που τη δηλώνει το CSS και
//      κόβει στο `lane + 1`, όχι σε φαρδύτερο περιθώριο.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'

const CSS = 'app/globals.css'
const E2E = 'scripts/e2e-noa-cover.mjs'
const css = readFileSync(CSS, 'utf8')
const e2e = readFileSync(E2E, 'utf8')
const lines = css.split('\n')
const at = (re) => { const i = lines.findIndex(l => re.test(l)); return i < 0 ? null : { i, line: lines[i] } }
const provlimata = []
const fail = (arxeio, grammi, ti) => provlimata.push({ arxeio, grammi, ti })

// ── 2. Η λωρίδα και η θέση του κουμπιού στο τηλέφωνο ──────────────────────
const laneDecl = at(/^\s*--fab-lane:\s*calc\(var\(--fab-h\)\s*\+\s*\d+px\);/)
const bottomDecl = at(/^\s*--fab-bottom:\s*calc\(var\(--nav-h\)\s*\+\s*env\(safe-area-inset-bottom,\s*0px\)\s*\+\s*\d+px\);/)
const laneAir = laneDecl ? Number(laneDecl.line.match(/\+\s*(\d+)px\);/)[1]) : null
const fabOffset = bottomDecl ? Number(bottomDecl.line.match(/\+\s*(\d+)px\);/)[1]) : null
if (laneAir == null) fail(CSS, 1, 'λείπει το `--fab-lane: calc(var(--fab-h) + Npx)` του τηλεφώνου')
if (fabOffset == null) fail(CSS, 1, 'λείπει το `--fab-bottom: calc(var(--nav-h) + env(…) + Npx)` του τηλεφώνου')
if (laneAir != null && fabOffset != null && laneAir <= fabOffset) {
  fail(CSS, laneDecl.i + 1, `η λωρίδα αφήνει ${laneAir}px πάνω από το κουμπί ενώ το κουμπί κάθεται ${fabOffset}px πάνω από την πλοήγηση: η στήλη τελειώνει κάτω από την κορυφή του`)
}

// ── 1. Η `.app-main` κρατά πέρα από την πλοήγηση ακριβώς τη λωρίδα ────────
const MAIN = /:root:has\(\.bottom-nav\):has\(\.pa-fab-wrap\)\s+\.app-main\s*\{\s*padding-bottom:\s*calc\((.*)\);\s*\}/
const main = at(MAIN)
if (!main) fail(CSS, 1, 'λείπει ο κανόνας `:root:has(.bottom-nav):has(.pa-fab-wrap) .app-main { padding-bottom: calc(…) }`')
else {
  const terms = main.line.match(MAIN)[1].split(/\s+\+\s+/).map(t => t.trim())
  const rest = terms.filter(t => t !== 'var(--nav-h)' && t !== 'env(safe-area-inset-bottom, 0px)')
  if (!terms.includes('var(--nav-h)')) fail(CSS, main.i + 1, 'ο χώρος κάτω από τη στήλη δεν περιέχει το ύψος της πλοήγησης')
  if (!rest.includes('var(--fab-lane)')) fail(CSS, main.i + 1, 'λείπει η λωρίδα της Νόας: το περιεχόμενο φτάνει κάτω από το κουμπί')
  const extra = rest.filter(t => t !== 'var(--fab-lane)')
  if (extra.length) fail(CSS, main.i + 1, `επιπλέον χώρος κάτω από τη στήλη (${extra.join(' + ')}): άδεια ζώνη μεγαλύτερη από τη λωρίδα`)
}
// Δεύτερος κανόνας που ξαναγράφει το ίδιο κενό θα παρέκαμπτε τον έλεγχο.
lines.forEach((l, i) => {
  if (main && i === main.i) return
  if (/\.bottom-nav\)[^{]*\.app-main\s*\{[^}]*padding(-bottom)?:/.test(l) && /pa-fab-wrap/.test(l)) {
    fail(CSS, i + 1, 'δεύτερος κανόνας για το κενό της `.app-main` με τη Νόα: ένας μόνο κρατά τη λωρίδα')
  }
})

// ── 3. Το e2e μετρά την ίδια λωρίδα και κόβει στο +1 ──────────────────────
const e2eLane = e2e.match(/const lane = Math\.round\(f\.height \+ (\d+)\)/)
if (!e2eLane) fail(E2E, 1, 'λείπει το `const lane = Math.round(f.height + N)`')
else if (laneAir != null && Number(e2eLane[1]) !== laneAir) {
  fail(E2E, e2e.slice(0, e2eLane.index).split('\n').length, `το e2e μετρά λωρίδα ${e2eLane[1]}px ενώ το CSS δηλώνει ${laneAir}px`)
}
const cut = e2e.match(/r\.frame\.gap > r\.frame\.lane \+ (\d+)\)/)
if (!cut) fail(E2E, 1, 'λείπει ο έλεγχος `r.frame.gap > r.frame.lane + 1`')
else if (cut[1] !== '1') fail(E2E, e2e.slice(0, cut.index).split('\n').length, `το e2e δέχεται άδεια ζώνη lane + ${cut[1]}px αντί για lane + 1`)

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} προβλήματα στη λωρίδα της Νόας:\n`)
  for (const p of provlimata) console.error(`  ${p.arxeio}:${p.grammi}  ${p.ti}`)
  console.error('\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: η στήλη τελειώνει πάνω από το κουμπί και η ζώνη από κάτω')
  console.error('  έχει ακριβώς το ύψος της λωρίδας (`--fab-lane`). Ούτε περιεχόμενο κάτω από')
  console.error('  το κουμπί ούτε άδεια ζώνη πάνω από την πλοήγηση.\n')
  process.exit(1)
}
console.log(`✓ λωρίδα Νόας: ύψος κουμπιού + ${laneAir}px, κουμπί ${fabOffset}px πάνω από την πλοήγηση, e2e στο lane + 1`)
