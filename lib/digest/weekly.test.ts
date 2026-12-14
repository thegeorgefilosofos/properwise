// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ: ΤΙ ΜΠΑΙΝΕΙ, ΠΟΥ ΟΔΗΓΕΙ, ΠΟΤΕ ΔΕΝ ΦΕΥΓΕΙ ΤΙΠΟΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Κανένας αριθμός δεν γράφεται εδώ με το χέρι ως αναμενόμενη τιμή: η φράση του
// μετρητή βγαίνει από το `yearReady`, η δόση από το `rentDueThisMonth`, το ποσό
// από το `fe`, η απόσταση από το `dueText` και ο ορίζοντας από τη σταθερά.
// ═══════════════════════════════════════════════════════════════════════════
import {
  weeklyDigestItems, isDigestDay, weekKey, screenUrl, MAX_DEADLINES, type WeeklyInput,
} from './weekly';
import { weeklyDigestOn, weeklyDigestPatch, WEEKLY_HORIZON_DAYS, WEEKLY_DIGEST_KEY, WEEKLY_DIGEST_COPY_ID } from './weeklyPref';
import { yearReady } from '@/lib/accounting/yearReady';
import { rentDueThisMonth } from '@/lib/home/rentTap';
import { dueText } from '@/lib/facts/deadlines';
import { fe } from '@/lib/core/format';
import { readLaunchShortcut } from '@/lib/nav/history';
import { inboxLinkOpen } from '@/lib/nav/inboxLink';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const APP = 'https://app.example';
const TODAY = '2026-11-30';           // Δευτέρα
const plus = (d: number) => { const t = new Date(Date.UTC(2026, 10, 30 + d)); return t.toISOString().slice(0, 10); };

const notReady = yearReady({
  year: 2025, throughMonth: 12, expenses: [{ category: null }, { category: '' }], docs: [], mydata: false,
  properties: [{ id: 'p1', name: 'Κυψέλη', longTerm: true, rent: [{ month: 1, paid: true }, { month: 2, paid: false }], atak: '1' }],
});
const allReady = yearReady({
  year: 2025, throughMonth: 12, expenses: [{ category: 'repairs' }], docs: [], mydata: true,
  properties: [{ id: 'p1', name: 'Κυψέλη', longTerm: true, rent: [{ month: 1, paid: true }], atak: '1' }],
});
const tap = rentDueThisMonth([{ id: 'r1', amount: 450, due_date: '2026-11-05', paid: false, period_year: 2026, period_month: 11 }], TODAY)!;

const empty: WeeklyInput = { appUrl: APP, lang: 'el', today: TODAY, year: { year: 2025, ready: allReady }, rent: [], deadlines: [], inbox: 0 };

// ── Η συναίνεση: μόνο ρητό «ναι» ────────────────────────────────────────────
ok('προεπιλογή κλειστή: χωρίς μεταδεδομένα', weeklyDigestOn(null) === false && weeklyDigestOn({}) === false);
ok('μόνο ακριβώς true', weeklyDigestOn({ [WEEKLY_DIGEST_KEY]: 'true' }) === false && weeklyDigestOn({ [WEEKLY_DIGEST_KEY]: 1 }) === false);
ok('ανοιχτή με true', weeklyDigestOn({ [WEEKLY_DIGEST_KEY]: true }) === true);
{
  const p = weeklyDigestPatch(false, new Date('2026-11-30T10:00:00Z'));
  ok('το κλείσιμο γράφει και πότε', p[WEEKLY_DIGEST_KEY] === false && typeof Object.values(p)[1] === 'string');
}
ok('το αναγνωριστικό είναι σύνοψη (P2, πρωί, ποτέ ξανά-συγχώνευση)', WEEKLY_DIGEST_COPY_ID.startsWith('digest_'));

// ── Η μέρα και το κλειδί ──────────────────────────────────────────────────
ok('Δευτέρα στην Αθήνα', isDigestDay(new Date('2026-11-30T05:00:00Z')) === true);
ok('Τρίτη όχι', isDigestDay(new Date('2026-12-01T05:00:00Z')) === false);
ok('Κυριακή 23:30 UTC είναι ήδη Δευτέρα στην Αθήνα', isDigestDay(new Date('2026-11-29T23:30:00Z')) === true);
{
  const k = weekKey('u1', TODAY);
  ok('ένα κλειδί ανά χρήστη και Δευτέρα', k === weekKey('u1', TODAY) && k !== weekKey('u2', TODAY) && k !== weekKey('u1', plus(7)));
  // Το καθάρισμα της ουράς (#523) σβήνει ολόκληρη τη γραμμή μόνο όταν το κλειδί
  // τελειώνει σε περίοδο· αλλιώς η διεύθυνση θα έμενε ως τη διαγραφή λογαριασμού.
  ok('το κλειδί τελειώνει σε ημερομηνία (καθάρισμα στις 400 ημέρες)', /:[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(k));
}

// ── Οι σύνδεσμοι ──────────────────────────────────────────────────────────
ok('καρτέλα με ακίνητο: ερώτημα και hash', screenUrl(APP, 'tenant', 'p1') === `${APP}/dashboard?tab=tenant#tenant/p1`);
ok('καρτέλα χωρίς ακίνητο', screenUrl(APP, 'calendar') === `${APP}/dashboard?tab=calendar`);

// ── Τίποτα εκκρεμές → τίποτα ──────────────────────────────────────────────
ok('όλα έτοιμα: κανένα θέμα', weeklyDigestItems(empty).length === 0);
ok('μετρητής που δεν διαβάστηκε και τίποτα άλλο: κανένα θέμα', weeklyDigestItems({ ...empty, year: null }).length === 0);
{
  const noProps = yearReady({ year: 2025, throughMonth: 12, expenses: [], docs: [], properties: [] });
  ok('χωρίς ακίνητο ο μετρητής δεν είναι εκκρεμότητα', weeklyDigestItems({ ...empty, year: { year: 2025, ready: noProps } }).length === 0);
}

// ── Ο μετρητής ────────────────────────────────────────────────────────────
{
  const items = weeklyDigestItems({ ...empty, year: { year: 2025, ready: notReady } });
  ok('ένα θέμα για τη χρονιά', items.length === 1 && items[0].section === 'year');
  ok('η φράση του μετρητή αυτούσια', items[0].title.includes(notReady.headline));
  ok('τα βήματα ως λεπτομέρεια', notReady.items.every(i => (items[0].detail || '').includes(i.label)));
  // Η ΓΡΑΜΜΗ ΕΙΝΑΙ Η ΧΡΟΝΙΑ, ΟΧΙ ΤΟ ΠΡΩΤΟ ΒΗΜΑ. Τα βήματα γράφονται ως
  // λεπτομέρεια της ίδιας γραμμής, άρα ο σύνδεσμος πάει εκεί που ζει ο μετρητής
  // με όλα του τα βήματα και τα κουμπιά τους: στη Λογιστική.
  ok('η χρονιά οδηγεί στη Λογιστική', items[0].href === screenUrl(APP, 'accounting'));
  ok('όχι στον Ενοικιαστή του πρώτου βήματος', !items[0].href.includes('tab=tenant'));
  const u = new URL(items[0].href);
  ok('η πύλη του πίνακα τη δέχεται ως καρτέλα', readLaunchShortcut(u.search, u.hash, ['accounting', 'tenant']).hash === '#accounting');
}

// ── Το ενοίκιο του μήνα ───────────────────────────────────────────────────
{
  const items = weeklyDigestItems({ ...empty, rent: [{ propertyId: 'p1', propertyName: 'Κυψέλη', tap }] });
  ok('ένα θέμα ενοικίου', items.length === 1 && items[0].section === 'rent');
  ok('ο τίτλος της δόσης και το ακίνητο', items[0].title.includes(tap.label) && items[0].title.includes('Κυψέλη'));
  ok('το ποσό από τη δόση', (items[0].detail || '').includes(fe(tap.amount)));
  ok('οδηγεί στον Ενοικιαστή του ακινήτου', items[0].href === screenUrl(APP, 'tenant', 'p1'));
}

// ── Προθεσμίες: μόνο μέσα στον ορίζοντα ───────────────────────────────────
{
  const near = { uid: 'a', date: plus(3), title: 'ΕΝΦΙΑ: δόση' };
  const edge = { uid: 'b', date: plus(WEEKLY_HORIZON_DAYS), title: 'Ε9' };
  const far = { uid: 'c', date: plus(WEEKLY_HORIZON_DAYS + 1), title: 'Μακριά' };
  const past = { uid: 'd', date: plus(-1), title: 'Χθες' };
  const items = weeklyDigestItems({ ...empty, deadlines: [far, near, past, edge] });
  ok('μέσα στον ορίζοντα, με τη σειρά της ημερομηνίας', items.map(i => i.title).join('|') === 'ΕΝΦΙΑ: δόση|Ε9');
  ok('η απόσταση σε λέξεις', items[0].detail === dueText(3));
  ok('οδηγεί στο Ημερολόγιο', items.every(i => i.href === screenUrl(APP, 'calendar')));
}
{
  const many = Array.from({ length: MAX_DEADLINES + 2 }, (_, i) => ({ uid: `e${i}`, date: plus(1 + i % 10), title: `Προθεσμία ${i}` }));
  const items = weeklyDigestItems({ ...empty, deadlines: many });
  ok('σύντομο: το πολύ MAX_DEADLINES και μία γραμμή για τις υπόλοιπες', items.length === MAX_DEADLINES + 1 && items[MAX_DEADLINES].title.includes('2'));
}

// ── Εισερχόμενα ───────────────────────────────────────────────────────────
{
  const items = weeklyDigestItems({ ...empty, inbox: 2 });
  ok('έγγραφα στα Εισερχόμενα', items.length === 1 && items[0].title.includes('2') && items[0].title.includes('Εισερχόμενα'));
  // ΤΑ ΕΙΣΕΡΧΟΜΕΝΑ ΕΙΝΑΙ ΚΛΕΙΣΤΗ ΕΝΟΤΗΤΑ ΜΕΣΑ ΣΤΙΣ ΔΑΠΑΝΕΣ (ExpenseLedger,
  // Disclosure «Εισερχόμενα»). Σκέτο `?tab=finances` θα άνοιγε το καθολικό και
  // ο χρήστης θα έψαχνε. Ο σύνδεσμος κουβαλά και το `inbox=open`.
  const u = new URL(items[0].href);
  ok('οδηγεί στις Δαπάνες', readLaunchShortcut(u.search, u.hash, ['finances']).hash === '#finances');
  const rest = readLaunchShortcut(u.search, u.hash, ['finances']).search;
  ok('το «άνοιξε τα Εισερχόμενα» επιζεί από τη μετάφραση της καρτέλας', inboxLinkOpen(rest));
  ok('χωρίς το κλειδί, τα Εισερχόμενα μένουν κλειστά', !inboxLinkOpen('?tab=finances') && !inboxLinkOpen(''));
  ok('ένα έγγραφο, ενικός', weeklyDigestItems({ ...empty, inbox: 1 })[0].title.includes('περιμένει'));
}

// ── Σειρά και γλώσσα ──────────────────────────────────────────────────────
{
  const all = weeklyDigestItems({
    ...empty, year: { year: 2025, ready: notReady }, inbox: 1,
    rent: [{ propertyId: 'p1', propertyName: 'Κυψέλη', tap }], deadlines: [{ uid: 'a', date: plus(2), title: 'Ε9' }],
  });
  ok('σειρά: χρονιά, ενοίκιο, προθεσμίες, εισερχόμενα', all.map(i => i.section).join() === 'year,rent,deadline,inbox');
  ok('κάθε θέμα έχει σύνδεσμο της εφαρμογής', all.every(i => i.href.startsWith(`${APP}/dashboard`)));

  const en = weeklyDigestItems({
    ...empty, lang: 'en', year: { year: 2025, ready: notReady }, inbox: 3,
    rent: [{ propertyId: 'p1', propertyName: 'Kypseli', tap }],
  });
  const GREEK = /[Ͱ-Ͽἀ-῿]/;
  ok('αγγλικά: χωρίς ελληνικά στα δικά μας λόγια', en.every(i => !GREEK.test(i.title) && !GREEK.test(i.detail || '')));
  ok('αγγλικά: ο αριθμός των βημάτων από τον μετρητή', en[0].title.includes(String(notReady.total - notReady.done)));

}

// ═══ ΚΥΜΑ 1: ΠΟΛΛΑ ΑΚΙΝΗΤΑ, Η ΣΥΝΟΨΗ ΜΕΤΡΑ ΑΚΙΝΗΤΑ ══════════════════════════
{
  const two = yearReady({
    year: 2025, throughMonth: 12, expenses: [{ category: 'repairs' }], docs: [],
    properties: [
      { id: 'p1', name: 'Κυψέλη', longTerm: true, rent: [{ month: 1, paid: true }], atak: '1' },
      { id: 'p2', name: 'Πατήσια', longTerm: true, rent: [{ month: 1, paid: true }, { month: 2, paid: false }], atak: '2' },
    ],
  });
  const el = weeklyDigestItems({ ...empty, year: { year: 2025, ready: two } });
  ok('ελληνικά: «1 από 2 ακίνητα έτοιμα»', el[0]?.title === 'Η χρονιά 2025: 1 από 2 ακίνητα έτοιμα για τον λογιστή');
  const en = weeklyDigestItems({ ...empty, lang: 'en', year: { year: 2025, ready: two } });
  ok('αγγλικά: «1 of 2 properties ready»', en[0]?.title === 'Your 2025: 1 of 2 properties ready for your accountant');
}

console.log(`digest/weekly.test.ts: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
