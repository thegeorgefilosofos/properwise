// npx tsx lib/auth/accountKind.test.ts
//
// Η σελίδα των λογιστών (/logistes) στέλνει στην εγγραφή με `?kind=firm`, ώστε
// ο λογιστής να βρει ανοιχτή τη φόρμα του γραφείου αντί για του ιδιοκτήτη.
// Μόνο η ακριβής τιμή ανοίγει το γραφείο· οτιδήποτε άλλο αφήνει την προεπιλογή.
import { accountKindFromParam } from './accountKind';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

ok('firm ανοίγει το γραφείο', accountKindFromParam('firm') === 'firm');
ok('με κενά γύρω του', accountKindFromParam(' firm ') === 'firm');
ok('χωρίς παράμετρο: προεπιλογή', accountKindFromParam(null) === null);
ok('κενό: προεπιλογή', accountKindFromParam('') === null);
ok('owner: προεπιλογή, όχι ρητό', accountKindFromParam('owner') === null);
ok('άγνωστη τιμή: προεπιλογή', accountKindFromParam('logistis') === null);
ok('κεφαλαία δεν ανοίγουν τίποτα', accountKindFromParam('FIRM') === null);

console.log(`accountKind: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
