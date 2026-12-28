import assert from 'node:assert/strict';
import { areaQuery, zonesOnStreet, type ZonePrice } from './match';

let n = 0;
const eq = (a: unknown, b: unknown, why: string) => { assert.deepEqual(a, b, why); n++; };

eq(areaQuery('Χαλάνδρι'), 'ΧΑΛΑΝΔΡ', 'ονομαστική');
eq(areaQuery('Δήμος Χαλανδρίου'), 'ΧΑΛΑΝΔΡΙ', 'γενική με τη λέξη δήμος');
eq(areaQuery('κυψέλη'), 'ΚΥΨΕΛ', 'πεζά χωρίς τόνο στο ίδιο κλειδί');
eq(areaQuery('Νέα Σμύρνη'), 'ΝΕΑ ΣΜΥΡΝ', 'δύο λέξεις');
eq(areaQuery('Χίος'), 'ΧΙΟ', 'τέσσερα γράμματα');
eq(areaQuery('Χ'), '', 'ένα γράμμα δεν ρωτά');
eq(areaQuery('  %_ '), '', 'σύμβολα δεν ρωτούν');

const z = (code: number, bounds: string | null, is_linear = false): ZonePrice => ({ code, letter: 'Α', is_linear, eur_per_sqm: 1000, bounds });
const Z = [
  z(1, 'ΠΑΤΗΣΙΩΝ (από Χέυδεν μέχρι Κοδριγκτώνος) δεξιά', true),
  z(2, 'ΑΓΙΑΣ ΖΩΝΗΣ - ΣΟΦΙΑΣ - ΚΥΨΕΛΗΣ'),
  z(3, 'ΑΓΙΑΣ ΣΟΦΙΑΣ - ΠΑΤΗΣΙΩΝ'),
  z(4, null),
];
const codes = (s: string) => zonesOnStreet(Z, s).map(x => x.code);
eq(codes('Πατησίων 120'), [1, 3], 'ο αριθμός αγνοείται');
eq(codes('Αγίας Σοφίας'), [3], 'οι λέξεις ανήκουν στον ίδιο δρόμο');
eq(codes('οδός Κυψέλης'), [2], 'η λέξη οδός αγνοείται');
eq(codes('Χέυδεν'), [1], 'και οι δρόμοι στα άκρα του τμήματος');
eq(codes('Ακαδημίας'), [], 'δρόμος που δεν γράφεται');
eq(codes('12'), [], 'μόνο αριθμός');
console.log(`✓ ζώνες: ${n} έλεγχοι πέρασαν`);
