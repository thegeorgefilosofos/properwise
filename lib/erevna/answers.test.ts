// npx tsx lib/erevna/answers.test.ts
// Ο έλεγχος των απαντήσεων πριν φτάσουν στη βάση, η διαδρομή ανά ομάδα και η
// συμφωνία με τους περιορισμούς των στηλών στη μετανάστευση.
import { readFileSync, readdirSync } from 'node:fs';
import {
  checkSurveyAnswers, pathFor, textFor, SEGMENTS, FRICTIONS, SPEND_IDS, WTP_IDS, TASK_BY, PROFILE_BY, TOOLS_BY, HOURS_BY,
  STORY_MAX, MAX_QUESTIONS, NONE, WTP_PLANS, wtpIdsFor, type Step,
} from './answers';
import { spendOptions, wtpOptions } from './money';
import { PLANS } from '../billing/plans';
import { fe } from '../core/format';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const owner = {
  segment: 'long', profile: '2-3', lastTask: 'long-late', friction: 'waiting',
  story: '  Ο ενοικιαστής άργησε δύο μήνες  ', tools: ['accountant', 'sheet'], hours: 'h1-3', spend: 'mid', wtp: 'owner',
  email: ' Maria@Example.gr ',
};
const tenant = { segment: 'tenant', profile: 't-private', lastTask: 'ten-refund', friction: 'rules', story: null, email: '' };

const r = checkSurveyAnswers(owner);
ok(r.ok, 'πλήρεις απαντήσεις ιδιοκτήτη περνούν');
if (r.ok) {
  ok(r.value.segment === 'long' && r.value.profile === '2-3' && r.value.lastTask === 'long-late', 'ομάδα, πλήθος, δουλειά ίδια');
  ok(r.value.tools?.join() === 'accountant,sheet', 'τα εργαλεία μένουν ίδια');
  ok(r.value.story === 'Ο ενοικιαστής άργησε δύο μήνες', 'η ιστορία χωρίς κενά στις άκρες');
  ok(r.value.email === 'maria@example.gr', 'το email σε πεζά, χωρίς κενά');
}
const t = checkSurveyAnswers(tenant);
ok(t.ok && t.value.tools === null && t.value.wtp === null && t.value.email === null, 'ο ενοικιαστής χωρίς τις ερωτήσεις ιδιοκτήτη');
const tEmpty = checkSurveyAnswers({ ...tenant, tools: [], hours: null, spend: '', wtp: undefined });
ok(tEmpty.ok, 'κενές τιμές για ό,τι δεν ρωτήθηκε περνούν');
const none = checkSurveyAnswers({ ...owner, lastTask: NONE, friction: null, story: null });
ok(none.ok && none.value.friction === null && none.value.story === null, '«τίποτα»: χωρίς καθυστέρηση και ιστορία');
const dup = checkSurveyAnswers({ ...owner, tools: ['sheet', 'sheet'] });
ok(dup.ok && dup.value.tools?.join() === 'sheet', 'διπλή επιλογή μετρά μία φορά');
const blank = checkSurveyAnswers({ ...owner, story: '   ', email: '' });
ok(blank.ok && blank.value.story === null && blank.value.email === null, 'κενά πεδία γίνονται null');

const bad = (o: Record<string, unknown>, why: string) => ok(!checkSurveyAnswers(o).ok, why);
bad({ ...owner, segment: 'investor' }, 'άγνωστη ομάδα κόβεται');
bad({ ...owner, profile: 'm11-50' }, 'πλήθος διαχειριστή σε ιδιοκτήτη κόβεται');
bad({ ...owner, lastTask: 'short-fee' }, 'δουλειά άλλης ομάδας κόβεται');
bad({ ...owner, friction: null }, 'δουλειά χωρίς «τι σε καθυστέρησε» κόβεται');
bad({ ...owner, lastTask: NONE }, '«τίποτα» με «τι σε καθυστέρησε» κόβεται');
bad({ ...owner, tools: [] }, 'χωρίς εργαλείο κόβεται');
bad({ ...owner, tools: ['pms'] }, 'εργαλείο βραχυχρόνιας σε μακροχρόνια κόβεται');
bad({ ...owner, tools: 'sheet' }, 'εργαλεία που δεν είναι λίστα κόβονται');
bad({ ...owner, hours: 'h40-100' }, 'ώρες διαχειριστή σε ιδιοκτήτη κόβονται');
bad({ ...owner, spend: 'πολλά' }, 'άγνωστα έξοδα κόβονται');
bad({ ...owner, wtp: undefined }, 'χωρίς «πόσα θα έδινες» κόβεται');
bad({ ...tenant, wtp: 'solo' }, 'ενοικιαστής με «πόσα θα έδινες» κόβεται');
bad({ ...tenant, tools: ['sheet'] }, 'ενοικιαστής με εργαλεία κόβεται');
bad({ ...owner, story: 'α'.repeat(STORY_MAX + 1) }, `ιστορία πάνω από ${STORY_MAX} χαρακτήρες κόβεται`);
bad({ ...owner, story: 42 }, 'ιστορία που δεν είναι κείμενο κόβεται');
bad({ ...owner, email: 'maria' }, 'email χωρίς @ κόβεται');
bad({ ...owner, email: 'a@b' }, 'email χωρίς τομέα κόβεται');
bad({ ...owner, email: `${'a'.repeat(250)}@b.gr` }, 'email πάνω από 254 χαρακτήρες κόβεται');
bad(null as unknown as Record<string, unknown>, 'κενό σώμα κόβεται');
const err = checkSurveyAnswers({ ...owner, email: 'maria' });
ok(!err.ok && /email/.test(err.error), 'το μήνυμα λέει ποιο πεδίο φταίει');

// ── Η διαδρομή ─────────────────────────────────────────────────────────────
const path = (s: Parameters<typeof pathFor>[0], task: string) => pathFor(s, task).join(',');
ok(path('long', 'long-late') === 'segment,profile,lastTask,friction,story,tools,hours,spend,wtp,email', 'ιδιοκτήτης: δέκα οθόνες');
ok(path('long', NONE) === 'segment,profile,lastTask,tools,hours,spend,wtp,email', '«τίποτα»: χωρίς καθυστέρηση και ιστορία');
ok(path('tenant', 'ten-refund') === 'segment,profile,lastTask,friction,story,email', 'ενοικιαστής: έξι οθόνες');
ok(MAX_QUESTIONS === 10, 'το πολύ δέκα οθόνες');
ok(SEGMENTS.map(s => s.label).join() === 'Ιδιοκατοίκηση,Μακροχρόνια μίσθωση,Βραχυχρόνια μίσθωση,Διαχειριστής,Ενοικιαστής', 'οι πέντε ομάδες με τη σειρά');

// ── Ποιότητα της ερώτησης ──────────────────────────────────────────────────
// Κάθε ερώτηση ανά ομάδα: τίτλος με ερωτηματικό ή τελεία, χωρίς θαυμαστικό.
// Κάθε κλειστή ερώτηση έως εννέα επιλογές (τα ψηφία 1 έως 9 του πληκτρολογίου).
const steps: Exclude<Step, 'email'>[] = ['segment', 'profile', 'lastTask', 'friction', 'story', 'tools', 'hours', 'spend', 'wtp'];
for (const s of SEGMENTS.map(x => x.id)) {
  for (const st of steps) {
    const q = textFor(st, s);
    ok(q.title.length > 0 && /[;.]$/.test(q.title) && !/!/.test(q.title + (q.hint ?? '')), `${s}/${st}: τίτλος χωρίς θαυμαστικό`);
  }
  ok(TASK_BY[s].length <= 9 && PROFILE_BY[s].length <= 9, `${s}: έως εννέα επιλογές`);
  ok(TASK_BY[s][TASK_BY[s].length - 1].id === NONE, `${s}: τελευταία επιλογή «τίποτα τον τελευταίο χρόνο»`);
  if (s !== 'tenant') ok(TOOLS_BY[s].length <= 9 && HOURS_BY[s].length === 4, `${s}: εργαλεία και τέσσερις ζώνες ωρών`);
}

// ── Τα ποσά από τον κώδικα ─────────────────────────────────────────────────
const w = wtpOptions();
// Το «owner» έχει την ίδια τιμή εκκίνησης με το «solo» (A4): μία ζώνη ανά τιμή.
const OFFERED = WTP_PLANS.filter(id => id !== 'owner');
ok(w.map(o => o.id).join() === 'nothing,solo,agency,office,above', 'πέντε ζώνες για το «πόσα θα έδινες»');
OFFERED.forEach((id, i) => ok(w[i + 1].label === `Έως ${fe(PLANS[id].priceMonthly)}`, `η ζώνη ${id} με την τιμή του PLANS`));
ok(OFFERED.every((id, i) => i === 0 || PLANS[id].priceMonthly > PLANS[OFFERED[i - 1]].priceMonthly), 'οι τιμές ανεβαίνουν');
ok(!w.some(o => Object.values(PLANS).some(pl => o.label.includes(pl.name))), 'κανένα όνομα πακέτου στις επιλογές');
ok(spendOptions().length === 6, 'έξι ζώνες εξόδων');

// ── Q9: οι ιδιοκτήτες με 1–3 ακίνητα δεν βλέπουν το πακέτο γραφείου ─────────
// Απόφαση ιδιοκτήτη 07/12/2026: η λίστα τους σταματά στην τιμή του «agency».
const SMALL = 'nothing,solo,owner,agency,above';
const SMALL_OFFERED = 'nothing,solo,agency,above';
const FULL = 'nothing,solo,owner,agency,office,above';
for (const seg of ['own', 'long', 'short'] as const) {
  for (const prof of ['1', '2-3']) ok(wtpIdsFor(seg, prof).join() === SMALL, `${seg}/${prof}: χωρίς το πακέτο γραφείου`);
  for (const prof of ['4-10', '10+']) ok(wtpIdsFor(seg, prof).join() === FULL, `${seg}/${prof}: πλήρης λίστα`);
}
ok(wtpIdsFor('manager', 'm1-10').join() === FULL, 'ο διαχειριστής κρατά την πλήρη λίστα');
const small = wtpOptions(true);
ok(small.map(o => o.id).join() === SMALL_OFFERED, 'οι επιλογές των μικρών: μέχρι το agency και «πάνω από»');
ok(small[3].label === `Πάνω από ${fe(PLANS.agency.priceMonthly)}`, 'το «πάνω από» των μικρών με την τιμή του agency από το PLANS');
ok(!small.some(o => o.label.includes(fe(PLANS.office.priceMonthly))), 'η τιμή του office δεν φαίνεται στους μικρούς');
ok(wtpOptions().map(o => o.id).join() === 'nothing,solo,agency,office,above', 'χωρίς όρισμα η πλήρης λίστα');
const smallOffice = checkSurveyAnswers({ ...owner, profile: '2-3', wtp: 'office' });
ok(!smallOffice.ok, 'ιδιοκτήτης με 2–3 ακίνητα δεν στέλνει «office»');
ok(checkSurveyAnswers({ ...owner, profile: '2-3', wtp: 'agency' }).ok, 'ιδιοκτήτης με 2–3 ακίνητα στέλνει «agency»');
ok(checkSurveyAnswers({ ...owner, profile: '4-10', wtp: 'office' }).ok, 'ιδιοκτήτης με 4+ ακίνητα στέλνει «office»');
ok(checkSurveyAnswers({ ...owner, segment: 'manager', profile: 'm1-10', lastTask: 'mgr-rent', tools: ['sheet'], hours: 'h-lt10', wtp: 'office' }).ok, 'ο διαχειριστής στέλνει «office»');

// Η ΒΑΣΗ ΚΡΙΝΕΙ ΜΕ ΤΙΣ ΙΔΙΕΣ ΤΙΜΕΣ. Αλλιώς μια νέα επιλογή περνά εδώ και
// σκάει στο insert, με τον επισκέπτη να βλέπει «δεν αποθηκεύτηκε».
const mig = readdirSync('supabase/migrations').find(n => n.endsWith('_i_erevna_idioktiton.sql'));
ok(!!mig, 'υπάρχει η μετανάστευση της έρευνας');
const sql = mig ? readFileSync(`supabase/migrations/${mig}`, 'utf8') : '';
// Ολα τα αναγνωριστικά κάθε στήλης, από όλες τις ομάδες, ως σύνολο.
const all = (lists: (readonly { id: string }[])[]) => new Set(lists.flatMap(l => l.map(o => o.id)));
const SEGS = SEGMENTS.map(s => s.id);
const OWNERS = SEGS.filter(s => s !== 'tenant') as Exclude<(typeof SEGS)[number], 'tenant'>[];
const columns: Record<string, Set<string>> = {
  segment: new Set(SEGS),
  profile: all(SEGS.map(s => PROFILE_BY[s])),
  last_task: all(SEGS.map(s => TASK_BY[s])),
  friction: all([FRICTIONS]),
  tools: all(OWNERS.map(s => TOOLS_BY[s])),
  hours: all(OWNERS.map(s => HOURS_BY[s])),
  spend: new Set(SPEND_IDS),
  wtp: new Set(WTP_IDS),
};
const same = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every(x => b.has(x));
for (const [col, want] of Object.entries(columns)) {
  const m = col === 'tools' ? sql.match(/tools <@ array\[([^\]]*)\]/) : sql.match(new RegExp(`\\b${col} in \\(([^)]*)\\)`));
  const got = new Set((m?.[1] ?? '').split(',').map(x => x.trim().replace(/^'|'$/g, '')).filter(Boolean));
  ok(same(got, want), `η βάση δέχεται τις ίδιες τιμές στο ${col}`);
}
ok(sql.includes(`char_length(story) <= ${STORY_MAX}`), 'η βάση κόβει το ίδιο μήκος ιστορίας');

console.log(`\nerevna/answers — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
