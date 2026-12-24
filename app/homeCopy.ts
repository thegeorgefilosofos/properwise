// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΛΕΞΕΙΣ ΤΗΣ ΑΡΧΙΚΗΣ, ΣΕ ΔΥΟ ΓΛΩΣΣΕΣ, ΜΕ ΕΝΑ ΣΧΗΜΑ (αρχική C, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η ελληνική (/) και η αγγλική (/en) αρχική είναι ΤΟ ΙΔΙΟ component
// (app/HomeLanding.tsx): ίδιες ενότητες, ίδια σειρά, ίδιο σχέδιο, ίδιο πάνελ.
// Αλλάζει μόνο αυτό το αντικείμενο. Ο τύπος `HomeCopy` κάνει αδύνατο να λείπει
// μια λέξη από τη μία γλώσσα: το tsc κοκκινίζει.
//
// ΚΑΝΕΝΑ ΠΟΣΟ ΕΔΩ. Ο ΕΝΦΙΑ, οι προθεσμίες, τα ενοίκια, οι τιμές και τα όρια
// έρχονται ως ορίσματα από τον κώδικα (lib/demo/sample.ts, lib/billing/**,
// lib/tax/greekTaxCalendar.ts). Οι δηλώσεις για δοκιμή, κάρτα και χρέωση
// ζουν στο lib/legal/billingWords.ts και φτάνουν εδώ ως ορίσματα.
// ═══════════════════════════════════════════════════════════════════════════
import { PLANS, type PlanId } from '@/lib/billing/plans';
import { ACCOUNTANT_LINK_DAYS } from '@/lib/data/accountantLink';
import { PLAN_COPY_EN, planCopy } from '@/lib/i18n/en/plans';
import { SECURITY_EN, FAQ_PRICE_Q_EN, faqEn } from '@/lib/i18n/en/landing';
import { obligationTitleEn, DEADLINES_EN } from '@/lib/i18n/en/deadlines';
import { pricingFromLine, pricingFromLineEn, PRICE_FROM, PRICE_FROM_EN } from '@/lib/legal/billingWords';
import { METHOD_PATH, METHOD_LABEL } from '@/app/thema/hubs';
import { DEMO_PROPERTY } from '@/lib/demo/sample';
import { HOME_HERO } from '@/lib/core/site';
import { startFreeCta, signupCtaEn } from '@/lib/billing/trialOffer';
import { CONFIDENCE_LABEL, type TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import type { Locale } from '@/lib/i18n/locale';
import { REMINDER_WORDS } from '@/lib/home/stepFigures';
import { ENFIA_EN } from '@/lib/i18n/en/tools/enfia';
import { HOW_ID } from './homeAnchors';
import { TRUST_LINE } from './trustLine';
import { ENFIA_LAW, nb, HOME_DEMO_WORDS } from './homeDemoWords';
import {
  FAQ, FAQ_PRICE_Q, SECURITY, HOME_KICKER, HOME_STEPS, HOME_STEPS_OVER, HOME_STEPS_TITLE,
  HOME_PROOF, HOME_STEP_ART, HOME_FAQ_TITLE, HOME_RECOMMENDED, HOME_CLOSE, HOME_ACCOUNTANT, TRUST_SHORT, freePlanLine,
} from './landingContent';

// Ο νόμος του ΕΝΦΙΑ και οι λέξεις της κάρτας του: app/homeDemoWords.ts.

/** Ο νόμος της κλίμακας των ενοικίων, ως παραπομπή: ο ίδιος με τη γραμμή «Κλίμακα …»
 *  του /ypologismos-forou-enoikion. Οι συντελεστές ζουν στο lib/billing/greekTax.ts. */
const RENT_SCALE_LAW = { el: 'ν. 5246/2025', en: 'Law 5246/2025' } as const;

const ordEn = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;

export interface HomeCopy {
  locale: Locale;
  skip: string;
  kicker: string;
  /** Ο μεγάλος τίτλος, σε δύο γραμμές (HOME_HERO, lib/core/site.ts). */
  h1: readonly [string, string];
  /** Τρία κομμάτια νοήματος: 1+2 η πρώτη πρόταση, 3 η δεύτερη (HOME_HERO). */
  lede: readonly [string, string, string];
  /** Η γραμμή εμπιστοσύνης σε δύο προτάσεις: στο στενό κινητό μία ανά γραμμή. */
  cta: string;
  dashboard: string;
  /** Η γραμμή εμπιστοσύνης κάτω από το κουμπί και στο κλείσιμο, σε δύο προτάσεις. */
  trust: readonly [string, string];
  drawing: { kind: string; place: string; figure: string };
  property: { name: string; facts: string; factsShort: string };
  enfia: (year: number) => string;
  /** Οι ετικέτες πηγής: του ΕΝΦΙΑ (Ε9 και νόμος), του ενοικίου (η δήλωση μίσθωσης)
   *  και της προθεσμίας (πόσο βέβαιη είναι η ημερομηνία, lib/tax/greekTaxCalendar.ts). */
  chips: { e9: string; law: string; lease: string; confidence: (o: TaxObligation) => string };
  next: string;
  deadlineTitle: (o: TaxObligation) => string;
  inDays: (d: number) => string;
  panel: {
    over: string; title: string; figure: string;
    nav: readonly [string, string, string, string, string];
    props: string; others: readonly string[]; crumb: string; search: string;
    tabs: readonly [string, string, string, string];
    how: string; basic: string; reduction: (pct: string) => string; annual: string;
    rent: string; perMonth: string; collected: (year: number) => string;
    months: readonly string[]; decIn: (date: string) => string; later: string;
  };
  steps: {
    over: string; title: string; id: string; items: readonly { t: string; d: string }[];
    /** Οι λέξεις μέσα στις μικρογραφίες (app/HomeSteps.tsx): η κεφαλίδα και οι
     *  στήλες του Ε9, η ετικέτα του νέου ακινήτου και οι λέξεις του email. */
    art: {
      e9: string; cols: readonly [string, string, string, string, string]; added: string;
      /** Οι ετικέτες της ανάλυσης του ΕΝΦΙΑ, ίδιες με του υπολογιστή. */
      rows: { sqm: string; zoneTax: string; floor: string; age: string; reduction: string };
      mail: { subject: string; eyebrow: string; cat: string; paid: string; cta: string; noAmount: string; footer: string };
    };
  };
  proof: { h: string; p: (rules: number) => string; link: readonly [string, string]; trust: readonly [string, string] };
  /** Η προδιαγραφή ασφάλειας: ετικέτα και γεγονός, χωρίς εικονίδια. */
  security: readonly { k: string; v: string }[];
  accountant: {
    over: string; h: string; p: string; more: readonly [string, string]; screen: string;
    title: string; sub: (year: number) => string; collected: string; expenses: string; tax: string; e2: string; copy: string; valid: string;
  };
  pricing: {
    title: string; from: (n: number) => string; more: readonly [string, string];
    plan: (id: PlanId) => { name: string; tagline: string };
    free: (noSub: string | null) => string; recommended: string; perMonth: string;
    /** Η λέξη πριν από την τιμή εκκίνησης κάθε πληρωμένου πακέτου (A4). */
    priceFrom: string;
  };
  faq: { title: string; more: string; less: string; list: () => readonly { q: string; a: string }[]; priceQ: string };
  close: { h: string; p: (n: number) => string; link: readonly [string, string] };
  /**
   * Η ΠΡΩΤΗ ΜΑΤΙΑ ΣΤΟ HERO (app/HeroFirstLook.tsx, 23/12/2026): ένα πεδίο (το
   * μηνιαίο ενοίκιο) και τρεις απαντήσεις για το σπίτι του επισκέπτη. Ποσά,
   * ημερομηνίες και πλήθη έρχονται από τη μηχανή (lib/home/firstLook.ts).
   */
  first: {
    /** Ο υπότιτλος του hero όταν η κάρτα είναι εκεί: λέει τι κάνεις τώρα (ίδιο σχήμα με το `lede`). */
    lede: readonly [string, string, string];
    label: string; unit: string; placeholder: string;
    tax: (year: number) => string; taxEmpty: string;
    next: string;
    folder: string; folderOf: (done: number, total: number) => string;
    /** Τι μένει από τον ιδιοκτήτη για τη δήλωση, από το πλήθος του μετρητή. */
    folderNote: (yours: number) => string;
    cta: string; e9: string; note: string;
    /** Η περίληψη για τον αναγνώστη οθόνης, μετά την πληκτρολόγηση. */
    live: (tax: string, next: string, folder: string) => string;
  };
  /** Ο ζωντανός υπολογισμός του hero (app/HomeDemo.tsx). Τα ποσά και οι συντελεστές
   *  μπαίνουν ως ορίσματα από τον κώδικα· εδώ μόνο λέξεις και παραπομπές νόμου. */
  demo: {
    /** Η ενότητα: ετικέτα, τίτλος και μία γραμμή. */
    over: string; h: string; p: string;
    /** Η ετικέτα της κάρτας, δίπλα στο «Παράδειγμα». */
    card: string; example: string; reset: string;
    fields: { tm: readonly [string, string]; zoni: readonly [string, string]; enoikio: readonly [string, string] };
    enfia: (year: number) => string; enfiaSrc: (floor: string, age: string) => string;
    tax: (year: number) => string; taxSrc: (scale: string, deduction: string) => string;
    net: string; netSrc: readonly [string, string]; empty: string; note: string;
    live: readonly [string, string, string];
  };
}

const EL: HomeCopy = {
  locale: 'el',
  skip: 'Μετάβαση στο περιεχόμενο',
  kicker: HOME_KICKER,
  h1: HOME_HERO.el.h1,
  lede: HOME_HERO.el.lede,
  cta: startFreeCta(),
  dashboard: 'Μετάβαση στον πίνακα',
  trust: TRUST_SHORT,
  // Χωρίς αριθμό: το σχέδιο δεν δείχνει ποτέ το σπίτι κάποιου (απόφαση ιδιοκτήτη, 10/12/2026).
  drawing: { kind: 'Αξονομετρικό', place: 'Οδός Υμηττού, Παγκράτι', figure: 'Αξονομετρικό σχέδιο πολυκατοικίας στο Παγκράτι' },
  property: {
    name: DEMO_PROPERTY.name,
    facts: `${DEMO_PROPERTY.sqm} τ.μ. · ${DEMO_PROPERTY.floor}ος όροφος · κτίριο του ${DEMO_PROPERTY.yearBuilt}`,
    factsShort: `${DEMO_PROPERTY.sqm} τ.μ. · ${DEMO_PROPERTY.floor}ος όροφος`,
  },
  enfia: y => `ΕΝΦΙΑ ${y}`,
  chips: { e9: 'Από το Ε9', law: ENFIA_LAW.el, lease: AADE_DESTINATIONS.lease.label, confidence: o => CONFIDENCE_LABEL[o.confidence] },
  next: 'Επόμενη προθεσμία',
  deadlineTitle: o => o.title,
  inDays: d => (d === 0 ? 'σήμερα' : d === 1 ? 'αύριο' : `σε ${d} ημέρες`),
  panel: {
    over: 'Η εφαρμογή',
    title: 'Όλο το ακίνητο σε μία οθόνη',
    figure: 'Η οθόνη του ακινήτου στην εφαρμογή: ο ΕΝΦΙΑ με την πηγή και τον υπολογισμό του, οι επόμενες προθεσμίες και το ενοίκιο ανά μήνα',
    nav: ['Σήμερα', 'Ακίνητα', 'Προθεσμίες', 'Ενοίκια', 'Έγγραφα'],
    props: 'Ακίνητα',
    others: ['Μεζονέτα, Χαλάνδρι', 'Γκαρσονιέρα, Κουκάκι', 'Κατάστημα, Πειραιάς', 'Γραφείο, Αμπελόκηποι'],
    crumb: 'Ακίνητα',
    search: 'Αναζήτηση',
    tabs: ['Επισκόπηση', 'Φόροι', 'Μίσθωση', 'Έγγραφα'],
    how: 'Πώς υπολογίζεται',
    basic: 'Κύριος φόρος',
    reduction: p => `Μείωση ${p}`,
    annual: 'Ετήσιος ΕΝΦΙΑ',
    rent: 'Ενοίκιο',
    perMonth: '/μήνα',
    collected: y => `Εισπράξεις ${y}`,
    months: ['Ι', 'Φ', 'Μ', 'Α', 'Μ', 'Ι', 'Ι', 'Α', 'Σ', 'Ο', 'Ν', 'Δ'],
    decIn: d => `Δεκ.: εισπράχθηκε ${d}`,
    later: 'Μετά',
  },
  steps: {
    over: HOME_STEPS_OVER, title: HOME_STEPS_TITLE, id: HOW_ID.el, items: HOME_STEPS,
    art: { e9: HOME_STEP_ART.e9, cols: HOME_STEP_ART.cols, added: HOME_STEP_ART.added, rows: HOME_STEP_ART.rows, mail: REMINDER_WORDS.el },
  },
  proof: { h: HOME_PROOF.h, p: HOME_PROOF.p, link: [METHOD_PATH, METHOD_LABEL], trust: HOME_PROOF.trust },
  security: SECURITY,
  accountant: {
    ...HOME_ACCOUNTANT,
    title: 'Φάκελος λογιστή',
    sub: y => `Εισοδήματα του ${y}`,
    collected: 'Ενοίκια που εισπράχθηκαν',
    expenses: 'Δαπάνες',
    tax: 'Ενδεικτικός φόρος',
    e2: 'Ε2 ανά ακίνητο',
    copy: 'Αντιγραφή συνδέσμου',
    valid: `Ισχύει ${ACCOUNTANT_LINK_DAYS} ημέρες · ανακαλείται οποτεδήποτε`,
  },
  pricing: {
    title: PLANS.free.tagline,
    from: pricingFromLine,
    more: ['/paketa', 'Τι περιλαμβάνει κάθε πακέτο'],
    plan: id => planCopy('el', id),
    free: freePlanLine,
    recommended: HOME_RECOMMENDED,
    perMonth: '/μήνα',
    priceFrom: PRICE_FROM,
  },
  faq: { title: HOME_FAQ_TITLE, more: 'Περισσότερες ερωτήσεις', less: 'Λιγότερες ερωτήσεις', list: () => FAQ, priceQ: FAQ_PRICE_Q },
  close: HOME_CLOSE,
  first: {
    lede: ['Γράψε το ενοίκιό σου και δες αμέσως', 'τον φόρο, την προθεσμία και τον φάκελο.', 'Δίπλα σε κάθε ποσό, η πηγή του.'],
    label: 'Πόσο ενοίκιο παίρνεις τον μήνα;',
    unit: '€ τον μήνα',
    placeholder: 'π.χ. 600',
    tax: y => `Φόρος ενοικίων ${y}`,
    taxEmpty: 'Γράψε το ενοίκιο',
    next: 'Επόμενη προθεσμία',
    folder: 'Φάκελος για τον λογιστή',
    folderOf: (d, t) => `${d} από ${t}`,
    folderNote: n => (n === 0 ? 'Από εσένα δεν λείπει τίποτα για τη δήλωση.'
      : n === 1 ? 'Η δήλωση θέλει ακόμη ένα στοιχείο από εσένα, μία φορά.'
      : `Η δήλωση θέλει ακόμη ${n} στοιχεία από εσένα, μία φορά.`),
    cta: 'Αποθήκευσέ το και στείλ’ το στον λογιστή',
    e9: 'Έχεις το Ε9; Ξεκίνα από εκεί',
    note: 'Ενδεικτικά, για 12 μήνες με είσπραξη μέσω τράπεζας. Υπολογίζεται στη συσκευή σου.',
    live: (tax, next, folder) => `Φόρος ενοικίων ${tax}. Επόμενη προθεσμία ${next}. Φάκελος για τον λογιστή: ${folder} έτοιμα.`,
  },
  demo: {
    over: 'Χωρίς λογαριασμό',
    h: 'Δοκίμασε με το δικό\u00A0σου ακίνητο',
    p: 'Γράψε τρία στοιχεία και δες ΕΝΦΙΑ, φόρο ενοικίων και καθαρά, το καθένα με την πηγή του.',
    card: 'Το ακίνητό σου',
    ...HOME_DEMO_WORDS.el,
    reset: 'Επαναφορά',
    tax: y => `Φόρος ενοικίων ${y}`,
    taxSrc: (scale, ded) => `Κλίμακα ${scale}, έκπτωση\u00A0${ded} ·\u00A0${nb(RENT_SCALE_LAW.el)}`,
    net: 'Καθαρά τον χρόνο',
    netSrc: ['Ενοίκια ', ' πλην φόρου και ΕΝΦΙΑ'],
    empty: 'Γράψε τετραγωνικά και τιμή ζώνης',
    note: 'Κάθε ποσό είναι εκτίμηση με την πηγή του. Ισχύει πάντα το εκκαθαριστικό της ΑΑΔΕ.',
    live: ['ΕΝΦΙΑ', 'φόρος ενοικίων', 'καθαρά'],
  },
};


const EN: HomeCopy = {
  locale: 'en',
  skip: 'Skip to content',
  kicker: 'For property in Greece',
  h1: HOME_HERO.en.h1,
  lede: HOME_HERO.en.lede,
  cta: signupCtaEn(),
  dashboard: 'Go to dashboard',
  trust: TRUST_LINE.en,
  drawing: { kind: 'Axonometric', place: 'Ymittou Street, Pagkrati', figure: 'Axonometric drawing of an apartment block in Pagkrati, Athens' },
  property: {
    name: 'Apartment, Pagkrati',
    facts: `${DEMO_PROPERTY.sqm} m² · ${ordEn(DEMO_PROPERTY.floor)} floor · built ${DEMO_PROPERTY.yearBuilt}`,
    factsShort: `${DEMO_PROPERTY.sqm} m² · ${ordEn(DEMO_PROPERTY.floor)} floor`,
  },
  enfia: y => `ENFIA ${y}`,
  chips: { e9: 'From the E9', law: ENFIA_LAW.en, lease: 'Lease declaration', confidence: o => DEADLINES_EN.confidence[o.confidence] },
  next: 'Next deadline',
  deadlineTitle: obligationTitleEn,
  inDays: d => (d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`),
  panel: {
    over: 'The app',
    title: 'The whole property on one screen',
    figure: 'The property screen in the app: ENFIA with its source and calculation, the next deadlines and the rent for each month',
    nav: ['Today', 'Properties', 'Deadlines', 'Rent', 'Documents'],
    props: 'Properties',
    others: ['Maisonette, Chalandri', 'Studio, Koukaki', 'Shop, Piraeus', 'Office, Ampelokipoi'],
    crumb: 'Properties',
    search: 'Search',
    tabs: ['Overview', 'Taxes', 'Lease', 'Documents'],
    how: 'How it’s calculated',
    basic: 'Main tax',
    reduction: p => `Reduction ${p}`,
    annual: 'Annual ENFIA',
    rent: 'Rent',
    perMonth: '/month',
    collected: y => `Collected in ${y}`,
    months: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
    decIn: d => `December: received ${d}`,
    later: 'After that',
  },
  steps: {
    over: 'In three steps', title: 'How it works', id: HOW_ID.en,
    items: [
      { t: 'Add your properties', d: 'Your E9 from myAADE becomes a property. The PDF is read on your device.' },
      { t: 'Calculate ENFIA', d: 'Per property, using the coefficients set by law, with the source alongside.' },
      { t: 'Get an alert before every deadline', d: 'The email arrives seven days before, with an “I paid” that closes the deadline.' },
    ],
    art: {
      e9: 'E9 · Table 1', cols: ['Postcode', 'Street', 'Fl.', 'm²', 'Built'], added: 'New property',
      rows: { sqm: ENFIA_EN.sqm, zoneTax: ENFIA_EN.zoneTax, floor: ENFIA_EN.floorCoef, age: ENFIA_EN.ageCoef, reduction: 'Automatic reduction' },
      mail: REMINDER_WORDS.en,
    },
  },
  proof: {
    h: 'Rules and security',
    p: (rules) => `ENFIA, rental tax and deadlines come from ${rules} rules. Each one cites an official source.`,
    link: ['/en/guides/how-enfia-is-calculated', 'How ENFIA is calculated'],
    trust: ['/trust', 'Where your data is kept'],
  },
  security: SECURITY_EN.items,
  accountant: {
    over: 'Accountant',
    h: 'The accountant’s file, in one link',
    p: `The accountant sees rent, expenses and Form E2 for each property, with no account required. The link is valid for ${ACCOUNTANT_LINK_DAYS} days and can be revoked at any time.`,
    more: ['/en/for-accountants', 'What the accountant sees'],
    screen: 'The accountant’s file: rent, expenses and indicative tax for the year',
    title: 'Accountant’s file',
    sub: y => `Income for ${y}`,
    collected: 'Rent collected',
    expenses: 'Expenses',
    tax: 'Indicative tax',
    e2: 'E2 by property',
    copy: 'Copy link',
    valid: `Valid for ${ACCOUNTANT_LINK_DAYS} days · revocable at any time`,
  },
  pricing: {
    title: PLAN_COPY_EN.free.tagline,
    from: pricingFromLineEn,
    more: ['/en/pricing', 'What each plan includes'],
    plan: id => planCopy('en', id),
    free: () => 'Every tax tool',
    recommended: 'Recommended',
    perMonth: '/month',
    priceFrom: PRICE_FROM_EN,
  },
  faq: { title: 'Frequently asked questions', more: 'More questions', less: 'Fewer questions', list: faqEn, priceQ: FAQ_PRICE_Q_EN },
  close: { h: 'Calculators, no account needed', p: n => `${n} calculators that use the app’s own rules, with no sign-up.`, link: ['/en/tools', 'All calculators'] },
  first: {
    lede: ['Enter your rent and see right away', 'the tax, the next deadline and your file.', 'Next to every figure, its source.'],
    label: 'How much rent do you get a month?',
    unit: '€ a month',
    placeholder: 'e.g. 600',
    tax: y => `Rental income tax ${y}`,
    taxEmpty: 'Enter your rent',
    next: 'Next deadline',
    folder: 'File for your accountant',
    folderOf: (d, t) => `${d} of ${t}`,
    folderNote: n => (n === 0 ? 'Nothing more is needed from you for the return.'
      : n === 1 ? 'The return needs one more item from you, once.'
      : `The return needs ${n} more items from you, once.`),
    cta: 'Save it and send it to your accountant',
    e9: 'Have your E9? Start from it',
    note: 'Indicative, for 12 months collected by bank transfer. Worked out on your device.',
    live: (tax, next, folder) => `Rental income tax ${tax}. Next deadline ${next}. File for your accountant: ${folder} ready.`,
  },
  demo: {
    over: 'No account needed',
    h: 'Try it on your own property',
    p: 'Enter three figures and see ENFIA, rental income tax and net income, each with its source.',
    card: 'Your property',
    ...HOME_DEMO_WORDS.en,
    reset: 'Reset',
    tax: y => `Rental income tax ${y}`,
    taxSrc: (scale, ded) => `Scale ${scale}, ${ded}\u00A0deduction ·\u00A0${nb(RENT_SCALE_LAW.en)}`,
    net: 'Net per year',
    netSrc: ['Rent ', ' less tax and ENFIA'],
    empty: 'Enter size and zone price',
    note: 'Every amount is an estimate with its source. The AADE tax notice always prevails.',
    live: ['ENFIA', 'rental income tax', 'net'],
  },
};

// Οι αλλαγές γραμμής στο νόημα ζουν στο app/glue.ts, κοινές για κάθε δημόσια σελίδα.
export { glue } from './glue';

/** Οι λέξεις της αρχικής στη γλώσσα της σελίδας. */
export const homeCopy = (locale: Locale): HomeCopy => (locale === 'en' ? EN : EL);
