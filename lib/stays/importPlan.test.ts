// npx tsx lib/stays/importPlan.test.ts
// Τι γράφεται στη βάση από το φύλλο: ποσά πάνω σε διαμονή που έφερε ήδη το
// iCal (ίδιο ακίνητο, ίδιες ημερομηνίες), νέα διαμονή αλλιώς. Ξανανέβασμα του
// ίδιου αρχείου δεν διπλασιάζει τίποτα.
import { planImport } from './importPlan';
import type { PlatformStay } from './platformCsv';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}

const st = (code: string, listing: string, checkIn: string, checkOut: string, nights: number): PlatformStay =>
  ({ channel: 'airbnb', code, listing, checkIn, checkOut, nights, gross: 300, fee: 45, taxesWithheld: 24, net: 255 });

const stays = [
  st('A1', 'Πλάκα', '2026-10-13', '2026-10-16', 3),
  st('A2', 'Πλάκα', '2026-11-01', '2026-11-03', 2),
  st('B1', 'Άγνωστο', '2026-11-04', '2026-11-05', 1),
];
const existing = [{ id: 's9', property_id: 'p1', check_in: '2026-10-13', check_out: '2026-10-16' }];

{
  const p = planImport(stays, { 'Πλάκα': 'p1' }, existing);
  eq('η διαμονή του iCal παίρνει τα ποσά', p.updates, [{ id: 's9', patch: {
    gross_guest_paid: 300, platform_fee: 45, amount_basis: 'gross', total: 255, nights: 3, channel: 'airbnb',
  } }]);
  eq('η νέα γράφεται με κωδικό, χωρίς όνομα επισκέπτη', p.inserts, [{
    property_id: 'p1', check_in: '2026-11-01', check_out: '2026-11-03', nights: 2, channel: 'airbnb',
    gross_guest_paid: 300, platform_fee: 45, amount_basis: 'gross', total: 255, notes: 'Εισαγωγή CSV Airbnb · A2',
  }]);
  eq('χωρίς ακίνητο: δεν γράφεται, μετριέται', p.unassigned, 1);
}
{
  const once = planImport(stays.slice(0, 2), { 'Πλάκα': 'p1' }, existing);
  const after = [...existing, ...once.inserts.map((r, i) => ({ id: `n${i}`, ...r }))];
  const again = planImport(stays.slice(0, 2), { 'Πλάκα': 'p1' }, after);
  eq('δεύτερο ανέβασμα: μόνο ενημερώσεις, καμία νέα γραμμή', [again.inserts.length, again.updates.length], [0, 2]);
}
{
  const p = planImport([{ ...stays[0], channel: 'booking', code: '4000000001' }], { 'Πλάκα': 'p1' }, []);
  eq('Booking.com: το σωστό κανάλι στη σημείωση', p.inserts[0].notes, 'Εισαγωγή CSV Booking.com · 4000000001');
}

console.log(`stays/importPlan.test.ts: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
