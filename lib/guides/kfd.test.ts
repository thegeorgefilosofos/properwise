// npx tsx lib/guides/kfd.test.ts
//
// Οι αριθμοί του Κώδικα Φορολογικής Διαδικασίας (ν. 5104/2024) που γράφει ο
// οδηγός της διόρθωσης του Ε9: άρθρα 37, 42, 53 και 54, όπως δημοσιεύθηκαν.
import { INFO_DECL_FINE, E9_INACCURATE_FINE, ASSESSMENT_LIMITATION_YEARS, REFUND_DAYS, assessmentLimitationEnd } from './kfd';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

ok('εκπρόθεσμο Ε9: πρόστιμο 100€ (άρθρο 53 παρ. 1 περ. δ΄)', INFO_DECL_FINE === 100);
ok('ανακριβές Ε9: πρόστιμο 100€ (άρθρο 54 παρ. 4)', E9_INACCURATE_FINE === 100);
ok('παραγραφή: πέντε έτη από τη λήξη του έτους της προθεσμίας (άρθρο 37 παρ. 1)', ASSESSMENT_LIMITATION_YEARS === 5);
ok('επιστροφή φόρου: 90 ημέρες από την πράξη προσδιορισμού (άρθρο 42 παρ. 2β)', REFUND_DAYS === 90);
ok('δήλωση με προθεσμία μέσα στο 2027: τροποποιείται έως 31/12/2032', assessmentLimitationEnd(2027) === '2032-12-31');

console.log(fail ? `✗ kfd: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ kfd: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);
