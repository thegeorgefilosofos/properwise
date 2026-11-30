// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΠΑΛΗΘΕΥΣΕΙΣ ΠΑΡΟΧΩΝ (Γ1, απόφαση ιδιοκτήτη 29/11/2026)
// ─────────────────────────────────────────────────────────────────────────
// Δύο αναγνώσεις, για δύο ακροατήρια:
//   · `verifiedSet`: ΑΦΜ και είδη, για τον κινητήρα και τα email. Από τη
//     `verified_providers()`, που δεν δείχνει ποιος ή πότε.
//   · `adminRows` / `verify` / `unverify`: ο πίνακας, μόνο για διαχειριστή (RLS).
//
// ΠΟΙΟΣ ΚΑΙ ΠΟΤΕ ΔΕΝ ΣΤΕΛΝΟΝΤΑΙ ΑΠΟ ΕΔΩ. Τα σφραγίζει η σκανδάλη της βάσης με
// τον συνδεδεμένο χρήστη· ό,τι κι αν έστελνε ο καλών, δεν θα μετρούσε.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ProviderVerificationsRow } from '@/lib/supabase/tables';
import type { DbError } from '@/lib/supabase/writeResult';
import type { ProviderVerification } from '@/lib/mydata/providers';
import { read, type ReadResult } from './read';

export type Db = SupabaseClient;
const TABLE = 'provider_verifications';

export type AdminRow = Pick<ProviderVerificationsRow, 'afm' | 'verified_at' | 'kinds'>;

/** Οι πάροχοι που επαλήθευσε άνθρωπος. Αποτυχία: κανένας (μετρά μόνο το `checkedAt`). */
export async function verifiedSet(db: Db): Promise<{ rows: ProviderVerification[]; error: DbError | null }> {
  const { data, error } = await db.rpc('verified_providers');
  const rows = ((data ?? []) as { afm: string; kinds: string[] | null; verified: boolean }[])
    .filter(r => r.verified === true).map(r => ({ afm: r.afm, kinds: r.kinds ?? [] }));
  return { rows: error ? [] : rows, error: error as DbError | null };
}

/** Οι γραμμές του πίνακα, για την οθόνη «Πάροχοι». Χωρίς δικαίωμα: κενό. */
export async function adminRows(db: Db): Promise<ReadResult<AdminRow>> {
  return read<AdminRow>(db.from(TABLE).select('afm,verified_at,kinds'));
}

/** «Επαλήθευσα»: γράφει τα είδη και την πηγή· η βάση σφραγίζει ποιος και πότε. */
export async function verify(db: Db, afm: string, kinds: readonly string[], sourceUrl: string): Promise<{ row: AdminRow | null; error: DbError | null }> {
  const { data, error } = await db.from(TABLE)
    .upsert({ afm, kinds: [...kinds], source_url: sourceUrl }, { onConflict: 'afm' })
    .select('afm,verified_at,kinds').single();
  return { row: (data as AdminRow | null) ?? null, error: error as DbError | null };
}

/** «Αναίρεση»: σβήνει τη γραμμή· ο πάροχος ξαναγίνεται «χωρίς επαλήθευση». */
export async function unverify(db: Db, afm: string): Promise<{ error: DbError | null }> {
  const { error } = await db.from(TABLE).delete().eq('afm', afm);
  return { error: error as DbError | null };
}
