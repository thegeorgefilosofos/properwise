// npx tsx lib/erevna/submit.test.ts
// Η ενέργεια app/erevna/actions.ts χωρίς δίκτυο: όριο, έλεγχος, βάση, email.
import { submitSurvey, type SubmitDeps } from './submit';
import { createLimiter } from './limiter';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const body = { segment: 'long', profile: '1', lastTask: 'long-late', friction: 'waiting', story: null, tools: ['sheet'], hours: 'h1-3', spend: 'low', wtp: 'solo', email: 'a@b.gr' };

function deps(over: Partial<SubmitDeps> = {}) {
  const calls = { rpc: [] as unknown[], mail: [] as unknown[] };
  const d: SubmitDeps = {
    limiter: createLimiter({ limit: 2, windowMs: 60_000, maxKeys: 10 }),
    mint: () => ({ code: 'C'.repeat(43), hash: 'f'.repeat(64) }),
    rpc: async (fn, args) => { calls.rpc.push({ fn, args }); return { data: 'id-1', error: null }; },
    mail: async (to, link, key) => { calls.mail.push({ to, link, key }); return { ok: true }; },
    link: code => `https://properwise.gr/signup?erevna=${code}`,
    ...over,
  };
  return { d, calls };
}

(async () => {
  const { d, calls } = deps();
  const r = await submitSurvey(d, { key: '1.1.1.1', body });
  ok(r.status === 200, `πλήρης απάντηση: 200 (${r.status})`);
  ok(r.body.ok === true && r.body.link === `https://properwise.gr/signup?erevna=${'C'.repeat(43)}`, 'γυρίζει τον σύνδεσμο με τον κωδικό');
  ok(r.body.ok === true && r.body.mailed === true, 'λέει ότι το email έφυγε');
  const rpc = calls.rpc[0] as { fn: string; args: Record<string, unknown> };
  ok(rpc.fn === 'survey_submit', 'καλεί τη survey_submit');
  ok(rpc.args.p_code_hash === 'f'.repeat(64), 'στη βάση πάει το hash');
  ok(!JSON.stringify(rpc.args).includes('C'.repeat(43)), 'ο κωδικός δεν φτάνει ποτέ στη βάση');
  ok(rpc.args.p_segment === 'long' && rpc.args.p_last_task === 'long-late' && (rpc.args.p_tools as string[]).join() === 'sheet' && rpc.args.p_wtp === 'solo', 'οι απαντήσεις φτάνουν καθαρές');
  // ΤΟ EMAIL ΔΕΝ ΑΠΟΘΗΚΕΥΕΤΑΙ: χρησιμεύει μόνο για να φύγει ο σύνδεσμος. Στη
  // βάση δεν θα έφευγε με τη διαγραφή λογαριασμού (20260818100000).
  ok(!('p_email' in rpc.args) && !JSON.stringify(rpc.args).includes('a@b.gr'), 'το email δεν φτάνει στη βάση');
  ok((calls.mail[0] as { to: string }).to === 'a@b.gr', 'το email πάει μόνο στην αποστολή');
  ok((calls.mail[0] as { key: string }).key === 'erevna/id-1', 'κλειδί επανάληψης από τη γραμμή της βάσης');

  // Χωρίς email: ούτε αποστολή.
  const { d: d2, calls: c2 } = deps();
  const r2 = await submitSurvey(d2, { key: 'k', body: { ...body, email: '' } });
  ok(r2.status === 200 && c2.mail.length === 0 && r2.body.ok === true && r2.body.mailed === false, 'χωρίς email δεν στέλνει τίποτα');

  // Το email απέτυχε: η έρευνα πέτυχε, ο σύνδεσμος φαίνεται.
  const { d: d3 } = deps({ mail: async () => ({ ok: false }) });
  const r3 = await submitSurvey(d3, { key: 'k', body });
  ok(r3.status === 200 && r3.body.ok === true && r3.body.mailed === false && !!r3.body.link, 'email που δεν έφυγε δεν χαλά την απάντηση');

  // Λάθος απαντήσεις: 400, καμία κλήση στη βάση.
  const { d: d4, calls: c4 } = deps();
  const r4 = await submitSurvey(d4, { key: 'k', body: { ...body, profile: 'πολλά' } });
  ok(r4.status === 400 && c4.rpc.length === 0, 'άκυρες απαντήσεις: 400, χωρίς βάση');

  // Όριο ανά διεύθυνση.
  const { d: d5, calls: c5 } = deps();
  await submitSurvey(d5, { key: 'ίδιος', body });
  await submitSurvey(d5, { key: 'ίδιος', body });
  const r5 = await submitSurvey(d5, { key: 'ίδιος', body });
  ok(r5.status === 429 && c5.rpc.length === 2, 'η τρίτη από την ίδια διεύθυνση: 429, χωρίς βάση');

  // Ταβάνι της βάσης.
  const { d: d6 } = deps({ rpc: async () => ({ data: null, error: { message: 'rate_limited' } }) });
  ok((await submitSurvey(d6, { key: 'k', body })).status === 429, 'rate_limited της βάσης: 429');

  // Η βάση έπεσε.
  const { d: d7, calls: c7 } = deps({ rpc: async () => ({ data: null, error: { message: 'boom' } }) });
  const r7 = await submitSurvey(d7, { key: 'k', body });
  ok(r7.status === 503 && c7.mail.length === 0 && r7.body.ok === false, 'σφάλμα βάσης: 503, χωρίς email και χωρίς σύνδεσμο');

  // Παγίδα για ρομπότ: γεμάτο κρυφό πεδίο, καμία εγγραφή, ίδια απάντηση χωρίς σύνδεσμο.
  const { d: d8, calls: c8 } = deps();
  const r8 = await submitSurvey(d8, { key: 'k', body: { ...body, hp: 'http://spam' } });
  ok(r8.status === 200 && c8.rpc.length === 0 && r8.body.ok === true && r8.body.link === null, 'το κρυφό πεδίο δεν γράφει τίποτα');

  console.log(`\nerevna/submit — ${p} passed, ${f} failed`);
  if (f > 0) process.exit(1);
  console.log('όλα πέρασαν');
})();
