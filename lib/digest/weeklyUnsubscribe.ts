// ═══════════════════════════════════════════════════════════════════════════
// «ΣΤΑΜΑΤΑ ΤΗΝ ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ» ΑΠΟ ΤΟ ΙΔΙΟ ΤΟ EMAIL
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΙΔΙΟ ΚΟΥΠΟΝΙ ΜΕ ΤΑ ΕΝΗΜΕΡΩΤΙΚΑ. Το `email_marketing_prefs.unsubscribe_token`
// δείχνει τον λογαριασμό· η σύνοψη ζει στα μεταδεδομένα του
// (lib/digest/weeklyPref.ts). Ο σύνδεσμος της σύνοψης κουβαλά `?only=weekly`
// και σβήνει ΜΟΝΟ αυτήν: τα ενημερωτικά μένουν όπως τα είχε ο χρήστης.
//
// ΤΡΙΑ ΑΠΟΤΕΛΕΣΜΑΤΑ, ΟΧΙ ΔΥΟ. «Σταμάτησε», «άγνωστο κουπόνι» και «σφάλμα». Η
// σελίδα της απεγγραφής ξεχωρίζει ήδη το δίκτυο από τον ληγμένο σύνδεσμο· ένα
// σφάλμα της βάσης δεν λέγεται ποτέ «ο σύνδεσμος έληξε».
// ═══════════════════════════════════════════════════════════════════════════
import { weeklyDigestPatch, WEEKLY_ONLY } from './weeklyPref';

type Err = { message: string } | null;

/** Ο,τι χρειάζεται από τον πελάτη υπηρεσίας, χωρίς `any`. */
export interface StopDb {
  from(table: string): {
    select(cols: string): { eq(col: string, v: string): { maybeSingle(): PromiseLike<{ data: unknown; error: Err }> } };
  };
  auth: { admin: { updateUserById(id: string, attrs: { user_metadata: Record<string, unknown> }): PromiseLike<{ error: Err }> } };
}

export type StopOutcome = 'stopped' | 'not_found' | 'error';

/** Κλείνει τη σύνοψη του λογαριασμού που δείχνει το κουπόνι. */
export async function stopWeeklyByToken(db: StopDb, token: string, now: Date = new Date()): Promise<StopOutcome> {
  const { data, error } = await db.from('email_marketing_prefs').select('user_id').eq('unsubscribe_token', token).maybeSingle();
  if (error) return 'error';
  const userId = (data as { user_id?: unknown } | null)?.user_id;
  if (typeof userId !== 'string' || !userId) return 'not_found';
  // Τα μεταδεδομένα συγχωνεύονται ανά κλειδί: γράφονται μόνο ο διακόπτης και ο χρόνος.
  const { error: wErr } = await db.auth.admin.updateUserById(userId, { user_metadata: weeklyDigestPatch(false, now) });
  return wErr ? 'error' : 'stopped';
}

/** Τι σταματά ο σύνδεσμος: μόνο τη σύνοψη, ή όλα τα ενημερωτικά όπως πριν. */
export function unsubscribeScope(search: string | null | undefined): 'weekly' | 'all' {
  return new URLSearchParams(search || '').get('only') === WEEKLY_ONLY ? 'weekly' : 'all';
}
