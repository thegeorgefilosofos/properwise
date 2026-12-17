// npx tsx lib/billing/usageClient.test.ts
// Ο πίνακας ζητά αναφορά μόνο όταν αλλάζει το πλήθος· και μόνο με ανοιχτό διακόπτη.
import { countChanged, reportPropertyCount } from './usageClient';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('  ✗ ' + n); } };

ok('πρώτη ανάγνωση: όχι αλλαγή', countChanged(null, 3) === false);
ok('ίδιο πλήθος: όχι αλλαγή', countChanged(3, 3) === false);
ok('νέο ακίνητο: αλλαγή', countChanged(3, 4) === true);
ok('διαγραφή: αλλαγή', countChanged(4, 3) === true);
ok('διαγραφή του τελευταίου: αλλαγή', countChanged(1, 0) === true);

const calls: { url: string; init?: RequestInit }[] = [];
const fetcher = (async (url: string, init?: RequestInit) => { calls.push({ url, init }); return new Response('{}'); }) as unknown as typeof fetch;
reportPropertyCount(false, fetcher);
ok('κλειστός διακόπτης: κανένα αίτημα', calls.length === 0);
reportPropertyCount(true, fetcher);
ok('ανοιχτός: ένα POST χωρίς σώμα (το πλήθος το μετρά ο διακομιστής)',
  calls.length === 1 && calls[0].url === '/api/billing/usage' && calls[0].init?.method === 'POST' && calls[0].init?.body === undefined);
const throwing = (() => { throw new Error('offline'); }) as unknown as typeof fetch;
let threw = false;
try { reportPropertyCount(true, throwing); } catch { threw = true; }
ok('χωρίς δίκτυο: δεν πετά', !threw);
const rejecting = (async () => { throw new Error('offline'); }) as unknown as typeof fetch;
try { reportPropertyCount(true, rejecting); } catch { threw = true; }
ok('απόρριψη: δεν πετά', !threw);

setTimeout(() => {
  console.log(fail ? `✗ usageClient: ${fail} απέτυχαν από ${pass + fail}` : `✓ usageClient: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
}, 10);
