// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΩΔΙΚΟΣ ΜΙΑΣ ΧΡΗΣΗΣ ΣΤΟ EMAIL: ΕΓΓΡΑΦΗ ΚΑΙ ΣΥΝΔΕΣΗ ΧΩΡΙΣ PASSWORD
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ (χωνί 20/12/2026 ως 01/01/2027). 24 πατήματα στο κουμπί
// της εγγραφής τα σταμάτησε η φόρμα και 4 πέρασαν· μέσα από Instagram και Facebook
// 11 σταμάτησαν και κανένα δεν πέρασε. Η φόρμα ζητούσε password με πέντε κανόνες και
// μετά σύνδεσμο που άνοιγε σε άλλο πρόγραμμα, όπου η συνεδρία δεν στηνόταν.
//
// ΤΩΡΑ. Ένα πεδίο, το email. Ο κωδικός έρχεται στο θέμα του μηνύματος, άρα φαίνεται
// και στην ειδοποίηση του κινητού και γράφεται στην ΙΔΙΑ σελίδα. Ό,τι κι αν είναι ο
// περιηγητής, η συνεδρία στήνεται εκεί που άρχισε η εγγραφή.
//
// Ο κωδικός είναι του παρόχου ταυτότητας (Supabase, `signInWithOtp` και `verifyOtp`):
// μία χρήση, λήξη και όρια αποστολής δικά του, έλεγχος captcha στην αποστολή.
// ═══════════════════════════════════════════════════════════════════════════
import type { authClient } from '@/lib/supabase/lazy'
import { leaveDevice } from '@/lib/localPrivacy'
import { leakedAtSubmit } from './leakGate'
import { suggestPassword } from './password'
import { oauthPatch } from './signupConsent'
import type { NewsChoice } from './signupNews'
import { finishSignup } from './finishSignup'

type Db = Awaited<ReturnType<typeof authClient>>

/** Ο λογαριασμός υπήρχε ανεπιβεβαίωτος από παλιότερη απόπειρα. */
const OLDER_MS = 15_000

/**
 * ΕΝΑ PASSWORD ΠΟΥ ΔΕΝ ΤΟ ΕΒΑΛΕ Ο ΚΑΤΟΧΟΣ ΤΟΥ EMAIL ΔΕΝ ΜΕΝΕΙ. Κάποιος μπορεί να είχε
 * γράψει τη διεύθυνση άλλου με δικό του password· ο λογαριασμός έμενε ανεπιβεβαίωτος.
 * Ο κωδικός του email τον επιβεβαιώνει τώρα και το παλιό password θα άνοιγε τον
 * λογαριασμό στον ξένο. Κρίνεται μόνο από ώρες του διακομιστή: μόλις επιβεβαιώθηκε και
 * είχε δημιουργηθεί πριν από την τελευταία αποστολή.
 */
export function mustDropPassword(u: { created_at?: string; email_confirmed_at?: string; confirmation_sent_at?: string; last_sign_in_at?: string }): boolean {
  const at = (v?: string) => (v ? Date.parse(v) : NaN)
  const justConfirmed = Math.abs(at(u.email_confirmed_at) - at(u.last_sign_in_at)) < 60_000
  return justConfirmed && !(at(u.confirmation_sent_at) - at(u.created_at) < OLDER_MS)
}

/**
 * Ό,τι μένει μετά τον σωστό κωδικό. Επιστρέφει σφάλμα μόνο για όσα δεν επιτρέπεται να
 * χαθούν σιωπηλά: το ξένο password και την απόδειξη αποδοχής των Όρων.
 */
export async function afterEmailCode(db: Db, signup?: { query: string; news: NewsChoice }): Promise<unknown> {
  const { data, error } = await db.auth.getUser()
  if (error || !data.user) return error ?? new Error('no user')
  const u = data.user
  if (mustDropPassword(u)) {
    let password = suggestPassword()
    if (await leakedAtSubmit(password)) password = suggestPassword()
    const { error: pwError } = await db.auth.updateUser({ password })
    if (pwError) { leaveDevice(); await db.auth.signOut(); return pwError }
  }
  if (!signup) return null
  const patch = oauthPatch((u.user_metadata ?? {}) as Record<string, unknown>, new URLSearchParams(signup.query), signup.news)
  if (Object.keys(patch).length) {
    const { error: metaError } = await db.auth.updateUser({ data: patch })
    if (metaError) return metaError
  }
  await finishSignup(db).catch(() => {})
  return null
}
