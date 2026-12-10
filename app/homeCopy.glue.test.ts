// npx tsx app/homeCopy.glue.test.ts
// Οι αλλαγές γραμμής της αρχικής πέφτουν στο νόημα: καμία γραμμή δεν τελειώνει
// σε άρθρο ή πρόθεση, κανένα «και» δεν ανοίγει γραμμή, κανένας αριθμός δεν
// χωρίζεται από τη μονάδα του (app/homeCopy.ts, glue).
import { glue } from './homeCopy';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.error('✗ ' + name); } };
const NB = ' ';

const el = glue('Ο ΕΝΦΙΑ, τα ενοίκια, οι προθεσμίες και τα έγγραφα κάθε ακινήτου σε ένα μέρος.', 'el');
ok('άρθρο κολλά στο επόμενο', el.startsWith(`Ο${NB}ΕΝΦΙΑ`) && el.includes(`τα${NB}ενοίκια`));
ok('το «και» κολλά και στις δύο πλευρές', el.includes(`προθεσμίες${NB}και${NB}τα${NB}έγγραφα`));
ok('η πρόθεση κολλά', el.includes(`σε${NB}ένα${NB}μέρος`));
ok('αριθμός και μονάδα', glue('από 33 κανόνες', 'el').includes(`33${NB}κανόνες`));
ok('το κείμενο δεν αλλάζει πέρα από τα κενά', el.replace(/ /g, ' ') === 'Ο ΕΝΦΙΑ, τα ενοίκια, οι προθεσμίες και τα έγγραφα κάθε ακινήτου σε ένα μέρος.');
const en = glue('ENFIA, rents, deadlines and documents for every property in one place.', 'en');
ok('en: πρόθεση κολλά', en.includes(`for${NB}every${NB}property`) && en.includes(`in${NB}one`));
ok('en: ίδιο κείμενο', en.replace(/ /g, ' ') === 'ENFIA, rents, deadlines and documents for every property in one place.');

console.log(failed === 0 ? `✓ homeCopy glue: ${passed} έλεγχοι πέρασαν` : `✗ homeCopy glue: ${failed} απέτυχαν από ${passed + failed}`);
if (failed > 0) process.exit(1);
