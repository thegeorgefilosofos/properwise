// ═══════════════════════════════════════════════════════════════════════════
// «ΣΠΙΤΙ ΜΟΥ ΙΙΙ: ΤΙ ΙΣΧΥΕ ΚΑΙ ΤΙ ΑΛΛΑΖΕΙ» — ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ, ΑΠΟ ΣΤΑΘΕΡΕΣ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΧΩΡΙΣΤΑ ΑΠΟ ΤΗ ΣΕΛΙΔΑ. Κάθε αριθμός του οδηγού βγαίνει από σταθερές:
// το Ι και το ΙΙ από το lib/loans/recommend.ts (SPITI_MOU_1, SPITI_MOU,
// SPITI_MOU_FUNDING), το ΙΙΙ από το lib/loans/spitiMou3.ts (SPITI_MOU_3_TERMS),
// το όριο δόσης από το DSTI_LIMIT. Μία αλλαγή εκεί αλλάζει μαζί τον πίνακα, τις
// ερωτήσεις και το δομημένο σχήμα. Η δοκιμή (content.test.ts) το διαβάζει
// χωρίς να αποδώσει τη σελίδα.
//
// Η ΣΤΗΛΗ ΤΟΥ ΙΙΙ ΕΙΝΑΙ ΠΛΕΟΝ ΕΠΙΣΗΜΗ (22/12/2026). Ως τότε τα κελιά της ήταν
// «ανακοίνωση, όχι ακόμη ΦΕΚ» από την ανακοίνωση της ΕΑΤ ή «Δεν έχει
// ανακοινωθεί». Η ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄ 7749/21.12.2026) τα όρισε όλα· κάθε
// κελί του ΙΙΙ κρατά το άρθρο του και η σελίδα το γράφει κάτω από την τιμή.
//
// ΧΩΡΙΣ ΤΙΣ ΛΕΞΕΙΣ ΤΟΥ ΟΦΕΛΟΥΣ ΓΙΑ ΤΑ ΚΛΕΙΣΤΑ. Τα κελιά του Ι και του ΙΙ γράφουν
// «χωρίς τόκο» και «μειωμένο επιτόκιο»: περιγράφουν πώς ήταν φτιαγμένο ένα
// κλειστό πρόγραμμα (scripts/guard-spiti-closed.mjs).
// ═══════════════════════════════════════════════════════════════════════════
import {
  SPITI_MOU, SPITI_MOU_1, SPITI_MOU_2_OUTCOME, SPITI_MOU_3, SPITI_MOU_FUNDING, SPITI_MOU_INCOME_BEFORE_2025_11,
  SPITI_MOU_LEGAL, spitiMou3InterestLine,
} from '@/lib/loans/recommend';
import {
  SPITI_MOU_3_KYA, SPITI_MOU_3_CERTIFICATE, SPITI_MOU_3_TERMS, SPITI_MOU_3_OPENING, SPITI_MOU_3_CALL, spitiMou3Line, spitiMou3IncomeLimit, spitiMou3MaxSqm,
} from '@/lib/loans/spitiMou3';
import { DSTI_LIMIT, BOG_LIMITS_LAW } from '@/lib/loans/dstiLimit';
import { programDateLabel } from '@/lib/loans/programStatus';
import { feWhole, fn, fpRate, grDate } from '@/lib/core/format';

/** Το όνομα του δεύτερου προγράμματος, όπως το γράφει η ΚΥΑ. */
export const NAME_2 = 'Σπίτι μου ΙΙ';

/** Οι τρεις στήλες του πίνακα, με τη σειρά τους. */
export const PROGRAM_NAMES = [SPITI_MOU_1.name, NAME_2, SPITI_MOU_3.name] as const;

export type CellKind = 'official' | 'none';
/** `ref`: το άρθρο της ΚΥΑ, μόνο στη στήλη του ΙΙΙ. */
export type Cell = { text: string; kind: CellKind; ref?: string };
export type CompareRow = { label: string; cells: readonly [Cell, Cell, Cell] };

const off = (text: string): Cell => ({ text, kind: 'official' });
/** Κελί του ΙΙΙ: επίσημο, με το άρθρο της ΚΥΑ. */
const kya = (text: string, ref: string): Cell => ({ text, kind: 'official', ref });

/** Μερίδιο 0–1 ως ποσοστό του νόμου: 0.75 → «75%». */
const share = (x: number) => fpRate(x * 100);
const date = programDateLabel;

const P1 = SPITI_MOU_1;
const P2 = SPITI_MOU;
const P3 = SPITI_MOU_3;
const K = SPITI_MOU_3_TERMS;
const F2 = SPITI_MOU_FUNDING;

/** Ο πίνακας σύγκρισης, ένα κριτήριο ανά γραμμή. */
export const COMPARISON: readonly CompareRow[] = [
  { label: 'Φορέας', cells: [
    off(P1.agency),
    off('Ελληνική Αναπτυξιακή Τράπεζα, με πόρους του Ταμείου Ανάκαμψης'),
    kya(`${P3.channel}, με πόρους του Ταμείου Ανάκαμψης`, 'άρθρο 2 παρ. 6, άρθρο 14 παρ. 1'),
  ] },
  { label: 'Ηλικία', cells: [
    off(`${P1.ageMin} έως ${P1.ageMax} ετών`),
    off(`${P2.ageMin} έως ${P2.ageMax} ετών`),
    kya(`${K.ageMin.value} έως ${K.ageMax.value} ετών· για ζευγάρι αρκεί ο ένας`, K.ageMin.ref),
  ] },
  { label: 'Εισόδημα, άγαμος', cells: [
    off(`${feWhole(P1.incomeMin)} έως ${feWhole(P1.incomeSingle)}`),
    off(`${feWhole(P2.incomeMin)} έως ${feWhole(P2.incomeSingle)}`),
    kya(`${feWhole(K.incomeMin.value)} έως ${feWhole(K.incomeSingle.value)}`, K.incomeSingle.ref),
  ] },
  { label: 'Εισόδημα, ζευγάρι', cells: [
    off(`Έως ${feWhole(P1.incomeMarriedBase)}, συν ${feWhole(P1.incomePerChild)} ανά παιδί`),
    off(`Έως ${feWhole(P2.incomeMarriedBase)}, συν ${feWhole(P2.incomePerChild)} ανά παιδί`),
    kya(`Έως ${feWhole(K.incomeMarriedBase.value)}, συν ${feWhole(K.incomeMarriedPerChild.value)} ανά παιδί`, K.incomeMarriedBase.ref),
  ] },
  { label: 'Εισόδημα, μονογονεϊκή οικογένεια', cells: [
    off(`Έως ${feWhole(P1.incomeSingleParentBase)}, συν ${feWhole(P1.incomePerChild)} ανά παιδί πέρα από το πρώτο`),
    off(`Έως ${feWhole(P2.incomeSingleParentBase)}, συν ${feWhole(P2.incomePerChild)} ανά παιδί πέρα από το πρώτο`),
    kya(`Έως ${feWhole(K.incomeSingleParentBase.value)}, συν ${feWhole(K.incomeSingleParentPerChild.value)} ανά παιδί πέρα από το πρώτο`, K.incomeSingleParentBase.ref),
  ] },
  { label: 'Αξία ακινήτου', cells: [
    off(`Έως ${feWhole(P1.maxPropertyValue)}`),
    off(`Έως ${feWhole(P2.maxPropertyValue)}`),
    kya(`Έως ${feWhole(K.maxPropertyValue.value)}`, K.maxPropertyValue.ref),
  ] },
  { label: 'Εμβαδόν', cells: [
    off(`Έως ${P1.maxSqm} τ.μ.`),
    off(`Έως ${P2.maxSqm} τ.μ.`),
    kya(`Έως ${K.maxSqm.value} τ.μ.· με ${K.sqmBonusAboveChildren.value + 1} παιδιά ${spitiMou3MaxSqm(K.sqmBonusAboveChildren.value + 1)} τ.μ. και ${K.sqmBonusPerChild.value} ακόμη για κάθε επόμενο`, K.maxSqm.ref),
  ] },
  { label: 'Παλαιότητα κτιρίου', cells: [
    off(`Τουλάχιστον ${P1.minBuildingAgeYears} ετών`),
    off(`Κατασκευή έως ${P2.maxYearBuilt}`),
    kya(`Κατασκευή έως ${date(K.builtBy.value)}· για ΑμεΑ με ${fpRate(K.disabilityPct.value)} και άνω έως ${date(K.builtByDisability.value)}`, K.builtBy.ref),
  ] },
  { label: 'Ποσό δανείου', cells: [
    off(`Έως ${feWhole(P1.maxAmount)}`),
    off(`Έως ${feWhole(P2.maxAmount)}`),
    kya(`Έως ${feWhole(K.maxAmount.value)}`, K.maxAmount.ref),
  ] },
  { label: 'Δάνειο προς αξία', cells: [
    off(`Έως ${fpRate(P1.maxLtv)}`),
    off(`Έως ${fpRate(P2.maxLtv)}`),
    kya(`Έως ${fpRate(K.maxLtvPct.value)}`, K.maxLtvPct.ref),
  ] },
  { label: 'Διάρκεια', cells: [
    off(`Έως ${P1.maxYears} έτη`),
    off(`${P2.minYears} έως ${P2.maxYears} έτη`),
    kya(`${K.minYears.value} έως ${K.maxYears.value} έτη, χωρίς περίοδο χάριτος`, K.maxYears.ref),
  ] },
  { label: 'Χρηματοδότηση', cells: [
    off(`${share(P1.interestFreeShare)} από τη ΔΥΠΑ χωρίς τόκο, ${share(1 - P1.interestFreeShare)} από την τράπεζα με το επιτόκιό της. Για τρίτεκνους και πολύτεκνους ολόκληρο το δάνειο χωρίς τόκο`),
    off(`${share(F2.interestFreeShare)} χωρίς τόκο, ${share(1 - F2.interestFreeShare)} από την τράπεζα με το επιτόκιό της. Με ${F2.largeFamilyChildren} παιδιά και άνω, το επιτόκιο της τράπεζας μειώνεται κατά ${share(F2.largeFamilyRateCut)}`),
    kya(`${share(K.programShare.value)} με επιτόκιο ${fpRate(K.programRatePct.value)}, ${share(1 - K.programShare.value)} από την τράπεζα με το επιτόκιό της. `
      + `Τρίτεκνοι, πολύτεκνοι, μονογονείς και ΑμεΑ πληρώνουν το ${share(1 - K.rateSubsidyShare.value)} των τόκων της τράπεζας`, `${K.programShare.ref}, 1.11, 1.12`),
  ] },
  { label: 'Αιτήσεις', cells: [
    off(`${date(P1.applicationsFrom)} έως ${date(P1.applicationsTo)}`),
    off(`Έως ${date(P2.applicationDeadline)}· υπογραφές έως ${date(P2.contractDeadline)}`),
    kya(`Υπαγωγή έως ${date(K.applicationDeadline.value)}· συμβάσεις έως ${date(K.contractDeadline.value)}. Η έναρξη ανακοινώνεται από την ΕΑΤ`, `${K.applicationDeadline.ref}, 3`),
  ] },
];

/** Τα όρια εισοδήματος του ΙΙ πριν και μετά την τροποποίηση του Νοεμβρίου 2025. */
export function incomeChangeLine(): string {
  const b = SPITI_MOU_INCOME_BEFORE_2025_11;
  return `Με την ${SPITI_MOU_LEGAL.incomeAmendment} τα ανώτατα όρια ανέβηκαν: `
    + `άγαμοι από ${feWhole(b.incomeSingle)} σε ${feWhole(P2.incomeSingle)}, `
    + `ζευγάρια από ${feWhole(b.incomeMarriedBase)} σε ${feWhole(P2.incomeMarriedBase)} `
    + `(ανά παιδί από ${feWhole(b.incomePerChild)} σε ${feWhole(P2.incomePerChild)}), `
    + `μονογονεϊκές οικογένειες από ${feWhole(b.incomeSingleParentBase)} σε ${feWhole(P2.incomeSingleParentBase)}. `
    + `Το κατώτατο έμεινε ${feWhole(P2.incomeMin)}.`;
}

/**
 * Τα όρια της Τράπεζας της Ελλάδος για τα συνηθισμένα στεγαστικά.
 *
 * ΔΥΟ ΛΑΘΗ ΣΤΗΝ ΙΔΙΑ ΠΡΟΤΑΣΗ (27/12/2026). Έγραφε «το όριο ισχύει με ή χωρίς
 * πρόγραμμα»: η ΠΕΕ 227/1, παρ. 2 περ. β΄ (ΦΕΚ Β΄ 1716/2024, σελ. 15707) εξαιρεί τα
 * δάνεια «που συνδέονται με προγράμματα εθνικής στεγαστικής πολιτικής». Και έδινε
 * το χαμηλό όριο σε όποιον «έχει ήδη ακίνητο»: μετρά αν του έχει χορηγηθεί
 * στεγαστικό δάνειο (ΠΕΕ 175/1/29.7.2020, ΦΕΚ Β΄ 3561/2020, σελ. 36521).
 */
export function dstiLine(): string {
  return `Στα συνηθισμένα στεγαστικά όλες οι δόσεις μαζί φτάνουν έως το ${share(DSTI_LIMIT.firstTimeBuyer)} του καθαρού εισοδήματος αν `
    + `δεν έχεις πάρει ποτέ στεγαστικό δάνειο και έως το ${share(DSTI_LIMIT.other)} αν έχεις πάρει. Αν δανείζεστε δύο μαζί, αρκεί να έχει πάρει ο ένας. `
    + 'Τα δάνεια κρατικών στεγαστικών προγραμμάτων με δικούς τους όρους εξαιρούνται από αυτό το όριο· εκεί πόσο αντέχεις το κρίνει η τράπεζα '
    + `(${BOG_LIMITS_LAW}, παρ. 2 και 4).`;
}

/** Πώς έκλεισε το ΙΙ, από την ανακοίνωση των υπουργείων στην ΕΑΤ. */
export function outcomeLine(): string {
  const o = SPITI_MOU_2_OUTCOME;
  return `Ως τις ${grDate(o.asOf)} εγκρίθηκαν ${fn(o.approvals)} δάνεια και υπογράφηκαν ${fn(o.contracts)} συμβάσεις `
    + `ύψους ${fn(o.contractsEur / 1e9, 2)} δισ. ευρώ (${o.source.label}).`;
}

/** Πότε διαβάστηκε η ΚΥΑ, για τη γραμμή κάτω από τον τίτλο. */
export function checkedLine(): string {
  return `Για το ${P3.name} οι όροι είναι της ${SPITI_MOU_3_KYA.label}, που ισχύει από τις ${grDate(SPITI_MOU_3_KYA.publishedOn)}. `
    + `Τα στοιχεία για το ${P1.name} και το ${NAME_2} ελέγχθηκαν στις ${grDate(SPITI_MOU_LEGAL.checkedAt)}.`;
}

/** Τι εκκρεμεί ως την έναρξη. Η ΚΥΑ το λέει· εδώ μένει ό,τι δεν έχει γίνει ακόμη. */
export function pendingLines(): string[] {
  return [
    `Η συμμετοχή των τραπεζών. Η ΕΑΤ δημοσίευσε την πρόσκληση στις ${grDate(SPITI_MOU_3_CALL.publishedOn)} και οι τράπεζες καταθέτουν προτάσεις έως τις ${grDate(SPITI_MOU_3_CALL.banksBy)}. Μετά θα φανεί ποιες συμμετέχουν (άρθρο 4 παρ. 3 και 4).`,
    `Η ανακοίνωση της έναρξης των αιτήσεων, στο hdb.gr και στις σελίδες των τραπεζών (${SPITI_MOU_3_OPENING.ref}). Στις ${grDate(SPITI_MOU_3_OPENING.readOn)} δεν είχε γίνει.`,
    'Το ανώτατο επιτόκιο που θα δηλώσει κάθε τράπεζα για το δικό της μέρος του δανείου, που η ΕΑΤ θα δημοσιεύσει (άρθρο 4 παρ. 1.11). Είναι όρος της τράπεζας, όχι της ΚΥΑ.',
    `Το άνοιγμα της εφαρμογής στο gov.gr για τη βεβαίωση επιλεξιμότητας. Η διαδικασία ορίστηκε με την ${SPITI_MOU_3_CERTIFICATE.label}· η εφαρμογή λειτουργεί όσο γίνονται υπαγωγές (άρθρο 8 παρ. 1).`,
  ];
}

export type Step = { title: string; body: string };

/**
 * Από πότε έως πότε έχει γεννηθεί όποιος κάνει αίτηση μέσα στο έτος: η ηλικία
 * συμπληρώνεται ως τις 31/12 (άρθρο 3 παρ. 3), οπότε μετρά μόνο το έτος γέννησης.
 * Ίδιες ημερομηνίες γράφει η ΕΑΤ για το 2027 (hdb.gr/spiti-mou-iii/).
 */
export const bornBetween = (year: number) => ({
  from: `01/01/${year - K.ageMax.value}`, to: `31/12/${year - K.ageMin.value}`,
});

/** Τι κάνει κανείς σήμερα, με τη σειρά. */
export function nowSteps(): Step[] {
  return [
    { title: 'Έλεγξε αν καλύπτεις τους όρους της ΚΥΑ', body: `Μετρούν η ηλικία, το εισόδημα του τελευταίου φορολογικού έτους (αν ξεπερνά το όριο, ο μέσος όρος της τριετίας), η κατοικία που υπάρχει ήδη και η αξία, το εμβαδόν και το έτος κατασκευής του ακινήτου. `
      + `Για αιτήσεις μέσα στο 2027 η ηλικία σημαίνει γέννηση από ${bornBetween(2027).from} έως ${bornBetween(2027).to}. Για άγαμο το ανώτατο εισόδημα είναι ${feWhole(spitiMou3IncomeLimit('single'))}, για ζευγάρι με δύο παιδιά ${feWhole(spitiMou3IncomeLimit('married', 2))}.` },
    { title: 'Δήλωσε ενδιαφέρον σε τράπεζα', body: spitiMou3InterestLine() },
    { title: 'Ετοίμασε τα έγγραφα', body: 'Μετρά η σειρά, άρα όποιος τα έχει έτοιμα πριν από την έναρξη κερδίζει χρόνο. Χρειάζονται ταυτότητα, πιστοποιητικό οικογενειακής κατάστασης έκδοσης έως ενός μήνα, Ε1 του τελευταίου έτους ή της τριετίας '
      + 'και Ε9 ή εκτύπωση του Περιουσιολογίου της ΑΑΔΕ. Για το ακίνητο χρειάζονται οικοδομική άδεια και Ηλεκτρονική Ταυτότητα Κτιρίου (άρθρο 5 παρ. 1). '
      + `Για τη βεβαίωση στο gov.gr δήλωσε από τώρα το κινητό σου στο Εθνικό Μητρώο Επικοινωνίας και διόρθωσε λάθη σε οικογενειακή κατάσταση και Ε9. Χωρίς δηλωμένο κινητό η αίτηση για τη βεβαίωση δεν υποβάλλεται (ΚΥΑ ${SPITI_MOU_3_CERTIFICATE.number}, άρθρο 4 παρ. 1 και άρθρο 6 παρ. 4).` },
    { title: 'Υπολόγισε τη δόση που αντέχει το εισόδημά σου', body: dstiLine() },
    { title: 'Υπόγραψε προσύμφωνο μόνο αφού ελεγχθεί το ακίνητο', body: 'Η υπαγωγή γίνεται για συγκεκριμένο ακίνητο, μετά την προέγκριση. Αν το ακίνητο δεν καλύπτει τα κριτήρια, η αίτηση απορρίπτεται.' },
  ];
}

export type FaqItem = { q: string; a: string; link?: { href: string; label: string } };

/** Οι συχνές ερωτήσεις, ίδιες στη σελίδα και στο FAQPage. Γραμμένες όπως τις ψάχνει ο κόσμος. */
export function faq(): FaqItem[] {
  return [
    {
      q: `Πότε ανοίγει το «${P3.name}»;`,
      a: spitiMou3Line(),
    },
    {
      q: 'Ποια είναι η ΚΥΑ για το Σπίτι μου 3;',
      a: `Η ΚΥΑ ${SPITI_MOU_3_KYA.number}, στο ΦΕΚ ${SPITI_MOU_3_KYA.fek}. Ορίζει για το «${P3.name}» την ηλικία, το εισόδημα, την αξία της κατοικίας και το ποσό του δανείου.`,
      link: { href: SPITI_MOU_3_KYA.url, label: 'Το κείμενο της ΚΥΑ στο ΦΕΚ' },
    },
    {
      q: `Ποιοι δικαιούνται το «${P3.name}»;`,
      a: `Όσοι συμπληρώνουν ${K.ageMin.value} έως ${K.ageMax.value} ετών έως 31/12 του έτους της αίτησης (για ζευγάρι αρκεί ο ένας), `
        + `με φορολογητέο εισόδημα από ${feWhole(K.incomeMin.value)} ως το όριο της οικογενειακής τους κατάστασης `
        + `και χωρίς κατάλληλη κατοικία. Το ακίνητο είναι πρώτη κατοικία έως ${feWhole(K.maxPropertyValue.value)} (${SPITI_MOU_3_KYA.label}, άρθρα 3 και 4).`,
    },
    {
      q: 'Πώς βγάζω τη βεβαίωση επιλεξιμότητας για το Σπίτι μου 3;',
      a: 'Από το gov.gr, με κωδικούς Taxisnet ή e-banking και κωδικό μίας χρήσης στο κινητό που έχεις δηλώσει στο Εθνικό Μητρώο Επικοινωνίας. '
        + `Η εφαρμογή λειτουργεί μόνο όσο γίνονται υπαγωγές· έως τις ${grDate(SPITI_MOU_3_OPENING.readOn)} η έναρξη δεν είχε ανακοινωθεί. `
        + `Η βεβαίωση δεν σημαίνει έγκριση δανείου. Για ζευγάρι χρειάζεται η συναίνεση του συζύγου (ΚΥΑ ${SPITI_MOU_3_CERTIFICATE.number}, άρθρα 1, 4, 6 και 8).`,
      link: { href: SPITI_MOU_3_CERTIFICATE.url, label: 'Η ΚΥΑ της βεβαίωσης στο ΦΕΚ' },
    },
    {
      q: `Πόσο δάνειο δίνει το «${P3.name}»;`,
      a: `Δίνει έως ${fpRate(K.maxLtvPct.value)} της αξίας του συμβολαίου, το πολύ ${feWhole(K.maxAmount.value)}, για ${K.minYears.value} έως ${K.maxYears.value} έτη (${K.maxAmount.ref}, ${K.maxYears.ref.replace('άρθρο 4 ', '')}). `
        + `Το ${share(K.programShare.value)} είναι από κεφάλαια του προγράμματος με επιτόκιο ${fpRate(K.programRatePct.value)} και το υπόλοιπο από την τράπεζα με το επιτόκιό της, `
        + 'που δεν έχει δημοσιευτεί ακόμη.',
    },
    {
      q: 'Τι γίνεται αν τελειώσουν τα χρήματα του προγράμματος;',
      a: `Οι αιτήσεις εγκρίνονται αυστηρά με τη σειρά που φτάνουν στην ΕΑΤ, ώσπου να τελειώσει το ${fn(K.budgetEur.value / 1e9)} δισ. ευρώ του προγράμματος. `
        + 'Οι υπόλοιπες μπαίνουν σε λίστα και προχωρούν αν ελευθερωθούν χρήματα (άρθρο 6 παρ. 9 και 10).',
    },
    {
      q: `Μπορεί να μπει άγαμος στο «${P3.name}»;`,
      a: `Ναι, με φορολογητέο εισόδημα ${feWhole(K.incomeMin.value)} έως ${feWhole(K.incomeSingle.value)} (${K.incomeSingle.ref}). `
        + 'Οι διαζευγμένοι χωρίς παιδιά μετρούν ως άγαμοι, με παιδιά ως μονογονεϊκή οικογένεια (άρθρο 5 παρ. 1 περ. δ΄).',
    },
    {
      q: 'Τι είναι η εκδήλωση ενδιαφέροντος στις τράπεζες;',
      a: `${spitiMou3InterestLine()} Η αίτηση υπαγωγής γίνεται σε μία μόνο τράπεζα, όταν ανακοινωθεί η έναρξη. `
        + 'Ως τότε μετρά η δόση που αντέχει το εισόδημα· τη δείχνει ο υπολογιστής.',
      link: { href: '/ypologismos-stegastikou-daneiou', label: 'Υπολογισμός δόσης στεγαστικού' },
    },
  ];
}
