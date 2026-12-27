// npx tsx lib/stays/declareMonth.test.ts
//
// «Τι δηλώνεις αυτόν τον μήνα»: ποιες διαμονές θέλουν Δήλωση Βραχυχρόνιας
// Διαμονής και ως πότε· και πόσο τέλος ανθεκτικότητας αποδίδεται για τις νύχτες
// του προηγούμενου μήνα. Προθεσμίες από το lib/tax/greekTaxCalendar.ts, ποσό
// από το levyByMonth (lib/billing/climateLevyCategories.ts): εδώ ελέγχεται ότι
// η λίστα τα παίρνει από εκεί και όχι από δικό της κανόνα.
import { declareMonth } from './declareMonth';
import { CLIMATE_LEVY_FROM_2025 } from '@/lib/billing/greekTax';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}
const due = (id: string) => greekPropertyTaxObligations(Number(id.split('-').at(-2)), 'short_term').find(o => o.id === id)!.date;

const S = [
  { id: 'a', check_in: '2026-10-14', check_out: '2026-10-18', declared_at: null },
  { id: 'c', check_in: '2026-10-19', check_out: '2026-10-22', declared_at: '2026-10-25T10:00:00Z' },
  { id: 'e', check_in: '2026-10-30', check_out: '2026-11-02', declared_at: null },
  { id: 'b', check_in: '2026-11-01', check_out: '2026-11-03', declared_at: null },
  { id: 'd', check_in: '2026-11-28', check_out: '2026-12-02', declared_at: null },
];

{
  const m = declareMonth(S, '2026-11-24', {});
  eq('δύο ομάδες προθεσμίας, η ληγμένη πρώτη', m.groups.map(g => [g.deadline, g.overdue, g.stays.map(s => s.id)]), [
    [due('str-registry-2026-11'), true, ['a']],
    [due('str-registry-2026-12'), false, ['e', 'b']],
  ]);
  eq('η δηλωμένη και η μελλοντική λείπουν', m.count, 3);
  eq('τέλος Οκτωβρίου: νύχτες και ποσό από τη μηχανή', [m.levy?.year, m.levy?.month0, m.levy?.nights, m.levy?.amount],
    [2026, 9, 9, 9 * CLIMATE_LEVY_FROM_2025.small.high]);
  eq('τέλος Οκτωβρίου: προθεσμία από το ημερολόγιο', m.levy?.deadline, due('str-climate-fee-2026-11'));
}
{
  const m = declareMonth(S, '2026-11-24', { sqm: 120, isHouse: true });
  eq('μονοκατοικία άνω του ορίου: το μεγάλο κλιμάκιο', m.levy?.amount, 9 * CLIMATE_LEVY_FROM_2025.large.high);
}
{
  const m = declareMonth(S, '2027-01-05', {});
  // 28/11 έως 02/12: ίδιο ποσό Νοέμβριο και Δεκέμβριο, άρα ένα στοιχείο στην
  // αναχώρηση και όλες οι νύχτες στον Δεκέμβριο (άρθρο 44 παρ. 4 ν. 5177/2025).
  eq('Ιανουάριος: το τέλος του Δεκεμβρίου, όλη η διαμονή στον μήνα της αναχώρησης', [m.levy?.year, m.levy?.month0, m.levy?.nights, m.levy?.amount],
    [2026, 11, 4, 4 * CLIMATE_LEVY_FROM_2025.small.low]);
  eq('Ιανουάριος: η προθεσμία ανήκει στο νέο έτος', m.levy?.deadline, due('str-climate-fee-2027-1'));
}
{
  const nye = [{ id: 'n', check_in: '2026-12-30', check_out: '2027-01-02', declared_at: null }];
  eq('30/12 έως 02/01: τίποτα στη δήλωση του Δεκεμβρίου', declareMonth(nye, '2027-01-10', {}).levy, null);
  const feb = declareMonth(nye, '2027-02-10', {}).levy;
  eq('30/12 έως 02/01: τρεις νύχτες στη δήλωση του Ιανουαρίου', [feb?.year, feb?.month0, feb?.nights, feb?.amount], [2027, 0, 3, 3 * CLIMATE_LEVY_FROM_2025.small.low]);
  const nov = declareMonth(S, '2026-12-10', {}).levy;
  eq('30/10 έως 02/11: μήνες με άλλο ποσό, στοιχείο ανά μήνα', [nov?.month0, nov?.nights], [10, 1 + 2]);
}
{
  const m = declareMonth([], '2026-11-24', {});
  eq('χωρίς διαμονές: τίποτα', [m.groups.length, m.count, m.levy], [0, 0, null]);
}
{
  const m = declareMonth([{ id: 'x', check_in: null, check_out: null, declared_at: null }], '2026-11-24', {});
  eq('διαμονή χωρίς ημερομηνίες δεν μπαίνει σε λίστα με προθεσμία', m.count, 0);
}

console.log(`stays/declareMonth.test.ts: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
