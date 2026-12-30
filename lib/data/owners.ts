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
