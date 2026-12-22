// npx tsx lib/guides/propertyRegister.test.ts
//
// Ε9 (άρθρα 1–2) και αντικειμενική αξία (άρθρα 3–4) του Κώδικα Φορολογίας
// Περιουσίας (ν. 5219/2025) και η πλατφόρμα valuemaps.gov.gr (ΦΕΚ Β΄ 7592/2026).
import { E9, OBJECTIVE, e9DeadlineFor, APAA_FORMS } from './propertyRegister';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

ok('Ε9: η περιουσία της 1ης Ιανουαρίου (άρθρο 1 παρ. 1)', E9.asOf.month === 1 && E9.asOf.day === 1);
ok('Ε9: μεταβολή έως 31 Ιανουαρίου του επόμενου έτους (άρθρο 2 παρ. 8)', E9.changeBy.month === 1 && E9.changeBy.day === 31);
ok('Ε9: ο συμβολαιογράφος σε 30 ημέρες (άρθρο 2 παρ. 6)', E9.notaryDays === 30);
ok('Ε9: πρόστιμο συμβολαιογράφου 200€ (άρθρο 2 παρ. 6)', E9.notaryFine === 200);
ok('αξία: προσφυγή σε 30 ημέρες (άρθρο 4 παρ. 3)', OBJECTIVE.appealDays === 30);
ok('αξία: προσωρινός προσδιορισμός σε 5 εργάσιμες (άρθρο 3 παρ. 2α)', OBJECTIVE.provisionalWorkdays === 5);
ok('αξία: αποδοχή σε 2 μήνες (άρθρο 3 παρ. 2α)', OBJECTIVE.acceptMonths === 2);
ok('valuemaps: Ε1 κατοικία, Ε2 επαγγελματική, Ε3 οικόπεδο, Ε4 αποθήκη, Ε5 θέση στάθμευσης', APAA_FORMS.map(f => f.code).join(',') === 'Ε1,Ε2,Ε3,Ε4,Ε5');

ok('αγορά 10/03/2026: Ε9 έως 31/01/2027', e9DeadlineFor('2026-03-10') === '2027-01-31');
ok('αγορά 31/12/2026: Ε9 έως 31/01/2027', e9DeadlineFor('2026-12-31') === '2027-01-31');

console.log(fail ? `✗ propertyRegister: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ propertyRegister: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);
