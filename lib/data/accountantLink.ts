// ═══════════════════════════════════════════════════════════════════════════
// Ο ΣΥΝΔΕΣΜΟΣ ΤΟΥ ΛΟΓΙΣΤΗ: ΜΙΑ ΑΛΗΘΕΙΑ, ΔΥΟ ΟΘΟΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΥΠΗΡΧΕ. Ο ΙΔΙΟΣ σύνδεσμος γεννιόταν από δύο σημεία, με δύο υλοποιήσεις που
// είχαν αποκλίνει:
//
//   Λογιστική  →  upsert με `expires_at` ρητά ανανεωμένο, με περιστροφή token
//   Ρυθμίσεις  →  upsert ΧΩΡΙΣ `expires_at`, χωρίς καμία ανάκληση
//
// Η προεπιλογή της βάσης (`now() + 180 days`) ισχύει ΜΟΝΟ σε insert. Σε update
// δεν εφαρμόζεται. Αρα ο σύνδεσμος που «δημιουργούσες» από τις Ρυθμίσεις μετά
// τις 180 ημέρες έβγαινε ήδη ληγμένος: η οθόνη έλεγε «Αντιγράφηκε», ο ιδιοκτήτης
// τον έστελνε και ο λογιστής έβλεπε «Ο σύνδεσμος δεν είναι έγκυρος». Κανένα
// μήνυμα, καμία εξήγηση, δύο άνθρωποι να ψάχνουν τι φταίει.
//
// ΚΑΙ ΚΑΤΙ ΠΟΥ ΕΛΕΙΠΕ ΚΑΙ ΑΠΟ ΤΙΣ ΔΥΟ: ΤΟ ΣΒΗΣΙΜΟ. Το κουμπί «Ανάκληση» της
// Λογιστικής ΠΕΡΙΣΤΡΕΦΕΙ το token — σκοτώνει τον παλιό σύνδεσμο και γεννά
// αμέσως καινούριο, ζωντανό. Είναι σωστό όταν αλλάζεις λογιστή. Δεν είναι
// ανάκληση όταν θέλεις απλώς να ΣΤΑΜΑΤΗΣΕΙ η πρόσβαση: μέχρι σήμερα δεν υπήρχε
// κανένας τρόπος να κλείσει η πύλη, μόνο να αλλάξει κλειδαριά.
//
// ΤΡΕΙΣ ΠΡΑΞΕΙΣ, ΜΕ ΤΑ ΟΝΟΜΑΤΑ ΤΟΥΣ:
//   issue()   δημιουργία ή ανανέωση — πάντα με νέα λήξη
//   rotate()  νέο token, ο παλιός πεθαίνει, ο νέος ζει (αλλαγή λογιστή)
//   revoke()  active = false — η πύλη κλείνει και δεν ανοίγει άλλη
//
// Και οι τρεις γράφουν ρητά ό,τι πρέπει να γραφτεί. Καμία σιωπηλή προεπιλογή.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import { row as readRow, readOne } from './read';
import type { DbError } from '@/lib/supabase/writeResult';
import { MFA_REQUIRED } from '@/lib/auth/mfa';
import { siteUrl } from '@/lib/core/site';
import { athensParts } from '@/lib/core/time';
import { FIRM_ACCESS_LOG_MONTHS } from '@/lib/legal/firms';

const TABLE = 'accountant_links';

/**
 * Πόσο ζει ο σύνδεσμος. Ιδια διάρκεια με την προεπιλογή της βάσης, γραμμένη και
 * εδώ γιατί η ανανέωση γίνεται από τον πελάτη και η προεπιλογή δεν την πιάνει.
 */
export const ACCOUNTANT_LINK_DAYS = 180;

const expiry = () => new Date(Date.now() + ACCOUNTANT_LINK_DAYS * 86400000).toISOString();

export interface AccountantLink {
  token: string;
  /** Πλήρης διεύθυνση, έτοιμη για αντιγραφή. */
  url: string;
  expiresAt: string | null;
  /** Ζει ακόμη; Ενεργός ΚΑΙ μη ληγμένος — ο ίδιος έλεγχος με τη βάση. */
  live: boolean;
}

type Row = { token: string; active: boolean | null; expires_at: string | null };

/**
 * Η ΔΙΕΥΘΥΝΣΗ ΤΟΥ ΠΡΟΪΟΝΤΟΣ, ΟΧΙ ΤΟΥ ΠΕΡΙΗΓΗΤΗ.
 *
 * Χτιζόταν από το `window.location.origin`, δηλαδή από ό,τι έτυχε να γράφει η
 * μπάρα διευθύνσεων τη στιγμή της αντιγραφής. Ενας ιδιοκτήτης που άνοιξε την
 * εφαρμογή από τη διεύθυνση προεπισκόπησης του Vercel, ή από «www» ενώ ο
 * κανονικός τομέας είναι χωρίς, έστελνε στον λογιστή του σύνδεσμο προς άλλη
 * εγκατάσταση. Ο λογιστής τον άνοιγε και έβλεπε «δεν είναι έγκυρος».
 *
 * Η ίδια σταθερά χτίζει κάθε άλλη δημόσια διεύθυνση της εφαρμογής.
 */
const urlOf = (token: string) => siteUrl(`/accountant/${token}`);

const shape = (row: Row | null | undefined): AccountantLink | null => {
  if (!row?.token) return null;
  const notExpired = !row.expires_at || new Date(row.expires_at).getTime() > Date.now();
  return {
    token: row.token,
    url: urlOf(row.token),
    expiresAt: row.expires_at,
    live: row.active !== false && notExpired,
  };
};

// ═══ ΟΤΑΝ Η ΒΑΣΗ ΑΡΝΕΙΤΑΙ ΓΙΑ ΤΟ ΔΕΥΤΕΡΟ ΒΗΜΑ, ΤΟ ΛΕΜΕ ═══════════════════════
// ΤΙ ΜΕΤΡΗΘΗΚΕ (09/11/2026, edge_logs της παραγωγής): επτά φορές σε πέντε λεπτά
// `POST 403 /rest/v1/accountant_links`. Η restrictive πολιτική
// `mfa_accountant_links` ζητά aal2 από ενεργό μέλος γραφείου ακόμη κι όταν δεν
// έχει συσκευή (private.mfa_satisfied). Η εγγραφή περνούσε από το `row()`, που
// πετά το σφάλμα, οπότε η οθόνη έλεγε μόνο «Ο σύνδεσμος δεν δημιουργήθηκε» και ο
// χρήστης ξαναπατούσε. Τώρα η άρνηση αυτή επιστρέφει ως `MFA_REQUIRED` και η
// οθόνη λέει τι να κάνει.
//
// Η ΑΝΑΓΝΩΡΙΣΗ ΘΕΛΕΙ ΚΑΙ ΤΟ ΜΗΝΥΜΑ, ΟΧΙ ΜΟΝΟ ΤΟΝ ΚΩΔΙΚΟ. Το 42501 σημαίνει
// γενικά «χωρίς δικαίωμα». Μετρά ως δεύτερο βήμα μόνο όταν λέει ρητά
// `mfa_required` (RPC) ή όταν η άρνηση RLS αφορά τον πίνακα `accountant_links`,
// όπου σε δική του γραμμή η μόνη πολιτική που αρνείται είναι η restrictive του
// δεύτερου βήματος. Οποιο άλλο 42501 μένει γενικό σφάλμα.
export const isMfaDenied = (e: DbError | null | undefined): boolean => {
  if (!e) return false;
  const msg = e.message || '';
  if (/mfa_required/i.test(msg)) return true;
  return e.code === '42501' && /row-level security/i.test(msg) && /"accountant_links"/.test(msg);
};

/** Η φράση της οθόνης όταν λείπει το δεύτερο βήμα. */
export const MFA_LINK_SAY =
  'Για να δοθεί πρόσβαση σε λογιστή χρειάζεται επαλήθευση δύο βημάτων. Ενεργοποίησέ την στον Λογαριασμό, στην ενότητα «Ασφάλεια» και δοκίμασε ξανά.';

/** Ο σύνδεσμος όπως είναι τώρα, χωρίς να δημιουργηθεί κανένας. */
export async function current(db: SupabaseClient, userId: string): Promise<AccountantLink | null> {
  return shape(await readRow<Row>(
    db.from(TABLE).select('token,active,expires_at').eq('user_id', userId).maybeSingle(),
  ));
}

/**
 * Δημιουργεί τον σύνδεσμο, ή ανανεώνει τη λήξη του υπάρχοντος.
 *
 * Το `expires_at` γράφεται ΠΑΝΤΑ: η προεπιλογή της βάσης δεν εφαρμόζεται σε
 * update και χωρίς αυτή τη γραμμή ένας παλιός σύνδεσμος ξαναμοιραζόταν ληγμένος.
 */
export async function issue(db: SupabaseClient, userId: string): Promise<AccountantLink | null | typeof MFA_REQUIRED> {
  // ── Η ΑΝΑΚΛΗΣΗ ΔΕΝ ΞΕΓΙΝΕΤΑΙ ─────────────────────────────────────────────
  // ΤΙ ΕΚΑΝΕ ΠΡΙΝ, ΒΗΜΑ ΒΗΜΑ. Η `revoke` έγραφε ΜΟΝΟ `active = false` κι άφηνε
  // το token ανέπαφο. Αυτό εδώ έγραφε `active = true` χωρίς να αγγίξει το
  // token. Αρα: ο ιδιοκτήτης διώχνει τον λογιστή, διαβάζει «Καμία ενεργή
  // πρόσβαση» — δύο εβδομάδες μετά πατά «Ζωντανή πύλη λογιστή» για τον ΝΕΟ
  // του λογιστή — κι ο ΠΑΛΙΟΣ ξαναβλέπει τα πάντα από το bookmark του: όνομα,
  // ΑΤΑΚ, διευθύνσεις, ενοίκια ανά έτος, κάθε δαπάνη, κάθε διαμονή. Η μόνη
  // πράξη που ο ιδιοκτήτης θεωρεί ασφαλή ακυρωνόταν από την επόμενη ρουτίνα
  // πράξη του, χωρίς κανένα μήνυμα σε κανέναν.
  //
  // ΓΙΑΤΙ ΔΕΝ ΑΡΚΕΙ ΝΑ ΔΙΟΡΘΩΘΕΙ ΜΟΝΟ Η `revoke`. Η ανάκληση είναι πράξη
  // ασφαλείας: πρέπει να κρατά ακόμη κι όταν κάτι άλλο πάει στραβά. Κλείνουν
  // κι οι δύο πλευρές — η `revoke` σκοτώνει το token επιτόπου· εδώ
  // ελέγχεται ρητά ότι δεν ανασταίνεται ανενεργή γραμμή.
  const existing = await readRow<Row>(
    db.from(TABLE).select('token,active,expires_at').eq('user_id', userId).maybeSingle(),
  );
  if (existing && existing.active === false) {
    const fresh = await rotate(db, userId);
    // ΑΠΟΤΥΧΙΑ ΚΛΕΙΣΤΑ. Χωρίς κρυπτογραφικό κλειδί δεν ξαναδίνουμε το παλιό:
    // καλύτερα να μη βγει σύνδεσμος παρά να βγει ο σύνδεσμος του διωγμένου.
    return fresh === 'insecure' ? null : fresh;
  }
  const { row, error } = await readOne<Row>(
    db.from(TABLE)
      .upsert({ user_id: userId, active: true, expires_at: expiry() }, { onConflict: 'user_id' })
      .select('token,active,expires_at').maybeSingle(),
  );
  if (isMfaDenied(error)) return MFA_REQUIRED;
  return shape(row);
}

/**
 * Νέο token: ο παλιός σύνδεσμος πεθαίνει αμέσως και βγαίνει καινούριος.
 *
 * ΤΟ ΚΛΕΙΔΙ ΕΙΝΑΙ ΚΡΥΠΤΟΓΡΑΦΙΚΟ Η ΔΕΝ ΓΙΝΕΤΑΙ ΤΙΠΟΤΑ. Το token δίνει πρόσβαση
 * σε ολόκληρο το χαρτοφυλάκιο· η `Math.random` δεν είναι κρυπτογραφική και η
 * ώρα είναι γνωστή. Καλύτερα να αποτύχει η περιστροφή παρά να γίνει με
 * προβλέψιμο κλειδί και να το πει.
 */
export async function rotate(db: SupabaseClient, userId: string): Promise<AccountantLink | null | 'insecure' | typeof MFA_REQUIRED> {
  const fresh = globalThis.crypto?.randomUUID?.();
  if (!fresh) return 'insecure';
  const { row, error } = await readOne<Row>(
    db.from(TABLE)
      .upsert({ user_id: userId, token: fresh, active: true, expires_at: expiry() }, { onConflict: 'user_id' })
      .select('token,active,expires_at').maybeSingle(),
  );
  if (isMfaDenied(error)) return MFA_REQUIRED;
  return shape(row);
}

/**
 * Κλείνει την πύλη. Ο σύνδεσμος παύει να απαντά και ο λογιστής που τον είχε
 * αξιώσει χάνει και τον χώρο εργασίας του: η `accountant_link_live` απαιτεί
 * ενεργό σύνδεσμο, όχι απλώς ενεργή αξίωση.
 */
export async function revoke(db: SupabaseClient, userId: string): Promise<boolean> {
  // ΤΟ ΚΛΕΙΔΙ ΠΕΘΑΙΝΕΙ ΜΑΖΙ ΜΕ ΤΗΝ ΠΡΟΣΒΑΣΗ, ΟΧΙ ΜΟΝΟ Η ΣΗΜΑΙΑ. Οσο το token
  // επιβίωνε της ανάκλησης, αρκούσε ένα `active = true` από οπουδήποτε για να
  // ξαναδώσει πρόσβαση στον ίδιο άνθρωπο. Με νέο token η ανάκληση είναι
  // αμετάκλητη για το παλιό bookmark, ό,τι κι αν γίνει μετά.
  //
  // Χωρίς κρυπτογραφικό κλειδί η ανάκληση ΓΙΝΕΤΑΙ ΟΠΩΣ ΠΡΙΝ: το `active=false`
  // κόβει την πρόσβαση τώρα· είναι πάντα καλύτερο από το να μη γίνει
  // τίποτα. Η δεύτερη πλευρά την καλύπτει, στην `issue`.
  const fresh = globalThis.crypto?.randomUUID?.();
  const patch = fresh ? { active: false, token: fresh } : { active: false };
  const { error } = await db.from(TABLE).update(patch).eq('user_id', userId);
  return !error;
}

/** «έως 14/02/2027», ή κενό όταν δεν υπάρχει λήξη. */
export function expiryLabel(link: AccountantLink | null): string {
  if (!link?.expiresAt) return '';
  return `έως ${new Date(link.expiresAt).toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
}

// ═══ ΓΙΑΤΙ ΑΛΛΑΞΕ Ο ΣΥΝΔΕΣΜΟΣ ΧΩΡΙΣ ΝΑ ΤΟ ΖΗΤΗΣΩ ═════════════════════════════
// Κάθε αποχώρηση μέλους γραφείου, ανάκληση γραφείου ή αποδέσμευση από γραφείο
// περιστρέφει τον σύνδεσμο (20261104150000): τα αντίγραφα του παλιού δεν
// ανοίγουν πια. Ο ιδιοκτήτης βλέπει νέο σύνδεσμο που δεν ζήτησε· η οθόνη του
// λέει γιατί αντί να τον αφήσει να αναρωτιέται. Οταν τον αλλάξει ο ίδιος, η βάση
// σβήνει τον λόγο.
export type RotatedReason = 'member_left' | 'firm_revoked' | 'client_dropped';

const ROTATED_WHY: Record<RotatedReason, string> = {
  member_left: 'αποχώρησε μέλος από το γραφείο που σε βλέπει',
  firm_revoked: 'ανακάλεσες την πρόσβαση ενός γραφείου',
  client_dropped: 'ένα γραφείο σε αφαίρεσε από τους πελάτες του',
};

/**
 * Ο λόγος της τελευταίας περιστροφής, αν την έκανε η βάση. Κενό σε κάθε
 * αποτυχία: η πρόταση είναι εξήγηση και όχι κατάσταση· δεν κρύβει τον σύνδεσμο.
 */
export async function rotation(db: SupabaseClient, userId: string): Promise<{ at: string; reason: RotatedReason } | null> {
  const r = await readRow<{ rotated_at: string | null; rotated_reason: string | null }>(
    db.from(TABLE).select('rotated_at,rotated_reason').eq('user_id', userId).maybeSingle(),
  );
  if (!r?.rotated_at || !r.rotated_reason || !(r.rotated_reason in ROTATED_WHY)) return null;
  return { at: r.rotated_at, reason: r.rotated_reason as RotatedReason };
}

/** «Ο σύνδεσμος ανανεώθηκε στις 04/11/2026 επειδή αποχώρησε μέλος…». */
export function rotatedSentence(r: { at: string; reason: RotatedReason }): string {
  const day = new Date(r.at).toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `Ο σύνδεσμος ανανεώθηκε στις ${day} επειδή ${ROTATED_WHY[r.reason]}. Ο παλιός δεν ανοίγει πια. Όσοι σε βλέπουν με δικό τους λογαριασμό συνεχίζουν κανονικά.`;
}

/**
 * Το σήμα «άλλαξαν τα γραφεία που σε βλέπουν». Η ανάκληση του συνδέσμου κόβει
 * και τα γραφεία· η ενότητα των γραφείων (FirmAccess) ακούει και ξαναδιαβάζει.
 */
export const FIRMS_CHANGED = 'po:firms-changed';

// ═══ ΠΟΤΕ ΑΝΟΙΞΕ Ο ΣΥΝΔΕΣΜΟΣ (20261211100000) ══════════════════════════════
// Κάθε επιτυχημένο άνοιγμα του ανώνυμου συνδέσμου γράφεται στο
// `accountant_link_opens`: ώρα, χρήση, είδος συσκευής. Καμία διεύθυνση IP και
// κανένα ολόκληρο User-Agent δεν υπάρχει στη βάση, άρα ούτε εδώ. Τη γραμμή τη
// γράφει μόνο η `get_accountant_data`· ο ιδιοκτήτης διαβάζει τις δικές του (RLS).
// Η προεπισκόπηση του ίδιου του ιδιοκτήτη δεν γράφεται.

export type OpenHint = 'mobile' | 'tablet' | 'desktop' | 'unknown';
const HINTS: readonly OpenHint[] = ['mobile', 'tablet', 'desktop', 'unknown'];

export interface LinkOpen {
  at: string;
  hint: OpenHint;
  /** Η χρήση που ζητήθηκε, ή null αν δεν είναι γνωστή. */
  year: number | null;
}

/** Πόσα ανοίγματα δείχνει η οθόνη. */
export const OPENS_SHOWN = 5;

/** Τα λόγια της οθόνης, σε ουδέτερη φωνή. */
export const OPENS_SAY = {
  last: 'Τελευταίο άνοιγμα',
  recent: 'Πρόσφατα ανοίγματα',
  none: 'κανένα ακόμη',
  /** Η υπόδειξη ότι η σύνοψη ανοίγει. */
  all: 'όλα',
  // Η διάρκεια είναι η ίδια με το ιστορικό του γραφείου (private.firm_access_log_months).
  note: `Καταγράφονται η ώρα, η χρήση και το είδος της συσκευής. Καμία διεύθυνση IP. Διατήρηση ${FIRM_ACCESS_LOG_MONTHS} μήνες.`,
  hint: { mobile: 'κινητό', tablet: 'ταμπλέτα', desktop: 'υπολογιστής', unknown: 'άγνωστη συσκευή' } as Record<OpenHint, string>,
  year: (y: number) => `χρήση ${y}`,
} as const;

type OpenRow = { opened_at: string; client_hint: string | null; tax_year: number | null };

/** Η σημείωση της πύλης λογιστή: ο επισκέπτης μαθαίνει ότι το άνοιγμα καταγράφεται. */
export const PORTAL_LOG_NOTICE = 'Κάθε άνοιγμα καταγράφεται με ώρα και είδος συσκευής· το βλέπει μόνο ο ιδιοκτήτης.';

/**
 * Τα πιο πρόσφατα ανοίγματα του συνδέσμου, νεότερο πρώτο. null σε αποτυχία:
 * η οθόνη δεν βεβαιώνει «κανένα άνοιγμα» όταν απλώς δεν πήρε απάντηση.
 */
export async function opens(db: SupabaseClient, userId: string, limit = OPENS_SHOWN): Promise<LinkOpen[] | null> {
  // ΜΟΝΟ Ο ΤΩΡΙΝΟΣ ΣΥΝΔΕΣΜΟΣ. Η περιστροφή αλλάζει το token στην ίδια γραμμή
  // (ίδιο id)· το `token_since` λέει από πότε ισχύει το τωρινό. Τα ανοίγματα
  // του προκατόχου δεν γίνονται «Τελευταίο άνοιγμα» του νέου.
  const { data: link, error: linkError } = await db.from(TABLE)
    .select('id,token_since').eq('user_id', userId).maybeSingle();
  if (linkError) return null;
  const l = link as { id?: string; token_since?: string | null } | null;
  if (!l?.id) return [];
  let q = db.from('accountant_link_opens')
    .select('opened_at,client_hint,tax_year')
    .eq('owner_id', userId)
    .eq('link_id', l.id);
  if (l.token_since) q = q.gte('opened_at', l.token_since);
  const { data, error } = await q
    .order('opened_at', { ascending: false })
    .limit(limit);
  if (error || !Array.isArray(data)) return null;
  return (data as OpenRow[]).map(r => ({
    at: r.opened_at,
    hint: (HINTS as readonly string[]).includes(r.client_hint ?? '') ? (r.client_hint as OpenHint) : 'unknown',
    year: typeof r.tax_year === 'number' ? r.tax_year : null,
  }));
}

const two = (n: number) => String(n).padStart(2, '0');

/** «11/12/2026 14:03», σε ώρα Ελλάδας. */
export function openWhen(o: LinkOpen): string {
  const p = athensParts(new Date(o.at));
  return `${two(p.day)}/${two(p.month)}/${p.year} ${two(p.hour)}:${two(p.minute)}`;
}

/** «11/12/2026 14:03 · χρήση 2025 · κινητό», σε ώρα Ελλάδας. */
export function openLine(o: LinkOpen, say: { year: (y: number) => string; hint: Record<OpenHint, string> } = OPENS_SAY): string {
  return [openWhen(o), o.year != null ? say.year(o.year) : null, say.hint[o.hint]].filter(Boolean).join(' · ');
}
