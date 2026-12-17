// npx tsx lib/billing/merchant/creemUsageProbe.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΛΕΓΧΟΣ ΤΟΥ ΜΕΤΡΗΤΗ ΠΡΙΝ ΑΠΟ ΤΗΝ ΠΡΩΤΗ ΧΡΕΩΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Πηγή: docs.creem.io, «Usage-Based Billing» (API key scopes: «Usage endpoints
// need scoped API keys… `events:write` Ingest and preview events») και
// «Preview usage events» (POST /v1/events/preview: «Per-event report; nothing
// was stored», 401 για κλειδί χωρίς δικαίωμα, `matched_meters`, `warnings`).
// ═══════════════════════════════════════════════════════════════════════════
import { probeUsage, CREEM_KEY_ENV } from './creem';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('  ✗ ' + n); } };

const ENV = { [CREEM_KEY_ENV]: 'creem_live_x' };
const seen: { url: string; body: { events: Record<string, unknown>[] } }[] = [];
const fake = (status: number, payload: unknown) => (async (url: string, init: RequestInit) => {
  seen.push({ url, body: JSON.parse(String(init.body)) });
  return new Response(JSON.stringify(payload), { status });
}) as unknown as typeof fetch;

const report = (m: string[], w: string[] = [], valid = true) => ({ valid, events: [{ valid, customer_id: 'cust_1', matched_meters: m, warnings: w.map(code => ({ code })), error: valid ? null : { code: 'customer_not_found' } }] });

(async () => {
  const good = await probeUsage(ENV, 'properties_snapshot', 'cust_1', fake(200, report(['mtr_1'])));
  ok('το κλειδί γράφει και ο μετρητής μετρά: ok', good.verdict === 'ok' && good.meters === 1);
  ok('ρωτά την προεπισκόπηση, όχι την καταχώρηση', seen[0].url === 'https://api.creem.io/v1/events/preview');
  ok('στέλνει το γεγονός του μετρητή με τον πελάτη', seen[0].body.events[0].name === 'properties_snapshot' && seen[0].body.events[0].customer_id === 'cust_1');

  const noMeter = await probeUsage(ENV, 'properties_snapshot', 'cust_1', fake(200, report([], ['no_matching_meter'])));
  ok('κανένας μετρητής: no-meter', noMeter.verdict === 'no-meter' && noMeter.detail.includes('no_matching_meter'));

  const scope = await probeUsage(ENV, 'properties_snapshot', 'cust_1', fake(401, { error: 'unauthorized' }));
  ok('401: το κλειδί δεν έχει δικαίωμα', scope.verdict === 'unauthorized');
  const forbidden = await probeUsage(ENV, 'properties_snapshot', 'cust_1', fake(403, { error: 'forbidden' }));
  ok('403: το κλειδί δεν έχει δικαίωμα', forbidden.verdict === 'unauthorized');

  const anon = await probeUsage(ENV, 'properties_snapshot', null, fake(200, report([], [], false)));
  ok('χωρίς πελάτη: εξωτερικό αναγνωριστικό', seen[seen.length - 1].body.events[0].external_customer_id === 'properwise-diagnostic' && !('customer_id' in seen[seen.length - 1].body.events[0]));
  ok('άγνωστος πελάτης: το κλειδί δουλεύει, ο μετρητής δεν ελέγχθηκε', anon.verdict === 'customer-unknown');

  const none = await probeUsage({}, 'properties_snapshot', 'cust_1', fake(200, report(['mtr_1'])));
  ok('χωρίς κλειδί: σφάλμα χωρίς κλήση', none.verdict === 'error' && seen.length === 5);

  const down = await probeUsage(ENV, 'properties_snapshot', 'cust_1', (async () => { throw new Error('down'); }) as unknown as typeof fetch);
  ok('δίκτυο: σφάλμα, δεν πετά', down.verdict === 'error');

  console.log(`creemUsageProbe: ${pass} ✓ · ${fail} ✗`);
  process.exit(fail ? 1 : 0);
})();
