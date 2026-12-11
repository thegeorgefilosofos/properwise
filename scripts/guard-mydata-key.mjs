#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΛΕΙΔΙ myDATA ΤΟΥ ΛΟΓΙΣΤΗ ΔΕΝ ΒΓΑΙΝΕΙ ΠΟΤΕ: ΟΥΤΕ ΣΕ LOG, ΟΥΤΕ ΣΕ ΑΠΑΝΤΗΣΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ ΠΟΥ ΔΕΝ ΠΡΕΠΕΙ ΝΑ ΕΠΑΝΑΛΗΦΘΕΙ ΕΔΩ. Η ical-sync γράφει
// `error: ${String(err).slice(0, 200)}` στο `ical_feeds.last_status`, δηλαδή
// κείμενο εξαίρεσης σε στήλη που διαβάζει ο πελάτης. Για ένα ημερολόγιο είναι
// ενόχληση· για το myDATA θα ήταν διαρροή: το κείμενο ενός σφάλματος δικτύου
// μπορεί να κουβαλά τη διεύθυνση (με ΑΦΜ πελάτη) και μια βιβλιοθήκη που
// τυπώνει το αίτημα κουβαλά και τις κεφαλίδες, δηλαδή το
// `Ocp-Apim-Subscription-Key` του λογιστή, που ανοίγει τα παραστατικά ΟΛΩΝ
// των πελατών που τον έχουν εξουσιοδοτήσει στο myAADE. Απαίτηση ιδιοκτήτη
// (23/11/2026): «το κλειδί δεν επιστρέφει ποτέ, δεν καταγράφεται ποτέ, δεν
// μπαίνει σε μήνυμα σφάλματος».
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ.
//  1. Η κεφαλίδα `Ocp-Apim-Subscription-Key` χτίζεται σε ΕΝΑ σημείο, το
//     `aadeHeaders` του supabase/functions/_shared/mydata.ts. Εξαιρούνται ο
//     ψεύτικος διακομιστής (τη διαβάζει) και οι δοκιμές/probes (τη γράφουν ως
//     δεδομένο ελέγχου).
//  2. Στον κώδικα του myDATA (συνάρτηση, κοινά, lib, οθόνες), καμία γραμμή που
//     ΒΓΑΖΕΙ κάτι (console.*, reportEdgeError, json(, new Error(, notify,
//     JSON.stringify) δεν αναφέρει κλειδί, κεφαλίδες ή διαπιστευτήρια, ούτε
//     κείμενο εξαίρεσης τρίτου (`.message`, `String(e…)`). Οι συμβολοσειρές
//     αφαιρούνται πριν τον έλεγχο: το `reason: 'bad_key_shape'` είναι κωδικός.
//  3. Στις μεταναστεύσεις του myDATA, κανένα `raise` δεν περιέχει το κλειδί
//     (`p_key`, `v_key`, `api_key`, `decrypted_secret`).
//
// Ε2β (απόφαση ιδιοκτήτη 7/12/2026, PR #690: «Β, επίσης να μπορεί να μπεις
// και με τους δυο τρόπους […] και με λογιστή και μόνος, να είναι 10/10»).
// Αντικαθιστά την Ε2 της 24/11/2026 («το κλειδί δεν φυλάσσεται πουθενά»). ΤΟ
// ΚΛΕΙΔΙ ΖΕΙ ΜΟΝΟ ΚΡΥΠΤΟΓΡΑΦΗΜΕΝΟ ΣΤΟ VAULT και το αγγίζει μόνο ο ρόλος
// υπηρεσίας. Γι' αυτό, επιπλέον:
//  4. Στον κώδικα του myDATA, καμία αποθήκευση του φυλλομετρητή
//     (`localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`).
//  5. Καμία κλήση της βάσης (`.rpc(`, `.from(`, `.insert(`, `.update(`,
//     `.upsert(`) με κλειδί ή διαπιστευτήρια, ΕΚΤΟΣ από την κλήση της
//     `mydata_key_put` μέσα στη συνάρτηση άκρου `mydata-sync`. Και καμία κλήση
//     των `mydata_key_put`/`mydata_key_get`/`mydata_key_drop` έξω από τη
//     `supabase/functions/` (ούτε οθόνη, ούτε lib, ούτε πακέτο του πελάτη).
//  6. Στο τέλος των μεταναστεύσεων: η ΜΟΝΗ συνάρτηση που δέχεται κλειδί
//     (`p_key` κ.λπ.) είναι η `public.mydata_key_put`. Αυτή, η
//     `public.mydata_key_get` και η `public.mydata_key_drop` ανακαλούνται από
//     public/anon/authenticated και δίνονται ΜΟΝΟ στο service_role. Η
//     `mydata_key_put` γράφει το κλειδί μόνο μέσω `vault.create_secret` /
//     `vault.update_secret`. Ο παλιός `private.mydata_vault` και οι παλιές
//     `mydata_key_store/read/remove`, `mydata_due_accountants` μένουν σβησμένες.
//  6β. Κανένας πίνακας myDATA δεν έχει στήλη κειμένου για κλειδί (`key`,
//     `secret`, `subscription`, `api_key`): μόνο αναφορές `uuid`.
//  7. ΕΝΑΣ ΚΑΙ ΜΟΝΟ ΠΡΟΓΡΑΜΜΑΤΙΣΜΕΝΟΣ ΔΡΟΜΟΣ (απόφαση ιδιοκτήτη 11/12/2026:
//     «Θέλω να αντλεί τα πάντα από ΑΑΔΕ είτε αυτόματα κάθε μέρα και όποτε ο
//     χρήστης πατά άντληση»). Ως τότε: «κανένα cron δεν αντλεί». Τώρα:
//      7α. Η μόνη ζωντανή εργασία cron που καλεί τη `mydata-sync` είναι η
//          `mydata-auto-daily`, με σώμα `{"action":"auto"}`. Κάθε άλλη
//          (π.χ. `sync`, `sync-all`, δεύτερη `auto`) κοκκινίζει.
//      7β. Καμία ζωντανή εργασία cron δεν αγγίζει κλειδί (`mydata_key_*`,
//          `private.mydata_keys`, μυστικό Vault με όνομα `mydata:…`).
//      7γ. Η επιλογή (`public.mydata_auto_pick`) διαλέγει ΜΟΝΟ άδεια του ίδιου
//          (`c.self`, δρόμος «Μόνος μου»), ενεργή, χωρίς 105, με φυλαγμένο
//          κλειδί (`join private.mydata_keys`), επιβεβαιωμένο ΑΦΜ και αποδοχή του
//          κειμένου της αυτόματης (`mydata_self_auto_ok`). Ποτέ μέσω λογιστή:
//          το κλειδί του λογιστή δεν φυλάσσεται. Επιλογή και αρχή μόνο service_role.
//      7δ. Στη συνάρτηση άκρου το κλειδί του Vault διαβάζεται μόνο από τη
//          `storedCreds` και αυτή καλείται μόνο για τον χρήστη του JWT (`me`)
//          ή για τον χρήστη που μόλις έδωσε η `mydata_auto_pick` (`picked`).
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'

const provlimata = []
const HEADER = /ocp-apim-subscription-key/i
const HEADER_HOME = 'supabase/functions/_shared/mydata.ts'
const HEADER_OK = new Set([HEADER_HOME, 'scripts/mydata-fake/server.mjs', 'scripts/guard-mydata-key.mjs', 'scripts/lib/mutations.mjs'])
const isTest = (f) => /\.test\.tsx?$/.test(f) || f.startsWith('scripts/db/')

const all = projectFiles("'app/**/*.ts' 'app/**/*.tsx' 'lib/**/*.ts' 'lib/**/*.tsx' 'components/**/*.tsx' 'supabase/functions/**/*.ts' 'scripts/**/*.mjs' 'scripts/db/*.sql'")

// ── 1. Ενα σπίτι για την κεφαλίδα ──────────────────────────────────────────
for (const f of all) {
  if (HEADER_OK.has(f) || isTest(f)) continue
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (HEADER.test(line)) provlimata.push({ arxeio: f, grammi: i + 1, ti: 'η κεφαλίδα του κλειδιού χτίζεται έξω από το aadeHeaders' })
  })
}

// ── 2. Ο,τι βγαίνει δεν αναφέρει κλειδί ή κείμενο εξαίρεσης ───────────────────
const MYDATA = (f) => !isTest(f) && (
  f.startsWith('supabase/functions/mydata-sync/') || /^supabase\/functions\/_shared\/mydata[^/]*\.ts$/.test(f)
  || f.startsWith('lib/mydata/') || /\/[Mm]ydata[^/]*\.tsx?$/.test(f))
const OUTPUT = /\b(console\.\w+|reportEdgeError|json|notify|notifyError|JSON\.stringify)\s*\(|\bnew Error\s*\(/
const SECRET = /\b(subscriptionKey|apiKey|api_key|creds|credentials|headers|secret|key)\b(?!\s*:)|\.message\b|\bString\(\s*(e|err|error)\b/
const stripStrings = (l) => l
  .replace(/\/\/.*$/, '')
  .replace(/'(?:\\.|[^'\\])*'/g, "''")
  .replace(/"(?:\\.|[^"\\])*"/g, '""')
  .replace(/`(?:\\.|[^`\\$]|\$(?!\{))*`/g, '``')
for (const f of all.filter(MYDATA)) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const code = stripStrings(line)
    if (OUTPUT.test(code) && SECRET.test(code)) {
      provlimata.push({ arxeio: f, grammi: i + 1, ti: line.trim().slice(0, 120) })
    }
  })
}

// ── 3. Τα raise των μεταναστεύσεων ─────────────────────────────────────────
const migs = projectFiles("'supabase/migrations/*.sql'").filter(f => readFileSync(f, 'utf8').includes('mydata_'))
for (const f of migs) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (/\braise\b/i.test(line) && /\b(p_key|v_key|api_key|decrypted_secret)\b/i.test(line)) {
      provlimata.push({ arxeio: f, grammi: i + 1, ti: 'το κλειδί μέσα σε raise' })
    }
  })
}

// ── 4. Καμία αποθήκευση του φυλλομετρητή στον κώδικα του myDATA ──────────────
const STORAGE = /\b(localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b/
// ── 5. Καμία κλήση της βάσης με κλειδί ────────────────────────────────────────
const DB_CALL = /\.(rpc|from|insert|update|upsert)\s*\(/
const KEYISH = /\b(subscriptionKey|apiKey|api_key|p_key|creds|credentials|key)\b/
const EDGE = 'supabase/functions/mydata-sync/index.ts'
const KEY_FNS = /['"]mydata_key_(put|get|drop)['"]/
for (const f of all.filter(MYDATA)) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const code = stripStrings(line)
    if (STORAGE.test(code)) provlimata.push({ arxeio: f, grammi: i + 1, ti: `αποθήκευση φυλλομετρητή: ${line.trim().slice(0, 100)}` })
    // Ε2β: η μόνη κλήση με κλειδί είναι η φύλαξη στο Vault, από τη συνάρτηση άκρου.
    const vaultPut = f === EDGE && /\.rpc\(\s*'mydata_key_put'/.test(line)
    if (DB_CALL.test(code) && KEYISH.test(code) && !vaultPut) provlimata.push({ arxeio: f, grammi: i + 1, ti: `κλειδί σε κλήση της βάσης: ${line.trim().slice(0, 100)}` })
  })
}
// Οι συναρτήσεις του κλειδιού μόνο από τη supabase/functions/ (ρόλος υπηρεσίας).
for (const f of all) {
  if (f.startsWith('supabase/functions/') || isTest(f) || f === 'scripts/guard-mydata-key.mjs' || f === 'scripts/lib/mutations.mjs') continue
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (KEY_FNS.test(line)) provlimata.push({ arxeio: f, grammi: i + 1, ti: `το κλειδί του Vault ζητείται έξω από τη συνάρτηση άκρου: ${line.trim().slice(0, 100)}` })
  })
}

// ── 6 και 7. Στο τέλος των μεταναστεύσεων: καμία φύλαξη, κανένα cron ──────────
// Θέση = (σειρά αρχείου, θέση μέσα στο αρχείο). Αυτό που ορίστηκε τελευταίο
// πρέπει να έχει σβηστεί μετά.
const allMigs = projectFiles("'supabase/migrations/*.sql'").sort()
const lastAt = (re) => {
  let best = null
  allMigs.forEach((f, fi) => {
    const src = readFileSync(f, 'utf8')
    for (const m of src.matchAll(re)) best = { fi, at: m.index, arxeio: f, grammi: src.slice(0, m.index).split('\n').length }
  })
  return best
}
const after = (a, b) => !!a && !!b && (b.fi > a.fi || (b.fi === a.fi && b.at > a.at))
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Ε2β: η ΜΟΝΗ που επιτρέπεται να δέχεται κλειδί.
const VAULT_PUT = 'public.mydata_key_put'
const keyFns = new Set(['public.mydata_key_store', 'public.mydata_key_read', 'public.mydata_key_remove', 'public.mydata_due_accountants'])
for (const f of allMigs) {
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(/create\s+(?:or\s+replace\s+)?function\s+([a-z_]+\.[a-z0-9_]+)\s*\(([^)]*)\)/gi)) {
    if (/\b(p_key|p_api_key|p_secret|p_subscription_key)\b/i.test(m[2]) && m[1].toLowerCase() !== VAULT_PUT) keyFns.add(m[1].toLowerCase())
  }
}
// Οι τρεις του Vault: μόνο service_role, στο τέλος των μεταναστεύσεων. Ο,τι
// δόθηκε ποτέ σε authenticated/anon/public πρέπει να έχει ανακληθεί μετά.
const allSrc = allMigs.map(f => readFileSync(f, 'utf8'))
const sigOf = { 'public.mydata_key_put': 'uuid, text, text', 'public.mydata_key_get': 'uuid', 'public.mydata_key_drop': 'uuid', 'public.mydata_auto_pick': '', 'public.mydata_auto_begin': 'uuid' }
for (const fn of Object.keys(sigOf)) {
  const made = lastAt(new RegExp(`create\\s+(?:or\\s+replace\\s+)?function\\s+${esc(fn)}\\s*\\(`, 'gi'))
  if (!made) continue
  const rx = (verb, who) => new RegExp(`${verb}\\s+(?:all|execute)\\s+on\\s+function\\s+${esc(fn)}\\s*\\([^)]*\\)\\s+(?:to|from)\\s+([^;]*\\b${who}\\b[^;]*);`, 'gi')
  for (const who of ['authenticated', 'anon', 'public']) {
    const given = lastAt(rx('grant', who))
    const taken = lastAt(rx('revoke', who))
    if (!taken || !after(made, taken) || (given && after(taken, given))) provlimata.push({ arxeio: made.arxeio, grammi: made.grammi, ti: `η ${fn} μπορεί να την καλέσει ο ρόλος ${who}: μόνο service_role` })
  }
  const svc = lastAt(rx('grant', 'service_role'))
  if (!svc || !after(made, svc)) provlimata.push({ arxeio: made.arxeio, grammi: made.grammi, ti: `η ${fn} δεν δίνεται ρητά στο service_role` })
}
// Η φύλαξη γράφει το κλειδί ΜΟΝΟ στο Vault: στο σώμα της, κάθε `p_key` είναι
// μέσα σε έλεγχο μορφής ή σε κλήση `vault.create_secret`/`vault.update_secret`.
{
  const made = lastAt(/create\s+(?:or\s+replace\s+)?function\s+public\.mydata_key_put\s*\(/gi)
  if (made) {
    const src = allSrc[made.fi].slice(made.at)
    const body = src.slice(0, src.indexOf('end $$') > 0 ? src.indexOf('end $$') : src.length)
    body.split('\n').forEach((line, i) => {
      if (/\bp_key\b/.test(line) && i > 0 && !/vault\.(create|update)_secret\s*\(/.test(line) && !/p_key\s+(is\s+null|!~)/.test(line)) {
        provlimata.push({ arxeio: made.arxeio, grammi: made.grammi + i, ti: 'η mydata_key_put γράφει το κλειδί αλλού εκτός από το Vault' })
      }
    })
  }
}
// 6β. Καμία στήλη κειμένου για κλειδί σε πίνακα myDATA.
allMigs.forEach((f, fi) => {
  const src = allSrc[fi]
  for (const m of src.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?([a-z_]+\.mydata[a-z0-9_]*)\s*\(([\s\S]*?)\n\);/gi)) {
    for (const col of m[2].split('\n')) {
      const c = /^\s*([a-z_]+)\s+([a-z ]+)/i.exec(col)
      if (c && /(^|_)(key|secret|subscription|api_key)($|_)/i.test(c[1]) && !/^(uuid|boolean)/i.test(c[2].trim())) {
        provlimata.push({ arxeio: f, grammi: src.slice(0, m.index).split('\n').length, ti: `στήλη «${c[1]}» (${c[2].trim()}) για κλειδί στον ${m[1]}: το κλειδί ζει μόνο στο Vault` })
      }
    }
  }
  for (const m of src.matchAll(/alter\s+table\s+(?:if\s+exists\s+)?([a-z_]+\.mydata[a-z0-9_]*)\s+add\s+column\s+(?:if\s+not\s+exists\s+)?([a-z_]+)\s+([a-z ]+)/gi)) {
    if (/(^|_)(key|secret|subscription|api_key)($|_)/i.test(m[2]) && !/^(uuid|boolean)/i.test(m[3].trim())) {
      provlimata.push({ arxeio: f, grammi: src.slice(0, m.index).split('\n').length, ti: `στήλη «${m[2]}» για κλειδί στον ${m[1]}: το κλειδί ζει μόνο στο Vault` })
    }
  }
})
for (const fn of keyFns) {
  const made = lastAt(new RegExp(`create\\s+(?:or\\s+replace\\s+)?function\\s+${esc(fn)}\\s*\\(`, 'gi'))
  if (!made) continue
  const gone = lastAt(new RegExp(`drop\\s+function\\s+(?:if\\s+exists\\s+)?${esc(fn)}\\s*\\(`, 'gi'))
  if (!after(made, gone)) provlimata.push({ arxeio: made.arxeio, grammi: made.grammi, ti: `η ${fn} φυλάει κλειδί ή τρέχει χωρίς τον λογιστή και ζει στο τέλος των μεταναστεύσεων` })
}
{
  const made = lastAt(/create\s+table\s+(?:if\s+not\s+exists\s+)?private\.mydata_vault\b/gi)
  const gone = lastAt(/drop\s+table\s+(?:if\s+exists\s+)?private\.mydata_vault\b/gi)
  if (made && !after(made, gone)) provlimata.push({ arxeio: made.arxeio, grammi: made.grammi, ti: 'ο πίνακας private.mydata_vault ζει στο τέλος των μεταναστεύσεων' })
}
// 7α και 7β. Το σώμα μιας εργασίας: από το `cron.schedule(` ως την επόμενη
// αναφορά στο `cron.` (επόμενη εργασία ή έλεγχος).
const AUTO_JOB = 'mydata-auto-daily'
const AUTO_BODY = `'{"action":"auto"}'`
const KEY_TOUCH = /\bmydata_key_(put|get|drop)\b|private\.mydata_keys\b|'mydata:/i
const jobBodies = new Map()
const jobs = new Set()
for (const f of allMigs) {
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(/cron\.schedule\(\s*'([^']+)'/gi)) {
    const rest = src.slice(m.index + m[0].length)
    const next = rest.search(/\bcron\./)
    const body = next < 0 ? rest : rest.slice(0, next)
    jobBodies.set(m[1], body)
    if (body.includes('/functions/v1/mydata-sync')) jobs.add(m[1])
  }
}
const alive = (job) => {
  const made = lastAt(new RegExp(`cron\\.schedule\\(\\s*'${esc(job)}'`, 'gi'))
  const gone = lastAt(new RegExp(`cron\\.unschedule\\(\\s*'${esc(job)}'`, 'gi'))
  return after(made, gone) ? null : made
}
let autoJobs = 0
for (const job of jobs) {
  const made = alive(job)
  if (!made) continue
  if (job === AUTO_JOB && jobBodies.get(job).includes(AUTO_BODY)) { autoJobs++; continue }
  provlimata.push({ arxeio: made.arxeio, grammi: made.grammi, ti: `η εργασία cron «${job}» καλεί τη mydata-sync έξω από τον μόνο επιτρεπτό δρόμο (${AUTO_JOB}, {"action":"auto"})` })
}
for (const [job, body] of jobBodies) {
  const made = alive(job)
  if (made && KEY_TOUCH.test(body)) provlimata.push({ arxeio: made.arxeio, grammi: made.grammi, ti: `η εργασία cron «${job}» αγγίζει κλειδί myDATA: το κλειδί διαβάζεται μόνο στη συνάρτηση άκρου, για τον χρήστη της mydata_auto_pick` })
}

// 7γ. Η επιλογή της αυτόματης άντλησης: μόνο «Μόνος μου», με κλειδί και νέα αποδοχή.
{
  const made = lastAt(/create\s+(?:or\s+replace\s+)?function\s+public\.mydata_auto_pick\s*\(/gi)
  if (autoJobs && !made) provlimata.push({ arxeio: 'supabase/migrations', grammi: 0, ti: 'η εργασία mydata-auto-daily ζει χωρίς την public.mydata_auto_pick' })
  if (made) {
    const src = allSrc[made.fi].slice(made.at)
    const body = src.slice(0, src.indexOf('end $$') > 0 ? src.indexOf('end $$') : src.length)
    const need = [
      [/\bc\.self\b/, 'μόνο άδεια του ίδιου (c.self)'],
      [/c\.client_id\s*=\s*c\.accountant_id/, 'πελάτης = ο ίδιος'],
      [/revoked_at\s+is\s+null/, 'μόνο ενεργή άδεια'],
      [/status\s+not\s+in\s*\(\s*'paused'\s*,\s*'forbidden'\s*\)/, 'ούτε παύση ούτε 105'],
      [/join\s+private\.mydata_keys\b/, 'μόνο με φυλαγμένο κλειδί'],
      [/private\.mydata_self_auto_ok\s*\(/, 'μόνο με αποδοχή του κειμένου της αυτόματης'],
      [/private\.mydata_afm_bound\s*\(/, 'μόνο με επιβεβαιωμένο ΑΦΜ'],
    ]
    for (const [re, why] of need) if (!re.test(body)) provlimata.push({ arxeio: made.arxeio, grammi: made.grammi, ti: `η mydata_auto_pick χωρίς «${why}»` })
    if (/accountant_link|mydata_joint/i.test(body)) provlimata.push({ arxeio: made.arxeio, grammi: made.grammi, ti: 'η mydata_auto_pick αγγίζει τον δρόμο του λογιστή' })
  }
}

// 7δ. Η συνάρτηση άκρου: το κλειδί του Vault διαβάζεται σε ΔΥΟ σχήματα μόνο,
// κρινόμενα από τη ΔΟΜΗ και όχι από το όνομα της μεταβλητής (έλεγχος 11/12/2026:
// `const picked = String(body.clientId); return storedCreds(picked)` περνούσε).
//   α. Κουμπί: `storedCreds(me)`, με ΕΝΑ `const me = who.user.id` από το
//      `auth.getUser(token)` πιο πάνω και καμία άλλη δήλωση ή παράμετρο `me`.
//   β. Αυτόματη: μέσα στο `runAuto({...})`, ακριβώς `creds: (x) => storedCreds(x)`,
//      με το `pick()` του ίδιου αντικειμένου να επιστρέφει μόνο το αποτέλεσμα της
//      `rpc('mydata_auto_pick')`· και το runAuto (_shared/mydataAuto.ts) δίνει στο
//      `d.creds` μόνο ό,τι επέστρεψε το `d.pick()`.
{
  const src = readFileSync(EDGE, 'utf8')
  const lineOf = (at) => src.slice(0, at).split('\n').length
  const bad = (at, ti) => provlimata.push({ arxeio: EDGE, grammi: at == null ? 0 : lineOf(at), ti })
  const defAt = src.search(/async\s+function\s+storedCreds\s*\(/)
  // Ο,τι άλλο από κλήση (π.χ. `creds: storedCreds`) δεν κρίνεται: κόβεται.
  for (const m of src.matchAll(/\bstoredCreds\b(?!\s*\()/g)) bad(m.index, 'το storedCreds περνά ως τιμή: μόνο κλήση σε ένα από τα δύο σχήματα')

  // β. Το μπλοκ του runAuto, με ισορροπία αγκίστρων.
  let autoFrom = -1, autoTo = -1
  const ra = src.search(/\brunAuto\(\s*\{/)
  if (ra >= 0) {
    autoFrom = src.indexOf('{', ra)
    let depth = 0
    for (let i = autoFrom; i < src.length; i++) {
      if (src[i] === '{') depth++
      else if (src[i] === '}' && --depth === 0) { autoTo = i; break }
    }
  }
  const autoBlock = autoTo > autoFrom ? src.slice(autoFrom, autoTo + 1) : ''
  const credsOk = [...autoBlock.matchAll(/^\s*creds:\s*\(\s*([A-Za-z_$][\w$]*)\s*\)\s*=>\s*storedCreds\(\s*\1\s*\)\s*,\s*$/gm)]
  const pickM = autoBlock.match(/async\s+pick\s*\(\s*\)\s*\{([\s\S]*?)\n\s*\},/)
  const pickBody = pickM ? pickM[1] : ''
  const pickOk = /\.rpc\(\s*'mydata_auto_pick'\s*\)/.test(pickBody)
    && (pickBody.match(/\.rpc\(/g) ?? []).length === 1
    && !/\bbody\b|\breq\b|\bme\b/.test(pickBody)
    && [...pickBody.matchAll(/\breturn\b([^\n]*)/g)].every(r => !/[A-Za-z_$][\w$]*/.test(r[1].replace(/\b(typeof|data|string|CLIENT_RE|test|null)\b/g, '').replace(/'[^']*'/g, '')))
  const shared = readFileSync('supabase/functions/_shared/mydataAuto.ts', 'utf8')
  const loopOk = /const\s+user\s*=\s*await\s+d\.pick\(\)/.test(shared)
    && (shared.match(/\bd\.creds\(/g) ?? []).length === 1 && /\bd\.creds\(\s*user\s*\)/.test(shared)
    && !/(^|[^.\w$])user\s*=(?!=)/m.test(shared.replace(/const\s+user\s*=/, ''))

  // α. Ο χρήστης του JWT.
  const meDecl = [...src.matchAll(/\b(?:const|let|var)\s+me\b/g)]
  const meOk = meDecl.length === 1 && /const\s+me\s*=\s*who\.user\.id\b/.test(src)
    && /\{\s*data:\s*who\b[^}]*\}\s*=\s*await\s+\w+\.auth\.getUser\(\s*token\s*\)/.test(src)
    && !/[(,]\s*me\s*(?::[^,)]*)?[,)]\s*(?::[^=]*)?=>/.test(src)
    && !/\{[^}=]*\bme\b[^}=]*\}\s*=/.test(src)
  const meAt = meOk ? meDecl[0].index : Infinity

  for (const m of src.matchAll(/\bstoredCreds\(\s*([^)]*)\)/g)) {
    if (m.index === defAt || src.slice(Math.max(0, m.index - 30), m.index).match(/function\s+$/)) continue
    const arg = m[1].trim()
    const inAuto = m.index > autoFrom && m.index < autoTo
    if (inAuto) {
      const shape = credsOk.some(c => autoFrom + c.index <= m.index && m.index < autoFrom + c.index + c[0].length)
      if (!shape) bad(m.index, `το κλειδί του Vault διαβάζεται στην αυτόματη για «${arg}»: μόνο \`creds: (x) => storedCreds(x)\`, με το x από τη mydata_auto_pick`)
      else if (!pickOk) bad(m.index, 'το pick() της αυτόματης δεν επιστρέφει μόνο το αποτέλεσμα της rpc(\'mydata_auto_pick\')')
      else if (!loopOk) bad(m.index, 'το runAuto (_shared/mydataAuto.ts) δίνει στο d.creds κάτι άλλο από το αποτέλεσμα του d.pick()')
    } else if (arg !== 'me' || !meOk || m.index < meAt) {
      bad(m.index, `το κλειδί του Vault διαβάζεται για «${arg}»: έξω από την αυτόματη, μόνο για τον χρήστη του JWT (ένα \`const me = who.user.id\` από το auth.getUser)`)
    }
  }
  if (credsOk.length > 1) bad(autoFrom, 'δύο δρόμοι creds στην αυτόματη')
  if ((src.match(/'mydata_key_get'/g) ?? []).length !== 1) bad(null, 'η mydata_key_get καλείται σε περισσότερα από ένα σημεία')
}

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} σημεία όπου το κλειδί myDATA μπορεί να βγει προς τα έξω:\n`)
  for (const p of provlimata.slice(0, 30)) console.error(`  ${p.arxeio}:${p.grammi}  «${p.ti}»`)
  if (provlimata.length > 30) console.error(`  … και ${provlimata.length - 30} ακόμη`)
  console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: στείλε ΚΩΔΙΚΟ από το ERROR_CODES (supabase/functions/_shared/mydata.ts),`)
  console.error(`  ποτέ κείμενο εξαίρεσης ή μεταβλητή με κλειδί. Η κεφαλίδα χτίζεται μόνο στο aadeHeaders.`)
  console.error(`  Ε2β: το κλειδί ζει μόνο κρυπτογραφημένο στο Vault, μέσω mydata_key_put/get (μόνο service_role,`)
  console.error(`  μόνο από τη mydata-sync). Ποτέ σε απλή στήλη, log, απάντηση ή φυλλομετρητή.`)
  console.error(`  Ενα cron μόνο (απόφαση ιδιοκτήτη 11/12/2026): mydata-auto-daily, {"action":"auto"}, μέσω mydata_auto_pick.\n`)
  process.exit(1)
}
console.log(`✓ Το κλειδί myDATA δεν βγαίνει προς τα έξω και φυλάσσεται μόνο στο Vault (${all.filter(MYDATA).length} αρχεία myDATA, ${migs.length} μεταναστεύσεις, ${autoJobs} εργασία αυτόματης άντλησης, μόνο «Μόνος μου»)`)
