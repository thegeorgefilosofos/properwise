#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΣΥΣΤΗΜΑ «ΧΑΡΤΙ» ΕΧΕΙ ΜΙΑ ΚΛΙΜΑΚΑ, ΓΡΑΜΜΕΝΗ ΔΥΟ ΦΟΡΕΣ ΚΑΙ ΙΔΙΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ. Οι οθόνες της εφαρμογής απορρίφθηκαν από τον
// ιδιοκτήτη (10/12/2026) για ακριβώς αυτό που μετρά ο φύλακας: στη σάρωση της
// 11/12/2026 τα κενά ανάμεσα σε ενότητες ήταν 10, 12, 14, 16, 20 και 24 στις
// τέσσερις οθόνες Αρχείο, Επαφές, Απογραφή, Λογαριασμός (έξι τιμές για έναν
// ρόλο) και η απογραφή είχε 120 κείμενα με αριστερή άκρη 1 έως 4 εικονοστοιχεία
// δίπλα σε άλλο. Το `T.radius` και το `TT` υπήρχαν ήδη· κάθε οθόνη έγραφε δίπλα
// τους δικούς της αριθμούς.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ.
//   1. Οι τιμές `--ds-*` του app/globals.css (υπολογιστής ΚΑΙ τηλέφωνο ≤ 768)
//      είναι ίδιες με το `DS` του components/tokens.ts. Δύο γραφές που
//      αποκλίνουν κατά ένα εικονοστοιχείο είναι δύο συστήματα.
//   2. Σε κάθε κανόνα CSS με επιλογέα `.ds-*`, οι ιδιότητες μεγέθους, κενού,
//      γωνίας και ύψους (font-size, padding, margin, gap, border-radius,
//      width, height, min-height, max-width, letter-spacing, top/right/…)
//      δεν γράφουν ωμό μήκος: μόνο `var(--ds-*)`, `var(--h-*)`, 0, %, ή
//      τιμή χωρίς μονάδα. Οι ορισμοί των ίδιων των tokens (`--ds-*: 40px`)
//      είναι το ένα σημείο όπου γράφεται αριθμός.
//   3. Το κενό ανάμεσα σε ενότητες είναι ΕΝΑ: ο κανόνας του `.ds-paper`
//      γράφει `var(--ds-section)`, τίποτα άλλο.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'

const css = readFileSync('app/globals.css', 'utf8')
const ts = readFileSync('components/tokens.ts', 'utf8')
const provlimata = []
const lineOf = (src, idx) => src.slice(0, idx).split('\n').length

// ── 1. Οι δύο γραφές της κλίμακας ────────────────────────────────────────
const dsAt = ts.indexOf('export const DS = {')
if (dsAt < 0) { console.error('✗ δεν βρέθηκε το `export const DS` στο components/tokens.ts'); process.exit(1) }
// Το αντικείμενο ως έκφραση: χωρίς σχόλια και χωρίς το `as const`.
let depth = 0, end = -1
for (let i = ts.indexOf('{', dsAt); i < ts.length; i++) { if (ts[i] === '{') depth++; else if (ts[i] === '}') { depth--; if (depth === 0) { end = i; break } } }
const body = ts.slice(ts.indexOf('{', dsAt), end + 1).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
const DS = Function(`return (${body})`)()

/** Οι τιμές ενός μπλοκ `:root { … }` που αρχίζει στο `at`. */
const rootVars = (at) => {
  const open = css.indexOf('{', at), close = css.indexOf('}', open)
  const out = {}
  for (const m of css.slice(open + 1, close).matchAll(/(--ds-[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim()
  return out
}
const deskAt = css.search(/:root\s*\{[^}]*?--ds-max/)
const mobAt = css.indexOf('@media (max-width: 768px)', deskAt)
if (deskAt < 0 || mobAt < 0) { console.error('✗ δεν βρέθηκαν τα μπλοκ `--ds-*` (υπολογιστής και ≤ 768) στο app/globals.css'); process.exit(1) }
const desk = rootVars(deskAt)
const mob = { ...desk, ...rootVars(css.indexOf(':root', mobAt)) }
const px = (n) => `${n}px`
const expect = [
  ...Object.entries({ label: 'label', meta: 'meta', body: 'body', head: 'head', title: 'title', kpi: 'kpi', hero: 'hero' })
    .flatMap(([k, v]) => [[desk, `--ds-fs-${k}`, px(DS.type[v][0]), 'υπολογιστής'], [mob, `--ds-fs-${k}`, px(DS.type[v][1]), 'τηλέφωνο']]),
  ...Object.entries(DS.space).map(([k, v]) => [desk, `--ds-${k}`, px(v), '']),
  [desk, '--ds-section', px(DS.section[0]), 'υπολογιστής'], [mob, '--ds-section', px(DS.section[1]), 'τηλέφωνο'],
  [desk, '--ds-r-section', px(DS.radius.section), ''], [desk, '--ds-r-pill', px(DS.radius.pill), ''], [desk, '--ds-r-object', px(DS.radius.object), ''],
  [desk, '--ds-rule-w', px(DS.rule), ''], [desk, '--ds-row', px(DS.row), ''], [desk, '--ds-col', px(DS.col), ''], [desk, '--ds-col-object', px(DS.colObject), ''],
  [desk, '--ds-form', px(DS.form), ''], [desk, '--ds-fab-clear', '0px', ''], [desk, '--ds-draw', `${DS.draw}ms`, ''],
  [desk, '--ds-max', px(DS.maxw), ''],
]
for (const [where, name, want, label] of expect) {
  if (where[name] !== want) provlimata.push({ arxeio: 'app/globals.css', grammi: lineOf(css, deskAt), ti: `${name}${label ? ` (${label})` : ''} = ${where[name] ?? 'λείπει'}, το DS λέει ${want}` })
}

// ── 2. Κανένα ωμό μήκος μέσα στους κανόνες `.ds-*` ───────────────────────
const GUARDED = /^(font-size|padding(-\w+)?|margin(-\w+)?|gap|row-gap|column-gap|border-radius|width|height|min-height|max-height|min-width|max-width|letter-spacing|top|right|bottom|left|inset)$/
const RAW = /(?<![\w-])-?\d*\.?\d+(px|rem|em)\b/
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim()
  if (!/\.ds-[\w-]/.test(sel) || sel.startsWith('@') || sel.startsWith(':root')) continue
  for (const d of m[2].matchAll(/([\w-]+)\s*:\s*([^;]+)/g)) {
    const [prop, val] = [d[1].trim(), d[2].trim()]
    if (prop.startsWith('--') || !GUARDED.test(prop)) continue
    // Εξαιρείται μόνο ό,τι ΔΕΝ είναι μήκος: η αραίωση σε em είναι λόγος του
    // μεγέθους, οπότε ζει κι αυτή σε token (--ds-track-*), όχι εδώ.
    // Το μηδέν δεν είναι απόφαση κλίμακας («0px» σε ένα max()).
    if (RAW.test(val.replace(/var\([^)]*\)/g, '').replace(/(?<![\d.])0px/g, ''))) provlimata.push({ arxeio: 'app/globals.css', grammi: lineOf(css, m.index + m[0].indexOf(d[0])), ti: `${sel.split('\n').pop().slice(0, 60)} { ${prop}: ${val} }` })
  }
}

// ── 3. Ένα κενό ανάμεσα σε ενότητες ─────────────────────────────────────
const rhythm = [...css.matchAll(/\.ds-paper\s*>[^{]*~[^{]*\{([^}]*)\}/g)]
if (rhythm.length !== 1 || !/margin-top:\s*var\(--ds-section\)\s*;?\s*$/.test(rhythm[0][1].trim())) {
  provlimata.push({ arxeio: 'app/globals.css', grammi: rhythm[0] ? lineOf(css, rhythm[0].index) : 1, ti: 'ο ρυθμός του `.ds-paper` πρέπει να είναι ΕΝΑΣ κανόνας: margin-top: var(--ds-section)' })
}

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} αποκλίσεις στο σχεδιαστικό σύστημα «Χαρτί»:\n`)
  for (const p of provlimata.slice(0, 30)) console.error(`  ${p.arxeio}:${p.grammi}  «${p.ti}»`)
  if (provlimata.length > 30) console.error(`  … και ${provlimata.length - 30} ακόμη`)
  console.error(`
  ΤΙ ΝΑ ΚΑΝΕΙΣ: η κλίμακα αλλάζει ΜΑΖΙ στο \`DS\` (components/tokens.ts) και στα
  \`--ds-*\` του app/globals.css. Μέσα σε κανόνα \`.ds-*\` γράψε \`var(--ds-…)\`·
  αν λείπει η τιμή, πρόσθεσέ τη ως token και στις δύο γραφές.\n`)
  process.exit(1)
}
console.log(`✓ «Χαρτί»: ${expect.length} tokens ίδια σε CSS και TS, κανένα ωμό μήκος στους κανόνες .ds-*, ένας ρυθμός ενοτήτων`)
