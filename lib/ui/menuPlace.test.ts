// npx tsx lib/ui/menuPlace.test.ts
import { menuPlace, visibleBand } from './menuPlace';

let n = 0, fail = 0;
const ok = (name: string, c: boolean) => { n++; if (!c) { fail++; console.error('✗ ' + name); } };

// iPhone 13 με την κάτω μπάρα στα 584: οι δύο οθόνες που βρέθηκαν.
const band = visibleBand(664, { top: { bottom: 56, height: 56 }, bottom: { top: 584, height: 80 } });
ok('ο χώρος είναι ανάμεσα στις μπάρες', band.from === 56 && band.to === 584);
ok('χωρίς κάτω μπάρα, όλη η οθόνη', visibleBand(900, { top: { bottom: 64, height: 64 }, bottom: { top: 0, height: 0 } }).to === 900);
const row = menuPlace({ button: { top: 530, bottom: 570 }, height: 113, ...band, gap: 6, edge: 8 });
ok('δαπάνη χαμηλά στη λίστα: ανοίγει επάνω', row.up && row.top === 411 && row.top + 113 <= 530);
const acc = menuPlace({ button: { top: 175, bottom: 219 }, height: 680, ...band, gap: 6, edge: 8 });
ok('Λογιστική: κάτω, με κύλιση που τελειώνει πάνω από την μπάρα', !acc.up && acc.top + acc.maxHeight === 576);
const fits = menuPlace({ button: { top: 100, bottom: 140 }, height: 113, ...band, gap: 6, edge: 8 });
ok('όπου χωρά, ανοίγει κάτω από το κουμπί', !fits.up && fits.top === 146);

console.log(`menuPlace: ${n - fail} ok, ${fail} λάθος`);
if (fail) process.exit(1);
