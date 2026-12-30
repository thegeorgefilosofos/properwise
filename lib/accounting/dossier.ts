// ═══════════════════════════════════════════════════════════════════════════
// Ο ΦΑΚΕΛΟΣ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ.
//
// ΤΡΕΙΣ ΑΝΘΡΩΠΟΙ ΣΧΕΔΙΑΣΑΝ ΑΥΤΟ ΤΟ ΑΡΧΕΙΟ
//
// Ο 25ΧΡΟΝΟΣ ΠΟΥ ΚΛΗΡΟΝΟΜΗΣΕ. Δεν έχει πληρώσει ποτέ λογαριασμό· τους πλήρωναν
// οι γονείς. Δεν ξέρει τι είναι ΑΤΑΚ, δεν ξέρει ότι υπάρχει Ε2, δεν ξέρει ότι
// χρωστάει ΕΝΦΙΑ. Η ερώτησή του δεν είναι «πόσο αποδίδει» — είναι «τι πρέπει να
// κάνω και μέχρι πότε».
//
// Ο ΦΟΙΤΗΤΗΣ ΜΕ ΤΟ ΕΞΟΧΙΚΟ. Θέλει να το βάλει στο Airbnb και ρωτάει αν
// συμφέρει. Δεν ξέρει ότι με τρία ακίνητα γίνεται επιχείρηση, ούτε ότι
// χρειάζεται ΑΜΑ πριν την πρώτη κράτηση. Θα το μάθει από πρόστιμο, ή από εμάς.
//
// Ο 50ΑΡΗΣ ΠΟΥ ΑΓΧΩΝΕΤΑΙ. Έχει τα χαρτιά, αλλά σε τρία συρτάρια. Το άγχος του
// δεν είναι ο φόρος· είναι ότι θα πάει στον λογιστή και θα του λείπει κάτι.
//
// Η ΑΠΑΝΤΗΣΗ ΚΑΙ ΓΙΑ ΤΟΥΣ ΤΡΕΙΣ ΕΙΝΑΙ Η ΙΔΙΑ: μια λίστα που ξέρει ΠΟΙΟΣ κάνει
// τι. Το μισό άγχος φεύγει μόλις καταλάβεις ότι από τα έντεκα πράγματα, τα έξι
// τα βγάζει το εργαλείο, τα τρία τα κάνει ο λογιστής και μόνο δύο είναι δικά
// σου. Γι' αυτό το `who` είναι το σημαντικότερο πεδίο εδώ — πιο σημαντικό από
// τον τίτλο.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ ΑΥΤΟ ΤΟ ΑΡΧΕΙΟ
// Δεν συμβουλεύει φορολογικά και δεν υπολογίζει φόρο. Λέει ΤΙ ΧΑΡΤΙΑ χρειάζονται
// και ποιος τα φέρνει. Τα ποσοστά και οι κωδικοί των εντύπων αλλάζουν κάθε
// χρόνο· τα ΠΑΡΑΣΤΑΤΙΚΑ δεν αλλάζουν. Χτίζουμε πάνω στο σταθερό.
// ═══════════════════════════════════════════════════════════════════════════

import { readStatus, type PropertyStatus, type StatusRow } from '@/lib/property/status';
import { type AadeAction } from '@/lib/tax/aade';
import { LEASE_DECLARATION_NAME } from '@/lib/tax/leaseDeclaration';

/** Ποιος φέρνει το κάθε πράγμα. Το σημαντικότερο πεδίο του αρχείου. */
export type Who =
  | 'app'         // το βγάζει το PROPERWISE, ο χρήστης δεν κάνει τίποτα
  | 'owner'       // πρέπει να το βρει ο ιδιοκτήτης
  | 'accountant'; // το ετοιμάζει ο λογιστής από όσα του δώσεις

export const WHO_LABEL: Record<Who, string> = {
  app: 'Το ετοιμάζουμε εμείς',
  owner: 'Χρειάζεται από εσένα',
  accountant: 'Το κάνει ο λογιστής',
};

export type LegalForm = 'individual' | 'sole_trader' | 'partnership' | 'company';

/** Οι τέσσερις μορφές ως τιμές, για επικύρωση ό,τι διαβάζεται από τη βάση. */
export const LEGAL_FORMS: readonly LegalForm[] = ['individual', 'sole_trader', 'partnership', 'company'];

export const LEGAL_FORM_LABEL: Record<LegalForm, string> = {
  individual: 'Φυσικό πρόσωπο',
  sole_trader: 'Ατομική επιχείρηση',
  partnership: 'ΟΕ / ΕΕ',
  company: 'ΑΕ / ΕΠΕ / ΙΚΕ',
};

/**
 * Απλογραφικά ή διπλογραφικά.
 *
 * ΓΙΑΤΙ ΕΧΕΙ ΣΗΜΑΣΙΑ ΣΤΗΝ ΟΘΟΝΗ: ο ισολογισμός υπάρχει ΜΟΝΟ στα διπλογραφικά.
 * Ένας ιδιώτης με ένα διαμέρισμα δεν πρέπει να δει ποτέ τη λέξη και μια ΙΚΕ
 * πρέπει να τη δει με έμφαση. Η ίδια οθόνη για τους δύο είναι λάθος και για
 * τους δύο.
 *
 * Οι ΟΕ/ΕΕ περνούν σε διπλογραφικά πάνω από όριο τζίρου που ορίζεται στα ΕΛΠ
 * (ν. 4308/2014) και αναπροσαρμόζεται. Εδώ δηλώνεται ρητά από τον χρήστη αντί
 * να μαντεύεται: μια λάθος μαντεψιά θα έκρυβε υποχρεωτικές καταστάσεις.
 */
export type BookKeeping = 'none' | 'single_entry' | 'double_entry';

export function defaultBookkeeping(form: LegalForm): BookKeeping {
  if (form === 'individual') return 'none';
  if (form === 'company') return 'double_entry';
  return 'single_entry';   // ατομική και ΟΕ/ΕΕ: απλογραφικά, εκτός αν δηλωθεί αλλιώς
}

/**
 * Τα βιβλία που ισχύουν για αυτή τη μορφή. Ο ιδιώτης δεν τηρεί βιβλία για τα
 * ενοίκιά του, ό,τι κι αν γράφει η στήλη `bookkeeping` της βάσης: η μορφή και
 * τα βιβλία αποθηκεύονται χωριστά και μια ασυνεπής γραμμή έβγαζε σε ιδιώτη
 * ισολογισμό, έντυπο Ν και Ε3 της εταιρείας (14/11/2026).
 */
export function effectiveBookkeeping(form: LegalForm, books: BookKeeping): BookKeeping {
  return form === 'individual' ? 'none' : books;
}

/**
 * Έχει επιχειρηματική δραστηριότητα;
 *
 * ΓΙΑΤΙ ΥΠΑΡΧΕΙ ΞΕΧΩΡΙΣΤΑ. Η μηχανή ορατότητας δουλεύει με δύο τιμές
 * ('individual' | 'company') γιατί απαντά ΕΝΑ ερώτημα: «να δείξω ΕΦΚΑ, Ε3 και
 * απόσβεση κτιρίου;». Η ατομική επιχείρηση ΔΕΝ είναι νομικό πρόσωπο, αλλά έχει
 * ακριβώς αυτές τις υποχρεώσεις — άρα εδώ μετρά ως επιχείρηση. Αν διπλώναμε με
 * κριτήριο «νομικό πρόσωπο», ένας ελεύθερος επαγγελματίας δεν θα έβλεπε ποτέ το
 * Ε3 του.
 *
 * Ο ΙΣΟΛΟΓΙΣΜΟΣ ΔΕΝ ΚΡΙΝΕΤΑΙ ΑΠΟ ΕΔΩ: κρέμεται από τα βιβλία, γιατί μια Ο.Ε.
 * μπορεί να είναι απλογραφικά. Γι' αυτό το `bookkeeping` είναι χωριστό πεδίο.
 */
export const HAS_BUSINESS: ReadonlySet<string> = new Set<LegalForm>(['sole_trader', 'partnership', 'company']);


export interface Requirement {
  id: string;
  title: string;
  /** Γιατί το θέλει ο λογιστής, σε μία φράση χωρίς ορολογία. */
  why: string;
  who: Who;
  /** Πού βρίσκεται, όταν δεν το έχει ο ίδιος. */
  source?: string;
  /**
   * Ο ΑΚΡΙΒΗΣ ΠΡΟΟΡΙΣΜΟΣ ΣΤΟ myAADE, ΟΤΑΝ ΥΠΑΡΧΕΙ.
   *
   * Το `source` έλεγε «myAADE» — σωστό και άχρηστο: η πύλη έχει δεκάδες
   * εφαρμογές και ο ιδιοκτήτης που ψάχνει το εκκαθαριστικό ΕΝΦΙΑ δεν ξέρει ότι
   * είναι κάτω από «Εφαρμογές». Η εφαρμογή ΞΕΡΕΙ ήδη τη διαδρομή κλικ κάθε
   * υποχρέωσης (lib/tax/aade.ts, AADE_DESTINATIONS) και τη δείχνει σε άλλες
   * οθόνες· εδώ έλειπε η σύνδεση, όχι η πληροφορία.
   */
  aade?: AadeAction;
  /** Χωρίς αυτό ΔΕΝ γίνεται η δήλωση. Ξεχωρίζει από το «καλό να υπάρχει». */
  blocking: boolean;
  /** Προειδοποίηση για παγίδα που κοστίζει χρήματα. */
  trap?: string;
  /**
   * ΤΑ ΑΚΙΝΗΤΑ ΑΠΟ ΤΑ ΟΠΟΙΑ ΠΡΟΚΥΠΤΕΙ. Ο φάκελος είναι ένας για όλο το
   * χαρτοφυλάκιο και ζει μέσα στη σελίδα ΕΝΟΣ ακινήτου: σε βραχυχρόνιο
   * διαμέρισμα ο κατάλογος ζητούσε «Δήλωση Πληροφοριακών Στοιχείων Μίσθωσης»
   * χωρίς να λέει ότι αφορά τη μακροχρόνια μίσθωση ενός άλλου. Υπάρχει μόνο
   * για ό,τι γεννά η κατάσταση ενός ακινήτου.
   */
  forProperties?: string[];
}

/**
 * Ενα ακίνητο του φακέλου. Το `status` είναι το ΣΗΜΕΡΑ· το `yearStatuses` όσα
 * έγινε μέσα στη χρήση (δες `statusesForYear`). Χωρίς αυτό ισχύει μόνο το σήμερα.
 */
export interface DossierProperty {
  /** Το ακίνητο της εφαρμογής: ο φάκελος ανά ΑΦΜ κρατά μόνο τα δικά του. */
  id?: string;
  name: string;
  status: PropertyStatus;
  yearStatuses?: readonly PropertyStatus[];
}

// ══ Ο ΚΑΤΑΛΟΓΟΣ ΑΚΟΛΟΥΘΟΥΣΕ ΤΟ ΣΗΜΕΡΑ, ΟΧΙ ΤΗ ΧΡΗΣΗ ════════════════════════
// ΤΟ ΣΦΑΛΜΑ. Οι απαιτήσεις έβγαιναν από τη ΣΗΜΕΡΙΝΗ κατάσταση του ακινήτου.
// Διαμέρισμα νοικιασμένο Ιανουάριο ως Ιούνιο κι άδειο σήμερα έπαιρνε τον
// κατάλογο του «κενού»: χωρίς Ε2 εκμίσθωσης, χωρίς δήλωση μίσθωσης, χωρίς
// αποδείξεις είσπραξης. Ο λογιστής έκλεινε χρήση με έξι μήνες ενοικίων και
// κανένα χαρτί που τα στηρίζει.
//
// Ο ΚΑΝΟΝΑΣ. Η κατάσταση του σήμερα μένει και προστίθεται ό,τι δείχνει η ίδια η
// χρήση: περίοδοι ενοικίου σημαίνουν εκμίσθωση, διαμονές σημαίνουν βραχυχρόνια.

/** Τι καταγράφηκε μέσα στη χρήση για ένα ακίνητο. */
export interface YearActivity {
  /** Περίοδοι ενοικίου της χρήσης (`rent_payments.period_year`). */
  rentPeriods?: number;
  /** Διαμονές με έστω μία νύχτα μέσα στη χρήση. */
  stays?: number;
}

/** Οι καταστάσεις που κρίνουν τον κατάλογο μιας χρήσης. Η σημερινή πρώτη. */
export function statusesForYear(current: PropertyStatus, activity: YearActivity = {}): PropertyStatus[] {
  const out: PropertyStatus[] = [current];
  if ((activity.rentPeriods ?? 0) > 0 && !out.includes('rent_long')) out.push('rent_long');
  if ((activity.stays ?? 0) > 0 && !out.includes('rent_short')) out.push('rent_short');
  return out;
}

const yearStatusesOf = (p: DossierProperty): readonly PropertyStatus[] =>
  p.yearStatuses && p.yearStatuses.length ? p.yearStatuses : [p.status];

export interface DossierContext {
  form: LegalForm;
  books: BookKeeping;
  /** Οι καταστάσεις όλων των ακινήτων του χρήστη. */
  statuses: readonly PropertyStatus[];
  /** Τα ίδια ακίνητα με το όνομά τους, για να λέει κάθε γραμμή από πού ήρθε. */
  properties?: readonly DossierProperty[];
  /** Έγιναν δαπάνες ανακαίνισης ή βελτίωσης μέσα στο έτος; */
  hasRenovation?: boolean;
  /** Υπάρχει δάνειο; */
  hasLoan?: boolean;
  /** Άλλαξε κάτι στην ιδιοκτησία μέσα στο έτος (αγορά, πώληση, κληρονομιά); */
  ownershipChanged?: boolean;
}

// ── Ο ΚΑΝΟΝΑΣ ΤΩΝ ΑΝΕΙΣΠΡΑΚΤΩΝ, ΜΙΑ ΦΡΑΣΗ ────────────────────────────────
// Η ίδια σελίδα τον έλεγε με δύο προθεσμίες: εδώ «πριν την υποβολή της
// δήλωσης», στο κουτάκι της Λογιστικής «πριν την προθεσμία δήλωσης». Είναι δύο
// διαφορετικοί όροι· ισχύει ο δεύτερος (άρθρο 39 ΚΦΕ, κωδικοί 125-126 του Ε1).
// Γράφεται μία φορά και τον διαβάζουν και οι δύο.
export const UNCOLLECTED_RENT_RULE =
  'Τα ανείσπρακτα δεν φορολογούνται αν, ως την προθεσμία της δήλωσης, έχει εκδοθεί διαταγή πληρωμής ή απόδοσης ή δικαστική απόφαση ή έχει ασκηθεί και επιδοθεί αγωγή (άρθρο 39 παρ. 4 ΚΦΕ). Τα αντίγραφα κατατίθενται πριν από τη δήλωση. Έλεγχος με λογιστή.';

// ── ΤΑ ΚΟΙΝΑ ───────────────────────────────────────────────────────────────

const COMMON: Requirement[] = [
  {
    id: 'atak',
    aade: 'e9',
    title: 'ΑΤΑΚ του ακινήτου',
    why: 'Ο μοναδικός αριθμός που ταυτοποιεί το ακίνητο. Χωρίς αυτόν δεν συνδέεται τίποτα.',
    who: 'owner',
    source: 'myAADE, στην περιουσιακή κατάσταση Ε9',
    blocking: true,
  },
  {
    id: 'enfia',
    aade: 'enfia',
    title: 'Εκκαθαριστικό ΕΝΦΙΑ',
    // Όχι «είναι δαπάνη»: το COMMON το βλέπει και ο ιδιώτης, για τον οποίο ο
    // ΕΝΦΙΑ ΔΕΝ εκπίπτει (όπως λέει η ίδια η καρτέλα Λογιστικής).
    why: 'Επιβεβαιώνει τα στοιχεία του ακινήτου (τ.μ., όροφος, ζώνη) και το ποσό που πληρώνεις φέτος.',
    who: 'owner',
    source: 'myAADE',
    blocking: false,
  },
  {
    id: 'expenses',
    title: 'Συγκεντρωτική δαπανών του έτους',
    why: 'Μία σελίδα με ό,τι πληρώθηκε, ανά κατηγορία.',
    who: 'app',
    blocking: false,
  },
];

// ── ΑΝΑ ΚΑΤΑΣΤΑΣΗ ΑΚΙΝΗΤΟΥ ─────────────────────────────────────────────────

const BY_STATUS: Record<PropertyStatus, Requirement[]> = {
  own_use: [
    {
      id: 'e1_residence',
      title: 'Στοιχεία κύριας κατοικίας για το Ε1',
      why: 'Τετραγωνικά, ΑΤΑΚ και ποσοστό. Από αυτά υπολογίζεται το τεκμήριο διαβίωσης.',
      who: 'app',
      blocking: true,
      trap: 'Τα τ.μ. πρέπει να είναι χωρισμένα σε κύριους και βοηθητικούς χώρους. Το τεκμήριο τα μετράει διαφορετικά.',
    },
  ],

  rent_long: [
    {
      id: 'e2',
      title: 'Ε2 · Αναλυτική κατάσταση μισθωμάτων',
      why: 'Το βασικό έντυπο για κάθε εισόδημα από ακίνητο.',
      who: 'app',
      blocking: true,
    },
    {
      // ΤΟ ΜΟΝΟ ΠΡΑΓΜΑ ΠΟΥ ΔΕΝ ΤΟΥ ΛΕΕΙ ΚΑΝΕΙΣ.
      // Η ΑΑΔΕ στέλνει πλέον το Ε2 προσυμπληρωμένο. Ο ιδιοκτήτης το υπογράφει
      // χωρίς να μπορεί να το ελέγξει, γιατί δεν κρατά δικό του αρχείο — και το
      // λάθος του κράτους γίνεται δικό του λάθος.
      id: 'e2_prefilled',
      aade: 'income',
      title: 'Εκτύπωση του προσυμπληρωμένου Ε2',
      why: 'Για να συγκρίνουμε τι λέει η ΑΑΔΕ με τι λένε τα δικά σου στοιχεία, πριν το υπογράψεις.',
      who: 'owner',
      source: 'myAADE',
      blocking: true,
      trap: 'Το προσυμπληρωμένο είναι συχνά λάθος· γι\' αυτό ακριβώς η ΑΑΔΕ επιτρέπει να το διορθώσεις. Αν το υπογράψεις χωρίς έλεγχο, το λάθος γίνεται δικό σου.',
    },
    {
      id: 'lease_declaration',
      aade: 'lease',
      title: LEASE_DECLARATION_NAME,
      why: 'Πρέπει να έχει υποβληθεί όταν έγινε η μίσθωση, όχι τώρα.',
      who: 'owner',
      source: 'myAADE',
      blocking: true,
      trap: 'Αν δεν υποβλήθηκε στην ώρα της, η μίσθωση δεν αναγνωρίζεται και επιβάλλεται πρόστιμο.',
    },
    {
      id: 'lease_contract',
      title: 'Μισθωτήριο συμβόλαιο',
      why: 'Δείχνει ποσό, διάρκεια και ΑΦΜ μισθωτή.',
      who: 'app',
      blocking: false,
    },
    {
      id: 'rent_receipts',
      title: 'Αποδείξεις είσπραξης ή κινήσεις τραπέζης',
      why: 'Τεκμηριώνουν ότι τα ενοίκια όντως εισπράχθηκαν.',
      who: 'owner',
      source: 'e-banking',
      blocking: false,
    },
    {
      id: 'unpaid_rent',
      title: 'Νομικές ενέργειες για ανείσπρακτα',
      why: 'Μόνο έτσι δεν φορολογείσαι για ενοίκια που δεν πήρες.',
      who: 'owner',
      source: 'δικηγόρος',
      blocking: false,
      trap: UNCOLLECTED_RENT_RULE,
    },
  ],

  rent_short: [
    {
      id: 'e2_prefilled',
      aade: 'income',
      title: 'Εκτύπωση του προσυμπληρωμένου Ε2',
      why: 'Οι πλατφόρμες στέλνουν τα στοιχεία στην ΑΑΔΕ. Συγκρίνουμε τι έστειλαν με τι κατέγραψες εσύ.',
      who: 'owner',
      source: 'myAADE',
      blocking: true,
      trap: 'Η πλατφόρμα δηλώνει τα ακαθάριστα, πριν από την προμήθειά της. Αν κατέγραψες το ποσό που μπήκε στον λογαριασμό, το προσυμπληρωμένο θα δείχνει μεγαλύτερο νούμερο και θα έχει δίκιο.',
    },
    {
      id: 'ama',
      aade: 'str-registry',
      title: 'ΑΜΑ, ο Αριθμός Μητρώου Ακινήτου',
      why: 'Χωρίς αυτόν δεν επιτρέπεται νόμιμα καμία κράτηση.',
      who: 'owner',
      source: 'Μητρώο Ακινήτων Βραχυχρόνιας Διαμονής, myAADE',
      blocking: true,
      trap: 'Πρέπει να αναγράφεται σε κάθε καταχώρηση σε Airbnb και Booking.',
    },
    {
      id: 'short_stays',
      aade: 'str-declaration',
      title: 'Δηλώσεις Βραχυχρόνιας Διαμονής',
      why: 'Μία ανά μίσθωση, μέσα στην προθεσμία.',
      who: 'owner',
      source: 'myAADE',
      blocking: true,
    },
    {
      id: 'platform_statements',
      title: 'Ετήσιες καταστάσεις πλατφορμών',
      why: 'Τα ακαθάριστα έσοδα, όπως τα βλέπει και η ΑΑΔΕ.',
      who: 'owner',
      source: 'Airbnb, Booking, από τον λογαριασμό σου',
      blocking: true,
      trap: 'Δήλωσε τα ακαθάριστα, πριν από την προμήθεια της πλατφόρμας. Η προμήθεια μπαίνει ως δαπάνη και δεν μειώνει το έσοδο.',
    },
    {
      id: 'climate_levy',
      aade: 'climate-fee',
      title: 'Τέλος ανθεκτικότητας στην κλιματική κρίση',
      why: 'Εισπράττεται από τον επισκέπτη και αποδίδεται στο κράτος.',
      who: 'owner',
      source: 'myAADE',
      blocking: false,
      trap: 'Δεν είναι έσοδό σου. Το κρατάς για λογαριασμό του κράτους και το αποδίδεις.',
    },
    {
      id: 'e2_short',
      title: 'Ε2 με ένδειξη βραχυχρόνιας',
      why: 'Ξεχωριστή γραμμή από τη μακροχρόνια.',
      who: 'app',
      blocking: true,
    },
  ],

  vacant: [
    {
      id: 'e2_vacant',
      title: 'Ε2 με ένδειξη κενού και τους μήνες',
      why: 'Δηλώνεται ότι δεν απέδωσε και για πόσο.',
      who: 'app',
      blocking: true,
      trap: 'Οι μήνες πρέπει να είναι ακριβείς. Λάθος εδώ σημαίνει φόρο για ενοίκια που δεν υπήρξαν.',
    },
    {
      id: 'vacancy_proof',
      title: 'Απόδειξη ότι ήταν κενό',
      why: 'Μηδενικοί ή ελάχιστοι λογαριασμοί, ή διακοπή ρεύματος.',
      who: 'app',
      blocking: false,
      trap: 'Ζητείται σε έλεγχο. Κράτα τους λογαριασμούς ακόμη κι όταν είναι μηδενικοί.',
    },
  ],

  renovation: [
    {
      id: 'reno_invoices',
      title: 'Τιμολόγια με το ΑΦΜ σου',
      why: 'Αποδείξεις λιανικής δεν αναγνωρίζονται.',
      who: 'owner',
      blocking: true,
      trap: 'Η πληρωμή πρέπει να έγινε ηλεκτρονικά. Μετρητά σημαίνει καμία έκπτωση, όσο σωστό κι αν είναι το τιμολόγιο.',
    },
    {
      id: 'reno_permit',
      title: 'Άδεια μικρής κλίμακας ή βεβαίωση μηχανικού',
      why: 'Όπου απαιτείται από το είδος των εργασιών.',
      who: 'owner',
      source: 'μηχανικός',
      blocking: false,
    },
    {
      id: 'pea',
      title: 'ΠΕΑ πριν και μετά',
      why: 'Για ενεργειακές παρεμβάσεις και για τα προγράμματα επιδότησης.',
      who: 'owner',
      source: 'ενεργειακός επιθεωρητής',
      blocking: false,
    },
  ],

  for_sale: [
    {
      id: 'acquisition_cost',
      title: 'Τεκμηρίωση κόστους κτήσης',
      why: 'Συμβόλαιο αγοράς ή αποδοχή κληρονομιάς και όλες οι βελτιώσεις.',
      who: 'owner',
      blocking: false,
      trap: 'Οι δαπάνες ΒΕΛΤΙΩΣΗΣ προσαυξάνουν το κόστος κτήσης και μειώνουν το κέρδος. Οι δαπάνες συντήρησης όχι. Κράτα τα τιμολόγια χωριστά.',
    },
  ],

  disputed: [
    {
      id: 'legal_docs',
      title: 'Δικαστικά έγγραφα με ημερομηνίες',
      why: 'Αγωγή, διαταγή πληρωμής, εξώδικο.',
      who: 'owner',
      source: 'δικηγόρος',
      blocking: true,
      trap: 'Για τα ανείσπρακτα μετρά πότε εκδόθηκε η διαταγή ή πότε επιδόθηκε η αγωγή, όχι η ημερομηνία της αίτησης.',
    },
    {
      id: 'legal_fees',
      title: 'Τιμολόγια δικηγόρου',
      why: 'Δαπάνη που τεκμηριώνεται.',
      who: 'owner',
      blocking: false,
    },
  ],
};

// ── ΑΝΑ ΝΟΜΙΚΗ ΜΟΡΦΗ ───────────────────────────────────────────────────────

const SINGLE_ENTRY: Requirement[] = [
  {
    id: 'e3',
    title: 'Ε3 · Κατάσταση Οικονομικών Στοιχείων',
    why: 'Τα έσοδα και τα έξοδα της δραστηριότητας.',
    who: 'accountant',
    blocking: true,
  },
  {
    id: 'books_single',
    title: 'Βιβλίο εσόδων-εξόδων',
    why: 'Η βάση για το Ε3.',
    who: 'accountant',
    blocking: true,
  },
  {
    id: 'vat_returns',
    title: 'Περιοδικές δηλώσεις ΦΠΑ',
    why: 'Υποβάλλονται μέσα στη χρονιά, ελέγχονται στο τέλος.',
    who: 'accountant',
    blocking: false,
  },
  {
    id: 'efka',
    title: 'Βεβαίωση εισφορών ΕΦΚΑ',
    why: 'Εκπίπτουν από το εισόδημα.',
    who: 'owner',
    source: 'ΕΦΚΑ',
    blocking: false,
  },
];

/**
 * ΤΑ ΔΙΠΛΟΓΡΑΦΙΚΑ ΚΑΙ ΜΟΝΟ ΤΑ ΔΙΠΛΟΓΡΑΦΙΚΑ.
 *
 * Ο ισολογισμός εμφανίζεται ΕΔΩ και πουθενά αλλού. Ένας ιδιώτης με ένα
 * διαμέρισμα δεν πρέπει να δει ποτέ τη λέξη· μια ΙΚΕ πρέπει να τη δει με
 * έμφαση. Η ίδια οθόνη για τους δύο είναι λάθος και για τους δύο.
 */
const DOUBLE_ENTRY: Requirement[] = [
  {
    id: 'balance_sheet',
    title: 'Ισολογισμός',
    why: 'Η εικόνα της εταιρείας στις 31 Δεκεμβρίου.',
    who: 'accountant',
    blocking: true,
  },
  {
    id: 'income_statement',
    title: 'Κατάσταση Αποτελεσμάτων',
    why: 'Τι απέδωσε η χρήση.',
    who: 'accountant',
    blocking: true,
  },
  {
    id: 'notes',
    title: 'Προσάρτημα',
    why: 'Οι επεξηγήσεις που συνοδεύουν τις καταστάσεις.',
    who: 'accountant',
    blocking: true,
  },
  {
    id: 'form_n',
    title: 'Έντυπο Ν · δήλωση νομικού προσώπου',
    why: 'Η φορολογική δήλωση της εταιρείας.',
    who: 'accountant',
    blocking: true,
  },
  {
    id: 'e3_company',
    title: 'Ε3',
    why: 'Συνοδεύει το έντυπο Ν.',
    who: 'accountant',
    blocking: true,
  },
  {
    id: 'gemi',
    title: 'Δημοσίευση στο ΓΕΜΗ',
    why: 'Υποχρεωτική για τα νομικά πρόσωπα.',
    who: 'accountant',
    blocking: false,
  },
  {
    id: 'inventory_count',
    title: 'Φυσική απογραφή 31/12',
    why: 'Κλείνει τη χρήση.',
    who: 'owner',
    blocking: false,
  },
];

const EXTRAS: Requirement[] = [
  {
    id: 'e9',
    title: 'Ε9 · Δήλωση Στοιχείων Ακινήτων',
    why: 'Υποβάλλεται μόνο όταν αλλάζει κάτι στην ιδιοκτησία.',
    who: 'accountant',
    blocking: true,
    trap: 'Λάθος Ε9 σημαίνει λάθος ΕΝΦΙΑ για όλα τα επόμενα χρόνια, όχι μόνο φέτος.',
  },
  {
    id: 'loan_interest',
    title: 'Βεβαίωση τόκων δανείου',
    why: 'Εκδίδεται μία φορά τον χρόνο από την τράπεζα.',
    who: 'owner',
    source: 'e-banking ή υποκατάστημα',
    blocking: false,
  },
];

// ── Η ΣΥΝΘΕΣΗ ──────────────────────────────────────────────────────────────

/**
 * Ο πλήρης κατάλογος για αυτόν τον χρήστη, χωρίς διπλά.
 *
 * Η ΣΕΙΡΑ ΔΕΝ ΕΙΝΑΙ ΤΥΧΑΙΑ: πρώτα ό,τι μπλοκάρει, μετά ό,τι είναι δικό σου,
 * τέλος ό,τι κάνουν άλλοι. Ο χρήστης πρέπει να δει πρώτο αυτό που θα τον
 * σταματήσει και δίπλα του να καταλάβει ότι είναι λίγα.
 */
export function requirementsFor(ctx: DossierContext): Requirement[] {
  const seen = new Set<string>();
  const out: Requirement[] = [];
  const push = (r: Requirement) => { if (!seen.has(r.id)) { seen.add(r.id); out.push(r); } };

  // Ποια ακίνητα γεννούν κάθε γραμμή. Η ίδια γραμμή (π.χ. το προσυμπληρωμένο
  // Ε2) μπορεί να έρχεται και από μακροχρόνιο και από βραχυχρόνιο ακίνητο.
  const origin = new Map<string, string[]>();
  for (const p of ctx.properties ?? []) {
    for (const r of yearStatusesOf(p).flatMap(st => BY_STATUS[st] ?? [])) {
      const names = origin.get(r.id) ?? [];
      if (!names.includes(p.name)) names.push(p.name);
      origin.set(r.id, names);
    }
  }
  const withOrigin = (r: Requirement): Requirement => {
    const names = origin.get(r.id);
    return names ? { ...r, forProperties: names } : r;
  };

  COMMON.forEach(push);
  const all = new Set<PropertyStatus>([...ctx.statuses, ...(ctx.properties ?? []).flatMap(yearStatusesOf)]);
  for (const s of all) BY_STATUS[s]?.forEach(r => push(withOrigin(r)));

  if (ctx.hasRenovation) BY_STATUS.renovation.forEach(push);
  if (ctx.hasLoan) push(EXTRAS.find(r => r.id === 'loan_interest')!);
  if (ctx.ownershipChanged) push(EXTRAS.find(r => r.id === 'e9')!);

  const books = effectiveBookkeeping(ctx.form, ctx.books);
  if (books === 'single_entry') SINGLE_ENTRY.forEach(push);
  if (books === 'double_entry') DOUBLE_ENTRY.forEach(push);

  const rank = (r: Requirement): number =>
    (r.blocking ? 0 : 10) + (r.who === 'owner' ? 0 : r.who === 'app' ? 1 : 2);
  return out.sort((a, b) => rank(a) - rank(b));
}

// ── ΠΟΣΟ ΕΤΟΙΜΟΣ ΕΙΣΑΙ ─────────────────────────────────────────────────────

export interface Readiness {
  total: number;
  done: number;
  /** Λείπουν και ΜΠΛΟΚΑΡΟΥΝ τη δήλωση. */
  blocking: Requirement[];
  /** Λείπουν αλλά δεν μπλοκάρουν. */
  pending: Requirement[];
  /** Πόσα από όσα λείπουν είναι δική σου δουλειά. Το νούμερο που ηρεμεί. */
  yours: number;
  /** Μία φράση για την οθόνη. */
  message: string;
}

/**
 * «Μπορούν να περιμένουν 3 δικά σου και 2 του λογιστή.» Κενό όταν δεν μένει
 * κανένα. Ο αριθμός αλλάζει ΟΛΟΚΛΗΡΗ τη φράση, όχι μόνο τη λέξη.
 */
export function canWaitPhrase(owner: number, accountant: number): string {
  const total = owner + accountant;
  if (total === 0) return '';
  const part = (n: number, mine: boolean) => (n === 1 ? (mine ? 'ένα δικό σου' : 'ένα του λογιστή') : `${n} ${mine ? 'δικά σου' : 'του λογιστή'}`);
  const parts = [owner > 0 ? part(owner, true) : '', accountant > 0 ? part(accountant, false) : ''].filter(Boolean);
  const verb = total === 1 ? 'Μπορεί να περιμένει' : 'Μπορούν να περιμένουν';
  return ` ${verb} ${parts.join(' και ')}.`;
}

/**
 * Η ετοιμότητα, με το νούμερο που ηρεμεί.
 *
 * Το «7 από 11» δεν λέει τίποτα μόνο του. Το «λείπουν 4 και μόνο τα 2 είναι
 * δικά σου» λέει τα πάντα: ο χρήστης καταλαβαίνει ότι η δουλειά του είναι
 * μικρή και μετρήσιμη. Αυτή είναι όλη η διαφορά ανάμεσα σε λίστα και σε
 * ανακούφιση.
 */
export function readiness(reqs: readonly Requirement[], haveIds: readonly string[]): Readiness {
  const have = new Set(haveIds);
  const missing = reqs.filter(r => !have.has(r.id));
  const blocking = missing.filter(r => r.blocking);
  const pending = missing.filter(r => !r.blocking);
  const yours = missing.filter(r => r.who === 'owner').length;
  const done = reqs.length - missing.length;

  let message: string;
  if (missing.length === 0) {
    message = 'Ο φάκελος είναι πλήρης. Μπορείς να τον στείλεις στον λογιστή.';
  } else if (blocking.length === 0) {
    // Η ΔΗΛΩΣΗ ΚΑΛΥΠΤΕΤΑΙ ΚΑΙ ΤΟ ΛΕΕΙ (16/11/2026). Ελεγε «Λείπουν 6, από τα
    // οποία 4 δικά σου» ενώ η μπάρα και οι ομάδες έδειχναν γεμάτες: μετρούσε
    // και όσα δεν σταματούν τη δήλωση. Τώρα οι αριθμοί είναι ΑΚΡΙΒΩΣ όσοι
    // γράφει το «Μπορούν να περιμένουν (n)» της κάθε ομάδας (`waitOpen` του
    // `returnCounts`). Οσα βγάζει η εφαρμογή δεν έχουν ομάδα στην οθόνη και
    // δεν μετριούνται εδώ.
    const c = returnCounts(reqs.map(r => ({ ...r, done: have.has(r.id) })));
    message = `Η δήλωση έχει ό,τι χρειάζεται.${canWaitPhrase(c.byWho.owner.waitOpen, c.byWho.accountant.waitOpen)}`;
  } else {
    // ΠΡΟΣΟΧΗ ΣΤΟ ΥΠΟΣΥΝΟΛΟ. Η φράση λέει «Χ λείπουν και τα Υ είναι δικά σου»,
    // άρα το Υ ΠΡΕΠΕΙ να είναι υποσύνολο του Χ. Το γενικό `yours` μετράει όλα τα
    // δικά του που λείπουν, μπλοκάρουν ή όχι — αν το βάζαμε εδώ, έβγαινε
    // «6 πράγματα λείπουν και τα 10 είναι δικά σου». Ο χρήστης που βλέπει
    // αριθμητική αντίφαση σταματά να πιστεύει και τα σωστά νούμερα.
    const bYours = blocking.filter(r => r.who === 'owner').length;
    const b = blocking.length === 1 ? 'Λείπει ένα πράγμα' : `Λείπουν ${blocking.length} πράγματα`;
    if (bYours > 0) {
      // Όταν είναι ΟΛΑ δικά του, «το ένα από το ένα» δεν στέκει: λέμε «είναι
      // (όλα) δικά σου» χωρίς δεύτερο αριθμό.
      // Γλώσσα γραφείου: «στοιχεία» αντί για «πράγματα» και μία πρόταση χωρίς
      // το «είναι όλα δικά σου» που διαβαζόταν σαν κατηγορία. Ίδια διατύπωση
      // στην οθόνη και στο αρχείο που κατεβαίνει.
      const need = blocking.length === 1 ? 'ένα στοιχείο' : `${blocking.length} στοιχεία`;
      const from = bYours === blocking.length
        ? (bYours === 1 ? 'από εσένα' : 'όλα από εσένα')
        : (bYours === 1 ? 'το ένα από εσένα' : `τα ${bYours} από εσένα`);
      message = `Η δήλωση χρειάζεται ακόμη ${need}, ${from}.`;
    } else if (yours > 0) {
      // Κανένα από τα επείγοντα δεν είναι δικό του, αλλά έχει άλλα εκκρεμή. Το
      // «δεν χρειάζεται κάτι από εσένα» θα ήταν ψέμα και θα το ανακάλυπτε μόνος του.
      message = `${b} για να κλείσει η δήλωση, κανένα δικό σου. Έχεις ${yours === 1 ? 'ένα εκκρεμές' : `${yours} εκκρεμή`} χωρίς προθεσμία.`;
    } else {
      message = `${b} για να κλείσει η δήλωση. Δεν χρειάζεται κάτι από εσένα.`;
    }
  }

  return { total: reqs.length, done, blocking, pending, yours, message };
}

/** Τα νούμερα της δήλωσης, ανά υπεύθυνο. */
export interface ReturnTally {
  total: number; done: number; remaining: number;
  /** Ολες οι γραμμές που δεν μπλοκάρουν, τσεκαρισμένες ή όχι. */
  canWait: number;
  /** Από αυτές, όσες μένουν ανοιχτές: ο αριθμός του «Μπορούν να περιμένουν (n)». */
  waitOpen: number;
}
export interface ReturnCounts extends ReturnTally { byWho: Record<Who, ReturnTally> }

/**
 * ΕΝΑ ΣΥΝΟΛΟ ΝΟΥΜΕΡΩΝ ΓΙΑ ΟΛΗ ΤΗΝ ΟΘΟΝΗ (14/11/2026).
 *
 * Η κεφαλίδα έλεγε «χρειάζεται ακόμη 9 στοιχεία, τα 4 από εσένα» (όσα
 * ΜΠΛΟΚΑΡΟΥΝ τη δήλωση), η μπάρα «3/18» (όλα) και η ομάδα «0/9» (όλα τα δικά
 * σου). Τρία νούμερα για την ίδια ερώτηση: ο χρήστης τα διάβαζε ως αντίφαση.
 *
 * Μετρά μόνο όσα μπλοκάρουν, όπως η φράση του `readiness`: `remaining` είναι
 * ακριβώς το «Χ στοιχεία» της κεφαλίδας και `byWho.owner.remaining` το «τα Υ
 * από εσένα». Τα υπόλοιπα (`canWait`) δεν μπαίνουν σε κανένα κλάσμα· η οθόνη
 * τα διπλώνει χωριστά, με τον αριθμό τους.
 */
export type CountedItem = Pick<Requirement, 'who' | 'blocking'> & { done: boolean };

export function returnCounts(items: readonly CountedItem[]): ReturnCounts {
  const tally = (xs: readonly CountedItem[]): ReturnTally => {
    const b = xs.filter(x => x.blocking);
    const done = b.filter(x => x.done).length;
    const wait = xs.filter(x => !x.blocking);
    return { total: b.length, done, remaining: b.length - done, canWait: wait.length, waitOpen: wait.filter(x => !x.done).length };
  };
  const of = (who: Who) => tally(items.filter(x => x.who === who));
  return { ...tally(items), byWho: { app: of('app'), owner: of('owner'), accountant: of('accountant') } };
}

/** Ομαδοποίηση για την οθόνη: τρεις στήλες, μία ανά υπεύθυνο. */
export function groupByWho(reqs: readonly Requirement[]): { who: Who; label: string; items: Requirement[] }[] {
  const order: Who[] = ['owner', 'app', 'accountant'];
  return order
    .map(who => ({ who, label: WHO_LABEL[who], items: reqs.filter(r => r.who === who) }))
    .filter(g => g.items.length > 0);
}

/** Οι παγίδες που κοστίζουν χρήματα, χωρίς διπλά. Εμφανίζονται μία φορά,
 *  μαζεμένες, γιατί σκόρπιες σε δώδεκα γραμμές δεν διαβάζονται. */
export function traps(reqs: readonly Requirement[]): { title: string; trap: string }[] {
  return reqs.filter(r => r.trap).map(r => ({ title: r.title, trap: r.trap as string }));
}

/** Η κατάσταση σε μορφή που καταλαβαίνει ο λογιστής. */
export const statusForAccountant = (s: PropertyStatus): string => ({
  rent_long: 'Εκμίσθωση',
  rent_short: 'Βραχυχρόνια μίσθωση',
  vacant: 'Κενό',
  own_use: 'Ιδιοχρησιμοποίηση',
  renovation: 'Σε ανακαίνιση',
  for_sale: 'Προς πώληση',
  disputed: 'Νομική εκκρεμότητα',
}[s]);

/** Η κατάσταση ενός ακινήτου για τον φάκελο: το σήμερα κι ό,τι άλλο έγινε μέσα στη χρήση. */
export function yearStatusLabel(p: DossierProperty): string {
  const now = statusForAccountant(p.status);
  const extra = yearStatusesOf(p).filter(s => s !== p.status).map(statusForAccountant);
  return extra.length ? `${now} σήμερα · μέσα στη χρήση: ${extra.join(' και ')}` : now;
}

/** Οι καταστάσεις των ακινήτων, από γραμμές βάσης. */
export const statusesOf = (rows: readonly StatusRow[]): PropertyStatus[] =>
  rows.map(readStatus);

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΑΠΑΝΕΣ ΠΟΥ ΔΕΝ ΕΧΟΥΝ ΑΝΤΙΣΥΜΒΑΛΛΟΜΕΝΟ
// ─────────────────────────────────────────────────────────────────────────
// Ο λογιστής ΔΕΝ καταχωρεί δαπάνη χωρίς ΑΦΜ εκδότη. Το ΑΦΜ διαβάζεται μόνο του
// από τα παραστατικά που σαρώνονται· όσες δαπάνες γράφτηκαν με το χέρι ή ήρθαν
// από τραπεζική κίνηση δεν το έχουν.
//
// ΓΙΑΤΙ ΟΜΑΔΟΠΟΙΗΜΕΝΑ ΚΑΙ ΟΧΙ ΓΡΑΜΜΗ ΓΡΑΜΜΗ. Είκοσι δαπάνες ρεύματος έχουν τον
// ΙΔΙΟ προμηθευτή: είκοσι γραμμές «λείπει ΑΦΜ» είναι μία ερώτηση γραμμένη είκοσι
// φορές. Ταξινομημένες κατά ποσό, ώστε να απαντηθεί πρώτα η ακριβότερη.
//
// ΚΑΙ ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΕΙΝΑΙ Η ΜΕΓΑΛΥΤΕΡΗ ΔΑΠΑΝΗ ΤΗΣ ΟΜΑΔΑΣ, ΟΧΙ Η ΠΡΩΤΗ ΠΟΥ
// ΣΥΝΑΝΤΗΘΗΚΕ. Η «πρώτη» εξαρτάται από τη σειρά που ήρθαν οι γραμμές: δύο
// εξαγωγές των ίδιων δεδομένων έβγαζαν διαφορετικό κείμενο και η διαφορά τους
// ήταν θόρυβος. Η μεγαλύτερη είναι και αυτή που θυμάται ο ιδιοκτήτης.

/** Μια ομάδα δαπανών του ίδιου προμηθευτή, χωρίς ΑΦΜ. */
export interface MissingAfmGroup { category: string; count: number; amount: number; sample: string }

/** Η περιγραφή που θυμάται ο ιδιοκτήτης: αυτή της μεγαλύτερης δαπάνης. */
interface AfmTally extends MissingAfmGroup { top: number }

/** Οι δαπάνες χωρίς ΑΦΜ, ανά κατηγορία, με τη μεγαλύτερη πρώτη. */
export function missingAfmGroups(
  rows: readonly { category?: string | null; description?: string | null; amount?: number | null; afm?: string | null }[],
): MissingAfmGroup[] {
  const by = new Map<string, AfmTally>();
  for (const r of rows) {
    if (r.afm) continue;
    const category = String(r.category || '').trim() || 'Χωρίς κατηγορία';
    const amount = Number(r.amount) || 0;
    const description = String(r.description || '').trim();
    const cur = by.get(category) ?? { category, count: 0, amount: 0, sample: '', top: -Infinity };
    // Ισοπαλία στο ποσό: αλφαβητικά, ώστε η επιλογή να μην κρίνεται από τη σειρά.
    const wins = amount > cur.top || (amount === cur.top && description.localeCompare(cur.sample, 'el') < 0);
    by.set(category, {
      category,
      count: cur.count + 1,
      amount: cur.amount + amount,
      sample: wins && description ? description : cur.sample,
      top: wins ? amount : cur.top,
    });
  }
  // Ίδιο ποσό, αλφαβητικά: η σειρά δεν επιτρέπεται να εξαρτάται από τη σειρά
  // εισαγωγής, αλλιώς δύο εξαγωγές των ίδιων δεδομένων διαφέρουν.
  return [...by.values()]
    .map(({ category, count, amount, sample }) => ({ category, count, amount, sample }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category, 'el'));
}
