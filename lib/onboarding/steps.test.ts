// npx tsx lib/onboarding/steps.test.ts
//
// Ο ΔΡΟΜΟΣ ΩΣ ΤΟΝ ΠΡΩΤΟ ΦΟΡΟ ΕΙΝΑΙ ΕΝΑΣ. Ο οδηγός διαβάζει τον πίνακα· εδώ
// κλειδώνουν ο αριθμός, η σειρά, η γραφή των ονομάτων και το ότι ο οδηγός
// πράγματι τον εισάγει αντί να γράφει δικά του ονόματα. (Η υποδοχή, που τον
// διάβαζε επίσης, έφυγε στις 29/11/2026.)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ONBOARDING_STEPS, PRIMARY_TYPES, MORE_TYPES, PRIMARY_STATUSES, MORE_STATUSES,
  typeNeedsMore, statusNeedsMore, defaultPropertyName, stepLabels, NOT_RENTED_STEP_LABEL,
} from './steps';
import { PROPERTY_TYPES } from '@/lib/property/types';
import { STATUSES } from '@/lib/property/status';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

ok('τρία βήματα', ONBOARDING_STEPS.length === 3);
ok('η σειρά: τύπος, μίσθωμα, φόρος', ONBOARDING_STEPS.map(s => s.id).join() === 'type,rent,tax');
ok('ο φόρος είναι ο προορισμός, το τελευταίο βήμα', ONBOARDING_STEPS[ONBOARDING_STEPS.length - 1].id === 'tax');
const labels = ONBOARDING_STEPS.map(s => s.label);
ok('μοναδικά ονόματα', new Set(labels).size === labels.length);
ok('ονοματικές φράσεις ως τρεις λέξεις', labels.every(l => l.split(/\s+/).length <= 3));
ok('πρώτο γράμμα κεφαλαίο, τα υπόλοιπα όχι (sentence case)', labels.every(l => /^\p{Lu}/u.test(l) && !/\s\p{Lu}/u.test(l)));
ok('χωρίς τελεία, κόμμα ή παύλα', labels.every(l => !/[.,—–]/.test(l)));
ok('κανένας αριθμός στα ονόματα', labels.every(l => !/\d/.test(l)));

ok('έξι τύποι πρώτοι', PRIMARY_TYPES.length === 6);
ok('τέσσερις καταστάσεις πρώτες', PRIMARY_STATUSES.length === 4);
ok('κάθε τύπος υπάρχει ακριβώς μία φορά', [...PRIMARY_TYPES, ...MORE_TYPES].sort().join() === [...PROPERTY_TYPES].sort().join());
ok('κάθε κατάσταση υπάρχει ακριβώς μία φορά', [...PRIMARY_STATUSES, ...MORE_STATUSES].sort().join() === STATUSES.map(s => s.key).sort().join());
ok('η μακροχρόνια μίσθωση είναι η πρώτη κατάσταση', PRIMARY_STATUSES[0] === 'rent_long');
ok('το διαμέρισμα είναι ο πρώτος τύπος', PRIMARY_TYPES[0] === 'apartment');
ok('οικόπεδο: ανοίγει η λίστα των υπολοίπων', typeNeedsMore('land'));
ok('διαμέρισμα: η λίστα μένει κλειστή', !typeNeedsMore('apartment') && !typeNeedsMore(null));
ok('ανακαίνιση: ανοίγει η λίστα των υπολοίπων', statusNeedsMore('renovation'));
ok('κενό: η λίστα μένει κλειστή', !statusNeedsMore('vacant') && !statusNeedsMore(null));

ok('μη νοικιασμένο: το δεύτερο βήμα λέγεται ΕΝΦΙΑ, όχι Μίσθωμα', stepLabels(false)[1] === NOT_RENTED_STEP_LABEL && !stepLabels(false).includes('Μίσθωμα'));
ok('νοικιασμένο ή χωρίς κατάσταση: τα βασικά βήματα', stepLabels(true).join() === ONBOARDING_STEPS.map(s => s.label).join() && stepLabels(null).join() === stepLabels(true).join());
ok('όνομα: η διεύθυνση όταν υπάρχει', defaultPropertyName('Διαμέρισμα', ' Σόλωνος 12 ') === 'Σόλωνος 12');
ok('όνομα: ο τύπος χωρίς διεύθυνση', defaultPropertyName('Διαμέρισμα', '') === 'Διαμέρισμα' && defaultPropertyName('Μονοκατοικία') === 'Μονοκατοικία');

ok('όνομα: το δεύτερο ανώνυμο στούντιο παίρνει αριθμό', defaultPropertyName('Στούντιο', '', ['Στούντιο']) === 'Στούντιο 2');
ok('όνομα: ο πρώτος ελεύθερος αριθμός', defaultPropertyName('Στούντιο', null, ['Στούντιο', ' στούντιο 2 ', 'Γραφείο']) === 'Στούντιο 3');
ok('όνομα: άλλο όνομα δεν μετρά', defaultPropertyName('Στούντιο', '', ['Στούντιο Κυψέλη']) === 'Στούντιο');
ok('όνομα: η ίδια διεύθυνση με παρένθεση, όχι δεύτερος αριθμός', defaultPropertyName('Στούντιο', 'Σόλωνος 12', ['Σόλωνος 12']) === 'Σόλωνος 12 (2)');

// Ο ΟΔΗΓΟΣ ΔΙΑΒΑΖΕΙ ΤΟΝ ΠΙΝΑΚΑ. Αν ξαναγράψει τα ονόματα με το χέρι, θα
// αποκλίνουν την πρώτη φορά που αλλάξει ο πίνακας.
const root = process.cwd();
const wizard = readFileSync(join(root, 'app/dashboard/components/AddPropertyWizard.tsx'), 'utf8');
ok('ο οδηγός εισάγει τα βήματα', /stepLabels\(/.test(wizard));
for (const l of labels) {
  ok(`ο οδηγός δεν γράφει με το χέρι «${l}»`, !wizard.includes(`'${l}'`));
}

console.log(`${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
