// npx tsx lib/mydata/guide.test.ts
//
// Ο ΟΔΗΓΟΣ «ΠΩΣ ΒΡΙΣΚΩ ΤΟ ΚΛΕΙΔΙ» (ιδιοκτήτης 11/12/2026, 14/12/2026): τα ονόματα
// της ΑΑΔΕ από ΜΙΑ σταθερά, κοινή με την οθόνη σύνδεσης και ίδια με το
// docs/product/mydata.md. Τέσσερα βήματα, λίγα λόγια, ουδέτερη φωνή, πραγματικές
// εικόνες που υπάρχουν, μικρές, με τις διαστάσεις του αρχείου.
import { readFileSync, existsSync } from 'node:fs';
import { GUIDE_STEPS, GUIDE_TITLE, GUIDE_NO_BUSINESS, FIELD_KEY, FIELD_USER, GUIDE_LINK, GUIDE_FILL, ART_NOTE, ART_USER, ART_KEY } from './guide';
import { AADE_MENU } from './selfText';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

const menu = Object.values(AADE_MENU) as string[];
const connect = readFileSync('app/dashboard/components/MydataConnect.tsx', 'utf8');

// ΜΙΑ ΣΤΑΘΕΡΑ. Κάθε όνομα της ΑΑΔΕ στον οδηγό είναι τιμή του AADE_MENU και
// κάθε τιμή του AADE_MENU φαίνεται στον οδηγό.
ok('κάθε όνομα ΑΑΔΕ του οδηγού έρχεται από το AADE_MENU', GUIDE_STEPS.every(s => s.path.every(p => menu.includes(p))));
ok('η σειρά: σελίδα εγγραφής, νέα εγγραφή χρήστη, χρήστες με όνομα και κλειδί',
  GUIDE_STEPS.flatMap(s => s.path).join('|') === [AADE_MENU.register, AADE_MENU.newUser, AADE_MENU.newUser, AADE_MENU.addUser, AADE_MENU.confirm, AADE_MENU.users, AADE_MENU.userName, AADE_MENU.key].join('|'));
// Κάθε όνομα της ΑΑΔΕ που λέει το κείμενο ενός βήματος είναι στη διαδρομή του.
for (const s of GUIDE_STEPS) for (const n of menu) if (s.text.includes(`«${n}»`)) ok(`βήμα «${s.id}»: το «${n}» είναι στη διαδρομή του`, s.path.includes(n));
const doc = readFileSync('docs/product/mydata.md', 'utf8');
for (const n of menu) ok(`το «${n}» γράφεται έτσι στο docs/product/mydata.md`, doc.includes(`«${n}»`));
ok('η οθόνη σύνδεσης δείχνει τον ίδιο οδηγό', connect.includes('<MydataGuide'));
// Το τελευταίο βήμα λέει σε ποιο πεδίο μπαίνει το κλειδί, με το όνομα που έχει το πεδίο.
// Το τελευταίο βήμα αντιστοιχίζει τα ονόματα της ΑΑΔΕ στα πεδία, χωρίς κεφαλίδες της διεπαφής.
const last = GUIDE_STEPS[GUIDE_STEPS.length - 1].text;
ok('το τελευταίο βήμα: «Subscription key» στο «Κλειδί ΑΑΔΕ»', last.includes(`«${AADE_MENU.key}» στο «${FIELD_KEY}»`));
ok('το τελευταίο βήμα: «Όνομα χρήστη» στο «Όνομα χρήστη ΑΑΔΕ»', last.includes(`«${AADE_MENU.userName}» στο «${FIELD_USER}»`));
ok('κανένα όνομα κεφαλίδας της διεπαφής στο κείμενο', GUIDE_STEPS.every(s => !/aade-user-id|ocp-apim/i.test(s.text + s.title)));
ok('τα κουμπιά του οδηγού είναι ουσιαστικά', /^Κλειδί /.test(GUIDE_LINK) && /^Συμπλήρωση /.test(GUIDE_FILL));
// ΕΝΑΣ ΣΥΝΔΕΣΜΟΣ ΠΡΟΣ ΤΗΝ ΑΑΔΕ: το πρώτο βήμα δείχνει το κουμπί της οθόνης, ο οδηγός δεν έχει δικό του.
ok('το πρώτο βήμα δείχνει το κουμπί «Κλειδί στην ΑΑΔΕ»', GUIDE_STEPS[0].text.includes(`«${GUIDE_LINK}»`));
ok('η οθόνη σύνδεσης έχει το κουμπί με την ίδια ετικέτα', readFileSync('app/dashboard/components/MydataConnect.tsx', 'utf8').includes('newTab>{GUIDE_LINK}</Btn>'));
ok('ο οδηγός δεν έχει δικό του σύνδεσμο προς την ΑΑΔΕ', !/href=/.test(readFileSync('app/dashboard/components/MydataGuide.tsx', 'utf8')));
ok('το «Κλειδί ΑΑΔΕ» είναι η ετικέτα του πεδίου', connect.includes(`label="${FIELD_KEY}"`));
ok('το «Όνομα χρήστη ΑΑΔΕ» είναι η ετικέτα του πεδίου', connect.includes(`label="${FIELD_USER}"`));

// ΛΙΓΑ ΛΟΓΙΑ, ΟΥΔΕΤΕΡΗ ΦΩΝΗ.
const words = (t: string) => t.replace(/«[^»]*»/g, 'Χ').split(/\s+/).filter(Boolean).length;
ok('τρία ή τέσσερα βήματα', GUIDE_STEPS.length >= 3 && GUIDE_STEPS.length <= 4);
ok('το πρώτο βήμα ανοίγει τη σελίδα εγγραφής, το τελευταίο τα πεδία', GUIDE_STEPS[0].path[0] === AADE_MENU.register);
for (const s of GUIDE_STEPS) {
  ok(`βήμα «${s.id}»: το πολύ 8 λέξεις`, words(s.text) <= 8);
  ok(`βήμα «${s.id}»: ουδέτερη φωνή`, !/(^|[^\p{L}])(σου|μου|σας|εσύ)(?=$|[^\p{L}])/u.test(s.text));
  ok(`βήμα «${s.id}»: χωρίς θαυμαστικό`, !s.text.includes('!'));
  ok(`βήμα «${s.id}»: χωρίς κόμμα πριν από το «και»`, !/,\s*και(?![\p{L}\p{N}])/u.test(s.text));
  ok(`βήμα «${s.id}»: δεν ζητά κωδικούς TAXISnet εδώ`, !/κωδικ/i.test(s.text));
}
ok('ο τίτλος λέει τον χρόνο', /1 λεπτό/.test(GUIDE_TITLE));

// ΤΙΜΙΑ ΣΗΜΕΙΩΣΗ ΓΙΑ ΑΦΜ ΧΩΡΙΣ ΕΠΙΧΕΙΡΗΣΗ.
ok('η σημείωση δείχνει τον δρόμο «Μέσω του λογιστή μου»', GUIDE_NO_BUSINESS.includes('«Μέσω του λογιστή μου»'));
ok('η σημείωση δεν υπόσχεται ότι η ΑΑΔΕ δέχεται ΑΦΜ ιδιώτη', !/(δέχεται|δίνει) (πάντα|σίγουρα)|εγγυ/i.test(GUIDE_NO_BUSINESS));

// ΠΕΡΙΓΡΑΦΕΣ ΕΙΚΟΝΩΝ: ελληνικές, χτισμένες από το AADE_MENU, καμία γραμμένη με το χέρι.
for (const s of GUIDE_STEPS) {
  ok(`βήμα «${s.id}»: η περιγραφή αρχίζει «ΑΑΔΕ, απλοποιημένα: » και λέει όνομα της διαδρομής`, s.alt.startsWith('ΑΑΔΕ, απλοποιημένα: ') && s.path.some(p => s.alt.includes(p)));
  ok(`βήμα «${s.id}»: η περιγραφή είναι ελληνική`, /\p{Script=Greek}{4,}/u.test(s.alt.slice(6)));
}
{
  const src = readFileSync('lib/mydata/guide.ts', 'utf8');
  ok('καμία περιγραφή γραμμένη με το χέρι στο guide.ts', [...src.matchAll(/alt:\s*'([^']*)'/g)].length === 0);
}

// ΑΠΕΙΚΟΝΙΣΕΙΣ, ΟΧΙ ΣΤΙΓΜΙΟΤΥΠΑ (ιδιοκτήτης 14/12/2026): σχέδια με τα δικά μας
// χρώματα, χωρίς εικόνες, με τίμια σημείωση και χωρίς κανένα προσωπικό στοιχείο.
const art = readFileSync('app/dashboard/components/MydataGuideArt.tsx', 'utf8');
for (const s of GUIDE_STEPS) ok(`βήμα «${s.id}»: υπάρχει απεικόνιση`, new RegExp(`\\b${s.id}: [A-Z]\\w+`).test(art));
ok('η απεικόνιση δεν φορτώνει εικόνες', !/<img|<picture|RuntimeImg|url\(/.test(art));
ok('η απεικόνιση δεν έχει δικά της χρώματα (μόνο tokens)', !/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(art));
ok('τα λεκτικά της ΑΑΔΕ στην απεικόνιση έρχονται από το AADE_MENU', ['register', 'users', 'newUser', 'userName', 'addUser', 'key'].every(k => art.includes(`AADE_MENU.${k}`)));
ok('η σημείωση λέει ότι είναι απλοποιημένη απεικόνιση της ΑΑΔΕ', /^Απλοποιημένη απεικόνιση/.test(ART_NOTE) && ART_NOTE.includes('ΑΑΔΕ'));
ok('ο οδηγός δείχνει τη σημείωση', readFileSync('app/dashboard/components/MydataGuide.tsx', 'utf8').includes('{ART_NOTE}'));
ok('το κλειδί στην απεικόνιση είναι μόνο τελείες', /^•{8,}$/.test(ART_KEY));
ok('το όνομα χρήστη στην απεικόνιση είναι ενδεικτικό', ART_USER === 'properwise01');
ok('κανένα στιγμιότυπο δεν μένει στο public/mydata-guide', !existsSync('public/mydata-guide'));

console.log(`guide: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
