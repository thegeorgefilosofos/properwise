// npx tsx app/accountant/initials.test.ts
// Το κουμπί του λογαριασμού στην πύλη λογιστή: όνομα, αλλιώς γραφείο, αλλιώς email.
import { accountInitials } from './initials';

let failed = 0;
const eq = (n: string, got: string, want: string) => {
  if (got === want) return;
  failed++; console.error(`✗ ${n}: «${got}» αντί για «${want}»`);
};

eq('όνομα δύο λέξεων', accountInitials({ name: 'Γιώργος Παπαδόπουλος', email: 'dokimi@example.com' }), 'ΓΠ');
eq('όνομα τριών λέξεων: πρώτη και τελευταία', accountInitials({ name: 'Άννα Μαρία Ιωάννου' }), 'ΑΙ');
eq('ο τόνος φεύγει στο κεφαλαίο', accountInitials({ name: 'ήρα ώρα' }), 'ΗΩ');
eq('χωρίς όνομα, το γραφείο (όχι σκέτο «D»)',
  accountInitials({ name: null, firm: 'Λογιστικό Γραφείο Παράδειγμα', email: 'dokimi@example.com' }), 'ΛΠ');
eq('κενό όνομα δεν μετρά', accountInitials({ name: '  ', firm: 'Νικολάου', email: 'x@y.gr' }), 'Ν');
eq('μόνο email: λέξεις του τοπικού μέρους', accountInitials({ email: 'giorgos.papas@example.com' }), 'GP');
eq('μόνο email μιας λέξης', accountInitials({ email: 'dokimi@example.com' }), 'D');
eq('τίποτα', accountInitials({}), '?');

if (failed) { console.error(`initials: ${failed} αποτυχίες`); process.exit(1); }
console.log('✓ initials: όνομα, γραφείο, email με αυτή τη σειρά');
