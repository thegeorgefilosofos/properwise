// npx tsx supabase/functions/_shared/mydataEngine.test.ts
//
// Ο ΚΙΝΗΤΗΡΑΣ ΑΠΕΝΑΝΤΙ ΣΤΟΝ ΨΕΥΤΙΚΟ ΔΙΑΚΟΜΙΣΤΗ ΤΗΣ ΑΑΔΕ.
//
// Η βάση εδώ είναι μνήμη που κρατά τους ίδιους κανόνες με τη μετανάστευση
// (μίσθωση, συναίνεση, μοναδικός ΜΑΡΚ ανά ΑΦΜ, ΜΑΡΚ που προχωρά μόνο στο τέλος
// των σελίδων). Τους ίδιους κανόνες τους ελέγχει πάνω σε πραγματικό Postgres το
// scripts/db/mydata-probe.sql. Ο διακομιστής είναι ο scripts/mydata-fake/server.mjs.
import { startFakeAade, FAKE_USER, FAKE_KEY } from '../../../scripts/mydata-fake/server.mjs'
import { runClient, clientCanFetch, CLIENT_RE, TRANSIENT, type Store, type Target, type IngestInput } from './mydataEngine.ts'
import type { ErrorCode, InvalidDoc } from './mydata.ts'
import { PROVIDERS } from '../../../lib/mydata/providers.ts'
import { readFileSync } from 'node:fs'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

const A = '099000013', B = '099000025', C = '099000037'

interface Consent { id: string; afm: string; live: boolean; lastMark: string; resume: Target['resume']; status: string; error: ErrorCode | null; added: number; more: boolean }

// Ε2: τα διαπιστευτήρια έρχονται από το σώμα της κλήσης του λογιστή, όχι από τη βάση.
const CREDS = { aadeUserId: FAKE_USER, key: FAKE_KEY }

// Ανά πελάτη (ιδιοκτήτης 24/11/2026): η μίσθωση ξέρει ΕΝΑΝ πελάτη και οι
// στόχοι είναι μόνο η άδειά του. Εδώ ο πελάτης έχει το id της άδειας του.
// `leaky`: βάση που (λάθος) δίνει κι άλλους· ο κινητήρας πρέπει να αρνηθεί.
function memoryStore(consents: Consent[], opts: { killAfterPages?: Record<string, number>; leaky?: boolean; own?: boolean } = {}) {
  const docs = new Map<string, { afm: string; mark: string; status: string; gross: number; credit: boolean }>()
  let lease: string | null = null
  const pagesSeen: Record<string, number> = {}
  const log: string[] = []
  const quarantine: InvalidDoc[] = []
  const ingests: IngestInput[] = []
  const actors: (string | null)[] = []
  const clients: string[] = []
  let client: string | null = null
  let ended: { error: ErrorCode | null; added: number } | null = null
  const store: Store = {
    async begin(_a: string, clientId: string, actor: string) {
      actors.push(actor)
      clients.push(clientId)
      if (lease) return { ok: false, reason: 'busy' }
      lease = `L${Math.random()}`
      client = clientId
      return { ok: true, lease }
    },
    async targets(_a, l) {
      if (l !== lease) return []
      return consents.filter(c => c.live && (opts.leaky || c.id === client)).map(c => ({ consentId: c.id, afm: c.afm, windowFrom: '2025-01-01', lastMark: c.lastMark, resume: c.resume, ...(opts.own ? { own: true } : {}) }))
    },
    async consentLive(id, l) {
      const c = consents.find(x => x.id === id)!
      const kill = opts.killAfterPages?.[id]
      if (kill !== undefined && (pagesSeen[id] ?? 0) >= kill) c.live = false
      return l === lease && c.live
    },
    async ingest(i: IngestInput) {
      const c = consents.find(x => x.id === i.consentId)!
      if (i.lease !== lease || !c.live) return { ok: false, added: 0 }
      pagesSeen[c.id] = (pagesSeen[c.id] ?? 0) + 1
      ingests.push(i)
      quarantine.push(...(i.quarantine ?? []))
      let added = 0
      for (const d of i.docs) {
        const k = `${c.afm}:${d.mark}`
        if (docs.has(k)) continue
        docs.set(k, { afm: c.afm, mark: d.mark, status: d.cancelled ? 'cancelled' : 'pending', gross: d.gross_cents, credit: d.is_credit })
        if (!d.cancelled) added++
      }
      for (const x of i.cancels) { const d = docs.get(`${c.afm}:${x.invoice_mark}`); if (d) d.status = 'cancelled' }
      // Ιδιο με τη βάση: greatest(last_mark, p_max_mark). Το null δεν προχωρά.
      if (i.done) { if (i.maxMark !== null && BigInt(i.maxMark) > BigInt(c.lastMark)) c.lastMark = i.maxMark; c.resume = null } else c.resume = i.resume
      return { ok: true, added }
    },
    async clientDone(l, id, error, added, more) {
      const c = consents.find(x => x.id === id)!
      c.status = error ? (error === 'forbidden' ? 'forbidden' : 'error') : 'ok'
      c.error = error; c.added = added; c.more = more
      log.push(`${id}:${error ?? 'ok'}`)
    },
    async end(_a, l, error, added) { if (l === lease) { lease = null; ended = { error, added } } },
  }
  return { store, docs, log, quarantine, ingests, actors, clients, get ended() { return ended }, holdLease: () => { lease = 'other' } }
}

const consent = (id: string, afm: string): Consent => ({ id, afm, live: true, lastMark: '0', resume: null, status: 'new', error: null, added: 0, more: false })

const sleeps: number[] = []
const deps = (url: string, store: Store, extra: Partial<Parameters<typeof runClient>[0]> = {}) => ({
  store, base: url, now: () => new Date('2026-11-23T10:00:00Z'),
  fetch: (u: string, init: { headers: Record<string, string> }) => fetch(u, { headers: init.headers }),
  sleep: async (ms: number) => { sleeps.push(ms) },
  deadline: Date.now() + 60_000, rand: () => 0,
  ...extra,
})

// tsx τρέχει τις σουίτες ως CommonJS: χωρίς await στην κορυφή.
void (async () => {
  const fake = await startFakeAade()
  try {
    // ── 1. Πλήρης πρώτος συγχρονισμός: δύο σελίδες, ακύρωση, πιστωτικό ────────
    {
      const c1 = consent('a', A)
      const m = memoryStore([c1])
      const r = await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('1: το τρέξιμο τελειώνει χωρίς σφάλμα', r.ok && r.failed === 0)
      ok('1: τρία νέα (101, 102, 110)· το ακυρωμένο 111 δεν μετρά', r.added === 3)
      ok('1: ο 102 ακυρώθηκε στη σελίδα 2', m.docs.get(`${A}:400001000000102`)?.status === 'cancelled')
      ok('1: το 111 μπήκε ως ακυρωμένο, όχι ως εκκρεμές', m.docs.get(`${A}:400001000000111`)?.status === 'cancelled')
      ok('1: πιστωτικό με θετικό ποσό και σημαία', m.docs.get(`${A}:400001000000110`)?.credit === true && m.docs.get(`${A}:400001000000110`)?.gross === 1240)
      ok('1: αυτοτιμολόγηση και τίτλος κτήσης δεν μπαίνουν', !m.docs.has(`${A}:400001000000112`) && !m.docs.has(`${A}:400001000000113`))
      ok('1: ο ΜΑΡΚ προχωρά στον μεγαλύτερο, μαζί με τον ΜΑΡΚ ακύρωσης', c1.lastMark === '400001000000191' && c1.resume === null)
      ok('1: η μίσθωση απελευθερώνεται', m.ended !== null && m.ended.error === null)
      const req = fake.requests.filter(x => x.query.entityVatNumber === A)
      ok('1: δύο αιτήματα για τον πελάτη', req.length === 2)
      ok('1: entityVatNumber = ΑΦΜ πελάτη, mark=0 στην πρώτη', req[0].query.mark === '0' && req[0].user === FAKE_USER)
      ok('1: η δεύτερη σελίδα με τον ΙΔΙΟ mark και τη συνέχεια', req[1].query.mark === '0' && req[1].query.nextPartitionKey === '099000013-2026-11')
      ok('1: dateFrom/dateTo dd/MM/yyyy', req[0].query.dateFrom === '01/01/2025' && req[0].query.dateTo === '23/11/2026')
      ok('1: κανένα κλειδί στο αποτέλεσμα', !JSON.stringify(r).includes(FAKE_KEY))
    }

    // ── 2. Δεύτερο τρέξιμο: μόνο μετά τον τελευταίο ΜΑΡΚ, κανένα διπλότυπο ───
    {
      const cA = consent('a', A)
      const m = memoryStore([cA])
      await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('2: ο ΜΑΡΚ μετά το πρώτο τρέξιμο είναι ο ΜΑΡΚ ακύρωσης 191', cA.lastMark === '400001000000191')
      const before = fake.requests.length
      const r2 = await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('2: κανένα νέο', r2.added === 0 && r2.ok)
      ok('2: το αίτημα ζητά μετά τον τελευταίο ΜΑΡΚ', fake.requests[before].query.mark === '400001000000191')
      ok('2: τα παραστατικά μένουν τέσσερα (101, 102, 110, 111), χωρίς διπλά', m.docs.size === 4)
    }

    // ── 3. 403 για τον Β: μένει στον Β· ο Α φέρνει κανονικά στο δικό του πάτημα ─
    {
      const cB = consent('b', B), cA = consent('a', A)
      const m = memoryStore([cB, cA])
      const r = await runClient(deps(fake.url, m.store), 'acc1', 'b', CREDS, 'acc1')
      ok('3: ο Β σε «forbidden» (TAXISnet)', cB.status === 'forbidden' && cB.error === 'forbidden')
      ok('3: το τρέξιμο του Β δεν άγγιξε τον Α', cA.status === 'new')
      ok('3: το τρέξιμο δεν θεωρείται αποτυχία του λογιστή', r.ok && r.failed === 1)
      ok('3: κανένα σφάλμα σύνδεσης', m.ended?.error === null)
      await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('3: ο Α συγχρονίστηκε κανονικά στο δικό του πάτημα', cA.status === 'ok' && cA.added === 3)
    }

    // ── 4. 401: το κλειδί δεν ισχύει ──────────────────────────────────────
    {
      const cA = consent('a', A), cC = consent('c', C)
      const m = memoryStore([cA, cC])
      const r = await runClient(deps(fake.url, m.store), 'acc1', 'a', { aadeUserId: FAKE_USER, key: 'wrongKey1234567890' }, 'acc1')
      ok('4: αποτυχία με «auth»', !r.ok && r.reason === 'auth')
      ok('4: ο άλλος πελάτης δεν ζητήθηκε καν', cC.status === 'new')
      ok('4: η κατάσταση γράφεται στον λογιστή', m.ended?.error === 'auth')
    }

    // ── 5. Χωρίς κλειδί ──────────────────────────────────────────────────────
    {
      const m = memoryStore([consent('a', A)])
      const before = fake.requests.length
      const r = await runClient(deps(fake.url, m.store), 'acc1', 'a', null, 'acc1')
      ok('5: χωρίς κλειδί δεν φεύγει αίτημα', !r.ok && r.reason === 'no_key' && fake.requests.length === before)
      ok('5 Ε2: χωρίς κλειδί δεν ανοίγει καν μίσθωση', m.actors.length === 0)
      const bad = await runClient(deps(fake.url, m.store), 'acc1', 'a', { aadeUserId: FAKE_USER, key: 'κλειδί με κενά' }, 'acc1')
      ok('5 Ε2: κλειδί με λάθος μορφή δεν φεύγει', !bad.ok && bad.reason === 'no_key' && fake.requests.length === before)
      // Ε2: κανένα τρέξιμο χωρίς τον λογιστή που το ξεκίνησε (καμία νυχτερινή, καμία επανάληψη).
      const nobody = await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, '')
      ok('5 Ε2: χωρίς πρόσωπο δεν τρέχει τίποτα', !nobody.ok && nobody.reason === 'no_actor' && fake.requests.length === before)
    }

    // ── 6. 429 με Retry-After και μετά επιτυχία ────────────────────────────
    {
      const f = await startFakeAade({ plan: { [C]: [{ status: 429, headers: { 'retry-after': '2' } }, 'empty.xml'] } })
      sleeps.length = 0
      const cC = consent('c', C)
      const m = memoryStore([cC])
      const r = await runClient(deps(f.url, m.store), 'acc1', 'c', CREDS, 'acc1')
      ok('6: μετά το 429 πετυχαίνει', r.ok && cC.status === 'ok')
      ok('6: τηρεί το Retry-After (2 δευτ.)', sleeps.includes(2000))
      await f.close()
    }

    // ── 7. 5xx τρεις φορές: σφάλμα διακομιστή μόνο για τον C ─────────────────
    {
      const f = await startFakeAade({ plan: { [C]: [503, 502, 500] } })
      const cC = consent('c', C), cA = consent('a', A)
      const m = memoryStore([cC, cA])
      const r = await runClient(deps(f.url, m.store), 'acc1', 'c', CREDS, 'acc1')
      ok('7: ο C σε «server» μετά από τρεις προσπάθειες', cC.error === 'server' && f.requests.filter(x => x.query.entityVatNumber === C).length === 3)
      ok('7: ο Α δεν ζητήθηκε', cA.status === 'new' && f.requests.every(x => x.query.entityVatNumber === C))
      ok('7: παροδικό σφάλμα: ο λογιστής ξαναπατά', TRANSIENT.has('server') && !TRANSIENT.has('forbidden') && !TRANSIENT.has('auth'))
      ok('7: ο ΜΑΡΚ του C δεν προχώρησε', cC.lastMark === '0')
      ok('7: το κλειδί δεν θεωρείται χαλασμένο', r.ok)
      await f.close()
    }

    // ── 8. 200 με κενό σώμα: δεν είναι «κανένα παραστατικό» ─────────────────
    {
      const f = await startFakeAade({ plan: { [C]: [{ status: 200, body: '' }, { status: 200, body: '' }, { status: 200, body: '' }] } })
      const cC = consent('c', C)
      const m = memoryStore([cC])
      await runClient(deps(f.url, m.store), 'acc1', 'c', CREDS, 'acc1')
      ok('8: κενό σώμα: «empty», ο ΜΑΡΚ μένει', cC.error === 'empty' && cC.lastMark === '0')
      await f.close()
    }

    // ── 9. Ανάκληση στη μέση: η δεύτερη σελίδα δεν ζητείται ποτέ ────────────
    {
      const cA = consent('a', A)
      const m = memoryStore([cA], { killAfterPages: { a: 1 } })
      const before = fake.requests.length
      await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('9: μόνο η πρώτη σελίδα ζητήθηκε', fake.requests.length - before === 1)
      ok('9: ο ΜΑΡΚ δεν προχώρησε (δεν τελείωσαν οι σελίδες)', cA.lastMark === '0')
      ok('9: σημειώνεται ότι η σύνδεση δεν ισχύει', cA.error === 'not_linked')
    }

    // ── 10. Όριο χρόνου μετά την πρώτη σελίδα: συνέχεια από το σημείο διακοπής ─
    {
      const cA = consent('a', A)
      const m = memoryStore([cA])
      let calls = 0
      const tight = deps(fake.url, m.store, {
        fetch: async (u: string, init: { headers: Record<string, string> }) => { calls++; return fetch(u, { headers: init.headers }) },
      })
      // Η προθεσμία λήγει μόλις τελειώσει η πρώτη σελίδα.
      const realIngest = m.store.ingest.bind(m.store)
      let first = true
      m.store.ingest = async (i) => { const r = await realIngest(i); if (first) { first = false; tight.deadline = Date.now() } return r }
      const r = await runClient(tight, 'acc1', 'a', CREDS, 'acc1')
      ok('10: σταματά πριν το όριο, με «partial»', r.partial && calls === 1)
      ok('10: κρατά το σημείο συνέχισης', cA.resume?.partitionKey === '099000013-2026-11' && cA.resume?.fromMark === '0')
      ok('10: σημειώνει ότι υπάρχει κι άλλο', cA.more === true)
      const before = fake.requests.length
      const r2 = await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('10: το επόμενο τρέξιμο ξεκινά από τη σελίδα 2', fake.requests[before].query.nextPartitionKey === '099000013-2026-11' && fake.requests[before].query.mark === '0')
      ok('10: και ολοκληρώνει', r2.ok && cA.resume === null && cA.lastMark === '400001000000191')
    }

    // ── 11. Δεύτερο τρέξιμο ενώ τρέχει το πρώτο ────────────────────────────
    {
      const m = memoryStore([consent('a', A)])
      m.holdLease()
      const before = fake.requests.length
      const r = await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('11: «busy», κανένα αίτημα', !r.ok && r.reason === 'busy' && fake.requests.length === before)
    }

    // ── 12. Η ΑΑΔΕ άλλαξε το σχήμα: τίποτα δεν γράφεται, ειδοποίηση σε εμάς ──
    {
      const weird = '<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><invoicesDocV3/></RequestedDoc>'
      const f = await startFakeAade({ plan: { [C]: [weird] } })
      const alerts: string[] = []
      const cC = consent('c', C)
      const m = memoryStore([cC])
      await runClient(deps(f.url, m.store, { alert: (code: string) => alerts.push(code) }), 'acc1', 'c', CREDS, 'acc1')
      ok('12: ειδοποίηση «unknown_element»', alerts.length === 1 && alerts[0] === 'unknown_element')
      ok('12: σφάλμα «parse», τίποτα δεν γράφτηκε', cC.error === 'parse' && m.docs.size === 0)
      await f.close()
    }

    // ── 13. Η απάντηση σφάλματος της ΑΑΔΕ (ResponseDoc) ─────────────────────
    {
      const f = await startFakeAade({ plan: { [C]: ['response-error.xml'] } })
      const alerts: string[] = []
      const cC = consent('c', C)
      const m = memoryStore([cC])
      await runClient(deps(f.url, m.store, { alert: (code: string) => alerts.push(code) }), 'acc1', 'c', CREDS, 'acc1')
      ok('13: ResponseDoc: «aade_error», όχι ειδοποίηση σχήματος', cC.error === 'aade_error' && alerts.length === 0)
      await f.close()
    }

    // ── 16. Ακυρα παραστατικά: καραντίνα, ο ΜΑΡΚ σταματά πριν από αυτά ─────
    {
      const inv = (mark: string, type: string, gross: string) => `<invoice><mark>${mark}</mark>` +
        `<issuer><vatNumber>099000049</vatNumber><country>GR</country><branch>0</branch></issuer>` +
        `<counterpart><vatNumber>${C}</vatNumber><country>GR</country><branch>0</branch></counterpart>` +
        `<invoiceHeader><series>Α</series><aa>${mark.slice(-3)}</aa><issueDate>2026-11-10</issueDate><invoiceType>${type}</invoiceType><currency>EUR</currency></invoiceHeader>` +
        `<invoiceSummary><totalNetValue>10.00</totalNetValue><totalVatAmount>2.40</totalVatAmount><totalWithheldAmount>0.00</totalWithheldAmount>` +
        `<totalFeesAmount>0.00</totalFeesAmount><totalStampDutyAmount>0.00</totalStampDutyAmount><totalOtherTaxesAmount>0.00</totalOtherTaxesAmount>` +
        `<totalDeductionsAmount>0.00</totalDeductionsAmount><totalGrossValue>${gross}</totalGrossValue></invoiceSummary></invoice>`
      const page = (body: string) => `<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0"><invoicesDoc>${body}</invoicesDoc></RequestedDoc>`
      const f = await startFakeAade({ plan: { [C]: [page(inv('100', '1.7', '12.40') + inv('101', '2.1', '-5.00') + inv('102', '2.1', '12.40'))] } })
      const alerts: string[] = []
      const cC = consent('c', C)
      const m = memoryStore([cC])
      const r = await runClient(deps(f.url, m.store, { alert: (code: string) => alerts.push(code) }), 'acc1', 'c', CREDS, 'acc1')
      ok('16 H1: το 102 γράφεται', m.docs.has(`${C}:102`) && m.docs.size === 1)
      ok('16 H1: τα 100 και 101 μπαίνουν σε καραντίνα, δεν χάνονται', m.quarantine.map(q => q.mark).join(',') === '100,101')
      ok('16 H1: η αιτία είναι κωδικός', m.quarantine.every(q => /^[a-z_]{1,40}$/.test(q.reason)) && m.quarantine[0]?.reason === 'invoice_type')
      ok('16 H1: ο ΜΑΡΚ σταματά πριν από το πρώτο άκυρο (99), όχι στο 102', cC.lastMark === '99')
      ok('16 H1: η κατάσταση ΔΕΝ είναι OK', cC.status === 'error' && cC.error === 'quarantine' && r.failed === 1)
      ok('16 H1: ειδοποίηση σε εμάς μόνο με κωδικό', alerts.length === 1 && alerts[0] === 'invalid_invoice')
      await f.close()

      // Ακυρο χωρίς αναγνώσιμο ΜΑΡΚ: ο ΜΑΡΚ δεν προχωρά καθόλου.
      const f2 = await startFakeAade({ plan: { [C]: [page(inv('abc', '2.1', '12.40') + inv('202', '2.1', '12.40'))] } })
      const c2 = consent('c', C)
      const m2 = memoryStore([c2])
      await runClient(deps(f2.url, m2.store), 'acc1', 'c', CREDS, 'acc1')
      ok('16 H1: άκυρο χωρίς ΜΑΡΚ: καραντίνα με null', m2.quarantine.length === 1 && m2.quarantine[0]?.mark === null)
      ok('16 H1: άκυρο χωρίς ΜΑΡΚ: ο ΜΑΡΚ μένει 0', c2.lastMark === '0' && c2.error === 'quarantine')
      await f2.close()
    }

    // ── 17. Το dateTo παγώνει μέσα στο σημείο συνέχισης ──────────────────────
    {
      const cA = consent('a', A)
      cA.resume = { partitionKey: '099000013-2026-11', rowKey: '400001000000102', fromMark: '0', maxMark: '400001000000101', dateTo: '2026-11-20' }
      const m = memoryStore([cA])
      const before = fake.requests.length
      await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('17 H4: η συνέχεια στέλνει το dateTo του ερωτήματος που τη γέννησε', fake.requests[before].query.dateTo === '20/11/2026')
      const cB = consent('a', A)
      const m2 = memoryStore([cB])
      const tight = deps(fake.url, m2.store)
      const realIngest = m2.store.ingest.bind(m2.store)
      m2.store.ingest = async (i) => { const r = await realIngest(i); tight.deadline = Date.now(); return r }
      await runClient(tight, 'acc1', 'a', CREDS, 'acc1')
      ok('17 H4: το σημείο συνέχισης κρατά το dateTo', cB.resume?.dateTo === '2026-11-23')
    }

    // ── 17β. Συνέχεια που κράτησε πάνω από ένα τρέξιμο: δεύτερο πέρασμα με ταβάνι ─
    // Το dateTo της συνέχισης είναι παγωμένο (17). Οσο κρατά η συνέχεια, ένα
    // παραστατικό με ΗΜΕΡΟΜΗΝΙΑ ΕΚΔΟΣΗΣ μετά το παγωμένο dateTo (εδώ 24/11)
    // παίρνει ΜΑΡΚ (250) μικρότερο από ένα παραστατικό της 23/11 που διαβιβάστηκε
    // αργότερα (300). Το ερώτημα δεν το επιστρέφει ποτέ και, αν ο ΜΑΡΚ πάει στο
    // 300, δεν ξαναζητείται ποτέ: χάνεται σιωπηλά. Η διόρθωση: πριν προχωρήσει ο
    // ΜΑΡΚ, ένα δεύτερο πέρασμα από τον ίδιο ΜΑΡΚ με `maxMark` = 300 και σημερινό
    // dateTo. Κανένα νέο παραστατικό δεν μπαίνει κάτω από το 300 (ο ΜΑΡΚ δίνεται
    // αύξων στη διαβίβαση), άρα το δεύτερο πέρασμα είναι σταθερό σύνολο.
    {
      const invAt = (mark: string, date: string) => `<invoice><mark>${mark}</mark>` +
        `<issuer><vatNumber>099000049</vatNumber><country>GR</country><branch>0</branch></issuer>` +
        `<counterpart><vatNumber>${C}</vatNumber><country>GR</country><branch>0</branch></counterpart>` +
        `<invoiceHeader><series>Α</series><aa>${mark}</aa><issueDate>${date}</issueDate><invoiceType>2.1</invoiceType><currency>EUR</currency></invoiceHeader>` +
        `<invoiceSummary><totalNetValue>10.00</totalNetValue><totalVatAmount>2.40</totalVatAmount><totalWithheldAmount>0.00</totalWithheldAmount>` +
        `<totalFeesAmount>0.00</totalFeesAmount><totalStampDutyAmount>0.00</totalStampDutyAmount><totalOtherTaxesAmount>0.00</totalOtherTaxesAmount>` +
        `<totalDeductionsAmount>0.00</totalDeductionsAmount><totalGrossValue>12.40</totalGrossValue></invoiceSummary></invoice>`
      const tok = '<continuationToken><nextPartitionKey>P</nextPartitionKey><nextRowKey>R</nextRowKey></continuationToken>'
      const pageOf = (body: string, more = false) => `<RequestedDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0">${more ? tok : ''}<invoicesDoc>${body}</invoicesDoc></RequestedDoc>`
      const day1 = () => new Date('2026-11-23T10:00:00Z'), day2 = () => new Date('2026-11-24T10:00:00Z')
      const f = await startFakeAade({ plan: { [C]: [
        pageOf(invAt('100', '2026-11-23'), true),          // μέρα 1: μία σελίδα και κόβεται
        pageOf(invAt('300', '2026-11-23')),                // μέρα 2: η συνέχεια τελειώνει
        pageOf(invAt('250', '2026-11-24') + invAt('300', '2026-11-23')), // το δεύτερο πέρασμα
      ] } })
      try {
        const cC = consent('c', C)
        const m = memoryStore([cC])
        await runClient(deps(f.url, m.store, { now: day1, maxPages: 1 }), 'acc1', 'c', CREDS, 'acc1')
        ok('17β: μέρα 1: έμεινε συνέχεια με dateTo 23/11', cC.resume?.dateTo === '2026-11-23' && cC.lastMark === '0')
        const r = await runClient(deps(f.url, m.store, { now: day2 }), 'acc1', 'c', CREDS, 'acc1')
        ok('17β: το 250 (έκδοση 24/11, ΜΑΡΚ κάτω από το 300) δεν χάνεται', m.docs.has(`${C}:250`))
        ok('17β: ο ΜΑΡΚ προχωρά στο 300 μόνο μετά το δεύτερο πέρασμα', cC.lastMark === '300' && cC.resume === null && r.ok && r.error === null)
        const v = f.requests[2]?.query
        ok('17β: το δεύτερο πέρασμα: ίδιος ΜΑΡΚ, maxMark 300, σημερινό dateTo, χωρίς συνέχεια',
          !!v && v.mark === '0' && v.maxMark === '300' && v.dateTo === '24/11/2026' && v.dateFrom === '01/01/2025' && !('nextPartitionKey' in v))
        ok('17β: κανένα διπλό (το 300 ήρθε δύο φορές)', m.docs.size === 3 && r.added === 2)
      } finally { await f.close() }

      // Ενα τρέξιμο, μία μέρα, χωρίς αποθηκευμένη συνέχεια: καμία επιπλέον κλήση.
      const g = await startFakeAade({ plan: { [C]: [pageOf(invAt('100', '2026-11-23'), true), pageOf(invAt('300', '2026-11-23'))] } })
      try {
        const cC = consent('c', C)
        const m = memoryStore([cC])
        await runClient(deps(g.url, m.store, { now: day1 }), 'acc1', 'c', CREDS, 'acc1')
        ok('17β: χωρίς συνέχεια από πριν: δύο αιτήματα, όχι τρία', g.requests.length === 2 && cC.lastMark === '300' && !('maxMark' in g.requests[1].query))
      } finally { await g.close() }

      // Το δεύτερο πέρασμα κόβεται: συνεχίζει με το ίδιο ταβάνι. Κι αν η ΑΑΔΕ
      // αγνοήσει το maxMark, ο ΜΑΡΚ δεν ξεπερνά το ταβάνι.
      const h = await startFakeAade({ plan: { [C]: [
        pageOf(invAt('250', '2026-11-24'), true),
        pageOf(invAt('300', '2026-11-23') + invAt('400', '2026-11-24')),
      ] } })
      try {
        const cC = consent('c', C)
        cC.resume = { partitionKey: '', rowKey: '', fromMark: '0', maxMark: '300', dateTo: '2026-11-24', capMark: null, block: false, verify: '300' }
        const m = memoryStore([cC])
        await runClient(deps(h.url, m.store, { now: day2, maxPages: 1 }), 'acc1', 'c', CREDS, 'acc1')
        const q0 = h.requests[0]?.query
        ok('17β: το δεύτερο πέρασμα από αποθηκευμένη κατάσταση: maxMark, χωρίς κενή συνέχεια', !!q0 && q0.maxMark === '300' && !('nextPartitionKey' in q0))
        ok('17β: κομμένο δεύτερο πέρασμα: κρατά το ταβάνι στη συνέχεια', cC.resume?.verify === '300' && cC.resume?.partitionKey === 'P' && cC.lastMark === '0')
        await runClient(deps(h.url, m.store, { now: day2 }), 'acc1', 'c', CREDS, 'acc1')
        const q1 = h.requests[1]?.query
        ok('17β: η συνέχεια του δεύτερου περάσματος κρατά maxMark', !!q1 && q1.maxMark === '300' && q1.nextPartitionKey === 'P')
        ok('17β: η ΑΑΔΕ αγνόησε το maxMark (400): ο ΜΑΡΚ μένει στο ταβάνι 300', cC.lastMark === '300' && cC.resume === null)
      } finally { await h.close() }
    }

    // ── 18. Ε2: τίποτα για αργότερα ─────────────────────────────────────────
    {
      const m = memoryStore([consent('a', A)])
      ok('18 Ε2: ο κινητήρας δεν προγραμματίζει τίποτα', !('defer' in m.store))
    }

    // ── 21. ΑΝΑ ΠΕΛΑΤΗ (ιδιοκτήτης 24/11/2026) ───────────────────────────────
    // «Όχι όλων των πελατών, ξεχωριστά του κάθε πελάτη.» Κάθε άντληση αφορά
    // ΕΝΑΝ χρήστη με άδεια, με entityVatNumber μόνο το δικό του ΑΦΜ.
    {
      const cA = consent('a', A), cC = consent('c', C), cX = consent('x', '099000049')
      const m = memoryStore([cA, cC, cX])
      const before = fake.requests.length
      const r = await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      const sent = fake.requests.slice(before)
      ok('21: η μίσθωση ζητήθηκε για τον πελάτη που διάλεξε ο λογιστής', m.clients.join(',') === 'a')
      ok('21: κάθε αίτημα με entityVatNumber μόνο το ΑΦΜ του', sent.length > 0 && sent.every(x => x.query.entityVatNumber === A))
      ok('21: οι άλλοι πελάτες δεν αγγίχτηκαν', cC.status === 'new' && cX.status === 'new' && r.clients === 1)
      ok('21: ό,τι γράφτηκε, γράφτηκε στην άδεια του', m.ingests.length > 0 && m.ingests.every(i => i.consentId === 'a'))
      ok('21: κάθε παραστατικό λέει στη βάση τον λήπτη του', m.ingests.flatMap(i => i.docs).every(d => d.recipient_afm === A))

      // Χωρίς πελάτη δεν ανοίγει καν μίσθωση.
      const m0 = memoryStore([consent('a', A)])
      const b0 = fake.requests.length
      const none = await runClient(deps(fake.url, m0.store), 'acc1', '', CREDS, 'acc1')
      ok('21: χωρίς πελάτη: «no_client», καμία μίσθωση, κανένα αίτημα', !none.ok && none.reason === 'no_client' && m0.actors.length === 0 && fake.requests.length === b0)

      // Πελάτης χωρίς ενεργή άδεια: η βάση δεν δίνει στόχο, τίποτα δεν ζητείται.
      const m1 = memoryStore([consent('a', A)])
      const b1 = fake.requests.length
      const gone = await runClient(deps(fake.url, m1.store), 'acc1', 'z', CREDS, 'acc1')
      ok('21: χωρίς άδεια: «no_consent», κανένα αίτημα', !gone.ok && gone.reason === 'no_consent' && fake.requests.length === b1 && m1.ended !== null)

      // Βάση που (λάθος) δίνει κι άλλους: ο κινητήρας αρνείται, τίποτα δεν ζητείται.
      const m2 = memoryStore([consent('a', A), consent('c', C)], { leaky: true })
      const b2 = fake.requests.length
      const leak = await runClient(deps(fake.url, m2.store), 'acc1', 'a', CREDS, 'acc1')
      ok('21: δύο στόχοι σε μία άντληση: άρνηση χωρίς αίτημα', !leak.ok && leak.reason === 'not_one_client' && fake.requests.length === b2 && m2.ingests.length === 0)
    }

    // ── 21β. Η ΠΥΛΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗΣ ΑΚΡΟΥ: ο πελάτης είναι δικός του, με άδεια και ΑΦΜ ─
    {
      const Q = '11111111-1111-4111-8111-111111111111', R = '22222222-2222-4222-8222-222222222222'
      const rows = [
        { ownerId: Q, consent: true, afmConfirmed: true, planOk: true },
        { ownerId: R, consent: false, afmConfirmed: true, planOk: true },
      ]
      ok('21β: πελάτης με άδεια και επιβεβαιωμένο ΑΦΜ: ναι', clientCanFetch(rows, Q))
      ok('21β: πελάτης χωρίς άδεια: όχι', !clientCanFetch(rows, R))
      ok('21β: πελάτης που δεν είναι του λογιστή: όχι', !clientCanFetch(rows, '33333333-3333-4333-8333-333333333333'))
      ok('21β: χωρίς επιβεβαιωμένο ΑΦΜ: όχι', !clientCanFetch([{ ownerId: Q, consent: true, afmConfirmed: false, planOk: true }], Q))
      // Το πακέτο του ΠΕΛΑΤΗ (ιδιοκτήτης 29/11/2026): κάτω από «Ιδιοκτήτης+» δεν φέρνει κανείς.
      ok('21β: πελάτης κάτω από «Ιδιοκτήτης+»: όχι', !clientCanFetch([{ ownerId: Q, consent: true, afmConfirmed: true, planOk: false }], Q))
      ok('21β: χωρίς απάντηση για το πακέτο: όχι', !clientCanFetch([{ ownerId: Q, consent: true, afmConfirmed: true }], Q))
      ok('21β: σκουπίδια αντί για λίστα: όχι', !clientCanFetch(null, Q) && !clientCanFetch('x', Q))
      ok('21β: το id του πελάτη είναι uuid', CLIENT_RE.test(Q) && !CLIENT_RE.test('') && !CLIENT_RE.test(`${Q},${R}`) && !CLIENT_RE.test('*'))
    }

    // ── 22. Παραστατικό με άλλο ΑΦΜ λήπτη: δεν γράφεται πουθενά ───────────────
    {
      const OTHER = '099000062'
      const page = readFileSync(new URL('./mydataFixtures/page1.xml', import.meta.url), 'utf8')
        .replace(/<continuationToken>[\s\S]*?<\/continuationToken>/, '')
      // Το πρώτο παραστατικό της σελίδας με λήπτη άλλον.
      const foreign = page.replace(/(<counterpart>\s*<vatNumber>)099000013(<\/vatNumber>)/, `$1${OTHER}$2`)
      ok('22: η σελίδα της δοκιμής έχει πράγματι λήπτη άλλον', foreign !== page)
      const f = await startFakeAade({ plan: { [A]: [foreign] } })
      try {
        const cA = consent('a', A)
        const m = memoryStore([cA])
        await runClient(deps(f.url, m.store), 'acc1', 'a', CREDS, 'acc1')
        const all = JSON.stringify(m.ingests)
        ok('22: το παραστατικό με άλλο λήπτη δεν φτάνει στη βάση', !all.includes(OTHER) && m.ingests.flatMap(i => i.docs).every(d => d.recipient_afm === A))
        ok('22: τα υπόλοιπα της σελίδας γράφονται', m.docs.size > 0)
      } finally { await f.close() }
    }

    // ── 19. Αρχείο πρόσβασης: ποιος ξεκίνησε, πόσα ήρθαν ανά σελίδα ─────────
    {
      const cA = consent('a', A)
      const m = memoryStore([cA])
      await runClient(deps(fake.url, m.store), 'acc1', 'a', CREDS, 'acc1')
      ok('19 M4: η μίσθωση ξέρει ποιος πάτησε «τώρα»', m.actors[0] === 'acc1')
      ok('19 M4: κάθε σελίδα λέει πόσα ήρθαν από την ΑΑΔΕ (2 και 5)', m.ingests.map(i => i.fetched).join(',') === '2,5')
      // Ε2: το κλειδί δεν φτάνει σε καμία κλήση της βάσης, ούτε στο αποτέλεσμα.
      const seen: string[] = []
      const m2 = memoryStore([consent('a', A)])
      const spy = new Proxy(m2.store, { get: (t, k) => { const v = (t as unknown as Record<string | symbol, unknown>)[k]; return typeof v === 'function' ? (...a: unknown[]) => { seen.push(JSON.stringify(a)); return (v as (...x: unknown[]) => unknown).apply(t, a) } : v } })
      const r3 = await runClient(deps(fake.url, spy), 'acc1', 'a', CREDS, 'acc1')
      ok('19 Ε2: κανένα όρισμα προς τη βάση δεν έχει το κλειδί', seen.length > 3 && !seen.some(x => x.includes(FAKE_KEY)))
      ok('19 Ε2: ούτε το αποτέλεσμα', !JSON.stringify(r3).includes(FAKE_KEY))
      ok('19 Ε2: ο κινητήρας δεν ρωτά τη βάση για κλειδί', !('credentials' in m2.store))
    }

    // ── 20. Α2: τρία επίπεδα πριν από τη βάση ───────────────────────────────
    // Το 101 έρχεται από πάροχο του μητρώου που ο πελάτης έχει επιβεβαιώσει,
    // το 102 από εκδότη της λίστας «δεν αφορά ακίνητα» (κανόνας της δοκιμής).
    // Το 110 (πιστωτικό) από άγνωστο εκδότη. Η βάση παίρνει ΜΟΝΟ τα δύο.
    {
      const POWER = { ...PROVIDERS.find(p => p.afm === '090000045')!, kinds: ['electricity' as const] }
      const DENY = '099000049'
      const page = readFileSync(new URL('./mydataFixtures/page1.xml', import.meta.url), 'utf8')
        .replace(/<continuationToken>[\s\S]*?<\/continuationToken>/, '')
        .replace('<vatNumber>099000037</vatNumber>', `<vatNumber>${POWER.afm}</vatNumber>`)
      const tiers = await startFakeAade({ plan: { [A]: [page] } })
      try {
        const cA = consent('a', A)
        const m = memoryStore([cA])
        const stats: Record<string, { n: number; avgCents: number; category?: string | null }> = { [POWER.afm]: { n: 2, avgCents: 11000 } }
        const asked: string[] = []
        m.store.providerStats = async (_l, id) => { asked.push(id); return stats }
        // Ο πάροχος με `checkedAt`, όπως θα είναι όταν τον ελέγξει άνθρωπος
        // (θωράκιση 24/11/2026). Το πραγματικό μητρώο: πιο κάτω, όλα για έλεγχο.
        const registry = (afm: string) => afm === POWER.afm ? { ...POWER, checkedAt: '2026-11-24' } : null
        const r = await runClient(deps(tiers.url, m.store, { classifyRules: { notProperty: new Set([DENY]), registry } }), 'acc1', 'a', CREDS, 'acc1')
        const docs = m.ingests.flatMap(i => i.docs)
        const auto = docs.find(d => d.mark === '400001000000101')
        ok('20: το τρέξιμο τελειώνει', r.ok)
        ok('20: το ιστορικό ζητήθηκε μία φορά για τον πελάτη', asked.length === 1 && asked[0] === 'a')
        ok('20: γνωστός και επιβεβαιωμένος πάροχος: αυτόματα', auto?.tier === 'auto')
        ok('20: η κατηγορία φτάνει στη βάση με ετικέτα και ομάδα της ταξινομίας', auto?.category === 'electricity' && auto?.category_label === 'Ρεύμα' && auto?.expense_group === 'fixed')
        ok('20: αυτόματα χωρίς λόγο ελέγχου', Array.isArray(auto?.reasons) && auto!.reasons.length === 0)
        ok('20: η απόρριψη δεν φτάνει στη βάση', !docs.some(d => d.mark === '400001000000102'))
        ok('20: μόνο το πλήθος της απόρριψης', m.ingests.reduce((s, i) => s + i.rejected, 0) === 1)
        ok('20: ο ΜΑΡΚ περνά και πάνω από την απόρριψη', BigInt(cA.lastMark) >= BigInt('400001000000102'))
        ok('20: κανένα όνομα ή ποσό της απόρριψης στη βάση', !JSON.stringify(m.ingests).includes(DENY))
      } finally { await tiers.close() }
      // Χωρίς `providerStats` (παλιά βάση): κανείς δεν είναι «γνωστός», όλα για έλεγχο.
      const again = await startFakeAade({ plan: { [A]: [page] } })
      try {
        const cA = consent('a', A)
        const m = memoryStore([cA])
        const kinded = (afm: string) => afm === POWER.afm ? POWER : null
        await runClient(deps(again.url, m.store, { classifyRules: { registry: kinded } }), 'acc1', 'a', CREDS, 'acc1')
        const d = m.ingests.flatMap(i => i.docs).find(x => x.mark === '400001000000101')
        ok('20: χωρίς ιστορικό: για έλεγχο ως νέος πάροχος', d?.tier === 'review' && d.reasons.includes('new_provider'))
        ok('20: η κατηγορία προσυμπληρωμένη και στον έλεγχο', d?.category === 'electricity')
      } finally { await again.close() }
      // Το πραγματικό μητρώο, με ιστορικό: ο πάροχος δεν έχει ελεγχθεί από άνθρωπο.
      const real = await startFakeAade({ plan: { [A]: [page.replace('<currency>EUR</currency>', '<currency>EUR</currency><correlatedInvoices>400001000000090</correlatedInvoices>')] } })
      try {
        const cA = consent('a', A)
        const m = memoryStore([cA])
        m.store.providerStats = async () => ({ [POWER.afm]: { n: 2, avgCents: 11000 } })
        await runClient(deps(real.url, m.store), 'acc1', 'a', CREDS, 'acc1')
        const d = m.ingests.flatMap(i => i.docs).find(x => x.mark === '400001000000101')
        ok('20: πάροχος χωρίς checkedAt: για έλεγχο ακόμη και με ιστορικό', d?.tier === 'review' && d.reasons.includes('provider_unchecked'))
        ok('20: ο ΜΑΡΚ του συσχετιζόμενου φτάνει στη βάση', d?.correlated_mark === '400001000000090')
        // Πάροχοι 24/11/2026: το πραγματικό μητρώο δεν δηλώνει είδος (`kinds: []`),
        // οπότε καμία κατηγορία και καμία ετικέτα δεν μπαίνει από το μητρώο.
        ok('20: χωρίς δηλωμένο είδος, καμία ετικέτα κατηγορίας από το μητρώο', d?.category_label === null && d.reasons.includes('provider_kind'))
      } finally { await real.close() }
    }

    // ── 21. Ο ιδιοκτήτης με το δικό του κλειδί (7/12/2026) ──────────────────
    // Χωρίς entityVatNumber η ΑΑΔΕ απαντά για το ΑΦΜ της εγγραφής. Ο κινητήρας
    // κρατά μόνο όσα έχουν λήπτη το ΑΦΜ της άδειας, όπως και μέσω λογιστή.
    {
      const own = await startFakeAade({ plan: { '': ['page1.xml', 'page2.xml'] } })
      try {
        const cO = consent('o', A)
        const m = memoryStore([cO], { own: true })
        const r = await runClient(deps(own.url, m.store), 'me', 'o', CREDS, 'me')
        ok('21: τελειώνει χωρίς σφάλμα', r.ok && r.failed === 0)
        ok('21: κανένα αίτημα με entityVatNumber', own.requests.length >= 2 && own.requests.every(x => !('entityVatNumber' in x.query)))
        ok('21: τα ίδια νέα με τη διαδρομή του λογιστή', r.added === 3)
        ok('21: ο ΜΑΡΚ προχωρά', cO.lastMark === '400001000000191')
      } finally { await own.close() }
    }

    // ── 22. Ζωντανή δοκιμή στο mydataapidev.aade.gr (8/12/2026) ─────────────
    // Ο ψεύτικος διακομιστής κάνει ό,τι είδαμε στο δοκιμαστικό της ΑΑΔΕ: τυλίγει
    // σε <string> όταν του ζητούν XML, 403 με κενό σώμα για λάθος κλειδί, 429 με
    // Retry-After σε εκατοντάδες δευτερόλεπτα.
    {
      const live = await startFakeAade({ plan: { '': ['page1.xml', 'page2.xml'] } })
      try {
        const cO = consent('o', A)
        const m = memoryStore([cO], { own: true })
        const r = await runClient(deps(live.url, m.store), 'me', 'o', CREDS, 'me')
        ok('22: χωρίς Accept για XML: σκέτο XML, τρία νέα', r.ok && r.added === 3 && live.requests.every(x => !/xml/i.test(x.accept ?? '')))
        ok('22: η ΑΑΔΕ δέχτηκε το κλειδί (keyAccepted)', r.keyAccepted === true)
      } finally { await live.close() }

      const wrapped = await startFakeAade({ wrap: true, plan: { '': ['page1.xml', 'page2.xml'] } })
      try {
        const cO = consent('o', A)
        const m = memoryStore([cO], { own: true })
        const r = await runClient(deps(wrapped.url, m.store), 'me', 'o', CREDS, 'me')
        ok('22: τυλιγμένη απάντηση <string>: διαβάζεται, τρία νέα', r.ok && r.added === 3 && cO.error === null)
      } finally { await wrapped.close() }

      {
        const cO = consent('o', A)
        const m = memoryStore([cO], { own: true })
        const r = await runClient(deps(fake.url, m.store), 'me', 'o', { aadeUserId: FAKE_USER, key: 'wrongKeyButRightUser1' }, 'me')
        ok('22: λάθος κλειδί σε σωστό χρήστη (403 κενό): «auth», όχι «forbidden»', !r.ok && r.reason === 'auth' && cO.status !== 'forbidden')
        ok('22: λάθος κλειδί: η ΑΑΔΕ ΔΕΝ το δέχτηκε', r.keyAccepted !== true)
      }

      const slow = await startFakeAade({ plan: { '': [{ status: 429, body: '{ "statusCode": 429 }', headers: { 'retry-after': '200', 'content-type': 'application/json' } }, 'empty.xml'] } })
      try {
        sleeps.length = 0
        const cO = consent('o', A)
        const m = memoryStore([cO], { own: true })
        // Το όριο της συνάρτησης άκρου (140″), όχι το σύντομο των άλλων δοκιμών.
        const r = await runClient(deps(slow.url, m.store, { deadline: Date.now() + 140_000 }), 'me', 'o', CREDS, 'me')
        ok('22: 429 με Retry-After 200″: καμία αναμονή μέσα στη συνάρτηση', sleeps.every(s => s < 10_000) && slow.requests.length === 1)
        ok('22: 429: ο πελάτης σε «rate» και η ώρα που ξαναδοκιμάζει', cO.error === 'rate' && r.error === 'rate' && r.retryAt === new Date(Date.parse('2026-11-23T10:00:00Z') + 200_000).toISOString())
        ok('22: 429: δεν ξέρουμε αν το κλειδί ισχύει', r.keyAccepted !== true)
      } finally { await slow.close() }
    }

    // ── 23. Η ΑΑΔΕ κρέμεται: κανένα αίτημα δεν ξεπερνά το όριο της συνάρτησης ──
    // Το όριο ανά αίτημα (25″) επί τρεις προσπάθειες ξεπερνούσε το υπόλοιπο του
    // χρόνου: η συνάρτηση άκρου κοβόταν στα 150″ πριν γράψει την κατάσταση και
    // η μίσθωση έμενε πιασμένη. Το αίτημα κόβεται στο υπόλοιπο, όχι στα 25″.
    {
      const cO = consent('o', A)
      const m = memoryStore([cO], { own: true })
      const hang = (_u: string, init: { signal?: AbortSignal }) => new Promise<never>((_, rej) => {
        init.signal?.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' })))
      })
      const t0 = Date.now()
      const r = await runClient(deps('http://127.0.0.1:9', m.store, { fetch: hang, deadline: Date.now() + 10_000 }), 'me', 'o', CREDS, 'me')
      ok('23: σταματά πριν από το όριο, όχι μετά από 25″', Date.now() - t0 < 9_000)
      ok('23: «timeout» και η μίσθωση απελευθερώνεται', cO.error === 'timeout' && r.error === 'timeout' && m.ended !== null)
    }

    // ── 14. Το δίκτυο κόβεται ───────────────────────────────────────────────
    {
      const cC = consent('c', C)
      const m = memoryStore([cC])
      await runClient(deps('http://127.0.0.1:1', m.store), 'acc1', 'c', CREDS, 'acc1')
      ok('14: «network», ο πελάτης ξαναδοκιμάζεται', cC.error === 'network' && TRANSIENT.has('network'))
    }
  } finally {
    await fake.close()
  }


  console.log(`mydataEngine: ${pass} ✓ · ${fail} ✗`)
  if (fail) process.exit(1)
})()
