// npx tsx lib/guides/leaseArrears.test.ts
import { LEASE_ARREARS as L, arrearsDates } from './leaseArrears';
let p = 0, f = 0;
const eq = (n: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) p++; else { f++; console.error(`✗ ${n}: πήρα ${JSON.stringify(a)}, ήθελα ${JSON.stringify(b)}`); } };
eq('επίδοση 07/01/2027: αίτηση όταν περάσουν 15 ολόκληρες ημέρες', arrearsDates('2027-01-07'), { apply: '2027-01-23', issue: '2027-02-12', enforce: '2027-03-05' });
eq('αλλαγή έτους', arrearsDates('2026-12-20').apply, '2027-01-05');
eq('αμοιβές του δικηγόρου που εκδίδει (Β΄ 2497/2026)', [L.orderFee, L.orderWithRentFee, L.issueDays], [300, 400, 20]);
eq('ζώνες επίδοσης (Β΄ 709/2016)', L.serviceFees, [35, 55, 73, 95]);
console.log(f ? `✗ leaseArrears: ${f} απέτυχαν` : `✓ leaseArrears: ${p} έλεγχοι πέρασαν`);
if (f) process.exit(1);
