// npx tsx lib/supabase/writeSignal.test.ts
//
// ΚΑΘΕ ΕΓΓΡΑΦΗ ΠΟΥ ΑΛΛΑΖΕΙ ΟΣΑ ΔΕΙΧΝΕΙ ΤΟ ΚΕΛΥΦΟΣ ΤΟ ΛΕΕΙ (αξιολόγηση #746,
// 11/12/2026). Το «Έγινε» της Επισκόπησης (lib/home/markDone.ts) έκλεινε την
// προθεσμία και η κουκκίδα εκπρόθεσμου και οι «Προθεσμίες» του ⌘K έμεναν ως
// είχαν. Εδώ κλειδώνει ότι ένα πετυχημένο POST/PATCH/DELETE στους πίνακες του
// κελύφους στέλνει σήμα, ενώ ανάγνωση, αποτυχία ή άλλος πίνακας όχι.
import { withWriteSignal, shellTableOf } from './writeSignal';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = '') => {
  if (cond) pass++; else { fail++; console.error(`✗ ${name}${extra ? ` (${extra})` : ''}`); }
};

const BASE = 'https://x.supabase.co/rest/v1/';
const reply = (status: number) => (async () => new Response(null, { status })) as typeof fetch;

async function signals(status: number, url: string, method?: string): Promise<string[]> {
  const seen: string[] = [];
  const f = withWriteSignal(reply(status), t => seen.push(t));
  await f(url, method ? { method } : undefined);
  return seen;
}

(async () => {
  ok('PATCH στο calendar_events → σήμα', (await signals(204, `${BASE}calendar_events?id=eq.1`, 'PATCH')).join() === 'calendar_events');
  ok('POST στο expenses → σήμα', (await signals(201, `${BASE}expenses`, 'POST')).join() === 'expenses');
  ok('DELETE στο property_documents → σήμα', (await signals(204, `${BASE}property_documents?id=eq.1`, 'DELETE')).join() === 'property_documents');
  ok('μικρά γράμματα στη μέθοδο → σήμα', (await signals(204, `${BASE}tenants?id=eq.1`, 'patch')).join() === 'tenants');
  ok('GET → κανένα σήμα', (await signals(200, `${BASE}calendar_events?select=*`)).length === 0);
  ok('HEAD → κανένα σήμα', (await signals(200, `${BASE}contacts`, 'HEAD')).length === 0);
  ok('αποτυχία 4xx → κανένα σήμα', (await signals(409, `${BASE}calendar_events`, 'POST')).length === 0);
  ok('αποτυχία 5xx → κανένα σήμα', (await signals(500, `${BASE}expenses`, 'PATCH')).length === 0);
  ok('άλλος πίνακας → κανένα σήμα', (await signals(204, `${BASE}calendar_events_archive`, 'PATCH')).length === 0);
  ok('auth → κανένα σήμα', (await signals(200, 'https://x.supabase.co/auth/v1/user', 'PUT')).length === 0);
  ok('RPC → κανένα σήμα', (await signals(200, `${BASE}rpc/calendar_events`, 'POST')).length === 0);

  // Η απάντηση φτάνει αμετάβλητη και ένα σφάλμα σύνδεσης ανεβαίνει χωρίς σήμα.
  const seen: string[] = [];
  const res = await withWriteSignal(reply(201), t => seen.push(t))(`${BASE}contacts`, { method: 'POST' });
  ok('η απάντηση επιστρέφεται όπως ήρθε', res.status === 201);
  let threw = false;
  const broken = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
  try { await withWriteSignal(broken, t => seen.push(t))(`${BASE}contacts`, { method: 'POST' }); } catch { threw = true; }
  ok('σφάλμα σύνδεσης ανεβαίνει χωρίς σήμα', threw && seen.length === 1);
  // Σήμα που πετάει δεν χαλάει την εγγραφή.
  const loud = withWriteSignal(reply(204), () => { throw new Error('listener'); });
  ok('ακροατής που πετάει δεν χαλάει την εγγραφή', (await loud(`${BASE}expenses`, { method: 'DELETE' })).status === 204);

  ok('shellTableOf: Request με μέθοδο', shellTableOf(new Request(`${BASE}tenants?id=eq.2`, { method: 'PATCH' })) === 'tenants');
  ok('shellTableOf: URL ως αντικείμενο', shellTableOf(new URL(`${BASE}expenses`), { method: 'POST' }) === 'expenses');

  console.log(`writeSignal: ${pass} ✓, ${fail} ✗`);
  if (fail) process.exit(1);
})();
