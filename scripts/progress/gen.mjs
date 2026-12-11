#!/usr/bin/env node
// Παράγει τα αρχεία δεδομένων της σελίδας «Πρόοδος PROPERWISE».
// Εκτέλεση: npm run progress:gen [-- <εικόνα.png> ...]
// Είσοδοι στο docs/progress/: reviews-src.json, screens-src.json, pairs-src.json (χειροκίνητα,
//          από αναφορές αξιολογητών) και assets.json (όνομα εικόνας -> { url, width, height }).
//          Από το gh api: PR και έλεγχοι CI.
// Ορίσματα: μόνο οι ΝΕΕΣ εικόνες ΠΡΙΝ/ΜΕΤΑ που δεν έχουν ανέβει ακόμη, ως «διαδρομή» με ενιαίο
//          όνομα αρχείου (<key>-<1440|390>-<light|dark>-<prin|meta>.png) ή ως «όνομα=διαδρομή».
//          Οι εικόνες που υπάρχουν ήδη στο assets.json δεν χρειάζονται τοπικό αρχείο.
// Έξοδοι στο .progress-out/ (εκτός git): prs.json, reviews.json, screens.json, pairs.json,
//          gates.json, img/ με τις νέες εικόνες για ανέβασμα και assets-pending.json με τις
//          διαστάσεις τους. Τυπώνει ποιες εικόνες δεν έχουν ανέβει.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { basename, dirname, join, resolve } from 'node:path'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..')
const SRC = join(ROOT, 'docs', 'progress')
const OUT = join(ROOT, '.progress-out')
const REPO = 'thegeorgefilosofos/properwise'
const CODE = readFileSync(fileURLToPath(import.meta.url), 'utf8')
const read = (f) => JSON.parse(readFileSync(join(SRC, f), 'utf8'))
const gh = (path) => JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8', maxBuffer: 64 << 20 }))
const NOW = new Date().toISOString()
mkdirSync(OUT, { recursive: true })

const meta = (source) => [
  { label: 'gen.mjs', value: CODE, type: 'code', lang: 'javascript' },
  { label: 'Πηγή', value: source },
  { label: 'Παράχθηκε', value: NOW },
]
const out = (name, rows, source) => writeFileSync(join(OUT, name), JSON.stringify({ rows, meta: meta(source) }))

// Νέες εικόνες από τη γραμμή εντολών: όνομα -> τοπική διαδρομή
const given = new Map()
for (const arg of process.argv.slice(2)) {
  const eq = arg.indexOf('=')
  const [name, path] = eq > 0 ? [arg.slice(0, eq), arg.slice(eq + 1)] : [basename(arg), arg]
  if (!existsSync(path)) throw new Error(`λείπει ${path}`)
  given.set(name, resolve(path))
}

// 1. PR: κλειστά (συγχωνευμένα) και ανοιχτά, χωρίς dependabot
const closed = gh(`repos/${REPO}/pulls?state=closed&per_page=100&sort=updated&direction=desc`)
const open = gh(`repos/${REPO}/pulls?state=open&per_page=100`)
const human = (p) => !p.user?.login?.includes('dependabot')
const prs = [
  ...open.filter(human).map((p) => ({ number: p.number, title: p.title, state: p.draft ? 'Σε εργασία' : 'Σε έλεγχο', merged_at: null, sha: p.head.sha.slice(0, 7), branch: p.head.ref })),
  ...closed.filter((p) => p.merged_at && human(p)).map((p) => ({ number: p.number, title: p.title, state: 'Στην παραγωγή', merged_at: p.merged_at, sha: (p.merge_commit_sha || '').slice(0, 7), branch: p.head.ref })),
]
out('prs.json', prs, `gh api repos/${REPO}/pulls (state=open και state=closed με merged_at, χωρίς dependabot)`)

// 2. Αξιολογήσεις σχεδίασης, όπως τις έδωσαν οι ανεξάρτητοι αξιολογητές
const reviews = read('reviews-src.json')
out('reviews.json', reviews, 'reviews-src.json: βαθμοί σχεδίασης από τις αναφορές των ανεξάρτητων αξιολογητών (ώρα = ώρα της αναφοράς, UTC)')

// 3. Οθόνες, με κατάσταση από το PR τους
const byNum = new Map(prs.map((p) => [p.number, p]))
const screens = read('screens-src.json').map((s) => {
  const p = s.pr ? byNum.get(s.pr) : null
  return { ...s, pr: s.pr ?? null, branch: s.branch ?? p?.branch ?? null, state: p ? p.state : 'Σε εργασία' }
})
out('screens.json', screens, 'screens-src.json για την αντιστοίχιση οθόνης και PR, κατάσταση από gh api')

// 4. Ζεύγη ΠΡΙΝ/ΜΕΤΑ: ενιαία ονόματα, διεύθυνση και διαστάσεις από assets.json.
//    Για εικόνα που δεν έχει ανέβει, οι διαστάσεις βγαίνουν από την κεφαλίδα PNG του αρχείου
//    που δόθηκε στη γραμμή εντολών και το αρχείο αντιγράφεται στο .progress-out/img/.
const assets = read('assets.json')
const pngSize = (f) => {
  const b = readFileSync(f)
  if (b.toString('latin1', 1, 4) !== 'PNG') throw new Error(`δεν είναι PNG: ${f}`)
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}
const pairs = []
const missing = []
const pending = {}
const absent = []
const expected = new Set()
for (const p of read('pairs-src.json')) {
  for (const w of ['1440', '390']) for (const t of ['light', 'dark']) for (const side of ['prin', 'meta']) {
    const name = `${p.key}-${w}-${t}-${side}.png`
    expected.add(name)
    const known = assets[name]
    let size = known && { width: known.width, height: known.height }
    if (given.has(name)) {
      size = pngSize(given.get(name))
      mkdirSync(join(OUT, 'img'), { recursive: true })
      copyFileSync(given.get(name), join(OUT, 'img', name))
      if (!known?.url) { missing.push(`.progress-out/img/${name}`); pending[name] = { url: null, ...size } }
    } else if (!known?.url || !Number.isInteger(known.width) || !Number.isInteger(known.height)) {
      absent.push(name)
      continue
    }
    pairs.push({ key: p.key, title: p.title, pr: p.pr, width: w, theme: t, side, url: known?.url ?? null, ...size })
  }
}
if (absent.length) throw new Error(`λείπουν από το assets.json και από τα ορίσματα: ${absent.join(', ')}`)
for (const name of given.keys()) if (!expected.has(name)) throw new Error(`η εικόνα ${name} δεν αντιστοιχεί σε ζεύγος του pairs-src.json`)
writeFileSync(join(OUT, 'assets-pending.json'), JSON.stringify(pending, null, 1) + '\n')
out('pairs.json', pairs, 'pairs-src.json, εικόνες από τα πραγματικά στιγμιότυπα ελέγχου, διευθύνσεις και διαστάσεις από docs/progress/assets.json')

// 5. Οι έλεγχοι που πέρασε το τελευταίο συγχωνευμένο PR
const last = closed.filter((p) => p.merged_at && human(p)).sort((a, b) => b.merged_at.localeCompare(a.merged_at))[0]
const runs = gh(`repos/${REPO}/commits/${last.head.sha}/check-runs?per_page=100`).check_runs
const SKIP = new Set(['notify-failure', 'All green', 'deploy', 'resolve-on-success', 'Vercel Preview Comments', 'CodeQL'])
const WHAT = {
  verify: 'Φύλακες, τύποι, δοκιμές μονάδας, καστάνιες',
  'Browser scans 1/2': 'Στοίχιση, κλίμακα αποστάσεων, επικαλύψεις (σκοτεινό)',
  'Browser scans 2/2': 'Στοίχιση, κλίμακα αποστάσεων, επικαλύψεις (σκοτεινό)',
  'Browser scans 1/2 (light theme)': 'Στοίχιση, κλίμακα αποστάσεων, επικαλύψεις (φωτεινό)',
  'Browser scans 2/2 (light theme)': 'Στοίχιση, κλίμακα αποστάσεων, επικαλύψεις (φωτεινό)',
  'Layout, 22 devices': 'Διάταξη σε 22 συσκευές',
  'Layout, Safari touch': 'Αφή σε Safari',
  'Rendered checks': 'Έλεγχοι στην αποδοσμένη σελίδα',
  'Analyze (javascript-typescript)': 'CodeQL: ασφάλεια κώδικα',
  'Analyze (actions)': 'CodeQL: ροές εργασιών',
  'Analyze (python)': 'CodeQL: σενάρια Python',
}
const gates = runs.filter((r) => !SKIP.has(r.name)).map((r) => ({
  name: r.name, what: WHAT[r.name] ?? '', conclusion: r.conclusion ?? r.status, pr: last.number,
  minutes: r.started_at && r.completed_at ? Math.round((Date.parse(r.completed_at) - Date.parse(r.started_at)) / 6000) / 10 : null,
})).sort((a, b) => a.name.localeCompare(b.name))
out('gates.json', gates, `gh api repos/${REPO}/commits/<head του #${last.number}>/check-runs`)

console.log(JSON.stringify({ at: NOW, prs: prs.length, reviews: reviews.length, screens: screens.length, pairs: pairs.length, gates: gates.length, missing }, null, 1))
