// npx tsx lib/mydata/selfText.test.ts
//
// Η ΣΥΝΔΕΣΗ myDATA ΑΠΟ ΤΟΝ ΙΔΙΟ ΤΟΝ ΙΔΙΟΚΤΗΤΗ (7/12/2026): κείμενο με έκδοση
// και αποτύπωμα που ξέρει η βάση. Οδηγός με τα ονόματα των μενού της ΑΑΔΕ.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { MYDATA_SELF_VERSION, MYDATA_SELF_TITLE, MYDATA_SELF_POINTS, MYDATA_SELF_HEALTH, MYDATA_SELF_HASH, AADE_REMOVE_STEP, MYDATA_KEY_LINE, MYDATA_REGISTER_URL, MYDATA_SUBSCRIPTION_URL, MYDATA_NO_TAXIS, MYDATA_SELF_AUTO_POINT, AADE_MENU } from './selfText';
import { MYDATA_PRIVACY_HREF } from './consentText';
import { MYDATA_PENDING_DAYS } from './retention';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

const canonical = [MYDATA_SELF_VERSION, MYDATA_SELF_TITLE, ...MYDATA_SELF_POINTS, MYDATA_SELF_HEALTH, MYDATA_PRIVACY_HREF].join('\n');
ok('το αποτύπωμα είναι SHA-256 του κειμένου', createHash('sha256').update(canonical, 'utf8').digest('hex') === MYDATA_SELF_HASH);
ok('η έκδοση είναι ημερομηνία', /^\d{4}-\d{2}-\d{2}(\.\d{1,3})?$/.test(MYDATA_SELF_VERSION));

// Η βάση δέχεται τη σύνδεση μόνο με έκδοση και αποτύπωμα που ξέρει.
const migs = readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort();
const sql = migs.map(f => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n');
const fn = sql.lastIndexOf('create or replace function private.mydata_self_text_ok');
ok('η βάση ξέρει την έκδοση και το αποτύπωμα', fn > 0 && sql.slice(fn, fn + 800).includes(`'${MYDATA_SELF_VERSION}'`) && sql.slice(fn, fn + 800).includes(`'${MYDATA_SELF_HASH}'`));

const all = [MYDATA_SELF_TITLE, ...MYDATA_SELF_POINTS, MYDATA_SELF_HEALTH].join(' ');
// ΚΑΝΟΝΑΣ ΑΣΦΑΛΕΙΑΣ: οι κωδικοί TAXISnet δεν ζητούνται ποτέ από εμάς.
ok('λέει ότι οι κωδικοί TAXISnet δεν δίνονται ποτέ σε εμάς', /TAXISnet/.test(all) && /ποτέ/.test(all));
// Ε2β (απόφαση ιδιοκτήτη 7/12/2026): το κλειδί φυλάσσεται κρυπτογραφημένο,
// δεν το ξαναβλέπει κανείς και η «Αποσύνδεση» το διαγράφει.
ok('Ε2β: λέει ότι το κλειδί φυλάσσεται κρυπτογραφημένο', /φυλάσσεται κρυπτογραφημένο/.test(all));
ok('Ε2β: λέει ότι δεν το ξαναβλέπει κανείς', /δεν το ξαναβλέπει κανείς/.test(all));
ok('Ε2β: λέει ότι η «Αποσύνδεση» το διαγράφει', /Αποσύνδεση/.test(all) && /διαγράφει|σβήνει το κλειδί|σβήνουν το κλειδί/.test(all));
ok('Ε2β: νέα έκδοση μετά την 2026-12-07', (MYDATA_SELF_VERSION as string) !== '2026-12-07' && (MYDATA_SELF_VERSION as string) !== '2026-12-07.2');
ok('η γραμμή κατάστασης του κλειδιού', MYDATA_KEY_LINE === 'Το κλειδί φυλάσσεται κρυπτογραφημένο · Αποσύνδεση το διαγράφει');
// Απόφαση ιδιοκτήτη 11/12/2026: η άντληση γίνεται ΚΑΙ αυτόματα μία φορά την ημέρα.
// Το κείμενο το λέει ακριβώς, με τη διατύπωση που ζητήθηκε.
ok('λέει την καθημερινή αυτόματη άντληση', all.includes('Η άντληση γίνεται αυτόματα μία φορά την ημέρα και όποτε πατηθεί «Άντληση»· η αποσύνδεση τη σταματά αμέσως.'));
ok('η πρόταση της αυτόματης είναι μέσα στο κείμενο με αποτύπωμα', MYDATA_SELF_POINTS.includes(MYDATA_SELF_AUTO_POINT));
ok('ουδέτερη φωνή στο κείμενο', !/(^|[^\p{L}])(σου|σας|εσύ)(?=$|[^\p{L}])/u.test(all));
// ΠΥΛΗ ΣΥΝΑΙΝΕΣΗΣ: η τρέχουσα έκδοση καλύπτει την αυτόματη· η βάση ξέρει ΑΚΡΙΒΩΣ
// αυτές τις εκδόσεις (`private.mydata_self_auto_ok`) και η 2026-12-07.3 ΔΕΝ είναι μέσα:
// οι παλιές αποδοχές δεν καλύπτουν σιωπηλά την αυτόματη.
{
  const at = sql.lastIndexOf('create or replace function private.mydata_self_auto_ok');
  const body = at > 0 ? sql.slice(at, sql.indexOf('$$;', sql.indexOf('as $$', at)) + 3) : '';
  const inDb = [...body.matchAll(/'(\d{4}-\d{2}-\d{2}(?:\.\d{1,3})?)'/g)].map(m => m[1]).sort();
  ok('η βάση: η αυτόματη ισχύει ΜΟΝΟ για την τρέχουσα έκδοση', inDb.join() === MYDATA_SELF_VERSION);
  ok('η βάση: η 2026-12-07.3 ΔΕΝ καλύπτει την αυτόματη', !inDb.includes('2026-12-07.3'));
}
// Διατύπωση που ενέκρινε ο ιδιοκτήτης 11/12/2026: η αποσύνδεση σβήνει το κλειδί από
// το PROPERWISE· στην ΑΑΔΕ σβήνεται από τη λίστα «Χρήστες» (δεν το κάνουμε εμείς).
ok('η αποσύνδεση: από το PROPERWISE· στην ΑΑΔΕ από τη λίστα «Χρήστες»',
  all.includes('Η αποσύνδεση διαγράφει το κλειδί από το PROPERWISE. Στην ΑΑΔΕ σβήνεται από τη λίστα «Χρήστες».'));
ok('δεν υπόσχεται ότι το κλειδί σβήνεται μόνο του στην ΑΑΔΕ', !all.includes('Το κλειδί διαγράφεται και στην ΑΑΔΕ'));
ok('το κείμενο λέει «για το myDATA», όχι «REST API»', all.includes('το κλειδί που εκδίδει η ΑΑΔΕ για το myDATA.') && !/REST API/.test(all));
ok('λέει ότι μπορεί να αφορούν υγεία', /υγεία/.test(all));
ok('λέει ότι οι αποδείξεις λιανικής συνήθως δεν έρχονται', /αποδείξεις λιανικής/.test(all));
ok('λέει τον χρόνο από τη σταθερά', all.includes(`${MYDATA_PENDING_DAYS} ημέρες`));
ok('το τικ υγείας δεν μιλά για λογιστή', !/λογιστ/.test(MYDATA_SELF_HEALTH));

// Ο ΟΔΗΓΟΣ: τα ονόματα όπως τα γράφουν οι Συχνές Ερωτήσεις της ΑΑΔΕ
// («Εγγραφή στο myDATA REST API - Εξουσιοδοτήσεις», 22/02/2023, ερ. 3, 6, 7).
const names = Object.values(AADE_MENU) as string[];
for (const name of ['Υπηρεσίες προς Επιχειρήσεις', 'myDATA – Ηλεκτρονικά Βιβλία ΑΑΔΕ', 'Εγγραφή στο myDATA REST API', 'Νέα εγγραφή χρήστη', 'Προσθήκη χρήστη', 'Χρήστες', 'Subscription key']) {
  ok(`το μενού λέει «${name}»`, names.includes(name));
}
ok('η αφαίρεση στην ΑΑΔΕ λέει «Διαγραφή»', AADE_REMOVE_STEP.includes('Διαγραφή') && AADE_REMOVE_STEP.includes('Χρήστες'));

// Ο σύνδεσμος της εγγραφής πάει μόνο στην ΑΑΔΕ, με https.
ok('ο σύνδεσμος εγγραφής είναι της ΑΑΔΕ, με https', (() => { const u = new URL(MYDATA_REGISTER_URL); return u.protocol === 'https:' && /(^|\.)aade\.gr$/.test(u.hostname); })());
ok('η σελίδα εγγραφής στο REST API είναι της ΑΑΔΕ, με https, μέσα στην ίδια εφαρμογή', (() => { const u = new URL(MYDATA_SUBSCRIPTION_URL); return u.protocol === 'https:' && /(^|\.)aade\.gr$/.test(u.hostname) && MYDATA_SUBSCRIPTION_URL.startsWith(MYDATA_REGISTER_URL + '/'); })());
ok('η πρόταση για το TAXISnet: μόνο στην ΑΑΔΕ, ποτέ εδώ', /TAXISnet/.test(MYDATA_NO_TAXIS) && /μόνο στην ΑΑΔΕ/.test(MYDATA_NO_TAXIS) && /ποτέ/.test(MYDATA_NO_TAXIS));

console.log(`selfText: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
