// ═══════════════════════════════════════════════════════════════════════════
// ΤΙΝΟΣ ΕΙΝΑΙ ΤΟ ΑΚΙΝΗΤΟ ΠΟΥ ΔΙΑΧΕΙΡΙΖΟΜΑΙ
// ─────────────────────────────────────────────────────────────────────────
// Ο φόρος, ο ΕΝΦΙΑ και οι «Καταστάσεις ιδιοκτήτη» ομαδοποιούν με το `client_id` του
// ακινήτου (lib/facts/taxpayer.ts). Μόνο η εισαγωγή του Ε9 το διάβαζε και καμία οθόνη
// δεν το έγραφε: ο διαχειριστής έβλεπε τα ακίνητα όλων των πελατών του ως ένα πρόσωπο
// (εικονικοί πελάτες, 30/12/2026).
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import type { DbError } from '@/lib/supabase/writeResult';
import { afmDigits, isValidAfm } from '@/lib/core/greek';
import * as properties from '@/lib/data/properties';

export interface OwnerRow { id: string; full_name: string; afm: string | null }

const key = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/ς/g, 'Σ').replace(/\s+/g, ' ').trim();

/** Ο ιδιοκτήτης που υπάρχει ήδη: ίδιο ΑΦΜ, αλλιώς ίδιο όνομα χωρίς άλλο ΑΦΜ. Έτσι δεν γίνεται δύο πρόσωπα. */
export function existingOwner(owners: readonly OwnerRow[], name: string, afm: string): OwnerRow | null {
  const digits = afmDigits(afm);
  if (digits) {
    const same = owners.find(o => afmDigits(o.afm) === digits);
    if (same) return same;
  }
  return owners.find(o => key(o.full_name) === key(name) && (!digits || !afmDigits(o.afm))) ?? null;
}

/** Τι λείπει από τον νέο ιδιοκτήτη. Το ΑΦΜ είναι προαιρετικό, αλλά όχι λάθος. */
export function ownerProblem(name: string, afm: string): 'name' | 'afm' | null {
  if (!name.trim()) return 'name';
  return afm.trim() && !isValidAfm(afm) ? 'afm' : null;
}

/** Γράφει νέο ιδιοκτήτη, ή ενημερώνει το ΑΦΜ που του έλειπε. */
export async function saveOwner(db: SupabaseClient, userId: string, owners: readonly OwnerRow[], name: string, afm: string): Promise<{ id: string | null; error: DbError | null }> {
  const digits = afmDigits(afm) || null;
  const known = existingOwner(owners, name, afm);
  if (known) {
    if (!digits || afmDigits(known.afm) === digits) return { id: known.id, error: null };
    const { error } = await db.from('clients').update({ afm: digits }).eq('id', known.id).eq('user_id', userId);
    return { id: error ? null : known.id, error };
  }
  const { data, error } = await db.from('clients')
    .insert({ user_id: userId, type: 'owner', full_name: name.trim(), afm: digits }).select('id').single();
  return { id: (data as { id: string } | null)?.id ?? null, error };
}

// ── ΟΝΟΜΑ ΚΑΙ ΑΦΜ, ΟΠΟΥ ΤΑ ΔΙΑΒΑΖΟΥΝ ΟΛΟΙ ──────────────────────────────────
// Το Ε2, το πακέτο του λογιστή και οι αναφορές διαβάζουν τον υπόχρεο από το
// `property_settings` (owner_name, owner_afm)· φόρος και καταστάσεις από το `client_id`.
// Ο ιδιοκτήτης του Χαρτοφυλακίου έγραφε μόνο το δεύτερο: το πακέτο ζητούσε ξανά το ΑΦΜ
// που μόλις δόθηκε (εικονικοί πελάτες, 30/12/2026). Τώρα γράφονται μαζί.

export interface OwnerIdentity { full_name: string; afm: string | null }
export interface OwnerSettingsRow { property_id: string; owner_name: string | null; owner_afm: string | null }

const sameName = (a: string | null, b: string | null) => key(a ?? '') === key(b ?? '');

/** Τι γράφεται σε κάθε ακίνητο και πού υπάρχει άλλο ΑΦΜ, γραμμένο με το χέρι. */
export function ownerSettingsPlan(
  current: readonly (OwnerSettingsRow & { previous: OwnerIdentity | null })[], next: OwnerIdentity | null,
): { rows: OwnerSettingsRow[]; clashes: string[] } {
  const rows: OwnerSettingsRow[] = [], clashes: string[] = [];
  const nextAfm = afmDigits(next?.afm);
  for (const c of current) {
    const has = afmDigits(c.owner_afm), before = afmDigits(c.previous?.afm);
    const ofPrevious = !!c.previous && (has ? has === before : sameName(c.owner_name, c.previous.full_name));
    if (!next) {
      // Μόνο ό,τι είχε γράψει ο προηγούμενος ιδιοκτήτης σβήνεται.
      if (ofPrevious) rows.push({ property_id: c.property_id, owner_name: null, owner_afm: null });
      continue;
    }
    if (has && !ofPrevious && has !== nextAfm) {
      // Χωρίς δικό του ΑΦΜ και με το ίδιο όνομα, το γραμμένο είναι το δικό του: μένει.
      if (!nextAfm && (!c.owner_name?.trim() || sameName(c.owner_name, next.full_name))) continue;
      clashes.push(c.property_id);
    }
    if (has === nextAfm && c.owner_name?.trim() === next.full_name.trim()) continue;
    rows.push({ property_id: c.property_id, owner_name: next.full_name.trim(), owner_afm: nextAfm || null });
  }
  return { rows, clashes };
}

/** Διαβάζει τα ακίνητα και βγάζει το σχέδιο, πριν γραφτεί οτιδήποτε. */
export async function planOwner(db: SupabaseClient, userId: string, ids: string[], next: OwnerIdentity | null): Promise<{ rows: OwnerSettingsRow[]; clashes: string[]; error: DbError | null }> {
  const [set, props, cl] = await Promise.all([
    db.from('property_settings').select('property_id,owner_name,owner_afm').in('property_id', ids).eq('user_id', userId),
    properties.listWithError<{ id: string; client_id: string | null }>(db, userId, { columns: 'id,client_id' }),
    db.from('clients').select('id,full_name,afm').eq('user_id', userId).eq('type', 'owner'),
  ]);
  const error = set.error ?? props.error ?? cl.error;
  if (error) return { rows: [], clashes: [], error };
  const owners = new Map(((cl.data ?? []) as OwnerRow[]).map(o => [o.id, o]));
  const linked = new Map(props.rows.map(p => [p.id, p.client_id]));
  const written = new Map(((set.data ?? []) as OwnerSettingsRow[]).map(r => [r.property_id, r]));
  return { ...ownerSettingsPlan(ids.map(id => ({
    property_id: id, owner_name: written.get(id)?.owner_name ?? null, owner_afm: written.get(id)?.owner_afm ?? null,
    previous: owners.get(linked.get(id) ?? '') ?? null,
  })), next), error: null };
}

/** Πρώτα τα στοιχεία, μετά ο σύνδεσμος: αν κοπεί στη μέση, η επανάληψη βρίσκει ακόμη τον προηγούμενο. */
export async function assignOwner(db: SupabaseClient, userId: string, ids: string[], clientId: string | null, rows: readonly OwnerSettingsRow[]): Promise<{ error: DbError | null }> {
  const { error } = await writeOwnerSettings(db, userId, rows);
  return error ? { error } : { error: (await properties.setOwner(db, userId, ids, clientId)).error };
}

export async function writeOwnerSettings(db: SupabaseClient, userId: string, rows: readonly OwnerSettingsRow[]): Promise<{ error: DbError | null }> {
  if (!rows.length) return { error: null };
  const { error } = await db.from('property_settings').upsert(rows.map(r => ({ ...r, user_id: userId })), { onConflict: 'property_id' });
  return { error };
}

/** Ποιος είναι ο ιδιοκτήτης πίσω από μια καρτέλα. `null` όταν η καρτέλα δεν είναι ιδιοκτήτη. */
export async function ownerIdentity(db: SupabaseClient, userId: string, clientId: string | null): Promise<{ identity: OwnerIdentity | null; error: DbError | null }> {
  if (!clientId) return { identity: null, error: null };
  const { data, error } = await db.from('clients').select('full_name,afm').eq('id', clientId).eq('user_id', userId).eq('type', 'owner').maybeSingle();
  return { identity: (data as OwnerIdentity | null) ?? null, error };
}

/** Ακίνητα που μόλις προστέθηκαν για έναν ιδιοκτήτη (Ε9, φύλλο): δεν έχουν τίποτα γραμμένο. */
export async function ownerOnNewProperties(db: SupabaseClient, userId: string, ids: string[], clientId: string): Promise<{ error: DbError | null }> {
  const { identity: o, error } = await ownerIdentity(db, userId, clientId);
  if (error || !o) return { error };
  return writeOwnerSettings(db, userId, ids.map(id => ({ property_id: id, owner_name: o.full_name.trim(), owner_afm: afmDigits(o.afm) || null })));
}
