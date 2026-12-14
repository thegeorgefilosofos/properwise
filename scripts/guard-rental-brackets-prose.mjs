#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΛΙΜΑΚΑ ΤΩΝ ΕΝΟΙΚΙΩΝ ΓΡΑΦΕΤΑΙ ΑΠΟ ΤΑ ΚΛΙΜΑΚΙΑ, ΠΟΤΕ ΜΕ ΤΟ ΧΕΡΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ (10/12/2026). Η οδηγία της Νόας
// (app/dashboard/components/assistantPersona.ts) έγραφε «15% έως 12.000€, 25%
// από 12.000–24.000, 35% από 24.000–36.000, 45% άνω των 36.000» με το χέρι, τρεις
// γραμμές πιο πάνω από υπολογισμούς που βγαίνουν από το RENTAL_TAX_BRACKETS_2026.
// Αν αλλάξει ο νόμος, ο υπολογισμός αλλάζει και η πρόζα όχι: η Νόα θα έλεγε
// στον χρήστη την περσινή κλίμακα. Το guard-tax-literals δεν το έπιανε, γιατί
// ελέγχει ποσοστά ΜΕ ΤΟ ΘΕΜΑ ΤΟΥΣ σε μία γραμμή και η κλίμακα δεν είναι στο
// FIGURES του. Ούτε το guard-tax-rates, που κοιτά μόνο πολλαπλασιασμούς.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ. Τα όρια της κλίμακας διαβάζονται από το ίδιο το
// RENTAL_TAX_BRACKETS_2026 (lib/billing/greekTax.ts), ώστε ο φύλακας να μη
// γράφει κι αυτός αριθμούς με το χέρι. Κόκκινη είναι κάθε γραμμή κώδικα του
// app/**, lib/**, components/** και supabase/functions/** που γράφει ποσοστό
// δίπλα σε ένα από αυτά τα όρια («25% από 12.000», «15% έως 12.000€»).
// Ο σωστός δρόμος: `bracketsSentence(RENTAL_TAX_BRACKETS_2026)` του
// lib/facts/taxLimits.ts, ή `scale(...)` όπου αρκούν τα ποσοστά.
//
// ΕΞΑΙΡΕΣΕΙΣ ΚΑΙ ΓΙΑΤΙ:
//   · Σχόλια (`//`, `/*`, ` * `): περιγράφουν την έξοδο, δεν την τυπώνουν.
//   · Δοκιμές (*.test.ts): η αναμενόμενη τιμή γράφεται ανεξάρτητα, με το χέρι.
//   · lib/billing/greekTax.ts και lib/tax/**: είναι η πηγή, προστατευμένες
//     διαδρομές με ΦΕΚ. Η πρόταση της γραμμής 494 του greekTax.ts αλλάζει μόνο
//     μαζί με τα κλιμάκια, στο ίδιο αρχείο και στο ίδιο PR.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ: δεν βλέπει όρια γραμμένα «12k» ή «12 χιλ.» ούτε την κλίμακα του
// 2025 ούτε το άρθρο 15. Τα όρια του 2026 είναι αυτά που ζούσαν με το χέρι.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'

const SOURCE = 'lib/billing/greekTax.ts'
const src = readFileSync(SOURCE, 'utf8')
const block = /export const RENTAL_TAX_BRACKETS_2026[^=]*=\s*\[([^\]]*)\]/.exec(src)
if (!block) {
  console.error(`✗ guard-rental-brackets-prose: δεν βρέθηκε το RENTAL_TAX_BRACKETS_2026 στο ${SOURCE}`)
  process.exit(1)
}
const limits = [...block[1].matchAll(/to:\s*(\d+)/g)].map(m => Number(m[1])).filter(n => n >= 1000)
if (limits.length < 2) {
  console.error(`✗ guard-rental-brackets-prose: βρέθηκαν ${limits.length} όρια στο RENTAL_TAX_BRACKETS_2026· περιμέναμε την κλίμακα`)
  process.exit(1)
}
// 12000 → «12.000» (ελληνικά) και «12,000» (αγγλικά).
const grouped = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const LIMIT = limits.flatMap(n => [grouped(n), grouped(n).replace(/\./g, ',')]).map(s => s.replace(/[.,]/g, m => '\\' + m)).join('|')
// «15% έως 12.000», «15% ως 12.000», «25% από 12.000», «15% up to €12,000». Το
// «ως» και τα αγγλικά ξέφευγαν από την πρώτη εκδοχή (αξιολόγηση #745).
const WORDS = ['έως', 'ως', 'μέχρι', 'από', 'άνω των', 'πάνω από', 'up to', 'to', 'from', 'over', 'above']
const PATTERN = new RegExp(`\\d{1,2}(?:[.,]\\d+)?\\s?%\\s*\\(?\\s*(?:${WORDS.join('|')})\\s*€?\\s*(?:${LIMIT})(?!\\d)`, 'i')

const files = projectFiles("'app/**/*.ts' 'app/**/*.tsx' 'lib/**/*.ts' 'components/**/*.ts' 'components/**/*.tsx' 'supabase/functions/**/*.ts'")
  .filter(f => !/\.test\.tsx?$/.test(f) && f !== SOURCE && !f.startsWith('lib/tax/'))
const provlimata = []
for (const f of files) {
  let text
  try { text = readFileSync(f, 'utf8') } catch { continue }
  if (!/%/.test(text)) continue
  text.split('\n').forEach((line, i) => {
    const t = line.trim()
    if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('*') || t.startsWith('{/*')) return
    const m = PATTERN.exec(line)
    if (m) provlimata.push({ arxeio: f, grammi: i + 1, ti: m[0] })
  })
}

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} γραμμές γράφουν την κλίμακα των ενοικίων με το χέρι:\n`)
  for (const p of provlimata.slice(0, 30)) console.error(`  ${p.arxeio}:${p.grammi}  «${p.ti}»`)
  if (provlimata.length > 30) console.error(`  … και ${provlimata.length - 30} ακόμη`)
  console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: γράψε τη φράση με bracketsSentence(RENTAL_TAX_BRACKETS_2026) του lib/facts/taxLimits.ts`)
  console.error(`  (ή rentalBracketsForYear(έτος) για άλλη χρήση). Ο αριθμός έρχεται από τα κλιμάκια που υπολογίζουν τον φόρο.\n`)
  process.exit(1)
}
console.log(`✓ guard-rental-brackets-prose: κανένα όριο της κλίμακας ενοικίων (${limits.map(grouped).join(', ')}) γραμμένο με το χέρι σε ${files.length} αρχεία`)
