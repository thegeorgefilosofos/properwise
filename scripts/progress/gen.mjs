#!/usr/bin/env node
// Παράγει τα αρχεία δεδομένων του πίνακα προόδου του PROPERWISE.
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
// Ολα τα αρχεία χτίζονται πρώτα στη μνήμη. Γράφονται μόνο αν πέτυχε κάθε βήμα, σε προσωρινό
// φάκελο που μετονομάζεται σε .progress-out/ στο τέλος. Μια αποτυχία αφήνει άθικτη την
// προηγούμενη έξοδο και βγαίνει με κωδικό διάφορο του μηδενός.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, renameSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { basename, dirname, join, resolve } from 'node:path'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..')
const SRC = join(ROOT, 'docs', 'progress')
const OUT = join(ROOT, '.progress-out')
const TMP = `${OUT}.tmp`
const OLD = `${OUT}.old`
const REPO = 'thegeorgefilosofos/properwise'
const WINDOW_DAYS = 14
const VIEWPORTS = ['1440', '390']
const CODE = readFileSync(fileURLToPath(import.meta.url), 'utf8')
const read = (f) => JSON.parse(readFileSync(join(SRC, f), 'utf8'))
const gh = (path) => JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8', maxBuffer: 64 << 20 }))
const NOW = new Date().toISOString()
const SINCE = new Date(Date.parse(NOW) - WINDOW_DAYS * 864e5).toISOString()

const meta = (source) => [
  { label: 'gen.mjs', value: CODE, type: 'code', lang: 'javascript' },
  { label: 'Πηγή', value: source },
  { label: 'Παράχθηκε', value: NOW },
]
// Εξοδοι στη μνήμη (όνομα -> περιεχόμενο) και εικόνες για αντιγραφή (όνομα -> τοπική διαδρομή)
const files = new Map()
const images = new Map()
const out = (name, rows, source) => files.set(name, JSON.stringify({ rows, meta: meta(source) }))

// Νέες εικόνες από τη γραμμή εντολών: όνομα -> τοπική διαδρομή
const given = new Map()
for (const arg of process.argv.slice(2)) {
  const eq = arg.indexOf('=')
  const [name, path] = eq > 0 ? [arg.slice(0, eq), arg.slice(eq + 1)] : [basename(arg), arg]
  if (!existsSync(path)) throw new Error(`λείπει ${path}`)
  given.set(name, resolve(path))
}

// 1. PR: ανοιχτά και συγχωνευμένα μέσα στο παράθυρο των τελευταίων WINDOW_DAYS ημερών, χωρίς
//    dependabot. Τα κλειστά έρχονται ταξινομημένα κατά updated_at (φθίνουσα) και διαβάζονται
//    σελίδα προς σελίδα ώσπου η σελίδα να τελειώνει πριν από το παράθυρο. Το merged_at δεν
//    είναι ποτέ μεταγενέστερο του updated_at, οπότε τα επόμενα δεν μπορούν να μπουν.
const pages = (base, more) => {
  const all = []
  for (let page = 1; ; page++) {
    const batch = gh(`${base}&per_page=100&page=${page}`)
    all.push(...batch)
    if (batch.length < 100 || !more(batch)) return all
  }
}
const closed = pages(`repos/${REPO}/pulls?state=closed&sort=updated&direction=desc`, (b) => b.at(-1).updated_at >= SINCE)
const open = pages(`repos/${REPO}/pulls?state=open`, () => true)
const human = (p) => !p.user?.login?.includes('dependabot')
const merged = closed.filter((p) => p.merged_at && p.merged_at >= SINCE && human(p))
const prs = [
  ...open.filter(human).map((p) => ({ number: p.number, title: p.title, state: p.draft ? 'Σε εργασία' : 'Σε έλεγχο', merged_at: null, sha: p.head.sha.slice(0, 7), branch: p.head.ref })),
  ...merged.map((p) => ({ number: p.number, title: p.title, state: 'Στην παραγωγή', merged_at: p.merged_at, sha: (p.merge_commit_sha || '').slice(0, 7), branch: p.head.ref })),
]
out('prs.json', prs, `gh api repos/${REPO}/pulls: όλα τα ανοιχτά και τα συγχωνευμένα με merged_at στις τελευταίες ${WINDOW_DAYS} ημέρες (από ${SINCE}), χωρίς dependabot`)

// 2. Αξιολογήσεις σχεδίασης, όπως τις έδωσαν οι ανεξάρτητοι αξιολογητές
const reviews = read('reviews-src.json')
out('reviews.json', reviews, 'reviews-src.json: βαθμοί σχεδίασης από τις αναφορές των ανεξάρτητων αξιολογητών (ώρα = ώρα της αναφοράς, UTC)')

// 3. Οθόνες, με κατάσταση από το PR τους. Οθόνη με κλαδί χωρίς αριθμό PR παίρνει το PR του
//    κλαδιού, αν υπάρχει (πρώτα το ανοιχτό, μετά το πιο πρόσφατα συγχωνευμένο).
const byNum = new Map(prs.map((p) => [p.number, p]))
const byBranch = new Map()
for (const p of prs) if (!byBranch.has(p.branch)) byBranch.set(p.branch, p)
const screens = read('screens-src.json').map((s) => {
  const p = s.pr ? byNum.get(s.pr) : s.branch ? byBranch.get(s.branch) : null
  return { ...s, pr: s.pr ?? p?.number ?? null, branch: s.branch ?? p?.branch ?? null, state: p ? p.state : 'Σε εργασία' }
})
out('screens.json', screens, 'screens-src.json για την αντιστοίχιση οθόνης και PR (ή κλαδιού και PR), κατάσταση από gh api')

// 4. Ζεύγη ΠΡΙΝ/ΜΕΤΑ: ενιαία ονόματα, διεύθυνση και διαστάσεις από assets.json.
//    width = πλάτος οθόνης ελέγχου (1440 ή 390), img_w/img_h = διαστάσεις της εικόνας σε pixel.
//    Για εικόνα που δεν έχει ανέβει, οι διαστάσεις βγαίνουν από την κεφαλίδα PNG του αρχείου
//    που δόθηκε στη γραμμή εντολών και το αρχείο πηγαίνει στο .progress-out/img/.
const assets = read('assets.json')
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const pngSize = (f) => {
  const b = readFileSync(f)
  if (b.length < 24 || !b.subarray(0, 8).equals(PNG) || b.toString('latin1', 12, 16) !== 'IHDR') throw new Error(`δεν είναι PNG: ${f}`)
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}
const pairs = []
const missing = []
const pending = {}
const absent = []
const expected = new Set()
for (const p of read('pairs-src.json')) {
  for (const w of VIEWPORTS) for (const t of ['light', 'dark']) for (const side of ['prin', 'meta']) {
    const name = `${p.key}-${w}-${t}-${side}.png`
    expected.add(name)
    const known = assets[name]
    let size = known && { width: known.width, height: known.height }
    if (given.has(name)) {
      size = pngSize(given.get(name))
      images.set(name, given.get(name))
      if (!known?.url) { missing.push(`.progress-out/img/${name}`); pending[name] = { url: null, ...size } }
      else if (known.width !== size.width || known.height !== size.height) {
        console.warn(`προσοχή: η ${name} έχει ήδη url στο assets.json με ${known.width}x${known.height}, το αρχείο είναι ${size.width}x${size.height}`)
      }
    } else if (!known?.url || !Number.isInteger(known.width) || !Number.isInteger(known.height)) {
      absent.push(name)
      continue
    }
    pairs.push({ key: p.key, title: p.title, pr: p.pr, width: w, theme: t, side, url: known?.url ?? null, img_w: size.width, img_h: size.height })
  }
}
if (absent.length) throw new Error(`λείπουν από το assets.json και από τα ορίσματα: ${absent.join(', ')}`)
for (const name of given.keys()) if (!expected.has(name)) throw new Error(`η εικόνα ${name} δεν αντιστοιχεί σε ζεύγος του pairs-src.json`)
const badWidth = pairs.filter((r) => !VIEWPORTS.includes(r.width))
if (badWidth.length) throw new Error(`πλάτος οθόνης εκτός ${VIEWPORTS.join('/')}: ${badWidth.map((r) => r.key).join(', ')}`)
files.set('assets-pending.json', JSON.stringify(pending, null, 1) + '\n')
out('pairs.json', pairs, 'pairs-src.json, εικόνες από τα πραγματικά στιγμιότυπα ελέγχου, διευθύνσεις και διαστάσεις από docs/progress/assets.json')

// 5. Οι έλεγχοι που πέρασε το τελευταίο συγχωνευμένο PR
const last = [...merged].sort((a, b) => b.merged_at.localeCompare(a.merged_at))[0]
if (!last) throw new Error(`κανένα συγχωνευμένο PR στις τελευταίες ${WINDOW_DAYS} ημέρες`)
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
})).sort((a, b) => a.name.localeCompare(b.name, 'el'))
out('gates.json', gates, `gh api repos/${REPO}/commits/<head του #${last.number}>/check-runs`)

// Εγγραφή: όλα στον προσωρινό φάκελο, μετά αντικατάσταση της προηγούμενης εξόδου
rmSync(TMP, { recursive: true, force: true })
mkdirSync(join(TMP, 'img'), { recursive: true })
for (const [name, body] of files) writeFileSync(join(TMP, name), body)
for (const [name, path] of images) copyFileSync(path, join(TMP, 'img', name))
rmSync(OLD, { recursive: true, force: true })
if (existsSync(OUT)) renameSync(OUT, OLD)
renameSync(TMP, OUT)
rmSync(OLD, { recursive: true, force: true })

console.log(JSON.stringify({ at: NOW, prs: prs.length, reviews: reviews.length, screens: screens.length, pairs: pairs.length, gates: gates.length, missing }, null, 1))
