// npx tsx lib/home/today.test.ts
//
// «ΣΗΜΕΡΑ» ΣΤΗΝ ΚΟΡΥΦΗ ΤΗΣ ΕΠΙΣΚΟΠΗΣΗΣ: ποιες ενέργειες ανεβαίνουν, με ποια
// σειρά, ως τρεις. Καμία ενέργεια χωρίς πραγματική κατάσταση από πίσω, καμία
// γραμμή δύο φορές και κανένα καθαρό μήνα που δεν στηρίζεται σε έσοδα.
import { todayActions, monthNet, TODAY_MAX, TODAY_HORIZON_DAYS, type TodayAction } from './today';
import type { AgendaItem } from './agenda';
import type { RentTap } from './rentTap';
import type { CashLine } from './cash';
import type { Forecast, ForecastMonth } from './forecast12';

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

// ── Τα ανείσπρακτα ──────────────────────────────────────────────────────────
{
  const r = todayActions({ today: TODAY, rentTap: null, lateRent: [LATE('r10', -44, 600), LATE('r11', -14, 620)], agenda: [], doneable: taxDone });
  ok('οι ληξιπρόθεσμες δόσεις γίνονται ΜΙΑ ενέργεια', r.length === 1 && r[0].kind === 'rent-late');
  ok('με πλήθος και σύνολο', r[0]?.kind === 'rent-late' && r[0].count === 2 && r[0].total === 1220);
  ok('και τις ημέρες της αρχαιότερης', r[0]?.kind === 'rent-late' && r[0].daysLate === 44);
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

// ── Το καθαρό του μήνα ─────────────────────────────────────────────────────
const M = (o: Partial<ForecastMonth>): ForecastMonth => ({
  ym: '2026-12', year: 2026, month: 12, lines: [], gaps: [], inActual: 0, inExpected: 0, outActual: 0, outExpected: 0, net: 0, cumulative: 0, ...o,
});
const F = (months: ForecastMonth[], basis: Forecast['basis'] = 'net'): Forecast => ({ months, tightest: null, basis, empty: false, monthsWithLines: 0, gapCount: 0 });
const LINE = { kind: 'rent' as const, label: 'Ενοίκιο', source: 'μισθωτήριο', amount: 620, dir: 'in' as const, certainty: 'actual' as const, date: '2026-12-05' };
ok('το καθαρό του τρέχοντος μήνα, όπως το βγάζει η πρόβλεψη', monthNet(F([M({ lines: [LINE], net: 412.5 }), M({ ym: '2027-01', net: -90, lines: [LINE] })])) === 412.5);
ok('αρνητικό καθαρό μένει αρνητικό', monthNet(F([M({ lines: [LINE], net: -120 })])) === -120);
ok('μήνας χωρίς καμία γραμμή: κανένα καθαρό, όχι «0,00€»', monthNet(F([M({ net: 0 })])) === null);
ok('βραχυχρόνιο χωρίς ιστορικό: μόνο εκροές, κανένα καθαρό', monthNet(F([M({ lines: [LINE], net: -300 })], 'outflows')) === null);
ok('χωρίς μήνες: κανένα καθαρό', monthNet(F([])) === null);

console.log(`today: ${pass} ✓, ${fail} ✗`);
process.exit(fail ? 1 : 0);
