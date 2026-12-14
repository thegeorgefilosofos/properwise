// npx tsx supabase/functions/_shared/mydataAuto.test.ts
//
// Η ΚΑΘΗΜΕΡΙΝΗ ΑΥΤΟΜΑΤΗ ΑΝΤΛΗΣΗ (απόφαση ιδιοκτήτη 11/12/2026), απέναντι στον
// ψεύτικο διακομιστή της ΑΑΔΕ (MYDATA_ENV=fake). Ποιος επιλέγεται το κρίνει η
// βάση (scripts/db/mydata-auto-probe.sql). Εδώ ο βρόχος: ένας ένας, με κενό,
// στάση σε 429, συνέχεια από τον ΜΑΡΚ, διαγραφή κλειδιού σε 401/403 κενό,
// κείμενο 105, αρχείο χωρίς περιεχόμενο, παράθυρο ώρας Αθήνας.
import { startFakeAade, FAKE_USER, FAKE_KEY } from '../../../scripts/mydata-fake/server.mjs'
import { runClient, type Store, type Target, type EngineDeps } from './mydataEngine.ts'
import {
  runAuto, inAutoWindow, athensHour, AUTO_MAX_PAGES, AUTO_USER_GAP_MS, AUTO_MIN_LEFT_MS,
  type AutoDeps, type AutoSummary,
} from './mydataAuto.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

const CREDS = { aadeUserId: FAKE_USER, key: FAKE_KEY }

/** Μια βάση ανά χρήστη, όσο χρειάζεται ο κινητήρας για άδεια του ίδιου. */
function ownStore(t: Partial<Target> & { afm: string }) {
  const seen = { begins: 0, ends: 0, ingests: 0, maxMark: null as string | null, resume: null as Target['resume'] }
  let lease: string | null = null
  const store: Store = {
    async begin() { seen.begins++; lease = `L${seen.begins}`; return { ok: true, lease } },
    async targets(_a, l) {
      if (l !== lease) return []
      return [{ consentId: 'c1', afm: t.afm, windowFrom: '2025-01-01', lastMark: t.lastMark ?? '0', resume: t.resume ?? null, own: true }]
    },
    async consentLive() { return true },
    async ingest(i) { seen.ingests++; seen.maxMark = i.maxMark; seen.resume = i.resume; return { ok: true, added: i.docs.length } },
    async clientDone() {},
    async end() { seen.ends++ },
  }
  return { store, seen }
}

/** Ο βρόχος με ψεύτικη βάση επιλογής και πραγματικό κινητήρα. */
function autoDeps(base: string, users: string[], opts: { stores?: Record<string, ReturnType<typeof ownStore>>; creds?: Record<string, typeof CREDS | null>; deadline?: number } = {}) {
  const queue = [...users]
  const picked: string[] = []
  const dropped: string[] = []
  const logs: { users: number; stop: string }[] = []
  const sleeps: number[] = []
  const credReads: string[] = []
  const stores = opts.stores ?? {}
  const d: AutoDeps = {
    async pick() { const u = queue.shift() ?? null; if (u) picked.push(u); return u },
    async creds(user) { credReads.push(user); return opts.creds && user in opts.creds ? opts.creds[user] : CREDS },
    async run(user, creds) {
      const s = stores[user] ?? (stores[user] = ownStore({ afm: '099000013' }))
      const deps: EngineDeps = {
        store: s.store, base, fetch: (u, i) => fetch(u, i), now: () => new Date('2026-12-11T02:05:00Z'),
        sleep: async () => {}, deadline: Date.now() + 60_000, maxPages: AUTO_MAX_PAGES, gapMs: 0,
      }
      return runClient(deps, user, user, creds, user)
    },
    async dropKey(user) { dropped.push(user) },
    async log(users, stop) { logs.push({ users, stop }) },
    sleep: async (ms) => { sleeps.push(ms) },
    now: () => Date.now(),
    deadline: opts.deadline ?? Date.now() + 140_000,
  }
  return { d, picked, dropped, logs, sleeps, credReads, stores }
}

;(async () => {
// ── 1. Ενας ένας, με κενό, ως το τέλος της ουράς ────────────────────────────
{
  const fake = await startFakeAade()
  const t = autoDeps(fake.url, ['u1', 'u2', 'u3'])
  const s: AutoSummary = await runAuto(t.d)
  ok('επεξεργάζεται όλους τους επιλεγμένους', s.users === 3 && t.picked.join() === 'u1,u2,u3')
  ok('σταματά όταν η βάση δεν δίνει άλλον', s.stop === 'done')
  ok('κενό ανάμεσα σε δύο χρήστες', t.sleeps.filter(ms => ms === AUTO_USER_GAP_MS).length === 2)
  ok('το κλειδί διαβάζεται ΜΟΝΟ για τον επιλεγμένο', t.credReads.join() === 'u1,u2,u3')
  ok('μία γραμμή αρχείου ανά εκτέλεση, πλήθος και κωδικός', t.logs.length === 1 && t.logs[0].users === 3 && t.logs[0].stop === 'done')
  // Δικό του ΑΦΜ: η RequestDocs φεύγει χωρίς entityVatNumber (§4.2).
  ok('δρόμος «Μόνος μου»: κανένα entityVatNumber', fake.requests.length > 0 && fake.requests.every(r => !('entityVatNumber' in r.query)))
  await fake.close()
}

// ── 2. 429: στάση όλης της εκτέλεσης, συνέχεια στην επόμενη ─────────────────
{
  const fake = await startFakeAade({ plan: { '': [{ status: 429, headers: { 'retry-after': '250' } }] } })
  const t = autoDeps(fake.url, ['u1', 'u2'])
  const s = await runAuto(t.d)
  ok('429 με Retry-After σταματά την εκτέλεση', s.stop === 'rate')
  ok('μετά το 429 δεν επιλέγεται κανείς άλλος', t.picked.join() === 'u1')
  ok('μετά το 429 κανένα δεύτερο αίτημα', fake.requests.length === 1)
  ok('η ώρα συνέχισης βγαίνει από το Retry-After', s.retryAt === new Date(Date.parse('2026-12-11T02:05:00Z') + 250_000).toISOString())
  ok('το 429 δεν σβήνει το κλειδί', t.dropped.length === 0)
  ok('το αρχείο γράφει «rate»', t.logs[0]?.stop === 'rate')
  await fake.close()
}

// ── 3. Στάδιακα: από τον τελευταίο ΜΑΡΚ, με το σημείο συνέχισης ──────────────
{
  const fake = await startFakeAade()
  const stores = {
    u1: ownStore({ afm: '099000013', lastMark: '400001000000050' }),
    u2: ownStore({ afm: '099000013', lastMark: '400001000000050', resume: { partitionKey: 'P-1', rowKey: 'R-9', fromMark: '400001000000050', maxMark: '400001000000060', dateTo: '2026-12-10' } }),
  }
  const t = autoDeps(fake.url, ['u1', 'u2'], { stores })
  await runAuto(t.d)
  const [r1, r2] = fake.requests
  ok('ζητά μόνο μετά τον τελευταίο ΜΑΡΚ', r1?.query.mark === '400001000000050')
  ok('συνεχίζει με το continuationToken της προηγούμενης', r2?.query.nextPartitionKey === 'P-1' && r2?.query.nextRowKey === 'R-9' && r2?.query.mark === '400001000000050')
  ok('το παγωμένο dateTo της συνέχισης μένει', r2?.query.dateTo === '10/12/2026')
  await fake.close()
}

// ── 4. Σελιδοποίηση με όριο σελίδων ανά χρήστη ──────────────────────────────
{
  const many = Array.from({ length: AUTO_MAX_PAGES + 3 }, () => 'page1.xml')
  const fake = await startFakeAade({ plan: { '': many } })
  const t = autoDeps(fake.url, ['u1'])
  const s = await runAuto(t.d)
  ok(`το πολύ ${AUTO_MAX_PAGES} σελίδες ανά χρήστη (κάτω από τα ~16 αιτήματα / 5′ της ΑΑΔΕ)`, fake.requests.length === AUTO_MAX_PAGES)
  ok('οι υπόλοιπες σελίδες συνεχίζουν με σημείο συνέχισης', t.stores.u1.seen.resume !== null)
  ok('μερική άντληση δεν είναι σφάλμα', s.failed === 0)
  ok(`${AUTO_MAX_PAGES} < 16`, AUTO_MAX_PAGES < 16)
  await fake.close()
}

// ── 5. 401 / 403 κενό: το κλειδί σβήνεται, οι άλλοι συνεχίζουν ───────────────
{
  const fake = await startFakeAade({ plan: { '': [403] } })
  const t = autoDeps(fake.url, ['u1', 'u2'])
  const s = await runAuto(t.d)
  ok('403 κενό: σβήνεται το κλειδί του χρήστη', t.dropped.join() === 'u1')
  ok('μετρά ως απορριφθέν κλειδί', s.rejected === 1)
  ok('οι υπόλοιποι συνεχίζουν', t.picked.join() === 'u1,u2' && s.stop === 'done')
  await fake.close()
}
{
  const fake = await startFakeAade()
  const t = autoDeps(fake.url, ['u1'], { creds: { u1: { aadeUserId: 'someone-else', key: FAKE_KEY } } })
  const s = await runAuto(t.d)
  ok('401: σβήνεται το κλειδί', t.dropped.join() === 'u1' && s.rejected === 1)
  await fake.close()
}

// ── 6. 105: η ΑΑΔΕ αρνείται το ΑΦΜ ─────────────────────────────────────────
{
  const fake = await startFakeAade({ plan: { '': ['live-not-authorized.xml'] } })
  const t = autoDeps(fake.url, ['u1', 'u2'])
  const s = await runAuto(t.d)
  ok('105: μετρά ως άρνηση ΑΦΜ, όχι ως κλειδί', s.refused === 1 && s.rejected === 0 && t.dropped.length === 0)
  ok('105: οι υπόλοιποι συνεχίζουν', t.picked.join() === 'u1,u2')
  await fake.close()
}

// ── 7. Χωρίς κλειδί, χρόνος που τελειώνει, σφάλμα βάσης ───────────────────────
{
  const fake = await startFakeAade()
  const t = autoDeps(fake.url, ['u1', 'u2'], { creds: { u1: null } })
  const s = await runAuto(t.d)
  ok('χωρίς φυλαγμένο κλειδί: προσπερνά χωρίς αίτημα', s.noKey === 1 && s.users === 1)
  await fake.close()
}
{
  const fake = await startFakeAade()
  const t = autoDeps(fake.url, ['u1'], { deadline: Date.now() + AUTO_MIN_LEFT_MS - 1 })
  const s = await runAuto(t.d)
  ok('λίγος χρόνος: δεν επιλέγει χρήστη που δεν θα προλάβει', s.stop === 'budget' && t.picked.length === 0)
  await fake.close()
}
{
  const logs: string[] = []
  const s = await runAuto({
    pick: async () => { throw new Error('db_pick') }, creds: async () => null, run: async () => { throw new Error('x') },
    dropKey: async () => {}, log: async (_u, stop) => { logs.push(stop) }, sleep: async () => {}, now: () => Date.now(), deadline: Date.now() + 140_000,
  })
  ok('σφάλμα βάσης: στάση «error», γράφεται στο αρχείο', s.stop === 'error' && logs.join() === 'error')
}

// ── 8. Το αρχείο δεν κουβαλά περιεχόμενο ──────────────────────────────────
{
  const fake = await startFakeAade()
  const t = autoDeps(fake.url, ['u1'])
  const s = await runAuto(t.d)
  const flat = JSON.stringify({ s, logs: t.logs })
  ok('η σύνοψη έχει μόνο πλήθη και κωδικούς', !/099000013|ΔΕΗ|Θ 0101|fakeKey|fake-user/.test(flat))
  ok('η σύνοψη δεν έχει ούτε τα id των χρηστών', !flat.includes('u1'))
  await fake.close()
}

// ── 9. Το παράθυρο: 04:00–05:59 ώρα Αθήνας, χειμώνα και καλοκαίρι ────────────
ok('χειμώνας 02:03 UTC = 04:03 Αθήνα: μέσα', inAutoWindow(new Date('2026-12-11T02:03:00Z')))
ok('χειμώνας 01:53 UTC = 03:53 Αθήνα: έξω', !inAutoWindow(new Date('2026-12-11T01:53:00Z')))
ok('χειμώνας 03:53 UTC = 05:53 Αθήνα: μέσα', inAutoWindow(new Date('2026-12-11T03:53:00Z')))
ok('καλοκαίρι 01:03 UTC = 04:03 Αθήνα: μέσα', inAutoWindow(new Date('2026-07-01T01:03:00Z')))
ok('καλοκαίρι 03:03 UTC = 06:03 Αθήνα: έξω', !inAutoWindow(new Date('2026-07-01T03:03:00Z')))
ok('η ώρα Αθήνας', athensHour(new Date('2026-12-11T22:30:00Z')) === 0)

console.log(`mydataAuto: ${pass} ✓ · ${fail} ✗`)
if (fail) process.exit(1)
})()
