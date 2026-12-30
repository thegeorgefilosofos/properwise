// npx tsx app/homeTitle.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΑΣ ΤΙΤΛΟΣ ΓΙΑ ΤΗΝ ΑΡΧΙΚΗ, ΣΕ ΚΑΘΕ ΕΠΙΦΑΝΕΙΑ
// ─────────────────────────────────────────────────────────────────────────
// Η καρτέλα έγραφε «Διαχείριση ακινήτων με μία φωτογραφία», ο μεγάλος τίτλος
// «Φωτογραφίζεις τον λογαριασμό. Το PROPERWISE κάνει τα υπόλοιπα.», η εικόνα
// κοινοποίησης «Το ακίνητό σου, χωρίς χαρτιά στο συρτάρι.» και το og:title της
// ρίζας σκέτο «PROPERWISE». Ο έλεγχος: όλα βγαίνουν από ένα σημείο.
// v7 (08/12/2026): η καρτέλα και το og:title έχουν δικό τους τίτλο (HOME_TAB_TITLE,
// λέξεις αναζήτησης). Ο μεγάλος τίτλος και η εικόνα κοινοποίησης το HOME_TITLE.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { HOME_HERO, HOME_TITLE, HOME_TITLE_LINES, HOME_TAB_TITLE, SHARE_IMAGE, PRODUCT_NAME } from '@/lib/core/site';
import { SHARE_CARDS } from './og/shareCards';
import { homeCopy } from './homeCopy';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.error('✗ ' + name); } };

// Ο τίτλος ζει σε ένα σημείο (HOME_HERO, επιλογή του ιδιοκτήτη 10/12/2026).
const WANT = HOME_HERO.el.h1.join(' ');
ok('ο τίτλος έχει δύο γραμμές', HOME_HERO.el.h1.length === 2 && HOME_HERO.en.h1.length === 2);
// ΤΙ ΕΙΝΑΙ ΚΑΙ ΓΙΑ ΠΟΙΟΝ (26/12/2026, έλεγχος χωνιού με έγκριση του ιδιοκτήτη). Ως τότε
// «Καλύτερες αποφάσεις για κάθε ακίνητο.» (10/12/2026): δεν έλεγε τι κάνει το προϊόν.
ok('ο ελληνικός τίτλος', HOME_HERO.el.h1.join(' ') === 'Χαρτιά, φόροι και ενοίκια του ακινήτου σου σε τάξη.');
ok('ο αγγλικός τίτλος', HOME_HERO.en.h1.join(' ') === 'Property paperwork, taxes and rent, kept in order.');
// Στον υπολογιστή κάθε γραμμή μένει ολόκληρη (nowrap) μέσα στη στήλη των 640.
ok('κάθε γραμμή του τίτλου έως 25 χαρακτήρες', [...HOME_HERO.el.h1, ...HOME_HERO.en.h1].every(l => [...l].length <= 25));
ok('ο τίτλος δεν είναι το παλιό σύνθημα', !/αποφάσεις|decisions/i.test([...HOME_HERO.el.h1, ...HOME_HERO.en.h1].join(' ')));
// Στον υπολογιστή η αλλαγή γραμμής πέφτει ανάμεσα στα δύο κομμάτια: κανένα δεν
// τελειώνει σε άρθρο, πρόθεση ή «κάθε/every».
const DANGLING = /(?:^|\s)(?:ο|η|το|οι|τα|τον|την|τη|του|της|των|τους|τις|για|σε|στο|στην|με|από|κάθε|a|an|the|for|of|to|every)$/iu;
ok('καμία γραμμή του τίτλου δεν τελειώνει σε άρθρο', [...HOME_HERO.el.h1, ...HOME_HERO.en.h1].every(l => !DANGLING.test(l.trim())));
// ΚΑΘΕ ΤΙΤΛΟΣ ΕΝΟΤΗΤΑΣ ΣΕ ΜΙΑ ΓΡΑΜΜΗ ΣΤΟ ΚΙΝΗΤΟ (27/12/2026, απόφαση ιδιοκτήτη): το μέγεθος
// ακολουθεί το πλάτος της οθόνης (HomeStyles) και χωρά ως 28 χαρακτήρες.
for (const l of ['el', 'en'] as const) {
  const c = homeCopy(l);
  const heads = [c.calcs.h, c.panel.title, c.demo.h, c.steps.title, c.proof.h, c.accountant.h, c.pricing.title, c.faq.title, c.close.h];
  const long = heads.filter(h => [...h].length > 28);
  ok(`${l}: κάθε τίτλος ενότητας ως 28 χαρακτήρες: ${long.join(' | ')}`, long.length === 0);
  ok(`${l}: το κουμπί της κάρτας χωρά σε μία γραμμή`, [...c.first.cta].length <= 24 && [...c.cta].length <= 24);
}
ok('η καρτέλα έχει δικό της τίτλο', HOME_TAB_TITLE === 'Διαχείριση ακινήτων, φόρων και προθεσμιών');
ok('ο τίτλος', HOME_TITLE === WANT);
ok('οι δύο γραμμές του κάνουν τον τίτλο', HOME_TITLE_LINES.join(' ') === WANT);

// Η εικόνα κοινοποίησης: ο τίτλος ολόκληρος, στο μελάνι, στις δύο γραμμές
// του hero (app/og/homeFrame.tsx). Το μπλε μένει για το κουμπί.
const home = SHARE_CARDS['home'];
ok('η κάρτα «home» γράφει τον τίτλο', home.title === WANT && home.home === 'el');
ok('η αγγλική κάρτα γράφει τον αγγλικό τίτλο', SHARE_CARDS['en-home'].title === HOME_HERO.en.h1.join(' ') && SHARE_CARDS['en-home'].home === 'en');
ok('το alt της εικόνας λέει ό,τι η εικόνα', SHARE_IMAGE.alt === `${PRODUCT_NAME}: ${WANT}`);

// Η σελίδα και η ρίζα διαβάζουν το ίδιο σύμβολο, δεν το ξαναγράφουν.
const page = readFileSync('app/page.tsx', 'utf8');
// Η σελίδα αποδίδεται από το κοινό component της αρχικής (app/HomeLanding.tsx)
// με τις λέξεις του app/homeCopy.ts· ο τίτλος φτάνει εκεί από το HOME_TITLE_LINES.
const landing = readFileSync('app/HomeLanding.tsx', 'utf8');
const copy = readFileSync('app/homeCopy.ts', 'utf8');
const layout = readFileSync('app/layout.tsx', 'utf8');
ok('καρτέλα αρχικής από το HOME_TAB_TITLE', /const TAB_TITLE = HOME_TAB_TITLE;/.test(page));
ok('og:title αρχικής από την καρτέλα', /const OG_TITLE = `\$\{PRODUCT_NAME\} · \$\{TAB_TITLE\}`;/.test(page));
// Οι δύο γραμμές περνούν από την κόλλα (καμία γραμμή δεν τελειώνει σε «την»).
const h1 = landing.slice(landing.indexOf('<h1'), landing.indexOf('</h1>'));
ok('ο μεγάλος τίτλος γράφει τις δύο γραμμές', h1.includes('c.h1[0]') && h1.includes('c.h1[1]') && /h1: HOME_HERO\.el\.h1,/.test(copy) && /h1: HOME_HERO\.en\.h1,/.test(copy));
ok('ο μεγάλος τίτλος δεν κρατά το παλιό κείμενο', !h1.includes('Φωτογραφίζεις') && !h1.includes('κάνει τα υπόλοιπα'));
ok('og:title ρίζας από το HOME_TAB_TITLE', /const SHARE_TITLE = `\$\{PRODUCT_NAME\} · \$\{HOME_TAB_TITLE\}`;/.test(layout)
  && /openGraph: \{[^}]*title: SHARE_TITLE/.test(layout) && /twitter: \{[^}]*title: SHARE_TITLE/.test(layout));

console.log(failed === 0 ? `✓ homeTitle: ${passed} έλεγχοι πέρασαν` : `✗ homeTitle: ${failed} απέτυχαν από ${passed + failed}`);
if (failed > 0) process.exit(1);
