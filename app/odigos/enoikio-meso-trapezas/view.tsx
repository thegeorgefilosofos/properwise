// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: ΕΝΟΙΚΙΟ ΜΕΣΩ ΤΡΑΠΕΖΑΣ · η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο ιδιοκτήτης ακούει «από τώρα το ενοίκιο μόνο με τράπεζα» και
// δεν ξέρει από πότε ισχύει, τι χάνει με τα μετρητά ούτε αν επηρεάζεται η
// δήλωση που κάνει φέτος. Η διάταξη άλλαξε ημερομηνία έναρξης δύο φορές και
// οι παλιές ημερομηνίες κυκλοφορούν ακόμη. Ο οδηγός λέει την ισχύουσα, το
// κόστος σε ευρώ και τι να ζητήσει από τον ενοικιαστή.
//
// ΚΑΘΕ ΓΕΓΟΝΟΣ ΑΠΟ ΤΟ ΑΠΟΘΕΤΗΡΙΟ, ΚΑΝΕΝΑ ΑΠΟ ΜΝΗΜΗΣ. Ο κανόνας, η έναρξη
// 1.7.2027 και το «2025 και 2026 ανεξάρτητα από τον τρόπο είσπραξης» έρχονται
// από το lib/accounting/updates2026.ts (id 'rent-bank-payment') και το σχόλιο
// του lib/billing/greekTax.ts. Η χρονική πορεία (1.4.2026, 1.10.2026, 1.7.2027),
// τα ΦΕΚ, ο «λογαριασμός γνωστοποιημένος στην ΑΑΔΕ» και η κλίμακα 15/25/35/45
// με όριο 36.000€ είναι αυτούσια από τον οδηγό φορολογίας ενοικίων 2026
// (app/odigos/forologia-enoikion-2026), ώστε οι δύο σελίδες να μη διαφωνούν.
// Τα μέσα πληρωμής (κατάθεση, έμβασμα, IRIS) είναι όσα γράφει η Λογιστική
// (TabAccounting.tsx) και η εκκρεμότητα UPDATE_ACTIONS['rent-bank-payment'].
//
// ΤΑ ΠΟΣΑ ΥΠΟΛΟΓΙΖΟΝΤΑΙ ΣΤΗ ΣΕΛΙΔΑ (07/10/2026). Ήταν γραμμένα ως κείμενο, από
// μια εκτέλεση του rentalIncomeTax(·, RENTAL_TAX_BRACKETS_2026): 700€ τον μήνα
// δίνουν φόρο 1.197€ με την έκπτωση και 1.260€ χωρίς, 1.800€ τον μήνα 3.930€ και
// 4.200€. Ο κανόνας του αποθετηρίου θέλει τους αριθμούς φόρου από τον κώδικα:
// τώρα τα βγάζει το `bankExample` από την ίδια κλίμακα και το ίδιο
// `PRESUMPTIVE_DEDUCTION_RATE`. Η έκπτωση γράφεται μόνο ως `1 - …` της μίας πηγής,
// όπως ζητά το guard-presumptive-rate.
//
// Server Component για SEO/ταχύτητα. Μόνο ο μικρός υπολογισμός (CashRentCalc) τρέχει στη συσκευή.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { fpRate, feWhole, grDateOf } from '@/lib/core/format';
import { monthGen, monthAcc } from '@/lib/core/months';
import {
  FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT, FIRST_YEAR_NEW_BRACKETS, RENTAL_TAX_BRACKETS_2026,
  rentalBracketsForYear, rentalIncomeTax, marginalRate,
} from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { ratePct, rateScale, rateSeries, topBracketFrom } from '../taxText';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import { LAW_5246_PDF } from '../fek';
import { SOURCES as SRC } from '@/lib/guides/sources';
import { REBATE } from '@/lib/guides/rentRebate';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer, GuideNext,
  RelatedGuides, guideJsonLd, LINK_STYLE, type GuideFaqItem,
} from '../GuideParts';
import { AnswerGrid } from '../../AnswerTable';
import { CashRentCalc } from './CashRentCalc';

// Η έναρξη και το ποσοστό από τις σταθερές που υπολογίζουν, όπως στον οδηγό Airbnb.
const BANK_FROM = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT);
const BANK_FROM_LONG = `1η ${monthGen(FIRST_MONTH_BANK_RECEIPT - 1)} ${FIRST_YEAR_BANK_RECEIPT}`;
const DEDUCTION = fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const TAXED_SHARE = fpRate((1 - PRESUMPTIVE_DEDUCTION_RATE) * 100);

// Η κλίμακα από τα κλιμάκια που υπολογίζουν: της νέας χρονιάς και της προηγούμενης.
const NEW = RENTAL_TAX_BRACKETS_2026;
const OLD = rentalBracketsForYear(FIRST_YEAR_NEW_BRACKETS - 1);
const NEW_SCALE = rateScale(NEW);
const THRESHOLD = feWhole(topBracketFrom(NEW));
const TOP_RATE = ratePct(NEW[NEW.length - 1].rate);

/**
 * Το κόστος των μετρητών για ένα ενοίκιο όλο τον χρόνο, με μόνο αυτό το
 * εισόδημα από ακίνητα: φόρος με την έκπτωση, φόρος χωρίς αυτήν και ο
 * συντελεστής στον οποίο φορολογείται η έκπτωση που χάνεται.
 */
function bankExample(monthly: number) {
  const gross = monthly * 12;
  const taxable = gross * (1 - PRESUMPTIVE_DEDUCTION_RATE);
  const tax = rentalIncomeTax(taxable, NEW);
  const taxCash = rentalIncomeTax(gross, NEW);
  return {
    monthly, gross, taxable, tax, taxCash,
    deduction: gross - taxable,
    diff: taxCash - tax,
    rate: marginalRate(taxable, NEW),
    rateCash: marginalRate(gross, NEW),
    /** Ο φόρος ως ποσοστό των ακαθάριστων, με και χωρίς την έκπτωση. */
    eff: (tax / gross) * 100,
    effCash: (taxCash / gross) * 100,
  };
}
// Οι υποθέσεις του παραδείγματος· τα ποσά τα βγάζει το `bankExample`.
const EX = bankExample(700);
const EX_HIGH = bankExample(1_800);

const H1 = `Ενοίκιο μέσω τράπεζας: τι αλλάζει από ${BANK_FROM}`;
// Τίτλος αναζήτησης 50–60 χαρακτήρων (23/12/2026): το H1 μόνο του ήταν 48.
const TITLE = `Ενοίκιο μέσω τράπεζας: τι αλλάζει στον φόρο από ${BANK_FROM}`;
// Κάτω από 160 χαρακτήρες: τόσα δείχνει η σελίδα αποτελεσμάτων πριν κόψει.
const DESC =
  `Με μετρητά από ${BANK_FROM} ο ιδιοκτήτης χάνει την έκπτωση ${DEDUCTION} και ο ενοικιαστής τις ενισχύσεις `
  + `για το ενοίκιο. Δες τι ισχύει για το ${FIRST_YEAR_BANK_RECEIPT - 1} και το ${FIRST_YEAR_BANK_RECEIPT}.`;
// Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (22/12/2026), 40 με 60 λέξεις, με το παράδειγμα της μηχανής.
const QUICK = `Από ${BANK_FROM_LONG} η τεκμαρτή έκπτωση ${DEDUCTION} στο ενοίκιο κατοικίας δίνεται μόνο αν το ενοίκιο `
  + `μπαίνει σε τραπεζικό λογαριασμό του ιδιοκτήτη (ν. 5222/2025, άρθρο 210). Με μετρητά, στα ${feWhole(EX.monthly)} τον μήνα `
  + `ο φόρος ανεβαίνει ${feWhole(EX.diff)} τον χρόνο. Ο ενοικιαστής χάνει τις κρατικές ενισχύσεις για το ενοίκιο. `
  + `Τα εισοδήματα του ${FIRST_YEAR_BANK_RECEIPT - 2} και του ${FIRST_YEAR_BANK_RECEIPT - 1} δεν επηρεάζονται.`;
const GUIDE = guideAt('/odigos/enoikio-meso-trapezas');
const URL = siteUrl(GUIDE.href);
const RENT_GUIDE = '/odigos/forologia-enoikion-2026';

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, type: 'article', image: shareImage('odigos-enoikio-meso-trapezas') });

// Οι ερωτήσεις τροφοδοτούν ΚΑΙ την ορατή λίστα ΚΑΙ το δομημένο σχήμα, μία πηγή.
const FAQ: GuideFaqItem[] = [
  {
    q: `Από πότε χάνω το ${DEDUCTION} αν εισπράττω μετρητά;`,
    a: `Από την ${BANK_FROM_LONG} (απόφαση ΑΑΔΕ Α.1187/2026, ΦΕΚ Β΄ 5590/17.09.2026). Για τα `
     + 'εισοδήματα του 2025 και του 2026 η έκπτωση δίνεται όπως κι αν εισπράττεται το ενοίκιο.',
  },
  {
    q: 'Πόσο περισσότερος φόρος οφείλεται με μετρητά;',
    a: `Όσο βγαίνει το ${DEDUCTION} των ακαθάριστων ενοικίων επί τον συντελεστή του κλιμακίου. Με `
     + `${feWhole(EX.monthly)} τον μήνα και κλίμακα ${FIRST_YEAR_NEW_BRACKETS} ο φόρος ανεβαίνει από ${feWhole(EX.tax)} σε ${feWhole(EX.taxCash)}, δηλαδή ${feWhole(EX.diff)} τον `
     + `χρόνο. Με ${feWhole(EX_HIGH.monthly)} τον μήνα η διαφορά φτάνει τα ${feWhole(EX_HIGH.diff)}.`,
  },
  {
    q: 'Μετρά η πληρωμή με IRIS;',
    a: 'Ναι, όταν τα χρήματα φτάνουν στον τραπεζικό λογαριασμό που έχει δηλώσει ο ιδιοκτήτης στην ΑΑΔΕ. '
     + 'Το ίδιο ισχύει για την κατάθεση και το έμβασμα. Με μετρητά στο χέρι όχι.',
  },
  {
    q: 'Τι χάνει ο ενοικιαστής αν πληρώνει μετρητά;',
    a: `Από την ${BANK_FROM_LONG} αποκλείεται, για τη μίσθωση αυτή, από κάθε κρατικό ευεργέτημα, ενίσχυση ή επίδομα για μισθώσεις `
     + '(άρθρο 210 παρ. 3 ν. 5222/2025). Τέτοια ενίσχυση είναι και η επιστροφή ενοικίου.',
    link: { href: '/odigos/epistrofi-enoikiou', label: 'Ο οδηγός για την επιστροφή ενοικίου' },
  },
  {
    q: `Παίρνω το ενοίκιο με μετρητά έως τον ${monthAcc(FIRST_MONTH_BANK_RECEIPT - 2)} του ${FIRST_YEAR_BANK_RECEIPT}. Χάνω την έκπτωση;`,
    a: `Όχι για αυτούς τους μήνες. Η υποχρέωση ξεκινά την ${BANK_FROM_LONG} (απόφαση ΑΑΔΕ Α.1187/2026). Για όσα εισπράττονται νωρίτερα, `
     + `η έκπτωση ${DEDUCTION} δεν συνδέεται με τον τρόπο πληρωμής. Από εκεί και πέρα, ό,τι πληρώνεται με μετρητά φορολογείται στο 100%.`,
  },
  {
    q: `Επηρεάζει τη δήλωση που υποβάλλω το ${FIRST_YEAR_BANK_RECEIPT};`,
    a: `Όχι. Η δήλωση του ${FIRST_YEAR_BANK_RECEIPT} αφορά τα εισοδήματα του ${FIRST_YEAR_BANK_RECEIPT - 1}, για τα οποία η έκπτωση ${DEDUCTION} `
     + 'δίνεται ανεξάρτητα από τον τρόπο είσπραξης.',
  },
  {
    q: 'Αλλάζει η κλίμακα φορολογίας των ενοικίων;',
    a: `Όχι με αυτή τη διάταξη. Η κλίμακα ${NEW_SCALE} ορίστηκε με τον ν. 5246/2025 και `
     + `ισχύει για εισοδήματα από το ${FIRST_YEAR_NEW_BRACKETS}. Η τραπεζική είσπραξη είναι ξεχωριστή διάταξη, του `
     + 'ν. 5222/2025, με δική της έναρξη.',
    link: { href: RENT_GUIDE, label: 'Ο οδηγός για τη φορολογία ενοικίων 2026' },
  },
];

// Οι πηγές/νομική βάση, ορατές όπως στα εργαλεία (E-E-A-T). Ίδια διατύπωση με
// τον οδηγό φορολογίας ενοικίων 2026.
const SOURCES: ReactNode[] = [
  <>
    {'Ενοίκιο σε τραπεζικό λογαριασμό: άρθρο 210 '}
    <a href={SRC.law5222.url} target="_blank" rel="noopener noreferrer" className="lp-link" style={LINK_STYLE}>{SRC.law5222.cite}</a>
    {'. Η παρ. 2 προσθέτει παρ. 5 στο άρθρο 39 ΚΦΕ για τον ιδιοκτήτη. Η παρ. 3 αφορά τον ενοικιαστή (σελ. 3571–3572).'}
  </>,
  <>
    {`Έναρξη: ορίστηκε στην 01/04/2026 με το άρθρο 129 παρ. 1 ν. 5264/2025 (ΦΕΚ Α΄ 239/19.12.2025), μετατέθηκε στην 01/10/2026 με το άρθρο 48 ν. 5294/2026 (ΦΕΚ Α΄ 58/08.04.2026) και στην ${BANK_FROM}, για ιδιοκτήτη και ενοικιαστή, με την `}
    <a href={SRC.a1187.url} target="_blank" rel="noopener noreferrer" className="lp-link" style={LINK_STYLE}>{SRC.a1187.cite}</a>
    {'.'}
  </>,
  `Τεκμαρτή έκπτωση ${DEDUCTION}: άρθρο 39 παρ. 3 περ. α΄ ν. 4172/2013 (ΚΦΕ).`,
  <>
    {`Κλίμακα ενοικίων ${FIRST_YEAR_NEW_BRACKETS} (${NEW_SCALE}, όριο ${THRESHOLD}): άρθρο 8 `}
    <a href={LAW_5246_PDF} target="_blank" rel="noopener noreferrer" className="lp-link" style={LINK_STYLE}>ν. 5246/2025 (ΦΕΚ Α΄ 198/11.11.2025)</a>
    {'.'}
  </>,
];

// Οι ενότητες τροφοδοτούν ΚΑΙ τις κεφαλίδες ΚΑΙ τα περιεχόμενα, μία πηγή.
const S = {
  // ΕΠΙΚΕΦΑΛΙΔΕΣ ΣΕ ΜΟΡΦΗ ΕΡΩΤΗΣΗΣ (27/12/2026), όπως στους νεότερους οδηγούς. Τα id μένουν ίδια.
  change: { id: 'ti-allazei', over: '1. Ο κανόνας', title: 'Τι αλλάζει στον φόρο όταν το ενοίκιο πληρώνεται μετρητά;' },
  tenant: { id: 'enoikiastis', over: '2. Ο ενοικιαστής', title: 'Τι χάνει ο ενοικιαστής με τα μετρητά;' },
  when: { id: 'apo-pote', over: '3. Έναρξη', title: 'Από πότε ισχύει;' },
  means: { id: 'meso-trapezas', over: '4. Τρόπος πληρωμής', title: 'Τι μετρά ως πληρωμή μέσω τράπεζας;' },
  years: { id: '2025-2026', over: '5. Μεταβατικά', title: `Τι ισχύει για τα ενοίκια πριν από την ${BANK_FROM_LONG};` },
  example: { id: 'paradeigma', over: '6. Παράδειγμα', title: `Πόσο κοστίζει το ${DEDUCTION} σε ευρώ;` },
  steps: { id: 'vimata', over: '7. Στην πράξη', title: 'Τι κάνει ο ιδιοκτήτης πριν από την έναρξη;' },
} as const;

export default function Page() {
  const jsonLd = guideJsonLd({
    guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: `Είσπραξη ενοικίου κατοικίας μέσω τράπεζας και τεκμαρτή έκπτωση ${DEDUCTION} στον φόρο εισοδήματος`,
  });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: Object.values(S), cta: { href: '/ypologismos-forou-enoikion', action: 'Υπολογισμός του φόρου ενοικίων' } }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        <GuideQuickAnswer>{QUICK}</GuideQuickAnswer>
        <CashRentCalc/>
        <GuideNext guide={GUIDE} tool={{ href: '/ypologismos-forou-enoikion', action: 'Υπολογισμός του φόρου ενοικίων' }} />
        <GuideToc sections={Object.values(S)} />

        {/* Η εισαγωγή δεν ξαναλέει τη «Σύντομη απάντηση» (27/12/2026): η πρώτη της
            παράγραφος ήταν η ίδια πρόταση με άλλη σειρά λέξεων. */}
        <p className="lg-p">
          {'Η διάταξη ψηφίστηκε το 2025 και η έναρξή της μετατέθηκε δύο φορές. Για τα εισοδήματα του 2025 και του 2026 η έκπτωση δίνεται όπως κι αν εισπράττεται το ενοίκιο. Ο οδηγός εξηγεί τι χάνει κάθε πλευρά με τα μετρητά, πόσο κοστίζει σε ευρώ και τι κάνεις πριν από την έναρξη.'}
        </p>

        {/* 1. Τι αλλάζει */}
        <H2 {...S.change} />
        <p className="lg-p">
          {`Νομική βάση: το άρθρο 210 του ν. 5222/2025 πρόσθεσε παρ. 5 στο άρθρο 39 του Κώδικα Φορολογίας Εισοδήματος. Κατά κανόνα, από τα ακαθάριστα ενοίκια αφαιρείται τεκμαρτή δαπάνη ${DEDUCTION} για επισκευές και συντήρηση χωρίς αποδείξεις (άρθρο 39 παρ. 3 περ. α΄ ΚΦΕ), οπότε φορολογείται το ${TAXED_SHARE}. Η νέα παράγραφος θέτει έναν όρο: το ενοίκιο να μπαίνει σε τραπεζικό λογαριασμό του ιδιοκτήτη, δηλωμένο στην ΑΑΔΕ. Αλλιώς η έκπτωση δεν εφαρμόζεται.`}
        </p>
        <p className="lg-p">
          {'Αφορά τα ενοίκια που ο ενοικιαστής δεν περνά ως έξοδο επιχείρησης. Αυτά είναι οι κατοικίες, αλλά και μια θέση στάθμευσης που νοικιάζει ιδιώτης.'}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Με τραπεζική είσπραξη:'}</strong>{` φορολογείται το ${TAXED_SHARE} των ακαθάριστων ενοικίων.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Με μετρητά, από ${BANK_FROM}:`}</strong>{' φορολογείται το 100%.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Η κλίμακα δεν αλλάζει:'}</strong>{` ${rateSeries(NEW)}, με το ${TOP_RATE} μόνο πάνω από τα ${THRESHOLD}. Ορίζεται σε ξεχωριστή διάταξη (ν. 5246/2025), με δική της έναρξη.`}</li>
        </ul>
        <p className="lg-p">
          {'Η κλίμακα και η έκπτωση εξηγούνται αναλυτικά στον οδηγό '}
          <Link href={RENT_GUIDE} className="lp-link" style={LINK_STYLE}>Φορολογία ενοικίων 2026</Link>
          {'.'}
        </p>

        {/* 2. Ο ενοικιαστής (27/12/2026): η παρ. 3 του ίδιου άρθρου έλειπε από τον οδηγό. */}
        <H2 {...S.tenant} />
        <p className="lg-p">
          {`Όποιος πληρώνει ενοίκιο κατοικίας με μετρητά από ${BANK_FROM} αποκλείεται, για τη μίσθωση αυτή, από κάθε κρατικό ευεργέτημα, ενίσχυση ή επίδομα για μισθώσεις (άρθρο 210 παρ. 3 ν. 5222/2025). Τέτοια ενίσχυση είναι και η `}
          <Link href="/odigos/epistrofi-enoikiou" className="lp-link" style={LINK_STYLE}>επιστροφή ενοικίου</Link>
          {`, έως ${feWhole(REBATE.cap)} τον χρόνο συν ${feWhole(REBATE.capPerChild)} για κάθε παιδί.`}
        </p>
        <p className="lg-p">{'Η πληρωμή στην τράπεζα συμφέρει λοιπόν και τις δύο πλευρές.'}</p>

        {/* 3. Από πότε */}
        <H2 {...S.when} />
        <p className="lg-p">
          {`Η κύρωση ξεκινά την ${BANK_FROM_LONG}, με την απόφαση ΑΑΔΕ Α.1187/2026 (ΦΕΚ Β΄ 5590/17.09.2026). Είναι η τρίτη ημερομηνία έναρξης που ορίστηκε:`}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'01/04/2026:'}</strong>{' η αρχική έναρξη, με το άρθρο 129 παρ. 1 του ν. 5264/2025.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'01/10/2026:'}</strong>{' η πρώτη αναβολή, με το άρθρο 48 του ν. 5294/2026.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`${BANK_FROM}:`}</strong>{' η δεύτερη αναβολή. Αυτή ισχύει.'}</li>
        </ul>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
          {`Για το 2027 η κύρωση αφορά μισθώματα που εισπράττονται μετρητά από ${BANK_FROM}. Για το πώς θα χωριστεί η χρονιά στη δήλωση δεν έχει βγει ακόμη οδηγία.`}
        </div>

        {/* 3. Τι μετρά ως πληρωμή μέσω τράπεζας */}
        <H2 {...S.means} />
        <p className="lg-p">
          {'Μετρά πού φτάνουν τα χρήματα: στον τραπεζικό λογαριασμό του ιδιοκτήτη που έχει δηλωθεί στην ΑΑΔΕ. Στην πράξη τον όρο τον καλύπτουν:'}
        </p>
        <ul className="lg-ul">
          <li>{'Η κατάθεση του ενοικίου στον λογαριασμό του ιδιοκτήτη.'}</li>
          <li>{'Το έμβασμα ή η μεταφορά από τον λογαριασμό του ενοικιαστή.'}</li>
          <li>{'Η πληρωμή με IRIS, το σύστημα άμεσων πληρωμών σε πραγματικό χρόνο.'}</li>
        </ul>
        <p className="lg-p">
          {'Τα μετρητά δεν ικανοποιούν τον όρο, ούτε με υπογεγραμμένη απόδειξη.'}
        </p>

        {/* 4. 2025 και 2026 */}
        <H2 {...S.years} />
        <p className="lg-p">
          {`Για τα εισοδήματα του 2025 και του 2026 η τεκμαρτή έκπτωση ${DEDUCTION} δίνεται ανεξάρτητα από τον τρόπο είσπραξης. Ακόμη κι αν ο ενοικιαστής πληρώνει μετρητά μέσα σε αυτά τα έτη, το φορολογητέο μένει στο ${TAXED_SHARE} των ακαθάριστων.`}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Εισοδήματα 2025, δήλωση 2026:'}</strong>{` ισχύουν η κλίμακα ${rateScale(OLD)} και η έκπτωση ${DEDUCTION}.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Εισοδήματα 2026, δήλωση 2027:'}</strong>{` ισχύουν η κλίμακα ${NEW_SCALE} και η έκπτωση ${DEDUCTION}.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Μισθώματα από ${BANK_FROM}:`}</strong>{` η έκπτωση ${DEDUCTION} δίνεται μόνο με τραπεζική είσπραξη.`}</li>
        </ul>
        <p className="lg-p">
          {`Έως την ${BANK_FROM_LONG} ο τρόπος πληρωμής αλλάζει χωρίς φορολογικό κόστος.`}
        </p>

        {/* 5. Παράδειγμα */}
        <H2 {...S.example} />
        <p className="lg-p">
          {`Διαμέρισμα με μηνιαίο ενοίκιο ${feWhole(EX.monthly)} όλο τον χρόνο, μοναδικό εισόδημα από ακίνητα, κλίμακα ${FIRST_YEAR_NEW_BRACKETS}:`}
        </p>
        <AnswerGrid caption={`Ενοίκιο ${feWhole(EX.monthly)} τον μήνα, κλίμακα ${FIRST_YEAR_NEW_BRACKETS}`} head={['Υπολογισμός', 'Μέσω τράπεζας', 'Με μετρητά']} rows={[
          ['Ετήσιο ενοίκιο', feWhole(EX.gross), feWhole(EX.gross)],
          ['Φορολογητέο', `${feWhole(EX.taxable)} (${TAXED_SHARE})`, `${feWhole(EX.gross)} (100%)`],
          ['Συντελεστής', ratePct(EX.rate), ratePct(EX.rateCash)],
          ['Φόρος', feWhole(EX.tax), feWhole(EX.taxCash)],
          ['Φόρος ως ποσοστό του ενοικίου', fpRate(EX.eff), fpRate(EX.effCash)],
        ]} />
        <p className="lg-p">
          <strong style={{ color: 'var(--text-primary)' }}>{`Με μετρητά πληρώνεις ${feWhole(EX.diff)} περισσότερα τον χρόνο.`}</strong>{` Είναι η έκπτωση των ${feWhole(EX.deduction)} επί τον συντελεστή ${ratePct(EX.rateCash)}.`}
        </p>
        <p className="lg-p">
          {`Το κόστος μεγαλώνει με το κλιμάκιο. Με μηνιαίο ενοίκιο ${feWhole(EX_HIGH.monthly)} (ακαθάριστα ${feWhole(EX_HIGH.gross)}) το φορολογητέο είναι ${feWhole(EX_HIGH.taxable)} με την έκπτωση και ${feWhole(EX_HIGH.gross)} χωρίς αυτήν. Ο φόρος ανεβαίνει από ${feWhole(EX_HIGH.tax)} σε ${feWhole(EX_HIGH.taxCash)}, δηλαδή ${feWhole(EX_HIGH.diff)} περισσότερα: τα ${feWhole(EX_HIGH.deduction)} της έκπτωσης φορολογούνται πλέον με ${ratePct(EX_HIGH.rateCash)}.`}
        </p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
          {`Τα ποσά υπολογίζονται με την κλίμακα ${FIRST_YEAR_NEW_BRACKETS}. Η ίδια κλίμακα ισχύει και για τα εισοδήματα του ${FIRST_YEAR_NEW_BRACKETS + 1}. Με άλλα ενοίκια, η έκπτωση που χάνεται φορολογείται με τον ανώτερο συντελεστή που φτάνει ο εκμισθωτής.`}
        </div>


        {/* 6. Βήματα */}
        <H2 {...S.steps} />
        <ul className="lg-ul">
          <li>{'Συμφώνησε με τον ενοικιαστή ότι το ενοίκιο θα κατατίθεται σε λογαριασμό ή θα πληρώνεται με IRIS.'}</li>
          <li>{'Δώσε στον ενοικιαστή το IBAN του λογαριασμού όπου θα εισπράττεις.'}</li>
          <li>{'Δήλωσε τον λογαριασμό στην ΑΑΔΕ. Αν δεν ξέρεις αν είναι ήδη δηλωμένος, ρώτησε τον λογιστή σου.'}</li>
          <li>{'Κράτα αποδεικτικό για κάθε μίσθωμα: την κίνηση του λογαριασμού ή την απόδειξη κατάθεσης.'}</li>
          <li>{`Αν ο ενοικιαστής πληρώνει σήμερα μετρητά, συμφώνησε την αλλαγή πριν από την ${BANK_FROM_LONG}.`}</li>
        </ul>

        {/* 7. Πηγές / νομική βάση */}
        <GuideSources over="8. Τεκμηρίωση" sources={SOURCES} guide={GUIDE} />

        <GuideCta title="Ο φόρος ενοικίων ενός συγκεκριμένου ακινήτου" href="/ypologismos-forou-enoikion" action="Υπολογισμός του φόρου ενοικίων">
          {'Με το ενοίκιο και τους μήνες. Ο υπολογισμός γίνεται στη συσκευή.'}
        </GuideCta>

        {/* Συχνές ερωτήσεις */}
        <GuideFaq title="Ό,τι ρωτούν για το ενοίκιο μέσω τράπεζας" faq={FAQ} />

        <RelatedGuides current={GUIDE} />

        {/* Αποποίηση */}
        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {'Ο παρών οδηγός, όπως και κάθε συνδεδεμένος υπολογισμός, είναι ενδεικτικός. Δεν αποτελεί επίσημο εκκαθαριστικό της ΑΑΔΕ, ούτε φορολογική γνωμοδότηση, ούτε υποκαθιστά λογιστή ή φοροτεχνικό.'}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}
