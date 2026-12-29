import assert from 'node:assert/strict';
import { greekGuesses, latinFits, latinSame, latinWords, placeLatin, rankPlaces, streetLatin } from './latin';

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
eq(greekGuesses('Toumba'), ['ΤΟΥΜΠ'], 'το mb είναι ΜΠ');
// Τα πραγματικά ονόματα του καταλόγου: το «Paros» έβγαζε πρώτη την Πάργα.
const area = (id: number, name: string, municipality: string, zones = 1, hint = '') => ({ id, name, municipality, zones, hint });
const order = (typed: string, rows: ReturnType<typeof area>[], towns: string[], same: string[]) => rankPlaces(latinWords(typed), rows, towns, same).map(a => a.name);
eq(order('Paros', [area(1, 'Πάργας', 'Πάργας', 4), area(2, 'ΝΑΟΥΣΑΣ', 'Πάρου', 3), area(3, 'ΠΑΡΟΙΚΙΑΣ', 'Πάρου', 5)], ['Πάρου', 'Πάργας'], ['Πάρου']),
  ['ΠΑΡΟΙΚΙΑΣ', 'ΝΑΟΥΣΑΣ', 'Πάργας'], 'ο δήμος με το ίδιο όνομα πριν από όποιον απλώς αρχίζει έτσι');
eq(order('Glyfada', [area(1, 'ΓΛΥΦΑΔΑΣ', 'Δωρίδος', 2), area(2, 'Γλυφάδας', 'Γλυφάδας', 18)], ['Γλυφάδας'], ['Γλυφάδας'])[0], 'Γλυφάδας', 'η έδρα του δήμου πρώτη');
eq(order('Kolonaki', [area(1, 'Αθήνα, 1ο διαμέρισμα', 'Αθηναίων', 48, 'Κολωνάκι, Εξάρχεια')], [], []).length, 1, 'γειτονιά από τη διευκρίνιση');
eq(greekGuesses('Agia Paraskevi'), ['ΑΓ ΠΑΡΑΣΚ'], 'η δεύτερη λέξη δίνει τις γραφές όταν η πρώτη είναι Αγία');
eq(greekGuesses('Agios Dimitrios').includes('ΑΓ ΔΗΜΗΤΡ'), true, 'Άγιος με το η και το ι');
eq(order('Agia Paraskevi', [area(1, 'ΑΓΙΑΣ ΠΑΡΑΣΚΕΥΗΣ', 'Δυτικής Λέσβου', 2), area(2, 'ΑΓ. ΠΑΡΑΣΚΕΥΗΣ', 'Αγίας Παρασκευής', 8)], ['Αγίας Παρασκευής'], ['Αγίας Παρασκευής'])[0], 'ΑΓ. ΠΑΡΑΣΚΕΥΗΣ', 'το «ΑΓ.» είναι και «ΑΓΙΑΣ»');
eq(rankPlaces(latinWords('Corfu'), [area(1, 'ΚΟΡΦΟΥ', 'Θήρας'), area(2, 'ΚΕΡΚΥΡΑΙΩΝ', 'Κέρκυρας', 9)], ['Κέρκυρας'], ['Κέρκυρας'], a => (a.id === 2 ? 'Corfu Town' : ''))[0].id, 2, 'το αγγλικό όνομα μετρά στην κατάταξη');
const zone = { code: 1, letter: 'Α', is_linear: false, eur_per_sqm: 1000, bounds: 'ΑΓΙΑΣ ΣΟΦΙΑΣ - ΠΑΤΗΣΙΩΝ' };
eq(streetLatin([zone], 'Patision 120').length, 1, 'δρόμος με λατινικά');
eq(streetLatin([zone], 'Akadimias').length, 0, 'δρόμος που δεν γράφεται');
console.log(`✓ ζώνες, λατινική γραφή: ${n} έλεγχοι πέρασαν`);
