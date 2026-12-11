// ═══════════════════════════════════════════════════════════════════════════
// Ο ΟΔΗΓΟΣ «ΠΩΣ ΒΓΑΙΝΕΙ ΤΟ ΚΛΕΙΔΙ» ΜΕ ΕΙΚΟΝΕΣ (ιδιοκτήτης 11/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// «Οδηγίες μέσα στο app με πραγματικές εικόνες και πολύ λίγα λόγια». Οκτώ
// βήματα, το πολύ οκτώ λέξεις το καθένα, ουδέτερη φωνή. Τα ονόματα των μενού
// της ΑΑΔΕ έρχονται ΜΟΝΟ από το AADE_MENU (selfText.ts), το ίδιο που διαβάζει
// η οθόνη σύνδεσης· το guide.test.ts το ελέγχει.
//
// ΕΙΚΟΝΕΣ.
//   · PROPERWISE: πραγματικά στιγμιότυπα από τον πάγκο (scripts/perf-bench/
//     mydata.tsx, πλασματικά στοιχεία, κανένα κλειδί), φωτεινό και σκοτεινό,
//     public/mydata-guide/*.webp. ΜΟΝΟ η περιοχή του βήματος, σε πλάτος
//     τηλεφώνου, όχι σμικρυμένη οθόνη (αξιολόγηση 11/12/2026). Ξαναβγαίνουν με
//     `node scripts/perf-bench/mydata-guide-shots.mjs`, που τυπώνει και τις
//     διαστάσεις του GUIDE_SIZES.
//   · ΑΑΔΕ: το aade.gr απαντά 403 στο περιβάλλον μας και δεν μπαίνουμε στο
//     TAXISnet για λογαριασμό κανενός. Ως τότε η κάρτα δείχνει τη διαδρομή του
//     μενού. ΑΛΛΑΓΗ ΣΕ ΜΙΑ ΓΡΑΜΜΗ: γράψε τη διαδρομή του αρχείου στο AADE_SHOTS.
//     Τα στιγμιότυπα που χρειάζονται (από τον ιδιοκτήτη, με δικό του λογαριασμό,
//     χωρίς ΑΦΜ, ονόματα ή κλειδιά πάνω τους):
//       business  aade.gr, «Υπηρεσίες προς Επιχειρήσεις», με ορατό το
//                 «myDATA – Ηλεκτρονικά Βιβλία ΑΑΔΕ»
//       register  η σελίδα του myDATA με ορατό το «Εγγραφή στο myDATA REST API»
//       newUser   η φόρμα «Νέα εγγραφή», κενή
//       users     η λίστα «Χρήστες» με μία γραμμή, όνομα και κλειδί θολωμένα
// ═══════════════════════════════════════════════════════════════════════════
import { AADE_MENU } from './selfText';

export const GUIDE_TITLE = 'Πώς βγαίνει το κλειδί · 1 λεπτό';

/** Τα στιγμιότυπα της ΑΑΔΕ. null: η κάρτα δείχνει τη διαδρομή του μενού. */
export const AADE_SHOTS: Record<'business' | 'register' | 'newUser' | 'users', string | null> = {
  business: null,
  register: null,
  newUser: null,
  users: null,
};

export interface GuideStep {
  id: string;
  where: 'aade' | 'app';
  /** Ονόματα κουμπιών ή μενού, όπως φαίνονται (της ΑΑΔΕ από το AADE_MENU). */
  path: readonly string[];
  text: string;
  /** Στιγμιότυπο: ίδιο και στα δύο θέματα (ΑΑΔΕ) ή ανά θέμα (PROPERWISE), με τις διαστάσεις του. */
  shot: string | AppShot | null;
  alt: string;
}

export interface AppShot { light: string; dark: string; w: number; h: number }

/** Οι διαστάσεις κάθε στιγμιότυπου σε εικονοστοιχεία (πυκνότητα 2), όπως τις τυπώνει το mydata-guide-shots.mjs. */
export const GUIDE_SIZES = {
  fields: { w: 576, h: 320 },
  consent: { w: 576, h: 506 },
  check: { w: 576, h: 462 },
  done: { w: 644, h: 516 },
} as const;

const app = (name: keyof typeof GUIDE_SIZES): AppShot => ({ light: `/mydata-guide/${name}-light.webp`, dark: `/mydata-guide/${name}-dark.webp`, ...GUIDE_SIZES[name] });

export const GUIDE_STEPS: readonly GuideStep[] = [
  { id: 'business', where: 'aade', path: [AADE_MENU.business, AADE_MENU.mydata], text: 'Είσοδος με κωδικούς TAXISnet, στην ΑΑΔΕ.', shot: AADE_SHOTS.business, alt: `ΑΑΔΕ: ${AADE_MENU.business}` },
  { id: 'register', where: 'aade', path: [AADE_MENU.register], text: 'Η σελίδα εγγραφής του myDATA.', shot: AADE_SHOTS.register, alt: `ΑΑΔΕ: ${AADE_MENU.register}` },
  { id: 'newUser', where: 'aade', path: [AADE_MENU.newUser], text: 'Όνομα χρήστη με λατινικά και email.', shot: AADE_SHOTS.newUser, alt: `ΑΑΔΕ: ${AADE_MENU.newUser}` },
  { id: 'users', where: 'aade', path: [AADE_MENU.users], text: 'Αντιγραφή ονόματος χρήστη και κλειδιού.', shot: AADE_SHOTS.users, alt: `ΑΑΔΕ: η λίστα «${AADE_MENU.users}»` },
  { id: 'paste', where: 'app', path: ['Όνομα χρήστη ΑΑΔΕ', 'Κλειδί ΑΑΔΕ'], text: 'Επικόλληση των δύο στα πεδία.', shot: app('fields'), alt: 'PROPERWISE: όνομα χρήστη και κλειδί επικολλημένα στα δύο πεδία' },
  { id: 'consent', where: 'app', path: ['Τι κρατάμε και τι όχι'], text: 'Ανάγνωση όρων και τικ υγείας.', shot: app('consent'), alt: 'PROPERWISE: το τέλος των όρων και το τικ υγείας τσεκαρισμένο' },
  { id: 'check', where: 'app', path: ['Σύνδεση'], text: 'Έλεγχος σύνδεσης στην ΑΑΔΕ, σε δευτερόλεπτα.', shot: app('check'), alt: 'PROPERWISE: η ΑΑΔΕ δέχτηκε το κλειδί' },
  { id: 'done', where: 'app', path: ['Άντληση'], text: 'Έτοιμο: άντληση κάθε μέρα και με κουμπί.', shot: app('done'), alt: 'PROPERWISE: συνδεδεμένο, με την τελευταία άντληση' },
];

/** Η σημείωση για ΑΦΜ χωρίς επιχείρηση: τίμια, χωρίς υπόσχεση για την ΑΑΔΕ (docs/product/mydata.md). */
export const GUIDE_NO_BUSINESS = 'ΑΦΜ χωρίς επιχείρηση: η ΑΑΔΕ δεν έχει πει αν δίνει κλειδί. Η εναλλακτική είναι «Μέσω του λογιστή μου».';
