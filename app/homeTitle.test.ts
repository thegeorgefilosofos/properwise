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
import { HOME_HERO, HOME_TITLE, HOME_TITLE_LINES, HOME_TAB_TITLE, HOME_SHARE_TITLE, SHARE_IMAGE, PRODUCT_NAME } from '@/lib/core/site';
import { SHARE_CARDS } from './og/share';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.error('✗ ' + name); } };

// Ο τίτλος ζει σε ένα σημείο (HOME_HERO, επιλογή του ιδιοκτήτη 10/12/2026).
const WANT = HOME_HERO.el.h1.join(' ');
ok('ο τίτλος έχει δύο γραμμές', HOME_HERO.el.h1.length === 2 && HOME_HERO.en.h1.length === 2);
// Η διατύπωση του ιδιοκτήτη (10/12/2026): στο ακίνητο, όχι στον αναγνώστη.
ok('ο ελληνικός τίτλος', HOME_HERO.el.h1.join(' ') === 'Καλύτερες αποφάσεις για κάθε ακίνητο.');
ok('ο αγγλικός τίτλος, ουδέτερος', HOME_HERO.en.h1.join(' ') === 'Better decisions for every property.');
// Στον υπολογιστή η αλλαγή γραμμής πέφτει ανάμεσα στα δύο κομμάτια: κανένα δεν
// τελειώνει σε άρθρο, πρόθεση ή «κάθε/every».
const DANGLING = /(?:^|\s)(?:ο|η|το|οι|τα|τον|την|τη|του|της|των|τους|τις|για|σε|στο|στην|με|από|κάθε|a|an|the|for|of|to|every)$/iu;
ok('καμία γραμμή του τίτλου δεν τελειώνει σε άρθρο', [...HOME_HERO.el.h1, ...HOME_HERO.en.h1].every(l => !DANGLING.test(l.trim())));
ok('η καρτέλα έχει δικό της τίτλο', HOME_TAB_TITLE === 'Διαχείριση ακινήτων, φόρων και προθεσμιών');
ok('ο τίτλος', HOME_TITLE === WANT);
ok('οι δύο γραμμές του κάνουν τον τίτλο', HOME_TITLE_LINES.join(' ') === WANT);

// Η εικόνα κοινοποίησης: τίτλος + συνέχεια στο μπλε της μάρκας.
const home = SHARE_CARDS['home'];
ok('η κάρτα «home» γράφει τον τίτλο', `${home.title} ${home.accent ?? ''}`.trim() === WANT);
ok('το alt της εικόνας λέει ό,τι η εικόνα', SHARE_IMAGE.alt === `${PRODUCT_NAME}: ${WANT}`);

// Η σελίδα και η ρίζα διαβάζουν το ίδιο σύμβολο, δεν το ξαναγράφουν.
const page = readFileSync('app/page.tsx', 'utf8');
// Η σελίδα αποδίδεται από το κοινό component της αρχικής (app/HomeLanding.tsx)
// με τις λέξεις του app/homeCopy.ts· ο τίτλος φτάνει εκεί από το HOME_TITLE_LINES.
const landing = readFileSync('app/HomeLanding.tsx', 'utf8');
const copy = readFileSync('app/homeCopy.ts', 'utf8');
const layout = readFileSync('app/layout.tsx', 'utf8');
ok('καρτέλα αρχικής από το HOME_TAB_TITLE', /const TAB_TITLE = HOME_TAB_TITLE;/.test(page));
// v8 (20/12/2026): η κάρτα κοινοποίησης έχει δικό της τίτλο. Η εικόνα γράφει τον
// μεγάλο τίτλο· το og:title δεν τον επαναλαμβάνει και κρατά το σήμα μπροστά.
ok('og:title αρχικής από το HOME_SHARE_TITLE', /const OG_TITLE = HOME_SHARE_TITLE;/.test(page));
ok('το og:title ξεκινά με το σήμα', HOME_SHARE_TITLE.startsWith(`${PRODUCT_NAME} · `));
ok('το og:title δεν επαναλαμβάνει τον τίτλο της εικόνας', !HOME_SHARE_TITLE.includes(HOME_TITLE_LINES[0]));
ok('το og:title χωρά στην κάρτα (≤ 60)', HOME_SHARE_TITLE.length <= 60);
// Οι δύο γραμμές περνούν από την κόλλα (καμία γραμμή δεν τελειώνει σε «την»).
const h1 = landing.slice(landing.indexOf('<h1'), landing.indexOf('</h1>'));
ok('ο μεγάλος τίτλος γράφει τις δύο γραμμές', h1.includes('c.h1[0]') && h1.includes('c.h1[1]') && /h1: HOME_HERO\.el\.h1,/.test(copy) && /h1: HOME_HERO\.en\.h1,/.test(copy));
ok('ο μεγάλος τίτλος δεν κρατά το παλιό κείμενο', !h1.includes('Φωτογραφίζεις') && !h1.includes('κάνει τα υπόλοιπα'));
ok('og:title ρίζας από το HOME_SHARE_TITLE', /const SHARE_TITLE = HOME_SHARE_TITLE;/.test(layout)
  && /openGraph: \{[^}]*title: SHARE_TITLE/.test(layout) && /twitter: \{[^}]*title: SHARE_TITLE/.test(layout));

console.log(failed === 0 ? `✓ homeTitle: ${passed} έλεγχοι πέρασαν` : `✗ homeTitle: ${failed} απέτυχαν από ${passed + failed}`);
if (failed > 0) process.exit(1);
