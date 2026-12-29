import assert from 'node:assert/strict';
import { greekGuesses, latinFits, latinSame, latinWords, placeLatin, streetLatin } from './latin';

let n = 0;
const eq = (a: unknown, b: unknown, why: string) => { assert.deepEqual(a, b, why); n++; };

eq(greekGuesses('Exarchia'), ['ΕΞΑΡΧ'], 'σταματά πριν από την αμφιβολία της κατάληξης');
eq(greekGuesses('Kolonaki').includes('ΚΟΛΩΝΑΚ'), true, 'οι δύο γραφές του o');
eq(greekGuesses('Pangrati'), ['ΠΑΓΚΡΑΤ'], 'το ngr είναι ΓΚΡ');
eq(greekGuesses('Glyka Nera'), ['ΓΛΥΚ ΝΕΡ'], 'δύο λέξεις');
eq(greekGuesses('K'), [], 'ένα γράμμα δεν ρωτά');
eq(placeLatin('ΓΚΙΩΝΑΣ'), 'Gkionas', 'κεφαλαία του ΦΕΚ');
eq(placeLatin('Αθήνα, 1ο διαμέρισμα'), 'Athens, district 1', 'διαμέρισμα της Αθήνας');
eq(placeLatin('Κολωνάκι, Εξάρχεια'), 'Kolonaki, Exarcheia', 'γειτονιές');
eq(latinFits(latinWords('Exarchia'), latinWords(placeLatin('Εξάρχεια'))), true, 'ίδιος ήχος, άλλη γραφή');
eq(latinSame(latinWords('Halandri'), latinWords(placeLatin('Χαλανδρίου'))), true, 'ονομαστική και γενική');
eq(latinSame(latinWords('Halandri'), latinWords(placeLatin('ΧΑΛΑΝΔΡΙΤΣΑ'))), false, 'άλλο όνομα με την ίδια αρχή');
const zone = { code: 1, letter: 'Α', is_linear: false, eur_per_sqm: 1000, bounds: 'ΑΓΙΑΣ ΣΟΦΙΑΣ - ΠΑΤΗΣΙΩΝ' };
eq(streetLatin([zone], 'Patision 120').length, 1, 'δρόμος με λατινικά');
eq(streetLatin([zone], 'Akadimias').length, 0, 'δρόμος που δεν γράφεται');
console.log(`✓ ζώνες, λατινική γραφή: ${n} έλεγχοι πέρασαν`);
