// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΙΝΗΤΗΡΑΣ ΤΟΥ ΣΥΓΧΡΟΝΙΣΜΟΥ myDATA: ΜΙΑ ΟΥΡΑ ΑΝΑ ΠΕΛΑΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η συνάρτηση `mydata-sync` δίνει τρία πράγματα: πρόσβαση στη βάση (`Store`),
// `fetch` και ρολόι. Ολη η σειρά των βημάτων ζει εδώ και δοκιμάζεται με ψεύτικη
// βάση και τον ψεύτικο διακομιστή ΑΑΔΕ (scripts/mydata-fake/server.mjs), χωρίς
// Deno και χωρίς δίκτυο προς τα έξω.
//
// ΚΑΝΟΝΕΣ ΠΟΥ ΚΡΑΤΑ (σχέδιο ιδιοκτήτη 23/11/2026, «Πίνακας περιπτώσεων»):
//   · ΚΑΘΕ ΑΝΤΛΗΣΗ ΓΙΑ ΕΝΑΝ ΠΕΛΑΤΗ (ιδιοκτήτης 24/11/2026: «Όχι όλων των
//     πελατών, ξεχωριστά του κάθε πελάτη»). Ο λογιστής διαλέγει τον πελάτη· η
//     βάση δίνει μίσθωση (`begin`) ΓΙΑ ΑΥΤΟΝ και οι στόχοι είναι μόνο η δική
//     του άδεια. Αν η βάση δώσει άλλο πλήθος από έναν, δεν ζητείται τίποτα.
//     Ενα τρέξιμο ανά λογιστή τη φορά: δεύτερο παίρνει «busy» και φεύγει.
//   · ΜΟΝΟ Ο ΛΗΠΤΗΣ: entityVatNumber είναι μόνο το ΑΦΜ του πελάτη και κάθε
//     παραστατικό με άλλο ΑΦΜ λήπτη πετιέται εδώ. Το ΑΦΜ λήπτη φεύγει με κάθε
//     παραστατικό και η βάση το ξαναελέγχει (`recipient_afm`).
//   · Η ΣΥΝΑΙΝΕΣΗ ΕΛΕΓΧΕΤΑΙ ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΚΛΗΣΗ ΣΤΗΝ ΑΑΔΕ, όχι μία φορά στην
//     αρχή: πελάτης που πάτησε «Ανάκληση» στη μέση του τρεξίματος δεν
//     ξαναζητείται ούτε μία σελίδα.
//   · ΤΟ 401 (κλειδί που δεν ισχύει) αφορά τον λογιστή, όχι τον πελάτη: η
//     κάρτα ξεχνά το κλειδί της μνήμης.
//   · ΣΤΑΔΙΑΚΑ: μόνο ΜΑΡΚ μετά τον τελευταίο. Ο ΜΑΡΚ προχωρά μόνο όταν
//     τελειώσουν ΟΛΕΣ οι σελίδες· ως τότε κρατιέται το σημείο συνέχισης
//     (nextPartitionKey/nextRowKey), ώστε ένα κόψιμο να συνεχίζει από εκεί.
//   · ΟΡΙΟ ΧΡΟΝΟΥ: οι συναρτήσεις άκρου κόβονται. Ο κινητήρας σταματά πριν από
//     το όριο και επιστρέφει `partial`. Τίποτα δεν προγραμματίζεται για
//     αργότερα: η οθόνη του λογιστή ξαναπατά όσο είναι ανοιχτή η καρτέλα και
//     κάθε πελάτης συνεχίζει από το σημείο συνέχισης (`resume`).
//   · Ε2 (απόφαση ιδιοκτήτη 24/11/2026): ΤΟ ΚΛΕΙΔΙ ΔΕΝ ΦΥΛΑΣΣΕΤΑΙ ΠΟΥΘΕΝΑ. Τα
//     διαπιστευτήρια έρχονται ως όρισμα, από το σώμα της κλήσης που ξεκίνησε ο
//     ίδιος ο λογιστής, μπαίνουν μόνο στις κεφαλίδες της ΑΑΔΕ και δεν περνούν
//     σε καμία μέθοδο του `Store`. Χωρίς πρόσωπο (`actor`) δεν τρέχει τίποτα.
//   · ΤΙΠΟΤΑ ΔΕΝ ΧΑΝΕΤΑΙ ΣΙΩΠΗΛΑ: παραστατικό που η ανάγνωση δεν δέχτηκε μπαίνει
//     σε καραντίνα, ο ΜΑΡΚ σταματά ΠΡΙΝ από αυτό (ή δεν προχωρά καθόλου, όταν
//     ούτε ο ΜΑΡΚ του διαβάζεται), ο πελάτης φαίνεται «Θέλει έλεγχο» και
//     φεύγει ειδοποίηση σε εμάς μόνο με κωδικό.
//   · ΙΔΙΟ ΕΡΩΤΗΜΑ ΣΕ ΟΛΗ ΤΗ ΣΕΛΙΔΟΠΟΙΗΣΗ: το `dateTo` παγώνει μέσα στο σημείο
//     συνέχισης, ώστε μια συνέχιση την άλλη μέρα να στέλνει το token με το
//     ερώτημα που το γέννησε.
//   · ΔΕΥΤΕΡΟ ΠΕΡΑΣΜΑ ΜΕ ΤΑΒΑΝΙ (έλεγχος 23/12/2026): το παγωμένο `dateTo`
//     αφήνει απέξω ό,τι εκδόθηκε μετά από αυτό. Αν η σελιδοποίηση κράτησε πάνω
//     από ένα τρέξιμο ή άλλαξε μέρα, ένα τέτοιο παραστατικό μπορεί να έχει ΜΑΡΚ
//     κάτω από τον μεγαλύτερο που είδαμε (το παλιό παραστατικό που διαβιβάστηκε
//     αργότερα) και θα χανόταν σιωπηλά όταν προχωρούσε ο ΜΑΡΚ. Γι' αυτό, πριν
//     προχωρήσει, ξαναζητείται το ίδιο εύρος με `maxMark` = ο μεγαλύτερος που
//     είδαμε και σημερινό `dateTo`. Ο ΜΑΡΚ δίνεται αύξων στη διαβίβαση, άρα κάτω
//     από το ταβάνι δεν μπαίνει τίποτα νέο: το δεύτερο πέρασμα είναι σταθερό
//     σύνολο, όσες μέρες κι αν κρατήσει. Τα διπλά τα κρατά έξω η βάση
//     (`on conflict (client_afm, mark) do nothing`). Ενα τρέξιμο χωρίς
//     αποθηκευμένη συνέχεια, μέσα στην ίδια μέρα, δεν κάνει δεύτερο πέρασμα.
//     Το δεύτερο πέρασμα ξεκινά από το `windowFrom` και όχι από την επόμενη
//     μέρα του παγωμένου `dateTo`: η σειρά της σελιδοποίησης της ΑΑΔΕ δεν είναι
//     γραμμένη πουθενά, οπότε ένα παλιό παραστατικό που διαβιβάστηκε ΕΝΩ
//     κρατούσε η συνέχεια μπορεί να έπεσε σε σελίδα που είχε ήδη περάσει.
//     ΤΙ ΛΕΕΙ Η v2.0.2 (έλεγχος 24/12/2026, §4.2.6 σελ. 18–19): `mark` = «ΜΑΡΚ
//     μεγαλύτερο της παραμέτρου» (αυστηρά)· `maxMark` = «όσες εγγραφές έχουν
//     ΜΑΡΚ μικρότερο ή ίσο αυτή της τιμής» (άρα το ταβάνι ξαναφέρνει και τον ίδιο
//     τον `seen`· τα διπλά τα κρατά έξω η βάση)· `dateFrom`/`dateTo` = εύρος της
//     «ημερομηνίας έκδοσης». Για τη σειρά των σελίδων και για το αν ο ΜΑΡΚ
//     αυξάνει με τη διαβίβαση το έγγραφο ΔΕΝ λέει τίποτα· το `minMark` πιο κάτω
//     μένει ως δίχτυ.
//     Κοστίζει όσες σελίδες το πρώτο, μόνο στην πρώτη άντληση με μεγάλο
//     όγκο· τα παραστατικά γράφονται ήδη από το πρώτο, μόνο ο ΜΑΡΚ περιμένει.
// ═══════════════════════════════════════════════════════════════════════════
import {
  parseRequestedDoc, toInboxDoc, classifyHttp, retryDelayMs, requestDocsUrl, aadeHeaders,
  athensIso, maxMark, safeErrorCode, type ContinuationToken, type ErrorCode, type ParseError, type InvalidDoc,
} from './mydata.ts'
import { classifyDoc, type ClassifyRules, type ProviderHistory, type Reason } from './mydataClassify.ts'
import { KIND_CATEGORY, providerName, registryWith, type ProviderVerification } from '../../../lib/mydata/providers.ts'

/** Τα διαπιστευτήρια του λογιστή, μόνο για τη διάρκεια μιας κλήσης. */
export interface Credentials {
  aadeUserId: string
  key: string
}

/** Ιδια μορφή με τον έλεγχο της συνάρτησης άκρου. */
export const KEY_RE = /^[A-Za-z0-9]{16,200}$/
export const USER_RE = /^\S{1,100}$/
/** Το id του πελάτη (uuid του χρήστη). Ενα, ποτέ λίστα ή μοτίβο. */
export const CLIENT_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Η πύλη της συνάρτησης άκρου, με ό,τι απάντησε η βάση στο JWT του λογιστή
 * (`mydata_clients_status`): ο πελάτης είναι δικός του, με ενεργή άδεια,
 * επιβεβαιωμένο ΑΦΜ και `planOk`: πακέτο από «Ιδιοκτήτης+» ή ζωντανή σύνδεση με
 * αυτόν τον λογιστή (`private.mydata_client_ok`, απόφαση ιδιοκτήτη 21/12/2026).
 * Η βάση το ξαναελέγχει στη `mydata_sync_begin`.
 */
export function clientCanFetch(rows: unknown, clientId: string): boolean {
  if (!Array.isArray(rows) || !CLIENT_RE.test(clientId)) return false
  return rows.some(r => {
    const x = r as { ownerId?: unknown; consent?: unknown; afmConfirmed?: unknown; planOk?: unknown } | null
    return !!x && x.ownerId === clientId && x.consent === true && x.afmConfirmed === true && x.planOk === true
  })
}

export interface Target {
  consentId: string
  afm: string
  windowFrom: string
  lastMark: string
  resume: Resume | null
  /** Η άδεια είναι του ίδιου του ιδιοκτήτη, με το δικό του κλειδί (7/12/2026). */
  own?: boolean
}

/**
 * Το σημείο συνέχισης. `dateTo` παγώνει το ερώτημα· `capMark` είναι ο
 * μεγαλύτερος ΜΑΡΚ που επιτρέπεται να γραφτεί ως «τελευταίος» (κάτω από το
 * πρώτο παραστατικό σε καραντίνα) και `block` σημαίνει ότι ο ΜΑΡΚ δεν προχωρά
 * καθόλου (άκυρο χωρίς αναγνώσιμο ΜΑΡΚ).
 */
export interface Resume {
  /** Κενό μαζί με το `rowKey`: το δεύτερο πέρασμα δεν έχει ακόμη ζητήσει σελίδα. */
  partitionKey: string
  rowKey: string
  fromMark: string
  maxMark: string
  dateTo?: string
  capMark?: string | null
  block?: boolean
  /** Το ταβάνι του δεύτερου περάσματος (`maxMark` της RequestDocs). Χωρίς αυτό: πρώτο πέρασμα. */
  verify?: string | null
}

/** Ο μικρότερος από δύο ΜΑΡΚ, με BigInt. */
const minMark = (a: string, b: string): string => (BigInt(a) < BigInt(b) ? a : b)

export interface IngestDoc {
  mark: string
  /** Το ΑΦΜ λήπτη όπως ήρθε από την ΑΑΔΕ. Η βάση δεν γράφει παραστατικό με άλλο από της άδειας. */
  recipient_afm: string
  counterpart_afm: string
  counterpart_name: string | null
  doc_type: string
  series: string
  aa: string
  issue_date: string
  title: string
  net_cents: number
  vat_cents: number
  gross_cents: number
  is_credit: boolean
  cancelled: boolean
  cancellation_mark: string | null
  /** Θωράκιση: ο ΜΑΡΚ του αρχικού παραστατικού για συσχετιζόμενο πιστωτικό. */
  correlated_mark: string | null
  /**
   * Α2. `auto`: η βάση το καταχωρεί χωρίς πάτημα, αν ο πελάτης έχει ΕΝΑ ακίνητο
   * (αλλιώς το κρατά για έλεγχο με `pick_property`). `review`: περιμένει τον
   * χρήστη με την κατηγορία προσυμπληρωμένη. Οι απορρίψεις δεν φτάνουν εδώ.
   */
  tier: 'auto' | 'review'
  /** slug της ταξινομίας, ή null. */
  category: string | null
  /** Η ετικέτα και η ομάδα της κατηγορίας του μητρώου (για το `auto` και για το ταίριασμα με χειροκίνητη δαπάνη). */
  category_label: string | null
  expense_group: string | null
  /** Το όνομα του παρόχου από το μητρώο, για το «Πάροχος» της δαπάνης. */
  vendor: string | null
  reasons: Reason[]
}

export interface IngestInput {
  lease: string
  consentId: string
  docs: IngestDoc[]
  cancels: { invoice_mark: string; cancellation_mark: string }[]
  quarantine: InvalidDoc[]
  /** Α2: πόσα δεν αφορούν ακίνητα. Μόνο το πλήθος· τίποτα άλλο δεν αποθηκεύεται. */
  rejected: number
  /** Πόσα ήρθαν από την ΑΑΔΕ σε αυτή τη σελίδα (για το αρχείο πρόσβασης). */
  fetched: number
  /** null: ο ΜΑΡΚ δεν προχωρά. */
  maxMark: string | null
  resume: Target['resume']
  done: boolean
}

/** Η βάση, όπως τη χρειάζεται ο κινητήρας. Κάθε μέθοδος ελέγχει μόνη της ό,τι γράφει. */
export interface Store {
  /** Μόνο χειροκίνητο τρέξιμο, που το ξεκινά ο ίδιος ο λογιστής (Ε2), για ΕΝΑΝ πελάτη. */
  begin(accountantId: string, clientId: string, actor: string): Promise<{ ok: true; lease: string } | { ok: false; reason: string; retryAt?: string | null }>
  /** Μόνο η άδεια του πελάτη της μίσθωσης. */
  targets(accountantId: string, lease: string): Promise<Target[]>
  consentLive(consentId: string, lease: string): Promise<boolean>
  ingest(input: IngestInput): Promise<{ ok: boolean; added: number }>
  /** Η βάση γράφει την κατάσταση του πελάτη. */
  clientDone(lease: string, consentId: string, error: ErrorCode | null, added: number, more: boolean): Promise<void>
  /** `partial`: έμειναν πελάτες ή σελίδες· το επόμενο πάτημα δεν περιμένει το όριο των 5 λεπτών. */
  end(accountantId: string, lease: string, error: ErrorCode | null, added: number, partial: boolean): Promise<void>
  /**
   * Α2: τα επιβεβαιωμένα παραστατικά του πελάτη ανά ΑΦΜ εκδότη (πλήθος, μέσος
   * όρος, τελευταία κατηγορία). Χωρίς αυτό κανείς δεν είναι «γνωστός» και όλα
   * πάνε για έλεγχο: η έλλειψη δεν χαλαρώνει τίποτα.
   */
  providerStats?(lease: string, consentId: string): Promise<Record<string, ProviderHistory>>
  /**
   * Γ1: οι πάροχοι που επαλήθευσε άνθρωπος στην οθόνη «Πάροχοι»
   * (`verified_providers()`). Χωρίς αυτό, ή αν αποτύχει, μετρά μόνο το
   * `checkedAt` του αρχείου: η έλλειψη δεν χαλαρώνει τίποτα.
   */
  verifiedProviders?(): Promise<ProviderVerification[]>
}

export interface EngineDeps {
  store: Store
  fetch: (url: string, init: { headers: Record<string, string>; signal?: AbortSignal }) => Promise<{ status: number; text(): Promise<string>; headers: { get(n: string): string | null } }>
  base: string
  now: () => Date
  sleep: (ms: number) => Promise<void>
  /** Πότε πρέπει να έχει σταματήσει το τρέξιμο (χιλιοστά epoch). */
  deadline: number
  /** Σφάλμα σχήματος: η ΑΑΔΕ άλλαξε κάτι. Ποτέ με σώμα απάντησης ή ΑΦΜ. */
  alert?: (code: ParseError | 'invalid_invoice', aadeCodes: string[]) => void
  rand?: () => number
  /** Για δοκιμές: λίστα «δεν αφορά ακίνητα» άλλη από του αποθετηρίου. */
  classifyRules?: ClassifyRules
  /** Σελίδες ανά πελάτη σε αυτό το τρέξιμο (αυτόματη άντληση: λιγότερες, mydataAuto.ts). */
  maxPages?: number
  /** Απόσταση ανάμεσα σε δύο αιτήματα (αυτόματη άντληση: μεγαλύτερη). */
  gapMs?: number
}

/** Πόσες προσπάθειες για 429 / 5xx / κενό σώμα / δίκτυο. */
export const ATTEMPTS = 3
/** Ελάχιστη απόσταση ανάμεσα σε δύο αιτήματα του ίδιου λογιστή προς την ΑΑΔΕ. */
export const GAP_MS = 300
/** Πόσες σελίδες ανά πελάτη σε ένα τρέξιμο· οι υπόλοιπες συνεχίζουν στο επόμενο. */
export const MAX_PAGES = 30
/** Πόσο χρόνο αφήνουμε πριν το όριο για να γραφτεί η κατάσταση. */
export const RESERVE_MS = 8000
const REQUEST_TIMEOUT_MS = 25_000

/** Ο κώδικας του σφάλματος ανάγνωσης που αξίζει ειδοποίηση σε εμάς. */
export const ALERT_ON: ReadonlySet<ParseError> = new Set(['unexpected_root', 'unknown_element', 'invalid_token', 'doctype'])

/** Τα παροδικά σφάλματα: ο λογιστής ξαναπατά σε λίγο (καμία αυτόματη επανάληψη, Ε2). */
export const TRANSIENT: ReadonlySet<ErrorCode> = new Set(['rate', 'server', 'empty', 'network', 'timeout', 'unknown'])

export interface RunResult {
  ok: boolean
  reason?: string
  retryAt?: string | null
  clients: number
  added: number
  failed: number
  partial: boolean
  /** Το σφάλμα του πελάτη του τρεξίματος (ένας πελάτης ανά τρέξιμο), για την οθόνη. */
  error?: ErrorCode | null
  /**
   * Η ΑΑΔΕ απάντησε 200 σε τουλάχιστον ένα αίτημα με αυτά τα διαπιστευτήρια.
   * Μόνο τότε φυλάγεται νέο κλειδί (Ε2β): 429, 5xx ή δίκτυο δεν λένε τίποτα για το κλειδί.
   */
  keyAccepted?: boolean
}

type Fetched = { kind: 'ok'; body: string } | { kind: 'fail'; code: ErrorCode; fatal: boolean; retryAfterSec?: number }

/**
 * Πάνω από τόσο Retry-After δεν περιμένουμε μέσα στη συνάρτηση. Ζωντανή δοκιμή
 * 8/12/2026: το δοκιμαστικό της ΑΑΔΕ απαντά 429 με «Try again in 275 seconds»,
 * οπότε δύο αναμονές των 60″ θα έκαιγαν το όριο των 150″ για ένα ακόμη 429.
 * Ο χρήστης βλέπει πότε να ξαναπατήσει (`retryAt`).
 */
export const MAX_RATE_WAIT_SEC = 10

/** Ο κωδικός ResponseDoc της ΑΑΔΕ για «ο χρήστης δεν έχει εξουσιοδότηση για αυτό το ΑΦΜ» (ζωντανή δοκιμή 8/12/2026). */
export const AADE_NOT_AUTHORIZED = '105'

async function fetchPage(d: EngineDeps, url: string, headers: Record<string, string>): Promise<Fetched> {
  let last: Fetched = { kind: 'fail', code: 'network', fatal: false }
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    let retryAfter: string | null = null
    try {
      // Το αίτημα κόβεται στο μικρότερο από τα 25″ και το υπόλοιπο του χρόνου
      // (πριν από το αποθεματικό): αλλιώς τρεις προσπάθειες ξεπερνούν το όριο
      // της συνάρτησης άκρου και η κατάσταση δεν γράφεται ποτέ.
      const left = d.deadline - RESERVE_MS - Date.now()
      if (left <= 0) { last = { kind: 'fail', code: 'timeout', fatal: false }; break }
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null
      const timer = ctrl ? setTimeout(() => ctrl.abort(), Math.min(REQUEST_TIMEOUT_MS, left)) : null
      let res
      try { res = await d.fetch(url, { headers, signal: ctrl?.signal }) } finally { if (timer) clearTimeout(timer) }
      const body = await res.text()
      const v = classifyHttp(res.status, body)
      if (v.code === 'ok') return { kind: 'ok', body }
      last = { kind: 'fail', code: v.code, fatal: v.fatal }
      if (!v.retry) return last
      retryAfter = res.headers.get('retry-after')
      const sec = retryAfter !== null && /^\d{1,6}$/.test(retryAfter.trim()) ? Number(retryAfter.trim()) : null
      if (v.code === 'rate' && sec !== null && sec > MAX_RATE_WAIT_SEC) return { ...last, retryAfterSec: sec }
    } catch (e) {
      last = { kind: 'fail', code: (e as { name?: string })?.name === 'AbortError' ? 'timeout' : 'network', fatal: false }
    }
    const wait = retryDelayMs(attempt, retryAfter, d.rand ? d.rand() : Math.random())
    if (attempt === ATTEMPTS - 1 || Date.now() + wait > d.deadline - RESERVE_MS) break
    await d.sleep(wait)
  }
  return last
}

/**
 * Μία άντληση για ΕΝΑΝ πελάτη του λογιστή. Επιστρέφει πάντα αποτέλεσμα· δεν πετά.
 * Κανένα μήνυμα εδώ δεν περιέχει κλειδί, ΑΦΜ ή σώμα απάντησης.
 */
export async function runClient(d: EngineDeps, accountantId: string, clientId: string, creds: Credentials | null, actor: string): Promise<RunResult> {
  const out: RunResult = { ok: false, clients: 0, added: 0, failed: 0, partial: false }
  if (!actor) return { ...out, reason: 'no_actor' }
  if (!clientId) return { ...out, reason: 'no_client' }
  if (!creds || !USER_RE.test(creds.aadeUserId) || !KEY_RE.test(creds.key)) return { ...out, reason: 'no_key' }
  const begun = await d.store.begin(accountantId, clientId, actor)
  if (!begun.ok) return { ...out, reason: begun.reason, retryAt: begun.retryAt ?? null }
  const lease = begun.lease
  let connError: ErrorCode | null = null
  out.keyAccepted = false
  try {
    const headers = aadeHeaders(creds.aadeUserId, creds.key)
    const targets = await d.store.targets(accountantId, lease)
    // ΕΝΑΣ ΠΕΛΑΤΗΣ ΑΚΡΙΒΩΣ. Κανένας: η άδεια δεν ισχύει. Περισσότεροι: η βάση
    // δεν σεβάστηκε τη μίσθωση και δεν ζητείται τίποτα από κανέναν.
    if (targets.length !== 1) {
      out.reason = targets.length === 0 ? 'no_consent' : 'not_one_client'
      return out
    }
    let lastRequest = 0
    // Γ1: οι επαληθεύσεις μία φορά ανά τρέξιμο. Αποτυχία = μόνο το `checkedAt`.
    const verified = d.store.verifiedProviders ? await d.store.verifiedProviders().catch(() => []) : []

    for (let ti = 0; ti < targets.length; ti++) {
      const t = targets[ti]
      if (Date.now() > d.deadline - RESERVE_MS) { out.partial = true; break }
      out.clients++
      let added = 0
      let error: ErrorCode | null = null
      let more = false
      const fromMark = t.resume?.fromMark ?? t.lastMark
      let seen = t.resume?.maxMark ?? t.lastMark
      // Το ερώτημα παγώνει για όλη τη σελιδοποίηση, ακόμη και μετά από διακοπή.
      let dateTo = t.resume?.dateTo ?? athensIso(d.now())
      let capMark: string | null = t.resume?.capMark ?? null
      let block = t.resume?.block === true
      let quarantined = false
      // Το ταβάνι του δεύτερου περάσματος· null στο πρώτο.
      let verify: string | null = t.resume?.verify && /^\d{1,19}$/.test(t.resume.verify) ? t.resume.verify : null
      let next: ContinuationToken | null = t.resume && t.resume.partitionKey && t.resume.rowKey
        ? { partitionKey: t.resume.partitionKey, rowKey: t.resume.rowKey } : null
      // Το πρώτο πέρασμα συνεχίζει σελιδοποίηση άλλου τρεξίματος: θέλει δεύτερο.
      const spanned = verify === null && next !== null
      try {
        // Α2: το ιστορικό μία φορά ανά πελάτη. Μέσα στο ίδιο τρέξιμο ένας νέος
        // πάροχος μένει νέος για όλα του τα παραστατικά (πιο αυστηρό, όχι πιο χαλαρό).
        const history = d.store.providerStats ? await d.store.providerStats(lease, t.consentId) : {}
        const rules = d.classifyRules?.registry ? d.classifyRules : { ...d.classifyRules, registry: registryWith(verified) }
        for (let page = 0; ; page++) {
          if (page >= (d.maxPages ?? MAX_PAGES) || Date.now() > d.deadline - RESERVE_MS) { more = true; out.partial = true; break }
          // Η ΣΥΝΑΙΝΕΣΗ, ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΣΕΛΙΔΑ.
          if (!await d.store.consentLive(t.consentId, lease)) { error = 'not_linked'; break }
          const wait = lastRequest + (d.gapMs ?? GAP_MS) - Date.now()
          if (wait > 0) await d.sleep(wait)
          lastRequest = Date.now()
          const url = requestDocsUrl(d.base, {
            mark: fromMark, entityVatNumber: t.afm, dateFrom: t.windowFrom, dateTo, next, own: t.own === true, maxMark: verify,
          })
          const got = await fetchPage(d, url, headers)
          if (got.kind === 'fail') {
            error = got.code
            if (got.fatal) connError = got.code
            if (got.retryAfterSec !== undefined) out.retryAt = new Date(d.now().getTime() + got.retryAfterSec * 1000).toISOString()
            break
          }
          out.keyAccepted = true
          const parsed = parseRequestedDoc(got.body)
          if (!parsed.ok) {
            // 105: το ΑΦΜ δεν έχει εξουσιοδοτήσει αυτόν τον χρήστη (στο myAADE).
            error = parsed.error !== 'aade_error' ? 'parse'
              : (parsed.aadeCodes ?? []).includes(AADE_NOT_AUTHORIZED) ? 'forbidden' : 'aade_error'
            if (ALERT_ON.has(parsed.error)) d.alert?.(parsed.error, parsed.aadeCodes ?? [])
            break
          }
          const docs: IngestDoc[] = []
          let rejected = 0
          for (const inv of parsed.invoices) {
            // ΜΟΝΟ Ο ΛΗΠΤΗΣ: άλλο ΑΦΜ λήπτη δεν φτάνει πουθενά (και το toInboxDoc το πετά).
            if (inv.counterpartAfm !== t.afm) continue
            const m = toInboxDoc(inv, t.afm)
            if (m.kind !== 'doc') continue
            const v = classifyDoc({
              counterpartAfm: m.counterpartAfm, docType: m.docType, netCents: m.netCents, vatCents: m.vatCents,
              grossCents: m.grossCents, credit: m.credit, amountsClose: m.amountsClose,
            }, history[m.counterpartAfm] ?? null, rules)
            // ΑΠΟΡΡΙΨΗ ΧΩΡΙΣ ΑΠΟΘΗΚΕΥΣΗ: ούτε όνομα ούτε ποσό φεύγουν προς τη βάση.
            if (v.tier === 'reject') { rejected++; continue }
            const cat = v.tier === 'auto' && v.kind ? KIND_CATEGORY[v.kind] : null
            // Η ετικέτα πάει και στο «για έλεγχο»: η βάση ψάχνει χειροκίνητη δαπάνη
            // της ίδιας κατηγορίας (θωράκιση 24/11/2026). Το `tier` κρίνει το αυτόματο.
            const known = v.kind ? KIND_CATEGORY[v.kind] : null
            docs.push({
              mark: m.mark, recipient_afm: t.afm, counterpart_afm: m.counterpartAfm, counterpart_name: m.counterpartName,
              doc_type: m.docType, series: m.series, aa: m.aa, issue_date: m.issueDate, title: m.title,
              net_cents: m.netCents, vat_cents: m.vatCents, gross_cents: m.grossCents,
              is_credit: m.credit, cancelled: m.cancelled, cancellation_mark: m.cancellationMark,
              correlated_mark: m.correlatedMark,
              tier: cat ? 'auto' : 'review', category: v.category,
              category_label: known?.label ?? null, expense_group: known?.group ?? null,
              vendor: providerName(m.counterpartAfm, null), reasons: v.reasons,
            })
          }
          // Ο ΜΑΡΚ μετρά ΚΑΙ όσα δεν έγιναν δαπάνη: αλλιώς θα ζητιούνταν ξανά κάθε φορά.
          seen = maxMark([...parsed.invoices.map(i => i.mark), ...parsed.cancellations.map(c => c.cancellationMark)], seen)
          // Στο δεύτερο πέρασμα ο ΜΑΡΚ δεν ξεπερνά το ταβάνι, ακόμη κι αν η ΑΑΔΕ
          // αγνοήσει το maxMark: ό,τι είναι πάνω από αυτό ξαναζητείται την επόμενη φορά.
          if (verify !== null) seen = minMark(seen, verify)
          // ΚΑΡΑΝΤΙΝΑ: ο ΜΑΡΚ σταματά πριν από το πρώτο άκυρο, ώστε να ξαναζητηθεί.
          if (parsed.quarantine.length) {
            quarantined = true
            for (const q of parsed.quarantine) {
              if (q.mark === null) { block = true; continue }
              const below = (BigInt(q.mark) - BigInt(1)).toString()
              if (capMark === null || BigInt(below) < BigInt(capMark)) capMark = below
            }
          }
          const allowed = block ? null : (capMark !== null && BigInt(capMark) < BigInt(seen) ? capMark : seen)
          const legDone = parsed.next === null
          // ΔΕΥΤΕΡΟ ΠΕΡΑΣΜΑ: όταν το πρώτο τελείωσε αφού κράτησε πάνω από ένα
          // τρέξιμο ή άλλαξε μέρα, εφόσον βρήκε κάτι μετά τον ΜΑΡΚ αρχής.
          const toVerify = legDone && verify === null && (spanned || athensIso(d.now()) !== dateTo) && BigInt(seen) > BigInt(fromMark)
          const done = legDone && !toVerify
          const today = athensIso(d.now())
          const r = await d.store.ingest({
            lease, consentId: t.consentId, docs,
            cancels: parsed.cancellations.map(c => ({ invoice_mark: c.invoiceMark, cancellation_mark: c.cancellationMark })),
            quarantine: parsed.quarantine,
            rejected,
            fetched: parsed.invoices.length + parsed.cancellations.length + parsed.quarantine.length,
            maxMark: allowed,
            resume: done ? null : toVerify ? {
              partitionKey: '', rowKey: '', fromMark, maxMark: seen, dateTo: today, capMark, block, verify: seen,
            } : {
              partitionKey: parsed.next!.partitionKey, rowKey: parsed.next!.rowKey, fromMark, maxMark: seen,
              dateTo, capMark, block, verify,
            },
            done,
          })
          if (!r.ok) { error = 'not_linked'; break }
          added += r.added
          if (done) {
            // Τα άκυρα δεν περνούν ως «OK»: ο πελάτης θέλει έλεγχο και εμείς
            // μαθαίνουμε ότι η ΑΑΔΕ έστειλε κάτι που δεν διαβάζουμε.
            if (quarantined || block || capMark !== null) {
              error = 'quarantine'
              d.alert?.('invalid_invoice', [])
            }
            break
          }
          if (toVerify) {
            // Ιδιο εύρος από τον ίδιο ΜΑΡΚ, με ταβάνι και σημερινό dateTo.
            verify = seen
            dateTo = today
            next = null
            continue
          }
          next = parsed.next
        }
      } catch (e) {
        // Το σφάλμα του πελάτη μένει κωδικός· τίποτα άλλο δεν φεύγει.
        error = safeErrorCode((e as Error)?.message === 'bad_afm' ? 'no_afm' : 'unknown')
      }
      if (error) out.failed++
      out.error = error
      out.added += added
      await d.store.clientDone(lease, t.consentId, error, added, more)
      if (connError) break
    }
    out.ok = connError === null
    if (connError) out.reason = connError
    return out
  } finally {
    await d.store.end(accountantId, lease, connError, out.added, out.partial)
  }
}
