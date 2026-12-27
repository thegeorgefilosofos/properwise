// npx tsx lib/guides/e9Corrections.test.ts
//
// Η ρύθμιση για τις διορθώσεις Ε9 ετών 2014 έως 2026: άρθρο 17 παρ. 6 του Κώδικα
// Φορολογίας Περιουσίας, που πρόσθεσε το άρθρο 51 του ν. 5355/2026.
import { E9_CORRECTIONS } from './e9Corrections';
import { SOURCES } from './sources';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

ok('έτη 2014 έως και 2026', E9_CORRECTIONS.fromYear === 2014 && E9_CORRECTIONS.toYear === 2026);
ok('έως το τέλος του τέταρτου μήνα από την έναρξη του Μ.Ι.Δ.Α.', E9_CORRECTIONS.monthsAfterRegistryStart === 4);
ok('έναρξη ισχύος: η δημοσίευση του ν. 5355/2026 στις 13/11/2026', E9_CORRECTIONS.inForceFrom === '2026-11-13');
ok('η πηγή είναι το ΦΕΚ Α΄ 188/2026', SOURCES.law5355.url.endsWith('/1/2026/188/pdf'));
// Καμία ημερομηνία λήξης: ο νόμος τη μετρά από την έναρξη του Μ.Ι.Δ.Α., που δεν έχει ανακοινωθεί.
ok('δεν υπάρχει σταθερά λήξης', !('until' in E9_CORRECTIONS) && !('validTo' in E9_CORRECTIONS));

console.log(fail ? `✗ e9Corrections: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ e9Corrections: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);
