// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΟΜΒΟΣ ΓΙΑ ΙΔΙΟΚΤΗΤΕΣ ΠΟΥ ΖΟΥΝ ΕΚΤΟΣ ΕΛΛΑΔΑΣ (20/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (docs/marketing/orato-pantou.md, πυλώνας «διεθνές κοινό»). Ο
// ομογενής και ο ξένος ιδιοκτήτης ρωτούν το ίδιο πράγμα με άλλα λόγια: «τι
// πληρώνω και τι δηλώνω για το σπίτι στην Ελλάδα, ενώ ζω αλλού». Καμία σελίδα
// δεν απαντούσε ως σύνολο· οι απαντήσεις ήταν σκόρπιες σε έντεκα οδηγούς και
// δέκα υπολογιστές. Εδώ μπαίνουν σε μία σειρά: ΕΝΦΙΑ, ενοίκια, βραχυχρόνια,
// αγορά και η χρονιά του ιδιοκτήτη με ημερομηνίες.
//
// ΔΥΟ ΓΛΩΣΣΕΣ, ΕΝΑ COMPONENT. Η αγγλική για τον ξένο ιδιοκτήτη και τη
// δεύτερη γενιά, η ελληνική για τον ομογενή που ψάχνει στα ελληνικά. Ίδια
// δομή, ίδιοι αριθμοί, ίδιες πηγές· αλλάζει μόνο το κείμενο του `COPY`.
//
// ΤΙ ΔΕΝ ΛΕΕΙ, ΕΠΙΤΗΔΕΣ. Φορολογική κατοικία, φορολογικός εκπρόσωπος και
// συμβάσεις αποφυγής διπλής φορολογίας εξαρτώνται από τη χώρα του καθενός.
// Η σελίδα το λέει και στέλνει στις σελίδες της ΑΑΔΕ για κατοίκους εξωτερικού
// και στον λογιστή· κανένας κανόνας χώρας δεν γράφεται χωρίς πηγή.
//
// ΑΡΙΘΜΟΙ ΚΑΙ ΗΜΕΡΟΜΗΝΙΕΣ ΜΟΝΟ ΑΠΟ ΤΗ ΜΗΧΑΝΗ: δόσεις του ΕΝΦΙΑ από το
// lib/tools/enfiaSchedule.ts, κλίμακα και τράπεζα από το lib/billing/greekTax.ts,
// τεκμαρτή έκπτωση από το lib/billing/presumptive.ts, προθεσμίες από το
// lib/tax/greekTaxCalendar.ts, διαδρομή στο myAADE από το lib/tax/aade.ts.
// Κάρτες από τους καταλόγους (PUBLIC_TOOLS, οδηγοί): καμία δεύτερη λίστα.
// ═══════════════════════════════════════════════════════════════════════════
import type { CSSProperties } from 'react';
import { T } from '@/components/tokens';
import { siteUrl, SITE, PRODUCT_NAME } from '@/lib/core/site';
import { fpRate, grDate, grDateOf } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import { enPathFor } from '@/lib/i18n/paths';
import { longDateEn, monthNameEn } from '@/lib/i18n/en/dates';
import { enToolLabel, enToolDesc } from '@/lib/i18n/en/tools';
import { enGuides } from '@/lib/i18n/en/guides';
import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { ENFIA_INSTALMENTS } from '@/lib/tools/enfiaSchedule';
import { greekPropertyTaxObligations, type TaxObligation, type TaxObligationKind } from '@/lib/tax/greekTaxCalendar';
import { AADE_DESTINATIONS, AADE_NON_RESIDENTS_ENFIA, MYAADE, MYPROPERTY } from '@/lib/tax/aade';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { organizationNode, ORG_REF } from '@/lib/seo/organization';
import { PublicHeader, PublicFooter, JsonLd, ToolCta, WRAP, WRAP_PAD } from '../PublicChrome';
import { TRUST_LINE } from '../trustLine';
import { guideAt } from '../odigos/guides';
import { Crumbs, Section, TwoCol, FactCard, LinkBox, CardGrid, FaqGrid, type CardItem, type FaqItem } from '../thema/parts';
import { METHOD_PATH } from '../thema/hubs';
import { ABROAD_PATH, ABROAD_EN_PATH, ABROAD_LABEL, ABROAD_LABEL_EN } from './path';

export type Locale = 'el' | 'en';

// ── ΟΙ ΕΠΙΣΗΜΕΣ ΠΗΓΕΣ ──────────────────────────────────────────────────────────
// Οι ίδιες που παραθέτουν τα σχόλια του lib/tools/enfiaSchedule.ts και του
// lib/tax/greekTaxCalendar.ts. Η σελίδα της ΑΑΔΕ για κατοίκους εξωτερικού
// (`AADE_NON_RESIDENTS_ENFIA`, lib/tax/aade.ts) είναι η αφετηρία για ό,τι
// εξαρτάται από τη χώρα του καθενός.
const GOV_ENFIA = 'https://www.gov.gr/en/sdg/residence/purchasing-and-selling-of-immovable-property/taxation-for-possession-of-real-estate-property/uniform-real-estate-property-tax-enfia';

// ── ΟΙ ΑΡΙΘΜΟΙ, ΑΠΟ ΤΗ ΜΗΧΑΝΗ ──────────────────────────────────────────────────
const RATES = RENTAL_TAX_BRACKETS_2026.map(b => fpRate(b.rate * 100));
const RATE_LOW = RATES[0];
const RATE_TOP = RATES[RATES.length - 1];
const SCALE = RATES.join(' / ');
const DEDUCTION = fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const ENFIA_STEPS = AADE_DESTINATIONS.enfia.steps;
const ENFIA_PATH_TEXT = ENFIA_STEPS.slice(0, -1).map(s => `«${s}»`).join(' › ');
const ENFIA_PATH_TEXT_EN = ENFIA_STEPS.slice(0, -1).map(s => `“${s}”`).join(' › ');

// ── Η ΧΡΟΝΙΑ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ──────────────────────────────────────────────────────
/** Τα είδη που αφορούν κάθε ιδιοκτήτη, όχι μόνο τη βραχυχρόνια μίσθωση. */
const YEAR_KINDS: readonly TaxObligationKind[] = ['e9', 'enfia-issue', 'enfia-first', 'income-autofile', 'income-decl', 'enfia-last'];
const ROWS_SHOWN = 6;
/** Οι άγκυρες των ενοτήτων, με τη σειρά του `tocItems`. */
const TOC_IDS = ['enfia', 'rent', 'str', 'buy', 'year', 'country'] as const;

/** Οι επόμενες προθεσμίες από σήμερα, από το ίδιο ημερολόγιο με τις υπενθυμίσεις της εφαρμογής. */
function upcoming(today: string): (TaxObligation & { year: number })[] {
  const y = Number(today.slice(0, 4));
  return [y - 1, y, y + 1]
    .flatMap(year => greekPropertyTaxObligations(year, 'owner').map(o => ({ ...o, year })))
    .filter(o => YEAR_KINDS.includes(o.kind) && o.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || YEAR_KINDS.indexOf(a.kind) - YEAR_KINDS.indexOf(b.kind))
    .slice(0, ROWS_SHOWN);
}

const KIND_LABEL: Record<Locale, (kind: TaxObligationKind, year: number) => string> = {
  en: (kind, year) => ({
    'e9': 'Form E9: report any change to your properties',
    'enfia-issue': `ENFIA ${year}: the assessment is issued on myAADE`,
    'enfia-first': `ENFIA ${year}: first installment, or the full amount`,
    'income-autofile': 'Check the pre-filled tax return before it is filed automatically',
    'income-decl': 'Income tax return, with rent on form E2',
    'enfia-last': `ENFIA ${year}: last installment`,
  } as Partial<Record<TaxObligationKind, string>>)[kind] ?? '',
  el: (kind, year) => ({
    'e9': 'Ε9: δήλωση κάθε μεταβολής στα ακίνητα',
    'enfia-issue': `ΕΝΦΙΑ ${year}: το εκκαθαριστικό αναρτάται στο myAADE`,
    'enfia-first': `ΕΝΦΙΑ ${year}: πρώτη δόση ή εφάπαξ πληρωμή`,
    'income-autofile': 'Έλεγχος της προσυμπληρωμένης δήλωσης πριν υποβληθεί αυτόματα',
    'income-decl': 'Δήλωση εισοδήματος, με τα ενοίκια στο Ε2',
    'enfia-last': `ΕΝΦΙΑ ${year}: τελευταία δόση`,
  } as Partial<Record<TaxObligationKind, string>>)[kind] ?? '',
};

// ── ΟΙ ΚΑΡΤΕΣ ΑΠΟ ΤΟΥΣ ΚΑΤΑΛΟΓΟΥΣ ──────────────────────────────────────────────
/** Οι ομάδες, με τις ελληνικές διαδρομές· η αγγλική βγαίνει από το PAGE_PAIRS. */
const GROUPS = {
  enfia: ['/odigos/pos-ypologizetai-o-enfia', '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko', '/ypologismos-enfia'],
  rent: ['/odigos/forologia-enoikion-2026', '/odigos/enoikio-meso-trapezas', '/ypologismos-forou-enoikion', '/symplirosi-e2'],
  str: ['/odigos/airbnb-takk-2026', '/odigos/vraxyxronia-ama-prodiagrafes-2026', '/vraxyxronia-i-makroxronia'],
  buy: ['/exoda-agoras-akinitou', '/odigos/kathari-apodosi-akinitou', '/kathari-apodosi', '/odigos/ekptosi-forou-anakainisis'],
} as const;

const EN_GUIDE = new Map(enGuides().map(g => [g.el, g]));

function card(el: string, locale: Locale): CardItem {
  const isGuide = el.startsWith('/odigos/');
  if (locale === 'en') {
    const href = enPathFor(el);
    if (!href) throw new Error(`Χωρίς αγγλική σελίδα: ${el}`);
    const g = EN_GUIDE.get(el);
    return isGuide && g
      ? { href, title: g.title, desc: g.desc, kind: 'guide', cta: 'Read the guide' }
      : { href, title: enToolLabel(el), desc: enToolDesc(el), kind: 'tool', cta: 'Open the calculator' };
  }
  if (isGuide) {
    const g = guideAt(el);
    return { href: el, title: g.title, desc: g.desc, kind: 'guide', cta: 'Διάβασε τον οδηγό' };
  }
  const t = PUBLIC_TOOLS.find(x => x.href === el);
  if (!t) throw new Error(`Άγνωστο εργαλείο: ${el}`);
  return { href: el, title: t.label, desc: t.desc, kind: 'tool', cta: 'Άνοιξε τον υπολογισμό' };
}

const cards = (group: keyof typeof GROUPS, locale: Locale) => GROUPS[group].map(el => card(el, locale));

/** Η αγγλική ή η ελληνική διαδρομή μιας σελίδας του ιστότοπου. */
const pathIn = (el: string, locale: Locale) => (locale === 'en' ? enPathFor(el) ?? el : el);

// ── ΤΑ ΚΕΙΜΕΝΑ ──────────────────────────────────────────────────────────────────
const BANK_EN = `${monthNameEn(FIRST_MONTH_BANK_RECEIPT)} ${FIRST_YEAR_BANK_RECEIPT}`;
const BANK_EL = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT);

export const COPY = {
  en: {
    title: 'Owning property in Greece from abroad: tax guide',
    h1: 'Owning property in Greece from abroad',
    desc: 'ENFIA, tax on Greek rent, holiday lets and the yearly deadlines for owners who live outside Greece, with the official AADE sources and calculators.',
    about: 'Owning and renting out property in Greece while living abroad: ENFIA, rental income tax, short-term lets and deadlines',
    crumbs: { home: { href: HOME_CRUMB_EN.path, label: HOME_CRUMB_EN.name }, label: 'Breadcrumb', guides: 'Guides', current: ABROAD_LABEL_EN },
    answer: `A home in Greece comes with two Greek taxes, wherever you live. ENFIA is a yearly tax on owning it, owed whether the property is let, empty or kept for the summer, and payable in up to ${ENFIA_INSTALMENTS} monthly installments. If you let it, the rent is taxed on its own scale, from ${RATE_LOW} to ${RATE_TOP}, after a standard deduction of ${DEDUCTION}. Both are handled on myAADE, AADE’s online tax portal.`,
    lede: 'This page puts the guides and calculators an owner abroad needs in one order: what you pay, what you file, when, and where to check what depends on your own country.',
    glance: 'At a glance',
    toc: 'On this page',
    tocItems: ['ENFIA', 'Rent and income tax', 'Holiday lets', 'Buying and renovating', 'The next deadlines', 'Your country of residence'],
    facts: [
      { k: 'ENFIA', v: `Yearly, up to ${ENFIA_INSTALMENTS} installments` },
      { k: `Rent tax scale (${FIRST_YEAR_NEW_BRACKETS} income)`, v: SCALE },
      { k: 'Standard deduction on rent', v: DEDUCTION },
      { k: 'Residential rent through a bank', v: `From ${BANK_EN}` },
      { k: 'Where you file and pay', v: 'myAADE' },
    ],
    glanceNote: 'Every figure comes from the same code as our calculators.',
    sources: 'Official sources',
    sourceLinks: [
      { href: AADE_NON_RESIDENTS_ENFIA, label: 'AADE: ENFIA for non-residents' },
      { href: GOV_ENFIA, label: 'gov.gr: ENFIA in English' },
      { href: MYAADE, label: 'myAADE, the tax portal' },
      { href: pathIn(METHOD_PATH, 'en'), label: 'How we calculate' },
    ],
    sections: {
      enfia: { over: '1. Owning', title: 'ENFIA, the yearly property tax', lede: `Owed every year on property in Greece, rented or not. It is worked out from the zone price, floor area, floor and age, and paid in up to ${ENFIA_INSTALMENTS} installments.` },
      rent: { over: '2. Letting long-term', title: 'Rent and Greek income tax', lede: `Rent from property in Greece is declared on form E2 with your Greek income tax return. From ${BANK_EN}, residential rent collected in cash loses the ${DEDUCTION} standard deduction.` },
      str: { over: '3. Holiday lets', title: 'Short-term lets and Airbnb', lede: 'A short-term let needs a registry number (AMA) before it is listed, and a resilience fee per night on top of income tax.' },
      buy: { over: '4. Buying and renovating', title: 'Buying costs, yield and renovation', lede: 'What a purchase costs beyond the price, what a let really yields after tax and ENFIA, and how renovation work can reduce Greek income tax.' },
    },
    year: { over: 'Your year as an owner', title: 'The next deadlines', lede: 'From the same tax calendar that sends reminders in the app. Dates marked as expected follow the pattern of past years until AADE announces them.' },
    yearCols: ['Date', 'What happens', 'Status'] as const,
    yearCaption: 'Upcoming deadlines for property owners in Greece',
    expected: 'Expected',
    confirmed: 'Confirmed',
    yearMore: [
      { href: pathIn('/odigos/forologikes-prothesmies-idioktiton', 'en'), label: 'The full tax calendar for owners' },
      { href: pathIn('/prothesmies', 'en'), label: 'All tax deadlines' },
    ],
    country: { over: 'What depends on you', title: 'Where your country of residence matters' },
    countryBody: [
      'ENFIA and the tax on Greek rent are Greek taxes and are owed in Greece. What changes from one owner to the next is everything around them: whether you are a Greek tax resident, whether you need a tax representative in Greece, and whether, and how, the same income is also declared where you live, under that country’s rules and any tax treaty it has with Greece.',
      'We don’t answer those questions for you, because the answer depends on your country and your situation. AADE’s pages for non-residents are the starting point, and a Greek accountant can confirm what applies to you.',
    ],
    countryLink: { href: AADE_NON_RESIDENTS_ENFIA, label: 'AADE’s pages for non-residents' },
    product: { over: `With ${PRODUCT_NAME}`, title: 'Your Greek property, managed from wherever you are' },
    productList: [
      'Every property in one place, with the app in English.',
      'ENFIA per property, rent, expenses and tenants, all year.',
      'An email before each deadline that concerns your properties.',
      'Form E2 in Excel for your accountant, one sheet per tax number.',
      'Your accountant sees only what you share, by link.',
    ],
    productNot: `${PRODUCT_NAME} does not connect to AADE and does not pay or file anything. Filing and payment stay on myAADE, done by you or your accountant.`,
    cta: { title: `Start with your first property on ${PRODUCT_NAME}`, body: 'Upload form E9 or the ENFIA assessment from myAADE and each property in it is picked up on its own.', href: withSignupEntry('/en/signup', 'guide') },
    faqOver: 'FAQ',
    faqTitle: 'What owners abroad ask',
    disclaimer: 'This page is a general guide. It is not tax advice or an official AADE assessment, and what applies to you depends on your country of residence. Confirm with AADE or a Greek accountant before you act.',
  },
  el: {
    title: 'Ακίνητο στην Ελλάδα από το εξωτερικό: ΕΝΦΙΑ, ενοίκια',
    h1: 'Ακίνητο στην Ελλάδα, ενώ ζεις στο εξωτερικό',
    desc: 'ΕΝΦΙΑ, φόρος ενοικίων, βραχυχρόνια μίσθωση και οι προθεσμίες της χρονιάς για όσους έχουν ακίνητο στην Ελλάδα και ζουν στο εξωτερικό, με τις επίσημες πηγές.',
    about: 'Ακίνητο στην Ελλάδα με ιδιοκτήτη που ζει στο εξωτερικό: ΕΝΦΙΑ, φόρος ενοικίων, βραχυχρόνια μίσθωση και προθεσμίες',
    crumbs: { home: { href: '/', label: 'Αρχική' }, label: 'Διαδρομή', guides: 'Οδηγοί', current: ABROAD_LABEL },
    answer: `Ένα σπίτι στην Ελλάδα έχει δύο ελληνικούς φόρους, όπου κι αν ζεις. Ο ΕΝΦΙΑ είναι φόρος ιδιοκτησίας: οφείλεται κάθε χρόνο είτε το ακίνητο είναι νοικιασμένο είτε κλειστό είτε για τις διακοπές και πληρώνεται σε έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις. Αν το νοικιάζεις, το ενοίκιο φορολογείται με δική του κλίμακα, από ${RATE_LOW} έως ${RATE_TOP}, αφού αφαιρεθεί τεκμαρτή έκπτωση ${DEDUCTION}. Και τα δύο γίνονται στο myAADE.`,
    lede: 'Η σελίδα βάζει σε μία σειρά τους οδηγούς και τους υπολογισμούς που χρειάζεσαι από μακριά: τι πληρώνεις, τι δηλώνεις, πότε και πού ελέγχεις ό,τι εξαρτάται από τη χώρα σου.',
    glance: 'Με μια ματιά',
    toc: 'Σε αυτή τη σελίδα',
    tocItems: ['ΕΝΦΙΑ', 'Ενοίκια και φόρος', 'Βραχυχρόνια μίσθωση', 'Αγορά και ανακαίνιση', 'Οι επόμενες προθεσμίες', 'Η χώρα όπου ζεις'],
    facts: [
      { k: 'ΕΝΦΙΑ', v: `Κάθε χρόνο, έως ${ENFIA_INSTALMENTS}\u00a0δόσεις` },
      { k: `Κλίμακα ενοικίων (εισοδήματα ${FIRST_YEAR_NEW_BRACKETS})`, v: SCALE },
      { k: 'Τεκμαρτή έκπτωση', v: DEDUCTION },
      { k: 'Ενοίκιο κατοικίας μέσω τράπεζας', v: `Από ${BANK_EL}` },
      { k: 'Δηλώσεις και πληρωμές', v: 'myAADE' },
    ],
    glanceNote: 'Κάθε αριθμός βγαίνει από τον ίδιο κώδικα με τους υπολογισμούς μας.',
    sources: 'Επίσημες πηγές',
    sourceLinks: [
      { href: AADE_NON_RESIDENTS_ENFIA, label: 'ΑΑΔΕ: ΕΝΦΙΑ για κατοίκους εξωτερικού' },
      { href: GOV_ENFIA, label: 'gov.gr: ο ΕΝΦΙΑ στα αγγλικά' },
      { href: MYAADE, label: 'myAADE' },
      { href: METHOD_PATH, label: 'Πώς υπολογίζουμε' },
    ],
    sections: {
      enfia: { over: '1. Η ιδιοκτησία', title: 'ΕΝΦΙΑ, ο φόρος κάθε χρονιάς', lede: `Οφείλεται κάθε χρόνο για ακίνητο στην Ελλάδα, νοικιασμένο ή όχι. Βγαίνει από την τιμή ζώνης, τα τετραγωνικά, τον όροφο και την παλαιότητα και πληρώνεται σε έως ${ENFIA_INSTALMENTS}\u00a0δόσεις.` },
      rent: { over: '2. Μακροχρόνια μίσθωση', title: 'Ενοίκια και φόρος εισοδήματος', lede: `Το ενοίκιο από ακίνητο στην Ελλάδα δηλώνεται στο Ε2 με την ελληνική δήλωση εισοδήματος. Από ${BANK_EL} το ενοίκιο κατοικίας που εισπράττεται μετρητοίς χάνει την τεκμαρτή έκπτωση ${DEDUCTION}.` },
      str: { over: '3. Για τις διακοπές', title: 'Βραχυχρόνια μίσθωση και Airbnb', lede: 'Η βραχυχρόνια μίσθωση θέλει αριθμό μητρώου (ΑΜΑ) πριν από την αγγελία και τέλος ανθεκτικότητας ανά διανυκτέρευση πέρα από τον φόρο εισοδήματος.' },
      buy: { over: '4. Αγορά και ανακαίνιση', title: 'Έξοδα αγοράς, απόδοση και ανακαίνιση', lede: 'Πόσο κοστίζει μια αγορά πέρα από την τιμή, τι αποδίδει στην πράξη μια μίσθωση μετά από φόρο και ΕΝΦΙΑ και πώς η ανακαίνιση μειώνει τον φόρο εισοδήματος.' },
    },
    year: { over: 'Η χρονιά σου ως ιδιοκτήτη', title: 'Οι επόμενες προθεσμίες', lede: 'Από το ίδιο φορολογικό ημερολόγιο που στέλνει τις υπενθυμίσεις της εφαρμογής. Όσες γράφουν «Αναμένεται» ακολουθούν τα προηγούμενα χρόνια ώσπου να τις ανακοινώσει η ΑΑΔΕ.' },
    yearCols: ['Ημερομηνία', 'Τι γίνεται', 'Κατάσταση'] as const,
    yearCaption: 'Οι επόμενες προθεσμίες του ιδιοκτήτη ακινήτου στην Ελλάδα',
    expected: 'Αναμένεται',
    confirmed: 'Επίσημη',
    yearMore: [
      { href: '/odigos/forologikes-prothesmies-idioktiton', label: 'Το πλήρες φορολογικό ημερολόγιο' },
      { href: '/prothesmies', label: 'Όλες οι προθεσμίες' },
    ],
    country: { over: 'Τι εξαρτάται από εσένα', title: 'Πού μετράει η χώρα όπου ζεις' },
    countryBody: [
      'Ο ΕΝΦΙΑ και ο φόρος των ενοικίων είναι ελληνικοί φόροι και οφείλονται στην Ελλάδα. Από ιδιοκτήτη σε ιδιοκτήτη αλλάζουν όσα είναι γύρω τους: αν είσαι φορολογικός κάτοικος Ελλάδας, αν χρειάζεσαι φορολογικό εκπρόσωπο εδώ και αν το ίδιο εισόδημα δηλώνεται και στη χώρα όπου ζεις, με τους κανόνες της και τη σύμβαση που έχει με την Ελλάδα.',
      'Σε αυτά δεν απαντάμε εμείς, γιατί η απάντηση εξαρτάται από τη χώρα και την περίπτωσή σου. Αφετηρία είναι οι σελίδες της ΑΑΔΕ για κατοίκους εξωτερικού και τι ισχύει για σένα το επιβεβαιώνει ο λογιστής σου.',
    ],
    countryLink: { href: AADE_NON_RESIDENTS_ENFIA, label: 'Οι σελίδες της ΑΑΔΕ για κατοίκους εξωτερικού' },
    product: { over: `Με το ${PRODUCT_NAME}`, title: 'Το ακίνητο στην Ελλάδα, από όπου κι αν είσαι' },
    productList: [
      'Όλα τα ακίνητα σε ένα μέρος, στα ελληνικά ή στα αγγλικά.',
      'ΕΝΦΙΑ ανά ακίνητο, ενοίκια, δαπάνες και ενοικιαστές όλη τη χρονιά.',
      'Υπενθύμιση στο ηλεκτρονικό ταχυδρομείο πριν από κάθε προθεσμία που αφορά τα ακίνητά σου.',
      'Ε2 σε Excel για τον λογιστή, ένα φύλλο ανά ΑΦΜ.',
      'Ο λογιστής βλέπει μόνο ό,τι του ανοίγεις με σύνδεσμο.',
    ],
    productNot: `Το ${PRODUCT_NAME} δεν συνδέεται με την ΑΑΔΕ και δεν πληρώνει ούτε υποβάλλει τίποτα. Δηλώσεις και πληρωμές γίνονται στο myAADE, από εσένα ή από τον λογιστή σου.`,
    cta: { title: `Το πρώτο ακίνητο στο ${PRODUCT_NAME}`, body: 'Ανέβασε το Ε9 ή την πράξη ΕΝΦΙΑ από το myAADE και κάθε ακίνητο που περιέχει εντοπίζεται μόνο του.', href: withSignupEntry('/signup', 'guide') },
    faqOver: 'Συχνές ερωτήσεις',
    faqTitle: 'Ό,τι ρωτούν οι ιδιοκτήτες από το εξωτερικό',
    disclaimer: 'Η σελίδα είναι γενικός οδηγός. Δεν είναι φορολογική συμβουλή ούτε επίσημη πράξη της ΑΑΔΕ και ό,τι ισχύει για σένα εξαρτάται από τη χώρα όπου ζεις. Επιβεβαίωσέ το με την ΑΑΔΕ ή με λογιστή πριν από κάθε κίνηση.',
  },
} as const;

/** Οι ερωτήσεις, ίδιες στη σελίδα και στο `FAQPage` του σχήματος. */
export function faqOf(locale: Locale): FaqItem[] {
  if (locale === 'en') return [
    {
      q: 'Do I pay ENFIA if the property is empty or I live abroad?',
      a: `Yes. ENFIA is a yearly tax on owning property in Greece. It is owed whether the property is let, empty or used for holidays, and wherever the owner lives. You can pay it in one go or in up to ${ENFIA_INSTALMENTS} monthly installments.`,
      link: { href: pathIn('/odigos/pos-ypologizetai-o-enfia', 'en'), label: 'How ENFIA is calculated' },
    },
    {
      q: 'How is rent from a Greek property taxed?',
      a: `It is declared on form E2 with your Greek income tax return and taxed on its own scale, separate from salary: ${SCALE} for income from ${FIRST_YEAR_NEW_BRACKETS}. A standard deduction of ${DEDUCTION} comes off first. From ${BANK_EN}, residential rent collected in cash loses that deduction.`,
      link: { href: pathIn('/ypologismos-forou-enoikion', 'en'), label: 'Rental income tax calculator' },
    },
    {
      q: 'Where do I find and pay my ENFIA?',
      a: `On myAADE, under ${ENFIA_PATH_TEXT_EN}. The menus are in Greek. There you find the assessment, the installments and the payment code for each one.`,
      link: { href: pathIn('/odigos/enfia-2026-pliromi-doseis-pistopoiitiko', 'en'), label: 'ENFIA payment, step by step' },
    },
    {
      q: 'Do I file form E9 myself after buying?',
      a: 'Usually not. When there is a notarial deed, the notary files the E9 within thirty days, unless you state that you will file it yourself. On myPROPERTY it is filled in automatically. Any other change is filed on myAADE by the end of January of the year after it (Property Tax Code, Law 5219/2025, Article 2).',
      link: { href: MYPROPERTY, label: 'AADE: myPROPERTY' },
    },
    {
      q: 'Do I need a tax representative in Greece?',
      a: 'It depends on where you live and on your situation, so we don’t give a general answer. AADE’s pages for non-residents are the starting point, and a Greek accountant can confirm what applies to you.',
      link: { href: AADE_NON_RESIDENTS_ENFIA, label: 'AADE: non-residents' },
    },
    {
      q: `Is ${PRODUCT_NAME} available in English?`,
      a: 'Yes. The guides and calculators on this site are in English and Greek, and the app itself can be switched to English.',
    },
    {
      q: `Does ${PRODUCT_NAME} need my TAXISnet credentials or file anything for me?`,
      a: `No to both. ${TRUST_LINE.en[0]} You download documents such as form E9 or the ENFIA assessment from myAADE and upload them. ${PRODUCT_NAME} does not connect to AADE and does not pay or file anything.`,
      link: { href: pathIn('/trust', 'en'), label: 'About us' },
    },
  ];
  return [
    {
      q: 'Πληρώνω ΕΝΦΙΑ αν το σπίτι μένει κλειστό ή ζω στο εξωτερικό;',
      a: `Ναι. Ο ΕΝΦΙΑ είναι φόρος για την ιδιοκτησία ακινήτου στην Ελλάδα. Οφείλεται είτε το ακίνητο είναι νοικιασμένο είτε κλειστό είτε για τις διακοπές και όπου κι αν ζει ο ιδιοκτήτης. Πληρώνεται εφάπαξ ή σε έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις.`,
      link: { href: '/odigos/pos-ypologizetai-o-enfia', label: 'Πώς υπολογίζεται ο ΕΝΦΙΑ' },
    },
    {
      q: 'Πώς φορολογείται το ενοίκιο από ακίνητο στην Ελλάδα;',
      a: `Δηλώνεται στο Ε2 με την ελληνική δήλωση εισοδήματος και φορολογείται με δική του κλίμακα, χωριστά από τον μισθό: ${SCALE} για εισοδήματα από το ${FIRST_YEAR_NEW_BRACKETS}. Πρώτα αφαιρείται τεκμαρτή έκπτωση ${DEDUCTION}. Από ${BANK_EL} το ενοίκιο κατοικίας που εισπράττεται μετρητοίς τη χάνει.`,
      link: { href: '/ypologismos-forou-enoikion', label: 'Υπολογισμός φόρου ενοικίων' },
    },
    {
      q: 'Πού βρίσκω και πού πληρώνω τον ΕΝΦΙΑ;',
      a: `Στο myAADE, στη διαδρομή ${ENFIA_PATH_TEXT}. Εκεί είναι το εκκαθαριστικό, οι δόσεις και η ταυτότητα οφειλής κάθε δόσης.`,
      link: { href: '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko', label: 'Η πληρωμή του ΕΝΦΙΑ βήμα βήμα' },
    },
    {
      q: 'Το Ε9 το υποβάλλω εγώ μετά την αγορά;',
      a: 'Συνήθως όχι. Όταν υπάρχει συμβόλαιο, το Ε9 το υποβάλλει ο συμβολαιογράφος μέσα σε τριάντα ημέρες, εκτός αν δηλώσεις ότι θα το υποβάλεις εσύ. Στο myPROPERTY συμπληρώνεται αυτόματα. Κάθε άλλη μεταβολή δηλώνεται στο myAADE έως το τέλος Ιανουαρίου του επόμενου έτους (Κώδικας Φορολογίας Περιουσίας, ν. 5219/2025, άρθρο 2).',
      link: { href: MYPROPERTY, label: 'ΑΑΔΕ: myPROPERTY' },
    },
    {
      q: 'Χρειάζομαι φορολογικό εκπρόσωπο στην Ελλάδα;',
      a: 'Εξαρτάται από τη χώρα όπου ζεις και από την περίπτωσή σου, γι’ αυτό δεν δίνουμε γενική απάντηση. Αφετηρία είναι οι σελίδες της ΑΑΔΕ για κατοίκους εξωτερικού και τι ισχύει για σένα το επιβεβαιώνει ο λογιστής σου.',
      link: { href: AADE_NON_RESIDENTS_ENFIA, label: 'ΑΑΔΕ: κάτοικοι εξωτερικού' },
    },
    {
      q: `Το ${PRODUCT_NAME} υπάρχει και στα αγγλικά;`,
      a: 'Ναι. Οι οδηγοί και οι υπολογισμοί του ιστότοπου υπάρχουν στα ελληνικά και στα αγγλικά και η εφαρμογή γυρίζει στα αγγλικά.',
      link: { href: ABROAD_EN_PATH, label: 'Η σελίδα στα αγγλικά' },
    },
    {
      q: `Χρειάζεται το ${PRODUCT_NAME} τους κωδικούς TAXISnet ή υποβάλλει κάτι για μένα;`,
      a: `Όχι και στα δύο. ${TRUST_LINE.el[0]} Έγγραφα όπως το Ε9 ή η πράξη ΕΝΦΙΑ κατεβαίνουν από το myAADE και τα ανεβάζεις εσύ. Το ${PRODUCT_NAME} δεν συνδέεται με την ΑΑΔΕ και δεν πληρώνει ούτε υποβάλλει τίποτα.`,
      link: { href: '/trust', label: 'Ποιοι είμαστε' },
    },
  ];
}

const P = { fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: `0 0 ${T.sp.lg}px` } as const;
const LINKS_ROW = { display: 'flex', flexWrap: 'wrap', gap: T.sp.lg, margin: `${T.sp.lg}px 0 0`, fontSize: 15 } as const;
const TOC_PILL = {
  display: 'inline-flex', alignItems: 'center', gap: T.sp.sm, minHeight: 40, padding: `0 ${T.sp.lg}px`, borderRadius: T.radius.pill,
  background: 'var(--surface-raised)', border: '1px solid var(--border-raised)', color: 'var(--text-primary)',
  fontSize: 14, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap',
} as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;

export function abroadUrl(locale: Locale): string {
  return siteUrl(locale === 'en' ? ABROAD_EN_PATH : ABROAD_PATH);
}

export function AbroadHub({ locale }: { locale: Locale }) {
  const c = COPY[locale];
  const url = abroadUrl(locale);
  const path = locale === 'en' ? ABROAD_EN_PATH : ABROAD_PATH;
  const guidesHub = pathIn('/odigos', locale);
  const faq = faqOf(locale);
  const rows = upcoming(athensToday());
  const dateText = (iso: string) => (locale === 'en' ? longDateEn(iso) : grDate(iso));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'WebPage', '@id': `${url}#webpage`, url, name: c.title, description: c.desc, inLanguage: locale,
        isPartOf: { '@id': `${SITE}/#website` }, publisher: ORG_REF,
        about: { '@type': 'Thing', name: c.about },
        audience: { '@type': 'Audience', audienceType: locale === 'en' ? 'Owners of property in Greece who live abroad' : 'Ιδιοκτήτες ακινήτων στην Ελλάδα που ζουν στο εξωτερικό' },
      },
      {
        '@id': `${url}#breadcrumb`,
        ...breadcrumbJsonLd(
          [{ name: c.crumbs.guides, path: guidesHub }, { name: c.crumbs.current, path }],
          locale === 'en' ? HOME_CRUMB_EN : undefined,
        ),
      },
      { '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  };

  const aside = <>
    <FactCard title={c.glance} facts={c.facts} note={c.glanceNote} />
    <LinkBox title={c.sources} links={c.sourceLinks} />
  </>;

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader locale={locale} current="odigos" />
      <main data-nohy="" lang={locale} style={{ ...WRAP, padding: `clamp(24px,3.4vw,40px) ${WRAP_PAD} clamp(48px,6vw,80px)` }}>
        <Crumbs home={c.crumbs.home} label={c.crumbs.label} trail={[{ href: guidesHub, label: c.crumbs.guides }]} current={c.crumbs.current} />
        <TwoCol asideLabel={c.glance} aside={aside} main={<>
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
            lineHeight: 1.1, margin: `0 0 ${T.sp.xl}px`, textWrap: 'balance' }}>
            {c.h1}
          </h1>
          <p className="pf-justify" style={{ ...P, fontSize: 18, color: 'var(--text-primary)' }}>{c.answer}</p>
          <p className="pf-justify" style={{ ...P, margin: 0 }}>{c.lede}</p>
          {/* ΣΕ ΑΥΤΗ ΤΗ ΣΕΛΙΔΑ: οι άγκυρες των ενοτήτων, με τη σειρά τους. Γεμίζουν και
              τη στήλη του κειμένου δίπλα στη σύνοψη, που αλλιώς έμενε άδεια. */}
          <nav aria-label={c.toc} style={{ marginTop: T.sp.xl }}>
            <h2 style={{ margin: `0 0 ${T.sp.md}px`, fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>{c.toc}</h2>
            <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: T.sp.sm }}>
              {TOC_IDS.map((id, i) => (
                <li key={id}>
                  <a href={`#${id}`} className="lp-link po-tap-inline" style={TOC_PILL}>
                    <span style={{ color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>{String(i + 1).padStart(2, '0')}</span>
                    {c.tocItems[i]}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </>} />

        {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map(g => (
          <Section key={g} id={g} over={c.sections[g].over} title={c.sections[g].title} lede={c.sections[g].lede}>
            <CardGrid items={cards(g, locale)} />
          </Section>
        ))}

        <Section id="year" over={c.year.over} title={c.year.title} lede={c.year.lede}>
          <div className="po-table-box" style={{ marginTop: 14 }}>
            <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
              <table className="po-table tbl-fixed" style={{ '--tbl-min': '560px' } as CSSProperties}>
                <caption>{c.yearCaption}</caption>
                <colgroup><col style={{ width: '24%' }} /><col style={{ width: '56%' }} /><col style={{ width: '20%' }} /></colgroup>
                <thead>
                  <tr>{c.yearCols.map(h => <th key={h} scope="col">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map(o => (
                    <tr key={o.id}>
                      <th scope="row"><time dateTime={o.date}>{dateText(o.date)}</time></th>
                      <td>{KIND_LABEL[locale](o.kind, o.year)}</td>
                      <td>{o.confidence === 'statutory' ? c.confirmed : c.expected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p style={LINKS_ROW}>
            {c.yearMore.map(l => <a key={l.href} href={l.href} className="lp-link po-tap-inline" style={LINK}>{l.label}</a>)}
          </p>
        </Section>

        <div className="th-split">
          <Section id="country" over={c.country.over} title={c.country.title}>
            {c.countryBody.map((t, i) => <p key={i} className="pf-justify" style={i === c.countryBody.length - 1 ? { ...P, margin: 0 } : P}>{t}</p>)}
            <p style={LINKS_ROW}>
              <a href={c.countryLink.href} className="lp-link po-tap-inline" style={LINK} rel="noopener">{c.countryLink.label}</a>
            </p>
          </Section>

          <Section id="app" over={c.product.over} title={c.product.title}>
            <ul className="lg-ul" style={{ margin: `0 0 ${T.sp.lg}px` }}>
              {c.productList.map(t => <li key={t} style={{ ...P, margin: `0 0 ${T.sp.sm}px` }}>{t}</li>)}
            </ul>
            <p className="pf-justify" style={{ ...P, margin: 0, fontSize: 14, color: 'var(--text-tertiary)' }}>{c.productNot}</p>
          </Section>
        </div>

        <ToolCta locale={locale} href={c.cta.href} title={c.cta.title} body={c.cta.body} />

        <FaqGrid id="faq" over={c.faqOver} title={c.faqTitle} faq={faq} />

        <p style={{ margin: `${T.sp.xl}px 0 0`, fontSize: 13, lineHeight: 1.6, color: 'var(--text-tertiary)', maxWidth: 720 }}>
          {c.disclaimer}
        </p>
      </main>
      <PublicFooter locale={locale} />
    </div>
  );
}
