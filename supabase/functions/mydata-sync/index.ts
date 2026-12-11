// ═══════════════════════════════════════════════════════════════════════════
// mydata-sync — ο λογιστής φέρνει τα παραστατικά των πελατών που το επέτρεψαν
// ─────────────────────────────────────────────────────────────────────────
// Πηγή: ΑΑΔΕ, myDATA REST API, τεκμηρίωση ERP v2.0.2 (09/2026), §4.1
// (κεφαλίδες) και §4.2 (RequestDocs με entityVatNumber για λογιστή). Η λογική
// ζει στο ../_shared/mydata.ts (ανάγνωση, αντιστοίχιση, σφάλματα) και στο
// ../_shared/mydataEngine.ts (σειρά βημάτων), δοκιμασμένα χωρίς δίκτυο.
//
// Τέσσερις ενέργειες (body.action):
//   sync   λογιστής (JWT)  «Άντληση» για ΕΝΑΝ πελάτη (`clientId`):
//                           user id και κλειδί στο σώμα της κλήσης
//   self   ιδιοκτήτης (JWT) «Άντληση από myDATA» τα ΔΙΚΑ του, με το ΔΙΚΟ του κλειδί (7/12/2026).
//                           RequestDocs χωρίς entityVatNumber (§4.2). Η βάση
//                           ελέγχει άδεια του ίδιου, ΑΦΜ και πακέτο
//                           (`mydata_self_begin`)· τα υπόλοιπα όπως στο `sync`.
//   test   ιδιοκτήτης (JWT) «Έλεγχος σύνδεσης» πριν από τη σύνδεση (8/12/2026): ΕΝΑ
//                           αίτημα RequestDocs (`probeUrl`) με το κλειδί του σώματος.
//                           Καμία εγγραφή στη βάση, τίποτα δεν φυλάγεται.
//                           Απαντά μόνο ok ή κωδικό (auth / rate / down).
//                           Δικό μας όριο (8/12/2026): ανά χρήστη, με `rate_local` και
//                           ώρα· μετρά και η αποτυχημένη δοκιμή (mydataKeys.ts).
//   auto   pg_cron (x-cron-secret) Η ΚΑΘΗΜΕΡΙΝΗ αυτόματη άντληση (απόφαση ιδιοκτήτη
//                           11/12/2026), 04:00–05:59 Αθήνας. Η βάση δίνει έναν
//                           χρήστη τη φορά (`mydata_auto_pick`: μόνο «Μόνος μου»,
//                           με κλειδί και νέα αποδοχή)· το κλειδί διαβάζεται μόνο
//                           γι' αυτόν. Ο βρόχος: ../_shared/mydataAuto.ts.
//
// ΑΝΑ ΠΕΛΑΤΗ (ιδιοκτήτης 24/11/2026): «Όχι όλων των πελατών, ξεχωριστά του
// κάθε πελάτη». Καμία κλήση «για όλους». Ο πελάτης ελέγχεται εδώ (δικός του,
// με άδεια και επιβεβαιωμένο ΑΦΜ) και ξανά στη βάση, που κρατά τον έναν
// πελάτη στη μίσθωση και δεν γράφει παραστατικό με άλλο ΑΦΜ λήπτη.
//
// Ε2β (απόφαση ιδιοκτήτη 7/12/2026, αντικαθιστά την Ε2 της 24/11/2026): το
// κλειδί φυλάσσεται ΚΡΥΠΤΟΓΡΑΦΗΜΕΝΟ στο Vault (20261207130000), μόνο αφού το
// δεχτεί η ΑΑΔΕ. Το διαβάζει ΜΟΝΟ αυτή η συνάρτηση (ρόλος υπηρεσίας).
// Ποτέ σε logs, Sentry, απαντήσεις ή στον φυλλομετρητή. Η άντληση γίνεται
// όταν την ξεκινά ο χρήστης ΚΑΙ, για τον δρόμο «Μόνος μου» μόνο, μία φορά την
// ημέρα από τη μία εργασία `mydata-auto-daily` (απόφαση ιδιοκτήτη 11/12/2026,
// 20261211100000). Μέσω λογιστή: κανένα cron. Πηγή για
// τον τρόπο: ΑΑΔΕ, FAQ «Εξουσιοδοτήσεις» (22/02/2023) ερ. 9-10, `entityVatNumber`
// από εξουσιοδοτημένο λογιστή, με το δικό του κλειδί.
//
// ΑΣΦΑΛΕΙΑ
//   · Ο λογιστής βγαίνει από το JWT, ποτέ από το αίτημα. Ο,τι κρίνει ποιοι
//     πελάτες ζητούνται ζει στη βάση (mydata_sync_targets, mydata_consent_live
//     πριν από ΚΑΘΕ σελίδα και ξανά μέσα στη mydata_ingest).
//   · Το κλειδί: έρχεται στο σώμα (πρώτη φορά) ή από το Vault (`mydata_key_get`),
//     ελέγχεται η μορφή του και μπαίνει μόνο στις δύο κεφαλίδες της §4.1.
//     Δεν επιστρέφει και δεν καταγράφεται. Η μόνη κλήση της βάσης που το
//     δέχεται είναι η `mydata_key_put` (ρόλος υπηρεσίας, προς το Vault). Ο
//     φύλακας scripts/guard-mydata-key.mjs το κρατά έτσι.
//   · Περιβάλλον: χωρίς `MYDATA_ENV` πάει στο ΔΟΚΙΜΑΣΤΙΚΟ της ΑΑΔΕ. Η παραγωγή
//     θέλει ρητό `MYDATA_ENV=prod`. Χωρίς `MYDATA_SYNC_ENABLED=1` δεν τρέχει
//     τίποτα (σημαία ως την απόφαση του ιδιοκτήτη για το πακέτο).
// ═══════════════════════════════════════════════════════════════════════════
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { reportEdgeError } from '../_shared/report.ts'
import { mydataBase, PARSER_VERSION, probeUrl, aadeHeaders, athensIso } from '../_shared/mydata.ts'
import { runClient, clientCanFetch, CLIENT_RE, type Store, type EngineDeps, type Credentials, type RunResult } from '../_shared/mydataEngine.ts'
import { credsFromBody, afterRun, probeVerdict, testNameHash, gateVerdict, TEST_MAX_PER_HOUR, TEST_MAX_NAMES_PER_DAY } from '../_shared/mydataKeys.ts'
import { runAuto, inAutoWindow, AUTO_MAX_PAGES, AUTO_PAGE_GAP_MS } from '../_shared/mydataAuto.ts'
import { authorizeCron, cronDenial } from '../_shared/auth.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANON_KEY     = Deno.env.get('SUPABASE_ANON_KEY')!
const ENABLED      = Deno.env.get('MYDATA_SYNC_ENABLED') === '1'
const CRON_SECRET  = Deno.env.get('MYDATA_CRON_SECRET') || ''
const BASE         = mydataBase(Deno.env.get('MYDATA_ENV'), Deno.env.get('MYDATA_FAKE_URL'))

/** Πόσο τρέχει μια κλήση. Το όριο των συναρτήσεων άκρου είναι 150″. */
const BUDGET_MS = 140_000

const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

/** Η βάση για τον κινητήρα. Καθε κλήση ελέγχει το `error` και πετά κωδικό, ποτέ δεδομένα. */
const store: Store = {
  async begin(accountantId, clientId, actor) {
    const { data, error } = await admin.rpc('mydata_sync_begin', { p_accountant: accountantId, p_kind: 'manual', p_actor: actor, p_client: clientId })
    if (error) throw new Error('db_begin')
    return data as Awaited<ReturnType<Store['begin']>>
  },
  async targets(accountantId, lease) {
    const { data, error } = await admin.rpc('mydata_sync_targets', { p_accountant: accountantId, p_lease: lease, p_kind: 'manual', p_parser: PARSER_VERSION })
    if (error) throw new Error('db_targets')
    return ((data ?? []) as { consent_id: string; afm: string; window_from: string; last_mark: number | string; resume: unknown }[])
      .map(r => ({
        consentId: r.consent_id, afm: r.afm, windowFrom: r.window_from, lastMark: String(r.last_mark),
        resume: (r.resume && typeof r.resume === 'object') ? r.resume as NonNullable<Awaited<ReturnType<Store['targets']>>[number]['resume']> : null,
      }))
  },
  async consentLive(consentId, lease) {
    const { data, error } = await admin.rpc('mydata_consent_live', { p_consent: consentId, p_lease: lease })
    if (error) throw new Error('db_live')
    return data === true
  },
  async ingest(i) {
    const { data, error } = await admin.rpc('mydata_ingest', {
      p_lease: i.lease, p_consent: i.consentId, p_docs: i.docs, p_cancels: i.cancels,
      p_quarantine: i.quarantine, p_fetched: i.fetched, p_rejected: i.rejected,
      p_max_mark: i.maxMark, p_resume: i.resume, p_done: i.done,
    })
    if (error) throw new Error('db_ingest')
    const r = data as { ok?: boolean; added?: number } | null
    return { ok: r?.ok === true, added: Number(r?.added ?? 0) }
  },
  async clientDone(lease, consentId, err, added, more) {
    const { error } = await admin.rpc('mydata_client_done', { p_lease: lease, p_consent: consentId, p_error: err, p_added: added, p_more: more })
    if (error) throw new Error('db_client_done')
  },
  async end(accountantId, lease, err, added, partial) {
    const { error } = await admin.rpc('mydata_sync_end', { p_accountant: accountantId, p_lease: lease, p_error: err, p_added: added, p_partial: partial })
    if (error) reportEdgeError('mydata-sync', new Error('db_end'))
  },
  // Α2: τα επιβεβαιωμένα ανά πάροχο, για το «νέος πάροχος» και το «2× τον μέσο όρο».
  async providerStats(lease, consentId) {
    const { data, error } = await admin.rpc('mydata_provider_stats', { p_lease: lease, p_consent: consentId })
    if (error) throw new Error('db_stats')
    const out: Record<string, { n: number; avgCents: number; category: string | null }> = {}
    for (const [afm, v] of Object.entries((data ?? {}) as Record<string, { n?: number; avg?: number; cat?: string | null }>)) {
      out[afm] = { n: Number(v?.n ?? 0), avgCents: Math.round(Number(v?.avg ?? 0)), category: typeof v?.cat === 'string' ? v.cat : null }
    }
    return out
  },
  // Γ1: οι πάροχοι που επαλήθευσε άνθρωπος (ΑΦΜ και είδη, ποτέ ποιος).
  async verifiedProviders() {
    const { data, error } = await admin.rpc('verified_providers')
    if (error) throw new Error('db_verified')
    return ((data ?? []) as { afm: string; kinds: string[] | null; verified: boolean }[])
      .filter(r => r.verified === true).map(r => ({ afm: r.afm, kinds: r.kinds ?? [] }))
  },
}

/**
 * Η βάση για τον ιδιοκτήτη που φέρνει τα δικά του (7/12/2026). Ιδια με τη
 * `store`, με άλλη αρχή (`mydata_self_begin`: άδεια του ίδιου, χωρίς λογιστή)
 * και στόχους «του ίδιου», ώστε η RequestDocs να φύγει χωρίς entityVatNumber.
 * Η μίσθωση κρατά πελάτη = χρήστη. Ο μόνος τέτοιος στόχος είναι άδεια του
 * ίδιου (`mydata_consents_no_self`).
 */
const selfStore: Store = {
  ...store,
  async begin(_accountantId, _clientId, actor) {
    const { data, error } = await admin.rpc('mydata_self_begin', { p_user: actor })
    if (error) throw new Error('db_begin')
    return data as Awaited<ReturnType<Store['begin']>>
  },
  async targets(accountantId, lease) {
    return (await store.targets(accountantId, lease)).map(t => ({ ...t, own: true }))
  },
}

/**
 * Η βάση για την ΚΑΘΗΜΕΡΙΝΗ αυτόματη άντληση (11/12/2026). Ιδια με τη
 * `selfStore`, με αρχή `mydata_auto_begin` (μίσθωση `auto`, χωρίς πρόσωπο, δεν
 * τρώει το όριο του κουμπιού) και στόχους με είδος `auto`.
 */
const autoStore: Store = {
  ...store,
  async begin(_accountantId, clientId) {
    const { data, error } = await admin.rpc('mydata_auto_begin', { p_user: clientId })
    if (error) throw new Error('db_begin')
    return data as Awaited<ReturnType<Store['begin']>>
  },
  async targets(accountantId, lease) {
    const { data, error } = await admin.rpc('mydata_sync_targets', { p_accountant: accountantId, p_lease: lease, p_kind: 'auto', p_parser: PARSER_VERSION })
    if (error) throw new Error('db_targets')
    return ((data ?? []) as { consent_id: string; afm: string; window_from: string; last_mark: number | string; resume: unknown }[])
      .map(r => ({
        consentId: r.consent_id, afm: r.afm, windowFrom: r.window_from, lastMark: String(r.last_mark), own: true,
        resume: (r.resume && typeof r.resume === 'object') ? r.resume as NonNullable<Awaited<ReturnType<Store['targets']>>[number]['resume']> : null,
      }))
  },
}

const deps = (base: string, started: number, db: Store = store): EngineDeps => ({
  store: db, base,
  fetch: (url, init) => fetch(url, init),
  now: () => new Date(),
  sleep: (ms) => new Promise(r => setTimeout(r, ms)),
  deadline: started + BUDGET_MS,
  // ΑΛΛΑΓΗ ΣΧΗΜΑΤΟΣ ΑΠΟ ΤΗΝ ΑΑΔΕ: τίποτα δεν γράφτηκε, ειδοποίηση σε εμάς.
  // Μόνο ο κωδικός· ποτέ σώμα απάντησης, ΑΦΜ ή όνομα.
  alert: (code, aadeCodes) => reportEdgeError('mydata-sync', new Error(`schema:${code}`), { aadeCodes: aadeCodes.join(',') }),
})

/**
 * Το όνομα του βήματος που απέτυχε, μόνο αν είναι ένας από τους δικούς μας
 * κωδικούς («db_ingest»). Μήνυμα τρίτου (βιβλιοθήκη, δίκτυο) δεν περνά ποτέ:
 * θα μπορούσε να κουβαλά διεύθυνση με ΑΦΜ ή κεφαλίδα.
 */
const codeOf = (e: unknown): string => {
  const m = e instanceof Error ? e.message : ''
  return /^db_[a-z_]{1,20}$/.test(m) ? m : 'unknown'
}

/**
 * Ε2β (απόφαση ιδιοκτήτη 7/12/2026): το κλειδί ζει κρυπτογραφημένο στο Vault.
 * Το διαβάζει μόνο αυτή η συνάρτηση, με τον ρόλο υπηρεσίας, για ένα «Άντληση από myDATA».
 */
async function storedCreds(user: string): Promise<Credentials | null> {
  const { data, error } = await admin.rpc('mydata_key_get', { p_user: user })
  if (error) throw new Error('db_key_get')
  const row = Array.isArray(data) ? data[0] as { aade_user_id?: string; subscription_key?: string } | undefined : undefined
  if (!row?.aade_user_id || !row.subscription_key) return null
  return { aadeUserId: row.aade_user_id, key: row.subscription_key }
}

/** Μετά την άντληση: φύλαξη αν η ΑΑΔΕ το δέχτηκε, διαγραφή αν το απέρριψε. Μόνο κωδικοί προς τα έξω. */
async function settleKey(user: string, creds: Credentials, source: 'body' | 'stored', r: RunResult) {
  const next = afterRun(r, source)
  let keyStored = source === 'stored'
  if (next.store) {
    const { data, error } = await admin.rpc('mydata_key_put', { p_user: user, p_aade_user: creds.aadeUserId, p_key: creds.key })
    keyStored = !error && (data as { ok?: boolean } | null)?.ok === true
    if (!keyStored) reportEdgeError('mydata-sync', new Error('db_key_put'))
  }
  if (next.drop) {
    const { error } = await admin.rpc('mydata_key_drop', { p_user: user })
    if (error) reportEdgeError('mydata-sync', new Error('db_key_drop'))
    keyStored = false
  }
  return { ...r, reason: next.reason ?? r.reason, keyStored }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  const started = Date.now()
  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action || '')
    if (!ENABLED) return json({ ok: false, reason: 'disabled' }, 503)
    if (!BASE) {
      reportEdgeError('mydata-sync', new Error('config:MYDATA_ENV'))
      return json({ ok: false, reason: 'config' }, 500)
    }

    // ── Η ΚΑΘΗΜΕΡΙΝΗ ΑΥΤΟΜΑΤΗ ΑΝΤΛΗΣΗ: μόνο το pg_cron, μόνο στο παράθυρο ─────────
    if (action === 'auto') {
      const auth = await authorizeCron(req, { serviceKey: SERVICE_KEY, envSecret: CRON_SECRET, supabase: admin })
      if (!auth.ok) { const [b, st] = cronDenial(auth); return json(b, st) }
      if (!inAutoWindow(new Date())) return json({ ok: true, skipped: 'hour' })
      const summary = await runAuto({
        async pick() {
          const { data, error } = await admin.rpc('mydata_auto_pick')
          if (error) throw new Error('db_pick')
          return typeof data === 'string' && CLIENT_RE.test(data) ? data : null
        },
        // Το κλειδί ΜΟΝΟ του χρήστη που μόλις έδωσε η βάση.
        creds: (picked) => storedCreds(picked),
        run: (picked, aade) => runClient({ ...deps(BASE, started, autoStore), maxPages: AUTO_MAX_PAGES, gapMs: AUTO_PAGE_GAP_MS }, picked, picked, aade, picked),
        async dropKey(picked) {
          const { error } = await admin.rpc('mydata_key_drop', { p_user: picked })
          if (error) reportEdgeError('mydata-sync', new Error('db_key_drop'))
        },
        async log(users, stop) {
          const { error } = await admin.rpc('mydata_auto_log_run', { p_users: users, p_stop: stop })
          if (error) reportEdgeError('mydata-sync', new Error('db_auto_log'))
        },
        sleep: (ms) => new Promise(r => setTimeout(r, ms)),
        now: () => Date.now(),
        deadline: started + BUDGET_MS,
      })
      if (summary.stop === 'error') reportEdgeError('mydata-sync', new Error('auto:error'))
      // Μόνο πλήθη και κωδικοί: ποτέ χρήστες, ΑΦΜ ή περιεχόμενο.
      return json({ ok: summary.stop !== 'error', ...summary })
    }

    // ── Λογιστής, με το δικό του JWT ─────────────────────────────────────────
    const authHeader = req.headers.get('Authorization') || ''
    const token = authHeader.replace(/^Bearer\s+/i, '')
    if (!token) return json({ ok: false, reason: 'anonymous' }, 401)
    const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } })
    const { data: who, error: whoErr } = await userClient.auth.getUser(token)
    if (whoErr || !who?.user) return json({ ok: false, reason: 'anonymous' }, 401)
    const me = who.user.id

    // Ο ΙΔΙΟΚΤΗΤΗΣ, ΜΕ ΤΟ ΔΙΚΟ ΤΟΥ ΚΛΕΙΔΙ. Ο χρήστης βγαίνει από το JWT· η
    // βάση ελέγχει άδεια του ίδιου, ΑΦΜ και πακέτο. Η πύλη του δεύτερου βήματος
    // είναι η ίδια με της οθόνης: η `mydata_key_status` με το JWT του χρήστη
    // απαντά 42501 όταν λείπει το aal2 (όπως η `mydata_clients_status` για τον λογιστή).
    if (action === 'self' || action === 'test') {
      const { error: mfaErr } = await userClient.rpc('mydata_key_status')
      if (mfaErr) {
        const second = mfaErr.code === '42501'
        return json({ ok: false, reason: second ? 'mfa_required' : 'db' }, second ? 403 : 503)
      }
    }

    // «Έλεγχος σύνδεσης»: ένα αίτημα, κανένα δεδομένο κανενός, καμία εγγραφή.
    if (action === 'test') {
      const src = credsFromBody(body)
      if (src.kind === 'bad') return json({ ok: false, reason: src.reason }, 400)
      if (src.kind !== 'body') return json({ ok: false, reason: 'no_key' }, 400)
      // Το ΔΙΚΟ ΜΑΣ όριο (ιδιοκτήτης 8/12/2026): ο έλεγχος δεν γίνεται μαντείο για
      // κλεμμένα κλειδιά. Μετρά πριν από το αίτημα, άρα μετρά και η αποτυχημένη
      // δοκιμή. Στη βάση πάει μόνο κατακερματισμός του ονόματος, ποτέ το κλειδί.
      // Αν η βάση δεν απαντά, ο έλεγχος δεν γίνεται (κλείνει προς την ασφάλεια).
      const { data: gate, error: gateErr } = await admin.rpc('mydata_test_gate', {
        p_user: me, p_name_hash: await testNameHash(me, src.creds.aadeUserId),
        p_max_attempts: TEST_MAX_PER_HOUR, p_max_names: TEST_MAX_NAMES_PER_DAY,
      })
      if (gateErr) throw new Error('db_gate')
      const allowed = gateVerdict(gate)
      if (!allowed.ok) return json(allowed, 429)
      let status: number | null = null, text = '', retryAfter: string | null = null
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 15_000)
      try {
        const res = await fetch(probeUrl(BASE, athensIso()), { headers: aadeHeaders(src.creds.aadeUserId, src.creds.key), signal: ctrl.signal })
        status = res.status
        text = await res.text()
        retryAfter = res.headers.get('retry-after')
      } catch { status = null } finally { clearTimeout(timer) }
      return json(probeVerdict(status, text, retryAfter, new Date()))
    }

    if (action === 'self') {
      const src = credsFromBody(body)
      if (src.kind === 'bad') return json({ ok: false, reason: src.reason }, 400)
      const aade = src.kind === 'body' ? src.creds : await storedCreds(me)
      if (!aade) return json({ ok: false, reason: 'no_key', keyStored: false }, 400)
      const r = await runClient(deps(BASE, started, selfStore), me, me, aade, me)
      return json(await settleKey(me, aade, src.kind, r))
    }

    // Η ΠΥΛΗ: ο ίδιος κανόνας με την οθόνη, ρωτημένος με το JWT του χρήστη.
    // Χωρίς δεύτερο βήμα (όπου απαιτείται) η βάση απαντά mfa_required.
    const { data: clientsNow, error: gateErr } = await userClient.rpc('mydata_clients_status')
    if (gateErr) {
      const second = gateErr.code === '42501'
      return json({ ok: false, reason: second ? 'mfa_required' : 'db' }, second ? 403 : 503)
    }
    const linked = Array.isArray(clientsNow) ? clientsNow.length : 0

    if (action === 'sync') {
      // Η μορφή ελέγχεται ΠΡΙΝ από οτιδήποτε άλλο. Το κλειδί του ΛΟΓΙΣΤΗ δεν
      // φυλάσσεται ακόμη: η ρύθμιση άρθρου 26 και οι δηλώσεις του γραφείου
      // (lib/legal/mydataJoint.ts) λένε «η Υπηρεσία δεν το φυλάει». Αλλάζει
      // μόνο με νέα έκδοσή τους και νέα αποδοχή. Ως τότε: μόνο από το σώμα.
      const src = credsFromBody(body)
      if (src.kind === 'bad') return json({ ok: false, reason: src.reason }, 400)
      if (src.kind !== 'body') return json({ ok: false, reason: 'no_key' }, 400)
      if (linked === 0) return json({ ok: false, reason: 'no_clients' }, 403)
      // ΕΝΑΣ ΠΕΛΑΤΗΣ: δικός του, με ενεργή άδεια και επιβεβαιωμένο ΑΦΜ.
      const clientId = String(body.clientId ?? '').trim()
      if (!CLIENT_RE.test(clientId)) return json({ ok: false, reason: 'no_client' }, 400)
      if (!clientCanFetch(clientsNow, clientId)) return json({ ok: false, reason: 'no_consent' }, 403)
      const r = await runClient(deps(BASE, started), me, clientId, src.creds, me)
      return json(r)
    }

    return json({ ok: false, reason: 'unknown_action' }, 400)
  } catch (e) {
    // Μόνο το όνομα του βήματος: τα μηνύματα του κινητήρα είναι κωδικοί.
    reportEdgeError('mydata-sync', new Error(`fatal:${codeOf(e)}`))
    return json({ ok: false, reason: 'error' }, 500)
  }
})
