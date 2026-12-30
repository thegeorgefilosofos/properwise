// ═══════════════════════════════════════════════════════════════════════════
// Η ΟΜΑΔΑ: ΠΟΙΑΝΟΥ ΕΙΝΑΙ ΤΟ ΑΚΙΝΗΤΟ ΠΟΥ ΒΛΕΠΩ ΚΑΙ ΤΙ ΜΠΟΡΩ ΝΑ ΑΛΛΑΞΩ
// ─────────────────────────────────────────────────────────────────────────
// Οι πολιτικές RLS έδιναν στο μέλος τα ακίνητα του οργανισμού από την αρχή· οι
// οθόνες ζητούσαν μόνο γραμμές με το δικό του `user_id`, άρα έβλεπε άδειο πίνακα
// (εικονικοί πελάτες, 30/12/2026). Κάθε οθόνη ακινήτου παίρνει το `userId` της από
// ΕΔΩ: είναι ο κάτοχος του επιλεγμένου ακινήτου, όχι ο συνδεδεμένος. Έτσι ούτε
// λείπουν γραμμές ούτε γράφεται ποτέ γραμμή στο ακίνητο άλλου με δικό μου όνομα.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import { read } from './read';

type Db = SupabaseClient;

/** Μια ομάδα στην οποία ανήκω ως μέλος (`my_team`, 20261230238000). */
export interface TeamOrg {
  org_id: string; org_name: string; owner_user_id: string;
  can_edit: boolean; can_view_financials: boolean;
  /** Το πακέτο, το προφίλ και η νομική μορφή του ΙΔΙΟΚΤΗΤΗ: με αυτά βγαίνει ο φόρος του. */
  owner_plan: string; owner_profile_type: string; owner_legal_form: string | null;
}
export interface OrgInvite { org_id: string; org_name: string; inviter: string }

/** Οι ομάδες μου. `null` όταν δεν διαβάστηκαν: όποιος καλεί κρατά ό,τι ήξερε. */
export async function mine(db: Db): Promise<TeamOrg[] | null> {
  const { rows, error } = await read<TeamOrg>(db.rpc('my_team'));
  return error ? null : rows;
}

/** Οι προσκλήσεις που περιμένουν απάντηση. Σε σφάλμα καμία: δεν ρωτάμε για κάτι που δεν διαβάσαμε. */
export async function invites(db: Db): Promise<OrgInvite[]> {
  return (await read<OrgInvite>(db.rpc('my_org_invites'))).rows;
}

/** «Αποδοχή» ή «Όχι». `false` όταν δεν γράφτηκε. */
export async function answer(db: Db, orgId: string, accept: boolean): Promise<boolean> {
  const { data, error } = await db.rpc('answer_org_invite', { p_org: orgId, p_accept: accept });
  return !error && data === true;
}

/** Το σήμα «άλλαξαν οι ομάδες μου»: ο πίνακας ξαναδιαβάζει ποια ακίνητα φαίνονται. */
export const TEAM_CHANGED = 'po:team-changed';

/** Αποχώρηση από ομάδα (`leave_org`, 20261230239800). `false` όταν δεν γράφτηκε. */
export async function leave(db: Db, orgId: string): Promise<boolean> {
  const { data, error } = await db.rpc('leave_org', { p_org: orgId });
  return !error && data === true;
}

interface Owned { user_id: string }

/** Τι βλέπει ο πίνακας για ένα ακίνητο: ο κάτοχος, η ομάδα (αν δεν είναι δικό μου) και τα ακίνητα του ίδιου κατόχου. */
export interface OwnerScope<P> { ownerId: string; team: TeamOrg | null; props: P[] }

/**
 * Η εμβέλεια του επιλεγμένου ακινήτου. Τα αθροίσματα (φόρος, χαρτοφυλάκιο, σύγκριση)
 * δεν ενώνουν ποτέ ακίνητα δύο ανθρώπων: μένουν μόνο όσα έχουν τον ίδιο κάτοχο.
 */
export function scopeOf<P extends Owned>(selected: P | null, me: string, properties: P[], teams: readonly TeamOrg[]): OwnerScope<P> {
  const ownerId = selected?.user_id ?? me;
  return {
    ownerId,
    team: ownerId === me ? null : teams.find(t => t.owner_user_id === ownerId) ?? null,
    props: properties.filter(p => p.user_id === ownerId),
  };
}
