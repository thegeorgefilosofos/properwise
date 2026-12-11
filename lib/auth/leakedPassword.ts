// ═══════════════════════════════════════════════════════════════════════════
// ΔΙΑΡΡΕΥΣΑΝΤΕΣ ΚΩΔΙΚΟΙ — ΧΩΡΙΣ ΝΑ ΦΥΓΕΙ Ο ΚΩΔΙΚΟΣ ΑΠΟ ΤΟΝ ΠΕΡΙΗΓΗΤΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΚΕΝΟ. Ο ελεγκτής της Supabase προειδοποιεί ότι η προστασία διαρρευσάντων
// κωδικών είναι απενεργοποιημένη. Δεν είναι «ένα κλικ»: στη Supabase είναι
// χαρακτηριστικό ΕΠΙ ΠΛΗΡΩΜΗ. Το `lib/auth/password.ts` έβαλε στη θέση της μια
// τοπική λίστα δεκαοκτώ προφανών κωδικών — τίμια ενδιάμεση λύση, αλλά δεκαοκτώ
// έναντι εξακοσίων εκατομμυρίων.
//
// ΤΟ ΚΕΝΟ ΠΟΥ ΜΕΝΕΙ ΕΙΝΑΙ ΤΟ ΣΗΜΑΝΤΙΚΟ. Ο κίνδυνος δεν είναι ο αδύναμος
// κωδικός — αυτόν τον πιάνει η πολιτική ισχύος. Είναι ο ΙΣΧΥΡΟΣ κωδικός που ο
// χρήστης έχει ήδη χρησιμοποιήσει σε άλλη υπηρεσία που έσπασε. Το
// «Kalokairi2024!» περνά κάθε έλεγχο ισχύος και βρίσκεται σε λίστες διαρροών.
// Ο επιτιθέμενος δεν μαντεύει· δοκιμάζει ζεύγη email/κωδικού που ήδη ξέρει.
//
// Η ΛΥΣΗ ΕΙΝΑΙ ΔΩΡΕΑΝ ΚΑΙ ΠΙΟ ΙΔΙΩΤΙΚΗ ΑΠΟ ΤΗΝ ΕΠΙ ΠΛΗΡΩΜΗ. Το Have I Been
// Pwned δίνει «k-anonymity»: υπολογίζουμε SHA-1 του κωδικού ΤΟΠΙΚΑ και
// στέλνουμε ΜΟΝΟ τα πρώτα πέντε δεκαεξαδικά ψηφία. Ο διακομιστής γυρίζει κάθε
// διαρρεύσαντα κωδικό που αρχίζει έτσι — τυπικά 300 ως 900 υποψήφιους — και η
// σύγκριση γίνεται εδώ.
//
//     ο κωδικός                    ΔΕΝ φεύγει ποτέ
//     ο πλήρης κατακερματισμός     ΔΕΝ φεύγει ποτέ
//     φεύγουν 5 ψηφία              ταιριάζουν σε ~1 στους 900 κωδικούς
//
// Δεν χρειάζεται κλειδί, λογαριασμός ή συνδρομή.
//
// ΤΟ `Add-Padding` ΔΕΝ ΕΙΝΑΙ ΔΙΑΚΟΣΜΗΤΙΚΟ. Χωρίς αυτό, το ΜΕΓΕΘΟΣ της
// απάντησης διαφέρει ανά πρόθεμα και όποιος βλέπει την κρυπτογραφημένη κίνηση
// μπορεί να στενέψει το πρόθεμα από το μέγεθος. Με padding, όλες οι απαντήσεις
// γεμίζουν με ψεύτικες εγγραφές ώστε να μοιάζουν ίδιες. Οι ψεύτικες έχουν
// πλήθος μηδέν — γι' αυτό το μηδέν διαβάζεται ως «δεν βρέθηκε».
//
// ΑΠΟΤΥΓΧΑΝΕΙ ΑΝΟΙΧΤΑ ΚΑΙ ΑΥΤΟ ΕΙΝΑΙ ΑΠΟΦΑΣΗ. Αν το δίκτυο ή η υπηρεσία δεν
// απαντήσει, επιστρέφεται `null` και η εγγραφή προχωρά. Ένας έλεγχος
// βελτίωσης δεν επιτρέπεται να κλειδώσει έξω πραγματικό πελάτη επειδή έπεσε
// τρίτη υπηρεσία. Η πολιτική ισχύος από κάτω παραμένει υποχρεωτική.
// ═══════════════════════════════════════════════════════════════════════════

import { captureError } from '@/lib/observability/report'

/** Το αποτέλεσμα του ελέγχου. `null` = ο έλεγχος δεν έτρεξε (δίκτυο/υπηρεσία). */
export interface LeakCheck {
  /** Βρέθηκε σε γνωστή διαρροή; */
  leaked: boolean
  /** Σε πόσες καταγεγραμμένες διαρροές εμφανίστηκε. */
  count: number
}

const ENDPOINT = 'https://api.pwnedpasswords.com/range/'

/** SHA-1 σε κεφαλαία δεκαεξαδικά, με το Web Crypto του περιηγητή. */
async function sha1Hex(text: string): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) return null
  const bytes = new TextEncoder().encode(text)
  const digest = await subtle.digest('SHA-1', bytes)
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
}

/**
 * Γιατί ο έλεγχος δεν έδωσε απάντηση. Η υποβολή χρειάζεται τη διάκριση: η
 * υπηρεσία που σιώπησε αξίζει καταγραφή, ο περιηγητής χωρίς Web Crypto
 * (σελίδα εκτός HTTPS, πολύ παλιός περιηγητής) όχι, γιατί δεν είναι βλάβη.
 */
export type LeakOutcome =
  | { result: LeakCheck; reason: 'checked' }
  | { result: null; reason: 'skipped' | 'unsupported' | 'unavailable' | 'aborted' }

/** Ο έλεγχος με τον λόγο της αποτυχίας. Ο κωδικός δεν φεύγει από τη συσκευή. */
export async function checkLeakedPasswordDetailed(
  password: string,
  signal?: AbortSignal,
): Promise<LeakOutcome> {
  if (!password || password.length < 4) return { result: null, reason: 'skipped' }

  let hash: string | null
  try { hash = await sha1Hex(password) } catch { hash = null }
  if (!hash) return { result: null, reason: 'unsupported' }

  const prefix = hash.slice(0, 5)
  const suffix = hash.slice(5)

  let body: string
  try {
    const res = await fetch(ENDPOINT + prefix, {
      signal,
      headers: { 'Add-Padding': 'true' },
    })
    if (!res.ok) return { result: null, reason: 'unavailable' }
    body = await res.text()
  } catch {
    // δίκτυο, ακύρωση ή υπηρεσία εκτός: ανοιχτά
    return { result: null, reason: signal?.aborted ? 'aborted' : 'unavailable' }
  }

  return { result: parseRange(body, suffix), reason: 'checked' }
}

/**
 * Για την πύλη της υποβολής (`leakGate.ts`): `true` μόνο όταν η υπηρεσία
 * απάντησε «βρέθηκε». Ζει εδώ και όχι στην πύλη, ώστε η πύλη να μένει όσο πιο
 * ελαφριά γίνεται, γιατί φορτώνεται στατικά με τη σελίδα της εγγραφής ενώ
 * αυτό το αρχείο μόνο στην υποβολή.
 *
 * Η ΠΡΟΘΕΣΜΙΑ (`until`, χρόνος ρολογιού) έρχεται από την πύλη και η ακύρωση
 * στήνεται ΕΔΩ, όχι στην πύλη: εδώ τα bytes δεν βαραίνουν τη σελίδα. Αν το
 * αρχείο φόρτωσε μετά τη λήξη, το αίτημα ακυρώνεται αμέσως.
 *
 * Η σιωπή αναφέρεται επίσης εδώ: αίτημα που κόπηκε στην προθεσμία βγαίνει
 * `aborted` και αναφέρεται ως `timeout`. Ο περιηγητής χωρίς Web Crypto
 * (`unsupported`) δεν αναφέρεται, γιατί δεν είναι βλάβη της υπηρεσίας.
 */
export async function leakedForSubmit(password: string, until: number): Promise<boolean> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), Math.max(0, until - Date.now()))
  try {
    const o = await checkLeakedPasswordDetailed(password, ctl.signal)
    if (o.reason === 'unavailable') reportSubmitSilence('unavailable')
    if (o.reason === 'aborted') reportSubmitSilence('timeout')
    return o.reason === 'checked' && o.result.leaked
  } catch {
    return false                      // ποτέ απόρριψη: η πύλη δεν έχει δικό της catch
  } finally {
    clearTimeout(timer)
  }
}

const REPORTED_KEY = 'pw-leak-check-reported'
let reportedHere = false

/**
 * Η σιωπή της υπηρεσίας στην υποβολή, ΜΙΑ φορά ανά συνεδρία και μόνο με τον
 * λόγο: ούτε κωδικός, ούτε hash. Ο περιηγητής χωρίς Web Crypto δεν φτάνει
 * εδώ, γιατί δεν είναι βλάβη της υπηρεσίας.
 */
export function reportSubmitSilence(reason: 'timeout' | 'unavailable'): void {
  if (reportedHere) return
  reportedHere = true
  try {
    if (globalThis.sessionStorage?.getItem(REPORTED_KEY)) return
    globalThis.sessionStorage?.setItem(REPORTED_KEY, '1')
  } catch { /* ιδιωτική περιήγηση: αρκεί η σημαία της σελίδας */ }
  // Στατικό import: το αρχείο αυτό φορτώνει ήδη δυναμικά και η αναφορά είναι
  // ήδη στη σελίδα. Το δυναμικό import της εδώ πρόσθετε 0,3 KB στο /signup.
  void captureError(new Error('leaked-password check unavailable at submit'), { reason })
}

/**
 * Είναι ο κωδικός σε γνωστή διαρροή;
 *
 * @param password ο κωδικός — δεν φεύγει από τη συσκευή
 * @param signal   προαιρετική ακύρωση (ο χρήστης συνεχίζει να πληκτρολογεί)
 */
export async function checkLeakedPassword(
  password: string,
  signal?: AbortSignal,
): Promise<LeakCheck | null> {
  return (await checkLeakedPasswordDetailed(password, signal)).result
}

/**
 * Η ανάλυση της απάντησης, χωριστά ώστε να ελέγχεται χωρίς δίκτυο.
 *
 * Μορφή γραμμής: «<35 δεκαεξαδικά>:<πλήθος>». Οι γραμμές με πλήθος μηδέν είναι
 * το padding και αγνοούνται — αλλιώς κάθε κωδικός θα έβγαινε διαρρεύσας.
 */
export function parseRange(body: string, suffix: string): LeakCheck {
  const want = suffix.toUpperCase()
  for (const line of body.split('\n')) {
    const sep = line.indexOf(':')
    if (sep < 0) continue
    if (line.slice(0, sep).trim().toUpperCase() !== want) continue
    const count = Number.parseInt(line.slice(sep + 1).trim(), 10)
    if (!Number.isFinite(count) || count <= 0) return { leaked: false, count: 0 }
    return { leaked: true, count }
  }
  return { leaked: false, count: 0 }
}

/** Πόσο σοβαρά να το πει η οθόνη. Το πλήθος αλλάζει το μήνυμα, όχι μόνο το «ναι». */
export function leakMessage(r: LeakCheck | null): string | null {
  if (!r || !r.leaked) return null
  if (r.count >= 100_000) {
    return 'Αυτός ο κωδικός εμφανίζεται σε γνωστές διαρροές πάνω από 100.000 φορές. Χρειάζεται άλλος.'
  }
  return 'Αυτός ο κωδικός έχει εμφανιστεί σε γνωστή διαρροή δεδομένων. Χρειάζεται άλλος.'
}
