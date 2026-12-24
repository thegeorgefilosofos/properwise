// ═══════════════════════════════════════════════════════════════════════════
// Ο ΑΠΛΟΣ ΧΩΡΟΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ: ΠΕΝΤΕ ΔΟΥΛΕΙΕΣ ΣΤΗ ΜΠΑΡΑ, ΤΑ ΥΠΟΛΟΙΠΑ ΕΝΑ ΠΑΤΗΜΑ ΜΑΚΡΙΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΡΟΒΛΗΜΑ. Ο ιδιοκτήτης ενός διαμερίσματος θέλει να ξέρει τρία πράγματα:
// τι χρωστά (ΕΝΦΙΑ, φόρος ενοικίων), τι μπήκε (ενοίκια) και ότι ο λογιστής τα
// έχει. Η μπάρα του έδειχνε Δαπάνες, Απόδοση με IRR/NPV/DSCR, Δάνειο, Έπιπλα,
// Εκκρεμότητες και Πρόγραμμα πρόσκλησης, εργαλεία που αφορούν γραφείο ή
// επενδυτή. Το συμβούλιο (23/12/2026) το είπε «πολύ προϊόν για τον κύριο
// αγοραστή».
//
// Η ΑΠΑΝΤΗΣΗ ΔΕΝ ΕΙΝΑΙ ΔΙΑΓΡΑΦΗ. Κάθε εργαλείο μένει, με το ίδιο πακέτο και την
// ίδια οθόνη. Αλλάζει μόνο πού στέκεται: στη μπάρα όσα κάνει κάθε μήνα, στα
// «Περισσότερα εργαλεία» τα υπόλοιπα, με ένα πάτημα. Οποιο θέλει, το
// καρφιτσώνει πίσω στη μπάρα και το ξεκαρφιτσώνει από το ίδιο σημείο.
//
// ΠΟΥ ΑΠΟΘΗΚΕΥΕΤΑΙ ΤΟ ΚΑΡΦΙΤΣΩΜΑ. Στη στήλη `onboarding_progress.revealed_tabs`
// που υπάρχει ήδη (migration 20260727090000), ανά χρήστη και σε κάθε συσκευή,
// με πρόθεμα `pin:`. Η ίδια στήλη κρατά από πριν ό,τι ΑΝΟΙΞΕ ο χρήστης (η
// σταδιακή αποκάλυψη του πλήρους χώρου): εκείνα δεν είναι επιλογές του, οπότε
// δεν γίνονται πινέζες. Αλλιώς ο υπάρχων ιδιοκτήτης που κάποτε άνοιξε Δαπάνες,
// Απόδοση και Δάνειο θα έβρισκε τη μπάρα του γεμάτη όπως πριν. Το άνοιγμα ενός
// εργαλείου ΔΕΝ το καρφιτσώνει: αλλιώς κάθε επίσκεψη θα ξαναγέμιζε τη μπάρα.
//
// ΠΟΙΟΣ ΠΑΙΡΝΕΙ ΤΙ. Ο επαγγελματίας (πακέτα Επαγγελματίας και Επαγγελματίας+)
// κρατά ολόκληρο τον χώρο του όπως ήταν (lib/nav/disclosure.ts). Ο ιδιοκτήτης
// με βραχυχρόνια μίσθωση βλέπει Τιμές και Επισκέπτες στη μπάρα, επειδή τα
// δεδομένα του το λένε, όχι επειδή το μαντέψαμε.
//
// Δεν αλλάζει κανένα δικαίωμα: τι ανοίγει με ποιο πακέτο το κρίνουν τα
// entitlements, τι αφορά αυτό το ακίνητο το lib/property/visibility.ts.
// Καθαρή λογική, χωρίς React και βάση, για να ελέγχεται με δοκιμές.
// ═══════════════════════════════════════════════════════════════════════════
import type { ProfileType } from './disclosure';

export type Workspace = 'simple' | 'full';

/** Απλός χώρος για τον ιδιώτη, ολόκληρος για τον επαγγελματία. */
export const workspaceOf = (profileType: ProfileType): Workspace =>
  profileType === 'professional' ? 'full' : 'simple';

/**
 * Η κύρια μπάρα του ιδιοκτήτη: η αρχική, τα ενοίκια και οι ενοικιαστές, οι
 * φόροι με τον λογιστή, οι προθεσμίες, τα έγγραφα και ο λογαριασμός.
 */
export const ESSENTIAL_TABS: readonly string[] = ['overview', 'tenant', 'accounting', 'calendar', 'documents', 'settings'];

/**
 * Καρτέλες που τις ανάβει μόνο η κατάσταση (lib/property/visibility.ts): το
 * Χαρτοφυλάκιο από δύο ακίνητα, η Αξιοποίηση σε κενό ή προς πώληση ακίνητο. Όταν
 * ανάβουν, είναι η δουλειά αυτού του ιδιοκτήτη, οπότε ο απλός χώρος δεν τις κρύβει.
 */
const STATUS_TABS: readonly string[] = ['portfolio', 'plan'];

/** Τα εργαλεία της βραχυχρόνιας: στη μπάρα όταν ο χρήστης έχει τέτοιο ακίνητο. */
export const SHORT_TERM_TABS: readonly string[] = ['pricing', 'clients'];

/** Τα «Περισσότερα εργαλεία», με τη σειρά που φαίνονται. */
export const MORE_TOOLS: readonly string[] = ['finances', 'pricing', 'clients', 'roi', 'loan', 'inventory', 'checklist', 'referral'];

/**
 * Εργαλεία χωρίς θέση στη μπάρα: τα Έπιπλα και οι Εκκρεμότητες δεν είναι γραμμές
 * του μενού (app/dashboard/components/shell/nav.tsx, NAV_GROUPS). Ανοίγουν από
 * τα «Περισσότερα εργαλεία», αλλά πινέζα που δεν βάζει τίποτα στη μπάρα δεν υπάρχει.
 */
const NOT_PINNABLE: readonly string[] = ['inventory', 'checklist'];
export const canPin = (id: string): boolean => MORE_TOOLS.includes(id) && !NOT_PINNABLE.includes(id);

/** Μία γραμμή για κάθε εργαλείο: τι κάνει, με λόγια του ιδιοκτήτη. */
export const TOOL_NOTES: Readonly<Record<string, string>> = {
  finances:  'Λογαριασμοί, κοινόχρηστα και κάθε έξοδο του σπιτιού',
  pricing:   'Τιμή ανά βράδυ, πληρότητα και εποχές',
  clients:   'Κρατήσεις, επισκέπτες και σύνδεση με Airbnb ή Booking',
  roi:       'Απόδοση, ταμειακή ροή και σύγκριση ακινήτων',
  loan:      'Δόσεις, υπόλοιπο και σύγκριση προσφορών δανείου',
  inventory: 'Ό,τι υπάρχει στο σπίτι, με εγγυήσεις και παράδοση',
  checklist: 'Όλες οι εκκρεμότητες και οι υπενθυμίσεις σε μία λίστα',
  referral:  'Στείλε το PROPERWISE σε κάποιον που το χρειάζεται',
};

export interface SimpleBarInput {
  /** Ό,τι καρφίτσωσε ο χρήστης (onboarding_progress.revealed_tabs). */
  pinned: readonly string[];
  /** Έχει έστω ένα ακίνητο σε βραχυχρόνια μίσθωση, από τα δεδομένα του. */
  shortTerm: boolean;
  /** Ζήτησε ρητά όλα τα εργαλεία στη μπάρα. */
  showAll?: boolean;
}

/** Στέκεται αυτή η καρτέλα στην κύρια μπάρα του απλού χώρου; */
export function inSimpleBar(id: string, input: SimpleBarInput): boolean {
  if (ESSENTIAL_TABS.includes(id) || STATUS_TABS.includes(id)) return true;
  if (!MORE_TOOLS.includes(id)) return false;
  if (input.showAll) return true;
  if (input.shortTerm && SHORT_TERM_TABS.includes(id)) return true;
  return input.pinned.includes(id);
}

/**
 * Τα εργαλεία του καταλόγου που ισχύουν τώρα (ό,τι ισχύει για το ακίνητο και
 * ανοίγει με κάποιο πακέτο του προφίλ το κρίνει ο καλών). Μένουν και τα
 * καρφιτσωμένα, για να ξεκαρφιτσώνονται από το ίδιο σημείο.
 */
export function sheetTools(applies: (id: string) => boolean): string[] {
  return MORE_TOOLS.filter(applies);
}

/** Είναι καρφιτσωμένο από τον χρήστη; */
export const isPinned = (id: string, pinned: readonly string[]): boolean => pinned.includes(id);

/** Καρφιτσώνει ένα εργαλείο. Ίδια αναφορά όταν δεν αλλάζει τίποτα, ώστε να μη γράφεται άσκοπα. */
export function pin(pinned: readonly string[], id: string): string[] {
  if (!canPin(id) || pinned.includes(id)) return pinned as string[];
  return [...pinned, id];
}

/** Ξεκαρφιτσώνει. Ίδια αναφορά όταν δεν ήταν καρφιτσωμένο. */
export function unpin(pinned: readonly string[], id: string): string[] {
  if (!pinned.includes(id)) return pinned as string[];
  return pinned.filter(x => x !== id);
}

/** Το πρόθεμα της πινέζας μέσα στη στήλη `revealed_tabs`. */
export const PIN_PREFIX = 'pin:';

/** Οι πινέζες, όπως διαβάστηκαν από τη βάση: μόνο γνωστές, μοναδικές, καρφιτσώσιμες. */
export function pinsOf(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== 'string' || !v.startsWith(PIN_PREFIX)) continue;
    const id = v.slice(PIN_PREFIX.length);
    if (canPin(id) && !out.includes(id)) out.push(id);
  }
  return out;
}

/** Η τιμή της στήλης με νέες πινέζες: οι αποκαλύψεις μένουν όπως ήταν, οι πινέζες αντικαθίστανται. */
export function withPins(raw: unknown, pins: readonly string[]): string[] {
  const kept = Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string' && !v.startsWith(PIN_PREFIX)) : [];
  return [...kept, ...pins.map(p => PIN_PREFIX + p)];
}
