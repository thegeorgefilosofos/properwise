#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΟΣΟ ΓΡΑΦΕΤΑΙ ΣΤΗ ΓΛΩΣΣΑ ΤΗΣ ΣΕΛΙΔΑΣ: «16.000€» ΣΤΑ ΕΛΛΗΝΙΚΑ, «€16,000» ΣΤΑ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ (22/12/2026). Ο έλεγχος ποιότητας των οδηγών βρήκε
// 542 ποσά σε ελληνική μορφή σε 21 αγγλικές σελίδες. Ο αγγλόφωνος αναγνώστης
// διαβάζει το «16.000€» ως δεκαέξι ευρώ. Ο ιδιοκτήτης αποφάσισε: στα αγγλικά
// «€16,000», στα ελληνικά «16.000€» όπως πάντα. Η μορφή ζει σε ΕΝΑ σημείο
// (`fmtFor` στο lib/core/format.ts) και αυτός ο φύλακας κρατά κάθε σελίδα εκεί.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ
//   Στα αγγλικά αρχεία (app/en/**, lib/i18n/en/**):
//     1. καμία εισαγωγή ελληνικού μορφοποιητή ποσού ή αριθμού (`fe`, `feWhole`,
//        `fpRate`, `fn` …) από το lib/core/format ή το components/tokens. Τα
//        ποσά βγαίνουν από το `fmtFor('en')`. Οι ημερομηνίες (`grDate`,
//        `grDateOf`) επιτρέπονται: η σύντομη ημερομηνία είναι ίδια.
//     2. κανένα ποσό γραμμένο στο χέρι με το € μετά τον αριθμό («100€»,
//        «1.000 €»).
//   Στα ελληνικά αρχεία (όλα τα άλλα του app/, lib/, components/):
//     3. κανένα ποσό με το € μπροστά («€16,000»).
//
// Τα σχόλια (γραμμές που αρχίζουν με // ή *) δεν ελέγχονται: εδώ γράφονται
// και οι δύο μορφές για να εξηγηθούν. Οι δοκιμές εξαιρούνται: εκεί η «λάθος»
// μορφή είναι η είσοδος που ελέγχεται. Το κενό πριν από το σύμβολο το φυλάει
// ήδη το guard-euro-space.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'

const files = projectFiles("'app/**/*.ts' 'app/**/*.tsx' 'lib/**/*.ts' 'lib/**/*.tsx' 'components/**/*.ts' 'components/**/*.tsx'")
// Η ΕΦΑΡΜΟΓΗ ΣΤΑ ΑΓΓΛΙΚΑ (lib/i18n/en/app/**) ΜΕΝΕΙ ΣΤΗΝ ΕΛΛΗΝΙΚΗ ΓΡΑΦΗ, με το
// `APP_FMT` (lib/i18n/en/app/format.ts): δεκάδες οθόνες της γράφουν ποσό με το
// `fe` χωρίς γλώσσα. Δεν ελέγχεται ούτε ως αγγλική ούτε ως ελληνική.
const isApp = f => f.startsWith('lib/i18n/en/app/')
const isEn = f => (f.startsWith('app/en/') || f.startsWith('lib/i18n/en/')) && !isApp(f)
const SELF = ['lib/core/format.ts', 'components/tokens.ts']

const EL_FORMATTERS = ['fe', 'feAuto', 'feWhole', 'feSigned', 'feRate', 'feCompact', 'feTick', 'feOr', 'fn', 'fp', 'fpWhole', 'fpRate', 'fpSigned', 'fpOr', 'eur']
const IMPORT = /import\s*\{([^}]*)\}\s*from\s*'(@\/lib\/core\/format|@\/components\/tokens|@\/components\/Theme)'/g
const EN_HAND = /\d[\u0020\u00A0]?€/
const EL_HAND = /(?<![\d.,])€\s?\d/

const provlimata = []
let enCount = 0
for (const f of files) {
  if (/\.test\.tsx?$/.test(f) || SELF.includes(f) || isApp(f)) continue
  const src = readFileSync(f, 'utf8')
  const en = isEn(f)
  if (en) {
    enCount++
    for (const m of src.matchAll(IMPORT)) {
      const names = m[1].split(',').map(x => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)
      const bad = names.filter(n => EL_FORMATTERS.includes(n))
      if (bad.length) {
        const line = src.slice(0, m.index).split('\n').length
        provlimata.push({ arxeio: f, grammi: line, ti: `εισάγει ${bad.join(', ')} από ${m[2]}: στα αγγλικά τα ποσά βγαίνουν από το fmtFor('en')` })
      }
    }
  }
  src.split('\n').forEach((line, i) => {
    const t = line.trim()
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return
    if (en && EN_HAND.test(line)) provlimata.push({ arxeio: f, grammi: i + 1, ti: `ποσό με το € μετά τον αριθμό σε αγγλική σελίδα: «${line.match(/.{0,24}\d[\u0020\u00A0]?€.{0,8}/)?.[0].trim()}»` })
    if (!en && EL_HAND.test(line)) provlimata.push({ arxeio: f, grammi: i + 1, ti: `ποσό με το € μπροστά σε ελληνική σελίδα: «${line.match(/.{0,16}€\s?\d.{0,12}/)?.[0].trim()}»` })
  })
}

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} ποσά στη λάθος γλώσσα:\n`)
  for (const p of provlimata.slice(0, 30)) console.error(`  ${p.arxeio}:${p.grammi}  ${p.ti}`)
  if (provlimata.length > 30) console.error(`  … και ${provlimata.length - 30} ακόμη`)
  console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: στα αγγλικά πάρε τους μορφοποιητές από το fmtFor('en') (lib/core/format.ts)`)
  console.error(`  και γράψε το ποσό μέσω αυτών· στα ελληνικά το € πάει μετά τον αριθμό («16.000€»).\n`)
  process.exit(1)
}
console.log(`✓ Τα ποσά στη γλώσσα της σελίδας: ${enCount} αγγλικά και ${files.length - enCount} λοιπά αρχεία`)
