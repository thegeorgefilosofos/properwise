// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΝΑΦΟΡΑ ΣΦΑΛΜΑΤΟΣ ΔΕΝ ΕΠΙΤΡΕΠΕΤΑΙ ΝΑ ΣΠΑΣΕΙ ΤΙΠΟΤΑ ΚΑΙ ΝΑ ΜΗ ΔΙΑΡΡΕΥΣΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Καλείται από τα τρία όρια σφάλματος της εφαρμογής — δηλαδή ακριβώς τη στιγμή
// που κάτι έχει ΗΔΗ πάει στραβά. Μια εξαίρεση μέσα στον αναφορέα θα έκρυβε το
// αρχικό σφάλμα πίσω από ένα δεύτερο και ο χρήστης θα έβλεπε λευκή οθόνη.
//
// ΚΑΙ ΤΟ ΔΕΥΤΕΡΟ: ΤΙ ΤΑΞΙΔΕΥΕΙ. Ο φάκελος φεύγει σε τρίτο (Sentry). Ό,τι μοιάζει
// με προσωπικό δεδομένο σβήνεται ΠΡΙΝ φύγει, γιατί μια αναφορά σφάλματος με ΑΦΜ
// και τηλέφωνο μέσα είναι διαρροή, όχι παρατηρησιμότητα.
//
// ΧΩΡΙΣ DSN ΔΕΝ ΦΕΥΓΕΙ ΤΙΠΟΤΑ. Έτσι είναι σήμερα η παραγωγή: η εφαρμογή τρέχει
// ακριβώς το ίδιο και η μόνη διαφορά όταν μπει το DSN είναι ότι κάποιος
// μαθαίνει τα σφάλματα χωρίς να τηλεφωνήσει ο πελάτης.
// ═══════════════════════════════════════════════════════════════════════════
import { captureError, worthReporting, makeThrottle, fingerprint, MAX_SAME, MAX_FINGERPRINTS } from './report'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

/** Κρατά ό,τι θα έφευγε στο δίκτυο, χωρίς να φύγει. */
function withCapture(dsn: string | undefined, fn: () => void): { url: string; body: string }[] {
  const sent: { url: string; body: string }[] = []
  const realFetch = globalThis.fetch
  const realDsn = process.env.NEXT_PUBLIC_SENTRY_DSN
  const realLog = console.error
  if (dsn) process.env.NEXT_PUBLIC_SENTRY_DSN = dsn
  else delete process.env.NEXT_PUBLIC_SENTRY_DSN
  globalThis.fetch = ((url: string, init: { body: string }) => {
    sent.push({ url: String(url), body: String(init?.body ?? '') })
    return Promise.resolve(new Response(''))
  }) as unknown as typeof fetch
  console.error = () => {}
  // ΚΑΘΕ ΜΠΛΟΚ ΕΛΕΓΧΟΥ ΓΡΑΦΕΙ ΔΙΚΟ ΤΟΥ ΜΗΝΥΜΑ ΣΦΑΛΜΑΤΟΣ. Ο αναφορέας κρατά ένα
  // φρένο για όλη τη διεργασία, οπότε δύο μπλοκ που στέλνουν το ΙΔΙΟ σφάλμα από
  // την ίδια γραμμή θα αλληλοεπηρεάζονταν και το δεύτερο θα κοκκίνιζε για λόγο
  // άσχετο με ό,τι εξετάζει. Ο έλεγχος του φρένου φτιάχνει δικό του με
  // «makeThrottle», ώστε να μην εξαρτάται από σειρά εκτέλεσης.
  try { fn() } finally {
    globalThis.fetch = realFetch
    console.error = realLog
    if (realDsn === undefined) delete process.env.NEXT_PUBLIC_SENTRY_DSN
    else process.env.NEXT_PUBLIC_SENTRY_DSN = realDsn
  }
  return sent
}

const DSN = 'https://abc123@o1.ingest.sentry.io/456'
/** Το γεγονός μέσα στον φάκελο: τρεις γραμμές JSON, το γεγονός είναι η τρίτη. */
const event = (body: string) => JSON.parse(body.split('\n')[2]) as Record<string, unknown>

// ═══ ΤΟ ΦΡΕΝΟ ΤΗΣ ΕΠΑΝΑΛΗΨΗΣ ══════════════════════════════════════════════
// Ενας βρόχος σφάλματος καίει τη δωρεάν βαθμίδα σε λεπτά και μετά πέφτουν στο
// πάτωμα τα ΑΛΗΘΙΝΑ σφάλματα, όλον τον υπόλοιπο μήνα.
{
  const allow = makeThrottle()
  const e = new Error('ο ίδιος βρόχος')
  let sent = 0
  for (let i = 0; i < 50; i++) if (allow(e)) sent++
  ok(`το ίδιο σφάλμα ταξιδεύει ${MAX_SAME} φορές από τις 50`, sent === MAX_SAME)

  // Και το κρίσιμο: ένα ΚΑΙΝΟΥΡΙΟ σφάλμα δεν φρενάρεται ποτέ από τα παλιά.
  const allow2 = makeThrottle()
  const loop = new Error('θόρυβος')
  for (let i = 0; i < 100; i++) allow2(loop)
  ok('καινούριο σφάλμα περνά ακόμη και μετά από εκατό επαναλήψεις άλλου',
    allow2(new Error('κάτι εντελώς άλλο')))

  // Δύο σφάλματα με ίδιο μήνυμα αλλά άλλη στοίβα είναι ΔΥΟ σφάλματα.
  const a = Object.assign(new Error('ίδιο μήνυμα'), { stack: 'Error: ίδιο μήνυμα\n    at alfa (a.ts:1:1)' })
  const b = Object.assign(new Error('ίδιο μήνυμα'), { stack: 'Error: ίδιο μήνυμα\n    at beta (b.ts:9:9)' })
  ok('η στοίβα ξεχωρίζει δύο σφάλματα με ίδιο μήνυμα', fingerprint(a) !== fingerprint(b))

  // Το μητρώο δεν μεγαλώνει χωρίς όριο: σε διακομιστή ζει όσο η διεργασία.
  const allow3 = makeThrottle()
  for (let i = 0; i < MAX_FINGERPRINTS + 20; i++) allow3(new Error('σφάλμα ' + i))
  ok('το μητρώο αδειάζει στο ταβάνι αντί να μεγαλώνει για πάντα',
    allow3(new Error('σφάλμα 0')))
}

// ── ΚΑΙ ΜΕΣΑ ΑΠΟ ΤΟΝ ΙΔΙΟ ΤΟΝ ΑΝΑΦΟΡΕΑ ────────────────────────────────────
{
  const same = new Error('βρόχος στο δίκτυο')
  const sent = withCapture(DSN, () => { for (let i = 0; i < 20; i++) captureError(same) })
  ok(`ο αναφορέας στέλνει ${MAX_SAME} φακέλους από τις 20 κλήσεις`, sent.length === MAX_SAME)
}

// ── ΧΩΡΙΣ DSN, ΚΑΜΙΑ ΚΙΝΗΣΗ ───────────────────────────────────────────────
{
  const sent = withCapture(undefined, () => captureError(new Error('κάτι έσπασε')))
  ok('χωρίς DSN δεν φεύγει τίποτα', sent.length === 0)
}

// ── ΜΕ DSN: ΠΟΥ ΠΑΕΙ ΚΑΙ ΤΙ ΓΡΑΦΕΙ ────────────────────────────────────────
{
  const sent = withCapture(DSN, () => captureError(new TypeError('χάλασε το x')))
  ok('φεύγει ακριβώς ένας φάκελος', sent.length === 1)
  ok('στο endpoint του έργου', sent[0].url.startsWith('https://o1.ingest.sentry.io/api/456/envelope/'))
  ok('με το δημόσιο κλειδί του DSN', sent[0].url.includes('sentry_key=abc123'))

  const ev = event(sent[0].body) as { exception: { values: { type: string; value: string }[] }; level: string; extra: Record<string, unknown> }
  ok('ο τύπος του σφάλματος διατηρείται', ev.exception.values[0].type === 'TypeError')
  ok('το μήνυμα διατηρείται', ev.exception.values[0].value === 'χάλασε το x')
  ok('επίπεδο error', ev.level === 'error')
  ok('η στοίβα ταξιδεύει', typeof ev.extra.stack === 'string')
}

// ── ΤΑ ΠΡΟΣΩΠΙΚΑ ΔΕΔΟΜΕΝΑ ΔΕΝ ΤΑΞΙΔΕΥΟΥΝ ──────────────────────────────────
// Ο κανόνας πιάνει το ΟΝΟΜΑ του κλειδιού, όχι το περιεχόμενο: το περιεχόμενο
// δεν αναγνωρίζεται με σιγουριά, το όνομα ναι.
{
  const sent = withCapture(DSN, () => captureError(new Error('x'), {
    email: 'a@b.gr', phone: '6900000000', afm: '123456789', full_name: 'Γιώργος',
    iban: 'GR16', token: 'secret', address: 'Πατησίων 46',
    propertyId: 'p-1', tab: 'inventory',
  }))
  const ev = event(sent[0].body) as { extra: Record<string, unknown> }
  const hidden = ['email', 'phone', 'afm', 'full_name', 'iban', 'token', 'address']
  ok('κάθε προσωπικό πεδίο σβήνεται', hidden.every(k => ev.extra[k] === '[redacted]'))
  ok('…και καμία τιμή τους δεν επιβιώνει στο σώμα',
     !/a@b\.gr|6900000000|123456789|Γιώργος|Πατησίων/.test(sent[0].body))
  ok('τα τεχνικά πεδία περνούν ακέραια', ev.extra.propertyId === 'p-1' && ev.extra.tab === 'inventory')
}

// ── ΠΟΙΑ ΕΚΔΟΣΗ ΕΣΠΑΣΕ ────────────────────────────────────────────────────
{
  const real = process.env.NEXT_PUBLIC_BUILD_SHA
  process.env.NEXT_PUBLIC_BUILD_SHA = 'a1b2c3d'
  const sent = withCapture(DSN, () => captureError(new Error('x')))
  const ev = event(sent[0].body) as { release?: string }
  ok('ο φάκελος φέρει την έκδοση του build', ev.release === 'a1b2c3d')
  if (real === undefined) delete process.env.NEXT_PUBLIC_BUILD_SHA
  else process.env.NEXT_PUBLIC_BUILD_SHA = real
}

// ── Ο ΑΝΑΦΟΡΕΑΣ ΔΕΝ ΠΕΤΑΕΙ ΠΟΤΕ ───────────────────────────────────────────
// Καλείται μέσα σε όριο σφάλματος: μια εξαίρεση εδώ κρύβει το αρχικό σφάλμα.
{
  let threw = false
  try {
    withCapture('όχι-έγκυρο-dsn', () => captureError(new Error('x')))
    withCapture(DSN, () => captureError('σκέτο κείμενο'))
    withCapture(DSN, () => captureError(null))
    withCapture(DSN, () => captureError({ κάτι: 'αντικείμενο' }))
    const circular: Record<string, unknown> = {}
    circular.self = circular
    withCapture(DSN, () => captureError(circular))
  } catch { threw = true }
  ok('άκυρο DSN, κενό σφάλμα, κείμενο και κυκλικό αντικείμενο δεν πετούν', !threw)

  const bad = withCapture('όχι-έγκυρο-dsn', () => captureError(new Error('x')))
  ok('με άκυρο DSN δεν φεύγει τίποτα', bad.length === 0)
}

// ── ΠΟΙΑ ΣΦΑΛΜΑΤΑ ΑΞΙΖΕΙ ΝΑ ΤΑΞΙΔΕΨΟΥΝ ────────────────────────────────────
// Ο καθολικός ακροατής ακούει ΚΑΘΕ σφάλμα της σελίδας και οι επεκτάσεις του
// περιηγητή πετούν πολλά. Μια λίστα σφαλμάτων γεμάτη θόρυβο δεν διαβάζεται —
// και τότε δεν διαβάζονται ούτε τα αληθινά.
{
  ok('κανονικό σφάλμα ταξιδεύει', worthReporting(new Error('χάλασε η αποθήκευση')))
  ok('σφάλμα με στοίβα αλλά χωρίς μήνυμα ταξιδεύει', worthReporting(Object.assign(new Error(''), { stack: 'at x' })))
  ok('κείμενο ταξιδεύει', worthReporting('κάτι έσπασε'))
  ok('αντικείμενο ταξιδεύει', worthReporting({ code: 500 }))

  // Το «Script error.» είναι ό,τι δίνει ο περιηγητής για σφάλμα άλλης
  // προέλευσης: χωρίς μήνυμα, χωρίς στοίβα, χωρίς καμία πληροφορία.
  ok('σφάλμα άλλης προέλευσης δεν ταξιδεύει', !worthReporting(new Error('Script error.')))
  ok('…ούτε ως σκέτο κείμενο', !worthReporting('Script error'))
  ok('σφάλμα χωρίς μήνυμα και χωρίς στοίβα δεν ταξιδεύει',
     !worthReporting(Object.assign(new Error(''), { stack: '' })))
  ok('κενό κείμενο δεν ταξιδεύει', !worthReporting('   '))
  ok('κενή απόρριψη promise δεν ταξιδεύει', !worthReporting(null) && !worthReporting(undefined))

  // Αναμενόμενες auth καταστάσεις: θόρυβος, όχι bug. Δεν ταξιδεύουν στο Sentry.
  ok('λάθος κωδικός login δεν ταξιδεύει',
     !worthReporting(Object.assign(new Error('Invalid login credentials'), { name: 'AuthApiError' })))
  ok('retryable fetch του auth δεν ταξιδεύει',
     !worthReporting(Object.assign(new Error('Failed to fetch'), { name: 'AuthRetryableFetchError' })))
  ok('…ούτε ως σκέτο κείμενο', !worthReporting('Invalid login credentials'))
  // Αλλά ένα ΑΛΗΘΙΝΟ σφάλμα ταξιδεύει κανονικά — το φίλτρο είναι στενό.
  ok('αληθινό σφάλμα ταξιδεύει', worthReporting(new Error('Cannot read properties of undefined')))

  // ΚΩΔΙΚΑΣ ΠΟΥ ΔΕΝ ΕΙΝΑΙ ΔΙΚΟΣ ΜΑΣ (Sentry 22/12/2026, τα δύο ανοιχτά θέματα
  // παραγωγής): επέκταση του Chrome (PROPERWISE-E) και το σενάριο που βάζει ο
  // εσωτερικός περιηγητής του Facebook/Instagram στο Android (PROPERWISE-F).
  // Οι στοίβες, όπως ήρθαν:
  ok('σφάλμα επέκτασης του Chrome δεν ταξιδεύει', !worthReporting(Object.assign(
    new Error('Window message "chrome: call method" timed out.'),
    { stack: 'Error: Window message "chrome: call method" timed out.\n    at chrome-extension://cldmemdnllncchfahbcnjijheaolemfk/assets/js/ff-content.js:13:102451' })))
  ok('σφάλμα του εσωτερικού περιηγητή εφαρμογής δεν ταξιδεύει', !worthReporting(Object.assign(
    new Error('Error invoking postMessage: Java object is gone'),
    { stack: 'Error: Error invoking postMessage: Java object is gone\n    at sendDataToNative (iabjs://navigation_performance_logger_android:1:11722)\n    at sendBeforeUnloadMessage (iabjs://navigation_performance_logger_android:1:15376)\n    at iabjs://navigation_performance_logger_android:1:20806' })))
  ok('σφάλμα επέκτασης του Firefox και του Safari δεν ταξιδεύει',
    !worthReporting(Object.assign(new Error('x'), { stack: 'Error: x\n    at f (moz-extension://abc/content.js:1:1)' }))
    && !worthReporting(Object.assign(new Error('x'), { stack: 'x@safari-web-extension://abc/c.js:1:1' })))
  // Αρκεί ΕΝΑ καρέ από τον δικό μας κώδικα για να ταξιδέψει: η επέκταση μπορεί
  // να κάλεσε συνάρτησή μας που έσκασε.
  ok('μικτή στοίβα με καρέ της σελίδας ταξιδεύει', worthReporting(Object.assign(new Error('x'), {
    stack: 'Error: x\n    at a (https://properwise.gr/_next/static/chunks/abc.js:1:1)\n    at b (chrome-extension://abc/c.js:1:1)' })))
}

// ═══ Η ΥΠΟΣΧΕΣΗ ΤΗΣ ΑΠΟΣΤΟΛΗΣ ═════════════════════════════════════════════
// Στον διακομιστή η συνάρτηση τελειώνει μόλις απαντήσει η διαδρομή. Ενας
// φάκελος που δεν περιμένει κανείς χάνεται. Γι' αυτό ο αναφορέας επιστρέφει
// υπόσχεση που ΔΕΝ απορρίπτεται ποτέ: το `await` της δεν μπορεί να ρίξει τίποτα.
async function asyncChecks() {
  const isThenable = (v: unknown) => !!v && typeof (v as { then?: unknown }).then === 'function'
  {
    let a: unknown, b: unknown, c: unknown
    withCapture(DSN, () => { a = captureError(new Error('υπόσχεση με DSN')) })
    withCapture(undefined, () => { b = captureError(new Error('υπόσχεση χωρίς DSN')) })
    withCapture('όχι-έγκυρο-dsn', () => { c = captureError(new Error('υπόσχεση με άκυρο DSN')) })
    ok('επιστρέφει υπόσχεση με DSN, χωρίς DSN και με άκυρο DSN', isThenable(a) && isThenable(b) && isThenable(c))
    await Promise.all([a, b, c])
  }

  /** Ο αναφορέας με δικό μας fetch, για όσο κρατά το `fn`. */
  async function withFetch(stub: typeof fetch, fn: () => Promise<void>) {
    const realFetch = globalThis.fetch
    const realDsn = process.env.NEXT_PUBLIC_SENTRY_DSN
    const realLog = console.error
    process.env.NEXT_PUBLIC_SENTRY_DSN = DSN
    globalThis.fetch = stub
    console.error = () => {}
    try { await fn() } finally {
      globalThis.fetch = realFetch
      console.error = realLog
      if (realDsn === undefined) delete process.env.NEXT_PUBLIC_SENTRY_DSN
      else process.env.NEXT_PUBLIC_SENTRY_DSN = realDsn
    }
  }

  let rejectedOk = false
  await withFetch((() => Promise.reject(new Error('δίκτυο'))) as unknown as typeof fetch, async () => {
    try { await captureError(new Error('fetch που απορρίπτει')); rejectedOk = true } catch { rejectedOk = false }
  })
  ok('fetch που απορρίπτει: το await επιλύεται', rejectedOk)

  let syncOk = false
  await withFetch((() => { throw new Error('σύγχρονο') }) as unknown as typeof fetch, async () => {
    try { await captureError(new Error('fetch που πετάει σύγχρονα')); syncOk = true } catch { syncOk = false }
  })
  ok('fetch που πετάει σύγχρονα: ούτε εξαίρεση ούτε απόρριψη', syncOk)

  // Η ΣΕΙΡΑ: το `await` περιμένει να φύγει ο φάκελος, όχι λιγότερο.
  let release: () => void = () => {}
  const pending = new Promise<Response>(res => { release = () => res(new Response('')) })
  let settled = false
  await withFetch((() => pending) as unknown as typeof fetch, async () => {
    const p = captureError(new Error('η σειρά της αποστολής')).then(() => { settled = true })
    await new Promise(r => setTimeout(r, 5))
    ok('το await δεν επιλύεται πριν φύγει ο φάκελος', !settled)
    release()
    await p
    ok('…και επιλύεται μόλις φύγει', settled)
  })
}

asyncChecks().then(() => {
  console.log(`observability/report.test.ts: ${passed} passed, ${failed} failed`)
  if (failed > 0) process.exit(1)
})
