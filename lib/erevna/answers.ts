// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΡΩΤΗΣΕΙΣ ΤΗΣ ΕΡΕΥΝΑΣ ΙΔΙΟΚΤΗΤΩΝ ΚΑΙ Ο ΕΛΕΓΧΟΣ ΤΩΝ ΑΠΑΝΤΗΣΕΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Μία πηγή για τρία μέρη: η σελίδα διαβάζει από εδώ ερωτήσεις, επιλογές και
// διαδρομή, η ενέργεια app/erevna/actions.ts ελέγχει με το `checkSurveyAnswers` και οι
// περιορισμοί των στηλών στη μετανάστευση γράφουν τα ίδια αναγνωριστικά (το
// answers.test.ts διαβάζει το SQL και τα συγκρίνει). Χωρίς `node:` εισαγωγές:
// το φορτώνει και ο πελάτης.
//
// ΠΩΣ ΡΩΤΑΜΕ (απόφαση ιδιοκτήτη 07/12/2026, «πιο στοχευμένη και ποιοτική»):
//   · η πρώτη ερώτηση χωρίζει τον επισκέπτη σε πέντε ομάδες και οι επόμενες
//     αλλάζουν λόγια και επιλογές ανά ομάδα·
//   · ρωτάμε για κάτι που ΕΓΙΝΕ (η τελευταία δουλειά που πήρε πάνω από μία
//     ώρα, τι την καθυστέρησε, τι χρησιμοποιεί σήμερα, πόσα πλήρωσε πέρσι),
//     όχι τι θα ήθελε. Η μόνη υποθετική είναι το «πόσα θα έδινες», στο τέλος,
//     με τα ποσά των πακέτων χωρίς να λέμε ότι είναι δικά μας·
//   · μία ανοιχτή ερώτηση, για την ιστορία εκείνης της φοράς·
//   · όποιος απαντά «τίποτα τον τελευταίο χρόνο» δεν βλέπει τις δύο
//     ερωτήσεις για εκείνη τη φορά· ο ενοικιαστής δεν βλέπει τα εργαλεία, τις
//     ώρες, τα έξοδα και το «πόσα θα έδινες».
//
// ΤΑ ΠΟΣΑ ΔΕΝ ΓΡΑΦΟΝΤΑΙ ΕΔΩ ΜΕ ΤΟ ΧΕΡΙ ΣΕ ΚΕΙΜΕΝΟ. Οι ετικέτες για το
// «πόσα θα έδινες» βγαίνουν από το PLANS και για τα έξοδα από το
// `SPEND_BOUNDS`, στον διακομιστή (lib/erevna/money.ts) και περνούν στη
// σελίδα ως ιδιότητες. Εδώ μένουν μόνο τα αναγνωριστικά.
//
// ΤΙ ΚΡΑΤΑΜΕ: μόνο τις απαντήσεις. Το email, αν το γράψει, φτάνει μόνο στην
// αποστολή του συνδέσμου και δεν αποθηκεύεται (lib/erevna/submit.ts). Κανένα
// όνομα, καμία διεύθυνση IP, κανένα αναγνωριστικό συσκευής.
// ═══════════════════════════════════════════════════════════════════════════

export type Option<Id extends string = string> = { id: Id; label: string; note?: string };

// ── Η πρώτη ερώτηση: ποιος απαντά ─────────────────────────────────────────
export const SEGMENTS = [
  { id: 'own', label: 'Ιδιοκατοίκηση', note: 'Μένω σε δικό μου σπίτι ή το κρατώ για την οικογένεια' },
  { id: 'long', label: 'Μακροχρόνια μίσθωση', note: 'Νοικιάζω σε ενοικιαστή με συμβόλαιο' },
  { id: 'short', label: 'Βραχυχρόνια μίσθωση', note: 'Airbnb, Booking ή παρόμοιες πλατφόρμες' },
  { id: 'manager', label: 'Διαχειριστής', note: 'Διαχειρίζομαι ακίνητα άλλων, επαγγελματικά' },
  { id: 'tenant', label: 'Ενοικιαστής', note: 'Νοικιάζω το σπίτι που μένω' },
] as const satisfies readonly Option[];
export type Segment = (typeof SEGMENTS)[number]['id'];

// ── Πόσα ακίνητα (ή, για τον ενοικιαστή, από ποιον νοικιάζει) ──────────────
const PROFILE_OWNER = [
  { id: '1', label: '1' },
  { id: '2-3', label: '2 έως 3' },
  { id: '4-10', label: '4 έως 10' },
  { id: '10+', label: 'Πάνω από 10' },
] as const satisfies readonly Option[];
const PROFILE_MANAGER = [
  { id: 'm1-10', label: 'Έως 10' },
  { id: 'm11-50', label: '11 έως 50' },
  { id: 'm51-200', label: '51 έως 200' },
  { id: 'm200+', label: 'Πάνω από 200' },
] as const satisfies readonly Option[];
const PROFILE_TENANT = [
  { id: 't-private', label: 'Από ιδιώτη, απευθείας' },
  { id: 't-agent', label: 'Μέσω μεσίτη ή διαχειριστή' },
  { id: 't-company', label: 'Από εταιρεία' },
] as const satisfies readonly Option[];

// ── Η τελευταία δουλειά που πήρε πάνω από μία ώρα ──────────────────────────
// Η πιο πρόσφατη, όχι η πιο συχνή: η μνήμη της πιο πρόσφατης είναι ακριβής,
// της «πιο συχνής» είναι γνώμη. Το `none` κλείνει τις δύο επόμενες.
export const NONE = 'none';
const NONE_OPT = { id: NONE, label: 'Τίποτα τον τελευταίο χρόνο' } as const;
const TASK_OWN = [
  { id: 'own-tax', label: 'Ε9 ή φορολογική δήλωση' },
  { id: 'own-enfia', label: 'ΕΝΦΙΑ: έλεγχος, διόρθωση ή δόσεις' },
  { id: 'own-bills', label: 'Λογαριασμοί και κοινόχρηστα' },
  { id: 'own-repair', label: 'Επισκευή ή ανακαίνιση' },
  { id: 'own-transfer', label: 'Χαρτιά για αγορά, πώληση ή μεταβίβαση' },
  NONE_OPT,
] as const satisfies readonly Option[];
const TASK_LONG = [
  { id: 'long-lease', label: 'Δήλωση ή ανανέωση μίσθωσης στο Taxisnet' },
  { id: 'long-e2', label: 'Ε2 και φορολογική δήλωση' },
  { id: 'long-late', label: 'Ενοίκιο που άργησε ή δεν ήρθε' },
  { id: 'long-raise', label: 'Αναπροσαρμογή ενοικίου' },
  { id: 'long-repair', label: 'Βλάβη ή επισκευή' },
  { id: 'long-turnover', label: 'Αλλαγή ενοικιαστή' },
  NONE_OPT,
] as const satisfies readonly Option[];
const TASK_SHORT = [
  { id: 'short-registry', label: 'Μητρώο βραχυχρόνιας και ΑΜΑ' },
  { id: 'short-declare', label: 'Δηλώσεις διαμονών στην ΑΑΔΕ' },
  { id: 'short-fee', label: 'Τέλος ανθεκτικότητας' },
  { id: 'short-payouts', label: 'Συμφωνία εσόδων από τις πλατφόρμες' },
  { id: 'short-ops', label: 'Καθαρισμός, κλειδιά, αφίξεις' },
  { id: 'short-e2', label: 'Ε2 και φορολογική δήλωση' },
  NONE_OPT,
] as const satisfies readonly Option[];
const TASK_MANAGER = [
  { id: 'mgr-report', label: 'Αναφορά ή εκκαθάριση σε ιδιοκτήτη' },
  { id: 'mgr-rent', label: 'Είσπραξη και συμφωνία ενοικίων' },
  { id: 'mgr-lease', label: 'Δηλώσεις μίσθωσης για πελάτες' },
  { id: 'mgr-invoice', label: 'Παραστατικά και myDATA' },
  { id: 'mgr-repair', label: 'Συντονισμός συνεργείων' },
  { id: 'mgr-tenant', label: 'Εύρεση ή αλλαγή ενοικιαστή' },
  NONE_OPT,
] as const satisfies readonly Option[];
const TASK_TENANT = [
  { id: 'ten-refund', label: 'Η επιστροφή ενοικίου από την ΑΑΔΕ' },
  { id: 'ten-lease', label: 'Η δήλωση της μίσθωσης' },
  { id: 'ten-deposit', label: 'Η επιστροφή της εγγύησης' },
  { id: 'ten-repair', label: 'Βλάβη που άργησε να φτιαχτεί' },
  { id: 'ten-raise', label: 'Αύξηση ενοικίου' },
  { id: 'ten-bills', label: 'Κοινόχρηστα και λογαριασμοί' },
  NONE_OPT,
] as const satisfies readonly Option[];

// ── Τι καθυστέρησε εκείνη τη φορά (ίδιες επιλογές για όλους, για σύγκριση) ──
export const FRICTIONS = [
  { id: 'rules', label: 'Δεν ήξερα τι ισχύει ή τι πρέπει να κάνω' },
  { id: 'papers', label: 'Έψαχνα χαρτιά και στοιχεία' },
  { id: 'waiting', label: 'Περίμενα άλλον: λογιστή, ενοικιαστή, υπηρεσία' },
  { id: 'platform', label: 'Η πλατφόρμα: Taxisnet, myAADE ή άλλη' },
  { id: 'late', label: 'Το θυμήθηκα αργά, κοντά στην προθεσμία' },
  { id: 'money', label: 'Λάθος, πρόστιμο ή χαμένα χρήματα' },
  { id: 'smooth', label: 'Τίποτα, πήγε ομαλά' },
] as const satisfies readonly Option[];

// ── Τι χρησιμοποιεί σήμερα (πολλαπλή) ──────────────────────────────────────
const T = {
  accountant: { id: 'accountant', label: 'Λογιστή' },
  sheet: { id: 'sheet', label: 'Excel ή άλλο φύλλο' },
  paper: { id: 'paper', label: 'Χαρτιά και φακέλους' },
  gov: { id: 'gov', label: 'Taxisnet και myAADE, χωρίς βοήθεια' },
  app: { id: 'app', label: 'Εφαρμογή ή πρόγραμμα' },
  pms: { id: 'pms', label: 'Channel manager ή PMS' },
  platform: { id: 'platform', label: 'Μόνο τις ίδιες τις πλατφόρμες' },
  mgmt: { id: 'mgmt', label: 'Πρόγραμμα διαχείρισης ακινήτων' },
  erp: { id: 'erp', label: 'Λογιστικό πρόγραμμα ή ERP' },
  memory: { id: 'memory', label: 'Τίποτα, τα θυμάμαι' },
} as const satisfies Record<string, Option>;
const TOOLS_OWNER = [T.accountant, T.sheet, T.paper, T.gov, T.app, T.memory] as const;
const TOOLS_SHORT = [T.platform, T.pms, T.sheet, T.accountant, T.gov, T.memory] as const;
const TOOLS_MANAGER = [T.mgmt, T.erp, T.sheet, T.accountant, T.paper] as const;

// ── Ώρες τον μήνα ──────────────────────────────────────────────────────────
const HOURS_OWNER = [
  { id: 'h-lt1', label: 'Λιγότερο από 1' },
  { id: 'h1-3', label: '1 έως 3' },
  { id: 'h4-10', label: '4 έως 10' },
  { id: 'h10+', label: 'Πάνω από 10' },
] as const satisfies readonly Option[];
const HOURS_MANAGER = [
  { id: 'h-lt10', label: 'Λιγότερο από 10' },
  { id: 'h10-40', label: '10 έως 40' },
  { id: 'h40-100', label: '40 έως 100' },
  { id: 'h100+', label: 'Πάνω από 100' },
] as const satisfies readonly Option[];

// ── Πόσα πλήρωσε πέρσι ─────────────────────────────────────────────────────
// Τα όρια σε ευρώ. Οι ετικέτες γράφονται από το lib/erevna/money.ts.
export const SPEND_BOUNDS = [100, 300, 1000] as const;
export const SPEND_IDS = ['zero', 'low', 'mid', 'high', 'top', 'unknown'] as const;

// ── Πόσα θα έδινε το πολύ τον μήνα ─────────────────────────────────────────
// Ενα όριο ανά πληρωμένο πακέτο, με την τιμή του από το PLANS: «έως Χ»
// σημαίνει «έως την τιμή του solo». Αν αλλάξει τιμή, αλλάζει η ετικέτα και η
// απάντηση διαβάζεται με την τιμή της ημέρας της.
export const WTP_PLANS = ['solo', 'owner', 'agency', 'office'] as const;
export const WTP_IDS = ['nothing', ...WTP_PLANS, 'above'] as const;

/** Το πακέτο όπου σταματά η λίστα όσων έχουν 1 έως 3 ακίνητα (απόφαση ιδιοκτήτη 07/12/2026). */
export const WTP_SMALL_TOP = 'agency' as const satisfies (typeof WTP_PLANS)[number];
/** Ιδιοκτήτης (όχι διαχειριστής, όχι ενοικιαστής) με 1 έως 3 ακίνητα. */
export function isSmallOwner(segment: Segment, profile: string): boolean {
  return (segment === 'own' || segment === 'long' || segment === 'short') && (profile === '1' || profile === '2-3');
}
/** Οι επιλογές του «πόσα θα έδινες» που βλέπει ο καθένας· οι μικροί δεν βλέπουν ό,τι είναι πάνω από το `WTP_SMALL_TOP`. */
export function wtpIdsFor(segment: Segment, profile: string): readonly string[] {
  if (!isSmallOwner(segment, profile)) return WTP_IDS;
  const cut = WTP_PLANS.indexOf(WTP_SMALL_TOP);
  return WTP_IDS.filter(id => !(WTP_PLANS as readonly string[]).includes(id) || WTP_PLANS.indexOf(id as (typeof WTP_PLANS)[number]) <= cut);
}

/** Το μήκος της ιστορίας. */
export const STORY_MAX = 600;
/** Το μήκος του email (RFC 5321). */
export const EMAIL_MAX = 254;

export type Step =
  | 'segment' | 'profile' | 'lastTask' | 'friction' | 'story'
  | 'tools' | 'hours' | 'spend' | 'wtp' | 'email';

/** Η σειρά των οθονών για κάθε ομάδα. `lastTask = none` κόβει τις δύο επόμενες. */
export function pathFor(segment: Segment | null, lastTask: string | null): Step[] {
  const story: Step[] = lastTask === NONE ? [] : ['friction', 'story'];
  const head: Step[] = ['segment', 'profile', 'lastTask', ...story];
  if (segment === 'tenant') return [...head, 'email'];
  return [...head, 'tools', 'hours', 'spend', 'wtp', 'email'];
}
/** Οι περισσότερες οθόνες που βλέπει κανείς: ιδιοκτήτης με ιστορία. */
export const MAX_QUESTIONS = pathFor('long', 'x').length;

type Text = { title: string; hint?: string };
type BySegment<V> = { owner: V; manager: V; tenant?: V };
function pickBy<V>(s: Segment, v: BySegment<V>): V {
  if (s === 'manager') return v.manager;
  if (s === 'tenant' && v.tenant !== undefined) return v.tenant;
  return v.owner;
}

export const PROFILE_BY: Record<Segment, readonly Option[]> = {
  own: PROFILE_OWNER, long: PROFILE_OWNER, short: PROFILE_OWNER, manager: PROFILE_MANAGER, tenant: PROFILE_TENANT,
};
export const TASK_BY: Record<Segment, readonly Option[]> = {
  own: TASK_OWN, long: TASK_LONG, short: TASK_SHORT, manager: TASK_MANAGER, tenant: TASK_TENANT,
};
export const TOOLS_BY: Record<Exclude<Segment, 'tenant'>, readonly Option[]> = {
  own: TOOLS_OWNER, long: TOOLS_OWNER, short: TOOLS_SHORT, manager: TOOLS_MANAGER,
};
export const HOURS_BY: Record<Exclude<Segment, 'tenant'>, readonly Option[]> = {
  own: HOURS_OWNER, long: HOURS_OWNER, short: HOURS_OWNER, manager: HOURS_MANAGER,
};

const RECENT = 'Η πιο πρόσφατη, όχι η πιο συχνή.';
const PICK_ALL = 'Διάλεξε όσα ισχύουν.';
const ESTIMATE = 'Μια εκτίμηση αρκεί.';

/** Τίτλος και υπότιτλος κάθε ερώτησης, ανά ομάδα. */
export function textFor(step: Exclude<Step, 'email'>, s: Segment): Text {
  switch (step) {
    case 'segment': return { title: 'Ποιο σε περιγράφει καλύτερα;', hint: 'Αν ισχύουν πολλά, διάλεξε αυτό που σου παίρνει περισσότερο χρόνο.' };
    case 'profile': return pickBy(s, {
      owner: { title: 'Πόσα ακίνητα έχεις;', hint: 'Μαζί με αποθήκες, θέσεις στάθμευσης και οικόπεδα.' },
      manager: { title: 'Πόσα ακίνητα διαχειρίζεσαι;' },
      tenant: { title: 'Από ποιον νοικιάζεις;' },
    });
    case 'lastTask': return pickBy(s, {
      owner: { title: 'Ποια ήταν η τελευταία δουλειά για τα ακίνητα που σου πήρε πάνω από μία ώρα;', hint: RECENT },
      manager: { title: 'Ποια ήταν η τελευταία διοικητική δουλειά που σου πήρε πάνω από μία ώρα;', hint: RECENT },
      tenant: { title: 'Ποιο ήταν το τελευταίο θέμα με το σπίτι που σου πήρε πάνω από μία ώρα;', hint: 'Το πιο πρόσφατο, όχι το πιο συχνό.' },
    });
    case 'friction': return { title: 'Τι σε καθυστέρησε περισσότερο εκείνη τη φορά;' };
    case 'story': return { title: 'Πες μας με δυο λόγια τι έγινε εκείνη τη φορά.', hint: 'Προαιρετικό. Τι έκανες, πόσο κράτησε, τι θα ήθελες να είχε γίνει αλλιώς.' };
    case 'tools': return pickBy(s, {
      owner: { title: 'Τι χρησιμοποιείς σήμερα για να τα παρακολουθείς;', hint: PICK_ALL },
      manager: { title: 'Με τι δουλεύεις σήμερα;', hint: PICK_ALL },
    });
    case 'hours': return pickBy(s, {
      owner: { title: 'Πόσες ώρες τον μήνα σου παίρνουν τα ακίνητα;', hint: 'Κατά μέσο όρο, μαζί με χαρτιά, τηλέφωνα και αναμονές.' },
      manager: { title: 'Πόσες ώρες τον μήνα πάνε σε δηλώσεις, παραστατικά και αναφορές;', hint: 'Για όλη την ομάδα, κατά μέσο όρο.' },
    });
    case 'spend': return pickBy(s, {
      owner: { title: 'Πόσα πλήρωσες πέρσι για βοήθεια με τα ακίνητα;', hint: `Λογιστής, διαχειριστής, προγράμματα. ${ESTIMATE}` },
      manager: { title: 'Πόσα πλήρωσε πέρσι το γραφείο για προγράμματα;', hint: `Διαχείριση, λογιστικό, συνδρομές. ${ESTIMATE}` },
    });
    case 'wtp': return { title: 'Πόσα θα έδινες το πολύ τον μήνα για να γίνονται αυτά χωρίς εσένα;', hint: 'Για όσα απάντησες ως εδώ.' };
  }
}

export interface SurveyAnswers {
  segment: Segment;
  profile: string;
  lastTask: string;
  friction: string | null;
  story: string | null;
  tools: string[] | null;
  hours: string | null;
  spend: string | null;
  wtp: string | null;
  email: string | null;
}

export type Checked = { ok: true; value: SurveyAnswers } | { ok: false; error: string };

const ids = (list: readonly Option[]) => new Set(list.map(o => o.id));
/** Λίστα επιλογών χωρίς διπλά, μόνο από τις γνωστές· αλλιώς `null`. */
function pick(raw: unknown, known: Set<string>): string[] | null {
  if (!Array.isArray(raw)) return null;
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== 'string' || !known.has(v)) return null;
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

/** Κείμενο χωρίς χαρακτήρες ελέγχου και κενά στις άκρες· κενό γίνεται `null`. */
function text(raw: unknown): string | null | undefined {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') return undefined;
  // Χαρακτήρες ελέγχου έξω, εκτός από αλλαγή γραμμής και στηλοθέτη.
  const t = Array.from(raw).filter(c => { const n = c.charCodeAt(0); return n === 9 || n === 10 || n === 13 || (n >= 32 && n !== 127); }).join('').trim();
  return t ? t : null;
}

/** Μία επιλογή από τις γνωστές· αλλιώς `null`. */
function one(raw: unknown, known: readonly string[]): string | null {
  return typeof raw === 'string' && known.includes(raw) ? raw : null;
}
const idList = (list: readonly Option[]) => list.map(o => o.id);

// Αρκετά αυστηρό για να πιάσει το τυπογραφικό, όχι για να κρίνει τον πάροχο.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SEGMENT_IDS = ids(SEGMENTS);
const MISMATCH = 'Οι απαντήσεις δεν ταιριάζουν μεταξύ τους. Ξεκίνα από την αρχή.';

/** Κενό, λείπει ή άδεια λίστα: η ερώτηση δεν ήταν στη διαδρομή. */
const absent = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/**
 * Ελέγχει και καθαρίζει τις απαντήσεις όπως έρχονται από τη φόρμα. Κάθε
 * επιλογή πρέπει να ανήκει στην ομάδα του επισκέπτη· ό,τι δεν είναι στη
 * διαδρομή του πρέπει να λείπει.
 */
export function checkSurveyAnswers(raw: unknown): Checked {
  const o = (raw && typeof raw === 'object' ? raw : null) as Record<string, unknown> | null;
  if (!o) return { ok: false, error: 'Οι απαντήσεις δεν έφτασαν.' };
  if (typeof o.segment !== 'string' || !SEGMENT_IDS.has(o.segment)) return { ok: false, error: 'Διάλεξε τι σε περιγράφει.' };
  const s = o.segment as Segment;
  const profile = one(o.profile, idList(PROFILE_BY[s]));
  if (!profile) return { ok: false, error: s === 'tenant' ? 'Πες μας από ποιον νοικιάζεις.' : 'Διάλεξε πόσα ακίνητα.' };
  const lastTask = one(o.lastTask, idList(TASK_BY[s]));
  if (!lastTask) return { ok: false, error: 'Διάλεξε την τελευταία δουλειά.' };

  let friction: string | null = null, story: string | null = null;
  if (lastTask !== NONE) {
    friction = one(o.friction, idList(FRICTIONS));
    if (!friction) return { ok: false, error: 'Πες μας τι σε καθυστέρησε.' };
    const t = text(o.story);
    if (t === undefined || (t && t.length > STORY_MAX)) return { ok: false, error: `Το κείμενο χωρά έως ${STORY_MAX} χαρακτήρες.` };
    story = t;
  } else if (!absent(o.friction) || !absent(o.story)) {
    return { ok: false, error: MISMATCH };
  }

  let tools: string[] | null = null, hours: string | null = null, spend: string | null = null, wtp: string | null = null;
  if (s !== 'tenant') {
    tools = pick(o.tools, ids(TOOLS_BY[s]));
    if (!tools || tools.length === 0) return { ok: false, error: 'Διάλεξε τουλάχιστον ένα από όσα χρησιμοποιείς.' };
    hours = one(o.hours, idList(HOURS_BY[s]));
    if (!hours) return { ok: false, error: 'Διάλεξε πόσες ώρες.' };
    spend = one(o.spend, SPEND_IDS);
    if (!spend) return { ok: false, error: 'Διάλεξε πόσα πλήρωσες.' };
    wtp = one(o.wtp, wtpIdsFor(s, profile));
    if (!wtp) return { ok: false, error: 'Διάλεξε ένα ποσό.' };
  } else if (!absent(o.tools) || !absent(o.hours) || !absent(o.spend) || !absent(o.wtp)) {
    return { ok: false, error: MISMATCH };
  }

  const mail = text(o.email);
  const email = mail ? mail.toLowerCase() : mail;
  if (email === undefined || (email && (email.length > EMAIL_MAX || !EMAIL.test(email)))) return { ok: false, error: 'Το email δεν μοιάζει σωστό.' };
  return { ok: true, value: { segment: s, profile, lastTask, friction, story, tools, hours, spend, wtp, email } };
}
