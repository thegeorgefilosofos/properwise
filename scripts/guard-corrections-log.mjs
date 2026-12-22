#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΑΛΛΑΓΗ ΤΙΜΗΣ ΣΕ ΚΑΝΟΝΑ ΦΟΡΟΥ ΔΗΛΩΝΕΙ ΑΝ ΕΙΝΑΙ ΔΙΟΡΘΩΣΗ ΛΑΘΟΥΣ ΜΑΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (22/12/2026). Κάτω από κάθε ποσό μπαίνει η πρόταση «Αν βρεθεί
// λάθος δικό μας, το διορθώνουμε και σε ειδοποιούμε». Η ειδοποίηση φεύγει από
// μια γραμμή του `public.corrections` (lib/legal/corrections.ts). Ως σήμερα μια
// τιμή στο lib/tax ή στον ΕΝΦΙΑ άλλαζε σε ένα PR και κανείς δεν ρωτούσε «ήταν
// λάθος μας; ειδοποιήσαμε;». Η πρόταση θα γινόταν ψέμα την πρώτη φορά που
// κάποιος διόρθωνε έναν συντελεστή και ξεχνούσε τη γραμμή.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ. Για κάθε αρχείο κανόνων (lib/tax/**, lib/billing/enfia.ts,
// lib/billing/greekTax.ts, χωρίς τις δοκιμές) ένα αποτύπωμα των ΤΙΜΩΝ: όλοι
// οι αριθμοί του κώδικα (μαζί με όσους ζουν σε συμβολοσειρές, όπως οι
// ημερομηνίες) χωρίς τα σχόλια. Σχόλιο, μετονομασία ή μορφοποίηση δεν το αλλάζουν· ένας συντελεστής,
// ένα όριο ή μια προθεσμία το αλλάζουν. Το αποτύπωμα γράφεται στο
// lib/legal/correctionsLedger.json μαζί με τη ΔΗΛΩΣΗ της τελευταίας αλλαγής:
//   "because": "correction"      ήταν λάθος δικό μας· `migration` δείχνει τη
//                                μετάβαση που γράφει `insert into public.corrections`
//   "because": "not_correction"  δεν ήταν (νέος νόμος, νέα χρονιά, νέα απόφαση
//                                ΑΑΔΕ)· `reason` λέει ποιο, με την πηγή του
// Αποτύπωμα που δεν ταιριάζει: κόκκινο, ώσπου να γραφτεί η δήλωση και το νέο.
//
// ΓΙΑΤΙ ΑΠΟΤΥΠΩΜΑ ΚΑΙ ΟΧΙ ΔΙΑΦΟΡΑ ΑΠΟ ΤΟ origin/main. Το CI κάνει checkout του
// merge ref με βάθος 1 (actions/checkout, χωρίς fetch-depth): ούτε origin/main
// ούτε ιστορικό για merge-base. Το .github/workflows είναι προστατευμένο.
// Ένας φύλακας διαφοράς θα έβγαινε πράσινος επειδή δεν βρίσκει βάση. Το
// αποτύπωμα δεν χρειάζεται git: ίδια απάντηση τοπικά, στο CI και μετά το squash,
// και η δήλωση φαίνεται στη διαφορά του PR, εκεί που την κρίνει ο αξιολογητής.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { projectFiles } from './lib/git-files.mjs'

const LEDGER = 'lib/legal/correctionsLedger.json'
const MIGDIR = 'supabase/migrations'
const EXTRA = ['lib/billing/enfia.ts', 'lib/billing/greekTax.ts']

const watched = [
  ...projectFiles("'lib/tax/**/*.ts'").filter(f => !f.endsWith('.test.ts')),
  ...EXTRA.filter(f => existsSync(f)),
].sort()

/** Ο κώδικας χωρίς σχόλια· οι συμβολοσειρές μένουν (κρατούν ημερομηνίες). */
function stripComments(src) {
  let out = '', i = 0, q = null
  while (i < src.length) {
    const ch = src[i], nx = src[i + 1]
    if (q) {
      out += ch
      if (ch === '\\') { out += nx ?? ''; i += 2; continue }
      if (ch === q) q = null
      i++; continue
    }
    if (ch === '/' && nx === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (ch === '/' && nx === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; out += ' '; continue }
    if (ch === "'" || ch === '"' || ch === '`') q = ch
    out += ch; i++
  }
  return out
}

/** Οι τιμές του αρχείου, με τη σειρά τους: κάθε αριθμός που δεν είναι μέρος ονόματος. */
function values(src) {
  return stripComments(src).match(/(?<![\w$.])\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?/g) ?? []
}
const fingerprint = (src) => createHash('sha256').update(values(src).join(' ')).digest('hex').slice(0, 16)

let ledger = {}
const problems = []
try { ledger = JSON.parse(readFileSync(LEDGER, 'utf8')) } catch (e) { problems.push({ file: LEDGER, what: `δεν διαβάζεται (${e.message})` }) }
const entries = ledger.files ?? {}

for (const file of watched) {
  const now = fingerprint(readFileSync(file, 'utf8'))
  const e = entries[file]
  if (!e) { problems.push({ file, what: `νέο αρχείο κανόνων χωρίς εγγραφή· γράψε "values": "${now}" και τη δήλωση` }); continue }
  if (e.values !== now) {
    problems.push({ file, what: `οι τιμές άλλαξαν (${e.values} → ${now}). Δήλωσε αν ήταν λάθος δικό μας και γράψε "values": "${now}"` })
    continue
  }
  if (e.because === 'correction') {
    const mig = typeof e.migration === 'string' ? `${MIGDIR}/${e.migration}` : ''
    if (!mig || !existsSync(mig)) problems.push({ file, what: `"because": "correction" χωρίς υπαρκτή μετάβαση (${e.migration ?? 'λείπει'})` })
    else if (!/insert\s+into\s+public\.corrections\b/i.test(readFileSync(mig, 'utf8'))) problems.push({ file, what: `η μετάβαση ${e.migration} δεν γράφει γραμμή στο public.corrections` })
  } else if (e.because === 'not_correction') {
    if (typeof e.reason !== 'string' || e.reason.trim().length < 20) problems.push({ file, what: '"because": "not_correction" χωρίς "reason" (τι άλλαξε και η πηγή του, 20+ χαρακτήρες)' })
  } else {
    problems.push({ file, what: `"because" πρέπει να είναι "correction" ή "not_correction", όχι ${JSON.stringify(e.because)}` })
  }
}
for (const file of Object.keys(entries)) {
  if (!watched.includes(file)) problems.push({ file, what: 'η εγγραφή δείχνει αρχείο που δεν υπάρχει πια· σβήσ’ την' })
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} αλλαγές τιμών χωρίς δήλωση διόρθωσης (${LEDGER}):\n`)
  for (const p of problems.slice(0, 30)) console.error(`  ${p.file}:1  ${p.what}`)
  if (problems.length > 30) console.error(`  … και ${problems.length - 30} ακόμη`)
  console.error(`
  ΤΙ ΝΑ ΚΑΝΕΙΣ. Η πρόταση κάτω από κάθε ποσό λέει «Αν βρεθεί λάθος δικό μας, το
  διορθώνουμε και σε ειδοποιούμε». Για το αρχείο, στο ${LEDGER}:
    · ΛΑΘΟΣ ΔΙΚΟ ΜΑΣ: νέα μετάβαση με «insert into public.corrections (area,
      summary_el, summary_en, source, source_url, created_by) values (…)» και
      "because": "correction", "migration": "<όνομα αρχείου>".
    · ΟΧΙ ΛΑΘΟΣ (νέος νόμος, νέα χρονιά): "because": "not_correction",
      "reason": "<τι άλλαξε, με ΦΕΚ, νόμο ή απόφαση ΑΑΔΕ>".
  Και στις δύο περιπτώσεις "values": το νέο αποτύπωμα που γράφει η γραμμή πάνω.\n`)
  process.exit(1)
}
console.log(`✓ οι τιμές ${watched.length} αρχείων κανόνων συμφωνούν με τις δηλώσεις διόρθωσης`)
