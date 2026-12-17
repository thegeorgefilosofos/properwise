// ═══════════════════════════════════════════════════════════════════════════
// Η ΘΥΡΑ ΤΟΥ ΕΜΠΟΡΟΥ: ΜΙΑ ΔΙΕΠΑΦΗ, ΠΟΛΛΕΣ ΥΛΟΠΟΙΗΣΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΓΡΑΦΤΗΚΕ ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΑΡΧΙΤΕΚΤΟΝΙΚΗ ΓΙΑ ΤΗΝ ΑΡΧΙΤΕΚΤΟΝΙΚΗ. Η
// επαλήθευση ταυτότητας στον έναν έμπορο απορρίφθηκε. Χωρίς αυτήν δεν
// ενεργοποιείται κατάστημα και δεν εισπράττεται ευρώ, δηλαδή ολόκληρο το
// προϊόν είναι μπλοκαρισμένο από μια απόφαση τρίτου που δεν ελέγχουμε.
//
// ΤΙ ΜΕΤΡΗΘΗΚΕ ΠΡΙΝ ΓΡΑΦΤΕΙ. Επτά αρχεία εισήγαγαν κατευθείαν τα «lemon*»:
// τέσσερις διαδρομές API, ένα component και δύο νομικά κείμενα. Οι στήλες της
// βάσης όμως λέγονταν ΗΔΗ «mor_*» (merchant of record) και όχι «lemon_*»,
// ενώ το όνομα του εμπόρου ζούσε ήδη σε ένα σημείο. Δηλαδή η απόφαση «ο έμπορος
// είναι αντικαταστάσιμος» είχε παρθεί στη βάση και δεν είχε φτάσει στον κώδικα.
//
// ΤΙ ΕΙΝΑΙ ΕΙΔΙΚΟ ΑΝΑ ΕΜΠΟΡΟ ΚΑΙ ΤΙ ΟΧΙ. Οι κανόνες —ποιος δικαιούται τι, πότε
// είναι αναβάθμιση, τι σημαίνει «σε δοκιμή»— είναι ΔΙΚΟΙ ΜΑΣ και μένουν όπου
// είναι. Πίσω από τη θύρα μπαίνει μόνο ό,τι αλλάζει με τον πάροχο:
//
//     το σχήμα HTTP        το ταμείο, η συνδρομή, η πύλη πελάτη
//     η υπογραφή           πώς αποδεικνύεται ότι το γεγονός είναι δικό του
//     τα ονόματα γεγονότων ποιο γεγονός κουβαλά συνδρομή
//     ο χάρτης παραλλαγών  πώς λέγεται στον πάροχο το «Ιδιοκτήτης, ετήσια»
//
// ΚΑΙ Ο ΚΑΛΩΝ ΔΕΝ ΒΛΕΠΕΙ ΠΟΤΕ ΠΑΡΑΛΛΑΓΗ. Η διαδρομή ζητά «Ιδιοκτήτης+,
// ετήσια» και παίρνει διεύθυνση ταμείου· ο webhook παίρνει πακέτο, όχι
// αναγνωριστικό που πρέπει να ψάξει σε χάρτη. Οσο το αναγνωριστικό ταξίδευε
// έξω από τη θύρα, ο επόμενος πάροχος θα άλλαζε και τις διαδρομές.
// ═══════════════════════════════════════════════════════════════════════════
import type { PlanId, BillingCycle } from '../plans';
import type { BillingEnv } from '../types';

export type { BillingEnv };
import type { MorStatus, MorSubscription, VariantPlan } from '../subscription';

export type { MorStatus, MorSubscription, VariantPlan };

/** Ο αγοραστής, όπως τον ξέρει η εφαρμογή μας. */
export interface Buyer {
  /** Ο λογαριασμός μας. Χωρίς αυτόν η πληρωμή δεν προσγειώνεται πουθενά. */
  userId: string;
  email?: string | null;
  name?: string | null;
}

/** Τι ζητά η εφαρμογή από τον έμπορο, χωρίς μια λέξη δική του. */
export interface CheckoutOrder {
  buyer: Buyer;
  plan: PlanId;
  cycle: BillingCycle;
  /** Πού γυρίζει ο πελάτης μετά την πληρωμή. */
  redirectUrl: string;
  /** Η δοκιμή είναι μία ανά ΛΟΓΑΡΙΑΣΜΟ, όχι μία ανά συνδρομή. */
  skipTrial: boolean;
  discountCode?: string;
  /** Πότε λήγει ο σύνδεσμος, σε ISO. */
  expiresAt?: string;
  testMode?: boolean;
}

/** Τι ζητά η εφαρμογή όταν ο πελάτης αλλάζει πακέτο. */
export interface ChangeOrder {
  subscriptionId: string;
  plan: PlanId;
  cycle: BillingCycle;
  kind: 'upgrade' | 'downgrade' | 'same';
  /** Τρέχει δοκιμή τώρα; Τότε δεν χρεώνεται τίποτα σήμερα. */
  onTrial: boolean;
  /** Η λήξη της δοκιμής, ώστε να μη μετακινηθεί από την αλλαγή. */
  trialEndsAt?: string | null;
}

/** Η κατάσταση μιας συνδρομής, όπως τη λέει ο έμπορος. */
export interface SubscriptionState {
  status: MorStatus | null;
  variantId: string | null;
  renewsAt: string | null;
  trialEndsAt: string | null;
}

export interface CheckoutResult { url: string | null; error: string }

/** Μία έκπτωση μίας χρήσης στην πρώτη πληρωμή ενός πακέτου. */
export interface DiscountRequest {
  plan: PlanId;
  cycle: BillingCycle;
  /** Ποσοστό, 1 έως 100. */
  percent: number;
  /** Ο λογαριασμός μας, για το όνομα της έκπτωσης στον πίνακα του εμπόρου. */
  buyerId: string;
  /** Πότε λήγει ο κωδικός, σε ISO. Τον ίδιο κωδικό τον ξαναδίνει η εφαρμογή ως τότε. */
  expiresAt: string;
}
export interface DiscountResult { code: string | null; error: string }
export interface PortalResult { url: string | null; error: string }
export interface ChangeResult { after: SubscriptionState | null; error: string }

/**
 * Ενα γεγονός χρήσης για τον μετρητή του εμπόρου (χρέωση ανά επιπλέον ακίνητο).
 *
 * ΟΥΔΕΤΕΡΑ ΟΝΟΜΑΤΑ. Ο έμπορος τα μεταφράζει στα δικά του μέσα στη θύρα· η
 * εφαρμογή δεν ξέρει αν το πεδίο λέγεται `customer_id` ή κάτι άλλο.
 */
export interface UsageEvent {
  /** Το όνομα που ακούει ο μετρητής (π.χ. `properties_snapshot`). */
  name: string;
  /** Ο πελάτης στον έμπορο (`billing_profiles.mor_customer_id`). */
  customerId: string;
  /** Κλειδί ταυτοδυναμίας: το ίδιο αναγνωριστικό δεύτερη φορά δεν μετρά. */
  eventId: string;
  /** Πότε ίσχυε η μέτρηση, σε ISO. */
  timestamp: string;
  /** Τα πεδία που διαβάζει ο μετρητής, μαζί με τη συνδρομή που αφορά. */
  properties: Record<string, string | number>;
}

/** Τι απάντησε ο έμπορος σε ένα πακέτο γεγονότων χρήσης. */
/** Η απάντηση του ελέγχου του μετρητή (διαγνωστικά διαχειριστή). */
export interface UsageProbe {
  verdict: 'ok' | 'no-meter' | 'customer-unknown' | 'unauthorized' | 'error';
  /** Πόσοι ενεργοί μετρητές θα μετρούσαν το γεγονός. */
  meters: number;
  detail: string;
}

export interface UsageResult {
  /** Πόσα δέχτηκε. Μηδέν σε σφάλμα: ο έμπορος δέχεται όλα ή κανένα. */
  accepted: number;
  /** Κωδικοί προειδοποίησης (π.χ. «κανένας μετρητής δεν ακούει αυτό το όνομα»). */
  warnings: string[];
  error: string;
}

/**
 * Ενα γεγονός συνδρομής, μεταφρασμένο στη γλώσσα μας.
 *
 * Το `plan` έρχεται ΛΥΜΕΝΟ: `null` σημαίνει «παραλλαγή εκτός χάρτη», δηλαδή
 * ρύθμιση που λείπει, όχι πακέτο που δεν υπάρχει.
 */
export interface MerchantEvent {
  /** Το όνομα του γεγονότος, για τα αρχεία καταγραφής. */
  name: string;
  sub: MorSubscription;
  plan: VariantPlan | null;
  /** Πότε συνέβη, για να μη γράψει καθυστερημένο πάνω από νεότερο. */
  occurredAt: string | null;
  /**
   * Το γεγονός λέει ότι ΜΟΛΙΣ ΠΕΡΑΣΕ ΧΡΕΩΣΗ (ανανέωση ή πρώτη πληρωμή). Μόνο
   * τέτοιο γεγονός ξανανοίγει συνδρομή που έκλεισε από επιστροφή χρημάτων:
   * μια σκέτη ενημέρωση «active» δεν σημαίνει ότι πληρώθηκε κάτι.
   */
  paid: boolean;
}

/**
 * Το αποτέλεσμα της ανάγνωσης ενός γεγονότος.
 *
 * ΤΡΕΙΣ ΠΕΡΙΠΤΩΣΕΙΣ ΚΑΙ ΟΧΙ ΔΥΟ, γιατί ο καλών πρέπει να απαντήσει διαφορετικά:
 *   · `ours: false`  — παραγγελία ή παραστατικό. Φυσιολογικό, απαντά 200.
 *   · `ours: true`   — γεγονός συνδρομής που δεν διαβάστηκε. Πρέπει να φανεί
 *                      στον πίνακα του εμπόρου, απαντά 422 ώστε να ξαναέρθει.
 *   · `config: true` — δική ΜΑΣ ρύθμιση σπασμένη. Απαντά 500: το να ζητάς από
 *                      τον έμπορο να ξαναστείλει δεν διορθώνει μεταβλητή.
 */
export type ReadEvent =
  | { ok: true; event: MerchantEvent }
  | { ok: false; reason: string; ours: boolean; config?: boolean };

/**
 * Επιστροφή χρημάτων ή αμφισβήτηση, μεταφρασμένη στη γλώσσα μας.
 *
 * ΜΟΝΟ ΤΟ ΑΝΑΓΝΩΡΙΣΤΙΚΟ ΤΗΣ ΣΥΝΔΡΟΜΗΣ, ΟΧΙ ΛΟΓΑΡΙΑΣΜΟΣ. Ο webhook κλείνει
 * πρόσβαση μόνο όταν η συνδρομή είναι ΑΥΤΗ που έχει ήδη καταγράψει για έναν
 * λογαριασμό· ένα `metadata.user_id` μέσα σε σχήμα που δεν έχει δοκιμαστεί με
 * αληθινή επιστροφή δεν αρκεί για να κοπεί πελάτης.
 */
export interface Revocation {
  kind: 'refund' | 'dispute';
  /** `null` όταν το γεγονός δεν φέρνει συνδρομή (π.χ. μεμονωμένη αγορά). */
  subscriptionId: string | null;
  /** Η συναλλαγή που επιστράφηκε ή αμφισβητήθηκε. `null` όταν λείπει. */
  transactionId: string | null;
  /** Το αναγνωριστικό της επιστροφής ή της αμφισβήτησης, ώστε να μη μετρήσει δύο φορές. */
  reference: string | null;
  /** Πότε συνέβη, σε ISO. */
  occurredAt: string | null;
  /**
   * ΕΙΝΑΙ ΟΛΟΚΛΗΡΗ; Μόνο το `yes` κλείνει πρόσβαση (έλεγχος του PR 558, M1):
   *
   *   `yes`      το ποσό ισούται με όσα πλήρωσε ο πελάτης, στο ίδιο νόμισμα·
   *   `partial`  μικρότερο ποσό·
   *   `basis`    άλλο νόμισμα, ή ποσό σε άλλη βάση (π.χ. το καθαρό απέναντι
   *              στο μικτό που πληρώθηκε)·
   *   `missing`  λείπει κάποιο από τα ποσά ή τα νομίσματα.
   *
   * Το «συνήθως επιστρέφεται όλη η πληρωμή» δεν αρκεί για να κοπεί πελάτης.
   */
  whole: 'yes' | 'partial' | 'basis' | 'missing';
}

/**
 * Γιατί δεν ανοίγει το ταμείο, κομμάτι κομμάτι, ΧΩΡΙΣ ΚΑΜΙΑ ΤΙΜΗ.
 *
 * Το `configError` λέει μόνο το πρώτο εμπόδιο, με λέξεις· κάποτε και με
 * αποσπάσματα της ίδιας της μεταβλητής. Η διάγνωση τα λέει όλα μαζί, με
 * κωδικούς: ο διαχειριστής βλέπει τι να διορθώσει χωρίς να εκτεθεί κλειδί,
 * μυστικό ή αναγνωριστικό προϊόντος (έλεγχος ετοιμότητας πληρωμών
 * 12/11/2026, «Λείπει (κώδικας)» 5).
 */
export interface ConfigDiagnosis {
  /** Το ίδιο με `configError(env) === ''`. */
  ok: boolean;
  /** Υπάρχει κλειδί και τι είδους. */
  key: 'missing' | 'live' | 'test';
  /** Ο παλιός διακόπτης δοκιμής λέει «δοκιμή» με ζωντανό κλειδί. */
  testModeConflict: boolean;
  /** Δοκιμαστικό κλειδί στην παραγωγή της Vercel. */
  testKeyInProduction: boolean;
  /** Ο χάρτης προϊόντων. */
  products: 'missing' | 'unreadable' | 'incomplete' | 'complete';
  /** Πόσες γραμμές του χάρτη δεν διαβάστηκαν. Πλήθος, όχι περιεχόμενο. */
  badEntries: number;
  /** Τα ζεύγη πακέτου και κύκλου χωρίς προϊόν, π.χ. «agency:annual». */
  missingPairs: string[];
  /** Υπάρχει μυστικό υπογραφής webhook. Δεν κλείνει το ταμείο, κλείνει τα γεγονότα. */
  webhookSecret: boolean;
  /** Τρέχει στην παραγωγή της Vercel. */
  production: boolean;
}

// ΤΟ ΑΝΑΓΝΩΡΙΣΤΙΚΟ ΤΟΥ ΕΜΠΟΡΟΥ ΔΕΝ ΟΡΙΖΕΤΑΙ ΕΔΩ. Ορίζεται μαζί με το εμπορικό
// του όνομα, στο lib/legal/merchant.ts, γιατί τα νομικά κείμενα χρειάζονται
// ΜΟΝΟ το όνομα και δεν επιτρέπεται να φορτώνουν τις υλοποιήσεις των θυρών.
export type { MerchantId, MorSeller } from '@/lib/legal/merchant';
import type { MerchantId, MorSeller } from '@/lib/legal/merchant';

/**
 * Η θύρα. Καμία μέθοδος δεν δέχεται ή επιστρέφει έννοια του παρόχου.
 *
 * Το `env` περνιέται ρητά αντί να διαβάζεται μέσα: έτσι οι σουίτες δοκιμάζουν
 * κάθε συνδυασμό ρύθμισης χωρίς να πειράξουν το περιβάλλον της διεργασίας.
 */
export interface MerchantPort {
  /** Το κλειδί στις μεταβλητές και στα αρχεία καταγραφής. */
  readonly id: MerchantId;
  /** Το όνομα που διαβάζει ο πελάτης και τα νομικά κείμενα. */
  readonly name: string;
  /** Ο δημόσιος ιστότοπος του εμπόρου, για τον σύνδεσμο του σήματος ασφαλούς πληρωμής. */
  readonly site: string;
  /** Το σήμα του εμπόρου ως διαδρομή SVG χωρίς χρώμα, για το σήμα ασφαλούς πληρωμής. */
  readonly logo?: { readonly viewBox: string; readonly d: string };
  /**
   * Ο πωλητής της συνδρομής, όταν ο έμπορος είναι merchant of record: πουλά
   * στο δικό του όνομα, εκδίδει την απόδειξη, αποδίδει τον ΦΠΑ και εκτελεί τις
   * επιστροφές. Χωρίς αυτό, πωλητής είναι ο φορέας και το ταμείο θέλει την
   * πλήρη ταυτότητά του (lib/legal/checkout.ts).
   */
  readonly sellerOfRecord?: MorSeller | null;
  /** Ολα ρυθμισμένα για ΠΩΛΗΣΗ; Οσο είναι `false`, το ταμείο δεν ανοίγει. */
  isLive(env: BillingEnv): boolean;
  /**
   * Μπορούμε να ΜΙΛΗΣΟΥΜΕ στον έμπορο; Λιγότερο από το `isLive`.
   *
   * Η ΔΙΑΦΟΡΑ ΕΙΝΑΙ ΠΡΑΓΜΑΤΙΚΗ ΚΑΙ ΤΗ ΧΑΛΑΣΑ ΜΙΑ ΦΟΡΑ. Η πύλη πελάτη, όπου ο
   * συνδρομητής αλλάζει κάρτα και βλέπει τα παραστατικά του, χρειάζεται ΜΟΝΟ
   * το κλειδί: η συνδρομή υπάρχει ήδη. Το `isLive` απαιτεί επιπλέον χάρτη
   * παραλλαγών, δηλαδή ρύθμιση ΠΩΛΗΣΗΣ. Ενώνοντάς τα, ένας υπάρχων
   * συνδρομητής θα έχανε την πρόσβαση στα παραστατικά του επειδή λείπει μια
   * μεταβλητή που αφορά νέες αγορές.
   */
  canTalk(env: BillingEnv): boolean;
  /** Τι λείπει, με ονόματα μεταβλητών. Κενό όταν δεν λείπει τίποτα. */
  configError(env: BillingEnv): string;
  openCheckout(order: CheckoutOrder, env: BillingEnv, fetcher?: typeof fetch): Promise<CheckoutResult>;
  portalUrl(subscriptionId: string, env: BillingEnv, fetcher?: typeof fetch): Promise<PortalResult>;
  subscriptionState(subscriptionId: string, env: BillingEnv, fetcher?: typeof fetch): Promise<ChangeResult>;
  changePlan(order: ChangeOrder, env: BillingEnv, fetcher?: typeof fetch): Promise<ChangeResult>;
  cancel(subscriptionId: string, env: BillingEnv, fetcher?: typeof fetch): Promise<ChangeResult>;
  /**
   * Στέλνει γεγονότα χρήσης στον μετρητή του εμπόρου (έως 100 τη φορά).
   * Δεν πετά ποτέ: κάθε αποτυχία γυρίζει ως `error`, γιατί η αναφορά δεν
   * επιτρέπεται να σταματήσει την ενέργεια του χρήστη που την προκάλεσε.
   */
  reportUsage(events: readonly UsageEvent[], env: BillingEnv, fetcher?: typeof fetch): Promise<UsageResult>;
  /**
   * Κωδικός έκπτωσης μίας χρήσης για την ΠΡΩΤΗ πληρωμή ενός πακέτου (η έκπτωση
   * του φίλου της πρόσκλησης, lib/referral/friendDiscount.ts). Προαιρετικό:
   * έμπορος χωρίς αυτό δεν δίνει έκπτωση και το ταμείο δεν ανοίγει χωρίς αυτήν
   * για όποιον τη δικαιούται (app/api/billing/checkout/flow.ts).
   */
  oneTimeDiscount?(req: DiscountRequest, env: BillingEnv, fetcher?: typeof fetch): Promise<DiscountResult>;
  /** Ελέγχει κλειδί και μετρητή χωρίς να αποθηκεύσει τίποτα (προαιρετικό: όποιος πάροχος δεν το έχει, δεν ελέγχεται). */
  probeUsage?(env: BillingEnv, eventName: string, customerId: string | null, fetcher?: typeof fetch): Promise<UsageProbe>;
  /** Χρειάζεται ακύρωση μια συνδρομή σε αυτή την κατάσταση; */
  needsCancelling(status: string | null): boolean;
  /**
   * Ποιο πακέτο αντιστοιχεί σε αυτή την κατάσταση, κατά τον έμπορο.
   *
   * `null` σημαίνει «παραλλαγή εκτός χάρτη»: ο καλών πέφτει στο δικό μας
   * προφίλ. Χωρίς αυτό, η διαδρομή αλλαγής πακέτου έπρεπε να διαβάσει η ίδια
   * τον χάρτη παραλλαγών, δηλαδή να ξέρει τι είναι παραλλαγή.
   */
  planOf(state: SubscriptionState, env: BillingEnv): VariantPlan | null;
  /**
   * Είναι η συνδρομή ήδη ακριβώς σε αυτό το πακέτο και κύκλο;
   *
   * Το δεύτερο πάτημα στο ίδιο πακέτο δεν είναι σφάλμα. Η σύγκριση γινόταν με
   * αναγνωριστικό παραλλαγής μέσα στη διαδρομή· τώρα τη λέει ο έμπορος.
   */
  isAt(state: SubscriptionState, plan: PlanId, cycle: BillingCycle, env: BillingEnv): boolean;
  /** Είναι το γεγονός όντως δικό του; Μόνη απόδειξη ταυτότητας του webhook. */
  verifyWebhook(rawBody: string, headers: Headers, env: BillingEnv): boolean;
  readEvent(payload: unknown, env: BillingEnv): ReadEvent;
  /** Επιστροφή χρημάτων ή αμφισβήτηση· `null` για κάθε άλλο γεγονός. */
  readRevocation(payload: unknown): Revocation | null;
  /** Η ρύθμιση πώλησης κομμάτι κομμάτι, χωρίς τιμές (για τον διαχειριστή). */
  diagnose(env: BillingEnv): ConfigDiagnosis;
}
