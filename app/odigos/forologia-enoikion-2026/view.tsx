// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ-ΠΥΛΩΝΑΣ: ΦΟΡΟΛΟΓΙΑ ΕΝΟΙΚΙΩΝ 2026 — η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Τα εργαλεία απαντούν «πόσο», ο οδηγός απαντά «γιατί». Ο ιδιοκτήτης
// που ψάχνει «φορολογία ενοικίων 2026» θέλει να καταλάβει την κλίμακα, την έκπτωση
// και την προϋπόθεση της τράπεζας ΠΡΙΝ βάλει νούμερα. Αυτή η σελίδα το εξηγεί με
// πηγές και δένει με τον υπολογιστή, χωρίς εγγραφή.
//
// ΚΑΘΕ ΑΡΙΘΜΟΣ ΕΙΝΑΙ ΕΠΑΛΗΘΕΥΜΕΝΟΣ και ΚΑΘΕ ΝΟΜΟΣ ΣΩΣΤΑ ΑΠΟΔΟΣΜΕΝΟΣ: η κλίμακα
// (ν. 5246/2025, όριο 36.000€) και η τραπεζική είσπραξη (ν. 5222/2025, κύρωση από
// 1.7.2027 με την Α.1187/2026) είναι ΔΥΟ ΞΕΧΩΡΙΣΤΕΣ διατάξεις — δες lib/billing.
// Ο πίνακας της κλίμακας και τα ποσά των παραδειγμάτων βγαίνουν από τη μηχανή
// (RENTAL_TAX_BRACKETS_2026, rentalIncomeTax), όχι από αντίγραφο.
//
// Server Component για SEO/ταχύτητα. Καμία εξάρτηση από 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { fe, fp, fpRate, feWhole, grDateOf } from '@/lib/core/format';
import { fn } from '@/components/tokens';
import {
  RENTAL_TAX_BRACKETS_2026, rentalIncomeTax, rentalBracketsForYear, FIRST_YEAR_NEW_BRACKETS,
  FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT,
} from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { monthGen } from '@/lib/core/months';
import { ratePct, rateScale, rateSeries, topBracketFrom, bracketSlices } from '../taxText';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import { LAW_5246_PDF } from '../fek';
import { STR_MAX_PROPERTIES, STR_BUSINESS_PROPERTIES } from '../strText';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideTable, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer,
  RelatedGuides, guideJsonLd, LINK_STYLE, type GuideFaqItem, type GlanceFact,
} from '../GuideParts';

// Η τεκμαρτή έκπτωση (άρθρο 39 παρ. 3 περ. α΄ ΚΦΕ) και η έναρξη της τραπεζικής
// είσπραξης, από τις σταθερές που υπολογίζουν, όπως στον οδηγό Airbnb.
const DEDUCTION = fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const TAXED_SHARE = fpRate((1 - PRESUMPTIVE_DEDUCTION_RATE) * 100);
const BANK_FROM = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT);
const BANK_FROM_LONG = `1η ${monthGen(FIRST_MONTH_BANK_RECEIPT - 1)} ${FIRST_YEAR_BANK_RECEIPT}`;

// ΟΛΗ Η ΚΛΙΜΑΚΑ ΚΑΘΕ ΧΡΟΝΙΑΣ, ΟΧΙ ΜΟΝΟ ΤΟ ΝΕΟ ΚΛΙΜΑΚΙΟ. Η πρόταση έλεγε «μπαίνει
// ενδιάμεσα το 25%» και άφηνε να εννοηθεί ότι τα άλλα όρια μένουν· μετακινούνται
// και το 35% και το 45%. Γράφεται από τον ίδιο πίνακα που υπολογίζει.
const scaleText = (year: number) => {
  const parts = rentalBracketsForYear(year).map(b => (b.to === Infinity
    ? `${fpRate(b.rate * 100)} πάνω από ${feWhole(b.from)}`
    : `${fpRate(b.rate * 100)} έως ${feWhole(b.to)}`));
  return `${parts.slice(0, -1).join(', ')} και ${parts[parts.length - 1]}`;
};
const OLD_YEAR = FIRST_YEAR_NEW_BRACKETS - 1;

// ΟΙ ΑΡΙΘΜΟΙ ΤΗΣ ΚΛΙΜΑΚΑΣ ΣΤΟ ΚΕΙΜΕΝΟ, ΑΠΟ ΤΑ ΚΛΙΜΑΚΙΑ (07/10/2026). Το «15 / 25 /
// 35 / 45%», το «όριο 36.000€» και το «έως το 2025 σταματούσε στις 35.000€»
// ήταν γραμμένα με το χέρι σε έξι σημεία, δίπλα στον πίνακα που τα υπολογίζει.
const NEW = RENTAL_TAX_BRACKETS_2026;
const OLD = rentalBracketsForYear(OLD_YEAR);
const NEW_SCALE = rateScale(NEW);
/** Το όριο του ανώτερου κλιμακίου: πάνω από αυτό ισχύει ο ανώτερος συντελεστής. */
const THRESHOLD = topBracketFrom(NEW);
const TOP_RATE = ratePct(NEW[NEW.length - 1].rate);
/** Το κλιμάκιο κάτω από το ανώτερο, όπως ήταν πριν και όπως είναι τώρα. */
const BELOW_TOP = NEW[NEW.length - 2];
const BELOW_TOP_OLD = OLD[OLD.length - 2];

// ΧΩΡΙΣ «ΠΛΗΡΗΣ ΟΔΗΓΟΣ». Ο οδηγός δεν καλύπτει συνιδιοκτησία, υπεκμίσθωση ή
// δωρεάν παραχώρηση· ο τίτλος λέει τι καλύπτει αντί να υπόσχεται πληρότητα.
const H1 = `Φορολογία ενοικίων 2026: κλίμακα, έκπτωση ${DEDUCTION}, τράπεζα`;
const TITLE = H1;
// Κάτω από 160 χαρακτήρες: τόσα δείχνει η σελίδα αποτελεσμάτων πριν κόψει. Με
// τους 249 της πρώτης γραφής κοβόταν ακριβώς η ημερομηνία της τραπεζικής είσπραξης.
const DESC =
  `Πώς φορολογούνται τα ενοίκια το 2026: κλίμακα ${NEW_SCALE}, τεκμαρτή έκπτωση ${DEDUCTION} `
  + `και τραπεζική είσπραξη από ${BANK_FROM}. Με λυμένα παραδείγματα.`;
const GUIDE = guideAt('/odigos/forologia-enoikion-2026');
const URL = siteUrl(GUIDE.href);

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, type: 'article', image: shareImage('odigos-forologia-enoikion-2026') });

// Οι ερωτήσεις τροφοδοτούν ΚΑΙ την ορατή λίστα ΚΑΙ το δομημένο σχήμα — μία πηγή.
const FAQ: GuideFaqItem[] = [
  {
    q: `Ισχύει η νέα κλίμακα στη δήλωση του ${FIRST_YEAR_NEW_BRACKETS} (εισοδήματα ${OLD_YEAR});`,
    a: 'Όχι. Σύμφωνα με το άρθρο 47 παρ. 3 του ν. 5246/2025, η νέα κλίμακα εφαρμόζεται '
     + `για εισοδήματα από το φορολογικό έτος ${FIRST_YEAR_NEW_BRACKETS}, που δηλώνονται το ${FIRST_YEAR_NEW_BRACKETS + 1}. Για τα εισοδήματα `
     + `του ${OLD_YEAR} ισχύει ακόμη η προηγούμενη κλίμακα (${rateScale(OLD)}).`,
  },
  {
    q: `Φορολογείται όλο το ενοίκιο με ${ratePct(NEW[1].rate)} ή ${ratePct(NEW[2].rate)};`,
    a: 'Όχι. Η φορολόγηση είναι κλιμακωτή: κάθε τμήμα του εισοδήματος φορολογείται με τον '
     + `δικό του συντελεστή. Μόνο το ποσό πάνω από τα ${feWhole(THRESHOLD)} φτάνει στο ${TOP_RATE}.`,
  },
  {
    q: `Η έκπτωση ${DEDUCTION} θέλει αποδείξεις;`,
    a: 'Όχι για την τεκμαρτή δαπάνη της περ. α΄ της παρ. 3 του άρθρου 39 ΚΦΕ: αναγνωρίζεται '
     + `ποσοστό ${DEDUCTION} για επισκευές και συντήρηση χωρίς να χρειάζονται δικαιολογητικά.`,
  },
  {
    q: `Από πότε χάνω το ${DEDUCTION} αν εισπράττω μετρητά;`,
    a: 'Η προϋπόθεση της τραπεζικής είσπραξης θεσπίστηκε με το άρθρο 210 του ν. 5222/2025, '
     + `αλλά η έναρξη των κυρώσεων μετατέθηκε στην ${BANK_FROM_LONG} (απόφαση ΑΑΔΕ Α.1187/2026). `
     + `Για τα εισοδήματα του ${FIRST_YEAR_BANK_RECEIPT - 2} και του ${FIRST_YEAR_BANK_RECEIPT - 1} η έκπτωση δίνεται όπως κι αν εισπράττεται το ενοίκιο.`,
  },
  {
    // ΔΥΟ ΟΔΗΓΟΙ, ΑΝΤΙΘΕΤΕΣ ΑΠΑΝΤΗΣΕΙΣ ΚΑΙ ΟΙ ΔΥΟ ΣΤΟ ΔΟΜΗΜΕΝΟ ΣΧΗΜΑ. Εδώ
    // έλεγε «Όχι απευθείας», ενώ ο οδηγός Airbnb λέει ίδια κλίμακα και ίδιο 5%.
    // Για τον φόρο εισοδήματος ισχύει το δεύτερο· τα τέλη είναι το επιπλέον.
    q: 'Ισχύει το ίδιο για βραχυχρόνια μίσθωση;',
    // ΚΑΙ Η ΠΡΟΫΠΟΘΕΣΗ ΟΛΟΚΛΗΡΗ (20.10.2026). Έγραφε μόνο «αν δεν παρέχεις
    // υπηρεσίες ξενοδοχειακού τύπου» και παρέλειπε το όριο των ακινήτων, που
    // ο οδηγός Airbnb και η μηχανή (`STR_INDIVIDUAL_MAX_PROPERTIES`) τηρούν.
    a: `Για τον φόρο εισοδήματος ναι, για φυσικό πρόσωπο με ${STR_MAX_PROPERTIES} βραχυχρόνιας `
     + 'που δεν παρέχει υπηρεσίες πέρα από τα κλινοσκεπάσματα: ίδια '
     + `κλίμακα και ίδια τεκμαρτή έκπτωση ${DEDUCTION}. Από ${STR_BUSINESS_PROPERTIES} το εισόδημα είναι `
     + 'επιχειρηματικό. Επιπλέον, η βραχυχρόνια έχει δικά της '
     + 'τέλη: το τέλος ανθεκτικότητας στην κλιματική κρίση (ΤΑΚΚ) και, για ορισμένους, το τέλος '
     + 'παρεπιδημούντων.',
    link: { href: '/odigos/airbnb-takk-2026', label: 'Ο οδηγός για Airbnb και ΤΑΚΚ' },
  },
  {
    q: 'Ο ΕΝΦΙΑ αφαιρείται από τα ενοίκια;',
    a: 'Όχι. Ο ΕΝΦΙΑ είναι φόρος κατοχής και υπολογίζεται χωριστά· δεν εκπίπτει από το '
     + 'εισόδημα ενοικίων.',
    link: { href: '/odigos/pos-ypologizetai-o-enfia', label: 'Πώς υπολογίζεται ο ΕΝΦΙΑ' },
  },
];

// Η κλίμακα ενοικίων 2026, από την ίδια κλίμακα που υπολογίζει.
//
// ΚΑΙ ΓΡΑΜΜΕΝΗ ΟΠΩΣ ΣΤΟΝ ΥΠΟΛΟΓΙΣΤΗ. Το `bracketRows` τυπώνει
// «12.001,00 – 24.000,00€» και «25,00%»· ο υπολογιστής που ο οδηγός στέλνει
// τον αναγνώστη γράφει «12.000 – 24.000€» και «25%», όπως τα γράφει ο νόμος
// και οι συχνές ερωτήσεις. Δύο γραφές της ίδιας κλίμακας στο ίδιο πέρασμα
// διαβάζονται σαν δύο κλίμακες. Το `bracketRows` μένει όπως είναι για τους
// άλλους αναγνώστες του· εδώ τα όρια γράφονται με τους μορφοποιητές του
// υπολογιστή (RentTaxCalculator.tsx).
const SCALE = RENTAL_TAX_BRACKETS_2026.map(b => [
  b.to === Infinity ? `Πάνω από ${feWhole(b.from)}` : `${fn(b.from)} – ${feWhole(b.to)}`,
  fpRate(b.rate * 100),
] as const);

// Οι πηγές/νομική βάση, ορατές όπως στα εργαλεία (E-E-A-T). Ο νόμος της
// κλίμακας γίνεται σύνδεσμος στο ΦΕΚ του (app/odigos/fek.ts).
const SOURCES: ReactNode[] = [
  <>
    {`Κλίμακα ενοικίων 2026 (${NEW_SCALE}, όριο ${feWhole(THRESHOLD)}): άρθρο 8 `}
    <a href={LAW_5246_PDF} target="_blank" rel="noopener noreferrer" className="lp-link" style={LINK_STYLE}>ν. 5246/2025 (ΦΕΚ Α΄ 198/11.11.2025)</a>
    {' · έναρξη ισχύος άρθρο 47 παρ. 3.'}
  </>,
  `Τεκμαρτή έκπτωση ${DEDUCTION}: άρθρο 39 παρ. 3 περ. α΄ ν. 4172/2013 (ΚΦΕ).`,
  `Τραπεζική είσπραξη μισθωμάτων: άρθρο 210 ν. 5222/2025 (ΦΕΚ Α΄ 134/28.07.2025), που προσθέτει παρ. 5 στο άρθρο 39 ΚΦΕ · η έναρξη ορίστηκε στην 01/04/2026 με το άρθρο 129 παρ. 1 ν. 5264/2025 (ΦΕΚ Α΄ 239/19.12.2025), μετατέθηκε στην 01/10/2026 με το άρθρο 48 ν. 5294/2026 (ΦΕΚ Α΄ 58/08.04.2026) και στην ${BANK_FROM} με την απόφαση ΑΑΔΕ Α.1187/2026 (ΦΕΚ Β΄ 5590/17.09.2026).`,
];

// Η χρονική πορεία της τραπεζικής είσπραξης, από τη θέσπιση ως την ισχύουσα έναρξη.
const TIMELINE: { step: string; what: string; source: string }[] = [
  { step: 'Θέσπιση', what: 'Προσθήκη παρ. 5 στο άρθρο 39 ΚΦΕ', source: 'ν. 5222/2025, άρθρο 210' },
  { step: 'Αρχική έναρξη', what: '01/04/2026', source: 'ν. 5264/2025, άρθρο 129 παρ. 1 · ΦΕΚ Α΄ 239/19.12.2025' },
  // ΤΟ ΕΝΔΙΑΜΕΣΟ ΒΗΜΑ ΕΛΕΙΠΕ. Επιβεβαιώθηκε από την ομάδα Grok σε αναδημοσίευση
  // του πρωτογενούς και από δεύτερη ανεξάρτητη βάση (25.09.2026).
  { step: 'Πρώτη μετάθεση', what: '01/10/2026', source: 'ν. 5294/2026, άρθρο 48 · ΦΕΚ Α΄ 58/08.04.2026' },
  { step: 'Δεύτερη μετάθεση · ισχύουσα έναρξη', what: BANK_FROM, source: 'Α.1187/2026 · ΦΕΚ Β΄ 5590/17.09.2026' },
];

// ── ΤΑ ΠΑΡΑΔΕΙΓΜΑΤΑ, ΑΠΟ ΤΗ ΜΗΧΑΝΗ ─────────────────────────────────────────
// Ένα σχήμα για όλα: ακαθάριστα, έκπτωση, φορολογητέο, φόρος, πραγματικός
// συντελεστής. Ήταν τρεις μορφές (γραμμή με τελείες, λίστα, παράγραφοι Α/Β/Γ)
// με το € άλλοτε γραμμένο και άλλοτε όχι.
function example(gross: number, deduction = true) {
  const ded = deduction ? gross * PRESUMPTIVE_DEDUCTION_RATE : 0;
  const taxable = gross - ded;
  const tax = rentalIncomeTax(taxable, RENTAL_TAX_BRACKETS_2026);
  return { gross, ded, taxable, tax, eff: (tax / gross) * 100 };
}
type Example = ReturnType<typeof example>;
const ROW_LABELS: [string, (e: Example) => string][] = [
  ['Ακαθάριστα', e => fe(e.gross)],
  [`Έκπτωση ${DEDUCTION}`, e => fe(e.ded)],
  ['Φορολογητέο', e => fe(e.taxable)],
  ['Φόρος', e => fe(e.tax)],
  ['Πραγματικός συντελεστής επί των ακαθάριστων', e => fp(e.eff)],
];
const exampleRows = (e: Example) => ROW_LABELS.map(([k, v]) => [k, v(e)] as const);

// Οι υποθέσεις των παραδειγμάτων· όλα τα υπόλοιπα ποσά βγαίνουν από τη μηχανή.
const EX1_MONTHLY = 650;
const EX2_MONTHLY = 1_800;
const EX3_GROSS = 40_000;
const EX1 = example(EX1_MONTHLY * 12);
const EX2 = example(EX2_MONTHLY * 12);
const EX3_WITH = example(EX3_GROSS);
const EX3_WITHOUT = example(EX3_GROSS, false);
/** Το παράδειγμα 2 κομμένο στα κλιμάκιά του: «τα πρώτα 12.000€ με 15% (1.800€)…». */
const [EX2_LOW, EX2_HIGH] = bracketSlices(EX2.taxable, NEW);

// Οι ενότητες τροφοδοτούν ΚΑΙ τις κεφαλίδες ΚΑΙ τα περιεχόμενα — μία πηγή.
// ΕΠΙΚΕΦΑΛΙΔΕΣ ΣΕ ΜΟΡΦΗ ΕΡΩΤΗΣΗΣ (21/12/2026), όπως τις πληκτρολογεί ο
// ιδιοκτήτης· η ενότητα είναι η απάντηση. Τα id μένουν ίδια.
const S = {
  scale: { id: 'klimaka', over: '1. Η κλίμακα', title: 'Ποια είναι η κλίμακα φορολογίας ενοικίων;' },
  deduction: { id: 'ekptosi', over: '2. Δαπάνες', title: 'Πόση είναι η τεκμαρτή έκπτωση;' },
  bank: { id: 'trapeziki-eispraxi', over: '3. Τρόπος πληρωμής', title: 'Πρέπει το ενοίκιο να πληρώνεται μέσω τράπεζας;' },
  examples: { id: 'paradeigmata', over: '4. Στην πράξη', title: 'Πόσο φορολογείται το ενοίκιο; Τρία παραδείγματα' },
} as const;

/** «Με μια ματιά»: η κλίμακα, το όριο, η έκπτωση και η τράπεζα, από το greekTax και το presumptive. */
const GLANCE: readonly GlanceFact[] = [
  { k: `Κλίμακα ${FIRST_YEAR_NEW_BRACKETS}`, v: NEW_SCALE },
  { k: `Συντελεστής ${TOP_RATE}`, v: `πάνω από ${feWhole(THRESHOLD)}` },
  { k: 'Τεκμαρτή έκπτωση', v: DEDUCTION },
  { k: 'Μέσω τράπεζας', v: `από ${BANK_FROM}` },
];

/**
 * Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (21/12/2026): 40 με 60 λέξεις με το έτος, τη νομική βάση
 * και την κλίμακα από τον πίνακα που υπολογίζει.
 */
const QUICK = `Για εισοδήματα του φορολογικού έτους ${FIRST_YEAR_NEW_BRACKETS}, τα ενοίκια φορολογούνται χωριστά από τον μισθό, `
  + `με κλίμακα ${rateSeries(NEW)} (${TOP_RATE} πάνω από ${feWhole(THRESHOLD)}· άρθρο 40 παρ. 4 ΚΦΕ, όπως άλλαξε με τον νόμο 5246/2025). `
  + `Φορολογείται από το πρώτο ευρώ το ${TAXED_SHARE} των ακαθάριστων μισθωμάτων, μετά την τεκμαρτή έκπτωση ${DEDUCTION}.`;

export default function Page() {
  const jsonLd = guideJsonLd({
    guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: 'Φορολογία εισοδήματος από ακίνητη περιουσία στην Ελλάδα',
  });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: Object.values(S), cta: { href: '/ypologismos-forou-enoikion', action: 'Υπολογισμός του φόρου ενοικίων' }, glance: GLANCE, guide: GUIDE }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        <GuideQuickAnswer>{QUICK}</GuideQuickAnswer>
        <GuideToc sections={Object.values(S)} />

        {/* ΧΩΡΙΣ ΕΙΣΑΓΩΓΗ ΠΟΥ ΞΑΝΑΛΕΕΙ ΤΗΝ ΑΠΑΝΤΗΣΗ (27/12/2026). Η παράγραφος εδώ
            επαναλάμβανε την κλίμακα και το έτος της «Σύντομης απάντησης»· η μόνη
            νέα πρότασή της, η σύγκριση με την προηγούμενη χρονιά, πήγε στην ενότητα 1. */}

        {/* 1. Η κλίμακα 2026 */}
        <H2 {...S.scale} />
        <p className="lg-p">
          {`Νομική βάση: άρθρο 8 ν. 5246/2025, που τροποποιεί την παρ. 4 του άρθρου 40 του Κώδικα Φορολογίας Εισοδήματος (ν. 4172/2013). Έναρξη ισχύος για εισοδήματα από το φορολογικό έτος ${FIRST_YEAR_NEW_BRACKETS}.`}
        </p>
        <GuideTable caption="Εισόδημα από ακίνητη περιουσία (ανά έτος)"
          head={['Εισόδημα', 'Συντελεστής']} min="280px" rows={SCALE} />
        <ul className="lg-ul" style={{ marginTop: 16 }}>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Η φορολόγηση είναι κλιμακωτή:'}</strong>{' κάθε τμήμα του φορολογητέου εισοδήματος φορολογείται με τον δικό του συντελεστή.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Δεν υπάρχει αφορολόγητο όριο, όπως στους μισθούς:'}</strong>{` από το πρώτο ευρώ ισχύει το ${ratePct(NEW[0].rate)}.`}</li>
          <li>{`Το φορολογητέο ποσό είναι συνήθως το ${TAXED_SHARE} των ακαθάριστων μισθωμάτων (δες την επόμενη ενότητα).`}</li>
        </ul>
        <p className="lg-p">
          {`Έως και το φορολογικό έτος ${OLD_YEAR} ίσχυε η κλίμακα: ${scaleText(OLD_YEAR)}. Από το ${FIRST_YEAR_NEW_BRACKETS} ισχύει η κλίμακα: ${scaleText(FIRST_YEAR_NEW_BRACKETS)}. Το ${ratePct(BELOW_TOP.rate)} καλύπτει πλέον έως και τις ${feWhole(BELOW_TOP.to)} φορολογητέου εισοδήματος (έως το ${OLD_YEAR} σταματούσε στις ${feWhole(BELOW_TOP_OLD.to)}).`}
        </p>

        {/* 2. Τεκμαρτή έκπτωση 5% */}
        <H2 {...S.deduction} />
        <p className="lg-p">
          {`Νομική βάση: άρθρο 39 παρ. 3 περ. α΄ ν. 4172/2013 (ΚΦΕ). Για φυσικό πρόσωπο που εκμισθώνει ή παραχωρεί ακίνητο, εκπίπτει ποσοστό πέντε τοις εκατό (${DEDUCTION}) για δαπάνες επισκευής, συντήρησης, ανακαίνισης ή άλλες πάγιες και λειτουργικές δαπάνες, χωρίς να χρειάζονται αποδείξεις.`}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Ακαθάριστα ενοίκια έτους:'}</strong>{' Ε'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Τεκμαρτή έκπτωση:'}</strong>{` ${fn(PRESUMPTIVE_DEDUCTION_RATE, 2)} × Ε`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Φορολογητέο (κατά κανόνα):'}</strong>{` ${fn(1 - PRESUMPTIVE_DEDUCTION_RATE, 2)} × Ε`}</li>
        </ul>

        {/* 3. Τραπεζική είσπραξη */}
        <H2 {...S.bank} />
        <p className="lg-p">
          {`Νομική βάση: άρθρο 210 του ν. 5222/2025 (ΦΕΚ Α΄ 134/28.07.2025), που πρόσθεσε παρ. 5 στο άρθρο 39 ΚΦΕ. Αν το μίσθωμα δεν εξοφληθεί σε τραπεζικό λογαριασμό του εκμισθωτή που έχει δηλωθεί στην ΑΑΔΕ, δεν εφαρμόζεται η περ. α΄ της παρ. 3· χάνεται η τεκμαρτή έκπτωση ${DEDUCTION}.`}
          {' Τι μετρά ως πληρωμή μέσω τράπεζας και τι γίνεται με τα μετρητά το εξηγεί ο οδηγός '}
          <Link href="/odigos/enoikio-meso-trapezas" className="lp-link" style={LINK_STYLE}>Ενοίκιο μέσω τράπεζας</Link>.
        </p>
        <div className="po-table-box" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            {/* Η ΠΗΓΗ ΜΕΣΑ ΣΤΟ ΚΕΛΙ, ΟΧΙ ΣΕ ΤΡΙΤΗ ΣΤΗΛΗ. Με τρεις στήλες και ελάχιστο
                420 μέσα σε κουτί 358, στα 390 κοβόταν η πηγή και οι ετικέτες
                έσπαγαν στη μέση της λέξης («μετάθεσ/η», «Τρέχουσ/α»). */}
            <table className="po-table po-stack" style={{ '--tbl-min': '280px' } as CSSProperties}>
              <caption>Χρονική πορεία της διάταξης</caption>
              <thead>
                <tr><th scope="col">Στάδιο</th><th scope="col">Τι ορίζει και πού</th></tr>
              </thead>
              <tbody>
                {TIMELINE.map(t => (
                  <tr key={t.step}>
                    <th scope="row">{t.step}</th>
                    <td className="po-stack-full">{t.what}<span style={{ display: 'block', marginTop: 2, fontSize: 12, color: 'var(--text-tertiary)' }}>{t.source}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {/* «Η ΚΛΙΜΑΚΑ ΙΣΧΥΕΙ ΚΑΝΟΝΙΚΑ ΤΟ 2025» ΔΙΑΒΑΖΟΤΑΝ ΩΣ Η ΝΕΑ. Αμέσως μετά τον
            πίνακα του 2026 έμοιαζε να λέει ότι η νέα κλίμακα πιάνει και το 2025.
            Η σημείωση αφορά μόνο το 5%· η κλίμακα κάθε χρονιάς λέγεται πιο πάνω. */}
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
          {`Για τα εισοδήματα του ${FIRST_YEAR_BANK_RECEIPT - 2} και του ${FIRST_YEAR_BANK_RECEIPT - 1} η τεκμαρτή έκπτωση ${DEDUCTION} δίνεται όπως κι αν εισπράττεται το ενοίκιο. Η κύρωση «χωρίς τραπεζική είσπραξη, χωρίς ${DEDUCTION}» ξεκινά την ${BANK_FROM_LONG}.`}
        </div>

        {/* 4. Παραδείγματα */}
        <H2 {...S.examples} />
        <p className="lg-p" style={{ marginBottom: 8 }}>
          {`Υποθέσεις: φυσικό πρόσωπο, μακροχρόνια μίσθωση, τεκμαρτή έκπτωση ${DEDUCTION}, κλίμακα ${FIRST_YEAR_NEW_BRACKETS}.`}
        </p>

        <h3 style={eg}>Παράδειγμα 1: μηνιαίο ενοίκιο {feWhole(EX1_MONTHLY)} (ετήσιο {feWhole(EX1.gross)})</h3>
        <p className="lg-p">{`Όλο το φορολογητέο μένει στο κλιμάκιο ${ratePct(NEW[0].rate)}.`}</p>
        <GuideTable caption="Παράδειγμα 1" head={['Υπολογισμός', 'Αποτέλεσμα']} min="260px" rows={exampleRows(EX1)} />

        <h3 style={eg}>Παράδειγμα 2: μηνιαίο ενοίκιο {feWhole(EX2_MONTHLY)} (ετήσιο {feWhole(EX2.gross)})</h3>
        <p className="lg-p">
          {`Τα πρώτα ${feWhole(EX2_LOW.width)} φορολογούνται με ${ratePct(EX2_LOW.rate)} (${feWhole(EX2_LOW.tax)}) και τα υπόλοιπα ${feWhole(EX2_HIGH.width)} με ${ratePct(EX2_HIGH.rate)} (${feWhole(EX2_HIGH.tax)}).`}
        </p>
        <GuideTable caption="Παράδειγμα 2" head={['Υπολογισμός', 'Αποτέλεσμα']} min="260px" rows={exampleRows(EX2)} />

        <h3 style={eg}>Παράδειγμα 3: το όριο των {feWhole(THRESHOLD)}</h3>
        <p className="lg-p">
          {`Με φορολογητέο ακριβώς ${feWhole(THRESHOLD)} ο φόρος είναι ${feWhole(rentalIncomeTax(THRESHOLD, RENTAL_TAX_BRACKETS_2026))}, χωρίς καθόλου ${TOP_RATE}. Πάνω από εκεί, ακαθάριστα ${feWhole(EX3_WITH.gross)} με και χωρίς την έκπτωση ${DEDUCTION}:`}
        </p>
        {/* ΙΔΙΟ ΠΛΑΤΟΣ ΚΑΙ ΙΔΙΑ ΟΨΗ ΜΕ ΤΑ ΠΑΡΑΔΕΙΓΜΑΤΑ 1 ΚΑΙ 2 (02.11.2026): τα δύο
            πρώτα κάθονταν στο στενό μέτρο της `.gd-table` και το τρίτο σε όλη τη
            στήλη. Τρεις στήλες χωρούν στο ίδιο μέτρο (ελάχιστο 320). */}
        <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ '--tbl-min': '320px' } as CSSProperties}>
              <caption>Παράδειγμα 3</caption>
              <thead>
                <tr>
                  <th scope="col">Υπολογισμός</th>
                  <th scope="col" className="num">Με έκπτωση {DEDUCTION}</th>
                  <th scope="col" className="num">Χωρίς έκπτωση</th>
                </tr>
              </thead>
              <tbody>
                {ROW_LABELS.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td className="num" data-label={`Με έκπτωση ${DEDUCTION}`}>{v(EX3_WITH)}</td>
                    <td className="num" data-label="Χωρίς έκπτωση">{v(EX3_WITHOUT)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {/* Η ΣΤΗΛΗ «ΧΩΡΙΣ ΕΚΠΤΩΣΗ» ΔΕΝ ΑΦΟΡΑ ΤΟ 2025. Έλεγε «για 2025-2026
            εφαρμόζεται η περίπτωση Β», με ποσά της κλίμακας 2026· με την κλίμακα
            του 2025 τα ίδια ακαθάριστα δίνουν άλλο φόρο. */}
        <p className="lg-p" style={{ marginTop: 16 }}>
          {`Διαφορά ${feWhole(EX3_WITHOUT.tax - EX3_WITH.tax)}. Η στήλη «Χωρίς έκπτωση» δείχνει τον φόρο όταν όλο το ενοίκιο της χρονιάς εισπράττεται μετρητά, όπως θα ισχύει από το ${FIRST_YEAR_BANK_RECEIPT + 1}· το ${FIRST_YEAR_BANK_RECEIPT} η κύρωση αφορά μόνο όσα εισπράττονται από την 1η ${monthGen(FIRST_MONTH_BANK_RECEIPT - 1)}. Για τα εισοδήματα του ${FIRST_YEAR_BANK_RECEIPT - 1} ισχύει η στήλη με την έκπτωση.`}
        </p>


        {/* 5. Πηγές / νομική βάση */}
        <GuideSources over="5. Τεκμηρίωση" sources={SOURCES} guide={GUIDE} />

        <GuideCta title="Ο φόρος ενοικίων ενός συγκεκριμένου ακινήτου" href="/ypologismos-forou-enoikion" action="Υπολογισμός του φόρου ενοικίων">
          {'Με το ενοίκιο και τους μήνες. Ο υπολογισμός γίνεται στη συσκευή. Ο ΕΝΦΙΑ βγαίνει χωριστά, στον '}
          <Link href="/ypologismos-enfia" className="lp-link" style={LINK_STYLE}>υπολογισμό ΕΝΦΙΑ</Link>
          {'. Τα δύο μαζί, ως ποσοστό της αξίας του ακινήτου, φαίνονται στην '}
          <Link href="/kathari-apodosi" className="lp-link" style={LINK_STYLE}>καθαρή απόδοση</Link>
          {'. Πού γράφεται το ενοίκιο στη δήλωση το δείχνει η '}
          <Link href="/symplirosi-e2" className="lp-link" style={LINK_STYLE}>συμπλήρωση του Ε2</Link>.
        </GuideCta>

        {/* Συχνές ερωτήσεις */}
        <GuideFaq title="Ό,τι ρωτούν για τον φόρο ενοικίων" faq={FAQ} />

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

const eg: CSSProperties = {
  fontSize: 16, fontWeight: 680, letterSpacing: '-0.01em', color: 'var(--text-primary)',
  margin: '22px 0 6px',
};
