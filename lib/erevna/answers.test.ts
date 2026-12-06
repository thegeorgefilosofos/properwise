// npx tsx lib/erevna/answers.test.ts
// Ο έλεγχος των απαντήσεων πριν φτάσουν στη βάση· και η συμφωνία του με τους
// περιορισμούς της στήλης στη μετανάστευση.
import { readFileSync, readdirSync } from 'node:fs';
import {
  checkSurveyAnswers, PROPERTY_COUNTS, USES, TIME_SINKS, MAX_TIME_SINKS, WISH_MAX, QUESTION_COUNT,
} from './answers';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const good = { properties: '2-3', uses: ['long', 'short'], timeSinks: ['enfia', 'mydata'], accountant: true, wish: '  Να μου θυμίζει τις προθεσμίες  ', email: ' Maria@Example.gr ' };

const r = checkSurveyAnswers(good);
ok(r.ok, 'πλήρεις απαντήσεις περνούν');
if (r.ok) {
  ok(r.value.properties === '2-3', 'το πλήθος μένει ίδιο');
  ok(r.value.uses.join() === 'long,short', 'οι χρήσεις μένουν ίδιες');
  ok(r.value.timeSinks.join() === 'enfia,mydata', 'οι δυσκολίες μένουν ίδιες');
  ok(r.value.accountant === true, 'ο λογιστής μένει ναι');
  ok(r.value.wish === 'Να μου θυμίζει τις προθεσμίες', 'το κείμενο χωρίς κενά στις άκρες');
  ok(r.value.email === 'maria@example.gr', 'το email σε πεζά, χωρίς κενά');
}

const minimal = checkSurveyAnswers({ properties: '1', uses: ['own'], timeSinks: ['rent'], accountant: false });
ok(minimal.ok && minimal.value.wish === null && minimal.value.email === null, 'χωρίς κείμενο και email: null και στα δύο');
const blank = checkSurveyAnswers({ ...good, wish: '   ', email: '' });
ok(blank.ok && blank.value.wish === null && blank.value.email === null, 'κενά πεδία γίνονται null');
const dup = checkSurveyAnswers({ ...good, uses: ['long', 'long'] });
ok(dup.ok && dup.value.uses.join() === 'long', 'διπλή επιλογή μετρά μία φορά');

const bad = (o: Record<string, unknown>, why: string) => ok(!checkSurveyAnswers(o).ok, why);
bad({ ...good, properties: '5' }, 'άγνωστο πλήθος κόβεται');
bad({ ...good, properties: undefined }, 'χωρίς πλήθος κόβεται');
bad({ ...good, uses: [] }, 'χωρίς χρήση κόβεται');
bad({ ...good, uses: ['long', 'hotel'] }, 'άγνωστη χρήση κόβεται');
bad({ ...good, uses: 'long' }, 'χρήση που δεν είναι λίστα κόβεται');
bad({ ...good, timeSinks: [] }, 'χωρίς δυσκολία κόβεται');
bad({ ...good, timeSinks: ['enfia', 'e2', 'rent'] }, `πάνω από ${MAX_TIME_SINKS} δυσκολίες κόβονται`);
bad({ ...good, timeSinks: ['taxes'] }, 'άγνωστη δυσκολία κόβεται');
bad({ ...good, accountant: 'ναι' }, 'λογιστής που δεν είναι ναι ή όχι κόβεται');
bad({ ...good, wish: 'α'.repeat(WISH_MAX + 1) }, `κείμενο πάνω από ${WISH_MAX} χαρακτήρες κόβεται`);
bad({ ...good, wish: 42 }, 'κείμενο που δεν είναι κείμενο κόβεται');
bad({ ...good, email: 'maria' }, 'email χωρίς @ κόβεται');
bad({ ...good, email: 'a@b' }, 'email χωρίς τομέα κόβεται');
bad({ ...good, email: `${'a'.repeat(250)}@b.gr` }, 'email πάνω από 254 χαρακτήρες κόβεται');
bad(null as unknown as Record<string, unknown>, 'κενό σώμα κόβεται');
const err = checkSurveyAnswers({ ...good, email: 'maria' });
ok(!err.ok && /email/.test(err.error), 'το μήνυμα λέει ποιο πεδίο φταίει');

ok(PROPERTY_COUNTS.map(o => o.id).join() === '1,2-3,4-10,10+', 'τα τέσσερα πλήθη της έρευνας');
ok(USES.length === 4 && TIME_SINKS.length === 6, 'τέσσερις χρήσεις, έξι δυσκολίες');
ok(QUESTION_COUNT === 6, 'έξι ερωτήσεις');
ok(MAX_TIME_SINKS === 2, 'έως δύο δυσκολίες');

// Η ΒΑΣΗ ΚΡΙΝΕΙ ΜΕ ΤΙΣ ΙΔΙΕΣ ΤΙΜΕΣ. Αλλιώς μια νέα επιλογή περνά εδώ και
// σκάει στο insert, με τον επισκέπτη να βλέπει «δεν αποθηκεύτηκε».
const mig = readdirSync('supabase/migrations').find(n => n.endsWith('_i_erevna_idioktiton.sql'));
ok(!!mig, 'υπάρχει η μετανάστευση της έρευνας');
const sql = mig ? readFileSync(`supabase/migrations/${mig}`, 'utf8') : '';
const list = (ids: readonly { id: string }[]) => ids.map(o => `'${o.id}'`).join(', ');
ok(sql.includes(`properties in (${list(PROPERTY_COUNTS)})`), 'η βάση δέχεται τα ίδια πλήθη');
ok(sql.includes(`uses <@ array[${list(USES)}]`), 'η βάση δέχεται τις ίδιες χρήσεις');
ok(sql.includes(`time_sinks <@ array[${list(TIME_SINKS)}]`), 'η βάση δέχεται τις ίδιες δυσκολίες');
ok(sql.includes(`cardinality(time_sinks) between 1 and ${MAX_TIME_SINKS}`), 'η βάση κόβει πάνω από δύο δυσκολίες');
ok(sql.includes(`char_length(wish) <= ${WISH_MAX}`), 'η βάση κόβει το ίδιο μήκος κειμένου');

console.log(`\nerevna/answers — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
