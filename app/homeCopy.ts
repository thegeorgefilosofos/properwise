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
import { ASSISTANT_NAME_EN } from '@/lib/i18n/en/noa';
import { PLAN_COPY_EN, planCopy } from '@/lib/i18n/en/plans';
import { SECURITY_EN, FAQ_PRICE_Q_EN, TRUST_SHORT_EN, faqEn } from '@/lib/i18n/en/landing';
import { obligationTitleEn, DEADLINES_EN } from '@/lib/i18n/en/deadlines';
import { pricingFromLine, pricingFromLineEn } from '@/lib/legal/billingWords';
import { METHOD_PATH, METHOD_LABEL } from '@/app/thema/hubs';
import { DEMO_PROPERTY } from '@/lib/demo/sample';
import { HOME_HERO } from '@/lib/core/site';
import { CONFIDENCE_LABEL, type TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import type { Locale } from '@/lib/i18n/locale';
import {
  FAQ, FAQ_PRICE_Q, SECURITY, HOME_KICKER, HOME_CTA, HOME_STEPS, HOME_STEPS_OVER, HOME_STEPS_TITLE,
  HOME_PROOF, HOME_FAQ_TITLE, HOME_RECOMMENDED, HOME_CLOSE, HOME_ACCOUNTANT, TRUST_SHORT, freePlanLine,
} from './landingContent';

/**
 * Ο νόμος του ΕΝΦΙΑ, ως ετικέτα πηγής δίπλα στο ποσό. Είναι παραπομπή, όχι
 * ποσό: οι συντελεστές ζουν στο lib/billing/enfia.ts, που γράφει τον ίδιο νόμο
 * στην κεφαλίδα του (άρθρο 4 ν. 4223/2013).
 */
const ENFIA_LAW = { el: 'ν. 4223/2013', en: 'Law 4223/2013' } as const;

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
  steps: { over: string; title: string; id: string; items: readonly { t: string; d: string }[] };
  proof: { h: string; p: (rules: number) => string; link: readonly [string, string] };
  security: readonly { t: string; d: string; i: string }[];
  accountant: {
    over: string; h: string; p: string; more: readonly [string, string]; screen: string;
    title: string; sub: (year: number) => string; collected: string; expenses: string; tax: string; e2: string; copy: string; valid: string;
  };
  pricing: {
    title: string; from: (n: number) => string; more: readonly [string, string];
    plan: (id: PlanId) => { name: string; tagline: string };
    free: (noSub: string | null) => string; recommended: string; perMonth: string;
  };
  faq: { title: string; more: string; less: string; list: () => readonly { q: string; a: string }[]; priceQ: string };
  close: { h: string; p: string };
}

const EL: HomeCopy = {
  locale: 'el',
  skip: 'Μετάβαση στο περιεχόμενο',
  kicker: HOME_KICKER,
  h1: HOME_HERO.el.h1,
  lede: HOME_HERO.el.lede,
  cta: HOME_CTA,
  dashboard: 'Μετάβαση στον πίνακα',
  trust: TRUST_SHORT,
  // Χωρίς αριθμό: το σχέδιο δεν δείχνει ποτέ το σπίτι κάποιου (απόφαση ιδιοκτήτη, 10/12/2026).
  drawing: { kind: 'Αξονομετρικό', place: 'Οδός Υμηττού, Παγκράτι', figure: 'Αξονομετρικό σχέδιο πολυκατοικίας στο Παγκράτι, με το παράδειγμα ακινήτου, τον ΕΝΦΙΑ του και την επόμενη προθεσμία' },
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
  steps: { over: HOME_STEPS_OVER, title: HOME_STEPS_TITLE, id: 'pos-leitourgei', items: HOME_STEPS },
  proof: { h: HOME_PROOF.h, p: HOME_PROOF.p, link: [METHOD_PATH, METHOD_LABEL] },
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
  },
  faq: { title: HOME_FAQ_TITLE, more: 'Περισσότερες ερωτήσεις', less: 'Λιγότερες ερωτήσεις', list: () => FAQ, priceQ: FAQ_PRICE_Q },
  close: HOME_CLOSE,
};

const NOA = ASSISTANT_NAME_EN;

const EN: HomeCopy = {
  locale: 'en',
  skip: 'Skip to content',
  kicker: 'For property in Greece',
  h1: HOME_HERO.en.h1,
  lede: HOME_HERO.en.lede,
  cta: 'Start with the E9',
  dashboard: 'Go to dashboard',
  trust: TRUST_SHORT_EN,
  drawing: { kind: 'Axonometric', place: 'Ymittou Street, Pagkrati', figure: 'Axonometric drawing of an apartment block in Pagkrati, Athens, with the sample property, its ENFIA and the next deadline' },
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
    over: 'In three steps', title: 'How it works', id: 'how-it-works',
    items: [
      { t: 'Upload the E9', d: 'The PDF from myAADE or a photo of it. We identify every property it contains.' },
      { t: 'Calculate ENFIA', d: 'Per property, using the coefficients set by law. Every deadline goes into the calendar.' },
      { t: 'Get an alert before every deadline', d: 'The alert arrives by email. The accountant’s file is shared through one link.' },
    ],
  },
  proof: {
    h: 'The rules behind every figure',
    p: (rules) => `ENFIA, rental tax and deadlines come from ${rules} rules. Each one cites an official source.`,
    link: ['/en/guides/how-enfia-is-calculated', 'How ENFIA is calculated'],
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
    free: noSub => (noSub ? `${noSub}, no ${NOA}` : `Without ${NOA}`),
    recommended: 'Recommended',
    perMonth: '/month',
  },
  faq: { title: 'Frequently asked questions', more: 'More questions', less: 'Fewer questions', list: faqEn, priceQ: FAQ_PRICE_Q_EN },
  close: { h: 'Start with one property today.', p: 'One E9 is all it takes to calculate ENFIA for every property.' },
};

// ═══ ΟΙ ΑΛΛΑΓΕΣ ΓΡΑΜΜΗΣ ΠΕΦΤΟΥΝ ΣΤΟ ΝΟΗΜΑ (απόφαση ιδιοκτήτη, 10/12/2026) ═══
// Καμία γραμμή δεν τελειώνει σε άρθρο ή πρόθεση και κανένας αριθμός δεν χωρίζεται
// από τη μονάδα του: αμέσως μετά από αυτά μπαίνει αδιάσπαστο κενό. Οι τίτλοι
// ισορροπούν με `text-wrap: balance`, το σώμα με `pretty` (app/HomeStyles.tsx).
// ΔΥΟ ΕΝΤΑΣΕΙΣ. Η «δυνατή» (υπότιτλος, τίτλοι ενοτήτων, φαρδιές στήλες) κολλά και
// το «και» με τις δύο πλευρές του. Η «ελαφριά» (στενές στήλες: βήματα, εγγυήσεις,
// πακέτα) κολλά μόνο άρθρα και προθέσεις: μακριές αλυσίδες αδιάσπαστων λέξεων
// ξεχείλιζαν από στήλες 150 εικονοστοιχείων (e2e:landing, 360 και 768).
const LIGHT = {
  el: ['ο', 'η', 'το', 'οι', 'τα', 'τον', 'την', 'τη', 'του', 'της', 'των', 'τους', 'τις', 'σε', 'στο', 'στη', 'στην', 'στον', 'στα', 'στις', 'στους', 'με', 'για', 'από', 'ως', 'δεν', 'θα', 'να'],
  en: ['a', 'an', 'the', 'of', 'to', 'in', 'on', 'for', 'by', 'with'],
} as const;
const STRONG = {
  el: [...LIGHT.el, 'κάθε', 'ένα', 'μία', 'μια', 'ή', 'και'],
  en: [...LIGHT.en, 'and', 'or', 'your', 'every', 'each', 'no'],
} as const;
const shortRe = (l: Locale, strong: boolean) => new RegExp(`(^|[\\s\u00A0(«“])(${(strong ? STRONG : LIGHT)[l].join('|')}) `, 'giu');
/** Αδιάσπαστο κενό μετά από άρθρα, προθέσεις και αριθμούς. */
export function glue(text: string, locale: Locale, strong = true): string {
  const re = shortRe(locale, strong);
  // Δύο περάσματα: διαδοχικές μικρές λέξεις («και τα») μοιράζονται το ίδιο κενό.
  let t = text.replace(re, (_, a: string, w: string) => `${a}${w}\u00A0`).replace(re, (_, a: string, w: string) => `${a}${w}\u00A0`);
  t = t.replace(/(\d)\s(?=\S)/g, '$1\u00A0');
  // Το όνομα ενός εντύπου δεν σπάει: «Form E2», «Form E9».
  if (locale === 'en') t = t.replace(/\bForm (E\d)/g, 'Form\u00A0$1');
  // Ούτε πριν από το «και»: η γραμμή δεν αφήνει το «και» να ανοίγει την επόμενη.
  if (strong && locale === 'el') t = t.replace(/ (και|ή)(?=[\s\u00A0])/g, '\u00A0$1');
  return t;
}

/** Οι λέξεις της αρχικής στη γλώσσα της σελίδας. */
export const homeCopy = (locale: Locale): HomeCopy => (locale === 'en' ? EN : EL);
