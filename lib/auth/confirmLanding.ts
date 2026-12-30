// ═══════════════════════════════════════════════════════════════════════════
// Ο ΣΥΝΔΕΣΜΟΣ ΕΠΙΒΕΒΑΙΩΣΗΣ ΠΟΥ ΑΝΟΙΓΕΙ ΣΕ ΑΛΛΟ ΠΡΟΓΡΑΜΜΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΣΠΑΓΕ. Η εγγραφή με email ξεκινά με PKCE: το πρόγραμμα περιήγησης της
// εγγραφής κρατά ένα κλειδί και ο σύνδεσμος του email φέρνει `?code=`, που
// ανταλλάσσεται με συνεδρία ΜΟΝΟ μαζί με αυτό το κλειδί. Όποιος γράφεται μέσα
// στο Instagram ή στο Facebook (το κύριο κανάλι του ιδιοκτήτη) ανοίγει το email
// από την εφαρμογή του ταχυδρομείου, οπότε ο σύνδεσμος ανοίγει στο Safari ή στον
// Chrome και το κλειδί δεν είναι εκεί. Το ίδιο και όποιος γράφτηκε στον
// υπολογιστή και πατά τον σύνδεσμο στο κινητό.
//
// Ο πάροχος όμως έχει ΗΔΗ επιβεβαιώσει τη διεύθυνση πριν στείλει το `?code=`
// (ένα άκυρο διακριτικό γυρίζει με `error=`, όχι με κωδικό). Η οθόνη έλεγε
// «αν ο σύνδεσμος άνοιξε σε άλλη συσκευή…, συνήθως…» σε κόκκινο πλαίσιο, με
// κουμπί επαναποστολής: σφάλμα και αβεβαιότητα για κάτι που πέτυχε.
//
// ΤΩΡΑ. Το «άνοιξε αλλού» ξεχωρίζει από τον κωδικό του σφάλματος και η σύνδεση
// το λέει θετικά, με τη συνέχεια (ταμείο, οδηγός ΕΝΦΙΑ) στη διεύθυνση. Και η
// καρτέλα της εγγραφής, που κρατά ακόμη email και κωδικό στη μνήμη, συνεχίζει
// μόνη της με «Επιβεβαίωσα το email» (`continueOutcome`).
//
// Καθαρή λογική, χωρίς Supabase και React: τη διαβάζουν η διαδρομή του
// διακομιστή, η σύνδεση και η εγγραφή.
// ═══════════════════════════════════════════════════════════════════════════
import { HOME } from './redirect'

export type ConfirmOutcome = 'ok' | 'elsewhere' | 'failed'

/** Ο κωδικός του auth-js όταν λείπει το κλειδί PKCE από αυτό το πρόγραμμα. */
const NO_VERIFIER = 'pkce_code_verifier_not_found'

/** Η έκβαση της ανταλλαγής του διακριτικού, από το σφάλμα της (ή την απουσία του). */
export function confirmOutcome(err: { code?: string } | null | undefined): ConfirmOutcome {
  if (!err) return 'ok'
  return err.code === NO_VERIFIER ? 'elsewhere' : 'failed'
}

/**
 * Πού πηγαίνει ο χρήστης μετά τον σύνδεσμο. Το `next` έχει ήδη περάσει από το
 * `continuation` (lib/auth/continuation.ts)· η σύνδεση το ξαναελέγχει.
 * Η αποτυχία κρατά ακριβώς τη διεύθυνση που ήξερε η σύνδεση ως τώρα.
 */
export function confirmLanding(outcome: ConfirmOutcome, next: string): string {
  if (outcome === 'ok') return next
  if (outcome === 'failed') return '/login?confirm=failed'
  const q = new URLSearchParams({ confirm: 'elsewhere' })
  if (next && next !== HOME) q.set('next', next)
  return `/login?${q.toString()}`
}

/** Τι λέει η σύνδεση για τον σύνδεσμο από τον οποίο ήρθε· `null` αν δεν ήρθε από εκεί. */
export function confirmFromQuery(search: string): Exclude<ConfirmOutcome, 'ok'> | null {
  let v: string | null = null
  try { v = new URLSearchParams(search).get('confirm') } catch { return null }
  return v === 'elsewhere' || v === 'failed' ? v : null
}

/** Η σύνδεση μετά τη διαγραφή του λογαριασμού: η οθόνη λέει ότι έγινε, στη γλώσσα της εφαρμογής. */
export const deletedLanding = (en: boolean): string => `${en ? '/en' : ''}/login?account=deleted`

export const DELETED_SAY = 'Ο λογαριασμός διαγράφηκε.'

/** Ήρθε μόλις από διαγραφή λογαριασμού; */
export function deletedFromQuery(search: string): boolean {
  try { return new URLSearchParams(search).get('account') === 'deleted' } catch { return false }
}

/**
 * «Επιβεβαίωσα το email» στην καρτέλα της εγγραφής: η σύνδεση με τα στοιχεία
 * που μόλις γράφτηκαν. Η μη επιβεβαιωμένη διεύθυνση λέγεται χωριστά, γιατί
 * θέλει άλλη οδηγία (πάτα πρώτα τον σύνδεσμο), όχι «κάτι πήγε στραβά».
 */
export function continueOutcome(err: { code?: string } | null | undefined): 'ok' | 'not_yet' | 'failed' {
  if (!err) return 'ok'
  return err.code === 'email_not_confirmed' ? 'not_yet' : 'failed'
}
