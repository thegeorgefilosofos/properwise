// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΕΧΕΙ ΕΝΑ ΣΠΙΤΙ
// ─────────────────────────────────────────────────────────────────────────
// Ογδόντα μία κλήσεις στον πίνακα `calendar_events`, μοιρασμένες σε δεκατέσσερα
// components, καθένα με τη δική του εκδοχή των ίδιων τριών πραγμάτων: ποια
// στήλη γράφεται, ποιο είναι το πεδίο εμβέλειας και τι γίνεται αν αποτύχει.
//
// ΔΕΝ ΕΙΝΑΙ ΘΕΜΑ ΤΑΞΗΣ. Το ίδιο συγχρονιστικό μοτίβο («σβήσε ό,τι είχε γράψει
// αυτή η πηγή, γράψε το φρέσκο») ήταν γραμμένο δέκα φορές και οι δέκα
// διαφορετικά:
//
//   · Άλλες φορές σε παρτίδες των είκοσι, άλλες όλα μαζί — ένα ακίνητο με
//     εκατόν πενήντα δόσεις χτυπούσε το όριο μεγέθους αιτήματος σε ΜΕΡΙΚΕΣ
//     από τις διαδρομές, όχι σε όλες.
//   · Άλλες φορές με έλεγχο αποτελέσματος, άλλες χωρίς κανέναν.
//   · Και πάντα με τη ΔΙΑΓΡΑΦΗ ΠΡΩΤΑ.
//
// ΓΙΑΤΙ Η ΣΕΙΡΑ ΕΙΝΑΙ ΤΟ ΣΟΒΑΡΟ. Διαγραφή πρώτα σημαίνει: αν η εισαγωγή σκάσει
// στη μέση —πεσμένο δίκτυο, λήξη διακριτικού— ο χρήστης μένει με ημερολόγιο
// ΧΩΡΙΣ τις δόσεις του δανείου και χωρίς τις προθεσμίες του φόρου. Και δεν του
// το λέει κανείς: η οθόνη δείχνει άδειο, το άδειο μοιάζει με «δεν έχω τίποτα».
//
// Εδώ η σειρά είναι ανάποδη: κρατάμε τα αναγνωριστικά των παλιών, γράφουμε τα
// νέα και ΜΕΤΑ σβήνουμε ακριβώς τα παλιά. Κάθε αποτυχία αφήνει ΠΕΡΙΣΣΟΤΕΡΑ,
// ποτέ λιγότερα. Το διπλό το βλέπει ο χρήστης και διορθώνεται μόνο του στο
// επόμενο πέρασμα· το χαμένο δεν το βλέπει κανείς.
//
// Δεν είναι συναλλαγή — ο πελάτης του περιηγητή δεν έχει συναλλαγές. Είναι η
// καλύτερη σειρά που μπορεί να έχει κάτι που δεν είναι συναλλαγή.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ. Δεν ειδοποιεί τον χρήστη και δεν πετάει. Επιστρέφει `{ error }`,
// δηλαδή ακριβώς ό,τι περιμένουν η `saved()` και η `must()`, ώστε ο καλών να
// διαλέξει ο ίδιος — όπως έκανε και πριν:
//
//     if (!await saved('Οι δόσεις δεν μπήκαν στο ημερολόγιο',
//         calendar.replaceSource(db, scope, { source: src }, rows))) return
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CalendarEventsRow } from '@/lib/supabase/tables';
import type { DbError } from '@/lib/supabase/writeResult';
// ΤΟ ΠΡΟΘΕΜΑ ΤΩΝ ΦΟΡΟΛΟΓΙΚΩΝ ΓΕΓΟΝΟΤΩΝ ΖΕΙ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ ΤΩΝ ΥΠΟΧΡΕΩΣΕΩΝ, ΜΙΑ
// ΦΟΡΑ. Η αντίστροφη εισαγωγή εκεί είναι `import type`, δηλαδή σβήνεται στη
// μεταγλώττιση: δεν σχηματίζεται κύκλος στην εκτέλεση.
import { TAX_SOURCE_PREFIX } from '@/lib/tax/greekTaxCalendar';
// Ο ΚΟΙΝΟΣ ΠΥΡΗΝΑΣ ΑΝΑΓΝΩΣΗΣ. Τα ψευδώνυμα δεν είναι καλαισθησία: το αρχείο
// εξάγει ήδη δικό του `row()` — τον κατασκευαστή της γραμμής — και ονομάζει
// `rows` τις παραμέτρους του γραψίματος.
import { applyExdate, rentDueOccurrence } from '@/lib/calendar/rentDue';
import { read, rows as readRows, row as readRow, type ReadResult } from './read';
import { forInsertMany, forUpdate } from './notNull';

const TABLE = 'calendar_events';

/** Πόσες γραμμές ανά αίτημα. Το PostgREST δέχεται περισσότερες, ο περιηγητής
 *  όχι πάντα: ένα ακίνητο με τριακόσιες δόσεις έφτιαχνε αίτημα που κοβόταν. */
export const BATCH = 20;

export type EventCategory = 'tax' | 'financial' | 'bills' | 'maintenance' | 'contract' | 'tenant' | 'reminder';
export type EventPriority = 'low' | 'medium' | 'high' | 'critical';
export type EventStatus   = 'pending' | 'paid' | 'cancelled' | 'in_progress';

const CANONICAL = new Set<string>(['tax', 'financial', 'bills', 'maintenance', 'contract', 'tenant', 'reminder']);

/**
 * ΟΙ ΚΑΤΗΓΟΡΙΕΣ ΠΟΥ ΓΡΑΦΤΗΚΑΝ ΠΡΙΝ ΥΠΑΡΞΟΥΝ ΟΙ ΕΠΤΑ.
 *
 * Τρεις οθόνες έγραφαν ονόματα που το ημερολόγιο δεν γνώριζε και το ημερολόγιο
 * τα μετέφραζε στην ΑΝΑΓΝΩΣΗ με δικό του πίνακα ψευδωνύμων: έγραφε λάθος και
 * διάβαζε σωστά. Ο πίνακας ζει εδώ, δίπλα στον τύπο που εξηγεί, γιατί είναι
 * γνώση για το ΣΧΗΜΑ των δεδομένων και όχι για μια οθόνη.
 *
 * Οι νέες εγγραφές γράφουν κανονικά. Ο πίνακας μένει για τις παλιές γραμμές —
 * και για δύο σημεία (ασφάλιση, φυσικό αέριο) όπου η κατηγορία ΕΙΝΑΙ το κλειδί
 * που εμποδίζει τη διπλοεγγραφή: αλλάζοντάς την, κάθε υπάρχουσα υπενθύμιση θα
 * ξαναγραφόταν μία φορά, διπλή.
 */
export const CATEGORY_ALIASES: Record<string, EventCategory> = {
  rent_due: 'financial', deposit: 'financial', rent_income: 'financial',
  lease: 'contract', lease_end: 'contract', rent_adjustment: 'contract',
  insurance_renewal: 'contract', gas_contract: 'contract',
  taxes: 'tax',
};

export type LegacyCategory = keyof typeof CATEGORY_ALIASES;

/**
 * Η προτεραιότητα από πηγή που δεν ελέγχουμε — π.χ. την απάντηση της συνάρτησης
 * που παράγει προτάσεις. Ένα «urgent» που δεν υπάρχει στις τέσσερις τιμές
 * γραφόταν αυτούσιο στη βάση και το ημερολόγιο δεν ήξερε τι χρώμα να του δώσει.
 */
export function eventPriority(raw: string | null | undefined): EventPriority {
  const p = (raw || '').trim();
  return (p === 'low' || p === 'medium' || p === 'high' || p === 'critical') ? p : 'medium';
}

/** Η κατηγορία όπως τη διαβάζει η οθόνη: κανονική, ή μεταφρασμένη από παλιά. */
export function canonicalCategory(raw: string | null | undefined): EventCategory {
  const c = (raw || '').trim();
  if (CANONICAL.has(c)) return c as EventCategory;
  return CATEGORY_ALIASES[c] || 'reminder';
}

/** Ο πελάτης, όπως τον δίνει το `createClient()`. Το στρώμα δεν τον φτιάχνει:
 *  τον δέχεται, ώστε να δουλεύει και στον περιηγητή και στον διακομιστή. */
export type Db = SupabaseClient;

/** Σε ποιον και σε ποιο ακίνητο ανήκει το γεγονός. Και τα δύο υποχρεωτικά:
 *  ήταν χειρόγραφα σε κάθε κλήση και έλειπαν σε αρκετές. */
export interface Scope { propertyId: string; userId: string }

/** Ό,τι δίνει ο καλών. Τα σταθερά («εκκρεμές», «μεσαία προτεραιότητα», «όχι
 *  επαναλαμβανόμενο») τα συμπληρώνει το `row()` — ήταν ξεχασμένα σε τρεις
 *  διαδρομές και το γεγονός έμπαινε χωρίς κατάσταση. */
export interface EventDraft {
  title: string;
  category: EventCategory | LegacyCategory;
  event_date: string;
  amount?: number | null;
  priority?: EventPriority;
  status?: EventStatus;
  recurring?: boolean;
  recurring_interval?: string | null;
  recurrence_until?: string | null;
  recurrence_count?: number | null;
  recurrence_exdates?: string[] | null;
  notes?: string | null;
  event_time?: string | null;
  duration_minutes?: number | null;
  attachment_url?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  color?: string | null;
  bill_id?: string | null;
  /** Το αποτύπωμα του αυτόματου συγχρονισμού προθεσμιών (lib/calendar/taxSync). */
  auto_hash?: string | null;
  /** Αν λείπει, παίρνει την πηγή του `replaceSource`/`insert`. */
  source?: string;
}

export type EventRow = Omit<CalendarEventsRow, 'id' | 'created_at' | 'recurrence_exdates'> & {
  /** NOT NULL στη βάση (προεπιλογή `[]`): κενό σημαίνει απορριφθείσα εγγραφή. */
  recurrence_exdates?: string[];
};

/** Το πλήρες αντικείμενο εγγραφής, με τα σταθερά που ξεχνιούνται. */
export function row(scope: Scope, source: string, d: EventDraft): EventRow {
  return {
    property_id: scope.propertyId,
    user_id: scope.userId,
    title: d.title,
    // NOT NULL με προεπιλογή, όπως οι εξαιρέσεις πιο κάτω.
    category: d.category ?? 'reminder',
    event_date: d.event_date,
    amount: d.amount ?? null,
    priority: d.priority ?? 'medium',
    status: d.status ?? 'pending',
    recurring: d.recurring ?? false,
    recurring_interval: d.recurring_interval ?? null,
    recurrence_until: d.recurrence_until ?? null,
    recurrence_count: d.recurrence_count ?? null,
    // ΠΟΤΕ null. Η στήλη είναι `jsonb not null default '[]'` και το PostgREST
    // στέλνει το null όπως είναι, δεν βάζει την προεπιλογή. Με null κάθε
    // εισαγωγή του ημερολογίου απορριπτόταν (23502) από 22/09/2026 ως 21/10/2026:
    // χειροκίνητα γεγονότα, εισαγωγές .ics και οι αυτόματες προθεσμίες.
    recurrence_exdates: d.recurrence_exdates ?? [],
    notes: d.notes ?? null,
    event_time: d.event_time ?? null,
    duration_minutes: d.duration_minutes ?? null,
    attachment_url: d.attachment_url ?? null,
    contact_phone: d.contact_phone ?? null,
    contact_email: d.contact_email ?? null,
    color: d.color ?? null,
    bill_id: d.bill_id ?? null,
    auto_hash: d.auto_hash ?? null,
    source: d.source ?? source,
  };
}

/**
 * Η ίδια γραμμή ως ΔΙΟΡΘΩΣΗ υπάρχοντος γεγονότος.
 *
 * Το `row()` γράφει `recurrence_exdates: []` για να μη φτάσει ποτέ null σε
 * εισαγωγή. Σε ενημέρωση όμως το `[]` ΣΒΗΝΕΙ: η αποθήκευση της φόρμας με
 * «Όλη τη σειρά» έφερνε πίσω κάθε ημέρα που ο χρήστης είχε βγάλει από τη σειρά
 * (και κάθε πληρωμένο μήνα της υπενθύμισης ενοικίου). Η φόρμα δεν δείχνει τις
 * εξαιρέσεις, άρα δεν τις αγγίζει.
 */
export function editPatch(r: EventRow): Partial<CalendarEventsRow> {
  const out: Partial<EventRow> = { ...r };
  delete out.recurrence_exdates;
  return out as Partial<CalendarEventsRow>;
}

/**
 * Το αποτέλεσμα που καταλαβαίνουν ΚΑΙ η `saved()` ΚΑΙ η `must()`. Το `data: null`
 * δεν είναι διακοσμητικό: χωρίς αυτό η `must()` δεν δέχεται το αντικείμενο και
 * ο καλών θα αναγκαζόταν να διαλέξει στρατόπεδο.
 */
export interface Outcome { data: null; error: { message?: string; code?: string } | null }

/** Ποια γεγονότα εννοούμε. Συνήθως τα «δικά της» μιας πηγής συγχρονισμού. */
export interface EventMatch {
  /** Ακριβής πηγή. */
  source?: string;
  /** Οποιαδήποτε από τις πηγές. */
  sources?: string[];
  /** Πρόθεμα πηγής, π.χ. `'booking:'` για όλες τις κρατήσεις. */
  prefix?: string;
  /** Πλήρες μοτίβο LIKE της πηγής, π.χ. `'tenant:%:lease_decl'`. */
  like?: string;
  /** Πρόσθετος περιορισμός κατηγορίας, όταν η πηγή δεν αρκεί. */
  category?: EventCategory | LegacyCategory;
  /** Ακριβής τίτλος — για έλεγχο διπλοεγγραφής. */
  title?: string;
  /** Ακριβής ημέρα — για έλεγχο διπλοεγγραφής. */
  eventDate?: string;
}

/** Τα φίλτρα που χρειάζεται η `applyMatch`· ο κατασκευαστής του Supabase τα έχει όλα. */
interface MatchFilters<Q> {
  eq(column: string, value: unknown): Q;
  in(column: string, values: readonly unknown[]): Q;
  like(column: string, pattern: string): Q;
}

function applyMatch<Q extends MatchFilters<Q>>(query: Q, m: EventMatch): Q {
  let q = query;
  if (m.source !== undefined)    q = q.eq('source', m.source);
  if (m.sources !== undefined)   q = q.in('source', m.sources);
  if (m.prefix !== undefined)    q = q.like('source', `${m.prefix}%`);
  if (m.like !== undefined)      q = q.like('source', m.like);
  if (m.category !== undefined)  q = q.eq('category', m.category);
  if (m.title !== undefined)     q = q.eq('title', m.title);
  if (m.eventDate !== undefined) q = q.eq('event_date', m.eventDate);
  return q;
}

// ── ΑΝΑΓΝΩΣΗ ───────────────────────────────────────────────────────────────
//
// ΟΝΟΜΑΤΙΣΜΕΝΑ ΕΡΩΤΗΜΑΤΑ, ΟΧΙ ΓΕΝΙΚΟΣ ΚΑΤΑΣΚΕΥΑΣΤΗΣ. Ένα `of(db, propertyId)`
// που γυρίζει τον κατασκευαστή του Supabase θα ήταν λιγότερος κώδικας εδώ και
// ακριβώς η ίδια σκόρπια γνώση παραπέρα: κάθε οθόνη θα ξανάγραφε τα δικά της
// φίλτρα και ο τύπος του αποτελέσματος θα γύριζε `any` σε κάθε κλήση. Οι
// αναγνώσεις είναι έξι, όσες χρειάζονται πραγματικά και η καθεμιά λέει τι θέλει.

function scoped(db: Db, propertyId: string, columns: string) {
  return db.from(TABLE).select(columns).eq('property_id', propertyId);
}

/** Όλα τα γεγονότα ενός ακινήτου, σε χρονική σειρά. */
export async function all(db: Db, propertyId: string): Promise<CalendarEventsRow[]> {
  return readRows<CalendarEventsRow>(scoped(db, propertyId, '*').order('event_date'));
}

/**
 * Τα γεγονότα ΟΛΩΝ των ακινήτων ενός λογαριασμού, μέσα σε εύρος ημερών.
 *
 * ΓΙΑΤΙ ΑΝΑ ΧΡΗΣΤΗ ΚΑΙ ΟΧΙ ΑΝΑ ΑΚΙΝΗΤΟ. Ολες οι υπόλοιπες αναγνώσεις εδώ
 * ανήκουν σε οθόνη που κοιτάζει ΕΝΑ ακίνητο. Η συνδρομή ημερολογίου δεν είναι
 * οθόνη: είναι μία διεύθυνση για τον άνθρωπο και ο άνθρωπος έχει όλα του τα
 * ακίνητα σε ένα ημερολόγιο. Με ερώτημα ανά ακίνητο, ένας ιδιοκτήτης με δέκα
 * ακίνητα θα πλήρωνε δέκα ταξίδια στη βάση σε κάθε ανανέωση.
 */
// (Η `ofUserInRange` χωρίς σφάλμα έφυγε στις 10/11/2026: τη χρησιμοποιούσε
// μόνο το /api/push, που διαβάζει πλέον και τις σειρές με την `ofUserWithSeries`.)
/** Τα ίδια γεγονότα, με το σφάλμα ορατό (για τη συνδρομή ημερολογίου). */
export async function ofUserInRangeWithError<T = CalendarEventsRow>(
  db: Db, userId: string, from: string, to: string, columns = '*',
): Promise<ReadResult<T>> {
  return read<T>(db.from(TABLE).select(columns)
    .eq('user_id', userId).gte('event_date', from).lte('event_date', to)
    .order('event_date'));
}

/**
 * Τα γεγονότα ενός χρήστη μέσα σε εύρος, ταξινομημένα και με όριο: πρώτα τα
 * πιο κοντινά στο σήμερα (`ascending: false` για τα περασμένα, `true` για τα
 * επόμενα). Για την αναζήτηση (⌘K) και την κουκκίδα του επιλογέα.
 */
export async function ofUserNearWithError<T = CalendarEventsRow>(
  db: Db, userId: string, from: string, to: string, columns: string,
  opts: { ascending: boolean; limit: number; status?: 'pending' | 'pendingOrNone' },
): Promise<ReadResult<T>> {
  // Το φίλτρο της κατάστασης στον διακομιστή, ΠΡΙΝ από το όριο: αλλιώς οι
  // κλεισμένες γραμμές γεμίζουν το όριο και μια εκπρόθεσμη μένει απέξω.
  let q = db.from(TABLE).select(columns)
    .eq('user_id', userId).gte('event_date', from).lte('event_date', to);
  if (opts.status === 'pending') q = q.eq('status', 'pending');
  else if (opts.status === 'pendingOrNone') q = q.or('status.is.null,status.eq.pending');
  return read<T>(q.order('event_date', { ascending: opts.ascending }).limit(opts.limit));
}

/**
 * Τα γεγονότα του εύρους ΚΑΙ οι σειρές που ξεκίνησαν πριν από αυτό. Μια
 * μηνιαία σειρά είναι μία γραμμή με την πρώτη ημερομηνία· χωρίς το δεύτερο
 * σκέλος, μια σειρά που άρχισε τον Μάρτιο δεν υπάρχει για καμία υπενθύμιση
 * του Νοεμβρίου. Την ανάπτυξη την κάνει ο καλών με την `expandRecurring`.
 */
export async function ofUserWithSeries<T = CalendarEventsRow>(
  db: Db, userId: string, from: string, to: string, columns = '*',
): Promise<ReadResult<T>> {
  return read<T>(db.from(TABLE).select(columns)
    .eq('user_id', userId)
    .or(`and(event_date.gte.${from},event_date.lte.${to}),and(recurring.eq.true,event_date.lt.${from})`)
    .order('event_date'));
}

/** Τα αναγνωριστικά όσων έγραψε μια πηγή — προαιρετικά μόνο μέσα σε εύρος ημερών. */
export async function ids(
  db: Db, propertyId: string, match: EventMatch, range?: { from: string; to: string },
): Promise<string[]> {
  let q = applyMatch(scoped(db, propertyId, 'id'), match);
  if (range) q = q.gte('event_date', range.from).lte('event_date', range.to);
  return (await readRows<{ id: string }>(q.order('event_date'))).map(r => r.id);
}

/** Οι πηγές όσων γεγονότων ταιριάζουν — για να ξέρει η οθόνη τι υπάρχει ήδη. */
export async function sources(db: Db, propertyId: string, match: EventMatch): Promise<string[]> {
  return (await readRows<{ source: string | null }>(applyMatch(scoped(db, propertyId, 'source'), match)))
    .map(r => String(r.source || ''));
}

/**
 * Πηγή και κατάσταση όσων γεγονότων ταιριάζουν. Μια θεσμική προθεσμία που
 * σημειώθηκε πληρωμένη στο Ημερολόγιο κλείνει και στις άλλες οθόνες
 * (lib/facts/deadlines, `closedTaxRefs`)· γι' αυτό χρειάζεται και η κατάσταση.
 */
export async function sourceStates(
  db: Db, propertyId: string, match: EventMatch,
): Promise<{ source: string; status: string | null }[]> {
  return (await sourceStatesWithError(db, propertyId, match)).rows;
}

/** Οι ίδιες καταστάσεις, με το σφάλμα ορατό. */
export async function sourceStatesWithError(
  db: Db, propertyId: string, match: EventMatch,
): Promise<ReadResult<{ source: string; status: string | null }>> {
  const { rows, error } = await read<{ source: string | null; status: string | null }>(
    applyMatch(scoped(db, propertyId, 'source,status'), match));
  return { rows: rows.map(r => ({ source: String(r.source || ''), status: r.status ?? null })), error };
}

/** Μία προθεσμία όπως είναι γραμμένη: πού, πότε και σε ποια κατάσταση. */
export interface DeadlineRow { id: string; source: string | null; status: string | null; event_date: string | null }

/** Η ίδια, με τη σειρά της όταν επαναλαμβάνεται. */
export interface SeriesRow extends DeadlineRow { recurring: boolean | null; recurring_interval: string | null; recurrence_until: string | null }

/** Οι γραμμές συγκεκριμένων πηγών, με ημερομηνία και κατάσταση, για όποιον τις κρατά ενήμερες. */
export async function deadlineRowsWithError(db: Db, propertyId: string, sources: string[]): Promise<ReadResult<SeriesRow>> {
  return read<SeriesRow>(applyMatch(scoped(db, propertyId, 'id,source,status,event_date,recurring,recurring_interval,recurrence_until'), { sources }).order('event_date'));
}

/**
 * Όσες προθεσμίες κλείνουν από την Επισκόπηση: οι θεσμικές (`tax:`) και οι δύο
 * δηλώσεις της μίσθωσης (lib/calendar/leaseDeadlines).
 *
 * Τρία ερωτήματα μαζί, με πλήρες μοτίβο το καθένα: ένα σκέτο `tenant:%` θα
 * έφερνε και κάθε ημέρα ενοικίου και θα έφτανε το όριο των 1.000 γραμμών του
 * PostgREST. Αν αποτύχει οποιοδήποτε, αποτυγχάνει όλη η ανάγνωση.
 */
export async function closableStatesWithError(db: Db, propertyId: string): Promise<ReadResult<DeadlineRow>> {
  const wanted: EventMatch[] = [{ prefix: TAX_SOURCE_PREFIX }, { like: 'tenant:%:lease_termination' }, { like: 'tenant:%:lease_decl' }];
  const parts = await Promise.all(wanted.map(m => read<DeadlineRow>(applyMatch(scoped(db, propertyId, 'id,source,status,event_date'), m))));
  const error = parts.find(p => p.error)?.error ?? null;
  return { rows: error ? [] : parts.flatMap(p => p.rows), error };
}

/**
 * Οι ημέρες όσων γεγονότων ταιριάζουν, με το σφάλμα ορατό. Τη διαβάζει ο
 * φρουρός «νεότερο χαρτί» της σάρωσης: αποτυχία εδώ δεν σημαίνει «δεν υπάρχει
 * τίποτα», σημαίνει «δεν ξέρουμε», άρα δεν αντικαθιστούμε.
 */
export async function datesWithError(db: Db, propertyId: string, match: EventMatch): Promise<ReadResult<string>> {
  const { rows, error } = await read<{ event_date: string | null }>(applyMatch(scoped(db, propertyId, 'event_date'), match));
  return { rows: rows.map(r => String(r.event_date || '')).filter(Boolean), error };
}

/** Οι τίτλοι όσων γεγονότων ταιριάζουν. */
export async function titles(db: Db, propertyId: string, match: EventMatch): Promise<string[]> {
  return (await readRows<{ title: string }>(applyMatch(scoped(db, propertyId, 'title'), match)))
    .map(r => r.title);
}

/** Τα επόμενα γεγονότα από μια ημερομηνία και μετά. */
export async function upcoming(
  db: Db, scope: Scope, from: string, limit: number,
  columns = 'title,event_date,amount,status',
): Promise<Partial<CalendarEventsRow>[]> {
  return readRows<Partial<CalendarEventsRow>>(scoped(db, scope.propertyId, columns)
    .eq('user_id', scope.userId).gte('event_date', from).order('event_date').limit(limit));
}

/** Υπάρχει ήδη τέτοιο γεγονός; Ο έλεγχος διπλοεγγραφής, γραμμένος μία φορά. */
export async function exists(db: Db, propertyId: string, match: EventMatch): Promise<boolean> {
  return !!(await readRows<{ id: string }>(applyMatch(scoped(db, propertyId, 'id'), match).limit(1))).length;
}

/** Ό,τι χρειάζεται ο αυτόματος συγχρονισμός προθεσμιών από κάθε γραμμή `tax:*`. */
export type TaxRow = Pick<CalendarEventsRow,
  'id' | 'property_id' | 'source' | 'status' | 'title' | 'event_date' | 'category' | 'priority' | 'notes' | 'amount' | 'auto_hash'>;

const TAX_ROW_COLUMNS = 'id,property_id,source,status,title,event_date,category,priority,notes,amount,auto_hash';

/**
 * Οι θεσμικές προθεσμίες ΠΟΛΛΩΝ ακινήτων με ένα ερώτημα, με το σφάλμα ορατό.
 *
 * Ανά ακίνητο και όχι ανά χρήστη: τη γραμμή μπορεί να την έγραψε μέλος της
 * ομάδας με δικό του `user_id`, αλλά ανήκει στο ακίνητο. Αποτυχία εδώ σημαίνει
 * «δεν ξέρουμε τι υπάρχει», άρα ο συγχρονισμός δεν γράφει τίποτα.
 */
export async function taxRowsOf(db: Db, propertyIds: readonly string[]): Promise<ReadResult<TaxRow>> {
  if (!propertyIds.length) return { rows: [], error: null };
  return read<TaxRow>(db.from(TABLE).select(TAX_ROW_COLUMNS)
    .in('property_id', [...propertyIds]).like('source', `${TAX_SOURCE_PREFIX}%`));
}

/**
 * Εισαγωγή που δεν διπλογράφει. Το κλειδί `calendar_events_tax_once` κρατά μία
 * γραμμή ανά (ακίνητο, `tax:<id>`)· αν άλλος γραφέας πρόλαβε, η παρτίδα
 * απορρίπτεται ολόκληρη (23505) και ξαναδοκιμάζεται γραμμή-γραμμή, όπου το
 * «υπάρχει ήδη» δεν είναι σφάλμα: είναι ακριβώς αυτό που θέλαμε.
 */
export async function insertOnce(db: Db, rows: EventRow[]): Promise<Outcome> {
  for (let i = 0; i < rows.length; i += BATCH) {
    const part = forInsertMany(TABLE, rows.slice(i, i + BATCH));
    const { error } = await db.from(TABLE).insert(part);
    if (!error) continue;
    if (error.code !== '23505') return { data: null, error };
    for (const one of part) {
      const { error: e } = await db.from(TABLE).insert(one);
      if (e && e.code !== '23505') return { data: null, error: e };
    }
  }
  return { data: null, error: null };
}

// ── ΓΡΑΨΙΜΟ ────────────────────────────────────────────────────────────────

/** Εισαγωγή σε παρτίδες. Σταματά στο πρώτο σφάλμα και το επιστρέφει. */
export async function insert(db: Db, rows: EventRow[]): Promise<Outcome> {
  for (let i = 0; i < rows.length; i += BATCH) {
    const { error } = await db.from(TABLE).insert(forInsertMany(TABLE, rows.slice(i, i + BATCH)));
    if (error) return { data: null, error };
  }
  return { data: null, error: null };
}

/** Ένα γεγονός, με το αναγνωριστικό του πίσω. */
export async function add(
  db: Db, scope: Scope, source: string, draft: EventDraft,
): Promise<{ data: { id: string } | null; error: { message?: string; code?: string } | null }> {
  return db.from(TABLE).insert(row(scope, source, draft)).select('id').single();
}

/**
 * Ένα γεγονός με αναγνωριστικό που ορίζει ο καλών. Για την επιβεβαίωση της
 * Νόας (lib/assistant/confirm.ts): το id βγαίνει από την πρόταση, οπότε δεύτερη
 * επιβεβαίωση της ίδιας κάρτας πέφτει στο ίδιο κλειδί (23505) αντί για δεύτερη γραμμή.
 */
export async function addWithId(
  db: Db, scope: Scope, source: string, draft: EventDraft, id: string,
): Promise<{ data: { id: string } | null; error: { message?: string; code?: string } | null }> {
  return db.from(TABLE).insert({ ...row(scope, source, draft), id }).select('id').single();
}

/**
 * Αλλαγή κατάστασης ΜΟΝΟ αν η γραμμή είναι του χρήστη ΚΑΙ βρίσκεται ακόμη στην
 * κατάσταση `from` (σύγκριση και αλλαγή). Λέει αν άλλαξε κάτι. Η αναίρεση της
 * Νόας δεν γυρίζει πίσω μια αλλαγή που έκανε κάποιος άλλος στο μεταξύ.
 */
export async function setStatusIfOfUser(
  db: Db, userId: string, id: string, from: EventStatus, to: EventStatus,
): Promise<{ changed: boolean; error: DbError | null }> {
  const { data, error } = await db.from(TABLE).update({ status: to }).eq('id', id).eq('user_id', userId).eq('status', from).select('id');
  return { changed: Array.isArray(data) && data.length > 0, error: error as DbError | null };
}

/** Ενημέρωση μιας γραμμής. */
export function update(db: Db, id: string, patch: Partial<CalendarEventsRow>): PromiseLike<{ error: DbError | null }> {
  return db.from(TABLE).update(forUpdate(TABLE, patch)).eq('id', id);
}

/**
 * Ενημέρωση πολλών γραμμών με ΕΝΑ αίτημα.
 *
 * Η μαζική σήμανση «πληρωμένο» έστελνε ένα αίτημα ΑΝΑ γεγονός μέσα σε
 * `Promise.all`: πενήντα επιλεγμένα γεγονότα, πενήντα ταξίδια στον διακομιστή
 * και πενήντα πιθανά μηνύματα σφάλματος για την ίδια ενέργεια.
 */
export function updateMany(db: Db, ids: string[], patch: Partial<CalendarEventsRow>): PromiseLike<{ error: DbError | null }> {
  return db.from(TABLE).update(forUpdate(TABLE, patch)).in('id', ids);
}

/**
 * Ενημέρωση όσων γεγονότων κρέμονται από έναν λογαριασμό. Ο εξοφλημένος
 * λογαριασμός κλείνει και την υπενθύμισή του — αλλιώς το ημερολόγιο ζητά
 * πληρωμή που έχει ήδη γίνει.
 */
export function updateByBill(db: Db, billId: string, patch: Partial<CalendarEventsRow>): PromiseLike<{ error: DbError | null }> {
  return db.from(TABLE).update(forUpdate(TABLE, patch)).eq('bill_id', billId);
}

/** Διαγραφή μιας γραμμής ή πολλών, με ένα αίτημα. */
export function remove(db: Db, id: string | string[]): PromiseLike<{ error: DbError | null }> {
  return Array.isArray(id)
    ? db.from(TABLE).delete().in('id', id)
    : db.from(TABLE).delete().eq('id', id);
}

/**
 * Αντικαθιστά ό,τι είχε γράψει μια πηγή με το φρέσκο σύνολο.
 *
 * Η σειρά είναι: διάβασε τα παλιά αναγνωριστικά, γράψε τα νέα, σβήσε τα παλιά.
 * Ό,τι και να πάει στραβά, ο χρήστης δεν χάνει γεγονότα — το χειρότερο που
 * βλέπει είναι διπλά και το επόμενο πέρασμα τα καθαρίζει.
 */
export async function replaceSource(
  db: Db, scope: Scope, match: EventMatch, drafts: EventDraft[],
): Promise<Outcome> {
  const sourceOf = match.source ?? match.prefix ?? (match.sources?.[0] ?? '');
  const { rows: old, error: readError } = await read<{ id: string }>(
    applyMatch(scoped(db, scope.propertyId, 'id'), match));
  // Ο ΤΥΠΟΣ, ΟΧΙ ΤΟ ΑΝΤΙΚΕΙΜΕΝΟ. Το `read` δίνει `DbError`, όπου το `message`
  // επιτρέπεται να είναι `null`· το `Outcome` — ό,τι δέχονται η `saved()` και η
  // `must()` — θέλει τη στενότερη μορφή. Πριν περνούσε αθόρυβα επειδή το
  // ερώτημα ήταν `any`. Το σφάλμα προωθείται αυτούσιο, όπως και πριν.
  if (readError) return { data: null, error: readError as Outcome['error'] };

  if (drafts.length) {
    const { error } = await insert(db, drafts.map(d => row(scope, sourceOf, d)));
    if (error) return { data: null, error };
  }

  const stale = old.map(r => r.id);
  for (let i = 0; i < stale.length; i += BATCH) {
    const { error } = await db.from(TABLE).delete().in('id', stale.slice(i, i + BATCH));
    if (error) return { data: null, error };
  }
  return { data: null, error: null };
}

/**
 * Το ΤΡΙΤΟ μοτίβο, δίπλα στο «αντικατάστησέ τα όλα»: κάθε προσχέδιο έχει τη
 * ΔΙΚΗ του πηγή (`tenant:<id>:rent_due`) και ο συγχρονισμός δεν πρέπει να
 * σβήσει τίποτα — μια υπενθύμιση ενοικίου κουβαλά εξαιρέσεις ημερών που ο
 * χρήστης έχει σημειώσει με το χέρι και το «σβήσε και ξαναγράψε» θα τις έτρωγε.
 *
 * Βάζει ό,τι λείπει και, αν `refresh`, φρεσκάρει ό,τι υπάρχει. Τα υπόλοιπα
 * μένουν ακριβώς όπως είναι.
 */
export async function upsertBySource(
  db: Db, scope: Scope, prefix: string, drafts: EventDraft[],
  opts: { refresh?: boolean; fields?: (keyof CalendarEventsRow)[] } = {},
): Promise<Outcome> {
  const { rows: existing, error: readError } = await read<{ id: string; source: string | null; recurring: boolean | null }>(
    scoped(db, scope.propertyId, 'id,source,recurring').like('source', `${prefix}%`));
  // Ίδια στένωση τύπου με το `replaceSource` παραπάνω.
  if (readError) return { data: null, error: readError as Outcome['error'] };

  const idBySource = new Map<string, string>();
  for (const r of existing) {
    // Η σειρά, όχι μια πληρωμένη ημέρα της με την ίδια πηγή: το φρεσκάρισμα θα
    // μετακινούσε την πληρωμή στον επόμενο μήνα και θα άφηνε τη σειρά πίσω.
    if (r.source && (r.recurring || !idBySource.has(r.source))) idBySource.set(r.source, r.id);
  }

  const fresh = drafts.filter(d => !idBySource.has(d.source ?? prefix));
  if (fresh.length) {
    const { error } = await insert(db, fresh.map(d => row(scope, prefix, d)));
    if (error) return { data: null, error };
  }

  if (opts.refresh) {
    const fields = opts.fields ?? ['event_date', 'amount', 'title', 'notes'];
    for (const d of drafts) {
      const id = idBySource.get(d.source ?? prefix);
      if (!id) continue;
      const full = row(scope, prefix, d) as Record<string, unknown>;
      const patch: Record<string, unknown> = {};
      for (const f of fields) patch[f] = full[f];
      const { error } = await db.from(TABLE).update(patch).eq('id', id);
      if (error) return { data: null, error };
    }
  }
  return { data: null, error: null };
}

/** Μία γραμμή που αναγνωρίζεται από την πηγή της, όπως είναι αποθηκευμένη. */
export async function bySource(
  db: Db, propertyId: string, source: string, columns: string,
): Promise<Partial<CalendarEventsRow> | null> {
  // Η πληρωμένη ημέρα μιας σειράς κρατά την ΠΗΓΗ της σειράς (payOccurrence), άρα οι
  // γραμμές μπορεί να είναι πολλές: πρώτη η σειρά. Με σκέτο `maybeSingle` οι δύο
  // γραμμές έδιναν σφάλμα και η υπενθύμιση ενοικίου δεν ενημερωνόταν.
  return readRow<Partial<CalendarEventsRow>>(
    scoped(db, propertyId, columns).eq('source', source).order('recurring', { ascending: false, nullsFirst: false }).limit(1).maybeSingle());
}

/**
 * Κλείνει ή ξανανοίγει την υπενθύμιση ενοικίου ενός μήνα (`recurrence_exdates`).
 * Τη ζητούν οι οθόνες και η αυτόματη ανάγνωση της τράπεζας: ενοίκιο που μπήκε
 * δεν επιτρέπεται να θυμίζεται.
 */
export async function setRentDuePaid(
  db: Db, tenantId: string, propertyId: string, year: number, month: number, paid: boolean,
): Promise<{ error: DbError | null }> {
  const ev = await bySource(db, propertyId, `tenant:${tenantId}:rent_due`, 'id,event_date,recurrence_exdates');
  if (!ev?.event_date || !ev.id) return { error: null };
  const next = applyExdate(ev.recurrence_exdates as string[] | null, rentDueOccurrence(ev.event_date, year, month), paid);
  return next ? update(db, ev.id, { recurrence_exdates: next }) : { error: null };
}

/** Το ίδιο για πολλές δόσεις μαζί: μία ανάγνωση και μία εγγραφή ανά υπενθύμιση, όχι δύο ανά δόση. */
export async function setRentDuePaidMany(
  db: Db, items: readonly { tenantId: string; propertyId: string; year: number; month: number }[],
): Promise<{ error: DbError | null }> {
  if (!items.length) return { error: null };
  const sourceOf = (tenantId: string) => `tenant:${tenantId}:rent_due`;
  const { rows, error } = await read<Pick<CalendarEventsRow, 'id' | 'source' | 'event_date' | 'recurrence_exdates' | 'recurring'>>(
    db.from(TABLE).select('id,source,event_date,recurrence_exdates,recurring').in('source', [...new Set(items.map(i => sourceOf(i.tenantId)))]));
  if (error) return { error };
  const changed = [...new Set(items.map(i => sourceOf(i.tenantId)))].flatMap(source => {
    // Η σειρά πρώτα, όπως στη `bySource`: η πληρωμένη ημέρα της κρατά την ίδια πηγή.
    const own = rows.filter(r => r.source === source), ev = own.find(r => r.recurring) ?? own[0];
    if (!ev?.event_date) return [];
    let dates = ev.recurrence_exdates as string[] | null, moved = false;
    for (const i of items) if (sourceOf(i.tenantId) === source) {
      const next = applyExdate(dates, rentDueOccurrence(ev.event_date, i.year, i.month), true);
      if (next) { dates = next; moved = true; }
    }
    return moved ? [{ id: ev.id, dates: dates ?? [] }] : [];
  });
  const done = await Promise.all(changed.map(c => update(db, c.id, { recurrence_exdates: c.dates })));
  return { error: (done.find(d => d.error)?.error as DbError | undefined) ?? null };
}

/**
 * Το γεγονός μιας πηγής, με το σφάλμα ορατό. Το `bySource` γυρίζει `null` και
 * για «δεν υπάρχει» και για «δεν διαβάστηκε»· όποιος γράφει με βάση την
 * απάντηση (lib/home/markDone.ts) πρέπει να ξέρει ποιο από τα δύο ισχύει.
 */
export async function stateBySourceWithError(
  db: Db, propertyId: string, source: string,
): Promise<{ row: { id: string; status: string | null } | null; error: DbError | null }> {
  const { rows, error } = await read<{ id: string; status: string | null }>(
    scoped(db, propertyId, 'id,status').eq('source', source));
  return { row: rows[0] ?? null, error };
}

/** Σβήνει ό,τι έγραψε μια πηγή, χωρίς να γράψει τίποτα στη θέση του. */
export function clearSource(db: Db, scope: Scope, match: EventMatch): Promise<Outcome> {
  return replaceSource(db, scope, match, []);
}

// ── «ΠΛΗΡΩΣΑ» ΤΩΝ ΥΠΕΝΘΥΜΙΣΕΩΝ (lib/reminders/payRedeem.ts) ──────────────────
// Ο καλών έχει τον service role, άρα καμία RLS δεν κρίνει τον ιδιοκτήτη: και η
// ανάγνωση και η ενημέρωση φιλτράρουν ΡΗΤΑ με το `user_id` του διακριτικού.

/** Ενα γεγονός, ΜΟΝΟ αν ανήκει στον χρήστη. */
export async function ofUserById<T = CalendarEventsRow>(
  db: Db, userId: string, id: string, columns: string,
): Promise<{ row: T | null; error: DbError | null }> {
  const { data, error } = await db.from(TABLE).select(columns).eq('id', id).eq('user_id', userId).maybeSingle();
  return { row: (data as T | null) ?? null, error: error as DbError | null };
}

/** Τα γεγονότα μιας ημέρας ενός ακινήτου, ΜΟΝΟ του χρήστη (lib/calendar/payOccurrence.ts). */
export async function dayRowsOfUser(
  db: Db, userId: string, propertyId: string | null, date: string,
): Promise<ReadResult<Pick<CalendarEventsRow, 'id' | 'status' | 'source' | 'title' | 'recurring'>>> {
  if (!propertyId) return { rows: [], error: null };
  return read(db.from(TABLE).select('id,status,source,title,recurring')
    .eq('user_id', userId).eq('property_id', propertyId).eq('event_date', date));
}

/** Οι εξαιρεμένες ημέρες μιας σειράς, ΜΟΝΟ αν ανήκει στον χρήστη. */
export function setExdatesOfUser(db: Db, userId: string, id: string, exdates: string[]): PromiseLike<{ error: DbError | null }> {
  return db.from(TABLE).update({ recurrence_exdates: exdates }).eq('id', id).eq('user_id', userId);
}

/** Η κατάσταση ενός γεγονότος, ΜΟΝΟ αν ανήκει στον χρήστη. */
export function setStatusOfUser(db: Db, userId: string, id: string, status: EventStatus): PromiseLike<{ error: DbError | null }> {
  return db.from(TABLE).update({ status }).eq('id', id).eq('user_id', userId);
}
