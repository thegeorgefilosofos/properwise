// npx tsx lib/erevna/mail.test.ts
import { surveyMail, sendSurveyMail } from './mail';
import { SURVEY_TRIAL_WORDS } from '../legal/billingWords';
import { SURVEY_TRIAL_DAYS } from '../billing/plans';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const link = 'https://properwise.gr/signup?erevna=AbC_-123';
const m = surveyMail(link);
ok(m.subject === SURVEY_TRIAL_WORDS.mailSubject, 'το θέμα από το billingWords');
ok(m.subject.includes(String(SURVEY_TRIAL_DAYS)), 'το θέμα λέει τις ημέρες από τη σταθερά');
ok(m.text.includes(link) && m.html.includes(`href="${link}"`), 'ο σύνδεσμος και στο κείμενο και στο HTML');
ok(m.text.includes(SURVEY_TRIAL_WORDS.once), 'λέει ότι ισχύει για έναν λογαριασμό');
ok(!/!/.test(m.subject + m.text), 'χωρίς θαυμαστικά');
const evil = surveyMail('https://x.gr/?a="><script>');
ok(!evil.html.includes('<script>'), 'ο σύνδεσμος μπαίνει στο HTML με διαφυγή');

(async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fake = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response('{}', { status: 200 }); }) as unknown as typeof fetch;

  ok((await sendSurveyMail({ to: 'a@b.gr', link, apiKey: '' }, fake)).ok === false, 'χωρίς κλειδί δεν στέλνει');
  ok(calls.length === 0, 'χωρίς κλειδί καμία κλήση δικτύου');

  const sent = await sendSurveyMail({ to: 'a@b.gr', link, apiKey: 'k', key: 'erevna/123' }, fake);
  ok(sent.ok, 'με κλειδί στέλνει');
  const body = JSON.parse(String(calls[0]?.init.body ?? '{}'));
  ok(calls[0]?.url === 'https://api.resend.com/emails', 'στον πάροχο του αποθετηρίου');
  ok(body.to?.[0] === 'a@b.gr' && body.subject === m.subject, 'παραλήπτης και θέμα');
  const hdr = new Headers(calls[0]?.init.headers);
  ok(hdr.get('authorization') === 'Bearer k', 'το κλειδί στην κεφαλίδα');
  ok(hdr.get('idempotency-key') === 'erevna/123', 'ίδιο κλειδί επανάληψης, ένα email');

  const down = (async () => new Response('no', { status: 500 })) as unknown as typeof fetch;
  ok((await sendSurveyMail({ to: 'a@b.gr', link, apiKey: 'k' }, down)).ok === false, 'σφάλμα παρόχου γυρίζει ok: false');
  const thrown = (async () => { throw new Error('δίκτυο'); }) as unknown as typeof fetch;
  ok((await sendSurveyMail({ to: 'a@b.gr', link, apiKey: 'k' }, thrown)).ok === false, 'κομμένο δίκτυο γυρίζει ok: false, δεν πετά');

  console.log(`\nerevna/mail — ${p} passed, ${f} failed`);
  if (f > 0) process.exit(1);
  console.log('όλα πέρασαν');
})();
