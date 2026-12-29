// npx tsx lib/home/rentTap.test.ts
//
// «ΠΛΗΡΩΘΗΚΕ» ΣΕ ΕΝΑ ΠΑΤΗΜΑ: ποια δόση γράφεται, με ποιο ποσό, ποιον τρόπο
// και τι λέει το μήνυμα. Καμία επινόηση ποσού: χωρίς ποσό από τη μίσθωση,
// δεν υπάρχει ένα πάτημα.
import { rentDeclared, rentDueThisMonth, rentOverdueOldest, lateWords, leaseMethod, rentTapNote, withPaid, tapLine } from './rentTap';
import { yearReady } from '@/lib/accounting/yearReady';
import { readyPropertiesOf } from '@/lib/accounting/yearReadyInputs';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const P = (o: Partial<{ id: string | null; amount: number | null; due_date: string | null; paid: boolean | null; period_year: number | null; period_month: number | null; tenant_id: string | null; tenant_declared: boolean | null }>) => ({
  id: 'r1', amount: 500, due_date: '2026-11-05', paid: false, period_year: 2026, period_month: 11, tenant_id: 't1', ...o,
});
const TODAY = '2026-11-30';

// ── Η παλαιότερη ληξιπρόθεσμη ───────────────────────────────────────────
{
  const rows = [
    P({ id: 'a', due_date: '2026-10-05', period_month: 10 }),
    P({ id: 'b', due_date: '2026-09-05', period_month: 9, amount: 450 }),
    P({ id: 'c', due_date: '2026-11-05', period_month: 11 }),
    P({ id: 'd', due_date: '2026-08-05', period_month: 8, paid: true }),
    P({ id: 'e', due_date: '2026-12-05', period_month: 12 }),
  ];
  const o = rentOverdueOldest(rows, TODAY);
  ok('η παλαιότερη απλήρωτη με προθεσμία πριν από σήμερα', o?.id === 'b');
  ok('το ποσό της δόσης, όχι το σύνολο', o?.amount === 450);
  ok('οι ημέρες από την προθεσμία', o?.daysLate === 86);
  ok('η ετικέτα του μήνα της δόσης', o?.label === 'Ενοίκιο Σεπτεμβρίου');
  ok('πληρωμένη δόση δεν μετρά', rentOverdueOldest([P({ due_date: '2026-08-05', paid: true })], TODAY) === null);
  ok('προθεσμία σήμερα δεν είναι ακόμη ληξιπρόθεσμη', rentOverdueOldest([P({ due_date: TODAY })], TODAY) === null);
  ok('χωρίς προθεσμία δεν είναι ληξιπρόθεσμη', rentOverdueOldest([P({ due_date: null })], TODAY) === null);
  ok('χωρίς ποσό: κανένα πάτημα', rentOverdueOldest([P({ due_date: '2026-10-05', amount: null })], TODAY) === null);
  ok('μία ημέρα: ενικός', lateWords(1) === 'Καθυστέρηση 1 ημέρας');
  ok('πολλές ημέρες: πληθυντικός', lateWords(86) === 'Καθυστέρηση 86 ημερών');
}

// ── Ποια δόση ─────────────────────────────────────────────────────────────
{
  const t = rentDueThisMonth([P({})], TODAY);
  ok('η δόση του μήνα βρίσκεται', !!t && t.id === 'r1');
  ok('το ποσό είναι της δόσης, όπως το έγραψε η μίσθωση', t?.amount === 500);
  ok('η μίσθωση ταξιδεύει με τη δόση', t?.tenantId === 't1');
  ok('χρήση και μήνας για το ημερολόγιο', t?.year === 2026 && t?.month === 11);
  ok('η προθεσμία μένει', t?.due === '2026-11-05');
  ok('η ετικέτα σε γενική πτώση', t?.label === 'Ενοίκιο Νοεμβρίου');
}
// ── Η δήλωση του ενοικιαστή ─────────────────────────────────────────────
ok('δηλωμένη δόση: περιμένει επιβεβαίωση', rentDeclared([P({ tenant_declared: true })])?.declared === true);
ok('χωρίς δήλωση: τίποτα', rentDeclared([P({}), P({ tenant_declared: null })]) === null);
ok('δηλωμένη και ήδη πληρωμένη: τίποτα', rentDeclared([P({ tenant_declared: true, paid: true })]) === null);
ok('η παλαιότερη δηλωμένη πρώτη', rentDeclared([P({ id: 'n', tenant_declared: true }), P({ id: 'o', period_month: 9, due_date: '2026-09-05', tenant_declared: true })])?.id === 'o');
ok('δηλωμένη χωρίς ποσό: κανένα ένα πάτημα', rentDeclared([P({ tenant_declared: true, amount: null })]) === null);

ok('και πριν από την προθεσμία, μέσα στον μήνα', rentDueThisMonth([P({ due_date: '2026-11-28' })], '2026-11-02')?.id === 'r1');
ok('πληρωμένη δόση: τίποτα', rentDueThisMonth([P({ paid: true })], TODAY) === null);
ok('`paid` κενό σημαίνει απλήρωτη', rentDueThisMonth([P({ paid: null })], TODAY)?.id === 'r1');
ok('δόση άλλου μήνα: τίποτα', rentDueThisMonth([P({ due_date: '2026-10-05', period_month: 10 })], TODAY) === null);
ok('δόση άλλης χρονιάς, ίδιος μήνας: τίποτα', rentDueThisMonth([P({ due_date: '2025-11-05', period_year: 2025 })], TODAY) === null);
ok('χωρίς προθεσμία κρίνει η περίοδος', rentDueThisMonth([P({ due_date: null })], TODAY)?.id === 'r1');
ok('χωρίς προθεσμία και άλλη περίοδος: τίποτα', rentDueThisMonth([P({ due_date: null, period_month: 12 })], TODAY) === null);
ok('χωρίς γραμμή στη βάση δεν γράφεται τίποτα', rentDueThisMonth([P({ id: null })], TODAY) === null);
// ΚΑΜΙΑ ΕΠΙΝΟΗΣΗ ΠΟΣΟΥ.
ok('μηδενικό ποσό: κανένα ένα πάτημα', rentDueThisMonth([P({ amount: 0 })], TODAY) === null);
ok('κενό ποσό: κανένα ένα πάτημα', rentDueThisMonth([P({ amount: null })], TODAY) === null);
ok('αρνητικό ποσό: κανένα ένα πάτημα', rentDueThisMonth([P({ amount: -5 })], TODAY) === null);
ok('κείμενο αντί για αριθμό: κανένα ένα πάτημα', rentDueThisMonth([P({ amount: 'abc' as unknown as number })], TODAY) === null);
ok('ποσό από τη βάση ως κείμενο διαβάζεται', rentDueThisMonth([P({ amount: '450.50' as unknown as number })], TODAY)?.amount === 450.5);
ok('άδεια λίστα: τίποτα', rentDueThisMonth([], TODAY) === null);
{
  // Δύο μισθώσεις στο ίδιο ακίνητο: πρώτα η νωρίτερη προθεσμία, σταθερά.
  const t = rentDueThisMonth([P({ id: 'b', due_date: '2026-11-20' }), P({ id: 'a', due_date: '2026-11-03' })], TODAY);
  ok('δύο δόσεις του μήνα: η νωρίτερη προθεσμία', t?.id === 'a');
}
{
  // Τριμηνιαία: η δόση ζει στον πρώτο της μήνα· τον δεύτερο δεν υπάρχει τίποτα να πληρωθεί.
  ok('τριμηνιαία, δεύτερος μήνας: τίποτα', rentDueThisMonth([P({ due_date: '2026-10-05', period_month: 10, amount: 1500 })], TODAY) === null);
}

// ── Ο τρόπος έρχεται από τη μίσθωση ───────────────────────────────────────
ok('τράπεζα όταν το λέει η μίσθωση', leaseMethod(true) === 'Τραπεζική κατάθεση');
ok('μετρητά όταν το λέει η μίσθωση', leaseMethod(false) === 'Μετρητά');

// ── Το μήνυμα ────────────────────────────────────────────────────────────
ok('ολόκληρη πρόταση, με τον μήνα και τη σημερινή ημερομηνία',
  rentTapNote({ month: 11 }) === 'Το ενοίκιο Νοεμβρίου καταχωρήθηκε με σημερινή ημερομηνία.');
ok('μήνας εκτός ορίων: χωρίς μήνα, όχι «undefined»',
  rentTapNote({ month: 0 }) === 'Το ενοίκιο καταχωρήθηκε με σημερινή ημερομηνία.');

// ── Ο μετρητής «Η χρονιά σου» μετρά αμέσως ───────────────────────────────
{
  const props = [{ id: 'p1', name: 'Σπίτι', status: 'rent_long' }];
  const rent = [
    { property_id: 'p1', period_year: 2026, period_month: 10, paid: true },
    { property_id: 'p1', period_year: 2026, period_month: 11, paid: false },
  ];
  const before = yearReady({ year: 2026, throughMonth: 11, properties: readyPropertiesOf(props, rent, 2026), expenses: [], docs: [] });
  ok('πριν: ένας μήνας χωρίς είσπραξη', before.items.some(i => i.key === 'rent:p1') && before.done === 0);
  const after = yearReady({ year: 2026, throughMonth: 11, properties: readyPropertiesOf(props, withPaid(rent, { propertyId: 'p1', year: 2026, month: 11 }), 2026), expenses: [], docs: [] });
  ok('μετά το πάτημα ο μήνας φεύγει από τα βήματα', !after.items.some(i => i.key === 'rent:p1') && after.done === 1);
  ok('η αρχική λίστα δεν αλλάζει', rent[1].paid === false);
  ok('άλλο ακίνητο δεν αγγίζεται',
    withPaid([{ property_id: 'p2', period_year: 2026, period_month: 11, paid: false }], { propertyId: 'p1', year: 2026, month: 11 })[0].paid === false);
}

// ── «Λεπτομέρειες»: η ίδια δόση ανοίγει στο παράθυρο ─────────────────────
{
  const t = rentDueThisMonth([P({})], TODAY)!;
  const l = tapLine(t, TODAY, 'p1');
  ok('η γραμμή του παραθύρου λέει μήνα και χρονιά', l.label === 'Ενοίκιο Νοεμβρίου 2026');
  ok('ίδιο ποσό, καμία στρογγύλευση', l.amount === 500);
  ok('ημέρες από την προθεσμία, αρνητικές όταν πέρασε', l.daysLeft === -25);
  ok('η δόση, η μίσθωση και το ακίνητο ταξιδεύουν', l.rent?.id === 'r1' && l.rent?.tenantId === 't1' && l.rent?.propertyId === 'p1');
}

console.log(`rentTap: ${pass} ok, ${fail} λάθος`);
if (fail) process.exit(1);
