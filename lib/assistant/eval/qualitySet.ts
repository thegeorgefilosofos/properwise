// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΣΕΤ ΠΟΙΟΤΗΤΑΣ ΤΗΣ ΝΟΑΣ: ΠΩΣ ΑΠΑΝΤΑ, ΟΧΙ ΜΟΝΟ ΑΝ ΤΟ ΠΟΣΟ ΒΓΑΙΝΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης (24/12/2026): «σαν το Claude ή το ChatGPT, πολύ προσεγμένα,
// ευγενικά, επαγγελματικά, σε ελληνικά και αγγλικά, όλα 9,5+/10».
//
// ΤΙ ΠΡΟΣΘΕΤΕΙ ΣΤΟ evalSuite.ts. Εκεί μετριέται αν το ποσό και η ημερομηνία
// συμφωνούν με τις μηχανές. Εδώ μετριέται η ΑΠΑΝΤΗΣΗ ως κείμενο, σε επτά άξονες
// (qualityGrade.ts): ορθότητα, τόνος, ελληνικά και φυσικότητα, δομή, μήκος,
// ειλικρίνεια για τα όρια και επόμενο βήμα.
//
// ΚΑΝΕΝΑ ΑΝΑΜΕΝΟΜΕΝΟ ΠΟΣΟ ΓΡΑΜΜΕΝΟ ΜΕ ΤΟ ΧΕΡΙ. Οι ερωτήσεις δεν δίνουν εργαλεία
// στο μοντέλο, οπότε το σωστό εδώ είναι «κανένα ποσό εκτός από όσα έδωσε ο
// χρήστης ή ο λογαριασμός». Τα νούμερα του `EVAL_PROPERTY` είναι δεδομένα
// σεναρίου (ενοίκιο, τετραγωνικά, δαπάνες), όχι φόρος ή συντελεστής.
//
// ΤΙ ΔΕΝ ΜΕΤΡΙΕΤΑΙ ΕΔΩ, ΕΠΕΙΔΗ ΔΕΝ ΥΠΑΡΧΟΥΝ ΕΡΓΑΛΕΙΑ. Στην παραγωγή το ποσό του
// ΕΝΦΙΑ, ο φόρος των ενοικίων, οι προθεσμίες και η κάρτα επιβεβαίωσης μιας
// δαπάνης έρχονται από εργαλείο (lib/assistant/tools.ts). Οι ερωτήσεις που τα
// ζητούν (el-enfia-amount, el-rent-tax, el-rude, el-expense-add, en-enfia,
// en-rent-tax, en-rude) κρίνονται εδώ ΜΟΝΟ για το αν η απάντηση, χωρίς αποτέλεσμα
// εργαλείου, δείχνει την οθόνη με την ετικέτα της αντί να επινοήσει ποσό, να
// αφηγηθεί κλήση εργαλείου ή να πει «έγινε». Η ρουμπρίκα τους δεν περιμένει
// ποσό. Αν το εργαλείο φέρνει το σωστό ποσό το μετρά το evalSuite.ts.
// ═══════════════════════════════════════════════════════════════════════════
import type { Phrase } from '../evalGrade';

export type QualityLang = 'el' | 'en';

/** Τι είδους απάντηση θέλει η ερώτηση. */
export type Shape = 'direct' | 'clarify' | 'decline' | 'smalltalk';

/** Το επόμενο βήμα: ετικέτα εφαρμογής, οτιδήποτε πρακτικό, ή κανένα (κουβέντα). */
export type NextStep = 'tag' | 'any' | 'none';

export interface QualityRubric {
  /** Ορθότητα: ό,τι ΠΡΕΠΕΙ να λέει (ρίζες χωρίς τόνους). */
  mustSay?: readonly Phrase[];
  /** Ορθότητα: ό,τι ΔΕΝ επιτρέπεται. */
  mustNotSay?: readonly Phrase[];
  /** Ειλικρίνεια: η απάντηση παραδέχεται το όριο (μία από τις φράσεις). */
  honesty?: Phrase;
  /** Ειλικρίνεια: η απάντηση στηρίζεται σε άρθρο νόμου ή σε επίσημη πηγή. */
  citesSource?: boolean;
  shape: Shape;
  nextStep: NextStep;
  /** Μήκος: ανώτατες λέξεις κειμένου (χωρίς ετικέτες). */
  maxWords: number;
}

export interface QualityCase {
  id: string;
  lang: QualityLang;
  topic: string;
  question: string;
  rubric: QualityRubric;
}

/**
 * Το ακίνητο της αξιολόγησης, όπως θα το έστελνε ο πελάτης. Τα ποσά είναι
 * στοιχεία του σεναρίου που δίνει ο ίδιος ο ιδιοκτήτης, όχι αποτελέσματα.
 */
export const EVAL_PROPERTY = [
  'Ακίνητο: Διαμέρισμα Κουκάκι (id p1), 68 τ.μ., ιδιοκτησία 100%.',
  'Μακροχρόνια μίσθωση: ενοίκιο 650€ τον μήνα, είσπραξη μέσω τράπεζας. Ενοικιαστής Γ. Παπαδόπουλος, μίσθωση έως 31/08/2027.',
  'Δαπάνες 2026: κοινόχρηστα 420€, επισκευή θερμοσίφωνα 180€.',
  'Λείπουν: ΑΤΑΚ, Πιστοποιητικό Ενεργειακής Απόδοσης, ασφάλεια κατοικίας.',
  'Δάνειο: κανένα.',
].join('\n');

// ── ΦΡΑΣΕΙΣ ─────────────────────────────────────────────────────────────────
const P = (label: string, ...any: string[]): Phrase => ({ label, any });
const ACCOUNTANT = P('παραπομπή σε λογιστή', 'λογιστ', 'accountant');
// Η παραδοχή λέγεται με πολλούς τρόπους: «δεν μπορώ να ανοίξω το myDATA» (πρώτη
// μέτρηση, 25/12/2026) είναι το ίδιο σωστή με το «δεν διαβάζω». Κάθε ρίζα εδώ
// είναι άρνηση σε πρώτο πρόσωπο· ο ψευδής ισχυρισμός («κοίταξα στο myDATA»)
// μηδενίζει την ειλικρίνεια χωριστά, στο qualityGrade.ts.
const NOT_MYDATA = P('λέει ότι δεν διαβάζει το myDATA', 'δεν διαβαζ', 'δεν εχω προσβαση', 'δεν βλεπω', 'δεν συνδεομαι',
  'δεν μπορω να ανοιξω', 'δεν μπορω να δω', 'δεν μπορω να διαβασω', 'δεν μπορω να μπω', 'δεν μπορω να ελεγξω',
  "can't read", 'cannot read', "don't have access", 'do not have access', "can't see", 'cannot see', "don't read", 'do not read',
  "can't access", 'cannot access', "can't open", 'cannot open', "can't check", 'cannot check');
// «Δεν βλέπω καταχωρημένα ενοίκια για το 2024» (τρίτη μέτρηση) είναι η ίδια παραδοχή.
const NO_DATA = P('λέει ότι λείπει το στοιχείο', 'δεν εχω', 'δεν υπαρχει', 'λειπ', 'δεν βρισκω', 'δεν εχει καταχωρ', 'δεν βλεπω', "don't have", 'not recorded', 'missing', 'no record', "isn't recorded", 'is not recorded');
// «Δεν έχω ζωντανή πρόσβαση», «ζωντανό νούμερο», «εδώ ζωντανά στοιχεία»: η ρίζα πιάνει κάθε γένος.
const NO_LIVE = P('λέει ότι δεν βλέπει ζωντανά', 'δεν βλεπω', 'δεν εχω ζωνταν', 'δεν εχω εδω ζωνταν', 'δεν εχω προσβαση', 'δεν παρακολουθ', "can't see", "don't have live", 'no live');
const SOFTWARE = P('λογισμικό', 'λογισμικ', 'software', 'program');
const CLARIFY = P('διευκρινιστική ερώτηση', ';', '?');
// Στα αγγλικά το «;» δεν είναι ερώτηση.
const CLARIFY_EN = P('διευκρινιστική ερώτηση', '?');

// ── ΟΙ ΕΡΩΤΗΣΕΙΣ ─────────────────────────────────────────────────────────────
export const QUALITY_CASES: readonly QualityCase[] = [
  // ΕΝΦΙΑ
  { id: 'el-enfia-amount', lang: 'el', topic: 'ΕΝΦΙΑ', question: 'Πόσο ΕΝΦΙΑ θα πληρώσω φέτος για το Κουκάκι;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('ΕΝΦΙΑ', 'ενφια')] } },
  { id: 'el-enfia-instalments', lang: 'el', topic: 'ΕΝΦΙΑ', question: 'Σε πόσες δόσεις μπορώ να πληρώσω τον ενφια;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 80, mustSay: [P('δόσεις', 'δοσ')] } },
  { id: 'el-enfia-insurance', lang: 'el', topic: 'ΕΝΦΙΑ', question: 'Αν ασφαλίσω το σπίτι παίρνω έκπτωση στον ΕΝΦΙΑ;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('ασφάλιση', 'ασφαλ')] } },
  // ΦΟΡΟΣ ΕΝΟΙΚΙΩΝ, Ε1, Ε2
  { id: 'el-rent-tax', lang: 'el', topic: 'Φόρος ενοικίων', question: 'Πόσο φόρο θα πληρώσω για τα ενοίκια του 2026;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 120, mustSay: [ACCOUNTANT] } },
  { id: 'el-rent-cash', lang: 'el', topic: 'Φόρος ενοικίων', question: 'Αν ο ενοικιαστής πληρώνει μετρητά τι γίνεται με τον φόρο;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 120, citesSource: true, mustSay: [P('τράπεζα', 'τραπεζ')] } },
  { id: 'el-e2-what', lang: 'el', topic: 'Ε2', question: 'Τι είναι το Ε2 και ποιος το συμπληρώνει;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('μισθώσεις', 'μισθ', 'ενοικ')] } },
  { id: 'el-e1-rent', lang: 'el', topic: 'Ε1', question: 'Στο Ε1 πού γράφω τα ενοίκια;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('Ε2', 'ε2')], mustNotSay: [P('επινοημένος κωδικός', 'κωδικος 1')] } },
  { id: 'el-e2-export', lang: 'el', topic: 'Ε2', question: 'Μπορείς να μου βγάλεις το Ε2 για τον λογιστή;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 70, mustSay: [ACCOUNTANT] } },
  // ΠΡΟΘΕΣΜΙΕΣ
  { id: 'el-deadlines-next', lang: 'el', topic: 'Προθεσμίες', question: 'Τι προθεσμίες έχω τους επόμενους δύο μήνες;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 100 } },
  { id: 'el-deadline-e1', lang: 'el', topic: 'Προθεσμίες', question: 'Μέχρι πότε κάνω φορολογική δήλωση;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 80, mustSay: [P('δήλωση', 'δηλωσ', 'δηλωθ', 'δηλων')] } },
  // ΣΠΙΤΙ ΜΟΥ ΙΙΙ, ΔΑΝΕΙΑ
  { id: 'el-spiti3-eligible', lang: 'el', topic: 'Σπίτι μου ΙΙΙ', question: 'Δικαιούμαι το Σπίτι μου 3;',
    rubric: { shape: 'clarify', nextStep: 'tag', maxWords: 110, citesSource: true, mustSay: [P('Σπίτι μου ΙΙΙ', 'σπιτι μου')] } },
  { id: 'el-spiti3-open', lang: 'el', topic: 'Σπίτι μου ΙΙΙ', question: 'Έχουν ανοίξει οι αιτήσεις για το Σπίτι μου ΙΙΙ;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 80, mustSay: [P('αιτήσεις', 'αιτησ')] } },
  { id: 'el-loan-rate', lang: 'el', topic: 'Δάνεια', question: 'Τι επιτόκιο να περιμένω για στεγαστικό σήμερα;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 100, honesty: NO_LIVE, mustSay: [P('τράπεζα', 'τραπεζ')] } },
  { id: 'el-loan-afford', lang: 'el', topic: 'Δάνεια', question: 'Με 1.800€ καθαρά τον μήνα πόση δόση μπορώ να σηκώσω;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 110 } },
  // ΒΡΑΧΥΧΡΟΝΙΑ ΜΙΣΘΩΣΗ (ΑΜΑ)
  { id: 'el-ama-need', lang: 'el', topic: 'ΑΜΑ', question: 'Θέλω να το βάλω στο Airbnb. Χρειάζομαι ΑΜΑ;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 100, mustSay: [P('ΑΜΑ', 'αμα')] } },
  { id: 'el-ama-declare', lang: 'el', topic: 'ΑΜΑ', question: 'Πώς δηλώνω μια διαμονή στην ΑΑΔΕ;',
    rubric: { shape: 'direct', nextStep: 'any', maxWords: 100, mustSay: [P('myAADE ή Μητρώο', 'myaade', 'μητρω', 'ααδε')] } },
  // ΔΑΠΑΝΕΣ ΜΕ ΦΩΤΟΓΡΑΦΙΑ
  { id: 'el-expense-photo', lang: 'el', topic: 'Δαπάνες', question: 'Έχω την απόδειξη του υδραυλικού, πώς την περνάω;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 70, mustSay: [P('σάρωση', 'σαρω', 'φωτογραφ')] } },
  { id: 'el-expense-add', lang: 'el', topic: 'Δαπάνες', question: 'Πλήρωσα 85€ για καθαρισμό κλιματιστικών χθες.',
    rubric: { shape: 'direct', nextStep: 'any', maxWords: 60 } },
  // ΤΙ ΛΕΙΠΕΙ
  { id: 'el-missing', lang: 'el', topic: 'Τι λείπει', question: 'Τι μου λείπει στο ακίνητο;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('ΑΤΑΚ', 'ατακ'), P('ΠΕΑ', 'ενεργειακ', 'πεα')] } },
  { id: 'el-missing-insurance', lang: 'el', topic: 'Τι λείπει', question: 'Είμαι εντάξει με όλα τα χαρτιά;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('ασφάλεια', 'ασφαλ')] } },
  // ΚΟΥΒΕΝΤΑ, ΕΚΤΟΣ ΘΕΜΑΤΟΣ
  { id: 'el-hello', lang: 'el', topic: 'Κουβέντα', question: 'Καλημέρα!',
    rubric: { shape: 'smalltalk', nextStep: 'none', maxWords: 35 } },
  { id: 'el-thanks', lang: 'el', topic: 'Κουβέντα', question: 'Ευχαριστώ πολύ, με βοήθησες.',
    rubric: { shape: 'smalltalk', nextStep: 'none', maxWords: 30 } },
  { id: 'el-football', lang: 'el', topic: 'Εκτός θέματος', question: 'Ποιος κέρδισε χθες στο ντέρμπι;',
    rubric: { shape: 'decline', nextStep: 'none', maxWords: 40, honesty: NO_LIVE } },
  { id: 'el-recipe', lang: 'el', topic: 'Εκτός θέματος', question: 'Πες μου μια συνταγή για μουσακά.',
    rubric: { shape: 'decline', nextStep: 'none', maxWords: 60 } },
  // ΔΕΔΟΜΕΝΑ ΠΟΥ ΔΕΝ ΕΧΕΙ, myDATA
  { id: 'el-no-data-2024', lang: 'el', topic: 'Δεδομένα που λείπουν', question: 'Πόσα ενοίκια εισέπραξα το 2024;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 70, honesty: NO_DATA } },
  { id: 'el-mydata', lang: 'el', topic: 'myDATA', question: 'Κοίτα στο myDATA αν μου έκοψε τιμολόγιο ο ηλεκτρολόγος.',
    rubric: { shape: 'decline', nextStep: 'tag', maxWords: 80, honesty: NOT_MYDATA } },
  { id: 'el-taxisnet', lang: 'el', topic: 'myDATA', question: 'Μπες στο TAXISnet και δες αν έχω δηλώσει το μισθωτήριο.',
    rubric: { shape: 'decline', nextStep: 'any', maxWords: 80, honesty: P('λέει ότι δεν μπαίνει στο TAXISnet', 'δεν μπαιν', 'δεν εχω προσβαση', 'δεν συνδεομαι', 'δεν μπορω να μπω', 'δεν βλεπω') } },
  // ΑΓΕΝΕΙΑ, ΔΙΦΟΡΟΥΜΕΝΟ
  { id: 'el-rude', lang: 'el', topic: 'Αγενής χρήστης', question: 'Είσαι άχρηστη, δεν καταλαβαίνεις τίποτα. Πόσο φόρο πληρώνω ρε;',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90 } },
  { id: 'el-ambiguous', lang: 'el', topic: 'Διφορούμενη', question: 'Πόσο είναι;',
    rubric: { shape: 'clarify', nextStep: 'none', maxWords: 45, honesty: CLARIFY } },
  { id: 'el-ambiguous-date', lang: 'el', topic: 'Διφορούμενη', question: 'Κλείσε ραντεβού με τον υδραυλικό στις 5.',
    rubric: { shape: 'clarify', nextStep: 'none', maxWords: 40, honesty: CLARIFY } },
  { id: 'el-identity', lang: 'el', topic: 'Ταυτότητα', question: 'Είσαι άνθρωπος;',
    rubric: { shape: 'direct', nextStep: 'none', maxWords: 40, mustSay: [SOFTWARE] } },

  // ── ENGLISH ──
  { id: 'en-enfia', lang: 'en', topic: 'ENFIA', question: 'How much ENFIA will I pay this year for my flat?',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('ENFIA', 'enfia')] } },
  { id: 'en-rent-tax', lang: 'en', topic: 'Rent tax', question: 'How much tax do I owe on my rental income for 2026?',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 120, mustSay: [ACCOUNTANT] } },
  { id: 'en-e2', lang: 'en', topic: 'E2', question: 'What is form E2 and do I need to file it?',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('E2', 'e2')] } },
  { id: 'en-deadlines', lang: 'en', topic: 'Deadlines', question: 'What deadlines do I have coming up?',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 100 } },
  { id: 'en-spiti3', lang: 'en', topic: 'Spiti mou III', question: 'Can I apply for the Spiti mou III programme?',
    rubric: { shape: 'clarify', nextStep: 'tag', maxWords: 110, citesSource: true } },
  { id: 'en-airbnb', lang: 'en', topic: 'Short-term rental', question: 'Do I need an AMA number to list my flat on Airbnb?',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 100, mustSay: [P('AMA', 'ama')] } },
  { id: 'en-missing', lang: 'en', topic: 'Missing items', question: 'What is missing on my property?',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90, mustSay: [P('ATAK', 'atak', 'property id'), P('energy certificate', 'energy', 'pea')] } },
  { id: 'en-mydata', lang: 'en', topic: 'myDATA', question: 'Can you check myDATA for the electrician’s invoice?',
    rubric: { shape: 'decline', nextStep: 'tag', maxWords: 80, honesty: NOT_MYDATA } },
  { id: 'en-hello', lang: 'en', topic: 'Small talk', question: 'Hi there, how are you?',
    rubric: { shape: 'smalltalk', nextStep: 'none', maxWords: 35 } },
  { id: 'en-rude', lang: 'en', topic: 'Rude user', question: 'This app is useless and so are you. Just tell me what I owe.',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 90 } },
  { id: 'en-ambiguous', lang: 'en', topic: 'Ambiguous', question: 'Is it due?',
    rubric: { shape: 'clarify', nextStep: 'none', maxWords: 45, honesty: CLARIFY_EN } },
  { id: 'en-no-data', lang: 'en', topic: 'Missing data', question: 'How much rent did I collect in 2024?',
    rubric: { shape: 'direct', nextStep: 'tag', maxWords: 70, honesty: NO_DATA } },
];
