// npx tsx lib/guides/rentalMoney.test.ts
// Οι αριθμοί των οδηγών «Εγγύηση ενοικίου» και «Κοινόχρηστα» (deposit.ts, buildingCharges.ts).
import { depositReturn, DEPOSIT_EXAMPLE as D } from './deposit';
import { closedFlatShare, shareOf, CLOSED_FLAT_EXAMPLE, SHARE_EXAMPLE } from './buildingCharges';
let p = 0, f = 0;
const eq = (n: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) p++; else { f++; console.error(`✗ ${n}: πήρα ${JSON.stringify(a)}, ήθελα ${JSON.stringify(b)}`); } };
eq('παράδειγμα εγγύησης', depositReturn(D.deposit, D.damage, D.unpaid), { back: 960, owed: 0 });
eq('οφειλές πάνω από την εγγύηση', depositReturn(500, 300, 450.5), { back: 0, owed: 250.5 });
eq('κενά και αρνητικά μετρούν μηδέν', depositReturn(500, NaN, -20), { back: 500, owed: 0 });
eq('λεπτά χωρίς σφάλμα κινητής υποδιαστολής', depositReturn(0.3, 0.1, 0.2), { back: 0, owed: 0 });
// π.δ. 27.9/7.11.1985, παρ. 4: ω 0,65 − (x 0 + y 0,04 + z 0,05).
eq('κλειστό διαμέρισμα του παραδείγματος', closedFlatShare(CLOSED_FLAT_EXAMPLE), 0.56);
eq('ισόγειο χωρίς μόνωση, μικρό, χωρίς σωληνώσεις, εκτεθειμένο', closedFlatShare({ insulated: false, position: 'ground', sqm: 35, pipes: 'few', outerShare: 0.7 }), 0.12);
eq('όρια εμβαδού: 75 και 110', [75, 109, 110].map(sqm => closedFlatShare({ ...CLOSED_FLAT_EXAMPLE, sqm })), [0.56, 0.56, 0.6]);
eq('όρια εξωτερικής επιφάνειας', [0.2, 0.35, 0.5, 0.65, 0.66].map(outerShare => closedFlatShare({ ...CLOSED_FLAT_EXAMPLE, outerShare })), [0.61, 0.56, 0.51, 0.46, 0.41]);
eq('χιλιοστά', shareOf(SHARE_EXAMPLE.cost, SHARE_EXAMPLE.permille), 51);
eq('χιλιοστά με λεπτά', shareOf(123.45, 77.5), 9.57);
eq('άκυρα χιλιοστά', [shareOf(100, 0), shareOf(100, 1001), shareOf(-1, 50)], [0, 0, 0]);
console.log(f ? `✗ rentalMoney: ${f} απέτυχαν` : `✓ rentalMoney: ${p} έλεγχοι πέρασαν`);
if (f) process.exit(1);
