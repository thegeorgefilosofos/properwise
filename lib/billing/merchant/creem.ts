// ═══════════════════════════════════════════════════════════════════════════
// Η ΥΛΟΠΟΙΗΣΗ ΓΙΑ CREEM
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΔΕΥΤΕΡΟΣ ΕΜΠΟΡΟΣ. Ο πρώτος πάροχος έμεινε χωρίς έγκριση και ο δεύτερος
// αποκλείστηκε από τον ιδιοκτήτη. Χωρίς έμπορο δεν εισπράττεται ευρώ, δηλαδή
// ολόκληρο το προϊόν κρέμεται από απόφαση τρίτου. Η θύρα γράφτηκε ακριβώς γι'
// αυτό: ένας νέος πάροχος μπαίνει σε ΕΝΑ αρχείο.
//
// ΓΙΑΤΙ MERCHANT OF RECORD ΚΑΙ ΟΧΙ ΑΠΛΟΣ ΠΑΡΟΧΟΣ ΠΛΗΡΩΜΩΝ. Χωρίς εταιρεία με
// ΑΦΜ και έναρξη εργασιών δεν εκδίδεται τιμολόγιο και δεν αποδίδεται ΦΠΑ OSS
// για πελάτη άλλης χώρας της ΕΕ. Ο merchant of record πουλά στο ΔΙΚΟ ΤΟΥ όνομα
// και αναλαμβάνει και τα δύο. Κοστίζει περισσότερο· επιτρέπει πώληση σήμερα.
//
// ΤΙ ΕΠΑΛΗΘΕΥΤΗΚΕ ΑΠΟ ΤΗΝ ΕΠΙΣΗΜΗ ΠΡΟΔΙΑΓΡΑΦΗ (openapi.json του παρόχου, όχι
// από άρθρα σύγκρισης):
//
//     διακομιστές       https://api.creem.io · https://test-api.creem.io
//     ταυτοποίηση       κεφαλίδα «x-api-key»
//     ταμείο            POST /v1/checkouts            → checkout_url
//     πύλη πελάτη       POST /v1/customers/billing    → customer_portal_link
//     ανάγνωση          GET  /v1/subscriptions?subscription_id=…
//     αλλαγή πακέτου    POST /v1/subscriptions/{id}/upgrade
//     ακύρωση           POST /v1/subscriptions/{id}/cancel
//     έκπτωση           POST /v1/discounts             → { id, code, status }
//                       (docs.creem.io/features/discounts, 17/12/2026· στο ταμείο ως «discount_code»)
//     γεγονότα χρήσης   POST /v1/events/ingest        → 202 { accepted, event_ids, warnings? }
//                       (η προδιαγραφή μέσα από την επίσημη βιβλιοθήκη του, npm «creem» 2.4.0,
//                       που παράγεται από το ίδιο openapi.json· 1–100 γεγονότα ανά κλήση)
//     υπογραφή          κεφαλίδα «creem-signature», HMAC-SHA256 στο ωμό σώμα
//
// ΤΟ ΑΝΑΓΝΩΡΙΣΤΙΚΟ ΤΟΥ ΛΟΓΑΡΙΑΣΜΟΥ ΤΑΞΙΔΕΥΕΙ ΣΤΟ «metadata». Ο πάροχος το
// επιστρέφει αυτούσιο στη συνδρομή και σε κάθε γεγονός της, οπότε ο webhook
// ξέρει ποιον αφορά χωρίς να ψάξει με ηλεκτρονικό ταχυδρομείο — που θα ήταν
// λάθος, γιατί ο πελάτης μπορεί να πληρώσει με άλλο.
// ═══════════════════════════════════════════════════════════════════════════
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { MERCHANT_NAMES, MOR_SELLERS } from '@/lib/legal/merchant';
import { parseVariantMap, planOfVariant } from '../variantMap';
import type { MorStatus, MorSubscription } from '../subscription';
import { isMorStatus } from '../subscription';
import type {
  BillingEnv, MerchantPort, CheckoutOrder, ChangeOrder,
  CheckoutResult, PortalResult, ChangeResult, ReadEvent, SubscriptionState,
  Revocation, ConfigDiagnosis, UsageEvent, UsageResult, UsageProbe, DiscountResult,
} from './port';
import { PLANS, SOLD_PAID_PLANS, REPRICED_BY_A4, BILLING_CYCLES, type PlanId, type BillingCycle } from '../plans';
import { CREEM_LOGO } from './creemLogo';

// ── ΟΙ ΜΕΤΑΒΛΗΤΕΣ, ΟΝΟΜΑΤΙΣΜΕΝΕΣ ΜΙΑ ΦΟΡΑ ────────────────────────────────
export const CREEM_KEY_ENV = 'CREEM_API_KEY';
export const CREEM_PRODUCTS_ENV = 'CREEM_PRODUCTS';
export const CREEM_SECRET_ENV = 'CREEM_WEBHOOK_SECRET';
/**
 * Παλιός διακόπτης δοκιμαστικής λειτουργίας. Τον τρόπο τον ορίζει πλέον το
 * ίδιο το κλειδί· η μεταβλητή μένει μόνο ως έλεγχος συνέπειας.
 */
export const CREEM_TEST_ENV = 'CREEM_TEST_MODE';
/** Τα δοκιμαστικά κλειδιά του παρόχου ξεκινούν έτσι· τα ζωντανά όχι. */
export const CREEM_TEST_KEY_PREFIX = 'creem_test_';
export const SIGNATURE_HEADER = 'creem-signature';

const PROD_API = 'https://api.creem.io';
const TEST_API = 'https://test-api.creem.io';

const key = (env: BillingEnv): string => (env[CREEM_KEY_ENV] || '').trim();
// ── ΔΟΚΙΜΑΣΤΙΚΟ Ή ΖΩΝΤΑΝΟ: ΤΟ ΛΕΕΙ ΤΟ ΚΛΕΙΔΙ ────────────────────────────
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΔΙΟΡΘΩΝΕΙ (έλεγχος 27.09.2026, D4). Ο διακομιστής διαλεγόταν
// από το `CREEM_TEST_MODE`: κάθε μη κενή τιμή σήμαινε δοκιμή, ακόμη και το
// «false» ή το «0». Ζωντανό κλειδί με ξεχασμένη μεταβλητή έστελνε κάθε
// ταμείο στον δοκιμαστικό διακομιστή και έπαιρνε 502. Το ανάποδο ήταν
// χειρότερο: δοκιμαστικό κλειδί στην παραγωγή άφηνε όποιον ήθελε να
// «αγοράσει» οποιοδήποτε πακέτο με δοκιμαστική κάρτα.
//
// Τώρα ο διακομιστής βγαίνει από το πρόθεμα του κλειδιού, που δεν μπορεί να
// διαφωνεί με τον εαυτό του. Η μεταβλητή μένει μόνο ως έλεγχος: αν λέει
// «δοκιμή» ενώ το κλειδί είναι ζωντανό, η ρύθμιση λογίζεται σπασμένη.
const flagOn = (v: string | undefined): boolean => /^(1|true|yes|on)$/i.test((v || '').trim());
const isTest = (env: BillingEnv): boolean => key(env).startsWith(CREEM_TEST_KEY_PREFIX);
const base = (env: BillingEnv): string => (isTest(env) ? TEST_API : PROD_API);
/** Παραγωγή της Vercel: εκεί δεν πουλά ποτέ δοκιμαστικό κλειδί. */
const isProduction = (env: BillingEnv): boolean => (env.VERCEL_ENV || '').trim() === 'production';

const productMap = (env: BillingEnv) => parseVariantMap(env[CREEM_PRODUCTS_ENV], CREEM_PRODUCTS_ENV);

/** Το αναγνωριστικό προϊόντος για ένα πακέτο και κύκλο. Κενό όταν λείπει. */
/**
 * ΤΑ ΖΕΥΓΗ ΠΟΥ ΛΕΙΠΟΥΝ ΑΠΟ ΤΟΝ ΧΑΡΤΗ. Κάθε πληρωμένο πακέτο σε κάθε κύκλο
 * πρέπει να έχει προϊόν. Με ένα τυπογραφικό λάθος σε μία από τις οκτώ γραμμές
 * ο ιστότοπος έλεγε «ζωντανός» και το ένα πακέτο απαντούσε 502 στο ταμείο
 * (έλεγχος 27.09.2026, D5).
 */
function sellable(variantId: string, v: { plan: PlanId; cycle: BillingCycle }, amounts: Map<string, number>): boolean {
  const declared = amounts.get(variantId);
  const expected = v.cycle === 'annual' ? PLANS[v.plan].priceAnnual : PLANS[v.plan].priceMonthly;
  return declared === undefined ? !REPRICED_BY_A4.includes(v.plan) : Math.abs(declared - expected) <= 0.005;
}

function missingPairs(env: BillingEnv): string[] {
  const { map, amounts } = productMap(env);
  // ΕΓΚΥΡΟ ΖΕΥΓΟΣ: υπάρχει προϊόν και, αν το πακέτο άλλαξε τιμή (A4), το προϊόν
  // δηλώνει ΑΚΡΙΒΩΣ τη βασική τιμή του PLANS. Δηλωμένο ποσό που διαφωνεί
  // αποκλείεται για κάθε πακέτο· ελλιπές αποκλείεται μόνο για όσα άλλαξαν τιμή,
  // ώστε οι υπάρχουσες γραμμές των άλλων να μη σπάσουν το ταμείο.
  const valid = new Set<string>();
  for (const [variantId, v] of map) if (sellable(variantId, v, amounts)) valid.add(`${v.plan}:${v.cycle}`);
  const out: string[] = [];
  for (const plan of SOLD_PAID_PLANS) {
    for (const cycle of BILLING_CYCLES) if (!valid.has(`${plan}:${cycle}`)) out.push(`${plan}:${cycle}`);
  }
  return out;
}

function productFor(env: BillingEnv, plan: PlanId, cycle: BillingCycle): string {
  const { map, amounts } = productMap(env);
  for (const [id, v] of map) if (v.plan === plan && v.cycle === cycle && sellable(id, v, amounts)) return id;
  return '';
}

// ═══ Η ΑΝΤΙΣΤΟΙΧΙΣΗ ΚΑΤΑΣΤΑΣΕΩΝ ΚΑΙ ΓΙΑΤΙ ΔΕΝ ΕΙΝΑΙ ΤΑΥΤΟΤΙΚΗ ════════════
//
// Ο πάροχος ορίζει επτά καταστάσεις, η εφαρμογή επτά· ΔΕΝ είναι οι ίδιες.
// Δύο διαφορές που θα κόστιζαν πρόσβαση σε πληρωμένο συνδρομητή:
//
//   · «canceled» με ΕΝΑ λάμδα εκεί, «cancelled» με δύο εδώ. Σκέτη σύγκριση
//     συμβολοσειρών θα άφηνε την ακύρωση αδιάβαστη.
//   · «scheduled_cancel» σημαίνει «θα ακυρωθεί στο τέλος της περιόδου», δηλαδή
//     ο συνδρομητής ΕΧΕΙ ΑΚΟΜΗ πρόσβαση και την έχει πληρώσει. Αντιστοιχεί στη
//     δική μας «cancelled», που ακριβώς αυτό σημαίνει: ακυρωμένη με ισχύ ως τη
//     λήξη. Το να τη διαβάζαμε ως «expired» θα έκοβε πρόσβαση πληρωμένου μήνα.
//
// Ο πάροχος ΔΕΝ έχει κατάσταση «expired»: το τέλος έρχεται ως γεγονός
// «subscription.expired» με την κατάσταση σε «canceled». Η λήξη της πρόσβασης
// κρίνεται από την ημερομηνία, όπως ήδη κάνει η `isEntitled`.
const STATUS: Record<string, MorStatus> = {
  active: 'active',
  trialing: 'on_trial',
  paused: 'paused',
  past_due: 'past_due',
  unpaid: 'unpaid',
  canceled: 'cancelled',
  scheduled_cancel: 'cancelled',
};

const readStatus = (raw: unknown): MorStatus | null => {
  const s = String(raw || '').trim();
  if (STATUS[s]) return STATUS[s];
  // Αν ο πάροχος προσθέσει αύριο κατάσταση με το ΔΙΚΟ μας όνομα, τη δεχόμαστε.
  return isMorStatus(s) ? s : null;
};

/** Ενα πεδίο που ο πάροχος στέλνει άλλοτε ως αντικείμενο κι άλλοτε ως κείμενο. */
const idOf = (v: unknown): string => {
  if (typeof v === 'string') return v.trim();
  if (v && typeof v === 'object') return String((v as { id?: unknown }).id || '').trim();
  return '';
};

const str = (v: unknown): string | null => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s : null;
};

// ── ΜΙΑ ΚΛΗΣΗ, ΜΙΑ ΜΕΤΑΦΡΑΣΗ ΣΦΑΛΜΑΤΟΣ ───────────────────────────────────
// ΤΟ ΣΩΜΑ ΔΙΑΒΑΖΕΤΑΙ ΩΣ ΚΕΙΜΕΝΟ ΠΡΩΤΑ. Απάντηση πύλης ή εξισορροπητή έρχεται
// με HTML: ένα σκέτο `.json()` θα έσκαγε και ο χρήστης θα διάβαζε «Εσωτερικό
// σφάλμα» αντί για την αιτία. Το ίδιο λάθος βρέθηκε και διορθώθηκε στη
// διαδρομή του βοηθού.
async function call(
  env: BillingEnv, method: 'GET' | 'POST', path: string,
  body: unknown, fetcher: typeof fetch = fetch,
): Promise<{ data: Record<string, unknown> | null; error: string }> {
  const apiKey = key(env);
  if (!apiKey) return { data: null, error: `Λείπει η μεταβλητή: ${CREEM_KEY_ENV}.` };
  let res: Response;
  try {
    res = await fetcher(`${base(env)}${path}`, {
      method,
      headers: { 'x-api-key': apiKey, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      // ΧΡΟΝΙΚΟ ΟΡΙΟ. Κολλημένο αίτημα προς τον έμπορο κρατά τη serverless
      // συνάρτηση ως το όριο της πλατφόρμας και ο χρήστης βλέπει σπίναρ.
      signal: AbortSignal.timeout(15_000),
    });
  } catch (e) {
    const why = e instanceof Error && e.name === 'TimeoutError'
      ? 'ο έμπορος δεν απάντησε εγκαίρως'
      : (e instanceof Error ? e.message : 'άγνωστο σφάλμα δικτύου');
    return { data: null, error: why };
  }
  const raw = await res.text();
  let parsed: unknown = null;
  try { parsed = raw ? JSON.parse(raw) : null; } catch { parsed = null; }
  if (!res.ok) {
    // Τα γεγονότα χρήσης απαντούν με `{ error: { message } }`: το αντικείμενο
    // ως κείμενο θα έλεγε «[object Object]» στα αρχεία καταγραφής.
    const p = (parsed && typeof parsed === 'object' ? parsed : {}) as { message?: unknown; error?: unknown };
    const nested = p.error && typeof p.error === 'object' ? (p.error as { message?: unknown }).message : p.error;
    const msg = String(p.message || nested || '').trim();
    return { data: null, error: msg || `ο έμπορος απάντησε ${res.status}` };
  }
  return { data: (parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : {}), error: '' };
}

/** Η συνδρομή του παρόχου, μεταφρασμένη στη δική μας γλώσσα. */
function toState(sub: Record<string, unknown> | null | undefined): SubscriptionState {
  const s = sub || {};
  return {
    status: readStatus(s.status),
    variantId: idOf(s.product) || null,
    renewsAt: str(s.current_period_end_date) ?? str(s.next_transaction_date),
    trialEndsAt: readStatus(s.status) === 'on_trial' ? str(s.current_period_end_date) : null,
  };
}

/** Πότε συνέβη το γεγονός: τα χιλιοστά του φακέλου, αλλιώς η ώρα της συνδρομής. */
function occurredAtOf(p: Record<string, unknown>, obj: Record<string, unknown>): string | null {
  const created = typeof p.created_at === 'number' && isFinite(p.created_at)
    ? new Date(p.created_at).toISOString()
    : null;
  return created ?? str(obj.updated_at);
}

/**
 * ΠΟΤΕ ΤΕΛΕΙΩΝΕΙ Η ΠΡΟΣΒΑΣΗ. Σε ακύρωση ο πάροχος κρατά την πληρωμένη
 * περίοδο: το τέλος είναι η λήξη της, όχι η στιγμή που πατήθηκε η ακύρωση.
 *
 * ΚΑΙ ΤΟ «canceled» ΤΟ ΣΤΕΛΝΕΙ ΣΤΟ ΠΑΤΗΜΑ, ΟΧΙ ΣΤΗ ΛΗΞΗ. Ακύρωση στη μέση της
 * περιόδου φτάνει ως `subscription.canceled` με `current_period_end_date` στο
 * μέλλον (το ίδιο κατέγραψε και το kaneo, PR #1741). Αν το διαβάζαμε ως
 * τέλος, θα κόβαμε μήνα που ο πελάτης έχει πληρώσει.
 *
 * ΤΟ ΤΕΛΟΣ ΔΕΝ ΠΕΡΙΜΕΝΕΙ ΓΕΓΟΝΟΣ. Η ημερομηνία κρίνεται τη στιγμή της
 * ανάγνωσης, στην `public.user_plan_rank` και στη `livePlan` (έλεγχος
 * 27.09.2026, D1). Πριν, το πακέτο έμενε ανοιχτό για πάντα αν δεν ερχόταν
 * άλλο γεγονός στη λήξη.
 */
function endsAtOf(obj: Record<string, unknown>, status: MorStatus, occurredAt: string | null): string | null {
  if (status !== 'cancelled') return null;
  return str(obj.current_period_end_date) ?? str(obj.canceled_at) ?? occurredAt;
}

async function fetchSubscription(
  subscriptionId: string, env: BillingEnv, fetcher?: typeof fetch,
): Promise<{ sub: Record<string, unknown> | null; error: string }> {
  const q = `/v1/subscriptions?subscription_id=${encodeURIComponent(subscriptionId)}`;
  const { data, error } = await call(env, 'GET', q, null, fetcher);
  if (error) return { sub: null, error };
  return { sub: data, error: '' };
}

/** Ενα ποσό σε λεπτά, όταν είναι πράγματι αριθμός. */
const cents = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Ωρα σε χιλιοστά εποχής ή σε ISO, ως ISO. */
const when = (v: unknown): string | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return new Date(v).toISOString();
  const s = str(v);
  return s && Number.isFinite(Date.parse(s)) ? new Date(Date.parse(s)).toISOString() : null;
};

// ── Ο ΕΛΕΓΧΟΣ ΤΟΥ ΜΕΤΡΗΤΗ ─────────────────────────────────────────────
// ΠΗΓΗ: docs.creem.io, «Usage-Based Billing»: τα endpoints χρήσης θέλουν κλειδί
// με δικαίωμα `events:write`. Ενα κλειδί χωρίς αυτό θα άφηνε τα έξτρα ακίνητα
// αχρέωτα σιωπηλά, ενώ οι σελίδες λένε ότι χρεώνονται. Η προεπισκόπηση
// (POST /v1/events/preview) «nothing was stored»: απαντά αν το κλειδί γράφει
// και ποιοι μετρητές θα μετρούσαν το γεγονός, χωρίς να χρεώσει τίποτα.
/** Ελέγχει κλειδί και μετρητή με την προεπισκόπηση του παρόχου. Δεν πετά, δεν αποθηκεύει. */
export async function probeUsage(
  env: BillingEnv, eventName: string, customerId: string | null, fetcher: typeof fetch = fetch,
): Promise<UsageProbe> {
  const apiKey = key(env);
  if (!apiKey) return { verdict: 'error', meters: 0, detail: `Λείπει η μεταβλητή: ${CREEM_KEY_ENV}.` };
  const who = customerId ? { customer_id: customerId } : { external_customer_id: 'properwise-diagnostic' };
  let res: Response;
  try {
    res = await fetcher(`${base(env)}/v1/events/preview`, {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: [{ name: eventName, ...who, event_id: 'properwise-diagnostic', properties: { properties: 1 } }] }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (e) {
    return { verdict: 'error', meters: 0, detail: e instanceof Error ? e.message : 'σφάλμα δικτύου' };
  }
  if (res.status === 401 || res.status === 403) {
    return { verdict: 'unauthorized', meters: 0, detail: `${res.status}: το κλειδί δεν έχει το δικαίωμα events:write` };
  }
  let data: { events?: { valid?: boolean; matched_meters?: unknown[]; warnings?: { code?: unknown }[]; error?: { code?: unknown } | null }[] } | null = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok || !data) return { verdict: 'error', meters: 0, detail: `απάντηση ${res.status}` };
  const ev = data.events?.[0];
  if (!ev) return { verdict: 'error', meters: 0, detail: 'η προεπισκόπηση δεν επέστρεψε γεγονός' };
  if (ev.valid === false) {
    return { verdict: 'customer-unknown', meters: 0, detail: `το κλειδί γράφει· ο μετρητής δεν ελέγχθηκε (${String(ev.error?.code ?? 'άκυρο γεγονός')})` };
  }
  const meters = Array.isArray(ev.matched_meters) ? ev.matched_meters.length : 0;
  const warnings = (ev.warnings ?? []).map(w => String(w?.code ?? '')).filter(Boolean);
  if (!meters) return { verdict: 'no-meter', meters: 0, detail: warnings.join(', ') || 'κανένας μετρητής δεν μετρά το γεγονός' };
  return { verdict: 'ok', meters, detail: warnings.join(', ') };
}

export const creemPort: MerchantPort = {
  id: 'creem',
  name: MERCHANT_NAMES.creem,
  site: 'https://www.creem.io/',
  logo: CREEM_LOGO,
  // MERCHANT OF RECORD: πουλά στο δικό του όνομα (απόφαση George 21/10/2026).
  // Τα στοιχεία και οι πηγές τους: lib/legal/merchant.ts, MOR_SELLERS.
  sellerOfRecord: MOR_SELLERS.creem,

  // ΠΩΛΗΣΗ ΘΕΛΕΙ ΚΛΕΙΔΙ ΚΑΙ ΧΑΡΤΗ. Χωρίς χάρτη προϊόντων το ταμείο δεν ξέρει
  // τι πουλά, οπότε δεν ανοίγει καθόλου.
  //
  // ΚΑΙ ΘΕΛΕΙ ΡΥΘΜΙΣΗ ΧΩΡΙΣ ΚΑΝΕΝΑ ΣΦΑΛΜΑ: ολόκληρο χάρτη, κλειδί που συμφωνεί
  // με τον διακόπτη, όχι δοκιμαστικό κλειδί στην παραγωγή.
  isLive(env) { return creemPort.configError(env) === ''; },

  // ΟΜΙΛΙΑ ΘΕΛΕΙ ΜΟΝΟ ΚΛΕΙΔΙ. Η πύλη πελάτη και η ανάγνωση συνδρομής αφορούν
  // συνδρομές που ΥΠΑΡΧΟΥΝ ήδη: ενώνοντάς τα με το `isLive`, ένας υπάρχων
  // συνδρομητής θα έχανε τα παραστατικά του επειδή λείπει μεταβλητή πώλησης.
  canTalk: (env) => !!key(env),

  configError(env) {
    if (!key(env)) return `Λείπει η μεταβλητή: ${CREEM_KEY_ENV}.`;
    if (flagOn(env[CREEM_TEST_ENV]) && !isTest(env)) {
      return `Το ${CREEM_TEST_ENV} ζητά δοκιμαστική λειτουργία, αλλά το ${CREEM_KEY_ENV} είναι ζωντανό κλειδί. Σβήσε τη μεταβλητή ή βάλε δοκιμαστικό κλειδί.`;
    }
    if (isTest(env) && isProduction(env)) {
      return `Δοκιμαστικό ${CREEM_KEY_ENV} στην παραγωγή: το ταμείο δεν ανοίγει με δοκιμαστικές κάρτες για πραγματικούς πελάτες.`;
    }
    const { map, error } = productMap(env);
    if (error) return error;
    if (map.size === 0) return `Λείπει η μεταβλητή: ${CREEM_PRODUCTS_ENV}.`;
    const missing = missingPairs(env);
    if (missing.length) return `Στο ${CREEM_PRODUCTS_ENV} λείπουν: ${missing.join(', ')}. Όσα πακέτα άλλαξαν τιμή (A4) θέλουν προϊόν με δηλωμένο ποσό, π.χ. prod_x:owner:monthly:4.99.`;
    // ΧΩΡΙΣ ΜΥΣΤΙΚΟ WEBHOOK ΔΕΝ ΠΟΥΛΑΜΕ (έλεγχος του PR 558, M3). Κάθε γεγονός θα
    // έπαιρνε 401: ο πελάτης θα πλήρωνε και το πακέτο του δεν θα άνοιγε ποτέ.
    if (!(env[CREEM_SECRET_ENV] || '').trim()) return `Λείπει η μεταβλητή: ${CREEM_SECRET_ENV}. Χωρίς αυτήν κάθε γεγονός του εμπόρου παίρνει 401.`;
    return '';
  },

  // ΟΛΑ ΤΑ ΕΜΠΟΔΙΑ ΜΑΖΙ, ΜΕ ΚΩΔΙΚΟΥΣ. Το `ok` βγαίνει από το ίδιο το
  // `configError`, ώστε η διάγνωση να μη διαφωνεί ποτέ με την πύλη του ταμείου.
  diagnose(env): ConfigDiagnosis {
    const k = key(env);
    const raw = (env[CREEM_PRODUCTS_ENV] || '').trim();
    const { map, error } = productMap(env);
    // Κάθε γραμμή του χάρτη ή μπαίνει στον χάρτη ή είναι λάθος: η διαφορά είναι
    // το πλήθος των λαθών, χωρίς να διαβαστεί το κείμενό τους.
    const entries = raw.split(',').map(e => e.trim()).filter(Boolean).length;
    const missing = missingPairs(env);
    return {
      ok: creemPort.configError(env) === '',
      key: !k ? 'missing' : isTest(env) ? 'test' : 'live',
      testModeConflict: !!k && flagOn(env[CREEM_TEST_ENV]) && !isTest(env),
      testKeyInProduction: !!k && isTest(env) && isProduction(env),
      products: !raw ? 'missing' : error ? 'unreadable' : map.size === 0 ? 'missing' : missing.length ? 'incomplete' : 'complete',
      badEntries: error && raw ? entries - map.size : 0,
      missingPairs: missing,
      webhookSecret: !!(env[CREEM_SECRET_ENV] || '').trim(),
      production: isProduction(env),
    };
  },

  async openCheckout(order: CheckoutOrder, env, fetcher): Promise<CheckoutResult> {
    const productId = productFor(env, order.plan, order.cycle);
    if (!productId) return { url: null, error: `κανένα προϊόν για «${order.plan}:${order.cycle}»` };
    const customer = order.buyer.email ? { email: order.buyer.email } : undefined;
    // ΤΟ `skipTrial` ΚΑΙ ΤΟ `expiresAt` ΔΕΝ ΣΤΕΛΝΟΝΤΑΙ, ΕΠΙΤΗΔΕΣ. Τα πεδία του
    // ταμείου εδώ είναι όσα επαληθεύτηκαν στην προδιαγραφή του παρόχου (κεφαλίδα
    // του αρχείου)· πεδίο «χωρίς δοκιμή» ή λήξης συνδέσμου δεν βρέθηκε και δεν
    // επινοείται. Η δοκιμή δεν ζει στον Creem: τα προϊόντα στήνονται χωρίς
    // trial (docs/ops/creem-vercel-odigos.md, «Χωρίς δοκιμή στο προϊόν») και η
    // δοκιμή τρέχει στην εφαρμογή (`trialState`). Προϊόν με trial στον πίνακα
    // του Creem θα την ξανάδινε σε όποιον την έχει ήδη ξοδέψει.
    const { data, error } = await call(env, 'POST', '/v1/checkouts', {
      product_id: productId,
      success_url: order.redirectUrl,
      // ΤΟ «request_id» ΓΥΡΙΖΕΙ ΠΙΣΩ ΣΤΟ ΓΕΓΟΝΟΣ. Χρησιμεύει για να ενωθεί μια
      // πληρωμή με το πάτημα που την ξεκίνησε, όταν ψάχνουμε στα αρχεία.
      request_id: `${order.buyer.userId}:${order.plan}:${order.cycle}`,
      metadata: { user_id: order.buyer.userId },
      ...(customer ? { customer } : {}),
      ...(order.discountCode ? { discount_code: order.discountCode } : {}),
    }, fetcher);
    if (error) return { url: null, error };
    const url = str(data?.checkout_url);
    return url ? { url, error: '' } : { url: null, error: 'ο έμπορος δεν επέστρεψε διεύθυνση ταμείου' };
  },

  // Η ΕΚΠΤΩΣΗ ΤΟΥ ΦΙΛΟΥ: ΕΝΑΣ ΚΩΔΙΚΟΣ ΓΙΑ ΕΝΑ ΤΑΜΕΙΟ. Πεδία από την
  // προδιαγραφή του παρόχου (docs.creem.io/features/discounts, «Create a
  // discount»): `duration: once` εφαρμόζεται μόνο στην πρώτη πληρωμή της
  // συνδρομής, `max_redemptions: 1` και λήξη σε μία μέρα κλείνουν τον κωδικό
  // μετά το ταμείο, `applies_to_products` τον δένει με το προϊόν της αγοράς.
  // Ένας κοινός κωδικός θα δούλευε και για όποιον τον έβρισκε γραμμένο: το
  // ταμείο του παρόχου δέχεται κωδικούς που πληκτρολογεί ο πελάτης.
  async oneTimeDiscount(req, env, fetcher): Promise<DiscountResult> {
    const productId = productFor(env, req.plan, req.cycle);
    if (!productId) return { code: null, error: `κανένα προϊόν για «${req.plan}:${req.cycle}»` };
    const code = `PWF-${randomBytes(10).toString('hex').toUpperCase().slice(0, 16)}`;
    const now = req.now ?? Date.now();
    const { data, error } = await call(env, 'POST', '/v1/discounts', {
      name: `Πρόσκληση φίλου ${req.buyerId}`,
      code,
      type: 'percentage',
      percentage: req.percent,
      duration: 'once',
      applies_to_products: [productId],
      expiry_date: new Date(now + 86_400_000).toISOString(),
      max_redemptions: 1,
    }, fetcher);
    if (error) return { code: null, error };
    return str(data?.code) === code ? { code, error: '' } : { code: null, error: 'ο έμπορος δεν επιβεβαίωσε τον κωδικό έκπτωσης' };
  },

  // ΔΥΟ ΚΛΗΣΕΙΣ, ΓΙΑΤΙ Η ΠΥΛΗ ΑΝΟΙΓΕΙ ΓΙΑ ΠΕΛΑΤΗ ΚΑΙ ΟΧΙ ΓΙΑ ΣΥΝΔΡΟΜΗ. Η
  // εφαρμογή κρατά το αναγνωριστικό ΣΥΝΔΡΟΜΗΣ, γιατί αυτό κρατούσε και ο
  // προηγούμενος έμπορος. Η πρώτη κλήση βρίσκει τον πελάτη της συνδρομής.
  async portalUrl(subscriptionId, env, fetcher): Promise<PortalResult> {
    const { sub, error } = await fetchSubscription(subscriptionId, env, fetcher);
    if (error) return { url: null, error };
    const customerId = idOf(sub?.customer);
    if (!customerId) return { url: null, error: 'η συνδρομή δεν έχει πελάτη' };
    const { data, error: e2 } = await call(env, 'POST', '/v1/customers/billing', { customer_id: customerId }, fetcher);
    if (e2) return { url: null, error: e2 };
    const url = str(data?.customer_portal_link);
    return url ? { url, error: '' } : { url: null, error: 'ο έμπορος δεν επέστρεψε διεύθυνση πύλης' };
  },

  async subscriptionState(subscriptionId, env, fetcher): Promise<ChangeResult> {
    const { sub, error } = await fetchSubscription(subscriptionId, env, fetcher);
    if (error) return { after: null, error };
    return { after: toState(sub), error: '' };
  },

  async changePlan(order: ChangeOrder, env, fetcher): Promise<ChangeResult> {
    const productId = productFor(env, order.plan, order.cycle);
    if (!productId) return { after: null, error: `κανένα προϊόν για «${order.plan}:${order.cycle}»` };
    // ΣΕ ΔΟΚΙΜΗ ΔΕΝ ΧΡΕΩΝΕΤΑΙ ΤΙΠΟΤΑ ΣΗΜΕΡΑ. Το «proration-none» αφήνει τη
    // δοκιμή να τρέξει ως το τέλος της· χωρίς αυτό, μια αναβάθμιση μέσα στη
    // δοκιμή θα έβγαζε χρέωση την ίδια μέρα, δηλαδή θα τερμάτιζε τη δοκιμή που
    // ο ίδιος ο ιστότοπός μας υπόσχεται.
    //
    // ΚΑΙ Η ΥΠΟΒΑΘΜΙΣΗ ΔΕΝ ΠΙΣΤΩΝΕΙ ΤΙΠΟΤΑ. Ο πελάτης κρατά το ακριβότερο
    // πακέτο ως την ανανέωση (`hold_plan`), γιατί το έχει πληρώσει. Το
    // «proration-charge» θα του έδινε ΚΑΙ πίστωση για το ίδιο αχρησιμοποίητο
    // διάστημα: μήνας «Γραφείου» σε χρήση και μήνας «Γραφείου» ως έκπτωση
    // (έλεγχος 27.09.2026, D2). Ιδιος κανόνας με το `disable_prorations` του
    // προηγούμενου εμπόρου.
    const behavior = order.onTrial || order.kind === 'downgrade'
      ? 'proration-none'
      : 'proration-charge-immediately';
    const { data, error } = await call(
      env, 'POST', `/v1/subscriptions/${encodeURIComponent(order.subscriptionId)}/upgrade`,
      { product_id: productId, update_behavior: behavior }, fetcher,
    );
    if (error) return { after: null, error };
    return { after: toState(data), error: '' };
  },

  async cancel(subscriptionId, env, fetcher): Promise<ChangeResult> {
    const { data, error } = await call(
      env, 'POST', `/v1/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {}, fetcher,
    );
    if (error) return { after: null, error };
    return { after: toState(data), error: '' };
  },

  // ── Η ΧΡΗΣΗ ΠΡΟΣ ΤΟΝ ΜΕΤΡΗΤΗ ─────────────────────────────────────────
  // ΤΑ ΠΕΔΙΑ ΕΙΝΑΙ ΤΗΣ ΠΡΟΔΙΑΓΡΑΦΗΣ, ΟΧΙ ΕΙΚΑΣΙΑ: `name`, `customer_id`,
  // `event_id`, `timestamp`, `properties`. Το `event_id` είναι το κλειδί
  // ταυτοδυναμίας του παρόχου («Re-sending the same event_id is a no-op»), οπότε
  // η επανάληψη μετά από αποτυχία δικτύου δεν μετρά δεύτερη φορά. Ο πάροχος
  // ελέγχει ολόκληρο το πακέτο πριν γράψει: 202 σημαίνει όλα, 422 κανένα.
  //
  // ΠΑΝΩ ΑΠΟ 100 ΔΕΝ ΦΕΥΓΕΙ. Το όριο είναι του παρόχου· ο καλών μοιράζει.
  probeUsage: (env, eventName, customerId, fetcher) => probeUsage(env, eventName, customerId, fetcher),

  async reportUsage(events: readonly UsageEvent[], env, fetcher): Promise<UsageResult> {
    if (!events.length) return { accepted: 0, warnings: [], error: '' };
    if (events.length > 100) return { accepted: 0, warnings: [], error: `έως 100 γεγονότα ανά κλήση, όχι ${events.length}` };
    const { data, error } = await call(env, 'POST', '/v1/events/ingest', {
      events: events.map(e => ({
        name: e.name,
        customer_id: e.customerId,
        event_id: e.eventId,
        timestamp: e.timestamp,
        properties: e.properties,
      })),
    }, fetcher);
    if (error) return { accepted: 0, warnings: [], error };
    const accepted = typeof data?.accepted === 'number' ? data.accepted : events.length;
    const warnings = Array.isArray(data?.warnings)
      ? (data.warnings as unknown[]).map(w => String((w as { code?: unknown })?.code || '').trim()).filter(Boolean)
      : [];
    return { accepted, warnings, error: '' };
  },

  // ΤΙ ΘΕΛΕΙ ΑΚΥΡΩΣΗ ΟΤΑΝ ΔΙΑΓΡΑΦΕΤΑΙ ΛΟΓΑΡΙΑΣΜΟΣ. Οσο η συνδρομή μπορεί να
  // ξαναχρεώσει, πρέπει να σταματήσει. Η ήδη ακυρωμένη και η ληγμένη όχι:
  // δεύτερη ακύρωση επιστρέφει σφάλμα και θα μπλόκαρε τη διαγραφή.
  needsCancelling: (status) =>
    status === 'active' || status === 'on_trial' || status === 'past_due' || status === 'unpaid' || status === 'paused',

  planOf(state, env) {
    if (!state.variantId) return null;
    return planOfVariant(productMap(env).map, state.variantId);
  },

  isAt: (state, plan, cycle, env) =>
    !!state.variantId && state.variantId === productFor(env, plan, cycle),

  // ΣΥΓΚΡΙΣΗ ΣΤΑΘΕΡΟΥ ΧΡΟΝΟΥ. Μια σκέτη `===` σε συμβολοσειρές διαρρέει, μέσα
  // από τον χρόνο απάντησης, πόσοι χαρακτήρες της υπογραφής μαντεύτηκαν σωστά.
  verifyWebhook(rawBody, headers, env) {
    const secret = (env[CREEM_SECRET_ENV] || '').trim();
    const sent = (headers.get(SIGNATURE_HEADER) || '').trim();
    if (!secret || !sent) return false;
    const mine = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
    const a = Buffer.from(mine, 'utf8');
    const b = Buffer.from(sent, 'utf8');
    // Το `timingSafeEqual` πετά όταν τα μήκη διαφέρουν· το μήκος δεν είναι
    // μυστικό, οπότε ο έλεγχος γίνεται πρώτος και ρητά.
    return a.length === b.length && timingSafeEqual(a, b);
  },

  // ── ΕΠΙΣΤΡΟΦΗ ΧΡΗΜΑΤΩΝ ΚΑΙ ΑΜΦΙΣΒΗΤΗΣΗ ──────────────────────────────────
  // Τα `refund.created` και `dispute.created` της τεκμηρίωσης του παρόχου: η
  // συνδρομή έρχεται ως αντικείμενο ή ως κείμενο, στο ίδιο το γεγονός ή μέσα
  // στη συναλλαγή. Το σχήμα δεν έχει περάσει ακόμη από αληθινή επιστροφή, γι'
  // αυτό διαβάζονται και οι δύο θέσεις και κανένα πεδίο δεν εφευρίσκεται. Το
  // ποιος λογαριασμός κόβεται το κρίνει ο webhook, μόνο από τη συνδρομή που
  // έχει ήδη καταγράψει.
  readRevocation(payload: unknown): Revocation | null {
    const p = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const name = String(p.eventType || '').trim();
    const kind = name.startsWith('refund.') ? 'refund' : name.startsWith('dispute.') ? 'dispute' : null;
    if (!kind) return null;
    const obj = (p.object && typeof p.object === 'object' ? p.object : {}) as Record<string, unknown>;
    const tx = (obj.transaction && typeof obj.transaction === 'object' ? obj.transaction : {}) as Record<string, unknown>;
    const subscriptionId = idOf(obj.subscription) || idOf(tx.subscription) || null;
    // ΙΔΙΑ ΒΑΣΗ: το ποσό της επιστροφής ή της αμφισβήτησης απέναντι στο
    // `amount_paid`, δηλαδή όσα ΠΛΗΡΩΣΕ ο πελάτης. Το `amount` της συναλλαγής
    // είναι πριν από φόρο και έκπτωση· δεν χρησιμοποιείται ως εφεδρεία, γιατί
    // ένα καθαρό ποσό ίσο με αυτό θα έμοιαζε ολόκληρη επιστροφή ενώ δεν είναι.
    const amount = cents(kind === 'refund' ? obj.refund_amount : obj.amount);
    const currency = (str(kind === 'refund' ? obj.refund_currency : obj.currency) || '').toUpperCase();
    const paid = cents(tx.amount_paid);
    const paidCurrency = (str(tx.currency) || '').toUpperCase();
    const whole: Revocation['whole'] = amount === null || paid === null || !currency || !paidCurrency ? 'missing'
      : currency !== paidCurrency ? 'basis'
        : amount === paid ? 'yes'
          : amount < paid && amount === cents(tx.amount) ? 'basis'
            : amount < paid ? 'partial' : 'basis';
    return {
      kind,
      subscriptionId,
      transactionId: idOf(obj.transaction) || null,
      reference: idOf(obj) || null,
      occurredAt: when(p.created_at) ?? when(obj.created_at),
      whole,
    };
  },

  readEvent(payload: unknown, env): ReadEvent {
    const p = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const name = String(p.eventType || '').trim();
    // ΜΟΝΟ ΤΑ ΓΕΓΟΝΟΤΑ ΣΥΝΔΡΟΜΗΣ ΜΑΣ ΑΦΟΡΟΥΝ. Παραγγελίες, παραστατικά και
    // ταμεία που ολοκληρώθηκαν παίρνουν 200: η συνδρομή έρχεται με δικό της
    // γεγονός αμέσως μετά· ένα 422 εδώ θα ζητούσε επανάληψη για πάντα.
    const ours = name.startsWith('subscription.');
    if (!ours) return { ok: false, reason: `γεγονός «${name || 'χωρίς όνομα'}» εκτός συνδρομών`, ours: false };

    const obj = (p.object && typeof p.object === 'object' ? p.object : null) as Record<string, unknown> | null;
    if (!obj) return { ok: false, reason: 'το γεγονός δεν κουβαλά αντικείμενο', ours: true };

    const id = idOf(obj.id);
    const status = readStatus(obj.status);
    const productId = idOf(obj.product);
    const customerId = idOf(obj.customer);
    if (!id) return { ok: false, reason: 'η συνδρομή δεν έχει αναγνωριστικό', ours: true };
    if (!status) return { ok: false, reason: `άγνωστη κατάσταση «${String(obj.status)}»`, ours: true };
    if (!productId) return { ok: false, reason: 'η συνδρομή δεν έχει προϊόν', ours: true };

    const { map, error } = productMap(env);
    if (map.size === 0) {
      // ΔΙΚΗ ΜΑΣ ΡΥΘΜΙΣΗ ΣΠΑΣΜΕΝΗ, ΟΧΙ ΓΕΓΟΝΟΣ. Το να ζητάς από τον έμπορο να
      // ξαναστείλει δεν διορθώνει μεταβλητή περιβάλλοντος.
      return {
        ok: false, ours: true, config: true,
        reason: error || `Ο χάρτης προϊόντων δεν έδωσε κανένα προϊόν. Έλεγξε τη μεταβλητή ${CREEM_PRODUCTS_ENV}.`,
      };
    }

    const meta = (obj.metadata && typeof obj.metadata === 'object' ? obj.metadata : {}) as Record<string, unknown>;
    const sub: MorSubscription = {
      id,
      status,
      variantId: productId,
      customerId,
      userId: str(meta.user_id),
      renewsAt: str(obj.current_period_end_date) ?? str(obj.next_transaction_date),
      endsAt: endsAtOf(obj, status, occurredAtOf(p, obj)),
      // Η ΤΕΛΕΥΤΑΙΑ ΠΛΗΡΩΜΕΝΗ ΣΥΝΑΛΛΑΓΗ ΤΗΣ ΣΥΝΔΡΟΜΗΣ (`last_transaction_id`, ή
      // το αντικείμενο `last_transaction`). Μόνο αυτήν κλείνει μια επιστροφή.
      // Μπορεί να λείπει: τότε `null` και ο webhook δεν ανοίγει πρόσβαση σε
      // συνδρομή που η τελευταία πληρωμένη της επιστράφηκε (morWebhook.ts,
      // έλεγχος του PR 560, L1). Η νέα πληρωμή τη φέρνει πάντα.
      lastTransactionId: str(obj.last_transaction_id) ?? (idOf(obj.last_transaction) || null),
      // ΠΟΤΕ ΓΕΝΝΗΘΗΚΕ Η ΣΥΝΔΡΟΜΗ. Κρίνει αν μια άλλη συνδρομή είναι νεότερη από
      // μια ανάκληση (lib/billing/morWebhook.ts, έλεγχος του PR 558, εύρημα 5).
      createdAt: when(obj.created_at),
    };

    // ΠΟΤΕ ΣΥΝΕΒΗ, ΩΣΤΕ ΕΝΑ ΚΑΘΥΣΤΕΡΗΜΕΝΟ ΝΑ ΜΗ ΓΡΑΨΕΙ ΠΑΝΩ ΣΕ ΝΕΟΤΕΡΟ. Ο
    // φάκελος στέλνει χιλιοστά εποχής· η συνδρομή στέλνει ISO. Προτιμάται το
    // πρώτο, γιατί αφορά το ΓΕΓΟΝΟΣ και όχι το αντικείμενο.
    const occurredAt = occurredAtOf(p, obj);

    // Η ΧΡΕΩΣΗ ΠΟΥ ΠΕΡΑΣΕ ΕΧΕΙ ΔΙΚΟ ΤΗΣ ΓΕΓΟΝΟΣ στον πάροχο, το
    // `subscription.paid` (πρώτη πληρωμή και κάθε ανανέωση). Τα υπόλοιπα
    // λένε κατάσταση, όχι πληρωμή.
    const paid = name === 'subscription.paid';

    return { ok: true, event: { name, sub, plan: planOfVariant(map, productId), occurredAt, paid } };
  },
};
