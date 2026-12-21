// ═══════════════════════════════════════════════════════════════════════════
// Ο,ΤΙ ΚΑΝΕΙ Ο ΣΥΝΔΕΣΜΟΣ ΤΟΥ EMAIL, ΓΙΑ ΤΟΝ ΣΥΝΔΕΣΜΟ ΠΟΥ ΑΝΟΙΞΕ ΑΛΛΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Η app/auth/callback, μόλις στηθεί συνεδρία, γράφει την επιλογή των
// ενημερωτικών της εγγραφής και μετρά το `signed_up`. Όταν ο σύνδεσμος ανοίγει
// σε άλλο πρόγραμμα από εκείνο της εγγραφής (email από το Instagram που
// ανοίγει στο Safari) συνεδρία εκεί δεν στήνεται και τα δύο χάνονταν: το «όχι
// ενημερωτικά» δεν γραφόταν και η εγγραφή δεν μετρούσε. Εδώ τα κάνει η πρώτη
// σύνδεση μετά από αυτό, στη σύνδεση (`?confirm=elsewhere`) ή στην καρτέλα της
// εγγραφής («Επιβεβαίωσα το email»).
//
// Το «μία φορά» το φυλάνε η βάση (μοναδικό ευρετήριο του `signed_up`) και το
// `consent_news_applied_at` (lib/auth/signupNews.ts), όχι αυτός ο κώδικας.
// Φορτώνεται κατ' απαίτηση, ώστε σύνδεση και εγγραφή να μην το πληρώνουν πριν.
// ═══════════════════════════════════════════════════════════════════════════
import type { authClient } from '@/lib/supabase/lazy'
import { applyNews, pendingNews } from './signupNews'
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events'

type Db = Awaited<ReturnType<typeof authClient>>

/**
 * Γράφει την επιλογή των ενημερωτικών και μετρά την εγγραφή. Επιστρέφει το
 * σφάλμα των ενημερωτικών (ποτέ σιωπηλά, όπως στην εγγραφή) ή `null`. Η
 * μέτρηση δεν καθυστερεί ποτέ πάνω από 1,5 δευτερόλεπτο.
 */
export async function finishSignup(db: Db): Promise<unknown> {
  const { data, error } = await db.auth.getUser()
  const user = error ? null : data.user
  if (!user) return null
  const pending = pendingNews((user.user_metadata ?? {}) as Record<string, unknown>)
  const newsError = pending ? await applyNews(db, user.id, pending) : null
  await Promise.race([
    track(db, PRODUCT_EVENTS.signed_up),
    new Promise<void>(r => setTimeout(r, 1500)),
  ]).catch(() => {})
  return newsError
}
