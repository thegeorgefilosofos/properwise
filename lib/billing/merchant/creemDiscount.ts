// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΚΠΤΩΣΗ ΤΟΥ ΦΙΛΟΥ ΣΤΟΝ CREEM: ΕΝΑΣ ΚΩΔΙΚΟΣ ΜΙΑΣ ΧΡΗΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Πεδία από την προδιαγραφή του παρόχου (docs.creem.io/features/discounts,
// «Create a discount», 17/12/2026): `duration: once` εφαρμόζεται μόνο στην
// πρώτη πληρωμή της συνδρομής, `max_redemptions: 1` και η λήξη κλείνουν τον
// κωδικό, `applies_to_products` τον δένει με το προϊόν της αγοράς. Ένας κοινός
// κωδικός θα δούλευε για όποιον τον έβρισκε γραμμένο: το ταμείο του παρόχου
// δέχεται κωδικούς που πληκτρολογεί ο πελάτης.
//
// ΓΙΑΤΙ ΕΞΩ ΑΠΟ ΤΗ ΘΥΡΑ (creem.ts). Η θύρα μπαίνει σε κάθε συνάρτηση που
// διαβάζει το billingWords· την έκπτωση τη χρειάζεται μόνο το ταμείο, που την
// εισάγει από εδώ (app/api/billing/checkout/route.ts). Μετρημένο με το
// scripts/server-weight.mjs: μέσα στη θύρα βάραινε κάθε ανάπτυξη.
// ═══════════════════════════════════════════════════════════════════════════
import { randomBytes } from 'node:crypto';
import { base, call, key, productFor, str, CREEM_KEY_ENV } from './creem';
import type { BillingEnv, DiscountProbe, DiscountRequest, DiscountResult } from './port';

export async function createFriendDiscount(req: DiscountRequest, env: BillingEnv, fetcher?: typeof fetch): Promise<DiscountResult> {
  const productId = productFor(env, req.plan, req.cycle);
  if (!productId) return { code: null, error: `κανένα προϊόν για «${req.plan}:${req.cycle}»` };
  const code = `PWF-${randomBytes(8).toString('hex').toUpperCase()}`;
  const { data, error } = await call(env, 'POST', '/v1/discounts', {
    name: `referral ${req.buyerId}`, code, type: 'percentage', percentage: req.percent, duration: 'once',
    applies_to_products: [productId], expiry_date: req.expiresAt, max_redemptions: 1,
  }, fetcher);
  return error ? { code: null, error } : str(data?.code) === code ? { code, error: '' } : { code: null, error: 'bad code' };
}

// ── Ο ΕΛΕΓΧΟΣ ΤΟΥ ΚΛΕΙΔΙΟΥ, ΧΩΡΙΣ ΝΑ ΦΤΙΑΧΤΕΙ ΚΩΔΙΚΟΣ ───────────────────────
// Τα κλειδιά του παρόχου έχουν δικαιώματα ανά πόρο («Discounts read/write»,
// docs.creem.io/integrations/evendeals) και ο πάροχος απαντά 403 στο κλειδί
// χωρίς δικαίωμα (docs.creem.io/api-reference/error-codes). Δύο κλήσεις:
//   1. ΔΙΑΒΑΣΜΑ: GET /v1/discounts?discount_code=… για κωδικό που δεν υπάρχει.
//      404 σημαίνει ότι το κλειδί διαβάζει εκπτώσεις· 401/403 ότι δεν μπορεί.
//   2. ΓΡΑΦΗ: POST /v1/discounts με ΚΕΝΟ σώμα. Δεν φτιάχνεται τίποτα: το σώμα
//      απορρίπτεται στην επικύρωση (400). Το 400 έρχεται μόνο αφού περάσει ο
//      έλεγχος δικαιώματος, οπότε 400 σημαίνει «γράφει», 401/403 «δεν γράφει».
// Ο πάροχος δεν έχει άλλο ανέγγιχτο τρόπο να πει αν το κλειδί γράφει.
const PROBE_CODE = 'PWF-DIAGNOSTIC-NONE';

export async function probeFriendDiscounts(env: BillingEnv, fetcher: typeof fetch = fetch): Promise<DiscountProbe> {
  const apiKey = key(env);
  if (!apiKey) return { verdict: 'error', detail: `Λείπει η μεταβλητή: ${CREEM_KEY_ENV}.` };
  const ask = async (method: 'GET' | 'POST', path: string): Promise<number | string> => {
    try {
      const res = await fetcher(`${base(env)}${path}`, {
        method,
        headers: { 'x-api-key': apiKey, ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}) },
        body: method === 'POST' ? '{}' : undefined,
        signal: AbortSignal.timeout(15_000),
      });
      return res.status;
    } catch (e) {
      return e instanceof Error ? e.message : 'σφάλμα δικτύου';
    }
  };
  const read = await ask('GET', `/v1/discounts?discount_code=${PROBE_CODE}`);
  if (typeof read === 'string') return { verdict: 'error', detail: read };
  if (read === 401 || read === 403) return { verdict: 'unauthorized', detail: `διάβασμα ${read}: το κλειδί δεν έχει δικαίωμα στις εκπτώσεις` };
  if (read !== 404 && read !== 200) return { verdict: 'error', detail: `διάβασμα: απάντηση ${read}` };
  const write = await ask('POST', '/v1/discounts');
  if (typeof write === 'string') return { verdict: 'error', detail: write };
  if (write === 401 || write === 403) return { verdict: 'unauthorized', detail: `διάβασμα ${read}, γραφή ${write}: το κλειδί διαβάζει αλλά δεν φτιάχνει εκπτώσεις` };
  if (write === 400 || write === 422) return { verdict: 'ok', detail: `διάβασμα ${read}, γραφή ${write}` };
  return { verdict: 'error', detail: `γραφή: απάντηση ${write}` };
}
