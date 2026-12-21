// npx tsx lib/billing/merchant/creem.test.ts
//
// ΔΥΟ ΚΑΤΑΛΟΓΟΙ ΚΑΤΑΣΤΑΣΕΩΝ ΠΟΥ ΜΟΙΑΖΟΥΝ ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΟΙ ΙΔΙΟΙ
// ─────────────────────────────────────────────────────────────────────────
// Ο πάροχος γράφει «canceled» με ΕΝΑ λάμδα, η εφαρμογή «cancelled» με δύο.
// Σκέτη σύγκριση συμβολοσειρών θα άφηνε κάθε ακύρωση αδιάβαστη — δηλαδή ο
// συνδρομητής που ακύρωσε θα κρατούσε πρόσβαση για πάντα.
//
// ΚΑΙ ΤΟ ΑΝΤΙΣΤΡΟΦΟ, ΠΟΥ ΕΙΝΑΙ ΧΕΙΡΟΤΕΡΟ. Το «scheduled_cancel» σημαίνει «θα
// ακυρωθεί στο τέλος της περιόδου»: ο συνδρομητής έχει πληρώσει τον μήνα και
// τον δικαιούται ολόκληρο. Διαβασμένο ως λήξη, θα του έκοβε πρόσβαση που έχει
// ήδη πληρώσει — το χειρότερο σφάλμα που μπορεί να κάνει ένα σύστημα χρέωσης.
//
// Καθε ισχυρισμός εδώ δοκιμάζεται πάνω στο ΑΛΗΘΙΝΟ σχήμα του παρόχου, όπως το
// δίνει η επίσημη προδιαγραφή του: φάκελος «eventType» και «object», προϊόν
// και πελάτης ως αντικείμενα με «id», ημερομηνία «current_period_end_date».
import { createHmac } from 'node:crypto';
import { createFriendDiscount, probeFriendDiscounts } from './creemDiscount';
import { creemPort, CREEM_KEY_ENV, CREEM_PRODUCTS_ENV, CREEM_SECRET_ENV, SIGNATURE_HEADER } from './creem';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const PRODUCTS = 'prod_a:solo:monthly,prod_b:solo:annual,prod_c:owner:monthly:4.99';
const env = { [CREEM_KEY_ENV]: 'k', [CREEM_PRODUCTS_ENV]: PRODUCTS, [CREEM_SECRET_ENV]: 's' };
// ΟΛΟΚΛΗΡΟΣ Ο ΧΑΡΤΗΣ: τρία πληρωμένα πακέτα σε δύο κύκλους (A4). Το `solo` δεν
// πουλιέται πια, αλλά οι παλιές του γραμμές μένουν στον χάρτη για τους παλιούς
// συνδρομητές. Το `owner` άλλαξε τιμή (9,90 → 4,99), άρα δηλώνει το ποσό του
// προϊόντος: προϊόν χωρίς δηλωμένο ποσό θα χρέωνε την παλιά τιμή.
const FULL = 'prod_a:solo:monthly,prod_b:solo:annual,prod_c:owner:monthly:4.99,prod_d:owner:annual:49.9,'
  + 'prod_e:agency:monthly,prod_f:agency:annual,prod_g:office:monthly,prod_h:office:annual';
const full = { ...env, [CREEM_PRODUCTS_ENV]: FULL };

/** Ενα γεγονός στο σχήμα που στέλνει όντως ο πάροχος. */
const event = (over: Record<string, unknown> = {}, name = 'subscription.active') => ({
  id: 'evt_1',
  eventType: name,
  created_at: 1728734325927,
  object: {
    id: 'sub_1',
    object: 'subscription',
    product: { id: 'prod_a', name: 'Solo' },
    customer: { id: 'cust_1', email: 'a@b.gr' },
    status: 'active',
    current_period_end_date: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-09-07T10:00:00.000Z',
    metadata: { user_id: 'u1' },
    ...over,
  },
});

// ── Ρύθμιση ───────────────────────────────────────────────────────────────
{
  ok('χωρίς κλειδί δεν μιλά', !creemPort.canTalk({}));
  ok('χωρίς κλειδί δεν πουλά', !creemPort.isLive({}));
  ok('με κλειδί μιλά, χωρίς χάρτη', creemPort.canTalk({ [CREEM_KEY_ENV]: 'k' }));
  // Η ΔΙΑΦΟΡΑ ΕΙΝΑΙ ΠΡΑΓΜΑΤΙΚΗ: η πύλη πελάτη χρειάζεται μόνο το κλειδί, γιατί
  // η συνδρομή υπάρχει ήδη. Ενώνοντάς τα, υπάρχων συνδρομητής θα έχανε τα
  // παραστατικά του επειδή λείπει μεταβλητή που αφορά ΝΕΕΣ αγορές.
  ok('με κλειδί χωρίς χάρτη ΔΕΝ πουλά', !creemPort.isLive({ [CREEM_KEY_ENV]: 'k' }));
  ok('με κλειδί και πλήρη χάρτη πουλά', creemPort.isLive(full));
  ok('το σφάλμα ρύθμισης ονομάζει τη μεταβλητή που λείπει',
     creemPort.configError({}).includes(CREEM_KEY_ENV)
     && creemPort.configError({ [CREEM_KEY_ENV]: 'k' }).includes(CREEM_PRODUCTS_ENV));
  ok('πλήρης ρύθμιση δεν παραπονιέται', creemPort.configError(full) === '');
  // ΤΟ ΠΑΛΙΟ ΠΡΟΪΟΝ ΤΟΥ «ΙΔΙΟΚΤΗΤΗ+» ΧΡΕΩΝΕΙ 9,90€ ΕΝΩ Η ΣΕΛΙΔΑ ΛΕΕΙ 4,99€.
  const stale = { ...full, [CREEM_PRODUCTS_ENV]: FULL.replace(':4.99', '').replace(':49.9', '') };
  ok('«owner» χωρίς δηλωμένο ποσό δεν πουλά (θα χρέωνε την παλιά τιμή)', !creemPort.isLive(stale)
     && creemPort.configError(stale).includes('owner:monthly') && creemPort.configError(stale).includes('owner:annual'));
  const wrong = { ...full, [CREEM_PRODUCTS_ENV]: FULL.replace(':4.99', ':9.9') };
  ok('δηλωμένο ποσό που διαφωνεί με το PLANS δεν πουλά', !creemPort.isLive(wrong) && creemPort.configError(wrong).includes('owner:monthly'));
  ok('το «solo» δεν απαιτείται πια στον χάρτη', creemPort.configError({ ...full, [CREEM_PRODUCTS_ENV]: FULL.split(',').filter(e => !e.includes(':solo:')).join(',') }) === '');
  // ΕΝΑ ΤΥΠΟΓΡΑΦΙΚΟ ΣΕ ΜΙΑ ΑΠΟ ΤΙΣ ΟΚΤΩ ΓΡΑΜΜΕΣ ΔΕΝ ΑΦΗΝΕΙ ΤΟ ΤΑΜΕΙΟ ΜΙΣΟΑΝΟΙΧΤΟ.
  ok('μισός χάρτης δεν πουλά', !creemPort.isLive(env));
  ok('το σφάλμα λέει ποια ζεύγη λείπουν',
     creemPort.configError(env).includes('agency:monthly') && creemPort.configError(env).includes('office:annual'));

  // ΤΟ ΚΛΕΙΔΙ ΛΕΕΙ ΤΗ ΛΕΙΤΟΥΡΓΙΑ, Ο ΔΙΑΚΟΠΤΗΣ ΜΟΝΟ ΕΛΕΓΧΕΙ.
  const testKey = { ...full, [CREEM_KEY_ENV]: 'creem_test_abc' };
  ok('δοκιμαστικό κλειδί εκτός παραγωγής πουλά', creemPort.isLive({ ...testKey, VERCEL_ENV: 'preview' }));
  ok('δοκιμαστικό κλειδί στην παραγωγή δεν πουλά', !creemPort.isLive({ ...testKey, VERCEL_ENV: 'production' }));
  ok('ζωντανό κλειδί με διακόπτη δοκιμής δεν πουλά', !creemPort.isLive({ ...full, CREEM_TEST_MODE: '1' }));
  ok('ο διακόπτης «false» δεν σημαίνει δοκιμή', creemPort.isLive({ ...full, CREEM_TEST_MODE: 'false' }));
  ok('ζωντανό κλειδί στην παραγωγή πουλά', creemPort.isLive({ ...full, VERCEL_ENV: 'production' }));
}

// ── Οι καταστάσεις, μία προς μία ─────────────────────────────────────────
{
  const st = (s: string) => {
    const r = creemPort.readEvent(event({ status: s }), env);
    return r.ok ? r.event.sub.status : null;
  };
  ok('active → active', st('active') === 'active');
  ok('trialing → on_trial', st('trialing') === 'on_trial');
  ok('paused → paused', st('paused') === 'paused');
  ok('past_due → past_due', st('past_due') === 'past_due');
  ok('unpaid → unpaid', st('unpaid') === 'unpaid');
  // Ενα λάμδα εκεί, δύο εδώ.
  ok('canceled (ένα λάμδα) → cancelled (δύο)', st('canceled') === 'cancelled');
  // Πληρωμένη περίοδος που τρέχει ακόμη.
  ok('scheduled_cancel → cancelled, όχι λήξη', st('scheduled_cancel') === 'cancelled');
  const unknown = creemPort.readEvent(event({ status: 'ουφ' }), env);
  ok('άγνωστη κατάσταση δεν μαντεύεται', !unknown.ok);
  ok('και ζητά επανάληψη, γιατί είναι συνδρομή', !unknown.ok && unknown.ours === true);
}

// ── Η ΛΗΞΗ ΤΗΣ ΠΡΟΣΒΑΣΗΣ ΕΙΝΑΙ ΤΟ ΤΕΛΟΣ ΤΗΣ ΠΕΡΙΟΔΟΥ, ΟΧΙ Η ΣΤΙΓΜΗ ΤΟΥ ΠΑΤΗΜΑΤΟΣ
{
  const r = creemPort.readEvent(event({
    status: 'canceled',
    canceled_at: '2026-09-07T09:00:00.000Z',
    current_period_end_date: '2026-11-01T00:00:00.000Z',
  }), env);
  ok('η ακύρωση κρατά την πληρωμένη περίοδο',
     r.ok && r.event.sub.endsAt === '2026-11-01T00:00:00.000Z');
  const active = creemPort.readEvent(event(), env);
  ok('η ενεργή δεν έχει λήξη', active.ok && active.event.sub.endsAt === null);
}

// ── Ο φάκελος: ποιον αφορά, ποιο πακέτο, πότε συνέβη ─────────────────────
{
  const r = creemPort.readEvent(event(), env);
  ok('το γεγονός διαβάζεται', r.ok);
  ok('ο λογαριασμός βγαίνει από το metadata', r.ok && r.event.sub.userId === 'u1');
  ok('το προϊόν γίνεται πακέτο', r.ok && r.event.plan?.plan === 'solo' && r.event.plan?.cycle === 'monthly');
  ok('ο πελάτης διαβάζεται από αντικείμενο', r.ok && r.event.sub.customerId === 'cust_1');
  // Ο φάκελος στέλνει χιλιοστά εποχής· η σειρά των γεγονότων κρέμεται από αυτό.
  ok('η ώρα του γεγονότος έρχεται από τον φάκελο',
     r.ok && r.event.occurredAt === new Date(1728734325927).toISOString());
  // Ο πάροχος στέλνει άλλοτε αντικείμενο κι άλλοτε σκέτο αναγνωριστικό.
  const flat = creemPort.readEvent(event({ product: 'prod_b', customer: 'cust_9' }), env);
  ok('προϊόν ως σκέτο κείμενο διαβάζεται',
     flat.ok && flat.event.plan?.cycle === 'annual' && flat.event.sub.customerId === 'cust_9');
}

// ── Τι ΔΕΝ μας αφορά· τι είναι δική μας βλάβη ────────────────────────
{
  const other = creemPort.readEvent({ eventType: 'checkout.completed', object: {} }, env);
  ok('το ταμείο δεν είναι συνδρομή', !other.ok && other.ours === false);
  ok('και δεν χρεώνεται στη ρύθμισή μας', !other.ok && other.config !== true);

  const noMap = creemPort.readEvent(event(), { ...env, [CREEM_PRODUCTS_ENV]: '' });
  ok('χάρτης κενός είναι ΔΙΚΗ ΜΑΣ ρύθμιση', !noMap.ok && noMap.config === true);

  const unknownProduct = creemPort.readEvent(event({ product: { id: 'prod_zzz' } }), env);
  ok('άγνωστο προϊόν διαβάζεται αλλά δεν δίνει πακέτο',
     unknownProduct.ok && unknownProduct.event.plan === null);

  const noObject = creemPort.readEvent({ eventType: 'subscription.active' }, env);
  ok('συνδρομή χωρίς αντικείμενο ζητά επανάληψη', !noObject.ok && noObject.ours === true);
}

// ── Η υπογραφή ───────────────────────────────────────────────────────────
{
  const body = JSON.stringify(event());
  const good = createHmac('sha256', 's').update(body, 'utf8').digest('hex');
  const h = (v: string) => new Headers({ [SIGNATURE_HEADER]: v });
  ok('γνήσια υπογραφή περνά', creemPort.verifyWebhook(body, h(good), env));
  ok('αλλοιωμένο σώμα κόβεται', !creemPort.verifyWebhook(body + ' ', h(good), env));
  ok('λάθος υπογραφή κόβεται', !creemPort.verifyWebhook(body, h('00'.repeat(32)), env));
  ok('χωρίς κεφαλίδα κόβεται', !creemPort.verifyWebhook(body, new Headers(), env));
  ok('χωρίς μυστικό κόβεται', !creemPort.verifyWebhook(body, h(good), { ...env, [CREEM_SECRET_ENV]: '' }));
  // Το μήκος δεν είναι μυστικό, αλλά η διαφορά του δεν επιτρέπεται να ρίξει.
  ok('υπογραφή άλλου μήκους δεν πετά', creemPort.verifyWebhook(body, h('abc'), env) === false);
}

// ── Ποιο πακέτο τρέχει· ποιο ζητήθηκε ────────────────────────────────
{
  const state = { status: 'active' as const, variantId: 'prod_c', renewsAt: null, trialEndsAt: null };
  ok('planOf βρίσκει το πακέτο', creemPort.planOf(state, env)?.plan === 'owner');
  ok('isAt αναγνωρίζει το ίδιο πακέτο', creemPort.isAt(state, 'owner', 'monthly', env));
  ok('isAt δεν μπερδεύει κύκλο', !creemPort.isAt(state, 'owner', 'annual', env));
  ok('χωρίς προϊόν δεν υπάρχει πακέτο',
     creemPort.planOf({ ...state, variantId: null }, env) === null);
}

// ── Τι θέλει ακύρωση όταν διαγράφεται λογαριασμός ────────────────────────
{
  ok('η ενεργή ακυρώνεται', creemPort.needsCancelling('active'));
  ok('η δοκιμή ακυρώνεται', creemPort.needsCancelling('on_trial'));
  ok('η καθυστερημένη ακυρώνεται', creemPort.needsCancelling('past_due'));
  // ΔΕΥΤΕΡΗ ΑΚΥΡΩΣΗ ΕΠΙΣΤΡΕΦΕΙ ΣΦΑΛΜΑ ΚΑΙ ΘΑ ΜΠΛΟΚΑΡΕ ΤΗ ΔΙΑΓΡΑΦΗ.
  ok('η ήδη ακυρωμένη δεν ξαναακυρώνεται', !creemPort.needsCancelling('cancelled'));
  ok('η ληγμένη δεν ακυρώνεται', !creemPort.needsCancelling('expired'));
  ok('το κενό δεν ακυρώνεται', !creemPort.needsCancelling(null));
}

async function main() {
  // ── Το ταμείο: τι στέλνεται στον έμπορο ──────────────────────────────────
  {
    let sent: { url: string; init: RequestInit } | null = null;
    const fake: typeof fetch = async (url, init) => {
      sent = { url: String(url), init: init || {} };
      return new Response(JSON.stringify({ checkout_url: 'https://creem.io/c/1' }), { status: 200 });
    };
    const order = {
      buyer: { userId: 'u1', email: 'a@b.gr' },
      plan: 'solo' as const, cycle: 'monthly' as const,
      redirectUrl: 'https://properwise.gr/ok', skipTrial: false,
    };
    const r = await creemPort.openCheckout(order, env, fake);
    ok('το ταμείο επιστρέφει διεύθυνση', r.url === 'https://creem.io/c/1' && r.error === '');
    const s = sent as unknown as { url: string; init: RequestInit } | null;
    ok('χτυπά τον διακομιστή παραγωγής', !!s && s.url === 'https://api.creem.io/v1/checkouts');
    const body = JSON.parse(String(s?.init.body || '{}'));
    ok('στέλνει το σωστό προϊόν', body.product_id === 'prod_a');
    // ΧΩΡΙΣ ΑΥΤΟ, Ο WEBHOOK ΔΕΝ ΞΕΡΕΙ ΠΟΙΟΝ ΑΦΟΡΑ Η ΠΛΗΡΩΜΗ.
    ok('στέλνει τον λογαριασμό στο metadata', body.metadata?.user_id === 'u1');
    ok('στέλνει τη διεύθυνση επιστροφής', body.success_url === 'https://properwise.gr/ok');
    ok('ταυτοποιείται με x-api-key',
       (s?.init.headers as Record<string, string> | undefined)?.['x-api-key'] === 'k');

    const test = await creemPort.openCheckout(order, { ...env, [CREEM_KEY_ENV]: 'creem_test_abc' }, fake);
    ok('το δοκιμαστικό κλειδί αλλάζει διακομιστή',
       test.url !== null && String((sent as unknown as { url: string }).url).startsWith('https://test-api.creem.io'));

    const missing = await creemPort.openCheckout({ ...order, plan: 'agency' as const }, env, fake);
    ok('πακέτο εκτός χάρτη δεν ανοίγει ταμείο', missing.url === null && missing.error.includes('agency'));
  }

  // ── Η έκπτωση του φίλου: κωδικός μίας χρήσης, μόνο στην πρώτη πληρωμή ───
  // docs.creem.io/features/discounts: POST /v1/discounts με type percentage,
  // duration once («Applies only to the first payment»), max_redemptions και
  // applies_to_products· ο κωδικός μπαίνει στο ταμείο ως `discount_code`.
  {
    let sent: { url: string; init: RequestInit } | null = null;
    const fake: typeof fetch = async (url, init) => {
      sent = { url: String(url), init: init || {} };
      const b = JSON.parse(String(init?.body || '{}'));
      return new Response(JSON.stringify({ id: 'disc_1', code: b.code, status: 'active' }), { status: 200 });
    };
    const expiresAt = '2026-12-18T10:00:00.000Z';
    const r = await createFriendDiscount({ plan: 'owner', cycle: 'monthly', percent: 20, buyerId: 'u1', expiresAt }, env, fake);
    const s = sent as unknown as { url: string; init: RequestInit } | null;
    const body = JSON.parse(String(s?.init.body || '{}'));
    ok('έκπτωση: χτυπά το /v1/discounts', !!s && s.url === 'https://api.creem.io/v1/discounts' && s.init.method === 'POST');
    ok('έκπτωση: ποσοστό, μόνο στην πρώτη πληρωμή', body.type === 'percentage' && body.percentage === 20 && body.duration === 'once');
    ok('έκπτωση: μία χρήση, μόνο στο προϊόν της αγοράς', body.max_redemptions === 1 && JSON.stringify(body.applies_to_products) === '["prod_c"]');
    ok('έκπτωση: λήγει όταν λέει η εφαρμογή', body.expiry_date === expiresAt);
    ok('έκπτωση: κωδικός που δεν μαντεύεται', /^PWF-[0-9A-F]{16}$/.test(body.code) && r.code === body.code && r.error === '');
    const r2 = await createFriendDiscount({ plan: 'owner', cycle: 'monthly', percent: 20, buyerId: 'u1', expiresAt }, env, fake);
    ok('έκπτωση: νέος κωδικός κάθε φορά', r2.code !== r.code);
    const missing = await createFriendDiscount({ plan: 'agency', cycle: 'monthly', percent: 20, buyerId: 'u1', expiresAt }, env, fake);
    ok('έκπτωση: πακέτο εκτός χάρτη δεν φτιάχνει κωδικό', missing.code === null && missing.error.includes('agency'));
    const refused: typeof fetch = async () => new Response(JSON.stringify({ message: 'forbidden' }), { status: 403 });
    const bad = await createFriendDiscount({ plan: 'owner', cycle: 'monthly', percent: 20, buyerId: 'u1', expiresAt }, env, refused);
    ok('έκπτωση: η άρνηση του εμπόρου γυρίζει ως σφάλμα', bad.code === null && bad.error === 'forbidden');
  }

  // ── Οταν ο έμπορος απαντά άσχημα ─────────────────────────────────────────
  {
    // ΑΠΑΝΤΗΣΗ ΠΥΛΗΣ ΜΕ HTML. Ενα σκέτο `.json()` θα έσκαγε και ο χρήστης θα
    // διάβαζε «Εσωτερικό σφάλμα» αντί για την αιτία.
    const html: typeof fetch = async () => new Response('<html>502</html>', { status: 502 });
    const r = await creemPort.subscriptionState('sub_1', env, html);
    ok('HTML αντί για JSON δεν σκάει', r.after === null && r.error.includes('502'));

    const json: typeof fetch = async () => new Response(JSON.stringify({ message: 'no such subscription' }), { status: 404 });
    const r2 = await creemPort.subscriptionState('sub_x', env, json);
    ok('το μήνυμα του εμπόρου φτάνει στον καλούντα', r2.error === 'no such subscription');

    const boom: typeof fetch = async () => { throw new Error('ECONNRESET'); };
    const r3 = await creemPort.subscriptionState('sub_1', env, boom);
    ok('σφάλμα δικτύου δεν πετά έξω', r3.after === null && r3.error === 'ECONNRESET');
  }

  // ── Η πύλη πελάτη: δύο κλήσεις, γιατί ανοίγει για ΠΕΛΑΤΗ ─────────────────
  {
    const calls: string[] = [];
    const fake: typeof fetch = async (url) => {
      const u = String(url);
      calls.push(u);
      if (u.includes('/v1/subscriptions')) {
        return new Response(JSON.stringify({ id: 'sub_1', customer: { id: 'cust_7' }, status: 'active' }), { status: 200 });
      }
      return new Response(JSON.stringify({ customer_portal_link: 'https://creem.io/p/7' }), { status: 200 });
    };
    const r = await creemPort.portalUrl('sub_1', env, fake);
    ok('η πύλη επιστρέφει διεύθυνση', r.url === 'https://creem.io/p/7');
    ok('βρίσκει πρώτα τον πελάτη της συνδρομής',
       calls.length === 2 && calls[0].includes('subscription_id=sub_1') && calls[1].endsWith('/v1/customers/billing'));
  }

  // ── Η αλλαγή πακέτου δεν τερματίζει τη δοκιμή ────────────────────────────
  {
    let body: Record<string, unknown> = {};
    const fake: typeof fetch = async (_u, init) => {
      body = JSON.parse(String(init?.body || '{}'));
      return new Response(JSON.stringify({ id: 'sub_1', status: 'active', product: { id: 'prod_c' } }), { status: 200 });
    };
    const base = { subscriptionId: 'sub_1', plan: 'owner' as const, cycle: 'monthly' as const };
    await creemPort.changePlan({ ...base, kind: 'upgrade', onTrial: true }, env, fake);
    // ΧΩΡΙΣ ΑΥΤΟ, ΜΙΑ ΑΝΑΒΑΘΜΙΣΗ ΜΕΣΑ ΣΤΗ ΔΟΚΙΜΗ ΘΑ ΧΡΕΩΝΕ ΤΗΝ ΙΔΙΑ ΜΕΡΑ.
    ok('σε δοκιμή δεν χρεώνεται τίποτα σήμερα', body.update_behavior === 'proration-none');
    await creemPort.changePlan({ ...base, kind: 'upgrade', onTrial: false }, env, fake);
    ok('η αναβάθμιση χρεώνεται αμέσως', body.update_behavior === 'proration-charge-immediately');
    await creemPort.changePlan({ ...base, kind: 'downgrade', onTrial: false }, env, fake);
    ok('η υποβάθμιση δεν χρεώνει ούτε πιστώνει', body.update_behavior === 'proration-none');
    const after = await creemPort.changePlan({ ...base, kind: 'upgrade', onTrial: false }, env, fake);
    ok('η νέα κατάσταση επιστρέφεται', after.after?.variantId === 'prod_c' && after.after?.status === 'active');
  }

  // ── Ο ΕΛΕΓΧΟΣ ΤΩΝ ΕΚΠΤΩΣΕΩΝ ΣΤΑ ΔΙΑΓΝΩΣΤΙΚΑ: ΚΑΝΕΝΑΣ ΚΩΔΙΚΟΣ ΔΕΝ ΦΤΙΑΧΝΕΤΑΙ ──
  {
    const calls: { method: string; url: string; body: string; key: string }[] = [];
    const fakeBy = (get: number, post: number): typeof fetch => async (url, init) => {
      const method = String(init?.method || 'GET');
      calls.push({ method, url: String(url), body: String(init?.body ?? ''), key: String((init?.headers as Record<string, string>)?.['x-api-key'] ?? '') });
      return new Response('{}', { status: method === 'GET' ? get : post });
    };
    const good = await probeFriendDiscounts(env, fakeBy(404, 400));
    ok('εκπτώσεις: 404 στο διάβασμα και 400 στη γραφή σημαίνουν «εντάξει»', good.verdict === 'ok');
    ok('εκπτώσεις: η γραφή στέλνει κενό σώμα, άρα δεν φτιάχνει κωδικό', calls.some(c => c.method === 'POST' && c.url.endsWith('/v1/discounts') && c.body === '{}'));
    ok('εκπτώσεις: το διάβασμα ψάχνει κωδικό που δεν υπάρχει', calls.some(c => c.method === 'GET' && c.url.includes('/v1/discounts?discount_code=')));
    ok('εκπτώσεις: το κλειδί δεν μπαίνει στην απάντηση', !good.detail.includes('k') || !good.detail.includes(String(env[CREEM_KEY_ENV]) + ' '));
    ok('εκπτώσεις: 403 στο διάβασμα → χωρίς δικαίωμα', (await probeFriendDiscounts(env, fakeBy(403, 400))).verdict === 'unauthorized');
    ok('εκπτώσεις: διαβάζει αλλά 403 στη γραφή → χωρίς δικαίωμα', (await probeFriendDiscounts(env, fakeBy(404, 403))).verdict === 'unauthorized');
    ok('εκπτώσεις: 201 στη γραφή κενού σώματος δεν λέγεται «εντάξει»', (await probeFriendDiscounts(env, fakeBy(404, 201))).verdict === 'error');
    ok('εκπτώσεις: χωρίς κλειδί, σφάλμα χωρίς κλήση', (await probeFriendDiscounts({ ...env, [CREEM_KEY_ENV]: '' }, async () => { throw new Error('κλήθηκε'); })).verdict === 'error');
  }
}

// ── ΕΠΙΣΤΡΟΦΗ ΧΡΗΜΑΤΩΝ ΚΑΙ ΑΜΦΙΣΒΗΤΗΣΗ: ΤΙ ΔΙΑΒΑΖΕΤΑΙ (έλεγχος 12/11/2026) ──
// Το σχήμα της τεκμηρίωσης: η συνδρομή έρχεται ως αντικείμενο ή ως κείμενο,
// μέσα στο γεγονός ή μέσα στη συναλλαγή. Κανένα από τα πεδία δεν βρίσκει
// λογαριασμό μόνο του: ο webhook δέχεται ΜΟΝΟ τη συνδρομή που έχει ήδη
// καταγράψει (morWebhook.ts).
{
  const AT = 1728734325927;
  const refund = (obj: Record<string, unknown>) => ({ eventType: 'refund.created', created_at: AT, object: { id: 'ref_1', ...obj } });
  const tx = (over: Record<string, unknown> = {}) => ({ id: 'tran_1', amount: 419, amount_paid: 499, tax_amount: 80, currency: 'EUR', ...over });
  const r1 = creemPort.readRevocation(refund({ subscription: { id: 'sub_9' }, refund_amount: 499, refund_currency: 'EUR', transaction: tx() }));
  ok('επιστροφή: διαβάζεται, ολόκληρη', r1?.kind === 'refund' && r1.subscriptionId === 'sub_9' && r1.whole === 'yes');
  ok('επιστροφή: η συναλλαγή και η αναφορά', r1?.transactionId === 'tran_1' && r1.reference === 'ref_1');
  ok('επιστροφή: με την ώρα του φακέλου', r1?.occurredAt === new Date(AT).toISOString());
  ok('η συνδρομή ως κείμενο', creemPort.readRevocation(refund({ subscription: 'sub_8' }))?.subscriptionId === 'sub_8');
  ok('η συνδρομή μέσα στη συναλλαγή', creemPort.readRevocation(refund({ transaction: { subscription: 'sub_7' } }))?.subscriptionId === 'sub_7');
  ok('χωρίς συνδρομή: κενό, όχι εικασία', creemPort.readRevocation(refund({}))?.subscriptionId === null);
  const w = (obj: Record<string, unknown>) => creemPort.readRevocation(refund({ subscription: 'sub_9', ...obj }))?.whole;
  ok('μερική επιστροφή', w({ refund_amount: 100, refund_currency: 'EUR', transaction: tx() }) === 'partial');
  ok('χωρίς ποσό επιστροφής: δεν κρίνεται', w({ refund_currency: 'EUR', transaction: tx() }) === 'missing');
  ok('χωρίς ποσό πληρωμής: δεν κρίνεται, ούτε με το καθαρό', w({ refund_amount: 419, refund_currency: 'EUR', transaction: tx({ amount_paid: undefined }) }) === 'missing');
  ok('καθαρό απέναντι σε μικτό: άλλη βάση', w({ refund_amount: 419, refund_currency: 'EUR', transaction: tx() }) === 'basis');
  ok('άλλο νόμισμα: άλλη βάση', w({ refund_amount: 499, refund_currency: 'USD', transaction: tx() }) === 'basis');
  ok('νόμισμα που λείπει: δεν κρίνεται', w({ refund_amount: 499, transaction: tx() }) === 'missing');
  ok('πεζά και κεφαλαία στο νόμισμα δεν μετρούν', w({ refund_amount: 499, refund_currency: 'eur', transaction: tx() }) === 'yes');
  const d = creemPort.readRevocation({ eventType: 'dispute.created', object: { id: 'disp_1', amount: 499, currency: 'EUR', transaction: tx(), subscription: { id: 'sub_9' }, created_at: AT } });
  ok('αμφισβήτηση: διαβάζεται με τον ίδιο κανόνα', d?.kind === 'dispute' && d.subscriptionId === 'sub_9' && d.whole === 'yes' && d.reference === 'disp_1');
  ok('αμφισβήτηση: η ώρα από το αντικείμενο όταν λείπει ο φάκελος', d?.occurredAt === new Date(AT).toISOString());
  ok('αμφισβήτηση μέρους: όχι ολόκληρη', creemPort.readRevocation({ eventType: 'dispute.created', object: { amount: 100, currency: 'EUR', transaction: tx(), subscription: 'sub_9' } })?.whole === 'partial');
  ok('γεγονός συνδρομής δεν είναι ανάκληση', creemPort.readRevocation(event()) === null);
  ok('άγνωστο γεγονός δεν είναι ανάκληση', creemPort.readRevocation({ eventType: 'checkout.completed', object: {} }) === null);
  // Η ΤΕΛΕΥΤΑΙΑ ΠΛΗΡΩΜΕΝΗ ΣΥΝΑΛΛΑΓΗ ΤΑΞΙΔΕΥΕΙ ΜΕ ΤΟ ΓΕΓΟΝΟΣ ΣΥΝΔΡΟΜΗΣ.
  const paid = creemPort.readEvent(event({ last_transaction_id: 'tran_5' }, 'subscription.paid'), env);
  ok('subscription.paid: πληρωμή, με τη συναλλαγή', paid.ok && paid.event.paid && paid.event.sub.lastTransactionId === 'tran_5');
  const nested = creemPort.readEvent(event({ last_transaction: { id: 'tran_6' } }), env);
  ok('η συναλλαγή και ως αντικείμενο', nested.ok && nested.event.sub.lastTransactionId === 'tran_6' && !nested.event.paid);
  const none = creemPort.readEvent(event(), env);
  ok('χωρίς συναλλαγή: κενό', none.ok && none.event.sub.lastTransactionId === null);
  // Η ΩΡΑ ΓΕΝΝΗΣΗΣ ΤΗΣ ΣΥΝΔΡΟΜΗΣ κρίνει αν άλλη συνδρομή είναι νεότερη από μια ανάκληση (PR 558, εύρημα 5).
  const born = creemPort.readEvent(event({ created_at: '2026-10-01T09:00:00.000Z' }), env);
  ok('η ώρα γέννησης της συνδρομής διαβάζεται', born.ok && born.event.sub.createdAt === '2026-10-01T09:00:00.000Z');
  ok('χωρίς ώρα γέννησης: κενό', none.ok && none.event.sub.createdAt === null);
}

// ── Η ΔΙΑΓΝΩΣΗ ΤΟΥ ΤΑΜΕΙΟΥ: ΤΙ ΦΤΑΙΕΙ, ΧΩΡΙΣ ΤΙΜΕΣ (έλεγχος 12/11/2026) ────
{
  const SECRET_KEY = 'creem_live_SECRET_123';
  const TEST_KEY = 'creem_test_SECRET_456';
  const live = { [CREEM_KEY_ENV]: SECRET_KEY, [CREEM_PRODUCTS_ENV]: FULL, [CREEM_SECRET_ENV]: 'whsec_SECRET', VERCEL_ENV: 'production' };
  const g = creemPort.diagnose(live);
  ok('πλήρης ρύθμιση: εντάξει', g.ok && g.key === 'live' && g.products === 'complete' && g.missingPairs.length === 0 && g.webhookSecret);

  const noKey = creemPort.diagnose({ ...live, [CREEM_KEY_ENV]: '' });
  ok('χωρίς κλειδί: το λέει', !noKey.ok && noKey.key === 'missing');
  const testInProd = creemPort.diagnose({ ...live, [CREEM_KEY_ENV]: TEST_KEY });
  ok('δοκιμαστικό κλειδί στην παραγωγή: το λέει', !testInProd.ok && testInProd.key === 'test' && testInProd.testKeyInProduction);
  ok('δοκιμαστικό κλειδί εκτός παραγωγής: εντάξει',
     creemPort.diagnose({ ...live, [CREEM_KEY_ENV]: TEST_KEY, VERCEL_ENV: 'preview' }).ok);
  const flag = creemPort.diagnose({ ...live, CREEM_TEST_MODE: 'true' });
  ok('διακόπτης δοκιμής με ζωντανό κλειδί: το λέει', !flag.ok && flag.testModeConflict);
  const half = creemPort.diagnose({ ...live, [CREEM_PRODUCTS_ENV]: PRODUCTS });
  ok('μισός χάρτης: ονομάζει τα ζεύγη που λείπουν', !half.ok && half.products === 'incomplete'
     && half.missingPairs.includes('agency:monthly') && half.missingPairs.includes('office:annual')
     && !half.missingPairs.includes('solo:monthly'));
  const none = creemPort.diagnose({ ...live, [CREEM_PRODUCTS_ENV]: '' });
  ok('χωρίς χάρτη: «λείπει»', !none.ok && none.products === 'missing' && none.missingPairs.length === 6);
  const bad = creemPort.diagnose({ ...live, [CREEM_PRODUCTS_ENV]: `${FULL},prod_x:ufo:monthly` });
  ok('χάρτης με χαλασμένη γραμμή: «δεν διαβάζεται», με πλήθος', !bad.ok && bad.products === 'unreadable' && bad.badEntries === 1);
  // ΧΩΡΙΣ ΜΥΣΤΙΚΟ ΚΑΘΕ ΓΕΓΟΝΟΣ ΠΑΙΡΝΕΙ 401: ο πελάτης θα πλήρωνε χωρίς να
  // ανοίξει ποτέ το πακέτο του. Το ταμείο κλείνει (έλεγχος του PR 558, M3).
  ok('χωρίς μυστικό webhook: το λέει και κλείνει το ταμείο',
     creemPort.diagnose({ ...live, [CREEM_SECRET_ENV]: '' }).webhookSecret === false
     && !creemPort.diagnose({ ...live, [CREEM_SECRET_ENV]: '' }).ok);
  ok('χωρίς μυστικό webhook: δεν πουλά', !creemPort.isLive({ ...full, [CREEM_SECRET_ENV]: '' }));
  ok('χωρίς μυστικό webhook: το configError ονομάζει τη μεταβλητή',
     creemPort.configError({ ...full, [CREEM_SECRET_ENV]: ' ' }).includes(CREEM_SECRET_ENV));
  const many = creemPort.diagnose({ [CREEM_KEY_ENV]: TEST_KEY, [CREEM_PRODUCTS_ENV]: PRODUCTS, VERCEL_ENV: 'production' });
  ok('πολλά σφάλματα μαζί: φαίνονται όλα, όχι μόνο το πρώτο', many.testKeyInProduction && many.products === 'incomplete');

  // ΚΑΜΙΑ ΤΙΜΗ ΣΤΗΝ ΑΠΑΝΤΗΣΗ: ούτε κλειδί, ούτε μυστικό, ούτε αναγνωριστικό προϊόντος.
  for (const [name, diag] of Object.entries({ g, noKey, testInProd, flag, half, none, bad, many })) {
    const text = JSON.stringify(diag);
    ok(`${name}: χωρίς τιμή μεταβλητής`, !/SECRET|prod_[a-z]|ufo|whsec/.test(text));
  }
  // ΜΙΑ ΚΡΙΣΗ: η διάγνωση και το configError δεν διαφωνούν ποτέ.
  for (const e of [live, { ...live, [CREEM_KEY_ENV]: '' }, { ...live, [CREEM_KEY_ENV]: TEST_KEY }, { ...live, CREEM_TEST_MODE: '1' },
    { ...live, [CREEM_PRODUCTS_ENV]: PRODUCTS }, { ...live, [CREEM_PRODUCTS_ENV]: '' }, { ...live, [CREEM_PRODUCTS_ENV]: `${FULL},x` },
    { ...live, [CREEM_SECRET_ENV]: '' }]) {
    ok(`διάγνωση και configError συμφωνούν (${creemPort.configError(e) || 'εντάξει'})`, creemPort.diagnose(e).ok === (creemPort.configError(e) === ''));
  }

}

main().then(() => {
  console.log(`merchant/creem — ${pass} passed, ${fail} failed`);
  if (fail) process.exit(1);
  console.log('✓ όλα πέρασαν');
});
