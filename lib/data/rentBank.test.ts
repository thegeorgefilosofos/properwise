// npx tsx --tsconfig tsconfig.json lib/data/rentBank.test.ts
//
// Η ΙΔΙΑ ΚΑΤΑΘΕΣΗ ΑΠΟ ΔΥΟ ΠΗΓΕΣ. Ο ιδιοκτήτης έχει συνδεδεμένη τράπεζα και
// ανεβάζει και αντίγραφο: το αποτύπωμα αλλάζει, το χρήμα είναι ένα.
import { spentAmong, type SpentProof } from './rentBank';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const L = (key: string, date = '2026-12-29', amount = 650) => ({ key, date, amount });
const P = (line_key: string, booked_on = '2026-12-29', amount = 650): SpentProof => ({ line_key, booked_on, amount });
const has = (lines: ReturnType<typeof L>[], proofs: SpentProof[]) => [...spentAmong(lines, proofs)].join();

ok('ίδιο αποτύπωμα', has([L('st2|a'), L('st2|b')], [P('st2|a')]) === 'st2|a');
ok('η τράπεζα την έκλεισε, το αντίγραφο την αναγνωρίζει', has([L('st2|a')], [P('ob1|x')]) === 'st2|a');
ok('ημέρα αξίας έως τρεις ημέρες μακριά', has([L('st2|a', '2026-12-31')], [P('ob1|x')]) === 'st2|a' && has([L('st2|a', '2027-01-05')], [P('ob1|x')]) === '');
ok('άλλο ποσό: άλλη κατάθεση', has([L('st2|a', '2026-12-29', 600)], [P('ob1|x')]) === '');
ok('ίδια πηγή, άλλο αποτύπωμα: άλλη κατάθεση', has([L('st2|a')], [P('st2|b')]) === '');
ok('δύο ίδιες καταθέσεις, μία ξοδεμένη: η πιο κοντινή', has([L('st2|a', '2026-12-28'), L('st2|b')], [P('ob1|x')]) === 'st2|b');
ok('μία κατάθεση για δύο μήνες μετρά μία φορά', has([L('st2|a'), L('st2|b')], [P('ob1|x'), P('ob1|x')]).split(',').length === 1);
console.log(fail === 0 ? `✓ ξοδεμένες κινήσεις: ${pass} έλεγχοι` : `✗ ${fail} απέτυχαν`);
if (fail) process.exit(1);
