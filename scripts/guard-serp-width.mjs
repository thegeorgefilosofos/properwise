#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΝΕΝΑΣ ΤΙΤΛΟΣ ΚΑΙ ΚΑΜΙΑ ΠΕΡΙΓΡΑΦΗ ΔΕΝ ΚΟΒΕΤΑΙ ΣΤΗ ΣΕΛΙΔΑ ΑΠΟΤΕΛΕΣΜΑΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ (30/12/2026). Στις 136 σελίδες του χάρτη 36 τίτλοι
// ήταν φαρδύτεροι από 580 εικονοστοιχεία και 74 περιγραφές από 920, δηλαδή
// κόβονταν με «…». Κανένας έλεγχος δεν το έβλεπε: μετρούσαμε χαρακτήρες (65
// για τον τίτλο, 160 για την περιγραφή) ενώ η Google κόβει στο πλάτος. Τα
// ελληνικά πιάνουν περισσότερο ανά χαρακτήρα από τα αγγλικά.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ. Κάθε διεύθυνση του app/sitemap.ts, με το κείμενο όπως
// βγαίνει (scripts/lib/page-meta.mjs, κοινή ανάγνωση με τον
// guard-meta-description):
//   · Τίτλος έως 580px σε Arial 20px, περιγραφή έως 920px σε Arial 14px. Τα
//     πλάτη από τον πίνακα του lib/seo/serpWidth.ts, χωρίς περιηγητή.
//   · Τίτλος και περιγραφή μοναδικά: δύο ίδια κείμενα και η Google διαλέγει
//     μόνη της ποια σελίδα δείχνει.
//   · Και τον επόμενο χρόνο: μετριέται η σημερινή ημέρα και η
//     15η Ιανουαρίου και Ιουλίου του επόμενου έτους, γιατί τίτλοι και μήνες των προθεσμιών
//     βγαίνουν από το ρολόι. SERP_TODAY=ΕΕΕΕ-ΜΜ-ΗΗ μετρά μόνο εκείνη την ημέρα.
//
// ΤΙ ΔΕΝ ΠΙΑΝΕΙ. Τι θα δείξει τελικά η Google: ξαναγράφει τίτλους και διαλέγει
// δικό της απόσπασμα. Η περιγραφή του στεγαστικού με τιμή αγοράς μετριέται στο
// lib/tools/stegastiko.test.ts, γιατί εδώ δεν υπάρχει βάση.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { readPageMeta, lineOf } from './lib/page-meta.mjs'

const SOURCE = 'lib/seo/serpWidth.ts'
// Ο πίνακας και το όριο του τίτλου διαβάζονται από την πηγή τους, όχι από αντίγραφο.
const source = readFileSync(SOURCE, 'utf8')
const TITLE_MAX = Number(/export const TITLE_MAX_PX = (\d+);/.exec(source)?.[1])
const DESC_MAX = 920
const widths = new Map([...source.matchAll(/^ {2}\[(\d+), (".*")\],$/gm)].flatMap(m => [...JSON.parse(m[2])].map(c => [c, Number(m[1])])))
if (TITLE_MAX !== 580 || widths.size < 150) {
  console.error(`✗ ${SOURCE}:1  ο πίνακας δεν διαβάζεται ή άλλαξε το όριο του τίτλου (${TITLE_MAX}, ${widths.size} χαρακτήρες)`)
  console.error('\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: ο τίτλος μένει 580. Το κείμενο χωρά στο όριο, όχι το όριο στο κείμενο.\n')
  process.exit(1)
}

const agnosta = new Set()
const px = (text, size) => Math.round([...text].reduce((s, c) => {
  if (!widths.has(c)) agnosta.add(c)
  return s + (widths.get(c) ?? 2048)
}, 0) * size / 2048)

const now = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens' }).format(new Date())
const days = process.env.SERP_TODAY ? [process.env.SERP_TODAY] : [now, ...['01-15', '07-15'].map(d => `${Number(now.slice(0, 4)) + 1}-${d}`)]

const provlimata = new Map()
let maxT = 0, maxD = 0, count = 0
for (const day of days) {
  const rows = readPageMeta(day === now ? '' : day)
  count = Math.max(count, rows.length)
  const add = (r, field, ti, keimeno) => {
    const key = `${r.path} ${field} ${ti}`
    if (!provlimata.has(key)) provlimata.set(key, { file: r.file ?? `app${r.path}/page.tsx`, line: lineOf(r.file, field), path: r.path, ti, keimeno, day })
  }
  const seen = { title: new Map(), desc: new Map() }
  for (const r of rows) {
    if (!r.title) { add(r, 'title', 'χωρίς δικό της τίτλο', ''); continue }
    if (!r.desc) { add(r, 'description', 'χωρίς δική της περιγραφή', ''); continue }
    const t = px(r.title, 20), d = px(r.desc, 14)
    maxT = Math.max(maxT, t); maxD = Math.max(maxD, d)
    if (t > TITLE_MAX) add(r, 'title', `τίτλος ${t}px, όριο ${TITLE_MAX}`, r.title)
    if (d > DESC_MAX) add(r, 'description', `περιγραφή ${d}px, όριο ${DESC_MAX}`, r.desc)
    for (const [field, name] of [['title', 'τίτλος'], ['desc', 'περιγραφή']]) {
      const other = seen[field].get(r[field])
      if (other) add(r, field === 'title' ? 'title' : 'description', `ίδι${field === 'title' ? 'ος' : 'α'} ${name} με ${other}`, r[field])
      else seen[field].set(r[field], r.path)
    }
  }
}

if (agnosta.size) {
  console.error(`✗ ${SOURCE}:1  χαρακτήρες χωρίς πλάτος: ${[...agnosta].map(c => `«${c}» U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`).join(', ')}`)
  console.error('\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: πρόσθεσέ τους στον πίνακα με το πλάτος της Arial (hmtx, 2048 ανά em) ή γράψε το κείμενο με απλό σημείο.\n')
  process.exit(1)
}
if (provlimata.size) {
  const list = [...provlimata.values()]
  console.error(`\n✗ ${list.length} κείμενα κόβονται ή επαναλαμβάνονται στη σελίδα αποτελεσμάτων:\n`)
  for (const p of list.slice(0, 30)) {
    console.error(`  ${p.file}:${p.line}  ${p.path}  ${p.ti}  (όπως βγαίνει ${p.day})`)
    if (p.keimeno) console.error(`     «${p.keimeno}»`)
  }
  if (list.length > 30) console.error(`  … και ${list.length - 30} ακόμη`)
  console.error('\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: γράψε το κείμενο πιο σύντομα, με την αναζήτηση μπροστά στον τίτλο και')
  console.error('  την απάντηση στην αρχή της περιγραφής. Το « · PROPERWISE» μπαίνει μόνο του όπου χωρά')
  console.error('  (app/publicMetadata.ts)· μην το γράψεις στον τίτλο.\n')
  process.exit(1)
}
console.log(`✓ ${count} σελίδες του χάρτη, ${days.join(', ')}: τίτλος έως ${maxT}px (όριο ${TITLE_MAX}), περιγραφή έως ${maxD}px (όριο ${DESC_MAX}), όλα μοναδικά`)
