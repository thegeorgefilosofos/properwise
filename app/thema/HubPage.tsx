// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΟΜΒΟΣ ΘΕΜΑΤΟΣ: /thema/<θέμα> (17/11/2026)
// ─────────────────────────────────────────────────────────────────────────
// Μία σελίδα ανά ερώτημα, στο πλάτος της αρχικής (1140):
//
//   διαδρομή · [H1 · σύντομη απάντηση · εισαγωγή | σύνοψη · άλλα θέματα] ·
//   οδηγοί και υπολογιστές · νομική βάση | ερωτήσεις
//   (ΕΝΦΙΑ: νομική βάση και ερωτήσεις | προθεσμίες)
//
// Η κορυφή είναι δύο στήλες από τα 1024: αριστερά το κείμενο, δεξιά η σύνοψη
// με τους αριθμούς του θέματος και οι σύνδεσμοι στα άλλα θέματα και στη
// μεθοδολογία. Οι κάρτες και οι ερωτήσεις είναι πλέγματα (app/thema/parts.tsx).
//
// ΚΑΝΕΝΑΣ ΑΡΙΘΜΟΣ ΓΡΑΜΜΕΝΟΣ ΜΕ ΤΟ ΧΕΡΙ. Κλίμακα, έκπτωση, τέλος, δόσεις και
// ημερομηνίες έρχονται από τις σταθερές και τις συναρτήσεις που υπολογίζουν
// (lib/billing/**, lib/tax/**, app/odigos/*Text.ts), όπως στους οδηγούς. Η
// μόνη υπόθεση είναι το μηνιαίο ενοίκιο του παραδείγματος, το ίδιο με του
// οδηγού φορολογίας ενοικίων.
//
// ΟΙ ΣΥΧΝΕΣ ΕΡΩΤΗΣΕΙΣ ΕΙΝΑΙ ΟΙ ΟΡΑΤΕΣ. Το `FAQPage` του σχήματος παίρνει
// ακριβώς τις ίδιες ερωτήσεις και απαντήσεις που διαβάζει ο άνθρωπος. Οι
// απαντήσεις λένε ό,τι λένε ήδη οι οδηγοί του θέματος, πιο σύντομα.
//
// Server Component· οι κάρτες και οι ερωτήσεις είναι Server Components.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { ReactNode } from 'react';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { fe, feWhole, fpRate, grDate, grDateOf } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { LateRebateNote } from '../odigos/epistrofi-enoikiou/LateRebateNote';
import {
  RENTAL_TAX_BRACKETS_2026, rentalIncomeTax, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT,
  CLIMATE_LEVY_FROM_2025,
} from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { taxLimitAsOf, type TaxLimitGroup } from '@/lib/facts/taxLimits';
import { ENFIA_WEALTH_REDUCTION } from '@/lib/billing/enfia';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import { CLIMATE_LEVY_AREA_SQM } from '@/lib/billing/climateLevyCategories';
import { ATHENS_STR_FREEZE as ATHENS } from '@/lib/market/greekMarket';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import { PROTHESMIES_PATH, upcomingMonths } from '@/lib/seo/prothesmies';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { organizationNode, ORG_REF, WEBSITE_ID } from '@/lib/seo/organization';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../PublicChrome';
import { HubLink } from '../HubParts';
import { GuideNext, GuideQuickAnswer } from '../odigos/GuideParts';
import { enfiaFlat, FLAT } from '../ypologismos-enfia/seo';
import { HubTable } from './HubTable';
import { LISTED_GUIDES } from '../odigos/guides';
import { enfiaInstalmentRule, enfiaInstalmentDates } from '../odigos/enfiaText';
import { STR_MAX_PROPERTIES, STR_BUSINESS_PROPERTIES, STR_BUSINESS_PROPERTIES_OR_MORE } from '../odigos/strText';
import { STR_FINE_SHORT, STR_FREEZE_SOLD, STR_FREEZE_WHERE, STR_ZONE_FINE_TEXT } from '../odigos/strRules';
import { MonthDeadlines } from '../prothesmies/MonthDeadlines';
import { RuleList } from './RuleList';
import { Crumbs, Section, Byline, TwoCol, FactCard, LinkBox, CardGrid, FaqGrid, Fold, rulesMeta, type CardItem, type Fact, type FaqItem } from './parts';
import { ruleRows } from './rules';
import { hubUpdated } from './hubDates';
import { HUBS, hubPath, METHOD_PATH, METHOD_LABEL, TENANTS_SLUG, type TopicHub } from './hubs';
import { REBATE } from '@/lib/guides/rentRebate';
import { CIVIL_LEASE } from '@/lib/guides/leaseCivil';
import { LEASE_RETURN, BED_LETTING } from '@/lib/guides/leaseReturn';
import { VACANT_TERMS } from '@/lib/accounting/updates2026';
import { monthGen } from '@/lib/core/months';
import { RENT_INDEX, RENT_INDEX_LATEST, indexMonthAcc } from '@/lib/market/cpi';

// ── ΟΙ ΑΡΙΘΜΟΙ ΤΩΝ ΚΕΙΜΕΝΩΝ, ΑΠΟ ΤΗ ΜΗΧΑΝΗ ─────────────────────────────────────
const DEDUCTION = fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const BANK_FROM = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT);

/** «15% έως 12.000€, 25% έως 24.000€, … και 45% πάνω από 36.000€», από τα κλιμάκια. */
export const RENT_SCALE = (() => {
  const parts = RENTAL_TAX_BRACKETS_2026.map(b => (b.to === Infinity
    ? `${fpRate(b.rate * 100)} πάνω από ${feWhole(b.from)}`
    : `${fpRate(b.rate * 100)} έως ${feWhole(b.to)}`));
  return `${parts.slice(0, -1).join(', ')} και ${parts[parts.length - 1]}`;
})();

/** Το παράδειγμα του οδηγού φορολογίας ενοικίων: η υπόθεση είναι μόνο το μηνιαίο ενοίκιο. */
const RENT_MONTHLY = 650;
const RENT_EX = (() => {
  const gross = RENT_MONTHLY * 12;
  const taxable = gross * (1 - PRESUMPTIVE_DEDUCTION_RATE);
  return { gross, taxable, tax: rentalIncomeTax(taxable, RENTAL_TAX_BRACKETS_2026), firstOnly: taxable <= RENTAL_TAX_BRACKETS_2026[0].to };
})();
const FIRST_RATE = fpRate(RENTAL_TAX_BRACKETS_2026[0].rate * 100);

/** Το έτος του εκκαθαριστικού που περιγράφει ο κόμβος ΕΝΦΙΑ, όπως ο οδηγός πληρωμής. */
const ENFIA_YEAR = 2026;
const WEALTH_MAX = fpRate(ENFIA_WEALTH_REDUCTION[0].pct);
const WEALTH_LAST = ENFIA_WEALTH_REDUCTION.filter(r => r.pct > 0).at(-1)!;
const ENFIA_PORTAL = AADE_DESTINATIONS.enfia.portal;
/** Η πρώτη και η τελευταία δόση του εκκαθαριστικού, από το φορολογικό ημερολόγιο (όπως το enfiaText). */
const ENFIA_ENDS = (() => {
  const obl = greekPropertyTaxObligations(ENFIA_YEAR, 'owner');
  const first = obl.find(o => o.kind === 'enfia-first')!;
  const last = obl.find(o => o.kind === 'enfia-last')!;
  return { first: first.date, last: last.date, issued: first.confidence === 'statutory' && last.confidence === 'statutory' };
})();

/** Ο σύνδεσμος που στέκεται μόνος του σε γραμμή: 44 ύψος στην αφή (`po-tap`). */
const TAP_LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;

/** Το τέλος ανθεκτικότητας: ακέραιο ποσό χωρίς λεπτά, όπως στον οδηγό Airbnb. */
const eur = (n: number) => (Number.isInteger(n) ? feWhole(n) : fe(n));
const LEVY = CLIMATE_LEVY_FROM_2025;
const LEVY_MIN = Math.min(LEVY.small.low, LEVY.large.low);
const LEVY_MAX = Math.max(LEVY.small.high, LEVY.large.high);
const SQM = CLIMATE_LEVY_AREA_SQM;

// ── ΟΙ ΑΡΙΘΜΟΙ ΤΟΥ ΕΝΟΙΚΙΑΣΤΗ, ΑΠΟ ΤΙΣ ΙΔΙΕΣ ΠΗΓΕΣ ΜΕ ΤΟΝ ΟΔΗΓΟ ΚΑΙ ΤΟΝ ΥΠΟΛΟΓΙΣΤΗ ──────────
// Η επιστροφή ενοικίου από το lib/guides/rentRebate.ts (όπως ο οδηγός της) και ο
// δείκτης της ΕΛΣΤΑΤ από το lib/market/cpi.ts (όπως ο υπολογιστής αναπροσαρμογής).
const REBATE_CAP = feWhole(REBATE.cap);
const REBATE_PER_CHILD = feWhole(REBATE.capPerChild);
const REBATE_PAID = monthGen(REBATE.paidByMonth - 1);
const REBATE_DECL_BY = `${REBATE.leaseDeclBy.day} ${monthGen(REBATE.leaseDeclBy.month - 1)}`;
const CPI_NOW = fpRate(RENT_INDEX[RENT_INDEX_LATEST]);
const CPI_MONTH = indexMonthAcc(RENT_INDEX_LATEST);

/** Η διαδρομή ενός υπολογιστή του καταλόγου· διαδρομή που δεν υπάρχει σταματά το χτίσιμο. */
const toolHref = (href: string): string => {
  if (!PUBLIC_TOOLS.some(t => t.href === href)) throw new Error(`Άγνωστος υπολογιστής: ${href}`);
  return href;
};

// ── ΤΟ ΚΕΙΜΕΝΟ ΚΑΘΕ ΚΟΜΒΟΥ ─────────────────────────────────────────────────────
interface HubCopy {
  /** Η σύντομη απάντηση στο ερώτημα του τίτλου. */
  answer: string;
  /** Η παράγραφος κάτω από την απάντηση: τι βρίσκεις εδώ. */
  lede: ReactNode;
  /** Η σύνοψη της πλαϊνής στήλης: οι αριθμοί του θέματος, από τη μηχανή. */
  facts: Fact[];
  /** Μια κλίμακα στην κορυφή της σύνοψης, σε μία σειρά, όπου το θέμα την έχει. */
  scale?: Fact[];
  /** Μία γραμμή κάτω από τη σύνοψη, όπου υπάρχει επιφύλαξη. */
  factsNote?: string;
  faq: FaqItem[];
  /** Οι προθεσμίες του επόμενου μήνα με προθεσμία, όπου το θέμα τις έχει. */
  deadlines?: true;
  /**
   * Η ομάδα ορίων του μητρώου (lib/facts/taxLimits.ts) που δείχνει η σελίδα: η
   * κεφαλίδα γράφει τον παλαιότερο ανθρώπινο έλεγχό της, όπως οι υπολογιστές.
   */
  limits: TaxLimitGroup;
  /**
   * Μία ενότητα δικού του κειμένου, μετά τις κάρτες, όπου το θέμα έχει κάτι που
   * δεν είναι οδηγός ούτε υπολογιστής (η πύλη ενοικιαστή). Κανένας αριθμός.
   */
  extra?: { id: string; over: string; title: string; body: ReactNode };
}

const P_STYLE = { fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, maxWidth: 720, textWrap: 'pretty' } as const;

const COPY: Record<string, HubCopy> = {
  'forologia-enoikion': {
    answer: `Το ενοίκιο φορολογείται χωριστά από τον μισθό, με δική του κλίμακα: ${RENT_SCALE}. `
      + `Πριν από την κλίμακα αφαιρείται τεκμαρτή έκπτωση ${DEDUCTION}, που για το ενοίκιο κατοικίας θέλει είσπραξη `
      + `μέσω τράπεζας από ${BANK_FROM}. Ενοίκιο ${feWhole(RENT_MONTHLY)} τον μήνα δίνει φόρο ${fe(RENT_EX.tax)} τον χρόνο.`,
    lede: <>
      Εδώ είναι μαζί ο κανόνας, η προϋπόθεση της τράπεζας, η δήλωση στο Ε2, η μείωση φόρου για ανακαίνιση και το όριο
      αναπροσαρμογής στις επαγγελματικές μισθώσεις. Κάθε οδηγός εξηγεί με παραδείγματα σε ευρώ και κάθε υπολογιστής
      βγάζει το ποσό με πραγματικά νούμερα. Η <HubLink href={METHOD_PATH}>μεθοδολογία</HubLink> λέει από πού έρχεται
      κάθε αριθμός.
    </>,
    limits: 'rent',
    scale: RENTAL_TAX_BRACKETS_2026.map(b => ({
      k: b.to === Infinity ? `άνω των ${feWhole(b.from)}` : `έως ${feWhole(b.to)}`,
      v: fpRate(b.rate * 100),
    })),
    facts: [
      { k: 'Τεκμαρτή έκπτωση', v: DEDUCTION },
      { k: 'Τράπεζα για την έκπτωση από', v: BANK_FROM },
      { k: `Φόρος για ${feWhole(RENT_MONTHLY)} τον μήνα`, v: fe(RENT_EX.tax) },
    ],
    faq: [
      {
        q: 'Με ποια κλίμακα φορολογούνται τα ενοίκια το 2026;',
        a: `Με δική τους κλίμακα, χωριστά από μισθούς και συντάξεις: ${RENT_SCALE}. Η κλίμακα εφαρμόζεται στο `
          + `φορολογητέο, δηλαδή στα ακαθάριστα μετά την τεκμαρτή έκπτωση ${DEDUCTION}.`,
        link: { href: '/odigos/forologia-enoikion-2026', label: 'Ο οδηγός φορολογίας ενοικίων 2026' },
      },
      {
        q: 'Τι αλλάζει αν το ενοίκιο εισπράττεται με μετρητά;',
        a: `Για ενοίκιο κατοικίας, από ${BANK_FROM} η τεκμαρτή έκπτωση ${DEDUCTION} δίνεται μόνο όταν το μίσθωμα `
          + 'μπαίνει στον τραπεζικό λογαριασμό του ιδιοκτήτη. Με μετρητά φορολογούνται ολόκληρα τα ακαθάριστα και ο ενοικιαστής χάνει τις κρατικές ενισχύσεις για το ενοίκιο.',
        link: { href: '/odigos/enoikio-meso-trapezas', label: 'Ο οδηγός για το ενοίκιο μέσω τράπεζας' },
      },
      {
        q: 'Σε ποιο έντυπο δηλώνονται τα ενοίκια;',
        a: 'Στο Ε2, με κάθε ακίνητο σε δική του γραμμή, που υποβάλλεται μαζί με τη δήλωση Ε1. Τα σύνολα του Ε2 '
          + 'μεταφέρονται σε κωδικούς του Ε1.',
        link: { href: '/symplirosi-e2', label: 'Τι γράφεται σε κάθε στήλη του Ε2' },
      },
      {
        q: 'Πότε το ενοίκιο δεν φορολογείται;',
        a: `Όταν νοικιάζεις μακροχρόνια σπίτι έως ${VACANT_TERMS.maxSqm} τ.μ. που ήταν κλειστό ${VACANT_TERMS.vacantYears} χρόνια ή σε βραχυχρόνια μίσθωση. `
          + `Η απαλλαγή κρατά ${VACANT_TERMS.months} μήνες και έχει κι άλλους όρους.`,
        link: { href: '/odigos/forologia-enoikion-2026#apallagi', label: 'Όλοι οι όροι της απαλλαγής' },
      },
      {
        q: 'Ο ενοικιαστής δεν πληρώνει. Τι κάνω;',
        a: `Στέλνεις έγγραφη όχληση με δικαστικό επιμελητή. Αν περάσουν ${LEASE_RETURN.arrearsNoticeDays} ημέρες χωρίς πληρωμή, ο δικηγόρος σου ζητά διαταγή απόδοσης. `
          + `Εκτελείται το νωρίτερο ${LEASE_RETURN.arrearsEnforceDays} ημέρες μετά την επίδοσή της (άρθρα 637 και 640 ΚΠολΔ). `
          + 'Για να μη φορολογηθούν τα απλήρωτα ενοίκια, η διαταγή πρέπει να έχει εκδοθεί έως την προθεσμία της φορολογικής δήλωσης.',
        link: { href: '/odigos/o-enoikiastis-den-plironei', label: 'Τι κάνεις βήμα βήμα' },
      },
      {
        q: 'Έληξε το μισθωτήριο και ο ενοικιαστής δεν φεύγει. Τι κάνω;',
        a: `Ζητάς διαταγή απόδοσης. Χρειάζεται εξώδικη πρόσκληση τουλάχιστον ${LEASE_RETURN.expiryNoticeMonths} μήνες πριν από τη λήξη. Αν η μίσθωση έγινε ήδη αορίστου χρόνου, `
          + `${LEASE_RETURN.expiryNoticeMonths} μήνες πριν από την αίτηση. Η διαταγή εκτελείται το νωρίτερο ${LEASE_RETURN.expiryEnforceMonths} μήνες μετά την επίδοσή της (άρθρα 637 και 640 ΚΠολΔ).`,
      },
      {
        q: `Πόσο φόρο πληρώνω για ενοίκιο ${feWhole(RENT_MONTHLY)} τον μήνα;`,
        a: `Τα ακαθάριστα είναι ${fe(RENT_EX.gross)} τον χρόνο. Μετά την τεκμαρτή έκπτωση ${DEDUCTION} το φορολογητέο `
          + `είναι ${fe(RENT_EX.taxable)} και ο φόρος ${fe(RENT_EX.tax)}`
          + (RENT_EX.firstOnly ? `, όλος με ${FIRST_RATE}.` : '.'),
        link: { href: toolHref('/ypologismos-forou-enoikion'), label: 'Υπολογισμός του φόρου ενοικίων' },
      },
    ],
  },
  enfia: {
    // ΣΕ ΜΗΚΟΣ ΑΠΟΣΠΑΣΜΑΤΟΣ (23/12/2026): ήταν 88 λέξεις, με ολόκληρο τον κανόνα
    // των δόσεων μέσα. Ο κανόνας μένει αυτούσιος στην ερώτηση των δόσεων πιο κάτω·
    // εδώ τα δύο νούμερά του, από την ίδια μηχανή (app/answerFirst.test.ts).
    answer: 'Ο ΕΝΦΙΑ είναι ετήσιος φόρος κατοχής: οφείλεται για όσο το ακίνητο ανήκει στην περιουσία, νοικιασμένο ή κενό. '
      + 'Ο κύριος φόρος βγαίνει από τα τετραγωνικά, τον βασικό φόρο της ζώνης και τους συντελεστές '
      + `παλαιότητας και ορόφου και μειώνεται αυτόματα έως ${WEALTH_MAX} ανάλογα με τη συνολική αξία της περιουσίας. `
      + `Πληρώνεται εφάπαξ ή σε έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις, καθεμία τουλάχιστον ${feWhole(ENFIA_MIN_INSTALMENT)}.`,
    lede: <>
      Εδώ είναι μαζί ο τύπος του ΕΝΦΙΑ, οι δόσεις και το πιστοποιητικό του και οι προθεσμίες του ιδιοκτήτη μέσα στη
      χρονιά. {enfiaInstalmentDates(ENFIA_YEAR)} Όλες οι ημερομηνίες, μήνα με μήνα, είναι στις{' '}
      <HubLink href={PROTHESMIES_PATH}>προθεσμίες</HubLink> και η <HubLink href={METHOD_PATH}>μεθοδολογία</HubLink> λέει
      από πού έρχεται κάθε αριθμός.
    </>,
    deadlines: true,
    limits: 'enfia',
    facts: [
      { k: 'Δόσεις', v: `έως ${ENFIA_INSTALMENTS}` },
      { k: 'Ελάχιστη δόση', v: feWhole(ENFIA_MIN_INSTALMENT) },
      { k: `Πρώτη δόση ${ENFIA_YEAR}`, v: grDate(ENFIA_ENDS.first) },
      { k: 'Τελευταία δόση', v: grDate(ENFIA_ENDS.last) },
      { k: 'Μείωση κύριου φόρου', v: `έως ${WEALTH_MAX}` },
      { k: 'Για περιουσία έως', v: feWhole(WEALTH_LAST.limit) },
    ],
    factsNote: ENFIA_ENDS.issued ? undefined : 'Αναμενόμενες ημερομηνίες· τις ακριβείς τις γράφει το εκκαθαριστικό.',
    faq: [
      {
        q: 'Πώς υπολογίζεται ο ΕΝΦΙΑ;',
        a: 'Για κάθε κτίσμα: τετραγωνικά × βασικός φόρος ζώνης × συντελεστής παλαιότητας × συντελεστής ορόφου. Από '
          + `τον κύριο φόρο αφαιρείται αυτόματα μείωση έως ${WEALTH_MAX}, όταν η συνολική αξία της περιουσίας είναι έως `
          + `${feWhole(WEALTH_LAST.limit)}, μαζί με τις απαλλαγές που ισχύουν.`,
        link: { href: '/odigos/pos-ypologizetai-o-enfia', label: 'Ο οδηγός για το πώς υπολογίζεται ο ΕΝΦΙΑ' },
      },
      {
        q: 'Πόσο ΕΝΦΙΑ πληρώνω για ένα σπίτι 80\u00a0τ.μ.;',
        a: `Περίπου ${fe(enfiaFlat(80, 1_200, ENFIA_YEAR))} για το ${ENFIA_YEAR}, με τιμή ζώνης ${feWhole(1_200)} ανά τ.μ., στον 2ο όροφο, ${FLAT.years}\u00a0ετών και χωρίς άλλο ακίνητο. `
          + `Με τιμή ζώνης ${feWhole(3_000)} το ίδιο διαμέρισμα πληρώνει ${fe(enfiaFlat(80, 3_000, ENFIA_YEAR))}.`,
        link: { href: '/ypologismos-enfia', label: 'Ο υπολογισμός για το δικό σου ακίνητο' },
      },
      {
        q: `Σε πόσες δόσεις πληρώνεται ο ΕΝΦΙΑ ${ENFIA_YEAR};`,
        a: `Εφάπαξ ή σε ${enfiaInstalmentRule(ENFIA_YEAR)} ${enfiaInstalmentDates(ENFIA_YEAR)}`,
        link: { href: '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko', label: 'Ο οδηγός πληρωμής, δόσεων και πιστοποιητικού' },
      },
      {
        q: 'Πώς εκδίδεται πιστοποιητικό ΕΝΦΙΑ;',
        a: `Ηλεκτρονικά, χωρίς κόστος, από το ${ENFIA_PORTAL}, με τον ΑΤΑΚ του ακινήτου. Για πώληση η έκδοση δεν προϋποθέτει `
          + 'εξόφληση ληξιπρόθεσμων οφειλών ΕΝΦΙΑ. Για γονική παροχή ή δωρεά δεν πρέπει να χρωστάς ληξιπρόθεσμο ΕΝΦΙΑ για το ακίνητο που δίνεις (άρθρο 60 παρ. 1 ν. 5104/2024).',
        link: { href: '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko', label: 'Τα βήματα στο myAADE' },
      },
      {
        q: 'Ποιες άλλες προθεσμίες έχει ο ιδιοκτήτης;',
        a: 'Το Ε9 για κάθε αλλαγή στην περιουσία, τη δήλωση εισοδήματος με το Ε2, τη δήλωση κάθε μίσθωσης στην ΑΑΔΕ και, '
          + 'όπου υπάρχει βραχυχρόνια μίσθωση, τις μηνιαίες της δηλώσεις. Ο οδηγός προθεσμιών τις γράφει με ημερομηνία, '
          + 'υπεύθυνο και επίσημη πηγή.',
        link: { href: '/odigos/forologikes-prothesmies-idioktiton', label: 'Οι φορολογικές προθεσμίες του ιδιοκτήτη' },
      },
    ],
  },
  'vraxyxronia-misthosi': {
    answer: 'Για βραχυχρόνια μίσθωση χρειάζεται ΑΜΑ από το Μητρώο Ακινήτων Βραχυχρόνιας Διαμονής της ΑΑΔΕ, γραμμένο σε '
      + `κάθε αγγελία. Ανά διανυκτέρευση εισπράττεται τέλος ανθεκτικότητας, από ${eur(LEVY_MIN)} έως ${eur(LEVY_MAX)} ανάλογα `
      + `με την περίοδο και το ακίνητο. Το εισόδημα φορολογείται με την κλίμακα των ενοικίων με ${STR_MAX_PROPERTIES} `
      + `και χωρίς παροχή υπηρεσιών· με ${STR_BUSINESS_PROPERTIES_OR_MORE} γίνεται επιχειρηματικό.`,
    lede: <>
      Εδώ είναι μαζί η εγγραφή στο Μητρώο και οι περιοχές όπου έχει ανασταλεί, οι προδιαγραφές του ακινήτου, το τέλος
      ανθεκτικότητας με τις δύο περιόδους του και ο φόρος εισοδήματος. Για την επιλογή ανάμεσα σε βραχυχρόνια και
      μακροχρόνια, ο υπολογιστής τις βάζει δίπλα δίπλα με πραγματικά ποσά. Η{' '}
      <HubLink href={METHOD_PATH}>μεθοδολογία</HubLink> λέει από πού έρχεται κάθε αριθμός.
    </>,
    limits: 'short',
    facts: [
      { k: 'Κλίμακα ενοικίων με', v: STR_MAX_PROPERTIES },
      { k: 'Τεκμαρτή έκπτωση', v: DEDUCTION },
      { k: 'Πρώτη εγγραφή, κέντρο Αθήνας', v: `όχι ως ${grDate(ATHENS.to)}` },
    ],
    scale: [
      { k: `Τέλος τη βραδιά, διαμέρισμα ή μονοκατοικία έως ${SQM} τ.μ.`, v: `${eur(LEVY.small.low)} ή ${eur(LEVY.small.high)}` },
      { k: `Τέλος τη βραδιά, μονοκατοικία άνω των ${SQM} τ.μ.`, v: `${eur(LEVY.large.low)} ή ${eur(LEVY.large.high)}` },
    ],
    faq: [
      {
        q: 'Χρειάζομαι ΑΜΑ για να νοικιάσω σε Airbnb;',
        a: 'Ναι. Κάθε ακίνητο βραχυχρόνιας μίσθωσης εγγράφεται στο Μητρώο Ακινήτων Βραχυχρόνιας Διαμονής της ΑΑΔΕ και ο '
          + `Αριθμός Μητρώου Ακινήτου (ΑΜΑ) αναγράφεται σε κάθε αγγελία. ${STR_FREEZE_WHERE} ${STR_FREEZE_SOLD}`,
        link: { href: '/odigos/vraxyxronia-ama-prodiagrafes-2026', label: 'Ο οδηγός για τον ΑΜΑ και τις προδιαγραφές' },
      },
      {
        q: 'Τι πρόστιμο έχει η βραχυχρόνια χωρίς ΑΜΑ;',
        a: `Πρόστιμο ${STR_FINE_SHORT}. Στις ζώνες της αναστολής είναι μεγαλύτερο: ${STR_ZONE_FINE_TEXT}`,
        link: { href: '/odigos/vraxyxronia-ama-prodiagrafes-2026', label: 'Όλα τα πρόστιμα της βραχυχρόνιας' },
      },
      {
        q: 'Πώς φορολογείται το εισόδημα από βραχυχρόνια μίσθωση;',
        a: `Χωρίς παροχή υπηρεσιών και με ${STR_MAX_PROPERTIES}, με την κλίμακα των ενοικίων (${RENT_SCALE}) μετά την `
          + `τεκμαρτή έκπτωση ${DEDUCTION}. Με ${STR_BUSINESS_PROPERTIES} το εισόδημα είναι επιχειρηματικό. Το τέλος `
          + 'ανθεκτικότητας δεν είναι φόρος εισοδήματος· μετρά χωριστά.',
        link: { href: '/odigos/airbnb-takk-2026', label: 'Πώς φορολογείται το εισόδημα από Airbnb' },
      },
      {
        q: 'Βραχυχρόνια ή μακροχρόνια: ποια αφήνει περισσότερα;',
        a: 'Εξαρτάται από την πληρότητα, την τιμή ανά βράδυ, την προμήθεια της πλατφόρμας και τα έξοδα καθαριότητας. Ο '
          + 'υπολογιστής «Βραχυχρόνια ή μακροχρόνια» τα βάζει δίπλα δίπλα, με φόρο και τέλος ανθεκτικότητας, με πραγματικά ποσά.',
        link: { href: toolHref('/vraxyxronia-i-makroxronia'), label: 'Σύγκριση βραχυχρόνιας και μακροχρόνιας' },
      },
    ],
  },
  // ΓΡΑΜΜΕΝΟΣ ΓΙΑ ΤΟΝ ΕΝΟΙΚΙΑΣΤΗ (26/12/2026). Κάθε ισχυρισμός υπάρχει ήδη στον οδηγό της
  // επιστροφής ενοικίου ή στον υπολογιστή αναπροσαρμογής, με τους ίδιους αριθμούς από τον
  // κώδικα. Από 27/12/2026 και τα δικαιώματα που δεν έχουν δικό τους οδηγό, καθένα με το
  // άρθρο του: τριετία (άρθρο 2 ν. 1703/1987), καθυστέρηση (ΑΚ 597), λήξη (ΚΠολΔ 637 και
  // 640), οικογενειακή στέγη (ΑΚ 612 και 612Α), κρεβάτια (άρθρο 65 ν. 5369/2026).
  [TENANTS_SLUG]: {
    answer: 'Το ενοίκιο κατοικίας αυξάνεται όσο ορίζει η σύμβαση, με σταθερό ποσοστό ή με τον ΔΤΚ της ΕΛΣΤΑΤ. '
      + `Για αναπροσαρμογή τον ${CPI_MONTH} ο δείκτης είναι ${CPI_NOW} και γενικό πλαφόν για κατοικία δεν υπάρχει. `
      + `Η επιστροφή ενοικίου είναι ${REBATE.shareText} του ετήσιου ενοικίου κύριας κατοικίας, έως ${REBATE_CAP} συν ${REBATE_PER_CHILD} ανά παιδί. `
      + `Πληρώνεται χωρίς αίτηση έως το τέλος ${REBATE_PAID}.`,
    lede: <>
      Εδώ είναι μαζί όσα έχει το PROPERWISE για όποιον νοικιάζει σπίτι: ο υπολογισμός της αναπροσαρμογής, η σύγκριση
      των τιμολογίων ρεύματος και οι οδηγοί για το πρωτόκολλο παράδοσης του σπιτιού, την απόδειξη ενοικίου, την
      επιστροφή ενοικίου και το ενοίκιο μέσω τράπεζας. Όλα δουλεύουν χωρίς εγγραφή. Η <HubLink href={METHOD_PATH}>μεθοδολογία</HubLink> λέει από πού έρχεται κάθε αριθμός.
    </>,
    limits: 'rent',
    facts: [
      { k: `ΔΤΚ για αναπροσαρμογή τον ${CPI_MONTH}`, v: CPI_NOW },
      { k: 'Επιστροφή ενοικίου έως', v: REBATE_CAP },
      { k: 'Προσαύξηση ανά παιδί', v: REBATE_PER_CHILD },
      { k: 'Πληρωμή της επιστροφής', v: `έως τέλος ${REBATE_PAID}` },
    ],
    extra: {
      id: 'pyli-enoikiasti', over: 'Με σύνδεσμο από τον ιδιοκτήτη', title: 'Τι βλέπεις στην πύλη ενοικιαστή',
      body: <>
        <p style={P_STYLE}>
          Ο λογαριασμός του PROPERWISE είναι σήμερα για ιδιοκτήτες και για λογιστικά γραφεία. Ως ενοικιαστής δεν
          χρειάζεσαι λογαριασμό: όταν ο ιδιοκτήτης σου χρησιμοποιεί την εφαρμογή, σου στέλνει έναν σύνδεσμο και η πύλη
          ανοίγει με τον κωδικό που σου δίνει ο ίδιος.
        </p>
        <ul className="th-list">
          <li>Την οφειλή κάθε μήνα με την κατάστασή της και τη δήλωση ότι πλήρωσες.</li>
          <li>Τα στοιχεία πληρωμής: τον δικαιούχο και το IBAN, με αντιγραφή.</li>
          <li>Τα στοιχεία της μίσθωσης: το ενοίκιο, την έναρξη, τη λήξη και την εγγύηση.</li>
          <li>Το αίτημα για βλάβη με περιγραφή και φωτογραφίες, μαζί με την πορεία του.</li>
          <li>Το ιστορικό των πληρωμών και τα έγγραφα που μοιράστηκε ο ιδιοκτήτης.</li>
        </ul>
        <p style={P_STYLE}>
          Αν ο ιδιοκτήτης σου δεν χρησιμοποιεί το PROPERWISE, οι υπολογισμοί και οι οδηγοί αυτής της σελίδας δουλεύουν
          το ίδιο, χωρίς εγγραφή.
        </p>
      </>,
    },
    faq: [
      {
        q: 'Πόσο μπορεί να αυξηθεί το ενοίκιο κατοικίας;',
        a: `Όσο ορίζει η σύμβαση: σταθερό ποσοστό ή τον ΔΤΚ της ΕΛΣΤΑΤ, που για αναπροσαρμογή τον ${CPI_MONTH} είναι ${CPI_NOW}. `
          + 'Για κατοικία δεν υπάρχει γενικό πλαφόν. Ο υπολογιστής δείχνει το νέο μίσθωμα για κάθε έτος της μίσθωσης.',
        link: { href: toolHref('/anaprosarmogi-enoikiou'), label: 'Υπολογισμός της αναπροσαρμογής ενοικίου' },
      },
      {
        q: 'Χρειάζεται αίτηση για την επιστροφή ενοικίου;',
        a: 'Όχι. Υπολογίζεται χωρίς αίτηση από τη δήλωση φορολογίας εισοδήματος του ενοικιαστή και πιστώνεται στον λογαριασμό '
          + `που έχει δηλώσει στην ΑΑΔΕ. Είναι ${REBATE.shareText} του ετήσιου ενοικίου κύριας κατοικίας, έως ${REBATE_CAP} συν ${REBATE_PER_CHILD} ανά παιδί.`,
        link: { href: '/odigos/epistrofi-enoikiou', label: 'Ο οδηγός για την επιστροφή ενοικίου' },
      },
      {
        q: 'Τι γίνεται αν ο ιδιοκτήτης δεν έκανε δήλωση μίσθωσης;',
        a: 'Κατά κανόνα η επιστροφή δεν δίνεται. Η δήλωση μίσθωσης πρέπει να έχει υποβληθεί, έστω και εκπρόθεσμα, έως τις '
          + `${REBATE_DECL_BY} της χρονιάς πληρωμής και ο αριθμός της να είναι γραμμένος στη δήλωση εισοδήματος του ενοικιαστή.`,
        link: { href: '/odigos/epistrofi-enoikiou', label: 'Τι ζητά η επιστροφή από τη δήλωση μίσθωσης' },
      },
      {
        q: 'Χάνω την επιστροφή αν πληρώνω το ενοίκιο με μετρητά;',
        a: `Από ${BANK_FROM} ναι. Ο ενοικιαστής που δεν πληρώνει στον τραπεζικό λογαριασμό του ιδιοκτήτη χάνει κάθε κρατική ενίσχυση `
          + 'για αυτή τη μίσθωση (άρθρο 210 παρ. 3 ν. 5222/2025).',
        link: { href: '/odigos/enoikio-meso-trapezas', label: 'Ο οδηγός για το ενοίκιο μέσω τράπεζας' },
      },
      {
        q: 'Πόσο διαρκεί το μισθωτήριο κατοικίας;',
        a: `Τουλάχιστον ${CIVIL_LEASE.residentialMinYears} χρόνια, ακόμη κι αν γράφει λιγότερα ή δεν γράφει διάρκεια. Μικρότερη διάρκεια συμφωνείται μόνο με `
          + `συμβολαιογραφικό έγγραφο, τουλάχιστον ${CIVIL_LEASE.shortenAfterMonths} μήνες μετά την έναρξη (άρθρο 2 ν. 1703/1987).`,
      },
      {
        q: 'Άργησα το ενοίκιο. Μπορεί να με διώξει;',
        a: 'Μπορεί να ξεκινήσει τη διαδικασία. Σε μίσθωση ενός έτους και πάνω η καταγγελία θέλει προθεσμία τουλάχιστον ενός μήνα. '
          + 'Αν πληρώσεις μέσα σε αυτήν τα ενοίκια και τα έξοδά της, δεν ισχύει (άρθρο 597 του Αστικού Κώδικα). '
          + `Μπορεί και να ζητήσει διαταγή απόδοσης, ${LEASE_RETURN.arrearsNoticeDays} ημέρες μετά από όχληση με δικαστικό επιμελητή. Αν πληρώσεις μέσα σε αυτές, `
          + 'διαταγή δεν εκδίδεται, εκτός αν καθυστερείς επανειλημμένα (άρθρο 637 ΚΠολΔ).',
      },
      {
        q: 'Έληξε το μισθωτήριο. Πότε πρέπει να φύγω;',
        a: `Για να ζητήσει διαταγή απόδοσης, ο ιδιοκτήτης σε καλεί με εξώδικο τουλάχιστον ${LEASE_RETURN.expiryNoticeMonths} μήνες πριν από τη λήξη. `
          + `Η διαταγή εκτελείται το νωρίτερο ${LEASE_RETURN.expiryEnforceMonths} μήνες μετά την επίδοσή της. Έχεις ${LEASE_RETURN.objectionWorkingDays} εργάσιμες ημέρες για ανακοπή `
          + '(άρθρα 637 και 640 ΚΠολΔ). Μίλησε με δικηγόρο μόλις λάβεις το εξώδικο.',
      },
      {
        q: 'Τι γίνεται με το σπίτι αν πεθάνει ο ενοικιαστής;',
        a: 'Αν ήταν οικογενειακή στέγη, τη μίσθωση τη συνεχίζει ο ή η σύζυγος ή το μέρος του συμφώνου συμβίωσης. Για ζευγάρι χωρίς γάμο ή σύμφωνο '
          + 'χρειάζεται η συναίνεση του ιδιοκτήτη, εκτός αν υπάρχουν κοινά παιδιά (άρθρο 612 του Αστικού Κώδικα).',
      },
      {
        q: 'Επιτρέπεται να νοικιάζονται κρεβάτια ένα ένα;',
        a: 'Όχι, όταν οι ένοικοι αλλάζουν συχνά και το σπίτι λειτουργεί σαν κοιτώνας. Τιμωρείται με φυλάκιση και πρόστιμο '
          + `${feWhole(BED_LETTING.fine)}. Ο ιδιοκτήτης που το γνώριζε και το ανέχθηκε πληρώνει ${feWhole(BED_LETTING.landlordFine)}. Αν το εκμεταλλεύεται ή το διευκολύνει ο ίδιος, το πρόστιμο είναι ${feWhole(BED_LETTING.fine)} (άρθρο 65 ν. 5369/2026).`,
      },
      {
        q: 'Τι υπογράφω όταν παραλαμβάνω το σπίτι;',
        a: 'Το πρωτόκολλο παράδοσης και παραλαβής, που καταγράφει την κατάσταση του σπιτιού, τους μετρητές και τα κλειδιά. '
          + 'Γράψε κάθε ελάττωμα που βλέπεις. Στη λήξη αποδίδεις το σπίτι όπως το παρέλαβες, χωρίς ευθύνη για τη φθορά της '
          + 'συμφωνημένης χρήσης (άρθρα 592 και 599 του Αστικού Κώδικα).',
        link: { href: '/odigos/protokollo-paradosis-paralavis-misthiou', label: 'Πρωτόκολλο παράδοσης και παραλαβής, με υπόδειγμα' },
      },
      {
        q: 'Δικαιούμαι απόδειξη για το ενοίκιο που πληρώνω;',
        a: 'Ναι. Όποιος πληρώνει έχει δικαίωμα να ζητήσει έγγραφη εξοφλητική απόδειξη (άρθρο 424 του Αστικού Κώδικα). '
          + 'Όταν πληρώνεις μέσω τράπεζας, το αποδεικτικό της μεταφοράς δείχνει ημερομηνία, ποσό, πληρωτή και δικαιούχο.',
        link: { href: '/odigos/apodeixi-enoikiou', label: 'Απόδειξη ενοικίου: τι γράφει και υπόδειγμα' },
      },
      {
        q: 'Μπορώ να φτιάξω λογαριασμό ως ενοικιαστής;',
        a: 'Ο λογαριασμός είναι σήμερα για ιδιοκτήτες και για λογιστικά γραφεία. Ο ενοικιαστής δεν χρειάζεται λογαριασμό: '
          + 'η πύλη ενοικιαστή ανοίγει με τον σύνδεσμο που στέλνει ο ιδιοκτήτης. Οι υπολογισμοί αυτής της σελίδας δουλεύουν χωρίς εγγραφή.',
        link: { href: toolHref('/sygkrisi-timologion-revmatos'), label: 'Σύγκριση τιμολογίων ρεύματος' },
      },
    ],
  },
};

/** Το κείμενο ενός κόμβου. Κόμβος του καταλόγου χωρίς κείμενο σπάει το χτίσιμο. */
export function hubCopy(h: TopicHub): HubCopy {
  const c = COPY[h.slug];
  if (!c) throw new Error(`${hubPath(h)}: κόμβος χωρίς κείμενο στο app/thema/HubPage.tsx`);
  return c;
}

/** Οι κάρτες των οδηγών του κόμβου, από τον κατάλογο (οδηγός εκτός καταλόγου σπάει το χτίσιμο). */
function guideCards(h: TopicHub): CardItem[] {
  return h.guides.map(href => {
    const g = LISTED_GUIDES.find(x => x.href === href);
    if (!g) throw new Error(`${hubPath(h)}: ο ${href} δεν είναι οδηγός του καταλόγου`);
    return { href: g.href, title: g.title, desc: g.desc, kind: 'guide' as const, cta: 'Ανάγνωση του οδηγού' };
  });
}

/** Οι κάρτες των υπολογιστών του κόμβου, από το PUBLIC_TOOLS. */
function toolCards(h: TopicHub): CardItem[] {
  return h.tools.map(href => {
    const t = PUBLIC_TOOLS.find(x => x.href === href);
    if (!t) throw new Error(`${hubPath(h)}: ο ${href} δεν είναι δημόσιος υπολογιστής`);
    return { href: t.href, title: t.label, desc: t.desc, kind: 'tool' as const, cta: 'Άνοιγμα του υπολογισμού' };
  });
}

/** «1 οδηγός», «3 οδηγοί»: το πλήθος από τον κατάλογο. */
const guidesLabel = (n: number) => `${n} ${n === 1 ? 'οδηγός' : 'οδηγοί'}`;
const toolsLabel = (n: number) => `${n} ${n === 1 ? 'υπολογιστής' : 'υπολογιστές'}`;

/** Το δομημένο σχήμα: οργανισμός, συλλογή με τα μέλη της, διαδρομή και οι ορατές ερωτήσεις. */
export function hubJsonLd(h: TopicHub) {
  const url = siteUrl(hubPath(h));
  const items = [...guideCards(h), ...toolCards(h)];
  const c = hubCopy(h);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        url,
        name: h.title,
        description: h.desc,
        inLanguage: 'el',
        dateModified: hubUpdated(h),
        publisher: ORG_REF,
        author: ORG_REF,
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: siteUrl(it.href), name: it.title })),
        },
      },
      { '@id': `${url}#breadcrumb`, ...breadcrumbJsonLd([{ name: 'Οδηγοί', path: '/odigos' }, { name: h.label, path: hubPath(h) }]) },
      {
        '@type': 'FAQPage',
        mainEntity: c.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  };
}

export function HubPage({ hub }: { hub: TopicHub }) {
  const c = hubCopy(hub);
  const guides = guideCards(hub);
  const tools = toolCards(hub);
  const rules = ruleRows(hub.rules);
  const updated = hubUpdated(hub);
  const others = HUBS.filter(h => h.slug !== hub.slug);
  // Ο πρώτος μήνας με προθεσμία από σήμερα (lib/seo/prothesmies.ts): ο ίδιος που ανοίγει ως σελίδα.
  const month = c.deadlines ? upcomingMonths(athensToday())[0] : undefined;

  const aside = <>
    <FactCard title="Με μια ματιά" scale={c.scale} facts={c.facts} note={c.factsNote} />
    <LinkBox title="Συνέχισε με" links={[
      ...others.map(h => ({ href: hubPath(h), label: h.label })),
      { href: METHOD_PATH, label: METHOD_LABEL },
    ]} />
  </>;

  const legal = (
    <Section id="nomiki-vasi" over="Νομική βάση" title="Από πού βγαίνουν οι κανόνες">
      {/* Κλειστή, όπως το μητρώο της μεθοδολογίας: η γραμμή λέει πόσοι κανόνες και πόσοι ελεγμένοι. */}
      <div className="th-folds">
        <Fold title="Οι κανόνες και οι πηγές τους" meta={rulesMeta(rules)}>
          <RuleList label={`Νομική βάση: ${hub.label}`} rows={rules} />
        </Fold>
      </div>
      <p style={{ margin: `${T.sp.md}px 0 0`, fontSize: 13, lineHeight: 1.6, color: 'var(--text-tertiary)', textWrap: 'pretty' }}>
        {'Τα ποσά είναι ενδεικτικά και δεν αντικαθιστούν το εκκαθαριστικό της ΑΑΔΕ ή τον λογιστή. '}
        <Link href={METHOD_PATH} className="lp-link po-tap-inline" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{METHOD_LABEL}</Link>
      </p>
    </Section>
  );

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={hubJsonLd(hub)} />
      <PublicHeader current="odigos" />

      {/* `data-nohy`: κανένα μαλακό ενωτικό, όπως στους δύο κόμβους και στους οδηγούς. */}
      <main data-nohy="" style={{ ...WRAP, padding: `clamp(24px,3.4vw,40px) ${WRAP_PAD} clamp(40px,5vw,56px)` }}>
        <Crumbs trail={[{ href: '/odigos', label: 'Οδηγοί' }]} current={hub.label} />
        <TwoCol asideLabel={`Σύνοψη: ${hub.label}`} aside={aside} main={<>
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
            lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
            {hub.title}
          </h1>
          <Byline updated={updated} checked={taxLimitAsOf(c.limits).checkedAt} anchor={{ href: '#nomiki-vasi', label: 'Νομική βάση' }} />
          <GuideQuickAnswer>{c.answer}</GuideQuickAnswer>
          {hub.slug !== TENANTS_SLUG && <GuideNext guide={{ href: hubPath(hub) }} />}
          {hub.slug === TENANTS_SLUG && <LateRebateNote today={athensToday()} compact />}
          <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' }}>{c.lede}</p>
        </>} />

        <Section id="odigoi" over={`${guidesLabel(guides.length)} · ${toolsLabel(tools.length)}`} title="Οδηγοί και υπολογιστές">
          <CardGrid items={[...guides, ...tools]} />
        </Section>

        <HubTable slug={hub.slug} />

        {c.extra && (
          <Section id={c.extra.id} over={c.extra.over} title={c.extra.title}>
            <div style={{ display: 'grid', gap: T.sp.md }}>{c.extra.body}</div>
          </Section>
        )}

        {month ? <>
          {/* ΕΝΦΙΑ: αριστερά νομική βάση και ερωτήσεις, δεξιά οι προθεσμίες του μήνα. */}
          <div className="th-split">
            <div>
              {legal}
              <FaqGrid id="syxnes-erotiseis" title={hub.label} faq={c.faq} />
            </div>
            <Section id="prothesmies" over="Προθεσμίες" title="Τι λήγει στη συνέχεια;">
              <MonthDeadlines month={month} heading="h3" linkTitle flush />
              <p style={{ margin: `${T.sp.sm}px 0 0`, fontSize: 15 }}>
                <Link href={PROTHESMIES_PATH} className="lp-link po-tap" style={TAP_LINK}>Όλες οι προθεσμίες, μήνα με μήνα</Link>
              </p>
            </Section>
          </div>
        </> : (
          // Νομική βάση και ερωτήσεις δίπλα δίπλα από τα 1024: δύο στήλες μίας λίστας.
          <div className="th-split">
            {legal}
            <FaqGrid id="syxnes-erotiseis" title={hub.label} faq={c.faq} />
          </div>
        )}
        {hub.slug === TENANTS_SLUG && <div style={{ marginTop: T.sp.xxl }}><GuideNext guide={{ href: hubPath(hub) }} /></div>}
      </main>

      <PublicFooter entry="guide" />
    </div>
  );
}
