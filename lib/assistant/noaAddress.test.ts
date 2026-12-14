// npx tsx lib/assistant/noaAddress.test.ts
//
// ΤΑ ΣΤΑΘΕΡΑ ΜΗΝΥΜΑΤΑ ΤΗΣ ΝΟΑΣ ΑΚΟΛΟΥΘΟΥΝ ΤΗΝ ΠΡΟΣΦΩΝΗΣΗ. Ο χρήστης διαλέγει
// ενικό ή πληθυντικό (prefs.formal). Οι απαντήσεις του μοντέλου το σέβονταν,
// τα σταθερά μηνύματα του κώδικα όχι: έλεγαν «Πες μου» και σε όποιον είχε
// διαλέξει πληθυντικό. Η Νόα κρατά το πρώτο πρόσωπο και στις δύο μορφές.
import { noaLines } from './noaAddress';
import { CONFIRM_WORDS } from './confirmWords';
import { SETUP_REFUSAL } from '../../app/dashboard/components/assistantPersona';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `\n    ${d}` : '')) } };

/** Όλα τα κείμενα μιας μορφής, με δείγματα για τα ορίσματα. */
const texts = (formal: boolean): string[] => {
  const L = noaLines(formal);
  return [
    L.setupRefusal, L.reachCall('Κώστας'), L.reach('Viber', 'Κώστας'), L.clientNotFound('Γιάννης', 'Πελάτες'),
    L.dpaLink, L.dpaEntry('την'), L.dpaEntry('το'), L.photoUnreadable, L.photoUnclear, L.expired, L.changed,
  ];
};

// Οι προστακτικές ενικού που χρησιμοποιούν τα μηνύματα, και οι αντωνυμίες του ενικού.
const SINGULAR = ['Πάτησε', 'πάτησε', 'Πες', 'πες', 'Ζήτα', 'ζήτα', 'ζήτησέ', 'Ζήτησέ', 'Δοκίμασε', 'Πρόσθεσε', 'άνοιξε', 'στείλεις', 'εσύ'];
const hasSingular = (t: string) => SINGULAR.some(w => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, 'u').test(t));

const informal = texts(false), formal = texts(true);
formal.forEach((t, i) => ok(`πληθυντικός #${i}: καμία προστακτική ενικού`, !hasSingular(t), t));
informal.forEach((t, i) => ok(`ενικός #${i}: μένει στον ενικό`, hasSingular(t), t));
formal.forEach((t, i) => ok(`#${i}: οι δύο μορφές διαφέρουν`, t !== informal[i], t));
[...formal, ...informal].forEach((t, i) => ok(`#${i}: χωρίς κόμμα πριν από «και»`, !/,\sκαι\s/.test(t), t));
// Η Νόα μιλά σε πρώτο πρόσωπο και στον πληθυντικό.
ok('πρώτο πρόσωπο: «Πείτε μου»', /πείτε μου/.test(noaLines(true).photoUnreadable));
ok('πρώτο πρόσωπο: «Ζητήστε μου»', /Ζητήστε μου/.test(noaLines(true).dpaLink));
// Το λάθος «ζήτησέ τη ξανά» δεν επιστρέφει.
ok('«ζήτησέ την ξανά», όχι «τη ξανά»', ![...formal, ...informal].some(t => /τη ξανά/.test(t)));
// Οι σταθερές που διαβάζει ο διακομιστής μένουν η μορφή του ενικού.
ok('CONFIRM_WORDS.expired = ενικός', CONFIRM_WORDS.expired === noaLines(false).expired);
ok('CONFIRM_WORDS.changed = ενικός', CONFIRM_WORDS.changed === noaLines(false).changed);
ok('SETUP_REFUSAL = ενικός', SETUP_REFUSAL === noaLines(false).setupRefusal);

console.log(`noaAddress: ${pass} ✓, ${fail} ✗`);
if (fail) process.exit(1);
