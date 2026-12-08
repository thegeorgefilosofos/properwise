// ═══════════════════════════════════════════════════════════════════════════
// ΕΙΣΑΓΩΓΗ CSV ΠΛΑΤΦΟΡΜΑΣ ΚΑΙ ΥΠΕΝΘΥΜΙΣΕΙΣ ΜΕ «ΕΓΙΝΕ»: ΟΙ ΚΛΗΣΕΙΣ ΣΤΗ ΒΑΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Οι δύο πίνακες της 20261207120000 (`stay_listing_links`,
// `reminder_dismissals`) και η εγγραφή των διαμονών μέσα από το στρώμα τους
// (lib/data/stays.ts). Η λογική ζει στο lib/stays/** και στο lib/home/**.
//
// ΧΩΡΙΣ ΤΗ ΜΕΤΑΝΑΣΤΕΥΣΗ. Αν οι πίνακες δεν υπάρχουν ακόμη, η ανάγνωση δίνει
// σφάλμα και εδώ γίνεται «καμία απάντηση»: η εισαγωγή ρωτά ξανά το ακίνητο
// και η κάρτα του ΕΝΦΙΑ μένει ορατή. Η εγγραφή επιστρέφει το σφάλμα της.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import * as stayStore from './stays';
import { read } from './read';
import type { ImportPlan } from '@/lib/stays/importPlan';
import type { PlatformChannel } from '@/lib/stays/platformCsv';
import { normHeader } from '@/lib/stays/platformCsv';
import type { DbError } from '@/lib/supabase/writeResult';

type Db = SupabaseClient;

// ── Οι απαντήσεις «αυτή η καταχώρηση είναι αυτό το ακίνητο» ────────────────
/** Κλειδί `κανάλι:όνομα` → ακίνητο. Σφάλμα ανάγνωσης = καμία απάντηση. */
export async function listingLinks(db: Db, userId: string): Promise<Record<string, string>> {
  const { rows } = await read<{ channel: string; listing_key: string; property_id: string }>(
    db.from('stay_listing_links').select('channel,listing_key,property_id').eq('user_id', userId));
  return Object.fromEntries(rows.map(r => [`${r.channel}:${r.listing_key}`, r.property_id]));
}

export async function saveListingLinks(
  db: Db, userId: string, channel: PlatformChannel, links: Readonly<Record<string, string>>,
): Promise<{ error: DbError | null }> {
  const rows = Object.entries(links).map(([listing, property_id]) => ({
    user_id: userId, channel, listing_key: normHeader(listing), property_id,
  })).filter(r => r.listing_key);
  if (!rows.length) return { error: null };
  const { error } = await db.from('stay_listing_links').upsert(rows, { onConflict: 'user_id,channel,listing_key' });
  return { error };
}

// ── Ο συγκεντρωτικός «επισκέπτης» του καναλιού ────────────────────────────
// Η `client_stays.client_id` είναι υποχρεωτική. Όπως και στο iCal
// (clients/useClients.ts), οι διαμονές της πλατφόρμας κρέμονται από ΕΝΑΝ
// πελάτη ανά κανάλι, χωρίς στοιχεία προσώπου. Το όνομα είναι το ίδιο, ώστε
// iCal και CSV να μοιράζονται τον ίδιο.
const CHANNEL_CLIENT: Record<PlatformChannel, string> = { airbnb: 'Κρατήσεις Airbnb', booking: 'Κρατήσεις Booking' };

export async function ensureChannelClient(db: Db, userId: string, channel: PlatformChannel): Promise<string | null> {
  const name = CHANNEL_CLIENT[channel];
  const found = await read<{ id: string }>(db.from('clients').select('id').eq('user_id', userId).eq('type', 'client').eq('full_name', name).limit(1));
  if (found.error) return null;
  if (found.rows[0]) return found.rows[0].id;
  // dpa-exempt: συγκεντρωτικός επισκέπτης καναλιού, χωρίς στοιχεία προσώπου
  const { data, error } = await db.from('clients').insert({
    user_id: userId, type: 'client', full_name: name,
    notes: 'Συγκεντρωτικός επισκέπτης για κρατήσεις που εισάγονται από iCal ή CSV (χωρίς στοιχεία επισκέπτη).',
  }).select('id').single();
  if (error || !data) return null;
  return (data as { id: string }).id;
}

/** Γράφει το σχέδιο της εισαγωγής. Σταματά στο πρώτο σφάλμα και το επιστρέφει. */
export async function applyImport(
  db: Db, userId: string, channel: PlatformChannel, plan: ImportPlan,
): Promise<{ error: DbError | { message: string } | null; inserted: number; updated: number }> {
  let updated = 0;
  for (const u of plan.updates) {
    const { error } = await stayStore.update(db, u.id, u.patch);
    if (error) return { error, inserted: 0, updated };
    updated++;
  }
  if (!plan.inserts.length) return { error: null, inserted: 0, updated };
  const clientId = await ensureChannelClient(db, userId, channel);
  if (!clientId) return { error: { message: 'channel client' }, inserted: 0, updated };
  const { error } = await stayStore.addBatched(db, plan.inserts.map(r => ({ ...r, user_id: userId, client_id: clientId })));
  return { error, inserted: error ? 0 : plan.inserts.length, updated };
}

/** «Τα υπέβαλα»: σήμανση δήλωσης στο myAADE για τις διαμονές της λίστας. */
export async function markDeclared(db: Db, ids: readonly string[], at: string): Promise<{ error: DbError | null }> {
  for (const id of ids) {
    const { error } = await stayStore.update(db, id, { declared_at: at });
    if (error) return { error };
  }
  return { error: null };
}

// ── «Έγινε» για τη χρονιά ─────────────────────────────────────────────────
export type ReminderKind = 'enfia_insurance';

export async function doneYears(db: Db, userId: string, kind: ReminderKind): Promise<number[]> {
  const { rows } = await read<{ year: number }>(
    db.from('reminder_dismissals').select('year').eq('user_id', userId).eq('kind', kind));
  return rows.map(r => Number(r.year)).filter(Number.isFinite);
}

/**
 * «Έγινε». ΜΕ `ignoreDuplicates`: χωρίς αυτό το supabase-js στέλνει
 * `ON CONFLICT DO UPDATE`, που θέλει δικαίωμα UPDATE· η 20261207120000 δίνει
 * στον πίνακα μόνο select, insert, delete. Κάθε «Έγινε» θα έβγαζε «Δεν
 * αποθηκεύτηκε» (42501). Η γραμμή δεν έχει τίποτα να ενημερωθεί: αρκεί να υπάρχει.
 */
export async function markDone(db: Db, userId: string, kind: ReminderKind, year: number): Promise<{ error: DbError | null }> {
  const { error } = await db.from('reminder_dismissals')
    .upsert({ user_id: userId, kind, year }, { onConflict: 'user_id,kind,year', ignoreDuplicates: true });
  return { error };
}

export async function undoDone(db: Db, userId: string, kind: ReminderKind, year: number): Promise<{ error: DbError | null }> {
  const { error } = await db.from('reminder_dismissals').delete().eq('user_id', userId).eq('kind', kind).eq('year', year);
  return { error };
}
