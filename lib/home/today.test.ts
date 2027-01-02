// npx tsx lib/home/today.test.ts
//
// «ΣΗΜΕΡΑ» ΣΤΗΝ ΚΟΡΥΦΗ ΤΗΣ ΕΠΙΣΚΟΠΗΣΗΣ: ποιες ενέργειες ανεβαίνουν, με ποια
// σειρά, ως τρεις. Καμία ενέργεια χωρίς πραγματική κατάσταση από πίσω, καμία
// γραμμή δύο φορές και κανένα καθαρό μήνα που δεν στηρίζεται σε έσοδα.
import { todayActions, nextAhead, monthNet, TODAY_MAX, TODAY_HORIZON_DAYS, type TodayAction, type MonthNetInput } from './today';
import type { AgendaItem } from './agenda';
import type { RentTap } from './rentTap';
import type { CashLine } from './cash';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const TODAY = '2026-12-14';
const A = (o: Partial<AgendaItem> & { key: string }): AgendaItem => ({
  title: o.key, note: '', due: null, daysLeft: null, action: { label: 'Ημερολόγιο', tab: 'calendar' },
  origin: 'obligation', weight: 1, ...o,
});
const TAP: RentTap = { id: 'r12', amount: 620, due: '2026-12-20', year: 2026, month: 12, tenantId: 't1', label: 'Ενοίκιο Δεκεμβρίου' };
const LATE = (id: string, daysLeft: number, amount = 620): CashLine => ({
  label: `Ενοίκιο ${id}`, amount, due: null, daysLeft, rent: { id, year: 2026, month: 11 },
});
const taxDone = (k: string) => k.startsWith('tax:');
const keys = (xs: TodayAction[]) => xs.map(x => x.key);

// ── Τίποτα δεν εκκρεμεί ──────────────────────────────────────────────────────
ok('άδεια είσοδος: καμία ενέργεια', todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: [], doneable: taxDone }).length === 0);

// ── Η δόση του μήνα ──────────────────────────────────────────────────────────
{
  const r = todayActions({ today: TODAY, rentTap: TAP, lateRent: [], agenda: [], doneable: taxDone });
  ok('η δόση του μήνα γίνεται ενέργεια', r.length === 1 && r[0].kind === 'rent-tap');
  ok('η ενέργεια κρατά τη δόση όπως ήρθε', r[0]?.kind === 'rent-tap' && r[0].tap.id === 'r12' && r[0].tap.amount === 620);
}
ok('δόση με προθεσμία πέρα από τον ορίζοντα: όχι σήμερα',
  todayActions({ today: '2026-12-01', rentTap: { ...TAP, due: '2026-12-28' }, lateRent: [], agenda: [], doneable: taxDone }).length === 0);
ok('δόση χωρίς προθεσμία, του μήνα: σήμερα',
  todayActions({ today: TODAY, rentTap: { ...TAP, due: null }, lateRent: [], agenda: [], doneable: taxDone }).length === 1);

{
  const r = todayActions({ today: '2026-12-01', rentTap: { ...TAP, due: '2026-12-28', declared: true }, lateRent: [LATE('r10', -44)], agenda: [], doneable: taxDone });
  ok('δηλωμένη από τον ενοικιαστή: πρώτη, ακόμη και πριν από τον ορίζοντα', keys(r).join() === 'rent:r12,rent:late');
}

// ── Τα ανείσπρακτα ──────────────────────────────────────────────────────────
{
  const r = todayActions({ today: TODAY, rentTap: null, lateRent: [LATE('r10', -44, 600), LATE('r11', -14, 620)], agenda: [], doneable: taxDone });
  ok('οι ληξιπρόθεσμες δόσεις γίνονται ΜΙΑ ενέργεια', r.length === 1 && r[0].kind === 'rent-late');
  ok('με πλήθος και σύνολο', r[0]?.kind === 'rent-late' && r[0].count === 2 && r[0].total === 1220);
  ok('και τις ημέρες της αρχαιότερης', r[0]?.kind === 'rent-late' && r[0].daysLate === 44);
}
{
  const l1 = { ...LATE('r10', -44), due: '2026-10-31' }, l2 = { ...LATE('r11', -14), due: '2026-11-30' };
  const r = todayActions({ today: TODAY, rentTap: null, lateRent: [l2, l1], agenda: [], doneable: taxDone });
  ok('και την προθεσμία της αρχαιότερης, για το «Έληξε …»', r[0]?.kind === 'rent-late' && r[0].since === '2026-10-31');
}
{
  // Η δόση του μήνα που ήδη έληξε είναι ΚΑΙ στο Ταμείο: να μη μετρηθεί δύο φορές.
  const tap = { ...TAP, due: '2026-12-05' };
  const r = todayActions({ today: TODAY, rentTap: tap, lateRent: [LATE('r12', -9)], agenda: [], doneable: taxDone });
  ok('η ληγμένη δόση του μήνα δεν ξαναμετριέται στα ανείσπρακτα', keys(r).join() === 'rent:r12');
}
ok('γραμμή χωρίς δόση πίσω της δεν γίνεται είσπραξη',
  todayActions({ today: TODAY, rentTap: null, lateRent: [{ ...LATE('x', -3), rent: null }], agenda: [], doneable: taxDone }).length === 0);
ok('γραμμή που δεν έληξε δεν είναι ανείσπρακτη',
  todayActions({ today: TODAY, rentTap: null, lateRent: [LATE('r1', 3)], agenda: [], doneable: taxDone }).length === 0);

// ── Η ατζέντα ───────────────────────────────────────────────────────────────
{
  const enfia = A({ key: 'tax:enfia-instalment-2026-9', due: '2026-12-20', daysLeft: 6 });
  const far = A({ key: 'tax:e1-2027', due: '2027-01-30', daysLeft: 47 });
  const r = todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: [enfia, far], doneable: taxDone });
  ok('προθεσμία μέσα στον ορίζοντα: σήμερα', keys(r).includes('tax:enfia-instalment-2026-9'));
  ok('προθεσμία πέρα από τον ορίζοντα: όχι', !keys(r).includes('tax:e1-2027'));
  ok('η γραμμή κρατά το στοιχείο της ατζέντας', r[0]?.kind === 'agenda' && r[0].item === enfia);
}
ok('ο ορίζοντας είναι δύο εβδομάδες', TODAY_HORIZON_DAYS === 14);
ok('προθεσμία ακριβώς στον ορίζοντα: σήμερα',
  todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: [A({ key: 'tax:x', daysLeft: 14 })], doneable: taxDone }).length === 1);
ok('βήμα ρύθμισης: δεν είναι «σήμερα»',
  todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: [A({ key: 'setup:details', origin: 'setup', daysLeft: 0 })], doneable: taxDone }).length === 0);
ok('χωρίς ενέργεια και χωρίς «Έγινε»: δεν ανεβαίνει',
  todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: [A({ key: 'lease', daysLeft: 3, action: null })], doneable: taxDone }).length === 0);
ok('χωρίς καρτέλα αλλά με «Πληρώθηκε»: ανεβαίνει',
  todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: [A({ key: 'tax:enfia-last-2026', daysLeft: 3, action: null })], doneable: taxDone }).length === 1);
ok('χωρίς ημερομηνία και χωρίς επείγον: όχι σήμερα',
  todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: [A({ key: 'insurance', daysLeft: null })], doneable: taxDone }).length === 0);
ok('επείγον χωρίς ημερομηνία («τώρα»): σήμερα',
  todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: [A({ key: 'insurance', daysLeft: null, pastDue: true })], doneable: taxDone }).length === 1);

// ── Η σειρά και το όριο ─────────────────────────────────────────────────────
{
  const soon = A({ key: 'tax:enfia-instalment-2026-9', daysLeft: 6 });
  const late = A({ key: 'stays:declare-overdue', daysLeft: -24, action: { label: 'Δηλώσεις', tab: 'str-declare' } });
  const lease = A({ key: 'lease', daysLeft: 2, action: { label: 'Ενοικιαστής', tab: 'tenant' } });
  const r = todayActions({ today: TODAY, rentTap: TAP, lateRent: [LATE('r11', -14)], agenda: [late, lease, soon], doneable: taxDone });
  ok('ως τρεις', r.length === TODAY_MAX && TODAY_MAX === 3);
  // Πρώτα ό,τι έληξε (τα χρήματα πρώτα), μετά το πιο κοντινό.
  ok('πρώτα τα ανείσπρακτα, μετά το εκπρόθεσμο, μετά το πιο κοντινό', keys(r).join() === 'rent:late,stays:declare-overdue,lease');
}
{
  const a = A({ key: 'tax:a', daysLeft: 6 });
  const b = A({ key: 'tax:b', daysLeft: 6 });
  const r = todayActions({ today: TODAY, rentTap: TAP, lateRent: [], agenda: [a, b], doneable: taxDone });
  // Το ενοίκιο λήγει 20/12, σε 6 ημέρες, όσο και οι δύο γραμμές της ατζέντας.
  ok('ίδια ημέρα: το ενοίκιο πρώτο, η ατζέντα με τη δική της σειρά', keys(r).join() === 'rent:r12,tax:a,tax:b');
}
{
  const r = todayActions({ today: TODAY, rentTap: TAP, lateRent: [], agenda: [A({ key: 'tax:near', daysLeft: 2 })], doneable: taxDone });
  ok('το πιο κοντινό πρώτο, ακόμη και πριν από το ενοίκιο', keys(r).join() === 'tax:near,rent:r12');
}
ok('το όριο λέγεται ρητά',
  todayActions({ today: TODAY, rentTap: TAP, lateRent: [], agenda: [A({ key: 'tax:a', daysLeft: 1 })], doneable: taxDone, max: 1 }).length === 1);

// ── Το καθαρό του μήνα: ΟΛΟΣ ο μήνας, όχι από σήμερα ως το τέλος ──────────────
// Η πρώτη σειρά της πρόβλεψης ξεκινά από σήμερα και αφήνει έξω ό,τι πληρώθηκε:
// το «Πληρώθηκε» έριχνε το καθαρό και το ενοίκιο της 1ης δεν φαινόταν πουθενά.
const RENT = (o: Partial<{ amount: number; due_date: string | null; paid: boolean; paid_date: string | null }>) => ({
  amount: 620, due_date: '2026-12-05', paid: false, paid_date: null, period_year: 2026, period_month: 12, ...o,
});
const MN = (o: Partial<MonthNetInput>): MonthNetInput => ({ today: TODAY, lease: null, ...o });
ok('το ενοίκιο που μπήκε την 1η μετρά στο καθαρό του μήνα',
  monthNet(MN({ rentPeriods: [RENT({ due_date: '2026-12-01', paid: true, paid_date: '2026-12-01' })] })) === 620);
{
  const before = monthNet(MN({ rentPeriods: [RENT({ due_date: '2026-12-20' })] }));
  const after = monthNet(MN({ rentPeriods: [RENT({ due_date: '2026-12-20', paid: true, paid_date: TODAY })] }));
  ok('το «Πληρώθηκε» δεν αλλάζει το καθαρό του μήνα', before === 620 && after === 620);
}
{
  // Ληγμένη απλήρωτη του μήνα: μένει αναμενόμενη του μήνα, όχι μηδέν.
  const late = monthNet(MN({ rentPeriods: [RENT({ due_date: '2026-12-05' })] }));
  const paid = monthNet(MN({ rentPeriods: [RENT({ due_date: '2026-12-05', paid: true, paid_date: '2026-12-09' })] }));
  ok('η ληγμένη δόση του μήνα μετρά όσο και πληρωμένη', late === 620 && paid === 620);
}
{
  // Ο λογαριασμός που πληρώθηκε στις 3 είναι κόστος του μήνα, όπως και πριν πληρωθεί.
  const e = { key: 'e1', billId: null, expenseId: 'e1', date: '2026-12-03', due: null, title: 'ΔΕΗ', amount: 84.5, category: 'electricity', group: null, recurring: false, vendor: null };
  const paid = monthNet(MN({ rentPeriods: [RENT({ due_date: '2026-12-01', paid: true, paid_date: '2026-12-01' })], ledger: [{ ...e, paid: true }] }));
  const unpaid = monthNet(MN({ rentPeriods: [RENT({ due_date: '2026-12-01', paid: true, paid_date: '2026-12-01' })], ledger: [{ ...e, paid: false, due: '2026-12-03' }] }));
  ok('ο πληρωμένος λογαριασμός του μήνα αφαιρείται', paid === 535.5);
  ok('πληρωμένος ή όχι, ίδιο καθαρό', paid === unpaid);
}
ok('δαπάνη άλλου μήνα δεν μπαίνει',
  monthNet(MN({ rentPeriods: [RENT({ paid: true, paid_date: '2026-12-02' })], ledger: [{ key: 'x', billId: null, expenseId: 'x', date: '2026-11-28', due: null, title: 'Χ', amount: 50, paid: true, category: 'other', group: null, recurring: false, vendor: null }] })) === 620);
{
  // Λογαριασμός με ημερομηνία 28/11 που λήγει 15/12. Πληρωμένος, το καθολικό δεν
  // κρατά λήξη (lib/expenses/ledger.ts: «Μόνο για απλήρωτα»): μετρά στον μήνα της
  // ημερομηνίας του. Απλήρωτος πρέπει να μετρά ΕΚΕΙ ΤΟ ΙΔΙΟ, αλλιώς το «Πληρώθηκε»
  // αλλάζει το καθαρό του Δεκεμβρίου.
  const b = { key: 'b28', billId: 'b28', expenseId: null, date: '2026-11-28', title: 'ΔΕΗ', amount: 84.5, category: 'electricity', group: null, recurring: false, vendor: null };
  const rent = [RENT({ due_date: '2026-12-01', paid: true, paid_date: '2026-12-01' })];
  const unpaid = monthNet(MN({ rentPeriods: rent, ledger: [{ ...b, paid: false, due: '2026-12-15' }] }));
  const paid = monthNet(MN({ rentPeriods: rent, ledger: [{ ...b, paid: true, due: null }] }));
  ok('λογαριασμός Νοεμβρίου που λήγει τον Δεκέμβριο: ίδιο καθαρό πληρωμένος ή όχι', unpaid === paid && paid === 620);
}
{
  // Ο καθρέφτης: ημερομηνία 28/12, λήξη 15/01. Μετρά στον Δεκέμβριο και στις δύο καταστάσεις.
  const b = { key: 'b1228', billId: 'b1228', expenseId: null, date: '2026-12-28', title: 'ΔΕΗ', amount: 84.5, category: 'electricity', group: null, recurring: false, vendor: null };
  const rent = [RENT({ due_date: '2026-12-01', paid: true, paid_date: '2026-12-01' })];
  const unpaid = monthNet(MN({ rentPeriods: rent, ledger: [{ ...b, paid: false, due: '2027-01-15' }] }));
  const paid = monthNet(MN({ rentPeriods: rent, ledger: [{ ...b, paid: true, due: null }] }));
  ok('λογαριασμός Δεκεμβρίου που λήγει τον Ιανουάριο: μετρά στον Δεκέμβριο, πληρωμένος ή όχι', unpaid === paid && paid === 535.5);
}
ok('μήνας χωρίς καμία κίνηση: κανένα καθαρό, όχι «0,00€»', monthNet(MN({})) === null);
ok('βραχυχρόνιο χωρίς ιστορικό: μόνο εκροές, κανένα καθαρό',
  monthNet(MN({ shortTerm: true, stays: [], ledger: [{ key: 'b', billId: 'b', expenseId: null, date: '2026-12-10', due: '2026-12-20', title: 'ΔΕΗ', amount: 40, paid: false, category: 'electricity', group: null, recurring: false, vendor: null }] })) === null);
ok('χωρίς σωστή ημερομηνία: κανένα καθαρό', monthNet(MN({ today: 'x' })) === null);

{
  const row = (key: string, daysLeft: number | null, origin = 'tax') => ({ key, title: key, origin, daysLeft, due: null }) as unknown as AgendaItem;
  ok('επόμενη προθεσμία: η πιο κοντινή, χωρίς βήματα ρύθμισης', nextAhead([row('b', 60), row('s', 1, 'setup'), row('a', 27), row('n', null)])?.key === 'a');
  ok('επόμενη προθεσμία: τίποτα πέρα από τις 90 ημέρες ή πίσω', nextAhead([row('far', 91), row('old', -3)]) === null);
}

console.log(`today: ${pass} ✓, ${fail} ✗`);
process.exit(fail ? 1 : 0);
