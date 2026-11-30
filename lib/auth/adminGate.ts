// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΟΡΤΑ ΤΩΝ ΟΘΟΝΩΝ ΔΙΑΧΕΙΡΙΣΤΗ, ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Ιδιες τρεις πόρτες με το app/api/billing/diagnostic, με την ίδια σειρά:
//   1. συνεδρία (`auth.getUser`)·
//   2. δεύτερο βήμα (`secondStepMissing`)·
//   3. ο κατάλογος `app_admins`, με τον πελάτη ΤΟΥ ΧΡΗΣΤΗ (η `app_admins_self`
//      δείχνει μόνο τη δική του γραμμή). Κανένα email στον κώδικα.
// ΑΠΟΤΥΓΧΑΝΕΙ ΚΛΕΙΣΤΑ: σφάλμα ανάγνωσης δεν δίνει δικαιώματα διαχειριστή.
// Η βάση κρίνει ξανά με τη δική της RLS· αυτή η πόρτα κρύβει μόνο την οθόνη.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import { secondStepMissing } from './secondStep';

export type AdminGate = 'ok' | 'signin' | 'second_step' | 'not_admin' | 'error';

type GateClient = Pick<SupabaseClient, 'from'> & { auth: Pick<SupabaseClient['auth'], 'getUser' | 'getSession'> };

export async function adminGate(supabase: GateClient): Promise<AdminGate> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'signin';
  if (await secondStepMissing(supabase, user)) return 'second_step';
  const email = (user.email || '').trim();
  if (!email) return 'not_admin';
  const { data, error } = await supabase.from('app_admins').select('email').eq('email', email).maybeSingle();
  if (error) return 'error';
  return data ? 'ok' : 'not_admin';
}
