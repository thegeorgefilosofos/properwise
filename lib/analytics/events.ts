// ═══════════════════════════════════════════════════════════════════════════
// ΜΕΤΡΗΣΗ ΠΡΟΪΟΝΤΟΣ: ΤΑ ΟΝΟΜΑΤΑ ΤΩΝ ΓΕΓΟΝΟΤΩΝ, ΣΕ ΕΝΑ ΣΗΜΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΣΤΑΘΕΡΟΣ ΤΥΠΟΣ ΚΑΙ ΟΧΙ ΣΚΕΤΟ `string`. Ενα τυπογραφικό λάθος σε κλήση
// («proprty_added») θα δημιουργούσε σιωπηλά ΝΕΟ γεγονός: η βάση θα το δεχόταν,
// κανένα σφάλμα δεν θα εμφανιζόταν πουθενά και η καμπύλη ενεργοποίησης θα
// έλεγε ψέματα προς τα κάτω για μήνες. Ο μεταγλωττιστής το πιάνει τώρα.
//
// ΤΑ ΓΕΓΟΝΟΤΑ ΑΠΑΝΤΟΥΝ ΜΙΑ ΕΡΩΤΗΣΗ: ΠΟΣΟΙ ΦΤΑΝΟΥΝ ΣΤΗΝ ΑΞΙΑ. Δεν είναι
// ημερολόγιο κάθε πατήματος. Καθένα από τα εννέα σκαλιά της αξίας είναι ένα
// σκαλί που, αν το ανέβει κάποιος, έχει πάρει κάτι πραγματικό από το προϊόν.
// Οτιδήποτε δεν είναι σκαλί δεν μπαίνει εδώ: ένα ταμπλό γεμάτο θόρυβο δεν
// διαβάζεται.
//
// ΚΑΙ ΤΑ ΣΚΑΛΙΑ ΤΗΣ ΥΠΟΔΟΧΗΣ (19/10/2026· το «Αργότερα» έφυγε με την υποδοχή
// στις 29/11/2026). Ανάμεσα στο `signed_up` και στο
// `property_added` δεν καταγραφόταν τίποτα: τέσσερις κάρτες καλωσορίσματος και
// ένας οδηγός πέντε βημάτων. Οι νέοι χρήστες χωρίς ακίνητο είχαν όλοι
// `welcomed=true` και κανείς δεν ήξερε αν έφυγαν με «Αργότερα» στην πρώτη
// κάρτα ή κλείνοντας τον οδηγό στο δεύτερο βήμα. Μια εβδομάδα με μηδέν
// ενεργοποίηση έλεγε μόνο «μηδέν». Τα τέσσερα λένε πού σταμάτησαν, με
// αριθμό κάρτας ή βήματος και μια σταθερή λέξη για την αφετηρία
// (`onboardingProps`).
//
// ΚΑΙ ΤΙ ΔΕΝ ΚΑΤΑΓΡΑΦΕΤΑΙ ΠΟΤΕ. Κανένα ποσό, κανένα όνομα, καμία διεύθυνση,
// κανένα ΑΦΜ, κανένα αναγνωριστικό ακινήτου. Το `props` κρατά ΜΟΝΟ αριθμούς
// και σταθερές λέξεις (πακέτο, πλήθος, πηγή). Ο κανόνας δεν είναι ευγένεια:
// ό,τι δεν αποθηκεύεται δεν διαρρέει και δεν ζητείται πίσω.
// ═══════════════════════════════════════════════════════════════════════════

import type { createClient } from '@/lib/supabase/client';
import { captureError } from '@/lib/observability/report';
import { toolSource } from '@/lib/tools/toolSources';
type SupaClient = ReturnType<typeof createClient>;

/**
 * Τα σκαλιά, με τη σειρά που τα ανεβαίνει κανείς.
 *
 * Το ίδιο κείμενο περνά τον έλεγχο ονόματος της `log_event` στη βάση
 * (πεζά, αριθμοί, κάτω παύλα, τρεις ως σαράντα οκτώ χαρακτήρες).
 */
export const PRODUCT_EVENTS = {
  /** Πάτησε το κουμπί εγγραφής. Η κορυφή του χωνιού μέσα στην εφαρμογή. */
  signed_up: 'signed_up',
  /**
   * Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ ΣΕ ΤΡΕΙΣ ΟΘΟΝΕΣ (E9Onboard.tsx, 10/12/2026). Ο λογαριασμός
   * είναι το `signed_up`· από εκεί: φάνηκε η πρώτη οθόνη, διαβάστηκε το Ε9
   * (φορτίο: πόσα ακίνητα), φάνηκε η πρώτη ματιά (`firstValueProps`: πόσα
   * δευτερόλεπτα από την πρώτη οθόνη, πόσα ακίνητα, από Ε9 ή διεύθυνση).
   */
  onboarding_started: 'onboarding_started',
  /**
   * Ο λογαριασμός έφτασε στον πίνακα από το «Ξεκίνα» ενός δημόσιου υπολογιστή
   * (lib/tools/toolCarry.ts, 26/12/2026). Απαντά στο «ποιος υπολογιστής φέρνει
   * εγγραφές», που το ανώνυμο χωνί της εγγραφής δεν ξέρει: εκεί γράφεται μόνο
   * «calculator». Φορτίο: `toolArrivedProps`, μόνο λέξεις καταλόγου.
   */
  tool_arrived: 'tool_arrived',
  e9_parsed: 'e9_parsed',
  /** Άνοιξε ο οδηγός νέου ακινήτου· `from` από πού (`WIZARD_FROM`). */
  wizard_opened: 'wizard_opened',
  /** Έκλεισε ο οδηγός χωρίς αποθήκευση· `step` το βήμα (1 έως 4· ως τις 20/10/2026 ήταν πέντε, με τις «Επαφές» στο 4). */
  wizard_closed: 'wizard_closed',
  /** Άνοιξε η σάρωση εγγράφου. */
  scan_opened: 'scan_opened',
  /**
   * Δημιουργήθηκε το πρώτο ακίνητο. Εδώ αρχίζει η αξία. Ο οδηγός το στέλνει
   * κάθε φορά που τα ακίνητα γίνονται ένα (και μετά από διαγραφή), οπότε ένας
   * λογαριασμός μπορεί να έχει πολλές γραμμές. Τα χωνιά ρωτούν «υπάρχει» και
   * μετρούν λογαριασμούς: το σκαλί μετρά μία φορά ανά λογαριασμό (20261214120000).
   */
  property_added: 'property_added',
  /** Δεύτερο ακίνητο. Το πιο δυνατό σημάδι ότι κάποιος έμεινε. */
  second_property_added: 'second_property_added',
  /** Είδε την πρώτη ματιά: ΕΝΦΙΑ, προθεσμία, πρώτα βήματα. Ο χρόνος ως την αξία. */
  first_value_seen: 'first_value_seen',
  /** Πρώτη δαπάνη, με το χέρι ή από σάρωση. */
  expense_added: 'expense_added',
  /** Πρώτο ενοίκιο καταχωρημένο. */
  rent_recorded: 'rent_recorded',
  /**
   * Είδε τους επόμενους 12 μήνες (lib/home/forecast12.ts) στην Επισκόπηση. Μία
   * φορά ανά ακίνητο και άνοιγμα της οθόνης, όταν η κάρτα μπει στο οπτικό
   * πεδίο. Ρωτά αν η πρόβλεψη ξαναφέρνει τον χρήστη: πόσοι την ανοίγουν δύο
   * φορές σε τριάντα ημέρες. Φορτίο: `forecastProps`, τίποτε άλλο.
   */
  forecast_viewed: 'forecast_viewed',
  /** Εβγαλε αναφορά, δηλαδή πήρε κάτι που δίνεται σε τρίτον. */
  report_generated: 'report_generated',
  /** Ρώτησε τη βοηθό. Δείχνει ότι εμπιστεύτηκε το προϊόν με ερώτηση. */
  assistant_asked: 'assistant_asked',
  /**
   * Σημείωσε μια προθεσμία ως πληρωμένη: «Πλήρωσα» από την υπενθύμιση (το
   * γράφει ο διακομιστής, lib/reminders/payRedeem.ts) ή από το Ημερολόγιο.
   * Το τελευταίο σκαλί του χωνιού: η υπενθύμιση έφτασε και έπιασε τόπο.
   * Φορτίο: `paidProps`, μόνο η λέξη της αφετηρίας.
   */
  paid_marked: 'paid_marked',
  /**
   * Η χρονιά του ιδιοκτήτη έγινε «έτοιμη για τον λογιστή»
   * (lib/accounting/yearReady.ts). Ο βόρειος αστέρας: πόσοι ιδιοκτήτες φτάνουν
   * εδώ. Μία φορά ανά χρονιά και περιηγητή. Φορτίο: `yearReadyProps`.
   */
  year_ready: 'year_ready',
  /**
   * Πήρε το αρχείο για τον λογιστή, στη μορφή που διάλεξε ο λογιστής
   * (lib/accounting/exportFormats.ts). Φορτίο: `exportSentProps`.
   */
  export_sent: 'export_sent',
  /**
   * Κατέβασε το προσυμπληρωμένο Ε2 (app/api/e2/export). Το γράφει ο
   * διακομιστής, μόνο όταν φτιάχτηκε αρχείο. ΜΙΑ φορά ανά λογαριασμό, όπως το
   * `signed_up`: το φυλά μοναδικό ευρετήριο της βάσης
   * και το `on conflict do nothing` της `log_event`, όχι ο περιηγητής (άλλη
   * συσκευή, καθαρισμένη αποθήκευση). Είναι το σκαλί «πρώτη εξαγωγή Ε2» του χωνιού της
   * αξίας (metrics_value_funnel, 20261214120000). Φορτίο: `e2ExportedProps`.
   */
  e2_exported: 'e2_exported',
  /**
   * Ανοιξε το ταμείο: ο έμπορος έδωσε διεύθυνση πληρωμής
   * (app/api/billing/checkout). Το γράφει ο διακομιστής, όχι ο περιηγητής.
   * Φορτίο: πακέτο και κύκλος. Το σκαλί πριν από τη δοκιμή και την πληρωμή,
   * που τα γράφει ο webhook (metrics_admin, 20261221120000).
   */
  checkout_started: 'checkout_started',
  /** Ξεκίνησε δοκιμή. */
  trial_started: 'trial_started',
  /** Πλήρωσε. Το μόνο γεγονός που μετρά στο τέλος. */
  subscription_started: 'subscription_started',
} as const;

export type ProductEvent = typeof PRODUCT_EVENTS[keyof typeof PRODUCT_EVENTS];

/** Μετρήσιμα χαρακτηριστικά. Ποτέ προσωπικά δεδομένα, ποτέ ποσά. */
export type EventProps = Record<string, string | number | boolean>;

/**
 * Οι αφετηρίες του οδηγού: άδειος πίνακας, σάρωση χωρίς ακίνητο, κάθε άλλο
 * σημείο. Η «welcome» έφυγε με την υποδοχή (29/11/2026): η κενή οθόνη είναι
 * πια το καλωσόρισμα και μετρά ως «empty».
 */
export const WIZARD_FROM = ['empty', 'scan', 'other'] as const;
export type WizardFrom = typeof WIZARD_FROM[number];

/** Τα σκαλιά της υποδοχής με τα χαρακτηριστικά τους. Τίποτα άλλο δεν περνά. */
export type OnboardingStep =
  | { event: typeof PRODUCT_EVENTS.wizard_opened; from: WizardFrom }
  | { event: typeof PRODUCT_EVENTS.wizard_closed; step: number }
  | { event: typeof PRODUCT_EVENTS.scan_opened };

/** Τι κουβάλησε ο υπολογιστής στον λογαριασμό: τα πεδία του ΕΝΦΙΑ, το ενοίκιο ή τίποτα. */
export const TOOL_CARRIED = ['enfia', 'rent', 'none'] as const;

/**
 * Το φορτίο του `tool_arrived`: η λέξη του υπολογιστή (κλειστός κατάλογος,
 * lib/tools/toolCarry.ts), τι κουβάλησε και αν ο λογαριασμός δεν είχε ακόμη
 * ακίνητο. Κανένα ποσό: το ενοίκιο και τα τετραγωνικά δεν γράφονται ποτέ εδώ.
 */
export function toolArrivedProps(p: { tool: string; carried: typeof TOOL_CARRIED[number]; first: boolean }): EventProps {
  return {
    tool: toolSource(p.tool) ?? 'other',
    carried: (TOOL_CARRIED as readonly string[]).includes(p.carried) ? p.carried : 'none',
    first: p.first === true,
  };
}

/** Από πού ήρθε η πρώτη ματιά: από το Ε9, από μία διεύθυνση, από λογαριασμό ή από μισθωτήριο. */
export const FIRST_VALUE_PATHS = ['e9', 'address', 'bill', 'lease'] as const;

/**
 * Το φορτίο του `first_value_seen`: ΜΟΝΟ ακέραια δευτερόλεπτα (0 ως 3.600, αλλιώς
 * 0), πόσα ακίνητα και μία λέξη του `FIRST_VALUE_PATHS`. Κανένα ποσό.
 */
export function firstValueProps(p: { seconds: number; properties: number; path: typeof FIRST_VALUE_PATHS[number] }): EventProps {
  const s = Math.round(Number(p.seconds));
  return {
    seconds: Number.isFinite(s) && s >= 0 && s <= 3600 ? s : 0,
    properties: ordinal(p.properties),
    path: (FIRST_VALUE_PATHS as readonly string[]).includes(p.path) ? p.path : 'e9',
  };
}

/** Οι καταστάσεις της κάρτας των 12 μηνών: χωρίς τίποτα ή με γραμμές. */
export const FORECAST_STATES = ['empty', 'filled'] as const;
export type ForecastState = typeof FORECAST_STATES[number];

/** Θετικός ακέραιος ως 99· οτιδήποτε άλλο γίνεται 0. Δεν χωρά κείμενο. */
const ordinal = (n: unknown): number => {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) && v > 0 && v < 100 ? v : 0;
};

/**
 * Τα χαρακτηριστικά ενός σκαλιού της υποδοχής: μόνο αριθμοί και λέξεις του
 * `WIZARD_FROM`. Ο τύπος το λέει ήδη· η συνάρτηση το εγγυάται και όταν ο καλών
 * περάσει κάτι άλλο με `as`, γιατί ό,τι γραφτεί στη βάση δεν ξεγράφεται.
 */
export function onboardingProps(s: OnboardingStep): EventProps {
  switch (s.event) {
    case 'wizard_opened': return { from: (WIZARD_FROM as readonly string[]).includes(s.from) ? s.from : 'other' };
    case 'wizard_closed': return { step: ordinal(s.step) };
    default: return {};
  }
}

/**
 * Το φορτίο του `forecast_viewed`: ΜΟΝΟ πόσοι μήνες έχουν γραμμή (0 ως 12),
 * πόσα «κενό;» ή «λείπει» (0 ως 99) και μία λέξη του `FORECAST_STATES`. Κανένα
 * ποσό, κανένας μήνας με όνομα: ο πιο σφιχτός μήνας του χρήστη δεν είναι
 * μέτρηση προϊόντος, είναι δική του υπόθεση.
 */
export function forecastProps(p: { months: number; gaps: number; state: ForecastState }): EventProps {
  const months = ordinal(p.months);
  return {
    months: months <= 12 ? months : 0,
    gaps: ordinal(p.gaps),
    state: (FORECAST_STATES as readonly string[]).includes(p.state) ? p.state : 'empty',
  };
}

/** Από πού πατήθηκε το «Πλήρωσα»: από την υπενθύμιση ή μέσα από την εφαρμογή. */
export const PAID_VIA = ['reminder', 'app'] as const;
export type PaidVia = typeof PAID_VIA[number];

/** Το φορτίο του `paid_marked`: μόνο μία λέξη του `PAID_VIA`. Κανένα ποσό, καμία προθεσμία. */
export function paidProps(via: PaidVia): EventProps {
  return { via: (PAID_VIA as readonly string[]).includes(via) ? via : 'app' };
}

/** Το φορτίο του `year_ready`: η χρονιά και πόσα ακίνητα. Κανένα όνομα, κανένα ποσό. */
export function yearReadyProps(p: { year: number; properties: number }): EventProps {
  const y = Math.floor(Number(p.year));
  return { year: Number.isFinite(y) && y >= 2000 && y <= 2100 ? y : 0, properties: ordinal(p.properties) };
}

/** Οι μορφές του αρχείου του λογιστή που περνούν ως λέξη (lib/accounting/exportFormats.ts). */
export const EXPORT_FORMAT_WORDS = ['pylon_kiniseis', 'neutral_csv'] as const;

/**
 * Το φορτίο του `export_sent`: η μορφή ως σταθερή λέξη, αν τη διάλεξε λογιστής
 * και αν η χρονιά ήταν έτοιμη τη στιγμή της λήψης.
 */
export function exportSentProps(p: { format: string; byAccountant: boolean; ready: boolean }): EventProps {
  return {
    format: (EXPORT_FORMAT_WORDS as readonly string[]).includes(p.format) ? p.format : 'other',
    by_accountant: p.byAccountant === true,
    ready: p.ready === true,
  };
}

/** Το φορτίο του `e2_exported`: μόνο πόσα ακίνητα είχε το αρχείο. Καμία χρονιά, κανένα ποσό. */
export function e2ExportedProps(p: { properties: number }): EventProps {
  return { properties: ordinal(p.properties) };
}

/** Καταγράφει ένα σκαλί της υποδοχής. Όπως η `track`: δεν πετάει, καλείται με `void`. */
export function trackOnboarding(supabase: SupaClient, s: OnboardingStep): Promise<void> {
  return track(supabase, s.event, onboardingProps(s));
}

/**
 * Καταγράφει ένα σκαλί. ΠΟΤΕ δεν πετάει και ΠΟΤΕ δεν μπλοκάρει την πράξη: η
 * μέτρηση είναι δευτερεύουσα και δεν επιτρέπεται να χαλάσει την πράξη που
 * μετρά. Ο πελάτης την καλεί με `void`. Η υπόσχεση τελειώνει όταν φύγει και η
 * αναφορά σφάλματος, ώστε ο διακομιστής που την περιμένει να μην τη χάνει.
 *
 * Σφάλμα που ΕΠΙΣΤΡΕΦΕΙ η βάση (λείπει η συνάρτηση, αφαιρέθηκε το δικαίωμα,
 * απορρίφθηκε το όνομα) αναφέρεται στο captureError, δεν πετιέται. Ως τώρα
 * χανόταν: το supabase δεν πετάει, επιστρέφει `{ error }` που κανείς δεν
 * διάβαζε. Αναφέρεται μόνο με κωδικό: η αποτυχία δικτύου έρχεται χωρίς κωδικό
 * και θα γέμιζε την αναφορά από κάθε ασταθή σύνδεση. Ποτέ το φορτίο, ποτέ το
 * μήνυμα του σφάλματος: μόνο όνομα γεγονότος και κωδικός.
 *
 * Ο χρήστης ΔΕΝ περνιέται ως παράμετρος. Τον ορίζει η βάση από το `auth.uid()`,
 * ώστε κανείς να μη γράφει γεγονότα στο όνομα άλλου.
 */
export async function track(
  supabase: SupaClient, event: ProductEvent, props: EventProps = {},
): Promise<void> {
  try {
    const res = await supabase.rpc('log_event', { p_event: event, p_props: props });
    const code = res?.error?.code;
    // ΠΕΡΙΜΕΝΕΙ ΤΗΝ ΑΝΑΦΟΡΑ. Στον διακομιστή (app/auth/callback) μια συνάρτηση
    // που απαντά πριν φύγει ο φάκελος τον χάνει. Το captureError δεν
    // απορρίπτεται ποτέ και οι κλήσεις του πελάτη είναι `void track(...)`.
    if (code) await captureError(new Error(`log_event ${event}: ${code}`), { event, code });
  } catch { /* σιωπηλά, όπως και το logActivity */ }
}
