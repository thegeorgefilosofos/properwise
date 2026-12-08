// npx tsx lib/mydata/selfText.test.ts
//
// Η ΣΥΝΔΕΣΗ myDATA ΑΠΟ ΤΟΝ ΙΔΙΟ ΤΟΝ ΙΔΙΟΚΤΗΤΗ (7/12/2026): κείμενο με έκδοση
// και αποτύπωμα που ξέρει η βάση. Οδηγός με τα ονόματα των μενού της ΑΑΔΕ.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { MYDATA_SELF_VERSION, MYDATA_SELF_TITLE, MYDATA_SELF_POINTS, MYDATA_SELF_HEALTH, MYDATA_SELF_HASH, AADE_STEPS, AADE_REMOVE_STEP, MYDATA_KEY_LINE, MYDATA_REGISTER_URL, MYDATA_NO_TAXIS } from './selfText';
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
ok('λέει ότι η λήψη γίνεται μόνο όταν την ξεκινά ο ίδιος', /μόνο όταν (την )?πατάς/.test(all));
ok('λέει ότι μπορεί να αφορούν υγεία', /υγεία/.test(all));
ok('λέει ότι οι αποδείξεις λιανικής συνήθως δεν έρχονται', /αποδείξεις λιανικής/.test(all));
ok('λέει τον χρόνο από τη σταθερά', all.includes(`${MYDATA_PENDING_DAYS} ημέρες`));
ok('το τικ υγείας δεν μιλά για λογιστή', !/λογιστ/.test(MYDATA_SELF_HEALTH));

// Ο ΟΔΗΓΟΣ: τα ονόματα όπως τα γράφουν οι Συχνές Ερωτήσεις της ΑΑΔΕ
// («Εγγραφή στο myDATA REST API - Εξουσιοδοτήσεις», 22/02/2023, ερ. 3, 6, 7).
const guide = AADE_STEPS.map(s => s.text).join(' ');
for (const name of ['Υπηρεσίες προς Επιχειρήσεις', 'myDATA – Ηλεκτρονικά Βιβλία ΑΑΔΕ', 'Εγγραφή στο myDATA REST API', 'Νέα εγγραφή', 'Χρήστες']) {
  ok(`ο οδηγός λέει «${name}»`, guide.includes(name));
}
ok('ο οδηγός είναι τρία βήματα', AADE_STEPS.length === 3);
ok('η αφαίρεση στην ΑΑΔΕ λέει «Διαγραφή»', AADE_REMOVE_STEP.includes('Διαγραφή') && AADE_REMOVE_STEP.includes('Χρήστες'));
ok('οι κωδικοί TAXISnet μπαίνουν μόνο στην ΑΑΔΕ', /TAXISnet/.test(guide) && /στην ΑΑΔΕ/.test(guide));

// Ο σύνδεσμος της εγγραφής πάει μόνο στην ΑΑΔΕ, με https.
ok('ο σύνδεσμος εγγραφής είναι της ΑΑΔΕ, με https', (() => { const u = new URL(MYDATA_REGISTER_URL); return u.protocol === 'https:' && /(^|\.)aade\.gr$/.test(u.hostname); })());
ok('η πρόταση για το TAXISnet: μόνο στην ΑΑΔΕ, ποτέ εδώ', /TAXISnet/.test(MYDATA_NO_TAXIS) && /μόνο στην ΑΑΔΕ/.test(MYDATA_NO_TAXIS) && /ποτέ/.test(MYDATA_NO_TAXIS));

console.log(`selfText: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
