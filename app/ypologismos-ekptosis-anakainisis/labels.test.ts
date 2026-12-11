// npx tsx app/ypologismos-ekptosis-anakainisis/labels.test.ts
// D4 (έλεγχος υπολογιστών, 10/12/2026): δύο γραμμές με το ίδιο όνομα
// «Επιλέξιμη δαπάνη» έδειχναν 16.000,00€ (με το όριο) και 26.666,67€ (χωρίς).
// Όταν το όριο κόβει, η δαπάνη πριν από το όριο λέγεται αλλιώς.
import { ELIGIBLE, costRowLabel } from './labels';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };
ok(costRowLabel(true, false) !== ELIGIBLE.el, 'με όριο: η γραμμή της ανάλυσης δεν λέγεται «Επιλέξιμη δαπάνη»');
ok(costRowLabel(true, false) === 'Δαπάνη πριν από το όριο', 'με όριο: «Δαπάνη πριν από το όριο»');
ok(costRowLabel(false, false) === ELIGIBLE.el, 'χωρίς όριο: «Επιλέξιμη δαπάνη»');
ok(costRowLabel(true, true) !== ELIGIBLE.en, 'αγγλικά, με όριο: άλλο όνομα');
console.log(`reno labels: ${p} ✓ · ${f} ✗`);
if (f) process.exit(1);
