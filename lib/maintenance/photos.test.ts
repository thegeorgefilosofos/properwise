// npx tsx lib/maintenance/photos.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΦΩΤΟΓΡΑΦΙΑ ΠΟΥ ΔΕΝ ΥΠΟΓΡΑΦΕΤΑΙ ΔΕΝ ΓΙΝΕΤΑΙ ΣΠΑΣΜΕΝΗ ΕΙΚΟΝΑ
// ─────────────────────────────────────────────────────────────────────────
// Μετά την ανάκληση ενός συνδέσμου, οι φωτογραφίες που ανέβηκαν με τον παλιό
// μένουν στον φάκελο του παλιού κουπονιού. Η πολιτική ανάγνωσης κρίνει από
// τον πρώτο φάκελο, άρα η υπογραφή τους αποτυγχάνει ΑΝΑ ΑΡΧΕΙΟ, ενώ η κλήση
// συνολικά πετυχαίνει. Πριν: σιωπηλό κενό. Τώρα: μετρημένες, για ουδέτερη
// σημείωση στη λίστα αιτημάτων.
// ═══════════════════════════════════════════════════════════════════════════
import { signMaintenancePhotos, PHOTOS_MISSING_SAY, PHOTOS_REVOKED_SAY } from './photos';

let pass = 0, fail = 0;
const fails: string[] = [];
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; fails.push(n); } };

const fake = (rows: { signedUrl: string | null; error: string | null }[] | null, error: unknown = null) => ({
  storage: { from: () => ({ createSignedUrls: async () => ({ data: rows, error }) }) },
}) as unknown as Parameters<typeof signMaintenancePhotos>[0];

void (async () => {
  const reqs = [
    { id: 'a', photos: ['oldtoken/1.jpg', 'oldtoken/2.jpg'] },
    { id: 'b', photos: ['newtoken/3.jpg'] },
    { id: 'c', photos: [] },
  ];
  const r = await signMaintenancePhotos(fake([
    { signedUrl: null, error: 'Object not found' },
    { signedUrl: null, error: 'Object not found' },
    { signedUrl: 'https://x/3', error: null },
  ]), reqs);
  ok('όσες υπογράφηκαν μπαίνουν στον χάρτη', r.map.b?.length === 1 && !r.map.a);
  ok('όσες δεν υπογράφηκαν μετριούνται ανά αίτημα', r.unsigned.a === 2 && !r.unsigned.b);
  ok('καμία γενική αποτυχία όταν πέφτουν μόνο κάποιες', r.error === '');

  const none = await signMaintenancePhotos(fake([]), [{ id: 'x', photos: null }]);
  ok('χωρίς φωτογραφίες: τίποτα μετρημένο', Object.keys(none.unsigned).length === 0);

  const down = await signMaintenancePhotos(fake(null, { message: 'down' }), reqs);
  ok('γενική αποτυχία: σφάλμα, όχι μέτρημα', down.error !== '' && Object.keys(down.unsigned).length === 0);

  // Το `\b` δεν ταιριάζει δίπλα σε ελληνικά γράμματα: ο παλιός έλεγχος δεν μπορούσε να αποτύχει.
  const voice = (v: string) => !/(^|[\s«])(σου|μου)([\s».,]|$)/.test(v);
  ok('ο έλεγχος φωνής πιάνει το «σου»', !voice('Οι φωτογραφίες σου χάθηκαν.'));
  ok('οι σημειώσεις είναι ουδέτερες', voice(PHOTOS_MISSING_SAY) && voice(PHOTOS_REVOKED_SAY));
  ok('καμία υπόσχεση για «επόμενη ενημέρωση» ή «νέα προσπάθεια»', !/επόμενη ενημέρωση|νέα προσπάθεια/i.test(PHOTOS_MISSING_SAY + PHOTOS_REVOKED_SAY));

  // ── ΣΒΗΣΜΕΝΟ ΑΡΧΕΙΟ ΔΕΝ ΕΙΝΑΙ ΑΝΑΚΛΗΜΕΝΟΣ ΣΥΝΔΕΣΜΟΣ ─────────────────────
  // Μόνο φωτογραφία που δεν υπογράφηκε ΚΑΙ ζει σε φάκελο άλλου κουπονιού από
  // το τρέχον χρεώνεται στην ανάκληση. Στο τρέχον κουπόνι, ή χωρίς γνωστό
  // κουπόνι, είναι αρχείο που λείπει.
  const t = await signMaintenancePhotos(fake([
    { signedUrl: null, error: 'Object not found' },
    { signedUrl: null, error: 'Object not found' },
    { signedUrl: null, error: 'Object not found' },
  ]), reqs, 'newtoken');
  ok('παλιό κουπόνι: ανάκληση', t.revoked.a === 2);
  ok('τρέχον κουπόνι: όχι ανάκληση, αρχείο που λείπει', !t.revoked.b && t.unsigned.b === 1);
  const u = await signMaintenancePhotos(fake([
    { signedUrl: null, error: 'Object not found' },
    { signedUrl: null, error: 'Object not found' },
    { signedUrl: 'https://x/3', error: null },
  ]), reqs);
  ok('χωρίς γνωστό κουπόνι: καμία ανάκληση', Object.keys(u.revoked).length === 0 && u.unsigned.a === 2);

  console.log(fail === 0 ? `✓ maintenance photos: ${pass} έλεγχοι πέρασαν` : `✗ maintenance photos: ${fail} απέτυχαν από ${pass + fail}\n  ${fails.join('\n  ')}`);
  if (fail > 0) process.exit(1);
})();
