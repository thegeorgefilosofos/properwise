// npx tsx lib/billing/usage.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΟΣ ΜΕΤΡΙΕΤΑΙ, ΠΟΣΑ ΑΚΙΝΗΤΑ ΚΑΙ ΜΕ ΤΙ ΓΕΓΟΝΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Η χρέωση ανά επιπλέον ακίνητο βγαίνει από ένα γεγονός `properties_snapshot`
// που μετρά ο μετρητής «Ακίνητα» του εμπόρου με `max(properties)` ανά
// περίοδο. Ενα λάθος εδώ είναι λάθος ποσό σε κάρτα πελάτη, οπότε κάθε κανόνας
// έχει δοκιμή: ποιος λογαριασμός αναφέρεται, πόσα ακίνητα, τι σχήμα έχει το
// γεγονός και ότι η επανάληψη του ίδιου γεγονότος είναι ακίνδυνη.
// ═══════════════════════════════════════════════════════════════════════════
import {
  usageLiveFrom, usageAccount, billableProperties, propertiesEvent, batches,
  PROPERTIES_EVENT, PROPERTIES_PROPERTY, USAGE_BATCH, USAGE_COLUMNS, type UsageRow,
} from './usage';
import { reportUsage, type UsageDeps } from './usageReport';
import type { UsageEvent } from './merchant/port';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('  ✗ ' + n); } };

const NOW = '2026-12-17T09:30:00.000Z';
const row = (over: Partial<UsageRow> = {}): UsageRow => ({
  user_id: 'u1', subscription_status: 'active', mor_customer_id: 'cust_1', mor_subscription_id: 'sub_1',
  bonus_properties: 0, bonus_properties_until: null, ...over,
});

// ── Ο διακόπτης ────────────────────────────────────────────────────────────
ok('κενός διακόπτης: κλειστός', usageLiveFrom(undefined) === false && usageLiveFrom('') === false);
ok('«0» και «false»: κλειστός', usageLiveFrom('0') === false && usageLiveFrom('false') === false && usageLiveFrom('off') === false);
ok('«1», «true», «on»: ανοιχτός', usageLiveFrom('1') && usageLiveFrom('true') && usageLiveFrom(' on ') && usageLiveFrom('TRUE'));

// ── Ποιος λογαριασμός αναφέρεται ───────────────────────────────────────────
ok('ενεργή συνδρομή με πελάτη και συνδρομή: αναφέρεται', usageAccount(row(), NOW)?.subscriptionId === 'sub_1');
ok('σε καθυστέρηση πληρωμής: αναφέρεται (η ανανέωση εκκρεμεί)', usageAccount(row({ subscription_status: 'past_due' }), NOW) !== null);
for (const s of ['cancelled', 'expired', 'paused', 'unpaid', 'on_trial', '', null]) {
  ok(`κατάσταση «${s}»: δεν αναφέρεται`, usageAccount(row({ subscription_status: s }), NOW) === null);
}
ok('χωρίς πελάτη: δεν αναφέρεται', usageAccount(row({ mor_customer_id: null }), NOW) === null);
ok('χωρίς συνδρομή: δεν αναφέρεται', usageAccount(row({ mor_subscription_id: '  ' }), NOW) === null);
ok('τα αναγνωριστικά καθαρίζονται', usageAccount(row({ mor_customer_id: ' cust_1 ' }), NOW)?.customerId === 'cust_1');

// ── Οι δωρεάν θέσεις των προσκλήσεων δεν χρεώνονται ────────────────────────
ok('χωρίς θέσεις δώρου: καμία', usageAccount(row(), NOW)?.freeSlots === 0);
ok('ενεργές θέσεις δώρου μετρούν', usageAccount(row({ bonus_properties: 2, bonus_properties_until: '2027-01-01T00:00:00Z' }), NOW)?.freeSlots === 2);
ok('ληγμένες θέσεις δώρου δεν μετρούν', usageAccount(row({ bonus_properties: 2, bonus_properties_until: '2026-12-01T00:00:00Z' }), NOW)?.freeSlots === 0);
ok('θέσεις δώρου χωρίς λήξη δεν μετρούν (ίδιος κανόνας με τη βάση)', usageAccount(row({ bonus_properties: 2 }), NOW)?.freeSlots === 0);

ok('4 ακίνητα, καμία θέση δώρου: 4', billableProperties(4, 0) === 4);
ok('4 ακίνητα, 1 θέση δώρου: 3', billableProperties(4, 1) === 3);
ok('ποτέ αρνητικό', billableProperties(1, 3) === 0 && billableProperties(0, 0) === 0);
ok('μη ακέραιο ή άκυρο πλήθος: 0', billableProperties(Number.NaN, 0) === 0 && billableProperties(-2, 0) === 0);

// ── Το γεγονός ─────────────────────────────────────────────────────────────
{
  const acc = usageAccount(row(), NOW)!;
  const e = propertiesEvent(acc, 4, new Date(NOW));
  ok('όνομα γεγονότος: properties_snapshot', e.name === 'properties_snapshot' && PROPERTIES_EVENT === 'properties_snapshot');
  ok('ο πελάτης του εμπόρου', e.customerId === 'cust_1');
  ok('το πλήθος στο πεδίο που αθροίζει ο μετρητής', PROPERTIES_PROPERTY === 'properties' && e.properties.properties === 4);
  ok('η συνδρομή στο γεγονός (ο έμπορος δεν τη χρεώνει σε άλλη)', e.properties.subscription_id === 'sub_1');
  ok('η ώρα σε ISO', e.timestamp === NOW);
  ok('αναγνωριστικό: συνδρομή, μέρα, πλήθος', e.eventId === 'properties:sub_1:2026-12-17:4');
  const again = propertiesEvent(acc, 4, new Date('2026-12-17T23:59:00.000Z'));
  ok('ίδιο πλήθος την ίδια μέρα: ίδιο αναγνωριστικό (ο έμπορος το αγνοεί)', again.eventId === e.eventId);
  ok('άλλο πλήθος: άλλο αναγνωριστικό', propertiesEvent(acc, 5, new Date(NOW)).eventId !== e.eventId);
  ok('άλλη μέρα: άλλο αναγνωριστικό (η νέα περίοδος παίρνει το δικό της)', propertiesEvent(acc, 4, new Date('2026-12-18T00:00:01Z')).eventId !== e.eventId);
  ok('αναγνωριστικό μόνο με ασφαλείς χαρακτήρες', /^[A-Za-z0-9_:.-]+$/.test(e.eventId));
  const bonus = usageAccount(row({ bonus_properties: 1, bonus_properties_until: '2027-01-01T00:00:00Z' }), NOW)!;
  ok('με θέση δώρου το γεγονός λέει τα χρεώσιμα', propertiesEvent(bonus, 4, new Date(NOW)).properties.properties === 3);
}

// ── Πακέτα των εκατό ───────────────────────────────────────────────────────
ok('όριο πακέτου 100 (το όριο του εμπόρου)', USAGE_BATCH === 100);
ok('250 γεγονότα: 100, 100, 50', batches(Array.from({ length: 250 }, (_, i) => i)).map(b => b.length).join(',') === '100,100,50');
ok('κανένα γεγονός: κανένα πακέτο', batches([]).length === 0);

// ── Οι στήλες που ζητούνται είναι αυτές που διαβάζονται ─────────────────────
for (const k of Object.keys(row())) ok(`η στήλη «${k}» ζητείται`, USAGE_COLUMNS.split(',').map(s => s.trim()).includes(k));

// ── Η αναφορά: ποτέ δεν σταματά τον χρήστη, πάντα λέει τι έγινε ────────────
async function main() {
  const sent: UsageEvent[][] = [];
  const deps = (over: Partial<UsageDeps> = {}): UsageDeps => ({
    live: true,
    now: new Date(NOW),
    accounts: async () => ({ rows: [row(), row({ user_id: 'u2', mor_subscription_id: 'sub_2', mor_customer_id: 'cust_2' }), row({ user_id: 'u3', subscription_status: 'cancelled' })], error: null }),
    countFor: async (uid: string) => (uid === 'u1' ? 4 : 1),
    send: async (events: UsageEvent[]) => { sent.push(events); return { accepted: events.length, warnings: [], error: '' }; },
    ...over,
  });

  sent.length = 0;
  const off = await reportUsage(deps({ live: false }));
  ok('κλειστός διακόπτης: καμία κλήση, καμία αποστολή', sent.length === 0 && off.skipped === 'off');

  sent.length = 0;
  const t = await reportUsage(deps());
  ok('δύο λογαριασμοί αναφέρθηκαν, ο ακυρωμένος όχι', t.sent === 2 && sent.flat().length === 2);
  ok('το πλήθος του καθενός', sent.flat().find(e => e.customerId === 'cust_1')?.properties.properties === 4
    && sent.flat().find(e => e.customerId === 'cust_2')?.properties.properties === 1);
  ok('χωρίς αποτυχίες', t.failed === 0 && t.codes.length === 0);

  sent.length = 0;
  const failing = await reportUsage(deps({ send: async () => ({ accepted: 0, warnings: [], error: 'ο έμπορος απάντησε 422' }) }));
  ok('αποτυχία του εμπόρου: μετριέται, δεν πετά', failing.failed === 2 && failing.sent === 0 && failing.codes.includes('send'));

  const thrown = await reportUsage(deps({ send: async () => { throw new Error('δίκτυο'); } }));
  ok('εξαίρεση στην αποστολή: μετριέται, δεν πετά', thrown.failed === 2 && thrown.codes.includes('send'));

  const noRead = await reportUsage(deps({ accounts: async () => ({ rows: [], error: { message: 'x' } }) }));
  ok('η βάση δεν απάντησε: κωδικός «accounts», καμία αποστολή', noRead.codes.includes('accounts') && noRead.sent === 0);

  const noCount = await reportUsage(deps({ countFor: async (uid: string) => (uid === 'u1' ? null : 1) }));
  ok('πλήθος που δεν διαβάστηκε: δεν στέλνεται μηδέν στη θέση του', noCount.sent === 1 && noCount.codes.includes('count'));

  const warned = await reportUsage(deps({ send: async (e: UsageEvent[]) => ({ accepted: e.length, warnings: ['no_matching_meter'], error: '' }) }));
  ok('προειδοποίηση του εμπόρου (π.χ. χωρίς μετρητή): φαίνεται στους κωδικούς', warned.codes.includes('warn:no_matching_meter'));

  console.log(fail ? `✗ usage: ${fail} απέτυχαν από ${pass + fail}` : `✓ usage: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
}
void main();
