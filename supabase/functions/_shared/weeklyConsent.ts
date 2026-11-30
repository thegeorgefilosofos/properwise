// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΦΕΥΓΕΙ ΜΟΝΟ ΑΝ ΕΙΝΑΙ ΑΚΟΜΗ ΑΝΟΙΧΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η σύνοψη μπαίνει στην ουρά τη Δευτέρα το πρωί (app/api/push) και φεύγει λίγο
// αργότερα, από εδώ. Στο μεταξύ ο χρήστης μπορεί να την έκλεισε. Γι' αυτό η
// συναίνεση ΞΑΝΑΡΩΤΙΕΤΑΙ τη στιγμή της αποστολής, από τον ΙΔΙΟ λογαριασμό που
// την έβαλε στην ουρά (`params.userId`), με το ίδιο κριτήριο: μόνο ρητό `true`
// (lib/digest/weeklyPref.ts).
//
// ΔΕΝ ΚΟΙΤΑ ΤΑ ΕΝΗΜΕΡΩΤΙΚΑ. Η σύνοψη είναι δικός της διακόπτης· το
// `product_news` δεν την ανοίγει ούτε την κλείνει. Από τη γραμμή των
// ενημερωτικών παίρνει μόνο το κουπόνι απεγγραφής. Ο σύνδεσμος κουβαλά
// `?only=weekly`, ώστε να σταματά αυτήν και τίποτε άλλο.
//
// ΧΩΡΙΣ ΚΟΥΠΟΝΙ, ΧΩΡΙΣ ΣΥΝΟΨΗ. Ενα μήνυμα που ο παραλήπτης δεν μπορεί να
// σταματήσει από το ίδιο το μήνυμα δεν φεύγει.
// ═══════════════════════════════════════════════════════════════════════════
import { weeklyDigestOn, WEEKLY_ONLY } from '../../../lib/digest/weeklyPref.ts'
import type { LifecyclePrefs } from './lifecycleConsent.ts'

export interface AuthUserLite { id?: string | null; email?: string | null; user_metadata?: Record<string, unknown> | null }

/**
 * Από τον λογαριασμό και τη γραμμή της `marketing_prefs_for_email` στην απόφαση.
 * `null` όταν λείπει ο λογαριασμός ή το κουπόνι: ο καλών δεν στέλνει.
 */
export function weeklyPrefsOf(user: AuthUserLite | null, email: string, userId: unknown, prefRow: unknown, appUrl: string): LifecyclePrefs | null {
  if (!user) return null
  const row = (Array.isArray(prefRow) ? prefRow[0] : prefRow) as { unsubscribe_token?: unknown } | null | undefined
  const token = row && typeof row.unsubscribe_token === 'string' ? row.unsubscribe_token.trim() : ''
  if (!token) return null
  const sameUser = typeof userId === 'string' && !!userId && user.id === userId
  const sameEmail = String(user.email || '').trim().toLowerCase() === String(email || '').trim().toLowerCase()
  return {
    optedIn: sameUser && sameEmail && weeklyDigestOn(user.user_metadata),
    unsubUrl: `${appUrl}/unsubscribe/${token}?only=${WEEKLY_ONLY}`,
  }
}
