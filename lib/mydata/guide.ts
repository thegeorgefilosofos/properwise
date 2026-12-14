// ═══════════════════════════════════════════════════════════════════════════
// Ο ΟΔΗΓΟΣ «ΠΩΣ ΒΡΙΣΚΩ ΤΟ ΚΛΕΙΔΙ» ΜΕ ΠΡΑΓΜΑΤΙΚΕΣ ΕΙΚΟΝΕΣ ΤΗΣ ΑΑΔΕ
// ─────────────────────────────────────────────────────────────────────────
// Ιδιοκτήτης 11/12/2026: «οδηγίες μέσα στο app με πραγματικές εικόνες και πολύ
// λίγα λόγια». 14/12/2026: τέσσερα βήματα, όλα στην ΑΑΔΕ· το τελευταίο λέει
// σε ποιο πεδίο του PROPERWISE μπαίνει το κλειδί. Τα πεδία φαίνονται ήδη κάτω από
// τον οδηγό, οπότε δεν χρειάζονται δικά τους στιγμιότυπα. Το πολύ οκτώ λέξεις ανά
// βήμα, ουδέτερη φωνή. Τα ονόματα της ΑΑΔΕ έρχονται ΜΟΝΟ από το AADE_MENU
// (selfText.ts)· το guide.test.ts το ελέγχει.
//
// ΕΙΚΟΝΕΣ (public/mydata-guide/aade-*.{avif,webp}), χωρίς ΑΦΜ, ονόματα,
// διευθύνσεις, ονόματα χρήστη, email ή κλειδιά:
//   1  αρχική του myDATA μετά την είσοδο: εγγραφή οθόνης του ιδιοκτήτη, 0:05,5
//      (μετά τη σύνδεση TAXISnet του 0:00–0:04, που δεν χρησιμοποιείται)
//   2  «Εγγραφή στο myDATA REST API»: ίδια εγγραφή, 0:20, η γραμμή «Στοιχεία
//      μητρώου» (ΑΦΜ, όνομα, διεύθυνση) καλυμμένη
//   3  «Νέα εγγραφή χρήστη», κενό πεδίο: ίδια εγγραφή, 0:22,6
//   4  λίστα «Χρήστες»: ΑΑΔΕ, «myDATA – Τεχνική περιγραφή διεπαφών REST API […]
//      για χρήστες ERP», έκδοση 2.0.2, σελ. 8, κλειδιά, ονόματα, email και
//      ημερομηνίες καλυμμένα (το κλειδί το είχε ήδη θολώσει η ΑΑΔΕ)
// `ring`: το σημείο που πατιέται, σε ποσοστά της εικόνας.
// ═══════════════════════════════════════════════════════════════════════════
import { AADE_MENU } from './selfText';

export const GUIDE_TITLE = 'Πώς βρίσκω το κλειδί · 1 λεπτό';

/** Τα πεδία του PROPERWISE όπου μπαίνουν όνομα και κλειδί (MydataConnect.tsx). */
export const FIELD_USER = 'Όνομα χρήστη ΑΑΔΕ';
export const FIELD_KEY = 'Κλειδί ΑΑΔΕ';

export interface Ring { x: number; y: number; w: number; h: number }
export interface GuideShot {
  /** Διαδρομή χωρίς κατάληξη: υπάρχουν `.avif` και `.webp`. */
  src: string;
  w: number;
  h: number;
  ring: Ring | null;
}

export interface GuideStep {
  id: string;
  /** Ονόματα σελίδων ή κουμπιών της ΑΑΔΕ, όπως φαίνονται (από το AADE_MENU). */
  path: readonly string[];
  text: string;
  shot: GuideShot;
  alt: string;
}

const shot = (n: number, w: number, h: number, ring: Ring | null): GuideShot => ({ src: `/mydata-guide/aade-${n}`, w, h, ring });

export const GUIDE_STEPS: readonly GuideStep[] = [
  {
    id: 'mydata', path: [AADE_MENU.business, AADE_MENU.mydata],
    text: `Είσοδος με TAXISnet, μετά «${AADE_MENU.register}».`,
    shot: shot(1, 588, 700, null),
    alt: `ΑΑΔΕ: η αρχική σελίδα του myDATA, από «${AADE_MENU.business}»`,
  },
  {
    id: 'register', path: [AADE_MENU.register],
    text: `Στο τέλος της σελίδας, «${AADE_MENU.newUser}».`,
    shot: shot(2, 588, 700, { x: 37, y: 93.4, w: 26.2, h: 5.8 }),
    alt: `ΑΑΔΕ: η σελίδα «${AADE_MENU.register}», τονισμένο το κουμπί «${AADE_MENU.newUser}»`,
  },
  {
    id: 'newUser', path: [AADE_MENU.newUser, AADE_MENU.addUser],
    text: `Όνομα χρήστη με λατινικά, μετά «${AADE_MENU.addUser}».`,
    shot: shot(3, 588, 700, { x: 22, y: 62.4, w: 28.6, h: 5.8 }),
    alt: `ΑΑΔΕ: το παράθυρο «${AADE_MENU.newUser}», τονισμένο το κουμπί «${AADE_MENU.addUser}»`,
  },
  {
    id: 'users', path: [AADE_MENU.users, AADE_MENU.key],
    text: `Κλειδί στο «${FIELD_KEY}», όνομα στο «${FIELD_USER}».`,
    shot: shot(4, 520, 215, { x: 2, y: 31, w: 35.6, h: 34.5 }),
    alt: `ΑΑΔΕ: η λίστα «${AADE_MENU.users}», τονισμένη η στήλη «${AADE_MENU.key}», τα κλειδιά κρυμμένα`,
  },
];

/** Η σημείωση για ΑΦΜ χωρίς επιχείρηση: τίμια, χωρίς υπόσχεση για την ΑΑΔΕ (docs/product/mydata.md). */
export const GUIDE_NO_BUSINESS = 'ΑΦΜ χωρίς επιχείρηση: η ΑΑΔΕ δεν έχει πει αν δίνει κλειδί. Η εναλλακτική είναι «Μέσω του λογιστή μου».';
