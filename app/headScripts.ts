// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΕΝΣΩΜΑΤΩΜΕΝΑ ΣΕΝΑΡΙΑ ΤΟΥ <head>, ΣΕ ΕΝΑ ΑΡΧΕΙΟ ΠΟΥ ΔΙΑΒΑΖΟΥΝ ΔΥΟ
// ─────────────────────────────────────────────────────────────────────────
// Η ρίζα (app/layout.tsx) τα γράφει στη σελίδα και ο διαμεσολαβητής
// (proxy.ts) βάζει τον κατακερματισμό τους στο `script-src`. Ως τις
// 26/12/2026 η ρίζα διάβαζε το nonce του αιτήματος για να τα σημαδέψει. Αυτή
// η μία ανάγνωση κεφαλίδας έκανε ΚΑΘΕ σελίδα του ιστότοπου απόδοση ανά
// αίτημα: καμία δημόσια σελίδα δεν έμενε στο CDN. Τα σενάρια είναι σταθερό
// κείμενο, οπότε ο κατακερματισμός τους λέει στον περιηγητή το ίδιο πράγμα
// με το nonce («αυτό ακριβώς το κείμενο είναι δικό μας») χωρίς να χρειάζεται
// αίτημα. Ο,τι αλλάξει εδώ αλλάζει μόνο του και στην κεφαλίδα.
//
// ΚΑΝΕΝΑ `import` ΠΟΥ ΦΕΡΝΕΙ React Ή CSS: το αρχείο φορτώνεται και από τον
// διαμεσολαβητή.
// ═══════════════════════════════════════════════════════════════════════════
import { PUB_MODE_KEY } from '@/lib/core/pubMode';
import { THEME_COLOR } from '@/lib/core/themeColor';
import { A11Y_INIT_SCRIPT } from '@/lib/core/a11yPrefs';
import { LOCALE_COOKIE } from '@/lib/i18n/locale';
import { cookieNoticeInitScript } from './cookieNotice';

// Αποτρέπει το αναβόσβημα λάθος θέματος — τρέχει πριν την ενυδάτωση του React.
// Πρέπει να διαβάζει ΑΚΡΙΒΩΣ το ίδιο κλειδί και το ίδιο default με τον
// ThemeProvider (pos_mode, default 'dark'), αλλιώς το pre-paint διαφέρει από
// το post-hydration και εμφανίζεται στιγμιαία λάθος θέμα.
//
// ΤΟ ΔΗΜΟΣΙΟ SITE ΕΧΕΙ ΔΙΚΗ ΤΟΥ ΕΠΙΛΟΓΗ (06/12/2026). Το `data-pub` λέει αν η
// αρχική, τα πακέτα και οι οδηγοί είναι φωτεινά (προεπιλογή) ή σκούρα. Ξεχωριστό
// κλειδί από το `pos_mode`: η εφαρμογή ξεκινά σκούρα και το site φωτεινό. Ο
// διακόπτης του ενός δεν αλλάζει το άλλο (app/PubThemeSwitch.tsx). Χωριστό
// `try`, ώστε μια αστοχία στο πρώτο να μην αφήνει το site χωρίς τιμή.
export const themeInitScript = `
(function() {
  try {
    // ΦΩΤΕΙΝΟ ΕΙΝΑΙ Η ΠΡΟΕΠΙΛΟΓΗ. Σκούρο μόνο όποιος το διάλεξε ο ίδιος: το
    // pos_mode_set γράφεται ΜΟΝΟ από το κουμπί εναλλαγής. Το παλιό pos_mode
    // το έγραφε η εφαρμογή σε κάθε επίσκεψη, άρα το «dark» εκεί δεν σήμαινε επιλογή.
    var mode  = localStorage.getItem('pos_mode_set') === '1' && localStorage.getItem('pos_mode') === 'dark' ? 'dark' : 'light';
    var el = document.documentElement;
    el.setAttribute('data-mode',  mode);
    if (mode === 'dark') {
      var bars = document.querySelectorAll('meta[name="theme-color"]');
      for (var i = 0; i < bars.length; i++) bars[i].setAttribute('content', ${JSON.stringify(THEME_COLOR.dark)});
    }
  } catch(e) {}
  try {
    el = document.documentElement;
    el.setAttribute('data-pub', localStorage.getItem(${JSON.stringify(PUB_MODE_KEY)}) === 'dark' ? 'dark' : 'light');
  } catch(e) {}
  ${A11Y_INIT_SCRIPT}
})();
`;

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΑΘΑΡΙΣΤΗΣ ΤΗΣ ΑΝΤΙΓΡΑΦΗΣ ΤΡΕΧΕΙ ΠΡΙΝ ΤΗΝ ΕΝΥΔΑΤΩΣΗ, ΟΧΙ ΜΕΤΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΗΤΑΝ ΛΑΘΟΣ ΣΤΗΝ ΠΡΩΤΗ ΜΟΡΦΗ. Γράφτηκε ως συστατικό React με `useEffect`,
// οπότε ο χειριστής έμπαινε ΜΟΝΟ αφού ενυδατωθεί η σελίδα. Μετρημένο σε
// προσομοίωση μεσαίου Android, το δάπεδο κάθε διαδρομής είναι 565 χιλιοστά
// ανάλυσης κι μεταγλώττισης — δηλαδή υπήρχε μισό δευτερόλεπτο κατά το οποίο η
// σελίδα φαινόταν ολόκληρη, το κείμενο επιλεγόταν κανονικά κι η αντιγραφή
// έδινε ΠΑΛΙ τα αόρατα ενωτικά. Ακριβώς η περίπτωση που έπρεπε να καλύψει.
//
// ΓΙΑΤΙ ΔΕΝ ΧΡΕΙΑΖΟΤΑΝ ΠΟΤΕ React. Είναι ένας ακροατής συμβάντος στο
// `document`: καμία κατάσταση, καμία απόδοση, τίποτα να ξαναζωγραφιστεί.
// Ως συστατικό πελάτη πλήρωνε ενυδάτωση για να μην κάνει τίποτα ορατό.
//
// ΙΔΙΟ ΠΡΟΤΥΠΟ ΜΕ ΤΟ ΘΕΜΑ, δύο δεκάδες γραμμές πιο πάνω: ενσωματωμένο σενάριο
// με nonce στο `<head>`, που τρέχει πριν από κάθε ζωγραφική. Το `document`
// υπάρχει ήδη όταν τρέχει ένα σενάριο στο head — ο ακροατής μπαίνει στο
// `document`, όχι σε κόμβο που δεν έχει φτιαχτεί.
//
// ΤΟ ΕΝΩΤΙΚΟ ΓΡΑΦΕΤΑΙ ΩΣ ΔΙΑΦΥΓΗ ΚΑΙ ΣΤΟ HTML (13.10.2026). Με `\u00AD` μέσα
// στο template literal η συμβολοσειρά κουβαλούσε τον ίδιο τον χαρακτήρα, οπότε
// κάθε σελίδα είχε δύο U+00AD στο σενάριο και δύο στο ωφέλιμο φορτίο του RSC,
// ακόμη και οι οδηγοί που δεν έχουν κανένα στο κείμενο. Με `\\u00AD` φτάνει
// στον περιηγητή η διαφυγή και ο έλεγχος «κανένα U+00AD στο HTML» μετρά μόνο
// κείμενο.
export const copyPlainScript = `
(function() {
  try {
    var SHY = /\\u00AD/g;
    document.addEventListener('copy', function (e) {
      var sel = window.getSelection();
      var text = sel ? sel.toString() : '';
      if (!text || text.indexOf('\\u00AD') === -1) return;
      var data = e.clipboardData;
      if (!data) return;
      var html = '';
      try {
        if (sel && sel.rangeCount > 0) {
          var box = document.createElement('div');
          box.appendChild(sel.getRangeAt(0).cloneContents());
          html = box.innerHTML.replace(SHY, '');
        }
      } catch (err) { html = ''; }
      data.setData('text/plain', text.replace(SHY, ''));
      if (html) data.setData('text/html', html);
      e.preventDefault();
    });
  } catch (e) {}
})();
`;

// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΟΤΑΣΗ «VIEW IN ENGLISH» ΚΡΙΝΕΤΑΙ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ, ΠΡΙΝ ΤΗ ΖΩΓΡΑΦΙΚΗ
// ─────────────────────────────────────────────────────────────────────────
// Την έκρινε ο διακομιστής από το Accept-Language και το cookie της επιλογής,
// δηλαδή από το αίτημα. Μια σελίδα που αποδίδεται από το αίτημα δεν
// αποθηκεύεται. Η γραμμή γράφεται πλέον σε κάθε ελληνική σελίδα με αγγλικό
// ζεύγος, κρυμμένη (app/LangSuggest.tsx, globals.css) και αυτό το σενάριο
// την ανοίγει με τον ίδιο κανόνα: κανένα cookie επιλογής ΚΑΙ περιηγητής που
// δεν μιλά καθόλου ελληνικά (lib/i18n/locale.ts, browserLacksGreek). Τρέχει
// πριν τη ζωγραφική, οπότε η γραμμή δεν σπρώχνει το περιεχόμενο αφού φανεί.
//
// ΟΙ ΜΗΧΑΝΕΣ ΑΝΑΖΗΤΗΣΗΣ ΔΕΝ ΤΗ ΒΛΕΠΟΥΝ, όπως πριν: τότε επειδή δεν στέλνουν
// Accept-Language, τώρα από το όνομά τους (ο περιηγητής τους δηλώνει αγγλικά).
// ═══════════════════════════════════════════════════════════════════════════
export const langSuggestInitScript = `
(function() {
  try {
    if (/(?:^|;\\s*)${LOCALE_COOKIE}=/.test(document.cookie)) return;
    if (/bot|crawl|spider|slurp|preview/i.test(navigator.userAgent)) return;
    var ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    var any = false;
    for (var i = 0; i < ls.length; i++) {
      var t = String(ls[i] || '').toLowerCase();
      if (!t) continue;
      any = true;
      if (t === 'el' || t.indexOf('el-') === 0) return;
    }
    if (any) document.documentElement.setAttribute('data-suggest-en', '');
  } catch (e) {}
})();
`;

/** Τα σενάρια του <head>, με τη σειρά που γράφονται. Ο διαμεσολαβητής τα κατακερματίζει. */
export const HEAD_SCRIPTS: readonly string[] = [themeInitScript, cookieNoticeInitScript, copyPlainScript, langSuggestInitScript];
