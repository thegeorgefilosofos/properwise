#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΜΙΑ ΕΓΓΡΑΦΗ ΤΗΣ ΝΟΑΣ ΧΩΡΙΣ ΠΑΤΗΜΑ ΤΟΥ ΧΡΗΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (έλεγχος, 10/12/2026). Στη φωνή και στα ελεύθερα χέρια το
// `useAssistantChat` καλούσε `runAction(action, true)` μόλις τελείωνε η
// εκφώνηση της απάντησης και έκρυβε το κουμπί. Εννέα ενέργειες που γράφουν
// (δαπάνη, «πληρώθηκε», εκκρεμότητα, ραντεβού, επαφή, πελάτης, απογραφή,
// σύνδεσμος άφιξης, παραστατικό) έφταναν στη βάση από μια λάθος ακουσμένη
// φράση, χωρίς κανένα πάτημα. Μία γραμμή κώδικα, έξω από χειριστή πατήματος.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ.
//   1. Κάθε κλήση του `runAction(` ή του `commitPendingDoc(` στα app/,
//      components/, lib/ (όχι δοκιμές) πρέπει να είναι ένα από τα τρία:
//      · μέσα σε χειριστή συμβάντος JSX: `on<Κάτι>={` στην ίδια γραμμή ή σε
//        μία από τις 4 από πάνω (το σώμα ενός onClick πολλών γραμμών)·
//      · πίσω από τον έλεγχο `runsWithoutTap(` στην ίδια γραμμή: η λίστα
//        άδειας των ενεργειών που δεν γράφουν (assistant/model.ts)·
//      · με σημάδι `// ΠΑΤΗΜΑ: <ποιο κουμπί>` στην ίδια ή στην προηγούμενη
//        γραμμή, για συνάρτηση που την καλεί μόνο κουμπί (settlePending).
//        Το σημάδι είναι ορατό στην αξιολόγηση: λέει ποιο πάτημα οδηγεί εκεί.
//   2. Η λίστα `RUNS_WITHOUT_TAP` περιέχει ΜΟΝΟ ενέργειες που δεν γράφουν
//      (go, scan, reach, feedback, add-property). Αλλιώς ο έλεγχος του 1 θα
//      γινόταν πόρτα: «βάλε την expense στη λίστα» και ξανατρέχει μόνη της.
//
// ΕΞΑΙΡΕΣΗ: το `useAssistantActions.ts`, όπου ορίζεται το `runAction` και
// μοιράζει τις ενέργειες στους χειριστές του. Εκεί δεν ξεκινά καμία εγγραφή·
// φτάνει μόνο ό,τι πέρασε από τα παραπάνω.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, existsSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'

const IMPL = 'app/dashboard/components/assistant/useAssistantActions.ts'
const MODEL = 'app/dashboard/components/assistant/model.ts'
const NON_WRITING = new Set(['go', 'scan', 'reach', 'feedback', 'add-property'])

const files = projectFiles("'app/**/*.ts' 'app/**/*.tsx' 'components/**/*.ts' 'components/**/*.tsx' 'lib/**/*.ts' 'lib/**/*.tsx'")
  .filter(f => !/\.test\.tsx?$/.test(f) && f !== IMPL && existsSync(f))

const provlimata = []
const CALL = /(?<![\w.])(runAction|commitPendingDoc)\s*\(/
const DEF = /(?:const|function)\s+(?:runAction|commitPendingDoc)\b/
const HANDLER = /\bon[A-Z]\w*=\{/
const MARK = /\/\/\s*ΠΑΤΗΜΑ:/

for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n')
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '')
    if (!CALL.test(code) || DEF.test(code)) return
    if (/runsWithoutTap\(/.test(code)) return
    if (MARK.test(line) || (i > 0 && MARK.test(lines[i - 1]))) return
    for (let k = i; k >= Math.max(0, i - 4); k--) if (HANDLER.test(lines[k])) return
    provlimata.push({ arxeio: f, grammi: i + 1, ti: line.trim().slice(0, 110) })
  })
}

// ── 2. Η λίστα άδειας δεν περιέχει ενέργεια που γράφει ──────────────────────
if (existsSync(MODEL)) {
  const src = readFileSync(MODEL, 'utf8')
  const lineNo = src.split('\n').findIndex(l => /RUNS_WITHOUT_TAP\b.*new Set/.test(l))
  if (lineNo < 0) provlimata.push({ arxeio: MODEL, grammi: 1, ti: 'λείπει η λίστα RUNS_WITHOUT_TAP' })
  else {
    const decl = src.split('\n')[lineNo]
    const list = decl.match(/\(\s*\[([^\]]*)\]\s*\)/)?.[1] ?? ''
    for (const t of [...list.matchAll(/'([^']+)'/g)].map(m => m[1])) {
      if (!NON_WRITING.has(t)) provlimata.push({ arxeio: MODEL, grammi: lineNo + 1, ti: `η «${t}» γράφει και δεν τρέχει χωρίς πάτημα` })
    }
  }
}

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} διαδρομές όπου η Νόα γράφει χωρίς πάτημα του χρήστη:\n`)
  for (const p of provlimata.slice(0, 30)) console.error(`  ${p.arxeio}:${p.grammi}  «${p.ti}»`)
  if (provlimata.length > 30) console.error(`  … και ${provlimata.length - 30} ακόμη`)
  console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: η ενέργεια που γράφει τρέχει μόνο από κουμπί. Δείξε το κουμπί`)
  console.error(`  της στο μήνυμα (και στη φωνή κράτα την στο setPending του useAssistantChat).`)
  console.error(`  Αυτόματα τρέχει μόνο ό,τι περνά το runsWithoutTap(action).\n`)
  process.exit(1)
}
console.log(`✓ καμία εγγραφή της Νόας χωρίς πάτημα, σε ${files.length} αρχεία`)
