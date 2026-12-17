// npx tsx lib/billing/merchant/creemUsage.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΓΕΓΟΝΟΤΑ ΧΡΗΣΗΣ ΠΡΟΣ ΤΟΝ CREEM: ΔΙΕΥΘΥΝΣΗ, ΚΕΦΑΛΙΔΑ, ΣΩΜΑ
// ─────────────────────────────────────────────────────────────────────────
// Το σχήμα ελέγχεται απέναντι στην προδιαγραφή του παρόχου, όπως τη δίνει η
// επίσημη βιβλιοθήκη του (npm «creem» 2.4.0, παραγόμενη από το OpenAPI του):
//
//     POST /v1/events/ingest            κεφαλίδα «x-api-key»
//     { events: [{ name, customer_id, event_id, timestamp, properties }] }  (1–100)
//     202 { accepted, event_ids, warnings? }   ·   422 { error }
//
// Το αναγνωριστικό γεγονότος είναι το κλειδί ταυτοδυναμίας του παρόχου:
// «Re-sending the same event_id is a no-op».
// ═══════════════════════════════════════════════════════════════════════════
import { creemPort, CREEM_KEY_ENV } from './creem';
import type { UsageEvent } from './port';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('  ✗ ' + n); } };

const EVENT: UsageEvent = {
  name: 'properties_snapshot', customerId: 'cust_1', eventId: 'properties:sub_1:2026-12-17:4',
  timestamp: '2026-12-17T09:30:00.000Z', properties: { properties: 4, subscription_id: 'sub_1' },
};

interface Seen { url: string; method: string; headers: Record<string, string>; body: unknown }
const recorder = (status: number, payload: unknown) => {
  const seen: Seen[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    seen.push({ url, method: String(init.method), headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
    return new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { seen, fetcher };
};

async function main() {
  {
    const { seen, fetcher } = recorder(202, { accepted: 1, event_ids: [EVENT.eventId] });
    const r = await creemPort.reportUsage([EVENT], { [CREEM_KEY_ENV]: 'creem_live_k' }, fetcher);
    ok('ζωντανό κλειδί: ο ζωντανός διακομιστής', seen[0]?.url === 'https://api.creem.io/v1/events/ingest');
    ok('POST', seen[0]?.method === 'POST');
    ok('κεφαλίδα x-api-key', seen[0]?.headers['x-api-key'] === 'creem_live_k');
    ok('σώμα: { events: [...] } με τα ονόματα του παρόχου', JSON.stringify(seen[0]?.body) === JSON.stringify({
      events: [{
        name: 'properties_snapshot', customer_id: 'cust_1', event_id: 'properties:sub_1:2026-12-17:4',
        timestamp: '2026-12-17T09:30:00.000Z', properties: { properties: 4, subscription_id: 'sub_1' },
      }],
    }));
    ok('202: δεκτό, χωρίς σφάλμα', r.error === '' && r.accepted === 1 && r.warnings.length === 0);
  }
  {
    const { seen, fetcher } = recorder(202, { accepted: 1, event_ids: ['x'] });
    await creemPort.reportUsage([EVENT], { [CREEM_KEY_ENV]: 'creem_test_k' }, fetcher);
    ok('δοκιμαστικό κλειδί: ο δοκιμαστικός διακομιστής', seen[0]?.url === 'https://test-api.creem.io/v1/events/ingest');
  }
  {
    const { fetcher } = recorder(202, { accepted: 1, event_ids: ['x'], warnings: [{ index: 0, code: 'no_matching_meter', message: 'm' }] });
    const r = await creemPort.reportUsage([EVENT], { [CREEM_KEY_ENV]: 'creem_live_k' }, fetcher);
    ok('προειδοποίηση του παρόχου: ο κωδικός της', r.error === '' && r.warnings.join() === 'no_matching_meter');
  }
  {
    const { fetcher } = recorder(422, { error: { message: 'unknown customer' } });
    const r = await creemPort.reportUsage([EVENT], { [CREEM_KEY_ENV]: 'creem_live_k' }, fetcher);
    ok('422: σφάλμα, τίποτα δεκτό', r.error !== '' && r.accepted === 0);
  }
  {
    const { seen, fetcher } = recorder(202, {});
    const r = await creemPort.reportUsage([EVENT], {}, fetcher);
    ok('χωρίς κλειδί: καμία κλήση, σφάλμα με το όνομα της μεταβλητής', seen.length === 0 && r.error.includes(CREEM_KEY_ENV));
  }
  {
    const { seen, fetcher } = recorder(202, {});
    const r = await creemPort.reportUsage([], { [CREEM_KEY_ENV]: 'creem_live_k' }, fetcher);
    ok('κανένα γεγονός: καμία κλήση', seen.length === 0 && r.error === '' && r.accepted === 0);
    const many = Array.from({ length: 101 }, () => EVENT);
    const r2 = await creemPort.reportUsage(many, { [CREEM_KEY_ENV]: 'creem_live_k' }, fetcher);
    ok('πάνω από 100 σε μία κλήση: άρνηση πριν φύγει', seen.length === 0 && r2.error !== '');
  }

  console.log(fail ? `✗ creemUsage: ${fail} απέτυχαν από ${pass + fail}` : `✓ creemUsage: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
}
void main();
