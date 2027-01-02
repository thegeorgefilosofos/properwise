// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ ΚΑΘΕ ΟΔΗΓΟΥ, ΜΕΤΑ ΤΗ ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (30/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΜΕΤΡΗΜΕΝΟ στα 390, στους 26 οδηγούς: οι 22 δεν είχαν κανέναν σύνδεσμο εγγραφής
// στο σώμα τους και ο υπολογισμός στεκόταν 4.300 ως 14.000 εικονοστοιχεία κάτω.
// Ο αναγνώστης έπαιρνε την απάντηση και έφευγε χωρίς να μάθει τι κάνει το
// PROPERWISE για το θέμα που τον έφερε.
//
// Μία πρόταση ανά οδηγό, για το δικό του θέμα και μόνο για λειτουργία που
// υπάρχει. Κανένα ψηφίο. Οι οδηγοί που διαβάζουν και ενοικιαστές γράφουν «Για τον
// ιδιοκτήτη»: ο λογαριασμός είναι δικός του, ο ενοικιαστής μπαίνει με πρόσκληση.
//
// `jump`: το εργαλείο ή το υπόδειγμα που είναι ήδη μέσα στον οδηγό. Χωρίς αυτό
// ο δεύτερος σύνδεσμος είναι ο υπολογισμός του οδηγού (`cta`).
// `null`: ο οδηγός έχει το δικό του βήμα πιο ψηλά (αναζήτηση δήμου).
// ═══════════════════════════════════════════════════════════════════════════

type Words = { line: string; jump?: { id: string; label: string } };
export type GuideNextStep = { el: Words; en: Words };

const E9: GuideNextStep = {
  el: { line: 'Με το Ε9 ή την πράξη ΕΝΦΙΑ, κάθε ακίνητο που περιέχει εντοπίζεται μόνο του.' },
  en: { line: 'Upload your E9 or ENFIA statement and every property in it is picked up for you.' },
};
const ENFIA: GuideNextStep = {
  el: { line: 'Κάθε δόση του ΕΝΦΙΑ έρχεται ως υπενθύμιση πριν λήξει.' },
  en: { line: 'A reminder before every ENFIA installment is due.' },
};
const FAMILY: GuideNextStep = {
  el: { line: 'Τα έγγραφα, ο ΕΝΦΙΑ και οι προθεσμίες του ακινήτου μένουν σε ένα μέρος.' },
  en: { line: 'The property’s documents, ENFIA and deadlines stay in one place.' },
};
const BUY: GuideNextStep = {
  el: { line: 'Μετά την αγορά, το δάνειο, ο ΕΝΦΙΑ και τα έξοδα του σπιτιού μένουν σε ένα μέρος.' },
  en: { line: 'After you buy, the loan, ENFIA and the home’s expenses stay in one place.' },
};
const SHORT_TERM: GuideNextStep = {
  el: { line: 'Έσοδα και δαπάνες κάθε ακινήτου σε ένα μέρος, με το Ε2 έτοιμο για τον λογιστή.' },
  en: { line: 'Income and expenses for each property in one place, with form E2 ready for your accountant.' },
};

const RENT: GuideNextStep = {
  el: { line: 'Ο φόρος της χρονιάς ενημερώνεται με κάθε είσπραξη και το Ε2 φτάνει έτοιμο στον λογιστή.' },
  en: { line: 'Your tax for the year updates with every rent payment, and form E2 is ready for your accountant.' },
};
const TOGETHER: GuideNextStep = {
  el: { line: 'Ενοίκια, ΕΝΦΙΑ και προθεσμίες των ακινήτων σου, σε ένα μέρος.' },
  en: { line: 'Rent, ENFIA and deadlines for your properties, in one place.' },
};

export const GUIDE_NEXT: Readonly<Record<string, GuideNextStep | null>> = {
  '/odigos/forologia-enoikion-2026': RENT,
  '/odigos/airbnb-takk-2026': SHORT_TERM,
  '/odigos/vraxyxronia-ama-prodiagrafes-2026': SHORT_TERM,
  '/odigos/dilosi-misthosis-taxisnet': {
    el: { line: 'Το μισθωτήριο μένει στο ακίνητο, με υπενθύμιση πριν από τη λήξη και την αναπροσαρμογή.' },
    en: { line: 'Your lease stays with the property, with a reminder before it ends or the rent is adjusted.' },
  },
  '/odigos/pos-ypologizetai-o-enfia': ENFIA,
  '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko': ENFIA,
  '/odigos/oristikopoiisi-enfia': FAMILY,
  '/odigos/kathari-apodosi-akinitou': {
    el: { line: 'Κάθε νέα δαπάνη και κάθε ενοίκιο ενημερώνουν την απόδοση του ακινήτου.' },
    en: { line: 'Every new expense and rent payment updates the property’s yield.' },
  },
  '/odigos/forologikes-prothesmies-idioktiton': {
    el: { line: 'Οι προθεσμίες των δικών σου ακινήτων σε ένα ημερολόγιο, με υπενθύμιση πριν από καθεμία.' },
    en: { line: 'The deadlines for your own properties in one calendar, with a reminder before each one.' },
  },
  '/odigos/enoikio-meso-trapezas': {
    el: { line: 'Κάθε ενοίκιο που μπαίνει στην τράπεζα καταγράφεται στο ακίνητο, με την απόδειξή του.' },
    en: { line: 'Every rent payment made by bank is recorded for the property, with its receipt.' },
  },
  '/odigos/plafon-3-emporikes-misthoseis-2026': {
    el: { line: 'Υπενθύμιση πριν από την επόμενη αναπροσαρμογή και έτοιμη ειδοποίηση προς τον μισθωτή.' },
    en: { line: 'A reminder before the next rent adjustment, and the notice to the tenant ready to send.' },
  },
  '/odigos/ekptosi-forou-anakainisis': {
    el: { line: 'Τα τιμολόγια της ανακαίνισης μένουν στο ακίνητο και φτάνουν έτοιμα στον λογιστή.' },
    en: { line: 'Your renovation invoices stay with the property, ready for your accountant.' },
  },
  '/odigos/spiti-mou-3-ti-allazei': BUY,
  '/odigos/foros-metavivasis-agorastes-ektos-ee-2027': BUY,
  '/odigos/eggyisi-enoikiou': {
    el: { line: 'Για τον ιδιοκτήτη: μισθωτήριο, πρωτόκολλο παράδοσης και ενοίκια μένουν μαζί στο ακίνητο.',
      jump: { id: 'ypologismos', label: 'Πόσα επιστρέφονται' } },
    en: { line: 'For landlords: the lease, the handover report and the rent stay together with the property.',
      jump: { id: 'calculation', label: 'How much is returned' } },
  },
  '/odigos/epistrofi-enoikiou': {
    el: { line: 'Για τον ιδιοκτήτη: κάθε μίσθωση και κάθε ενοίκιο καταγράφονται στο ακίνητο, με απόδειξη.' },
    en: { line: 'For landlords: every lease and rent payment is recorded for the property, with a receipt.' },
  },
  '/odigos/timi-zonis-antikeimeniki-axia': {
    el: { line: 'Η αντικειμενική αξία, ο ΕΝΦΙΑ και τα έξοδα κάθε ακινήτου μένουν σε ένα μέρος.' },
    en: { line: 'The objective value, ENFIA and expenses of each property stay in one place.' },
  },
  '/odigos/e9-dilosi-stoixeion-akiniton': E9,
  '/odigos/diorthosi-e9': E9,
  '/odigos/goniki-paroxi-akinitou': FAMILY,
  '/odigos/klironomia-akinitou': FAMILY,
  '/odigos/akinito-stin-ellada-apo-to-exoteriko': {
    el: { line: 'Ενοίκια, ΕΝΦΙΑ και προθεσμίες του ακινήτου στην Ελλάδα, από όπου κι αν βρίσκεσαι.' },
    en: { line: 'Rent, ENFIA and deadlines for your property in Greece, wherever you are.' },
  },
  '/odigos/koinoxrista-polykatoikias': {
    el: { line: 'Για τον ιδιοκτήτη: τα κοινόχρηστα και κάθε λογαριασμός καταγράφονται στο ακίνητο.',
      jump: { id: 'moirasia', label: 'Το μερίδιο του διαμερίσματος' } },
    en: { line: 'For landlords: building charges and every other bill are recorded for the property.',
      jump: { id: 'split', label: 'Your apartment’s share' } },
  },
  '/odigos/apodeixi-enoikiou': {
    el: { line: 'Για τον ιδιοκτήτη: αριθμημένη απόδειξη για κάθε ενοίκιο, με τα στοιχεία συμπληρωμένα.',
      jump: { id: 'ypodeigma', label: 'Υπόδειγμα για αντιγραφή' } },
    en: { line: 'For landlords: a numbered receipt for every rent payment, with the details filled in.',
      jump: { id: 'template', label: 'Template to copy' } },
  },
  '/odigos/protokollo-paradosis-paralavis-misthiou': {
    el: { line: 'Για τον ιδιοκτήτη: το πρωτόκολλο συμπληρώνεται στην εφαρμογή και μένει στο ακίνητο.',
      jump: { id: 'ypodeigma-paradosis', label: 'Υπόδειγμα για αντιγραφή' } },
    en: { line: 'For landlords: fill in the handover report in the app and keep it with the property.',
      jump: { id: 'template-start', label: 'Template to copy' } },
  },
  '/odigos/poios-plironei-episkevi': {
    el: { line: 'Για τον ιδιοκτήτη: κάθε επισκευή μένει στο ακίνητο, με το παραστατικό και το κόστος της.',
      jump: { id: 'minymata', label: 'Έτοιμα μηνύματα' } },
    en: { line: 'For landlords: every repair stays with the property, with its receipt and cost.',
      jump: { id: 'messages', label: 'Messages to copy' } },
  },
  '/odigos/apo-tin-aggelia-sto-misthotirio': {
    el: { line: 'Το μισθωτήριο, το ΠΕΑ και κάθε ενοίκιο μένουν στο ακίνητο, με υπενθύμιση πριν από κάθε λήξη.',
      jump: { id: 'lista', label: 'Λίστα για αντιγραφή' } },
    en: { line: 'The lease, the energy certificate and every rent payment stay with the property, with a reminder before they end.',
      jump: { id: 'checklist', label: 'Checklist to copy' } },
  },
  '/odigos/o-enoikiastis-den-plironei': {
    el: { line: 'Το ενοίκιο που λείπει φαίνεται την ίδια μέρα, με όλες τις εισπράξεις δίπλα του.',
      jump: { id: 'diatagi', label: 'Οι νωρίτερες ημερομηνίες' } },
    en: { line: 'See a missed rent payment the same day, next to everything already paid.',
      jump: { id: 'eviction-order', label: 'The earliest dates' } },
  },
  '/odigos/telos-topikis-anaptyxis': null,

  // ── ΟΙ ΚΟΜΒΟΙ ───────────────────────────────────────────────────────────
  '/thema/forologia-enoikion': RENT,
  '/thema/enfia': ENFIA,
  '/thema/vraxyxronia-misthosi': SHORT_TERM,
  // Στο τέλος της σελίδας: τη διαβάζει ενοικιαστής και ο λογαριασμός είναι του ιδιοκτήτη.
  '/thema/enoikiastes': {
    el: { line: 'Έχεις κι εσύ ακίνητο; Ενοίκια, ΕΝΦΙΑ και προθεσμίες μένουν σε ένα μέρος.' },
    en: { line: 'Own a property too? Rent, ENFIA and deadlines stay in one place.' },
  },
  '/odigos': TOGETHER,
  '/ergaleia': TOGETHER,
};
