#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΑ ΚΥΡΙΟ ΚΟΥΜΠΙ ΑΝΑ ΟΘΟΝΗ ΚΑΙ ΟΙ ΛΕΞΕΙΣ ΚΑΘΕ ΟΘΟΝΗΣ ΜΟΝΟ ΠΡΟΣ ΤΑ ΚΑΤΩ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ (αξιολόγηση «πιο απλό», 29/11/2026). Στον πάγκο
// κινητού, στα 390, οι 12 βασικές οθόνες έγραφαν 2.157 ορατές λέξεις και η
// Λογιστική μόνη της 670, σε ύψος 5.465 εικονοστοιχείων. Δαπάνες και Λογιστική
// είχαν δύο γεμάτα κουμπιά, η άδεια Λογιστική τρία. Κάθε προηγούμενη
// αξιολόγηση (#616 ως #628) έκοψε λέξεις και κάθε επόμενη λειτουργία τις
// ξανάφερνε, γιατί κανένας έλεγχος δεν μετρούσε. Το PR «Πιο απλό, 1» έφερε
// Επισκόπηση 274 → 58, Δαπάνες 166 → 32 και Λογιστική 670 → 189.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ. Τα αρχεία-οθόνες: `app/dashboard/components/Tab*.tsx`,
// το `OverviewTab.tsx` και κάθε `app/**/page.tsx`. Για το καθένα, στο AST του
// TypeScript (όχι με regex):
//
//   1. ΚΥΡΙΑ ΚΟΥΜΠΙΑ. Κάθε κυριολεκτικό 'primary' μέσα σε ιδιότητα `variant`.
//      Τα δύο σκέλη του ίδιου ternary αποκλείονται μεταξύ τους, οπότε μετράει
//      το μεγαλύτερο από τα δύο (`a ? <Btn primary/> : <Btn primary/>` = 1).
//      Όριο 1. Οθόνη που ήδη είχε περισσότερα μένει στη βάση της και η βάση
//      μόνο κατεβαίνει.
//   2. ΛΕΞΕΙΣ. Οι ελληνικές λέξεις σε κείμενο JSX και σε συμβολοσειρές του
//      αρχείου. ΔΕΝ μετρούν: ό,τι είναι μέσα σε <InfoHint> (είναι πίσω από το ⓘ),
//      οι ιδιότητες `title`, `aria-*`, `className`, `style` και τα κλειδιά
//      αντικειμένων `title`, `hint`, `ariaLabel` (ό,τι διαβάζεται μόνο σε
//      tooltip ή από αναγνώστη οθόνης), το <style> και τα σχόλια.
//      Είναι κατά προσέγγιση και γι' αυτό καστάνια ανά αρχείο, όχι απόλυτο
//      όριο: η μέτρηση πρέπει να ισούται με τη βάση. Πάνω από τη βάση είναι
//      οπισθοδρόμηση· κάτω από αυτήν, η βελτίωση κλειδώνει στο αρχείο βάσης.
//
// ΤΑ ΝΟΜΙΚΑ ΚΕΙΜΕΝΑ ΔΕΝ ΕΙΝΑΙ ΟΘΟΝΕΣ (29/11/2026). Η Πολιτική απορρήτου και οι
// Οροι (και όποια σελίδα νομικού κειμένου προστεθεί: cookies, dpa) δεν
// μετρούν ΛΕΞΕΙΣ. Το μήκος τους το ορίζει ο νόμος (ΓΚΠΔ 13 και 14, δίκαιο
// καταναλωτή), όχι η σχεδίαση: μια λέξη που λείπει από εκεί είναι παράλειψη
// ενημέρωσης, όχι απλούστευση. ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ: οι ενότητες myDATA του #629
// (Πολιτική `#mydata`, Οροι `#mydata-grafeia` και `#mydata-diloseis`), από
// εγκεκριμένα σχέδια και πίσω από σημαία, έβγαλαν +951 και +1006 λέξεις πάνω
// από τη βάση που μετρήθηκε στο main χωρίς αυτές, και ο φύλακας ζητούσε να
// φύγουν. Ο κανόνας του ενός κύριου κουμπιού ισχύει κανονικά και εκεί, με
// όριο 1 χωρίς γραμμή στη βάση.
//
// ΤΙ ΔΕΝ ΒΛΕΠΕΙ. Ό,τι αποδίδεται από άλλο αρχείο (π.χ. ένα δεύτερο κύριο μέσα
// σε κάρτα που ζει αλλού). Αυτό το πιάνει μόνο ο πάγκος, με μέτρηση στην
// οθόνη· ο φύλακας πιάνει τη λάθος πρόθεση πριν τρέξει οτιδήποτε.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, existsSync } from 'node:fs'
import ts from 'typescript'
import { projectFiles } from './lib/git-files.mjs'

const BASE_FILE = 'scripts/screen-budget-baseline.json'
const BASE = JSON.parse(readFileSync(BASE_FILE, 'utf8'))
const PRIMARY_MAX = 1

const isScreen = f => /^app\/dashboard\/components\/(Tab[^/]*|OverviewTab)\.tsx$/.test(f) || /^app\/(.+\/)?page\.tsx$/.test(f)
/** Σελίδες νομικού κειμένου: μόνο ο κανόνας του κύριου κουμπιού, όχι λέξεις. */
const isLegalDoc = f => /^app\/(en\/)?(privacy|terms|cookies|dpa)\/page\.tsx$/.test(f)
const files = projectFiles("'app/**/*.tsx'").filter(f => isScreen(f) && existsSync(f)).sort()

const GREEK = /[Ͱ-Ͽἀ-῿]/
const WORD = /[\p{L}\p{N}][\p{L}\p{N}.,%€'’]*/gu
const greekWords = t => (t.replace(/­/g, '').match(WORD) || []).filter(w => GREEK.test(w)).length
const SKIP_ATTR = /^(title|className|style|key|id|href|type|name|role|src|alt|lang|htmlFor|aria-.*|data-.*)$/
const SKIP_PROP = new Set(['title', 'hint', 'ariaLabel'])

/** Το όνομα ετικέτας JSX ως κείμενο (`InfoHint`, `style`, `Btn`). */
const tagOf = (n, sf) => (ts.isJsxElement(n) ? n.openingElement.tagName.getText(sf) : null)

function measure(file) {
  const src = readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

  // 1. Κύρια: το μέγιστο ανάμεσα σε αμοιβαία αποκλειόμενα σκέλη.
  const isPrimaryLiteral = n => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && n.text === 'primary'
  const inVariant = n => { for (let a = n.parent; a; a = a.parent) { if (ts.isJsxAttribute(a)) return a.name.getText(sf) === 'variant'; if (ts.isJsxElement(a) || ts.isJsxSelfClosingElement(a) || ts.isBlock(a)) return false } return false }
  const primaries = n => {
    if (ts.isConditionalExpression(n)) return primaries(n.condition) + Math.max(primaries(n.whenTrue), primaries(n.whenFalse))
    let c = isPrimaryLiteral(n) && inVariant(n) ? 1 : 0
    n.forEachChild(k => { c += primaries(k) })
    return c
  }

  // 2. Λέξεις: ό,τι αποδίδεται ορατό, έξω από ⓘ και ιδιότητες μόνο για βοήθεια.
  let words = 0
  const walk = (n) => {
    const tag = tagOf(n, sf)
    if (tag === 'InfoHint' || tag === 'style') return
    if (ts.isJsxAttribute(n) && SKIP_ATTR.test(n.name.getText(sf))) return
    if (ts.isPropertyAssignment(n) && SKIP_PROP.has(n.name.getText(sf))) return
    if (ts.isCallExpression(n) && /^console\./.test(n.expression.getText(sf))) return
    if (ts.isJsxText(n)) words += greekWords(n.text)
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) words += greekWords(n.text)
    else if (ts.isTemplateExpression(n)) {
      words += greekWords(n.head.text)
      for (const s of n.templateSpans) words += greekWords(s.literal.text)
    }
    n.forEachChild(walk)
  }
  walk(sf)
  return { primary: primaries(sf), words }
}

const problems = []
const tighter = []
const seen = new Set()
for (const f of files) {
  const m = measure(f)
  const b = BASE.files[f]
  seen.add(f)
  if (isLegalDoc(f)) {
    if (m.primary > PRIMARY_MAX) problems.push(`${f}: ${m.primary} κύρια κουμπιά, όριο ${PRIMARY_MAX}. Κράτα ένα «variant="primary"»· τα άλλα γίνονται secondary.`)
    if (b) tighter.push(`${f}: νομικό κείμενο, δεν μετρά λέξεις· βγαίνει από τη βάση`)
    continue
  }
  if (!b) { problems.push(`${f}: νέα οθόνη χωρίς βάση (κύρια ${m.primary}, λέξεις ${m.words}). Πρόσθεσέ τη στο ${BASE_FILE}.`); continue }
  const limit = Math.max(PRIMARY_MAX, b.primary)
  if (m.primary > limit) problems.push(`${f}: ${m.primary} κύρια κουμπιά, όριο ${limit}. Κράτα ένα «variant="primary"»· τα άλλα γίνονται secondary ή μπαίνουν στο «⋯».`)
  else if (b.primary > PRIMARY_MAX && m.primary < b.primary) tighter.push(`${f}: κύρια ${b.primary} → ${Math.max(PRIMARY_MAX, m.primary)}`)
  if (m.words > b.words) problems.push(`${f}: ${m.words} λέξεις, πάνω από τη βάση ${b.words} (+${m.words - b.words}). Η εξήγηση πάει στο ⓘ (InfoHint), ο υπότιτλος φεύγει.`)
  else if (m.words < b.words) tighter.push(`${f}: λέξεις ${b.words} → ${m.words}`)
}
for (const f of Object.keys(BASE.files)) if (!seen.has(f)) tighter.push(`${f}: δεν υπάρχει πια, βγαίνει από τη βάση`)

if (problems.length) {
  console.error(`\n✗ ${problems.length} οθόνες πάνω από τον προϋπολογισμό τους:\n`)
  for (const p of problems.slice(0, 30)) console.error(`  ${p}`)
  if (problems.length > 30) console.error(`  … και άλλες ${problems.length - 30}`)
  console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: ένα κύριο κουμπί ανά οθόνη, εξηγήσεις πίσω από το ⓘ, ό,τι σπάνιο\n  στο «⋯» ή σε κλειστό Disclosure (components/Theme.tsx). Η βάση δεν ανεβαίνει.\n`)
  process.exit(1)
}
if (tighter.length) {
  console.error(`\n✗ Η μέτρηση έπεσε και η βάση έμεινε πίσω (${tighter.length}):\n`)
  for (const t of tighter.slice(0, 30)) console.error(`  ${t}`)
  console.error(`\n  ΤΖΟΓΟΣ ΣΕ ΚΑΣΤΑΝΙΑ ΕΙΝΑΙ ΚΑΣΤΑΝΙΑ ΠΟΥ ΔΕΝ ΠΙΑΝΕΙ ΤΗΝ ΕΠΟΜΕΝΗ. Γράψε τους\n  νέους αριθμούς στο ${BASE_FILE}: η βελτίωση κλειδώνει.\n`)
  process.exit(1)
}
console.log(`✓ ${files.length} οθόνες: ≤${PRIMARY_MAX} κύριο κουμπί (ή η βάση τους) και λέξεις ίσες με τη βάση`)
