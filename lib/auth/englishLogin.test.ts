// npx tsx lib/auth/englishLogin.test.ts
import { readFileSync } from 'node:fs';
import { keepEnglish } from './englishLogin';

let fail = 0, n = 0;
const ok = (name: string, c: boolean) => { n++; if (!c) { fail++; console.error('✗ ' + name); } };
async function run(meta: Record<string, unknown> | null, error: unknown = null) {
  const wrote: unknown[] = [], cookie: string[] = [];
  await keepEnglish({ auth: {
    getUser: async () => ({ data: { user: { user_metadata: meta } } }),
    updateUser: async a => { wrote.push(a.data.app_locale); return { error }; },
  } }, l => cookie.push(l));
  return { wrote: wrote.join(), cookie: cookie.join() };
}
void (async () => {
  const fresh = await run({ full_name: 'Jane' });
  ok('χωρίς επιλογή: αγγλικά στον λογαριασμό και στη συσκευή', fresh.wrote === 'en' && fresh.cookie === 'en');
  const el = await run({ app_locale: 'el' });
  ok('η ελληνική επιλογή δεν αλλάζει', el.wrote === '' && el.cookie === '');
  ok('αποτυχία εγγραφής: κανένα cookie', (await run(null, new Error('x'))).cookie === '');
  const login = readFileSync('app/login/page.tsx', 'utf8');
  ok('και οι δύο δρόμοι της σύνδεσης το καλούν πριν φύγουν', (login.match(/await openInEnglish\(supabase\)[\s\S]{0,1200}?hardNavigate\(afterSignIn\(\)\)/g) ?? []).length === 2);
  ok('και η επιστροφή από Google', /oauth === 'login'\) \{\s*if \(A\) await import\('@\/lib\/auth\/englishLogin'\)/.test(readFileSync('app/signup/page.tsx', 'utf8')));
  console.log(`${n - fail} πέρασαν, ${fail} απέτυχαν`);
  if (fail) process.exit(1);
})();
