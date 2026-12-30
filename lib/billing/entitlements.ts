// ═══════════════════════════════════════════════════════════════════════════
// Entitlements — ΜΙΑ πηγή αλήθειας για το «τι επιτρέπει η συνδρομή σου».
// ─────────────────────────────────────────────────────────────────────────
// Κανόνες:
//   • Ο τύπος προφίλ ορίζει ΠΟΙΑ πλάνα μπορείς να αγοράσεις:
//       Ιδιώτης       → Δωρεάν ή Ιδιοκτήτης
//       Επαγγελματίας → Επαγγελματίας
//   • Το «ενεργό» (effective) πλάνο ορίζει ΤΙ βλέπεις. Ισούται με το πλάνο που
//     πληρώνεις, ανυψωμένο προσωρινά από:
//       – ενεργούς δωρεάν μήνες (comp_plan / comp_until, π.χ. από referral)
//       – ιδιότητα Συνεργάτη (partner → Επαγγελματίας)
//   • Κάθε δυνατότητα/καρτέλα έχει ένα ελάχιστο πλάνο. Ό,τι δεν καλύπτει το
//     ενεργό πλάνο εμφανίζεται κλειδωμένο (με πρόσκληση αναβάθμισης).
//
// Το αρχείο είναι καθαρή λογική (χωρίς React/Supabase) ώστε να ελέγχεται με tests
// και να το μοιράζονται client (UI gating) και server (RLS/trigger έχει δικό του).
// ═══════════════════════════════════════════════════════════════════════════

import { PLANS, propertyAllowance, PLAN_ORDER, TRIAL_DAYS, TRIAL_ONE_PROPERTY_FROM, SURVEY_TRIAL_DAYS, TRIAL_SOURCE_SURVEY, BILLING_CYCLES, normalizePlan, type PlanId, type BillingCycle } from './plans';
import { pastDueUntil } from './subscription';

export type ProfileType = 'individual' | 'professional';

// ── Ποια πλάνα επιτρέπονται ανά τύπο προφίλ ────────────────────────────────
//
// ΤΟ «ΕΠΑΓΓΕΛΜΑΤΙΑΣ+» ΕΛΕΙΠΕ. Ο επαγγελματίας μπορούσε να αγοράσει μόνο το
// «Επαγγελματίας», οπότε ο υπολογιστής αναβάθμισης δεν του πρότεινε ποτέ το
// απεριόριστο πακέτο — ούτε καν όταν είχε πενήντα ακίνητα και το πλήρωνε ήδη
// ακριβότερα με χρέωση ανά ακίνητο.
export const ALLOWED_PLANS: Record<ProfileType, PlanId[]> = {
  individual: ['free', 'solo', 'owner'],
  professional: ['agency', 'office'],
};

// ── Ο ΤΡΟΠΟΣ «ΕΠΑΓΓΕΛΜΑΤΙΑΣ» ΚΑΙ Η ΟΜΑΔΑ ΑΝΟΙΓΟΥΝ ΑΠΟ ΤΟ ΙΔΙΟ ΠΑΚΕΤΟ ─────
// Η ομάδα (OrgTeam) δεν έχει καρτέλα στο TAB_MIN_PLAN ούτε γραμμή στο
// FEATURE_MIN_PLAN: ζει στις Ρυθμίσεις και φαίνεται όταν το προφίλ είναι
// επαγγελματικό. Το προφίλ όμως μετρά ως επαγγελματικό ΜΟΝΟ όσο το ενεργό
// πακέτο φτάνει το φθηνότερο πακέτο του επαγγελματία (useDashboard,
// `proEligible`). Αυτό το πακέτο ήταν γραμμένο ως 'agency' εκεί και ως
// «βαθμός 3» στη βάση (20261003140000, πολιτικές `plan_*` στους πίνακες της
// ομάδας): δύο αντίγραφα του ίδιου ορίου, κανένα με όνομα. Το όνομα ζει εδώ
// και το lib/billing/planGateSql.test.ts ελέγχει ότι η βάση λέει το ίδιο.
export const PROFESSIONAL_MIN_PLAN: PlanId = ALLOWED_PLANS.professional[0];

// ── Δυνατότητες υπό όρους συνδρομής (capabilities + κλειδωμένες καρτέλες) ───
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΠΑΚΕΤΑ ΔΕΝ ΧΩΡΙΖΟΝΤΑΙ ΜΟΝΟ ΣΤΟ ΠΛΗΘΟΣ ΤΩΝ ΑΚΙΝΗΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Αν η μόνη διαφορά ήταν πόσα ακίνητα χωράνε, τότε το πακέτο δεν θα ήταν
// προϊόν αλλά μετρητής και ο χρήστης με ένα ακίνητο δεν θα είχε ποτέ λόγο να
// ανέβει. Κάθε σκαλί ανοίγει εργαλείο που λύνει ΑΛΛΟ πρόβλημα:
//
//   Ιδιοκτήτης     δωρεάν: τα φορολογικά ενός σπιτιού, Ε2, Δήλωση μίσθωσης, ΕΝΦΙΑ
//   … με Νόα       ο ίδιος, με τη Νόα και περισσότερες σαρώσεις
//   Ιδιοκτήτης+    σύγκριση μεταξύ ακινήτων, ημερολόγιο λογιστή, τράπεζα
//   Επαγγελματίας  πελάτες, ομάδα, επώνυμες αναφορές, επενδυτική ανάλυση
//   Επαγγελματίας+ χωρίς μετρητή και πρώτος σε κάθε νέα δυνατότητα
//
// ΚΑΙ ΚΑΝΕΝΑ ΣΚΑΛΙ ΔΕΝ ΑΦΑΙΡΕΙ. Ό,τι ανοίγει, μένει ανοιχτό στα από πάνω. Το
// φθηνότερο πακέτο δεν είναι ακρωτηριασμένη εκδοχή του επόμενου· είναι πλήρες
// για το πρόβλημα που λύνει.
// ═══════════════════════════════════════════════════════════════════════════
export type Feature =
  | 'multi_property'   // προσθήκη 2ου+ ακινήτου
  | 'comparison'       // Σύγκριση ακινήτων
  | 'portfolio'        // Χαρτοφυλάκιο (επισκόπηση όλων)
  | 'clients'          // Πελατολόγιο / CRM
  | 'report_branding'  // επώνυμες αναφορές & έγγραφα
  | 'e2_export'        // εξαγωγή Ε2 για λογιστή
  | 'rent_collection'  // αιτήματα είσπραξης & υπενθυμίσεις οφειλών
  | 'accounting_journal' // λογιστικό ημερολόγιο (SoftOne, Epsilon, Xero)
  | 'bank_import'      // εισαγωγή κινήσεων τράπεζας από CSV
  | 'investment_analysis' // IRR / NPV / DSCR και ανάλυση ευαισθησίας
  | 'early_access'     // mobile app και νέες δυνατότητες, 15 ημέρες νωρίτερα
  | 'foreclosure_protection' // Προστασία ιδιοκτήτη (αναγκαστική εκτέλεση)
  | 'mydata_sync';     // Σύνδεση myDATA μέσω λογιστή

// Ελάχιστο πλάνο ανά δυνατότητα.
export const FEATURE_MIN_PLAN: Record<Feature, PlanId> = {
  // ΑΠΟ 25.09.2026 ΔΩΡΕΑΝ. Ο «Ιδιοκτήτης» χωρίς συνδρομή έχει όλα τα
  // φορολογικά του ενός σπιτιού· αυτό που πληρώνεται είναι η Νόα (aiLimits.ts).
  e2_export:          'free',
  rent_collection:    'free',
  multi_property:     'owner',
  comparison:         'owner',
  early_access:       'owner',
  // ΠΡΟΣΤΑΣΙΑ ΙΔΙΟΚΤΗΤΗ: απόφαση ιδιοκτήτη 12/11/2026, από το «Ιδιοκτήτης+».
  // Η οθόνη τη ρωτά με `hasFeature`· η πρόταση για το πακέτο ζει στο
  // lib/legal/billingWords.ts (PROSTASIA_ACCESS). Δεν είναι γραμμή του πίνακα
  // των πακέτων (PlanMatrix): εκείνος δείχνει μόνο όσα γράφει ρητά.
  foreclosure_protection: 'owner',
  // ΣΥΝΔΕΣΗ myDATA: απόφαση ιδιοκτήτη 24/11/2026, από το «Ιδιοκτήτης+». Κρίνεται
  // για τον ιδιοκτήτη που δίνει την άδεια: η οθόνη με `hasFeature`, η βάση με
  // `private.mydata_min_plan()` (ίδια τιμή, entitlements.test.ts) πριν από την
  // άδεια και πριν από κάθε σελίδα της άντλησης. ΜΑΖΙ με τη σημαία, όχι αντί.
  // Από 21/12/2026 κρίνει ΜΟΝΟ το δικό κλειδί και τον πελάτη χωρίς σύνδεση με τον
  // λογιστή: μέσω λογιστή με ζωντανή σύνδεση, `mydataViaAccountant`.
  mydata_sync: 'owner',
  // ΤΟ ΜΗΤΡΩΟ ΛΕΕΙ Ο,ΤΙ ΕΠΙΒΑΛΛΕΙ Η ΟΘΟΝΗ, ΟΧΙ Ο,ΤΙ ΘΑ ΘΕΛΑΜΕ. Το ημερολόγιο
  // άρθρων ζει μέσα στη λογιστική του επαγγελματία (TabAccounting:
  // `mode === 'professional'`, διπλογραφικό). Αν το γράφαμε εδώ ως
  // «Ιδιοκτήτης+», ο πίνακας σύγκρισης θα υποσχόταν κάτι που ο συνδρομητής δεν
  // παίρνει: ψέμα προς τον χρήστη.
  accounting_journal: 'agency',
  // ΚΙΝΗΣΕΙΣ ΤΡΑΠΕΖΑΣ: απόφαση ιδιοκτήτη 24/11/2026, από το «Ιδιοκτήτης+».
  // Η εισαγωγή CSV με αυτόματη αντιστοίχιση ενοικίων δεν χρειάζεται διπλογραφία:
  // σημειώνει ενοίκια πληρωμένα και προτείνει δαπάνες, δηλαδή τα ίδια που
  // γράφει με το χέρι ο ιδιώτης. Γι' αυτό η οθόνη τη ρωτά μόνο για το πακέτο
  // (accounting/planActions.ts) και όχι για τον τρόπο. Η βάση λέει το ίδιο
  // (20261124193000) και το planGateSql.test.ts ελέγχει ότι δεν αποκλίνουν.
  bank_import:        'owner',
  clients:            'agency',
  portfolio:          'agency',
  report_branding:    'agency',
  investment_analysis:'agency',
};

/**
 * ΠΡΟΩΡΗ ΠΡΟΣΒΑΣΗ — Η ΥΠΟΣΧΕΣΗ, ΣΕ ΜΕΡΕΣ.
 *
 * Οι συνδρομητές από «Ιδιοκτήτης+» και πάνω παίρνουν το mobile app και κάθε
 * νέα δυνατότητα δεκαπέντε ημέρες νωρίτερα από τη δοκιμή και τον «Ιδιοκτήτη».
 * Το νούμερο ζει εδώ γιατί το γράφουν τρεις οθόνες και οι Όροι Χρήσης: αν
 * αλλάξει σε ένα σημείο και μείνει στα άλλα, η υπόσχεση γίνεται αντίφαση.
 */
export const EARLY_ACCESS_DAYS = 15;

// Ελάχιστο πλάνο ανά καρτέλα πλοήγησης. Ό,τι δεν αναφέρεται εδώ είναι «free».
export const TAB_MIN_PLAN: Record<string, PlanId> = {
  comparison: 'owner',
  // Η ΚΑΡΤΕΛΑ ΑΠΟ ΤΟ «ΙΔΙΟΚΤΗΤΗΣ+», Η ΣΥΓΚΕΝΤΡΩΤΙΚΗ ΕΙΚΟΝΑ ΑΠΟ ΤΟ «ΕΠΑΓΓΕΛΜΑΤΙΑΣ».
  // Ο πίνακας του /paketa δίνει «Σύγκριση ακινήτων» στο Ιδιοκτήτης+, αλλά η
  // σύγκριση ζούσε μόνο μέσα στις Αποδόσεις, που κρύβονται σε ακίνητο χωρίς
  // έσοδο. Στο Κουκάκι (αμφισβητούμενο) ο συνδρομητής δεν έβρισκε πουθενά αυτό
  // που πλήρωσε και η μόνη οθόνη που έφτανε του έλεγε «Επαγγελματίας». Η
  // καρτέλα ανοίγει με το Ιδιοκτήτης+ και δείχνει τη σύγκριση· το `portfolio`
  // του FEATURE_MIN_PLAN κρατά τη συγκεντρωτική εικόνα στο Επαγγελματίας.
  portfolio:  'owner',
  clients:    'agency',
};

// Καρτέλες που ο Ιδιώτης δεν μπορεί να ξεκλειδώσει ΜΕ ΚΑΝΕΝΑ πλάνο: τα πλάνα του
// σταματούν στο «Ιδιοκτήτης» και αυτές θέλουν «Επαγγελματίας». Δεν εμφανίζονται
// καθόλου — ούτε κλειδωμένες — γιατί ένα λουκέτο που δεν ανοίγει ποτέ δεν είναι
// πρόσκληση αναβάθμισης, είναι αδιέξοδο.
//
// ΠΑΡΑΓΕΤΑΙ, ΔΕΝ ΓΡΑΦΕΤΑΙ ΞΑΝΑ. Ήταν χειρόγραφη λίστα δίπλα στο TAB_MIN_PLAN, δηλαδή
// δεύτερη πηγή για την ίδια πληροφορία: αν κάποιος κατέβαζε το `clients` σε πλάνο
// «Ιδιοκτήτης», η λίστα θα το κρατούσε κρυφό από τους ιδιώτες που πλέον το πληρώνουν.
export const PROFESSIONAL_ONLY_TABS: ReadonlySet<string> = new Set(
  Object.entries(TAB_MIN_PLAN)
    .filter(([, min]) => !ALLOWED_PLANS.individual.includes(min))
    .map(([tab]) => tab),
);

// Φιλικές ελληνικές ετικέτες για τα μηνύματα αναβάθμισης και τον πίνακα /paketa.
//
// ΚΑΤΑΓΡΑΦΗ, ΟΧΙ ΕΙΣΠΡΑΞΗ. Το «Είσπραξη ενοικίου» με τικ σε κάθε πακέτο
// διαβαζόταν σαν να περνούν τα χρήματα από εμάς· δεν περνούν ποτέ.
// ΚΑΙ ΜΙΑ ΛΕΞΗ ΓΙΑ ΤΗ ΣΕΙΡΑ ΔΙΑΘΕΣΗΣ: ίδια με τη γραμμή του «Ιδιοκτήτης+» στο
// plans.ts, ώστε κάρτα και πίνακας να λένε το ίδιο πράγμα με τα ίδια λόγια.
export const FEATURE_LABEL: Record<Feature, string> = {
  multi_property:      'Περισσότερα ακίνητα',
  comparison:          'Σύγκριση ακινήτων',
  portfolio:           'Χαρτοφυλάκιο',
  clients:             'Πελατολόγιο',
  report_branding:     'Επώνυμες αναφορές',
  e2_export:           'Εξαγωγή Ε2',
  rent_collection:     'Καταγραφή εισπράξεων ενοικίου',
  accounting_journal:  'Λογιστικό ημερολόγιο',
  bank_import:         'Κινήσεις τράπεζας',
  investment_analysis: 'Επενδυτική ανάλυση',
  early_access:        'Νέες δυνατότητες νωρίτερα',
  foreclosure_protection: 'Προστασία ιδιοκτήτη',
  mydata_sync:         'Σύνδεση myDATA',
};

const rank = (p: PlanId): number => {
  const i = PLAN_ORDER.indexOf(p);
  return i < 0 ? 0 : i;
};

/** Είναι το `plan` τουλάχιστον στο επίπεδο `min`; (free < owner < agency) */
export function planAtLeast(plan: PlanId, min: PlanId): boolean {
  return rank(plan) >= rank(min);
}

export interface EntitlementInput {
  /** Βασικό πλάνο (billing_profiles.plan). */
  plan?: string | null;
  profileType?: ProfileType;
  /** Ιδιότητα συνεργάτη (referral_partners). */
  partner?: boolean;
  /**
   * Μέλος λογιστικού γραφείου που έπιασε τον στόχο των συνδεδεμένων ενεργών
   * πελατών (lib/billing/firmReward.ts· στη βάση `private.firm_reward_earned`).
   */
  firmReward?: boolean;
  /** Δωρεάν πρόσβαση: επίπεδο πλάνου που χαρίστηκε (π.χ. από referral). */
  /**
   * Πότε δόθηκε η δωρεάν δοκιμή από τον έμπορο. Γεμάτο σημαίνει ότι η τοπική
   * δοκιμή ΔΕΝ ισχύει πια — η πρόσβαση βγαίνει από τη συνδρομή.
   */
  trialUsedAt?: string | null;
  compPlan?: string | null;
  /** Λήξη της δωρεάν πρόσβασης (ISO). */
  compUntil?: string | null;
  /**
   * ΚΡΑΤΗΣΗ ΥΠΟΒΑΘΜΙΣΗΣ: το πακέτο που ΕΧΕΙ ΠΛΗΡΩΘΕΙ και κρατιέται ως την
   * ανανέωση, αφού ο πελάτης ζήτησε να κατέβει. Ο έμπορος αλλάζει την
   * παραλλαγή τη στιγμή του αιτήματος και δεν ξέρει να αναβάλλει· η αναβολή
   * είναι δική μας. Ο ίδιος κανόνας ζει στη `public.user_plan_rank`.
   */
  holdPlan?: string | null;
  /** Ώς πότε κρατιέται (ISO). */
  holdUntil?: string | null;
  /** Ημερομηνία δημιουργίας λογαριασμού (ISO) — βάση για τη δωρεάν δοκιμή. */
  createdAt?: string | null;
  /**
   * Από πού ήρθε ο λογαριασμός, για το μήκος της δοκιμής: το `app_metadata.trial`
   * που γράφει η βάση (όχι ο χρήστης). `TRIAL_SOURCE_SURVEY` δίνει
   * `SURVEY_TRIAL_DAYS`· οτιδήποτε άλλο, `TRIAL_DAYS`.
   */
  trialSource?: unknown;
  /** Θέσεις ακινήτου κερδισμένες από συστάσεις (billing_profiles.bonus_properties). */
  bonusProperties?: number | null;
  /** Ώς πότε ισχύουν οι κερδισμένες θέσεις (ISO). Χωρίς αυτό δεν μετρούν. */
  bonusUntil?: string | null;
  /** Χρόνος αναφοράς σε ms (default Date.now()), για ελεγξιμότητα. */
  now?: number;
}

/** Ενεργός δωρεάν μήνας σε ισχύ αυτή τη στιγμή; */
export function activeComp(input: EntitlementInput): { plan: PlanId; until: string } | null {
  if (!input.compUntil || !input.compPlan) return null;
  const until = new Date(input.compUntil).getTime();
  const now = input.now ?? Date.now();
  if (!Number.isFinite(until) || until <= now) return null;
  return { plan: normalizePlan(input.compPlan), until: input.compUntil };
}

/**
 * ΥΠΟΒΑΘΜΙΣΗ ΠΟΥ ΠΕΡΙΜΕΝΕΙ ΤΗΝ ΑΝΑΝΕΩΣΗ, ΣΕ ΙΣΧΥ ΑΥΤΗ ΤΗ ΣΤΙΓΜΗ;
 *
 * ΚΑΙ ΜΟΝΟ ΟΣΟ Η ΣΥΝΔΡΟΜΗ ΖΕΙ. Το `plan` γίνεται «free» μόλις η συνδρομή πάψει
 * να ισχύει και τότε δεν υπάρχει πληρωμένη περίοδος να κρατηθεί: χωρίς αυτόν
 * τον όρο, όποιος υποβαθμίστηκε και μετά σταμάτησε να πληρώνει θα κρατούσε το
 * ακριβό πακέτο ως την ημερομηνία της κράτησης. Ο ίδιος όρος, με τα ίδια
 * λόγια, ζει στη `public.user_plan_rank`.
 */
export function activeHold(input: EntitlementInput): { plan: PlanId; until: string } | null {
  if (!input.holdUntil || !input.holdPlan) return null;
  if (normalizePlan(input.plan) === 'free') return null;
  const until = new Date(input.holdUntil).getTime();
  const now = input.now ?? Date.now();
  if (!Number.isFinite(until) || until <= now) return null;
  return { plan: normalizePlan(input.holdPlan), until: input.holdUntil };
}

/** Κατάσταση δωρεάν δοκιμής.
 *
 * Κάθε νέος λογαριασμός παίρνει TRIAL_DAYS ημέρες στο πλάνο «Ιδιοκτήτης+», ώστε
 * να δει την πραγματική αξία (Δήλωση μίσθωσης, Ε2, ημερολόγιο λογιστή) πριν
 * αποφασίσει. Χωρίς αυτό, ο χρήστης με ένα ακίνητο δεν συναντά ποτέ τους λόγους
 * να πληρώσει. Η δοκιμή ΔΕΝ ισχύει αν έχει ήδη πληρωμένο πλάνο.
 */
export interface TrialState { active: boolean; daysLeft: number; endsAt: string | null }

/**
 * Το επίπεδο που δίνει η δοκιμή. ΠΡΕΠΕΙ να ταυτίζεται με το `greatest(v_rank, 2)`
 * του `public.user_plan_rank` (rank 2 = «Ιδιοκτήτης+», μετά την είσοδο του
 * `solo` στη θέση 1) και με τη διατύπωση των Όρων Χρήσης.
 *
 * ΟΙ ΔΥΝΑΤΟΤΗΤΕΣ ΤΗΣ ΔΟΚΙΜΗΣ ΔΕΝ ΕΙΝΑΙ ΤΟ ΠΑΚΕΤΟ ΕΡΩΤΗΣΕΩΝ ΤΗΣ. Το επίπεδο
 * ανεβαίνει ώστε ο νέος χρήστης να δει τι αγοράζει· οι ερωτήσεις στον βοηθό
 * κόβονται χωριστά, στο `TRIAL_LIMITS` του aiLimits.ts, γιατί κάθε μία από
 * αυτές πληρώνεται από εμάς και όχι από τον δοκιμαστή.
 */
export const TRIAL_PLAN: PlanId = 'owner';

/**
 * Οι ημέρες της δοκιμής για την πηγή του λογαριασμού. Ο ίδιος κανόνας ζει στη
 * `public.trial_days_for(uuid)` της βάσης (20261206120000).
 *
 * ΜΟΝΟ Η ΑΚΡΙΒΗΣ ΠΗΓΗ. Ο,τι δεν είναι το κείμενο `TRIAL_SOURCE_SURVEY` (κενό,
 * άλλη λέξη, αντικείμενο) παίρνει τη συνηθισμένη δοκιμή.
 */
export function trialDaysFor(source: unknown): number {
  return source === TRIAL_SOURCE_SURVEY ? SURVEY_TRIAL_DAYS : TRIAL_DAYS;
}

export function trialState(input: EntitlementInput): TrialState {
  const off: TrialState = { active: false, daysLeft: 0, endsAt: null };
  // ── Η ΔΟΚΙΜΗ ΕΙΝΑΙ ΜΙΑ ΑΝΑ ΛΟΓΑΡΙΑΣΜΟ ──────────────────────────────
  // Μόλις ο webhook σφραγίσει το `trial_used_at`, η ΤΟΠΙΚΗ δοκιμή παύει: από
  // εκεί και πέρα η πρόσβαση βγαίνει αποκλειστικά από τη συνδρομή.
  //
  // Χωρίς αυτή τη γραμμή, όποιος αγόραζε και ακύρωνε τη δεύτερη ημέρα
  // κρατούσε επίπεδο «Ιδιοκτήτης+» για άλλες είκοσι οκτώ, επειδή ο
  // λογαριασμός του ήταν ακόμη νεότερος των τριάντα ημερών. Δωρεάν προϊόν,
  // χωρίς κανένα σφάλμα πουθενά. Ο ίδιος κανόνας ζει και στη
  // `public.user_plan_rank` και το db-replay επιβεβαιώνει ότι συμφωνούν.
  if (input.trialUsedAt) return off;
  if (!input.createdAt) return off;
  const start = new Date(input.createdAt).getTime();
  if (!Number.isFinite(start)) return off;
  const now = input.now ?? Date.now();
  // Το μήκος από την πηγή του λογαριασμού: η έρευνα ιδιοκτητών δίνει περισσότερες.
  const end = start + trialDaysFor(input.trialSource) * 86400000;
  const endsAt = new Date(end).toISOString();
  if (end <= now) return { active: false, daysLeft: 0, endsAt };
  return { active: true, daysLeft: Math.ceil((end - now) / 86400000), endsAt };
}

/**
 * ΤΟ ΠΛΗΡΩΜΕΝΟ ΠΑΚΕΤΟ, ΟΠΩΣ ΙΣΧΥΕΙ ΤΩΡΑ.
 *
 * Η στήλη `plan` γράφεται όταν φτάνει γεγονός του εμπόρου. Μια συνδρομή
 * ακυρωμένη με ισχύ ως τη λήξη κρατά εκεί το πακέτο που πληρώθηκε· αν το
 * γεγονός της λήξης δεν φτάσει ποτέ, το πακέτο θα έμενε ανοιχτό για πάντα.
 * Η ημερομηνία κρίνεται εδώ και στην `public.user_plan_rank`, με τον ίδιο
 * κανόνα: `cancelled` με `mor_ends_at` που πέρασε είναι `free`· και
 * `past_due` με την πρώτη αποτυχία παλαιότερη από τη χάρη επίσης.
 */
export function livePlan(
  row: {
    plan?: string | null; subscription_status?: string | null; mor_ends_at?: string | null;
    mor_past_due_at?: string | null;
  } | null | undefined,
  now: number = Date.now(),
): string {
  const plan = row?.plan || 'free';
  // Η ΑΠΟΤΥΧΗΜΕΝΗ ΠΛΗΡΩΜΗ ΜΕΤΑ ΤΗ ΧΑΡΗ (έλεγχος 12/11/2026): ίδιος κανόνας με
  // την `isEntitled` και την `public.user_plan_rank`, χωρίς να περιμένει γεγονός.
  if (row?.subscription_status === 'past_due') {
    const until = pastDueUntil(row.mor_past_due_at);
    return until && Date.parse(until) <= now ? 'free' : plan;
  }
  if (row?.subscription_status !== 'cancelled' || !row.mor_ends_at) return plan;
  const ends = new Date(row.mor_ends_at).getTime();
  return Number.isFinite(ends) && ends <= now ? 'free' : plan;
}

/** Το ενεργό (effective) πλάνο: βασικό, ανυψωμένο από δωρεάν δοκιμή, δωρεάν
 *  μήνες ή ιδιότητα Συνεργάτη. */
/** Η πρόσβαση της ιδιότητας συνεργάτη (referral_partners): τουλάχιστον αυτό το πακέτο. */
export const PARTNER_MIN_PLAN: PlanId = 'agency';
/**
 * Η ανταμοιβή του λογιστικού γραφείου (απόφαση ιδιοκτήτη 21/12/2026): τα μέλη
 * γραφείου με `FIRM_REWARD_CLIENTS` συνδεδεμένους ενεργούς πελάτες έχουν
 * τουλάχιστον αυτό το πακέτο. Ο ίδιος κανόνας ζει στη `public.user_plan_rank`
 * (20261221170000) και το firmReward.test.ts απαιτεί να είναι ίδιος. ΔΕΝ ανοίγει
 * δεδομένα πελάτη: αυτά τα κρίνει το πακέτο του ίδιου του πελάτη.
 */
export const FIRM_REWARD_PLAN: PlanId = 'agency';

export function effectivePlan(input: EntitlementInput): PlanId {
  let best = normalizePlan(input.plan);
  // Δωρεάν δοκιμή → ΠΑΝΤΑ «Ιδιοκτήτης+», ανεξάρτητα από τον τύπο προφίλ.
  //
  // ΓΙΑΤΙ ΟΧΙ «Επαγγελματίας» ΓΙΑ ΤΟΥΣ ΕΠΑΓΓΕΛΜΑΤΙΕΣ: ο τύπος προφίλ δηλώνεται
  // ελεύθερα από τον χρήστη στο onboarding, χωρίς κανέναν έλεγχο. Αν η δοκιμή
  // ακολουθούσε το προφίλ, οποιοσδήποτε θα έπαιρνε 15 ακίνητα δηλώνοντας
  // «Επαγγελματίας». Κυριότερο: ο server (user_plan_rank) δίνει rank 2 σε κάθε
  // δοκιμή και οι Όροι χρήσης λένε ρητά «στο επίπεδο Ιδιοκτήτης+»: αν το UI
  // έδειχνε όριο 15 ενώ το trigger κόβει στα 3, ο χρήστης θα πατούσε
  // «Προσθήκη ακινήτου» και θα έτρωγε σφάλμα βάσης. Μία αλήθεια παντού.
  //
  // ΤΟ ΣΧΟΛΙΟ ΕΓΡΑΦΕ «rank 1» ΚΑΙ ΑΝΤΙΦΑΣΚΕ ΜΕ ΤΟ ΙΔΙΟ ΑΡΧΕΙΟ, 30 ΓΡΑΜΜΕΣ ΠΙΟ
  // ΠΑΝΩ. Η θέση 1 ανήκει στο `solo` από το 20260805090000_solo_plan.sql, που
  // γράφει `greatest(v_rank, 2)` για τη δοκιμή. Δύο αριθμοί για το ίδιο
  // πράγμα σήμαιναν ότι ο επόμενος αναγνώστης θα «διόρθωνε» τη σωστή πλευρά.
  const trial = trialState(input);
  if (trial.active && rank(TRIAL_PLAN) > rank(best)) best = TRIAL_PLAN;
  const comp = activeComp(input);
  if (comp && rank(comp.plan) > rank(best)) best = comp.plan;
  // Η περίοδος που πληρώθηκε στο ακριβότερο πακέτο ανήκει στον πελάτη ως το
  // τέλος της, ακόμη κι αν ζήτησε υποβάθμιση την πρώτη ημέρα.
  const hold = activeHold(input);
  if (hold && rank(hold.plan) > rank(best)) best = hold.plan;
  if (input.partner && rank(PARTNER_MIN_PLAN) > rank(best)) best = PARTNER_MIN_PLAN;
  if (input.firmReward && rank(FIRM_REWARD_PLAN) > rank(best)) best = FIRM_REWARD_PLAN;
  return best;
}

/**
 * ΠΟΤΕ ΜΙΑ ΗΜΕΡΟΜΗΝΙΑ ΛΗΞΗΣ ΔΕΝ ΕΙΝΑΙ ΗΜΕΡΟΜΗΝΙΑ.
 *
 * Η δωρεάν πρόσβαση που δίνεται χωρίς λήξη γράφεται στη βάση με μια πολύ μακρινή
 * ημερομηνία, γιατί η στήλη θέλει τιμή. Η οθόνη όμως την τύπωνε αυτούσια και ο
 * χρήστης διάβαζε «έως τις 1 Ιανουαρίου 2100»: εκεί που περίμενε όρο, έβρισκε
 * αστείο. Πάνω από δέκα χρόνια δεν είναι προθεσμία που θυμάται κανείς — είναι
 * «δεν λήγει» και έτσι πρέπει να λέγεται.
 *
 * Το `now` είναι όρισμα ώστε η συνάρτηση να ελέγχεται με σταθερό χρόνο. Το
 * ρολόι διαβάζεται ΕΔΩ και όχι μέσα στο render της οθόνης: ο μεταγλωττιστής της
 * React θεωρεί το `Date.now()` στο σώμα ενός component ακαθαρσία και η οθόνη
 * δεν έχει λόγο να ξέρει πώς μετριούνται τα δέκα χρόνια.
 */
export const OPEN_ENDED_YEARS = 10;

export function isOpenEnded(until: string | null | undefined, now: number = Date.now()): boolean {
  if (!until) return false;
  const t = new Date(until).getTime();
  if (!Number.isFinite(t)) return false;
  return t - now > OPEN_ENDED_YEARS * 365 * 86400000;
}

export function hasFeature(input: EntitlementInput, f: Feature): boolean {
  return planAtLeast(effectivePlan(input), FEATURE_MIN_PLAN[f]);
}

/**
 * Η ΣΥΝΔΕΣΗ myDATA ΜΕΣΩ ΤΟΥ ΛΟΓΙΣΤΗ (απόφαση ιδιοκτήτη 21/12/2026). Το «Επιτρέπω»
 * προς λογιστή με τον οποίο ο πελάτης έχει ζωντανή σύνδεση δεν θέλει πακέτο·
 * χωρίς σύνδεση κρίνει το `mydata_sync`, όπως και για το δικό του κλειδί. Ο ίδιος
 * κανόνας ζει στην `private.mydata_client_ok` (20261221180000) και το
 * firmReward.test.ts απαιτεί να λένε το ίδιο.
 */
export function mydataViaAccountant(input: EntitlementInput, linked: boolean): boolean {
  return linked || hasFeature(input, 'mydata_sync');
}

export function isTabAllowed(input: EntitlementInput, tabId: string): boolean {
  const min = TAB_MIN_PLAN[tabId];
  if (!min) return true;
  return planAtLeast(effectivePlan(input), min);
}

/** Το ελάχιστο πλάνο που ξεκλειδώνει μια καρτέλα (default 'free'). */
export function requiredPlanForTab(tabId: string): PlanId {
  return TAB_MIN_PLAN[tabId] ?? 'free';
}

export function requiredPlanForFeature(f: Feature): PlanId {
  return FEATURE_MIN_PLAN[f];
}

/**
 * Πόσες θέσεις ακινήτου δίνει η σύσταση αυτή τη στιγμή.
 *
 * ΤΟ ΔΩΡΟ ΤΗΣ ΠΡΟΣΚΛΗΣΗΣ ΛΗΓΕΙ ΚΑΙ ΓΙ' ΑΥΤΟ ΔΕΝ ΜΕΤΡΑ ΧΩΡΙΣ ΗΜΕΡΟΜΗΝΙΑ. Ο
 * ίδιος κανόνας με τη βάση: `bonus_properties_until is not null and > now()`.
 * Δίχως τον έλεγχο λήξης, μια θέση κερδισμένη πέρσι θα κρατούσε για πάντα.
 */
export function activeBonusSlots(input: EntitlementInput): number {
  const until = (input.bonusUntil || '').trim();
  if (!until) return 0;
  const now = input.now ?? Date.now();
  const ends = Date.parse(until);
  if (!Number.isFinite(ends) || ends <= now) return 0;
  const n = Math.floor(Number(input.bonusProperties) || 0);
  return n > 0 ? n : 0;
}

/**
 * Όριο ακινήτων: όσα περιλαμβάνει το ενεργό πλάνο ΣΥΝ τις θέσεις που κέρδισε.
 *
 * ΠΡΕΠΕΙ να συμφωνεί με το `enforce_property_limit` της βάσης. Αν αποκλίνουν, ο
 * χρήστης βλέπει «μπορείς να προσθέσεις» και τρώει σφάλμα βάσης στο πάτημα —
 * ή, χειρότερα, βλέπει «όριο» ενώ δικαιούται παραπάνω.
 *
 * ΚΑΙ ΑΚΡΙΒΩΣ ΑΥΤΟ ΣΥΝΕΒΑΙΝΕ ΜΕ ΤΟ ΔΩΡΟ ΤΗΣ ΠΡΟΣΚΛΗΣΗΣ. Η βάση το μετρούσε από
 * τον Αύγουστο (`enforce_property_limit`, migration 20260811090000), η
 * εφαρμογή ποτέ: το `bonus_properties` δεν διαβαζόταν από καμία οθόνη. Ο
 * χρήστης που έφερνε φίλο έπαιρνε τη θέση στη βάση, έβλεπε «3 από 3» στις
 * Ρυθμίσεις και το κουμπί «Προσθήκη ακινήτου» έμενε κλειστό. Δηλαδή η
 * ανταμοιβή που υπόσχονται οι Όροι δινόταν και δεν χρησιμοποιούνταν ποτέ.
 *
 * ΤΟ ΑΠΕΡΙΟΡΙΣΤΟ ΜΕΝΕΙ ΑΠΕΡΙΟΡΙΣΤΟ. Το `Infinity + n` είναι `Infinity`, οπότε
 * δεν χρειάζεται ειδική περίπτωση εδώ — σε αντίθεση με τη βάση, όπου το
 * «απεριόριστο» είναι ακέραιος και θα ξεχείλιζε.
 */
export function propertyLimit(input: EntitlementInput): number {
  // ΤΑ ΑΓΟΡΑΣΜΕΝΑ ΕΠΙΠΛΕΟΝ (`extra_properties`) ΔΕΝ ΠΕΡΝΟΥΝ ΕΔΩ. Η στήλη μένει
  // στη βάση και μένει μηδέν — διαδρομή αγοράς δεν υπήρξε ποτέ και η πρόταση
  // αποσύρθηκε. Το `enforce_property_limit` εξακολουθεί να την προσθέτει,
  // οπότε τα δύο όρια συμφωνούν όσο είναι μηδέν.
  return propertyAllowance(propertyPlan(input)) + activeBonusSlots(input);
}

/**
 * Το πακέτο που κρίνει ΠΟΣΑ ακίνητα χωρούν. Για λογαριασμούς από το
 * `TRIAL_ONE_PROPERTY_FROM` η δοκιμή δίνει δυνατότητες, όχι δεύτερο ακίνητο· συνδρομή,
 * δωρεάν μήνες, συνεργάτης και ανταμοιβή γραφείου μετρούν κανονικά. Ο ίδιος κανόνας
 * ζει στην `enforce_property_limit` της βάσης.
 */
export function propertyPlan(input: EntitlementInput): PlanId {
  const born = input.createdAt ? Date.parse(input.createdAt) : NaN;
  return born >= Date.parse(TRIAL_ONE_PROPERTY_FROM) ? effectivePlan({ ...input, createdAt: null }) : effectivePlan(input);
}

export function canAddProperty(input: EntitlementInput, currentCount: number): boolean {
  return currentCount < propertyLimit(input);
}


/**
 * ΤΟ ΠΑΚΕΤΟ ΠΟΥ ΗΡΘΕ ΩΣ `?plan=`, ΕΠΑΛΗΘΕΥΜΕΝΟ ΑΠΟ ΤΟΝ ΤΙΜΟΚΑΤΑΛΟΓΟ.
 *
 * Η εγγραφή έκανε τον έλεγχο μόνη της, σε δύο σημεία (φόρμα email και
 * επιστροφή Google), με τον ίδιο κανόνα γραμμένο δύο φορές στο χέρι:
 * `p !== 'free' && normalizePlan(p) === p`. Δύο αντίγραφα και μία σταθερή
 * 'free' καρφωμένη έξω από τα πλάνα. Ο κανόνας βγαίνει πλέον από την πηγή:
 * δεκτό είναι ό,τι έχει τιμή στο PLANS, δηλαδή τα τέσσερα πακέτα των καρτών.
 *
 * ΤΙ ΔΕΝ ΕΛΕΓΧΕΤΑΙ ΕΔΩ: αν το πακέτο ταιριάζει στον τύπο προφίλ. Από
 * 28.09.2026 κάθε πακέτο αγοράζεται από κάθε λογαριασμό και ο τύπος
 * ακολουθεί την αγορά (`profileTypeToWrite` στον webhook).
 */
export function planFromParam(id: string | null | undefined): PlanId | null {
  // ΠΑΛΙΟΣ ΣΥΝΔΕΣΜΟΣ `?plan=solo` (A4): το «Ιδιοκτήτης με Νόα» δεν πουλιέται πια και η
  // ίδια τιμή εκκίνησης ανήκει στο «Ιδιοκτήτης+». Ο σύνδεσμος οδηγεί εκεί, όχι σε αδιέξοδο.
  const plan = normalizePlan(id) === 'solo' ? 'owner' : normalizePlan(id);
  return PLANS[plan].priceMonthly > 0 ? plan : null;
}

/**
 * Ο ΚΥΚΛΟΣ ΠΟΥ ΗΡΘΕ ΩΣ `?cycle=`. Μηνιαία όταν δεν το λέει κανείς.
 *
 * ΓΙΑΤΙ ΔΕΝ ΕΠΙΣΤΡΕΦΕΙ `null` ΟΠΩΣ ΤΟ ΠΑΚΕΤΟ: «κανένα πακέτο» είναι υπαρκτή
 * κατάσταση — ο επισκέπτης μπορεί να μπήκε κατευθείαν στην εγγραφή χωρίς να
 * περάσει από τον τιμοκατάλογο. «Κανένας κύκλος» δεν είναι: μια συνδρομή
 * χρεώνεται είτε τον μήνα είτε τον χρόνο. Οταν λείπει, ισχύει ο μηνιαίος,
 * και η οθόνη τον ΓΡΑΦΕΙ μαζί με το ποσό — καμία σιωπηλή προεπιλογή.
 */
export function cycleFromParam(v: string | null | undefined): BillingCycle {
  const raw = (v || '').trim().toLowerCase();
  return BILLING_CYCLES.includes(raw as BillingCycle) ? (raw as BillingCycle) : 'monthly';
}

/**
 * ΠΟΥ ΠΡΟΣΓΕΙΩΝΕΤΑΙ Ο ΝΕΟΣ ΛΟΓΑΡΙΑΣΜΟΣ ΜΟΛΙΣ ΑΝΟΙΞΕΙ.
 *
 * Οποιος διάλεξε πακέτο πάει στο ταμείο, με το πακέτο και τον κύκλο του. Ολη
 * η εγγραφή ξεκίνησε από ένα πάτημα σε κάρτα τιμοκαταλόγου: το να καταλήγει
 * στον πίνακα, όπου η συνδρομή είναι κουμπί τρία κλικ μακριά μέσα στις
 * Ρυθμίσεις, ακυρώνει τον λόγο που ήρθε.
 *
 * Οποιος ΔΕΝ διάλεξε —μπήκε κατευθείαν στην εγγραφή— πάει στον πίνακα: δεν
 * υπάρχει τίποτα να αγοράσει και η δοκιμή του τρέχει έτσι κι αλλιώς.
 *
 * ΚΑΙ Η ΣΥΝΔΕΣΗ ΤΟ ΔΙΑΒΑΖΕΙ. Οποιος ανοίγει το ταμείο χωρίς συνεδρία (email
 * επιβεβαιωμένο σε άλλη συσκευή, συνεδρία που έληξε) πηγαίνει στη σύνδεση με
 * το πακέτο στη διεύθυνση· χωρίς αυτή τη συνάρτηση εκεί, το έχανε και
 * κατέληγε στον πίνακα.
 */
export function checkoutLanding(plan: PlanId | null, cycle: BillingCycle): string {
  return plan ? `/tameio?plan=${plan}&cycle=${cycle}` : '/dashboard';
}

/**
 * ΠΟΙΟΣ ΤΥΠΟΣ ΠΡΟΦΙΛ ΑΓΟΡΑΖΕΙ ΑΥΤΟ ΤΟ ΠΑΚΕΤΟ.
 *
 * Το αντίστροφο του ALLOWED_PLANS και υπάρχει για μία στιγμή: ο νέος
 * λογαριασμός φτάνει στο ταμείο ΠΡΙΝ δηλώσει τι είναι — ο τύπος ζητιέται στο
 * καλωσόρισμα, που έρχεται αργότερα. Ο έλεγχος του ταμείου τον έκρινε τότε
 * «ιδιώτη» και απαντούσε 403 στα δύο επαγγελματικά πακέτα, δηλαδή έκοβε την
 * αγορά ακριβώς σε όποιον πάτησε την ακριβότερη κάρτα.
 *
 * Οταν ΔΕΝ υπάρχει δήλωση, το πακέτο ΕΙΝΑΙ η δήλωση: όποιος αγοράζει
 * «Επαγγελματία» είναι επαγγελματίας. Οταν υπάρχει, δεν αγγίζεται.
 */
export function profileForPlan(plan: PlanId): ProfileType {
  return ALLOWED_PLANS.professional.includes(plan) ? 'professional' : 'individual';
}

/** Το κορυφαίο (πληρωμένο) πλάνο του προφίλ — στόχος αναβάθμισης & δωρεάν μηνών. */
export function paidPlanForProfile(profile: ProfileType): PlanId {
  const allowed = ALLOWED_PLANS[profile];
  return allowed[allowed.length - 1];
}

/**
 * Μπορεί ΠΟΤΕ αυτό το προφίλ να ξεκλειδώσει αυτή την καρτέλα;
 *
 * ΤΙ ΔΕΝ ΑΠΑΝΤΑ: αν η καρτέλα αφορά τον χρήστη. Αυτό το κρίνει το
 * lib/property/visibility.ts, από την κατάσταση του ακινήτου, το πλήθος των
 * ακινήτων και τη νομική μορφή — και είναι η ΜΟΝΑΔΙΚΗ πηγή γι' αυτό.
 *
 * Εδώ κρίνεται μόνο το εμπορικό σκέλος και χρησιμεύει σε ένα πράγμα: να μη
 * δείχνουμε κλειδωμένη μια καρτέλα που ο χρήστης δεν μπορεί να αγοράσει με
 * κανένα πλάνο του προφίλ του. Οι υπόλοιπες κλειδωμένες ΦΑΙΝΟΝΤΑΙ — εκεί το
 * λουκέτο είναι αληθινή πρόσκληση.
 */
export function isTabPurchasable(profile: ProfileType, tabId: string): boolean {
  // Το κορυφαίο πλάνο που ΜΠΟΡΕΙ να αγοράσει το προφίλ, όχι το τρέχον: η ερώτηση
  // είναι «θα το φτάσει ποτέ;», όχι «το έχει τώρα;».
  return planAtLeast(paidPlanForProfile(profile), requiredPlanForTab(tabId));
}

// ΕΝΑ ΟΝΟΜΑ ΓΙΑ ΤΗΝ ΕΡΩΤΗΣΗ, ΟΧΙ ΔΥΟ. Εδώ ζούσε το ψευδώνυμο `isTabRelevant`,
// σημειωμένο ως deprecated από τη μέρα που η ερώτηση «αφορά τον χρήστη;» πήγε
// στο lib/property/visibility.ts. Κανείς δεν το καλούσε πια εκτός από το τεστ
// του. Δύο ονόματα για την ίδια συνάρτηση σημαίνουν ότι ο επόμενος αναγνώστης
// ψάχνει τη διαφορά τους· δεν υπάρχει διαφορά, οπότε δεν υπάρχει και το όνομα.
