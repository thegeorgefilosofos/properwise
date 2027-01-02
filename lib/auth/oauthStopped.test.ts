import { loginWasStopped, oauthStopped, stoppedLoginUrl } from './oauthStopped';

let bad = 0, n = 0;
const ok = (t: string, v: boolean) => { n++; if (!v) { bad++; console.error(`✗ ${t}`); } };
ok('ακύρωση από τη Σύνδεση, στο ερώτημα', oauthStopped('?oauth=login&error=access_denied', '') === 'login');
ok('ακύρωση από την Εγγραφή, στο θραύσμα', oauthStopped('?oauth=1', '#error=access_denied&error_code=x') === 'signup');
ok('κανονική επιστροφή', oauthStopped('?oauth=login', '#access_token=x') === null);
ok('σφάλμα χωρίς Google (σύνδεσμος που έληξε)', oauthStopped('?error=x', '') === null);
const u = stoppedLoginUrl('/login', 'plan=owner&cycle=year');
ok('η συνέχεια μένει', u.startsWith('/login?plan=owner&cycle=year'));
ok('η Σύνδεση το καταλαβαίνει', loginWasStopped(u.slice(u.indexOf('?'))));
ok('σκέτη Σύνδεση δεν λέει τίποτα', !loginWasStopped(''));
if (bad) process.exit(1);
console.log(`✓ oauthStopped: ${n} έλεγχοι πέρασαν`);
