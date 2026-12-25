// npx tsx lib/assistant/voice.test.ts
//
// Η φωνή της Νόας (24/12/2026): η γλώσσα της απάντησης καθρεφτίζει την
// ερώτηση και το τελικό γυάλισμα διορθώνει τη γραφή χωρίς να αγγίζει ψηφίο,
// ετικέτα, κώδικα ή σύνδεσμο.
import { polishAnswer, replyLanguage, lastUserText, NOA_VOICE } from './voice';
// ΤΟ ΚΟΜΜΑ ΠΡΙΝ ΑΠΟ ΤΟ «και» ΕΙΝΑΙ ΕΔΩ ΕΠΙΤΗΔΕΣ: είναι το λάθος που διορθώνεται.
// Χτίζεται από τη σταθερά `C`, ώστε ο φύλακας guard-comma-kai να μη βλέπει λάθος
// στο κείμενο του έργου.
const C = ',';
import { noaLanguageBlock, noaReplyLang, NOA_ENGLISH, NOA_ENGLISH_MIRROR, NOA_GREEK_MIRROR } from './noaLanguage';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `  (${d})` : '')); } };
const eq = (n: string, got: string, want: string) => ok(n, got === want, `${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`);

// ── ΓΛΩΣΣΑ ──
ok('ελληνικά → ελληνικά', replyLanguage('Πόσο ΕΝΦΙΑ πληρώνω;', 'en') === 'el');
ok('αγγλικά → αγγλικά ακόμη και σε ελληνική εφαρμογή', replyLanguage('How much tax do I owe this year?', 'el') === 'en');
ok('αγγλική ερώτηση με ελληνικό όνομα προγράμματος → αγγλικά', replyLanguage('Can I apply for the Spiti mou III programme?', 'el') === 'en');
ok('greeklish με το ίδιο όνομα → ελληνικά', replyLanguage('dikaioumai to spiti mou 3?', 'en') === 'el' && replyLanguage('thelo to programma spiti mou', 'en') === 'el');
ok('greeklish → ελληνικά', replyLanguage('posa plirono enfia gia to spiti', 'en') === 'el');
ok('σκέτο «ok»: η γλώσσα της εφαρμογής', replyLanguage('ok', 'el') === 'el' && replyLanguage('ok', 'en') === 'en');
ok('«ENFIA 2026»: η γλώσσα της εφαρμογής', replyLanguage('ENFIA 2026', 'el') === 'el');
ok('μη κείμενο: η γλώσσα της εφαρμογής', replyLanguage(undefined, 'en') === 'en');
ok('η τελευταία ερώτηση του χρήστη', lastUserText([{ role: 'user', content: 'α' }, { role: 'assistant', content: 'β' }, { role: 'user', content: 'γ' }]) === 'γ');
ok('μπλοκ: ελληνικά σε ελληνική εφαρμογή → κανένα', noaLanguageBlock('el', [{ role: 'user', content: 'Γεια' }]) === null);
ok('μπλοκ: αγγλικά σε ελληνική εφαρμογή → καθρέφτης', noaLanguageBlock(undefined, [{ role: 'user', content: 'What is missing on my property?' }]) === NOA_ENGLISH_MIRROR);
ok('μπλοκ: αγγλική εφαρμογή → αγγλικά', noaLanguageBlock('en', [{ role: 'user', content: 'What is missing on my property?' }]) === NOA_ENGLISH);
ok('μπλοκ: ελληνικά σε αγγλική εφαρμογή → ελληνικά', noaLanguageBlock('en', [{ role: 'user', content: 'Τι λείπει;' }]) === NOA_GREEK_MIRROR);
ok('η γλώσσα για το γυάλισμα', noaReplyLang('en', [{ role: 'user', content: 'Τι λείπει;' }]) === 'el');
ok('ο καθρέφτης ζητά αγγλικά με ελληνικά ονόματα οθονών', /reply in clear, natural English/.test(NOA_ENGLISH_MIRROR) && /«Λογιστική»/.test(NOA_ENGLISH_MIRROR));

// ── Ο ΟΔΗΓΟΣ ΔΕΝ ΕΧΕΙ ΠΟΣΟ ──
// Κάθε ποσό των μπλοκ system γίνεται «επιτρεπτό» στον έλεγχο αριθμών (numberGuard).
ok('ο οδηγός ύφους δεν έχει ποσό ή αριθμό (μόνο τα ονόματα Ε1, Ε2, Ε9)', !/\d/.test(NOA_VOICE.replace(/Ε[129](?!\d)/g, '')));
// Το ίδιο για τα μπλοκ γλώσσας: ένα «1.234,50€» ως παράδειγμα γραφής θα άφηνε να περάσει το ίδιο ποσό επινοημένο.
for (const [name, block] of [['NOA_ENGLISH', NOA_ENGLISH], ['NOA_ENGLISH_MIRROR', NOA_ENGLISH_MIRROR], ['NOA_GREEK_MIRROR', NOA_GREEK_MIRROR]] as const) {
  ok(`${name}: κανένα ψηφίο εκτός από E1, E2, E9`, !/\d/.test(block.replace(/\b[EΕ][129]\b/g, '')), block.match(/\S*\d\S*/)?.[0]);
}
ok('αγγλικά: τα όρια μήκους λέγονται ρητά', /at most sixty words/.test(NOA_ENGLISH_MIRROR) && /at most one hundred and twenty/.test(NOA_ENGLISH));
ok('αγγλικά: καμία αφήγηση και καμία δική της πράξη', /never describe your own work/.test(NOA_ENGLISH_MIRROR) && /do not work it out yourself/.test(NOA_ENGLISH_MIRROR));
ok('αγγλικά: διφορούμενο → ρωτά', /do not pick a meaning/.test(NOA_ENGLISH_MIRROR));
ok('καθρέφτης: ελληνική γραφή μόνο σε «», αρκτικόλεξα με λατινικά', /only inside «»/.test(NOA_ENGLISH_MIRROR) && /Official terms go in Latin letters/.test(NOA_ENGLISH_MIRROR));
ok('ο οδηγός: ούτε πολλαπλασιασμός χωρίς εργαλείο, ούτε αφήγηση', /ούτε με απλό πολλαπλασιασμό/.test(NOA_VOICE) && /Δεν περιγράφεις τη δουλειά σου/.test(NOA_VOICE));
ok('ο οδηγός: η ετικέτα μπαίνει μαζί με το όνομα της οθόνης', /το όνομα της οθόνης με λόγια δεν αρκεί/.test(NOA_VOICE));
ok('ο οδηγός: χωρίς emoji ούτε για κουμπί', /ούτε για να δείξεις ένα κουμπί/.test(NOA_VOICE));
ok('ο οδηγός ύφους δεν λέει «βοηθός» για τη Νόα', !/ο βοηθός|η βοηθός/.test(NOA_VOICE));

// ── ΓΥΑΛΙΣΜΑ ──
eq('€ μετά τον αριθμό', polishAnswer('Πληρώνεις € 312,40 τον μήνα.'), 'Πληρώνεις 312,40€ τον μήνα.');
eq('χωρίς κενό πριν από το €', polishAnswer('Το ποσό είναι 1.234,50 € φέτος.'), 'Το ποσό είναι 1.234,50€ φέτος.');
eq('«ευρώ» μετά από αριθμό → €', polishAnswer('Κοστίζει 80 ευρώ.'), 'Κοστίζει 80€.');
eq('ΕΝΦΙΑ με κεφαλαία', polishAnswer('Ο Ενφια και ο ενφία και ο Ε.Ν.Φ.Ι.Α. φέτος.'), 'Ο ΕΝΦΙΑ και ο ΕΝΦΙΑ και ο ΕΝΦΙΑ φέτος.');
eq('η τελεία που κλείνει πρόταση μένει', polishAnswer('Πλήρωσε τον Ε.Ν.Φ.Ι.Α. Μετά δες τα υπόλοιπα.'), 'Πλήρωσε τον ΕΝΦΙΑ. Μετά δες τα υπόλοιπα.');
eq('ENFIA στα αγγλικά', polishAnswer('Your Enfia is due.', 'en'), 'Your ENFIA is due.');
eq('τελικό ς', polishAnswer('Για το δάνειο σασ και τουσ φόρουσ.'), 'Για το δάνειο σας και τους φόρους.');
eq('αρσενικό σε -σμό: «τον»', polishAnswer('Πέρασα το καθαρισμό στο λογαριασμό και το υπολογισμό.'), 'Πέρασα τον καθαρισμό στον λογαριασμό και τον υπολογισμό.');
eq('ουδέτερο μένει «το»', polishAnswer('Το ποσό, το νερό και το δάνειο. Στο σπίτι.'), 'Το ποσό, το νερό και το δάνειο. Στο σπίτι.');
eq('το -σμό στα αγγλικά δεν αγγίζεται', polishAnswer('See «το λογαριασμό».', 'en'), 'See «το λογαριασμό».');
eq('emoji στο τέλος φεύγει', polishAnswer('Χαίρομαι που βοήθησα. Καλή σου μέρα! 🏠'), 'Χαίρομαι που βοήθησα. Καλή σου μέρα!');
eq('emoji για κουμπί μέσα σε παρένθεση', polishAnswer('Άνοιξε τις ρυθμίσεις (κουμπί ✏️), βήμα «Ρυθμίσεις».'), 'Άνοιξε τις ρυθμίσεις (κουμπί), βήμα «Ρυθμίσεις».');
eq('παρένθεση μόνο με emoji φεύγει ολόκληρη', polishAnswer('Tap the edit button (✏️) at the top.', 'en'), 'Tap the edit button at the top.');
eq('emoji μέσα στην πρόταση', polishAnswer('Tap the ✏️ button at the top 👍🏽.', 'en'), 'Tap the button at the top.');
eq('ετικέτα, κώδικας και ψηφία δεν αγγίζονται από το σβήσιμο emoji', polishAnswer('Δόση 2 από 12 ✅: 100,00€ ©\n\n[[go:accounting]] `a ✏️ b`'), 'Δόση 2 από 12: 100,00€\n\n[[go:accounting]] `a ✏️ b`');
eq('ελληνικό ερωτηματικό', polishAnswer('Το έχεις στο Ε9?'), 'Το έχεις στο Ε9;');
eq('το αγγλικό «?» μένει', polishAnswer('Is it due?', 'en'), 'Is it due?');
eq('κόμμα πριν από «και» σε απαρίθμηση', polishAnswer(`Θέλεις ταυτότητα, Ε1${C} και Ε9.`), 'Θέλεις ταυτότητα, Ε1 και Ε9.');
eq('κόμμα πριν από «και» μόνο του', polishAnswer(`Το πλήρωσες${C} και τελείωσε.`), 'Το πλήρωσες και τελείωσε.');
eq('το κόμμα που κλείνει παρενθετική μένει', polishAnswer(`Ο λογιστής, που το ξέρει${C} και ο δικηγόρος.`), `Ο λογιστής, που το ξέρει${C} και ο δικηγόρος.`);
eq('χωρίς «Εξαιρετική ερώτηση»', polishAnswer('Εξαιρετική ερώτηση! Ο ΕΝΦΙΑ πληρώνεται σε δόσεις.'), 'Ο ΕΝΦΙΑ πληρώνεται σε δόσεις.');
eq('χωρίς «Great question» και «I hope this helps»', polishAnswer('Great question! it is due.\n\nI hope this helps!', 'en'), 'It is due.');
eq('χωρίς «Ελπίζω να βοήθησα»', polishAnswer('Δες τη Λογιστική.\nΕλπίζω να βοήθησα!'), 'Δες τη Λογιστική.');
eq('ετικέτα ανέγγιχτη', polishAnswer('Δες εδώ.\n\n[[go:accounting]]'), 'Δες εδώ.\n\n[[go:accounting]]');
eq('σύνδεσμος ανέγγιχτος', polishAnswer('Δες https://www.aade.gr/?q=enfia σας'), 'Δες https://www.aade.gr/?q=enfia σας');
eq('το myAADE δεν γίνεται κεφαλαίο', polishAnswer('myAADE: μπες με τους κωδικούς.'), 'myAADE: μπες με τους κωδικούς.');
eq('E2 με λατινικό → ελληνικό στα ελληνικά', polishAnswer('Το E2 το βγάζει η εφαρμογή.'), 'Το Ε2 το βγάζει η εφαρμογή.');
eq('το σ’ μένει', polishAnswer('Σ’ το στέλνω.'), 'Σ’ το στέλνω.');
eq('κενό πριν από στίξη', polishAnswer('Ναι , ισχύει .'), 'Ναι, ισχύει.');
const raw = 'Πίνακας:\n| Δόση | Ποσό |\n|---|---:|\n| 1η | € 100,00 |';
ok('ο πίνακας μένει πίνακας και κρατά τα ψηφία', polishAnswer(raw).includes('| 1η | 100,00€ |'));
const digits = (t: string) => (t.match(/\d/g) ?? []).join('');
const sample = `Ο Ενφια είναι € 1.234,56${C} και η δόση 102,88 € (12 δόσεις). Ε2? [[go:accounting]] \`x 1 ?\``;
ok('κανένα ψηφίο δεν αλλάζει', digits(polishAnswer(sample)) === digits(sample));
ok('κενό κείμενο', polishAnswer('') === '');

console.log(fail === 0 ? `✓ voice: ${pass} έλεγχοι πέρασαν` : `✗ voice: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);
