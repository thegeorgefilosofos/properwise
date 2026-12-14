// npx tsx supabase/functions/_shared/mydataKeys.test.ts
//
// Ε2β (απόφαση ιδιοκτήτη 7/12/2026): ΠΟΤΕ ΦΥΛΑΓΕΤΑΙ ΚΑΙ ΠΟΤΕ ΣΒΗΝΕΤΑΙ ΤΟ ΚΛΕΙΔΙ.
// Φυλάγεται μόνο αφού η ΑΑΔΕ το δεχτεί. Σβήνεται μόλις η ΑΑΔΕ το απορρίψει.
// Η απόφαση δεν επιστρέφει ποτέ το ίδιο το κλειδί.
import { readFileSync } from 'node:fs'
import { credsFromBody, afterRun, probeVerdict, testNameHash, gateVerdict, TEST_MAX_PER_HOUR, TEST_MAX_NAMES_PER_DAY } from './mydataKeys.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

const K = 'abcdefghijklmnop1234'
ok('χωρίς τίποτα στο σώμα: από το φυλαγμένο', credsFromBody({}).kind === 'stored')
const b = credsFromBody({ aadeUserId: ' user ', key: ` ${K} ` })
ok('με όνομα και κλειδί: από το σώμα, καθαρισμένα', b.kind === 'body' && b.creds.aadeUserId === 'user' && b.creds.key === K)
ok('κλειδί λάθος μορφής: κωδικός, όχι το κλειδί', (() => { const r = credsFromBody({ aadeUserId: 'u', key: 'short!' }); return r.kind === 'bad' && r.reason === 'bad_key_shape' && !JSON.stringify(r).includes('short!') })())
ok('όνομα με κενό: bad_user', (() => { const r = credsFromBody({ aadeUserId: 'a b', key: K }); return r.kind === 'bad' && r.reason === 'bad_user' })())
ok('μόνο κλειδί χωρίς όνομα: bad_user', (() => { const r = credsFromBody({ key: K }); return r.kind === 'bad' && r.reason === 'bad_user' })())

const okRun = { ok: true, clients: 1, added: 2, failed: 0, partial: false, keyAccepted: true }
const auth = { ok: false, reason: 'auth', clients: 1, added: 0, failed: 1, partial: false }
const down = { ok: false, reason: 'server', clients: 1, added: 0, failed: 1, partial: false }
ok('νέο κλειδί που η ΑΑΔΕ δέχτηκε: φυλάγεται', afterRun(okRun, 'body').store && !afterRun(okRun, 'body').drop)
ok('νέο κλειδί που η ΑΑΔΕ απέρριψε: ΔΕΝ φυλάγεται', !afterRun(auth, 'body').store && !afterRun(auth, 'body').drop)
ok('φυλαγμένο κλειδί που η ΑΑΔΕ απέρριψε: σβήνεται, λόγος key_rejected', afterRun(auth, 'stored').drop && afterRun(auth, 'stored').reason === 'key_rejected')
ok('φυλαγμένο που δούλεψε: ούτε ξαναγράφεται ούτε σβήνεται', !afterRun(okRun, 'stored').store && !afterRun(okRun, 'stored').drop)
ok('ΑΑΔΕ εκτός: δεν φυλάγεται (δεν ξέρουμε αν ισχύει), δεν σβήνεται', !afterRun(down, 'body').store && !afterRun(down, 'stored').drop)
ok('ΑΦΜ που η ΑΑΔΕ αρνείται (ResponseDoc 105): το κλειδί ισχύει, φυλάγεται', afterRun({ ...okRun, failed: 1, added: 0, error: 'forbidden' }, 'body').store)

// Ζωντανή δοκιμή 8/12/2026: ο κινητήρας γυρίζει ok: true με failed: 1 για 429, 5xx
// και δίκτυο (δεν είναι σφάλμα σύνδεσης). Τότε η ΑΑΔΕ δεν απάντησε ποτέ 200 και
// δεν ξέρουμε αν το κλειδί ισχύει: δεν φυλάγεται. Μόνο το keyAccepted μετρά.
for (const error of ['rate', 'server', 'network', 'timeout'] as const) {
  ok(`νέο κλειδί, η ΑΑΔΕ δεν απάντησε 200 (${error}): ΔΕΝ φυλάγεται`, !afterRun({ ok: true, clients: 1, added: 0, failed: 1, partial: false, error, keyAccepted: false }, 'body').store)
}
ok('νέο κλειδί χωρίς keyAccepted (παλιός κινητήρας): ΔΕΝ φυλάγεται', !afterRun({ ok: true, clients: 1, added: 0, failed: 0, partial: false }, 'body').store)

// ── Ο ΕΛΕΓΧΟΣ ΣΥΝΔΕΣΗΣ ΠΡΙΝ ΑΠΟ ΤΗ ΣΥΝΔΕΣΗ (8/12/2026) ───────────────────────
// Ενα αίτημα RequestDocs με ΜΑΡΚ στο ανώτατο (probeUrl): η σωστή απάντηση είναι
// άδειο RequestedDoc. Τα σώματα είναι του δοκιμαστικού της ΑΑΔΕ (live-*.xml).
{
  const fx = (f: string) => readFileSync(new URL(`./mydataFixtures/${f}`, import.meta.url), 'utf8')
  const now = new Date('2026-12-08T10:00:00Z')
  ok('έλεγχος: 200 με άδειο RequestedDoc: το κλειδί ισχύει', probeVerdict(200, fx('live-empty-raw.xml'), null, now).ok)
  ok('έλεγχος: και τυλιγμένο σε <string>', probeVerdict(200, fx('live-empty-wcf.xml'), null, now).ok)
  const v403 = probeVerdict(403, '', null, now)
  ok('έλεγχος: 403 κενό (λάθος κλειδί): auth', !v403.ok && v403.reason === 'auth')
  const v401 = probeVerdict(401, '<string>Access Key does not correspond to given User Id</string>', null, now)
  ok('έλεγχος: 401 (λάθος όνομα χρήστη): auth', !v401.ok && v401.reason === 'auth')
  const v429 = probeVerdict(429, '{ "statusCode": 429 }', '200', now)
  ok('έλεγχος: 429: rate, με την ώρα που ξαναδοκιμάζει', !v429.ok && v429.reason === 'rate' && v429.retryAt === '2026-12-08T10:03:20.000Z')
  const v429x = probeVerdict(429, '', 'soon', now)
  ok('έλεγχος: 429 χωρίς αριθμό: rate χωρίς ώρα', !v429x.ok && v429x.reason === 'rate' && v429x.retryAt === undefined)
  for (const [st, b] of [[503, ''], [200, ''], [200, '<html/>'], [null, '']] as const) {
    const v = probeVerdict(st, b, null, now)
    ok(`έλεγχος: ${st ?? 'δίκτυο'} «${b}»: down, όχι «το κλειδί ισχύει»`, !v.ok && v.reason === 'down')
  }
  ok('έλεγχος: η απάντηση δεν κουβαλά σώμα της ΑΑΔΕ', !JSON.stringify(v401).includes('Access Key'))
}

// ── ΤΟ ΔΙΚΟ ΜΑΣ ΟΡΙΟ ΣΤΟΝ ΕΛΕΓΧΟ (απόφαση ιδιοκτήτη 8/12/2026) ───────────────────
// Η ΑΑΔΕ φρενάρει ανά κλειδί, όχι ανά δικό μας χρήστη: χωρίς όριο εδώ ο έλεγχος
// θα έλεγχε κλεμμένα κλειδιά. Τα νούμερα ζουν εδώ και πάνε στη βάση ως ορίσματα.
void (async () => {
  ok('όριο: 5 δοκιμές την ώρα', TEST_MAX_PER_HOUR === 5)
  ok('όριο: 3 διαφορετικά ονόματα το εικοσιτετράωρο', TEST_MAX_NAMES_PER_DAY === 3)
  const U = '5e000000-0000-4000-8000-0000000000a1'
  const h = await testNameHash(U, 'user-s')
  ok('όνομα: κατακερματισμός 64 δεκαεξαδικών, χωρίς το όνομα μέσα', /^[0-9a-f]{64}$/.test(h) && !h.includes('user'))
  ok('όνομα: ίδιο όνομα, ίδιος κατακερματισμός (και με κενά γύρω)', h === await testNameHash(U, ' user-s '))
  ok('όνομα: άλλο όνομα, άλλος κατακερματισμός', h !== await testNameHash(U, 'user-t'))
  ok('όνομα: άλλος χρήστης, άλλος κατακερματισμός (αλάτι)', h !== await testNameHash('5e000000-0000-4000-8000-0000000000b2', 'user-s'))
  ok('πύλη: χωράει → περνά', gateVerdict({ allowed: true }).ok === true)
  const lim = gateVerdict({ allowed: false, reason: 'attempts', retry_at: '2026-12-08T11:30:00+00:00' })
  ok('πύλη: ξεπέρασε το όριο → rate_local με την ώρα', !lim.ok && lim.reason === 'rate_local' && lim.retryAt === '2026-12-08T11:30:00.000Z')
  const lim2 = gateVerdict({ allowed: false, reason: 'names' })
  ok('πύλη: ξεπέρασε χωρίς ώρα → rate_local χωρίς ώρα', !lim2.ok && lim2.reason === 'rate_local' && lim2.retryAt === undefined)
  for (const bad of [null, undefined, {}, 'x', { allowed: 'true' }, { allowed: false, retry_at: 'ΛΑΘΟΣ' }]) {
    ok(`πύλη: ανάγνωση ${JSON.stringify(bad)} → δεν περνά (κλείνει προς την ασφάλεια)`, !gateVerdict(bad).ok)
  }
  const src = readFileSync(new URL('../mydata-sync/index.ts', import.meta.url), 'utf8')
  const test = src.slice(src.indexOf("if (action === 'test') {"), src.indexOf("if (action === 'self') {"))
  ok('index: η πύλη καλείται πριν από το αίτημα στην ΑΑΔΕ', test.includes('mydata_test_gate') && test.indexOf('mydata_test_gate') < test.indexOf('probeUrl('))
  ok('index: η πύλη παίρνει κατακερματισμό, όχι το κλειδί', test.includes('p_name_hash') && !/mydata_test_gate[^)]*src\.creds\.key/.test(test))
})().then(() => {
  console.log(`mydataKeys: ${pass} ✓ · ${fail} ✗`)
  if (fail) process.exit(1)
})
