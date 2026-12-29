// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΡΑΠΕΖΙΚΕΣ ΣΥΝΔΕΣΕΙΣ, ΟΠΩΣ ΤΙΣ ΔΙΑΒΑΖΕΙ Η ΕΦΑΡΜΟΓΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο πίνακας κρατά ό,τι επιτρέπεται να δει ο ιδιοκτήτης: ποια τράπεζα, σε τι
// κατάσταση, πότε λήγει η άδεια. Το αναγνωριστικό του παρόχου ζει σε άλλον
// πίνακα, μόνο-υπηρεσίας και δεν φτάνει ποτέ εδώ.
//
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ ΣΤΡΩΜΑ ΚΑΙ ΟΧΙ ΑΠΕΥΘΕΙΑΣ ΕΡΩΤΗΜΑΤΑ. Η κατάσταση που βλέπει ο
// χρήστης δεν είναι η στήλη `status`: είναι η στήλη ΜΑΖΙ με την ημερομηνία
// λήξης, γιατί ο πάροχος ενημερώνει την κατάστασή του με καθυστέρηση
// (lib/banking/consent.ts). Γραμμένο σε κάθε οθόνη χωριστά, η μία θα έλεγε
// «ενεργή» και η άλλη «έληξε» για την ίδια γραμμή.
//
// ΚΑΙ ΤΟ ΠΛΗΘΟΣ ΠΟΥ ΧΡΕΩΝΕΤΑΙ ΒΓΑΙΝΕΙ ΑΠΟ ΕΔΩ. Το πρόσθετο κοστολογείται ανά
// συνδεδεμένο λογαριασμό τον μήνα· αν η οθόνη της πληρωμής μετρούσε μόνη της,
// θα μετρούσε και τις εκκρεμείς που ο χρήστης δεν ολοκλήρωσε ποτέ.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import type { BankConnectionsRow } from '@/lib/supabase/tables';
import { billableConnections, consentState, type ConsentState } from '@/lib/banking/consent';
import type { AisProviderId, BankConnection, ConnectionStatus } from '@/lib/banking/types';

const TABLE = 'bank_connections';

export type Db = SupabaseClient;

export const COLUMNS =
  'id,provider,institution_id,institution_name,status,consent_expires_at,last_sync_at,last_error,created_at';

/** Η γραμμή της βάσης, στους τύπους της εφαρμογής. */
export function toConnection(r: Partial<BankConnectionsRow>): BankConnection {
  return {
    id: r.id ?? '',
    provider: (r.provider ?? '') as AisProviderId,
    institutionId: r.institution_id ?? '',
    institutionName: r.institution_name ?? '',
    status: (r.status ?? 'pending') as ConnectionStatus,
    consentExpiresAt: r.consent_expires_at ?? null,
    lastSyncAt: r.last_sync_at ?? null,
    lastError: r.last_error ?? null,
    createdAt: r.created_at ?? '',
  };
}

/**
 * Οι συνδέσεις του χρήστη, με την κατάσταση ήδη κριμένη.
 *
 * ΤΟ ΣΦΑΛΜΑ ΔΕΝ ΠΝΙΓΕΤΑΙ. «Καμία σύνδεση» και «η ανάγνωση απέτυχε» φαίνονται
 * ίδια στην οθόνη και σημαίνουν το αντίθετο: το πρώτο καλεί τον χρήστη να
 * συνδέσει τράπεζα, το δεύτερο θα τον έβαζε να ξανασυνδέσει μία που έχει ήδη.
 */
export async function ofUser(db: Db, userId: string): Promise<{
  connections: (BankConnection & { state: ConsentState })[];
  error: string;
}> {
  if (!userId) return { connections: [], error: '' };
  const { data, error } = await db.from(TABLE).select(COLUMNS).eq('user_id', userId).order('created_at');
  if (error) return { connections: [], error: error.message };
  const rows = (data ?? []) as Partial<BankConnectionsRow>[];
  return {
    connections: rows.map(r => {
      const c = toConnection(r);
      return { ...c, state: consentState(c) };
    }),
    error: '',
  };
}

/** Πόσοι λογαριασμοί χρεώνονται. Η οθόνη της πληρωμής δεν ξαναμετρά. */
export const billableCount = (cs: readonly Pick<BankConnection, 'status'>[]): number =>
  billableConnections(cs);

/**
 * Οσες συνδέσεις χρειάζονται προσοχή, με τη σειρά που πρέπει να τη λάβουν:
 * πρώτα όσες σταμάτησαν, μετά όσες πρόκειται.
 */
export function needingAttention<T extends { state: ConsentState }>(cs: readonly T[]): T[] {
  return cs.filter(c => c.state.needsRenewal)
    .slice()
    .sort((a, b) => Number(a.state.usable) - Number(b.state.usable));
}

// ── Οι εγγραφές ──────────────────────────────────────────────────────────────
// Τη γραμμή τη γράφει ο χρήστης με τη δική του ταυτότητα (RLS). Το αναγνωριστικό
// του παρόχου (`bank_connection_refs`) το αγγίζει μόνο ο πελάτης υπηρεσίας.

/** Νέα σύνδεση, ή η ίδια γραμμή ξανά αν υπάρχει ήδη για αυτή την τράπεζα. */
export async function begin(db: Db, userId: string, c: { provider: AisProviderId; institutionId: string; institutionName: string }): Promise<{ id: string | null; error: string }> {
  const live = await db.from(TABLE).select('id').eq('user_id', userId).eq('institution_id', c.institutionId).neq('status', 'revoked').maybeSingle();
  if (live.error) return { id: null, error: live.error.message };
  if (live.data) return { id: String(live.data.id), error: '' };
  const { data, error } = await db.from(TABLE).insert({
    user_id: userId, provider: c.provider, institution_id: c.institutionId, institution_name: c.institutionName, status: 'pending',
  }).select('id').single();
  return { id: data ? String(data.id) : null, error: error?.message ?? '' };
}

export interface ConnectionPatch { status?: ConnectionStatus; consent_expires_at?: string | null; last_sync_at?: string; last_error?: string | null }
export const patch = (db: Db, userId: string, id: string, p: ConnectionPatch) =>
  db.from(TABLE).update({ ...p, updated_at: new Date().toISOString() }).eq('id', id).eq('user_id', userId);

/** ΜΟΝΟ με πελάτη υπηρεσίας (20261229130000): η συνάρτηση ζητά και τον κάτοχο. */
export async function saveRef(service: Db, userId: string, id: string, externalRef: string): Promise<{ error: string }> {
  const { data, error } = await service.rpc('bank_ref_save', { p_connection: id, p_user: userId, p_ref: externalRef });
  return { error: error?.code ?? (data === true ? '' : 'not-owned') };
}
/** ΜΟΝΟ με πελάτη υπηρεσίας. Αποτυχία και «δεν υπάρχει» ξεχωρίζουν. */
export async function refOf(service: Db, userId: string, id: string): Promise<{ ref: string | null; error: string }> {
  const { data, error } = await service.rpc('bank_ref_of', { p_connection: id, p_user: userId });
  return { ref: typeof data === 'string' && data ? data : null, error: error?.code ?? '' };
}
/**
 * ΜΟΝΟ με πελάτη υπηρεσίας. Παίρνει τη σύνδεση για ανάγνωση, ή `null` αν διαβάστηκε
 * μέσα στο διάστημα ή τη διαβάζει κάποιος άλλος αυτή τη στιγμή. Η βάση κρίνει
 * (`bank_sync_begin`), ώστε δύο ταυτόχρονοι να μην περάσουν μαζί.
 */
export async function claim(service: Db, userId: string, id: string, gapMs: number): Promise<{ got: { ref: string; readThrough: string | null } | null; error: string }> {
  const { data, error } = await service.rpc('bank_sync_begin', { p_connection: id, p_user: userId, p_gap_seconds: Math.round(gapMs / 1000) });
  const r = (data as Array<{ external_ref: string; read_through: string | null }> | null)?.[0];
  return { got: r?.external_ref ? { ref: r.external_ref, readThrough: r.read_through } : null, error: error?.code ?? '' };
}
/** ΜΟΝΟ με πελάτη υπηρεσίας: η ανάγνωση ως αυτή την ημέρα ολοκληρώθηκε. */
export async function readUntil(service: Db, userId: string, id: string, day: string): Promise<{ error: string }> {
  const { error } = await service.rpc('bank_sync_done', { p_connection: id, p_user: userId, p_through: day });
  return { error: error?.code ?? '' };
}
/** ΜΟΝΟ με πελάτη υπηρεσίας: ποιοι χρήστες έχουν ενεργή σύνδεση, πρώτα όσοι περιμένουν περισσότερο. */
export async function activeUsers(service: Db): Promise<{ ids: string[]; error: string }> {
  const { data, error } = await service.from(TABLE).select('user_id').eq('status', 'active')
    .order('last_sync_at', { ascending: true, nullsFirst: true }).limit(1000);
  return { ids: [...new Set((data ?? []).map(r => String(r.user_id)))], error: error?.code ?? '' };
}
