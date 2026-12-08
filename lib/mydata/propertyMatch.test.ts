// npx tsx lib/mydata/propertyMatch.test.ts
//
// ΣΕ ΠΟΙΟ ΑΚΙΝΗΤΟ ΠΑΕΙ ΕΝΑ ΠΑΡΑΣΤΑΤΙΚΟ ΤΟΥ myDATA (7/12/2026).
// Το RequestDocs δεν φέρνει διεύθυνση παροχής ούτε αριθμό μετρητή, άρα το
// ακίνητο δεν διαβάζεται από το παραστατικό. Μαθαίνεται από όσα έκανε ήδη ο
// χρήστης με τον ίδιο εκδότη. Μόνο όταν η απάντηση είναι μία.
import { suggestProperty, type PastFiling } from './propertyMatch';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

const ONE = [{ id: 'p1' }];
const TWO = [{ id: 'p1' }, { id: 'p2' }];
const DEI = '090000045';
const past = (afm: string | null, propertyId: string | null): PastFiling => ({ afm, propertyId });

ok('ένα ακίνητο: πάει εκεί', suggestProperty(DEI, ONE, []).propertyId === 'p1' && suggestProperty(DEI, ONE, []).why === 'only');
ok('κανένα ακίνητο: τίποτα', suggestProperty(DEI, [], []).propertyId === null);

ok('δύο ακίνητα, χωρίς ιστορικό: δεν μαντεύει', suggestProperty(DEI, TWO, []).propertyId === null);
const h1 = suggestProperty(DEI, TWO, [past(DEI, 'p2'), past(DEI, 'p2')]);
ok('ίδιος εκδότης πάντα στο ίδιο: προτείνεται', h1.propertyId === 'p2' && h1.why === 'history');
ok('ίδιος εκδότης σε δύο ακίνητα: δεν μαντεύει (η ίδια ΔΕΗ μπορεί να είναι δύο σπίτια)',
  suggestProperty(DEI, TWO, [past(DEI, 'p1'), past(DEI, 'p2')]).propertyId === null);
ok('άλλος εκδότης δεν μετρά', suggestProperty(DEI, TWO, [past('099999999', 'p1')]).propertyId === null);
ok('ΑΦΜ με κενά ή πρόθεμα EL ταιριάζει', suggestProperty('EL 090000045', TWO, [past(DEI, 'p1')]).propertyId === 'p1');
ok('ακίνητο που δεν υπάρχει πια δεν προτείνεται', suggestProperty(DEI, TWO, [past(DEI, 'p9')]).propertyId === null);
ok('δαπάνη χωρίς ακίνητο δεν μετρά', suggestProperty(DEI, TWO, [past(DEI, null), past(DEI, 'p1')]).propertyId === 'p1');
ok('χωρίς ΑΦΜ εκδότη: τίποτα', suggestProperty('', TWO, [past(null, 'p1')]).propertyId === null);

console.log(`propertyMatch: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
