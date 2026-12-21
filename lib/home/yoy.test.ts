// npx tsx lib/home/yoy.test.ts
//
// Η γραμμή «από πέρυσι» κάτω από το καθαρό: γράφεται μόνο όταν το περσινό
// υπάρχει και είναι θετικό, με ένα δεκαδικό, ελληνικό κόμμα και μείον U+2212.
import { yoyChange, yoyDirection, yoyText, yoyTextEn } from './yoy';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

ok('χωρίς περσινό: τίποτα', yoyChange(1676.09, null) === null);
ok('περσινό μηδέν: τίποτα', yoyChange(1676.09, 0) === null);
ok('περσινό αρνητικό: τίποτα', yoyChange(1676.09, -120) === null);
ok('μη αριθμός: τίποτα', yoyChange(Number.NaN, 1000) === null);
ok('άνοδος 4,2%', yoyChange(1042, 1000) === 4.2);
ok('πτώση 3%', yoyChange(970, 1000) === -3);
ok('στρογγυλοποίηση στο ένα δεκαδικό', yoyChange(1676.09, 1608.5) === 4.2);
ok('κατεύθυνση', yoyDirection(4.2) === 'up' && yoyDirection(-3) === 'down' && yoyDirection(0) === 'flat');
ok('κείμενο ανόδου', yoyText(4.2) === '+4,2% από πέρυσι');
ok('κείμενο πτώσης με U+2212', yoyText(-3) === '\u22123% από πέρυσι');
ok('κείμενο χωρίς μεταβολή', yoyText(0) === '0% από πέρυσι');
ok('χιλιάδες με τελεία', yoyText(1234.5) === '+1.234,5% από πέρυσι');
ok('αγγλικά με τον μορφοποιητή του καλούντα', yoyTextEn(-3, n => `${n}%`) === '\u22123% vs last year');

console.log(`yoy: ${pass} ✓, ${fail} ✗`);
if (fail) process.exit(1);
