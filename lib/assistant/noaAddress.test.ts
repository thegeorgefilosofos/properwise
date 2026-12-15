// npx tsx lib/assistant/noaAddress.test.ts
//
// ΤΑ ΣΤΑΘΕΡΑ ΜΗΝΥΜΑΤΑ ΤΗΣ ΝΟΑΣ ΑΚΟΛΟΥΘΟΥΝ ΤΗΝ ΠΡΟΣΦΩΝΗΣΗ. Ο χρήστης διαλέγει
// ενικό ή πληθυντικό (prefs.formal). Οι απαντήσεις του μοντέλου το σέβονταν,
// τα σταθερά μηνύματα του κώδικα όχι: έλεγαν «Πες μου» και σε όποιον είχε
// διαλέξει πληθυντικό. Η Νόα κρατά το πρώτο πρόσωπο και στις δύο μορφές.
import { readFileSync } from 'node:fs';
import { noaLines } from './noaAddress';
import { CONFIRM_WORDS } from './confirmWords';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `\n    ${d}` : '')) } };

/** Όλα τα κείμενα μιας μορφής, με δείγματα για τα ορίσματα. */
const texts = (formal: boolean): string[] => {
  const L = noaLines(formal);
  return [
    L.setupRefusal, L.reachCall('Κώστας'), L.reach('Viber', 'Κώστας'), L.clientNotFound('Γιάννης', 'Πελάτες'),
    L.dpaLink, L.dpaEntry('την'), L.dpaEntry('το'), L.photoUnreadable, L.photoUnclear, L.photoRetry, L.photoTooBig(10), L.expired, L.changed,
    L.contactNotFound('Κώστας'), L.noContactDetails('Κώστας', 'τηλέφωνο ούτε email'), L.duplicate('Υπάρχει ίδια.'),
    L.scanFailed, L.retry, L.tryFrom('την καρτέλα Εκκρεμότητες'), L.retryOrAdd('την', 'από την καρτέλα Δαπάνες'),
    L.retryOrDo('από την αντίστοιχη καρτέλα'), L.canAddFrom('το', 'από την καρτέλα «Απογραφή»'),
    L.checkinCopied('Γιάννης', 'https://x'), L.checkinReady('Γιάννης', 'https://x'),
    L.bookExists('Επίσκεψη'), L.booked('Επίσκεψη', '3/11'), L.whichOne, L.wantToSee, L.addTo('Οικονομικά'),
    L.openToAdd('τις Επαφές', 'κι άλλα'), L.openToFill('την καρτέλα'),
  ];
};

// Οι προστακτικές ενικού που χρησιμοποιούν τα μηνύματα και οι αντωνυμίες του ενικού.
const SINGULAR = ['Πάτησε', 'πάτησε', 'Πες', 'πες', 'Ζήτα', 'ζήτα', 'ζήτησέ', 'Ζήτησέ', 'Δοκίμασε', 'Πρόσθεσε', 'πρόσθεσέ', 'άνοιξε', 'στείλεις', 'εσύ',
  'κάν’', 'μπορείς', 'Μπορείς', 'διορθώσεις', 'προσθέσεις', 'Αντέγραψέ', 'Στείλ’', 'στείλ’', 'Θέλεις', 'δεις', 'λάβεις', 'εννοείς', 'συμπληρώσεις'];
const hasSingular = (t: string) => SINGULAR.some(w => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, 'u').test(t));

const informal = texts(false), formal = texts(true);
formal.forEach((t, i) => ok(`πληθυντικός #${i}: καμία προστακτική ενικού`, !hasSingular(t), t));
informal.forEach((t, i) => ok(`ενικός #${i}: μένει στον ενικό`, hasSingular(t), t));
formal.forEach((t, i) => ok(`#${i}: οι δύο μορφές διαφέρουν`, t !== informal[i], t));
[...formal, ...informal].forEach((t, i) => ok(`#${i}: χωρίς κόμμα πριν από «και»`, !/,\sκαι\s/.test(t), t));
// Η Νόα μιλά σε πρώτο πρόσωπο και στον πληθυντικό.
ok('πρώτο πρόσωπο: «Πείτε μου»', /πείτε μου/.test(noaLines(true).photoUnreadable));
ok('πρώτο πρόσωπο: «Ζητήστε μου»', /Ζητήστε μου/.test(noaLines(true).dpaLink));
// Μια γραμμή επανάληψης, ρητά: στον πληθυντικό «Δοκιμάστε ξανά ή προσθέστε την».
ok('επανάληψη στον πληθυντικό', noaLines(true).retryOrAdd('την', 'από την καρτέλα Δαπάνες') === 'Δοκιμάστε ξανά ή προσθέστε την από την καρτέλα Δαπάνες.');
ok('επανάληψη στον ενικό', noaLines(false).retryOrAdd('την', 'από την καρτέλα Δαπάνες') === 'Δοκίμασε ξανά ή πρόσθεσέ την από την καρτέλα Δαπάνες.');
// Το λάθος «ζήτησέ τη ξανά» δεν επιστρέφει.
ok('«ζήτησέ την ξανά», όχι «τη ξανά»', ![...formal, ...informal].some(t => /τη ξανά/.test(t)));
// Η αποτυχία ανάγνωσης φωτογραφίας (σφάλμα δικτύου) ακολουθεί κι αυτή την προσφώνηση.
ok('photoRetry στον πληθυντικό', noaLines(true).photoRetry === 'Δεν μπόρεσα να διαβάσω τη φωτογραφία τώρα. Δοκιμάστε ξανά.');
ok('photoRetry στον ενικό', noaLines(false).photoRetry === 'Δεν μπόρεσα να διαβάσω τη φωτογραφία τώρα. Δοκίμασε ξανά.');
// Κανένα σταθερό μήνυμα φωτογραφίας δεν ξαναγράφεται με το χέρι στη συνομιλία.
const chat = readFileSync(new URL('../../app/dashboard/components/assistant/useAssistantChat.ts', import.meta.url), 'utf8');
ok('useAssistantChat: η φράση της φωτογραφίας έρχεται από το noaLines', !chat.includes('Δεν μπόρεσα να διαβάσω τη φωτογραφία'));
ok('photoTooBig στον πληθυντικό', noaLines(true).photoTooBig(10) === 'Η φωτογραφία είναι πάνω από 10 MB. Δοκιμάστε μικρότερη.');
ok('photoTooBig στον ενικό', noaLines(false).photoTooBig(10) === 'Η φωτογραφία είναι πάνω από 10 MB. Δοκίμασε μικρότερη.');
ok('useAssistantChat: το όριο μεγέθους έρχεται από το noaLines', !chat.includes('Η φωτογραφία είναι πάνω από'));
// Οι σταθερές που διαβάζει ο διακομιστής μένουν η μορφή του ενικού.
ok('CONFIRM_WORDS.expired = ενικός', CONFIRM_WORDS.expired === noaLines(false).expired);
ok('CONFIRM_WORDS.changed = ενικός', CONFIRM_WORDS.changed === noaLines(false).changed);

console.log(`noaAddress: ${pass} ✓, ${fail} ✗`);
if (fail) process.exit(1);
