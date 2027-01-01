// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: ΕΚΠΤΩΣΗ ΦΟΡΟΥ ΓΙΑ ΑΝΑΚΑΙΝΙΣΗ (άρθρο 39Β ν. 4172/2013), η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο ιδιοκτήτης ακούει για «έκπτωση 40%» και υπολογίζει ένα
// όφελος δυόμισι φορές μικρότερο από αυτό που δικαιούται. Το 40% με μέγιστο
// 6.400€ ήταν ο κανόνας του αρχικού άρθρου 39Β, για δαπάνες 2020 έως 2022. Από
// 1.1.2024 το άρθρο αντικαταστάθηκε με τον ν. 5073/2023: η μείωση του φόρου
// ΙΣΟΥΤΑΙ με την επιλέξιμη δαπάνη, έως 16.000€ συνολικά για όλα τα έτη,
// ισόποσα σε πέντε έτη. Το ίδιο λάθος το έκανε κάποτε και το δικό μας κείμενο
// (βλ. το σχόλιο της εγγραφής `renovation-39b` στο lib/accounting/updates2026.ts).
//
// ΑΠΟ ΠΟΥ ΕΡΧΕΤΑΙ ΚΑΘΕ ΓΕΓΟΝΟΣ.
//   · Μείωση ίση με τη δαπάνη, όριο 16.000€ για όλα τα έτη, πέντε έτη, 3.200€
//     τον χρόνο, όχι πάνω από τον φόρο του έτους, υλικά έως το 1/3 των
//     υπηρεσιών, παράθυρο 01.01.2024 έως 31.12.2026: lib/accounting/renovation39b.ts,
//     με πηγές τον ν. 5073/2023 και την ΚΥΑ Α.1153/2025 (ΦΕΚ Β΄ 5933/05.11.2025).
//     Οι αριθμοί της σελίδας βγαίνουν από τις σταθερές και τη `renovationCredit`.
//   · Ενεργειακή, λειτουργική και αισθητική αναβάθμιση: lib/accounting/advisory.ts
//     (`renovation-credit`) και lib/property/plan.ts (`tax-credit`).
//   · Μετρητά σημαίνει καμία έκπτωση, τιμολόγιο στο ΑΦΜ, αναλυτική προσφορά:
//     lib/property/plan.ts (`reno-rule-cash`, `reno-rule-quotes`, `tax-credit`).
//   · «Ανακαινίζω 2026» (δράση «Ανακαίνιση Κατοικίας») ως επιδότηση: ποσοστά,
//     όρια, ημερομηνίες και σύνδεσμος από το lib/accounting/anakainisi2026.ts
//     (ΚΥΑ 86272/ΕΞ2026, ΦΕΚ Β΄ 3058/02.06.2026)· η σειρά έγκριση πριν από
//     εργασία: lib/property/plan.ts (`anakainizo`, `reno-rule-order`).
//
// ΤΑ ΕΤΗ ΚΑΙ Η ΗΜΕΡΟΜΗΝΙΑ ΓΡΑΦΟΝΤΑΙ ΠΛΕΟΝ, ΓΙΑΤΙ ΥΠΑΡΧΕΙ ΠΗΓΗ. Η προηγούμενη
// εκδοχή τα απέφευγε επειδή είχαν αλλάξει επανειλημμένα. Η ΚΥΑ Α.1153/2025 τα
// ορίζει ρητά· αν αλλάξουν ξανά, αλλάζουν στο renovation39b.ts.
//
// Server Component για SEO και ταχύτητα. Καμία εξάρτηση από 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { feWhole, fn, fpRate } from '@/lib/core/format';
import { ANAK_NAME, ANAK_KYA, ANAK_KYA_AMEND, ANAK_KYA_AMEND2, ANAK_RATES_TEXT, ANAK_CAP_TEXT, ANAK_OTHER_TEXT, ANAK_SCOPE_TEXT, ANAK_OBLIGATION_TEXT, ANAK_FUNDING_CALL, ANAK_FUNDING_CLOSED_FROM, ANAK_FUNDING_CLOSED_TO, ANAK_HREF, ANAK_RENT_FIXED_YEARS, ANAK_WORKS_BY, ANAK_WORKS_MONTHS, ANAK_YEARS, anakFundingLine, anakFundingState, anakStatusText } from '@/lib/accounting/anakainisi2026';
import {
  renovationCap, renovationCredit, RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_FROM, RENO_39B_TO,
  RENO_39B_LAW, RENO_39B_KYA, RENO_39B_KYA_BASE, RENO_39B_OLD_RATE, RENO_39B_MATERIALS_SHARE,
  RENO_39B_EXTENSION, RENO_39B_KYA_NOTE,
} from '@/lib/accounting/renovation39b';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer, GuideNext,
  RelatedGuides, guideJsonLd, LINK_STYLE, type GuideFaqItem, type GlanceFact,
} from '../GuideParts';

const CAP = feWhole(RENO_39B_CAP);
const PER_YEAR = feWhole(RENO_39B_PER_YEAR);
// Τα δύο παραδείγματα, υπολογισμένα από τον ίδιο κανόνα που διαβάζει η εφαρμογή.
const EX1 = { services: 12000, materials: 4000 };
const EX2 = { services: 9000, materials: 5000 };
const R1 = renovationCredit(EX1);
const R2 = renovationCredit(EX2);
// Η δαπάνη πάνω από το όριο: 25.000€ επιλέξιμα δίνουν κι αυτά το όριο.
const OVER = 25000;
const R_OVER = renovationCredit({ services: OVER, materials: 0 });
// Ο κανόνας του 2020, μόνο για τη σύγκριση που κάνει ο αναγνώστης.
const OLD_RATE = RENO_39B_OLD_RATE;
// Το κλάσμα των υλικών και ο παλιός συντελεστής από τις σταθερές που υπολογίζουν
// (20/10/2026): η σελίδα έγραφε «/ 3», «40%» και «δυόμισι φορές» με το χέρι.
const MAT_DIV = fn(1 / RENO_39B_MATERIALS_SHARE); // «3»
const OLD_PCT = fpRate(OLD_RATE * 100); // «40%»
const OLD_TIMES = fn(1 / OLD_RATE, 1); // «2,5»

const H1 = `Έκπτωση φόρου για ανακαίνιση: έως ${CAP} σε ${RENO_39B_YEARS} έτη`;
// Ο ΤΙΤΛΟΣ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ ΕΧΕΙ ΧΡΟΝΙΑ (21/12/2026): το έτος που κλείνει το
// παράθυρο δαπανών, από τη σταθερά, όπως ψάχνει ο κόσμος («έκπτωση ανακαίνισης 2027»).
const WINDOW_YEAR = RENO_39B_TO.slice(-4);
const TITLE = `Έκπτωση φόρου ανακαίνισης έως ${WINDOW_YEAR}: ${CAP} σε ${RENO_39B_YEARS}\u00a0έτη`;
// Κάτω από 160 χαρακτήρες: τόσα δείχνει η σελίδα αποτελεσμάτων πριν κόψει.
const DESC =
  `Ο φόρος μειώνεται όσο κόστισε η ανακαίνιση, έως ${CAP} σε ${RENO_39B_YEARS}\u00a0έτη, `
  + `για δαπάνες έως ${RENO_39B_TO}. Δες προϋποθέσεις, πληρωμή και παράδειγμα.`;
const GUIDE = guideAt('/odigos/ekptosi-forou-anakainisis');
const URL = siteUrl(GUIDE.href);

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, type: 'article', image: shareImage('odigos-ekptosi-forou-anakainisis') });

// Οι ερωτήσεις τροφοδοτούν ΚΑΙ την ορατή λίστα ΚΑΙ το δομημένο σχήμα: μία πηγή.
const faqFor = (today: string): GuideFaqItem[] => [
  {
    q: `Είναι η έκπτωση φόρου ανακαίνισης ${OLD_PCT} της δαπάνης;`,
    a: `Όχι. Το ${OLD_PCT} ίσχυε για δαπάνες 2020 έως 2022. Για δαπάνες από ${RENO_39B_FROM} έως ${RENO_39B_TO} `
     + `η μείωση φόρου ισούται με την επιλέξιμη δαπάνη, έως ${CAP} συνολικά για όλα τα έτη.`,
  },
  {
    q: 'Σε πόσα χρόνια μοιράζεται η μείωση;',
    a: `Ισόποσα σε ${RENO_39B_YEARS} έτη, δηλαδή το πολύ ${PER_YEAR} τον χρόνο. Σε κάθε έτος η μείωση `
     + 'δεν ξεπερνά τον φόρο που αναλογεί· ό,τι περισσεύει δεν επιστρέφεται.',
  },
  {
    q: 'Μετρά δαπάνη που πληρώθηκε με μετρητά;',
    a: 'Όχι. Όσα πληρώθηκαν με μετρητά δεν μετρούν, όσο σωστή κι αν είναι η απόδειξη. '
     + 'Πλήρωσε με κάρτα ή με μεταφορά από τον λογαριασμό σου.',
  },
  {
    q: 'Τι πρέπει να γράφει η απόδειξη ή το τιμολόγιο;',
    a: 'Το όνομα και το ΑΦΜ σου, τον αριθμό του ακινήτου στο Ε9 (ΑΤΑΚ) και χωριστά την εργασία και τα υλικά. '
     + `Χωρίς ΑΤΑΚ η δαπάνη δεν αναγνωρίζεται: ${RENO_39B_KYA_BASE}, άρθρο 4.`,
  },
  {
    q: 'Μπορώ να πάρω και επιδότηση και έκπτωση φόρου για την ίδια ανακαίνιση;',
    a: 'Όχι, ή το ένα ή το άλλο. Αν το κτίριο μπει σε πρόγραμμα επιδότησης, όπως το «Ανακαινίζω» ή το «Εξοικονομώ», '
     + 'οι δαπάνες δεν δίνουν έκπτωση φόρου (άρθρο 39Β παρ. 1 ΚΦΕ).',
  },
  {
    q: 'Πόσα υλικά μετρούν στην έκπτωση φόρου ανακαίνισης;',
    a: `Η αξία των υλικών λαμβάνεται υπόψη έως το 1/${MAT_DIV} της αξίας των υπηρεσιών. Με εργασία `
     + `${feWhole(EX2.services)} μετρούν έως ${feWhole(R2.materialsCounted)} υλικά· ό,τι περισσεύει μένει εκτός επιλέξιμης δαπάνης.`,
  },
  {
    q: 'Είναι το ίδιο με το «Ανακαινίζω 2026»;',
    a: `Όχι. Το «Ανακαινίζω 2026» (η δράση ${ANAK_NAME}) είναι επιχορήγηση ${ANAK_RATES_TEXT}, `
     + `${ANAK_CAP_TEXT}. ${anakFundingLine(today)}. Η έκπτωση του άρθρου 39Β μειώνει τον φόρο εισοδήματος.`,
  },
  {
    // Η απάντηση αλλάζει μόνη της την επόμενη της λήξης: η ίδια κρίση με την `anakFundingLine`.
    q: 'Μπορώ να κάνω τώρα αίτηση για το Ανακαινίζω;',
    a: anakFundingState(today) === 'closed'
      ? `Όχι για κλειστή κατοικία: οι αιτήσεις έκλεισαν στις ${ANAK_FUNDING_CLOSED_TO}. Για όσες ιδιοκατοικούνται η ημερομηνία ανακοινώνεται στο anakainisi.tee.gov.gr και αφορά μόνο όσους έχουν ήδη βεβαίωση επιλεξιμότητας. Νέες βεβαιώσεις δεν εκδίδονται.`
      : `Μόνο αν έχεις ήδη βεβαίωση επιλεξιμότητας για κλειστή κατοικία, έως ${ANAK_FUNDING_CLOSED_TO}. Για όσες ιδιοκατοικούνται η ημερομηνία θα ανακοινωθεί. Νέες βεβαιώσεις δεν εκδίδονται.`,
  },
];

// Οι πηγές και η νομική βάση, ορατές όπως στα εργαλεία (E-E-A-T).
const SOURCES: string[] = [
  `Έκπτωση φόρου δαπανών ανακαίνισης: ${RENO_39B_LAW}, ισχύς από ${RENO_39B_FROM} · μείωση φόρου ίση με την επιλέξιμη δαπάνη · ανώτατο ${CAP} για όλα τα έτη, ισόποσα σε ${RENO_39B_YEARS} έτη · υλικά έως το 1/${MAT_DIV} της αξίας των υπηρεσιών · ηλεκτρονική πληρωμή.`,
  `${RENO_39B_EXTENSION} (παρ. 14 άρθρου 66 ν. 4646/2019): δαπάνες έως ${RENO_39B_TO}.`,
  `${RENO_39B_KYA_BASE}: ποιοι τη δικαιούνται, ποιες εργασίες μετρούν, τι γράφει η απόδειξη. Τροποποιήθηκε με την ${RENO_39B_KYA}.`,
  `${ANAK_NAME} («Ανακαινίζω 2026»): ${ANAK_KYA}, όπως τροποποιήθηκε με την ${ANAK_KYA_AMEND} και την ${ANAK_KYA_AMEND2}. Αιτήσεις για κλειστές κατοικίες ${ANAK_FUNDING_CLOSED_FROM} έως ${ANAK_FUNDING_CLOSED_TO}: ${ANAK_FUNDING_CALL}. Οδηγός Εφαρμογής και Συχνές Ερωτήσεις του ΤΕΕ στο anakainisi.tee.gov.gr.`,
];

// Οι ενότητες τροφοδοτούν ΚΑΙ τις κεφαλίδες ΚΑΙ τα περιεχόμενα: μία πηγή.
// ΕΠΙΚΕΦΑΛΙΔΕΣ ΣΕ ΜΟΡΦΗ ΕΡΩΤΗΣΗΣ (21/12/2026): όπως τις πληκτρολογεί ο
// ιδιοκτήτης στην αναζήτηση ή σε ένα μοντέλο, ώστε η ενότητα που ακολουθεί να
// είναι η απάντηση. Τα id μένουν ίδια: οι σύνδεσμοι προς #orio κ.λπ. δεν σπάνε.
const S = {
  what: { id: 'ti-einai', over: '1. Η έκπτωση', title: 'Ποιος δικαιούται την έκπτωση φόρου ανακαίνισης;' },
  limit: { id: 'orio', over: '2. Το όριο', title: 'Πόση είναι η μείωση φόρου το πολύ;' },
  terms: { id: 'proypotheseis', over: '3. Προϋποθέσεις', title: 'Ποιες εργασίες μετρούν και με ποιες προϋποθέσεις;' },
  example: { id: 'paradeigma', over: '4. Παράδειγμα', title: 'Πώς υπολογίζεται σε δύο ανακαινίσεις;' },
  confirm: { id: 'ti-allazei', over: '5. Διάρκεια', title: 'Ως πότε ισχύει η έκπτωση;' },
  grant: { id: 'anakainizo', over: '6. Επιδότηση', title: 'Έκπτωση φόρου ή επιδότηση «Ανακαινίζω»;' },
} as const;

/** Ο υπολογισμός του οδηγού: ο υπολογιστής της ίδιας έκπτωσης (ως 21/12/2026 έδειχνε την καθαρή απόδοση). */
const CALC = { href: '/ypologismos-ekptosis-anakainisis', action: 'Υπολογισμός της έκπτωσης ανακαίνισης' } as const;

/** «Με μια ματιά»: τα νούμερα του κανόνα, από τις σταθερές του renovation39b.ts. */
const GLANCE: readonly GlanceFact[] = [
  { k: 'Ανώτατο όριο', v: CAP },
  { k: 'Το πολύ τον χρόνο', v: PER_YEAR },
  { k: 'Υλικά', v: `έως 1/${MAT_DIV} της εργασίας` },
  { k: 'Δαπάνες', v: `έως ${RENO_39B_TO}` },
];

/**
 * Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (21/12/2026): 40 με 60 λέξεις που στέκονται μόνες τους,
 * με το παράθυρο, τη νομική βάση και τα όρια από τις σταθερές. Αυτό παραθέτει
 * αυτούσιο ένα μοντέλο ή μια AI Overview· γι' αυτό κανένα ψηφίο στο χέρι.
 */
const QUICK = `Για δαπάνες ανακαίνισης από ${RENO_39B_FROM} έως ${RENO_39B_TO}, το άρθρο 39Β ΚΦΕ (ν. 4172/2013, όπως ισχύει μετά τον ν. 5073/2023) `
  + `μειώνει τον φόρο εισοδήματος κατά ποσό ίσο με την επιλέξιμη δαπάνη, έως ${CAP} συνολικά, ισόποσα σε ${RENO_39B_YEARS}\u00a0έτη `
  + `(το πολύ ${PER_YEAR} τον χρόνο). Πληρώνεις ηλεκτρονικά και η απόδειξη γράφει τα στοιχεία σου και τον ΑΤΑΚ του\u00a0ακινήτου.`;

export default function Page() {
  const FAQ = faqFor(athensToday());
  const jsonLd = guideJsonLd({
    guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: 'Έκπτωση φόρου για ανακαίνιση: άρθρο 39Β ν. 4172/2013, ανώτατο όριο, προϋποθέσεις',
  });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: Object.values(S), cta: CALC, glance: GLANCE, guide: GUIDE }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        <GuideQuickAnswer>{QUICK}</GuideQuickAnswer>
        <GuideNext guide={GUIDE} tool={CALC} />
        <GuideToc sections={Object.values(S)} />

        {/* Εισαγωγή */}
        <p className="lg-p">
          {`Κυκλοφορεί ακόμη το «${OLD_PCT}»: ήταν ο κανόνας για δαπάνες 2020 έως 2022 και με αυτόν το όφελος βγαίνει ${OLD_TIMES} φορές μικρότερο από το σημερινό.`}
        </p>

        {/* 1. Τι είναι */}
        <H2 {...S.what} />
        <p className="lg-p">
          {'Τη δικαιούται ο ιδιοκτήτης που πλήρωσε την ανακαίνιση, όπως και όποιος έχει επικαρπία (χρησιμοποιεί το σπίτι ή παίρνει το ενοίκιο) ή ψιλή κυριότητα (του ανήκει, χωρίς να το χρησιμοποιεί)· όχι ο ενοικιαστής. Δεν μειώνει το εισόδημα που δηλώνεις: μειώνει τον ίδιο τον φόρο.'}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Αν το ακίνητο έχει κι άλλον ιδιοκτήτη,'}</strong>{` το ανώτατο ποσό ακολουθεί το μερίδιό σου. Με 50% γίνεται ${feWhole(renovationCap(50))}. Με επικαρπία ή ψιλή κυριότητα ακολουθεί την αξία του δικαιώματος.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Για έργα στα κοινόχρηστα'}</strong>{' μετρούν τα χιλιοστά σου, με βεβαίωση του διαχειριστή.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Ό,τι περισσεύει μια χρονιά χάνεται.'}</strong>{' Δεν επιστρέφεται, δεν πάει στην επόμενη χρονιά ούτε στον σύζυγο.'}</li>
        </ul>
        <p className="lg-p" style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-tertiary)' }}>{`${RENO_39B_KYA_BASE}, άρθρα 1 και 2.`}</p>

        {/* 2. Το όριο */}
        <H2 {...S.limit} />
        <p className="lg-p">
          {`Τα ${CAP} είναι ταυτόχρονα η μέγιστη επιλέξιμη δαπάνη (όση μετρά για την έκπτωση) και η μέγιστη μείωση φόρου, για όλα τα έτη μαζί. Μοιρασμένα σε ${RENO_39B_YEARS} έτη κάνουν το πολύ ${PER_YEAR} τον χρόνο. Όποιος υπολογίζει με το παλιό ${OLD_PCT} βλέπει το πολύ ${feWhole(RENO_39B_CAP * OLD_RATE)}, δηλαδή ${OLD_TIMES} φορές λιγότερα από όσα δικαιούται.`}
        </p>
        <p className="lg-p">
          {`Δαπάνη πάνω από το όριο δεν αυξάνει τη μείωση. Μια ανακαίνιση με επιλέξιμη δαπάνη ${feWhole(OVER)} δίνει κι αυτή το πολύ ${feWhole(R_OVER.total)}. Ούτε η μείωση ενός έτους ξεπερνά τον φόρο του: με ετήσιο φόρο κάτω από ${PER_YEAR}, η μείωση του έτους περιορίζεται στο ποσό του φόρου.`}
        </p>

        {/* 3. Προϋποθέσεις */}
        <H2 {...S.terms} />
        <p className="lg-p">{'Μετρούν έργα που εξοικονομούν ενέργεια ή βελτιώνουν το σπίτι, σε κτίριο κάθε χρήσης:'}</p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Ενέργεια:'}</strong>{' θερμομόνωση, κουφώματα και τζάμια, θέρμανση και ψύξη, ηλιακός ή άλλο ζεστό νερό από ανανεώσιμες πηγές, φωτοβολταϊκά για δική σου κατανάλωση με ή χωρίς μπαταρία, αερισμός με ανάκτηση θερμότητας, φωτισμός κοινόχρηστων χώρων.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Το ίδιο το σπίτι:'}</strong>{' υδραυλικά, ηλεκτρολογικά, στέγη, τοίχοι και βάψιμο, δάπεδα, τέντες και σκίαστρα, ανελκυστήρας, σημείο φόρτισης αυτοκινήτου.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Δεν μετρούν'}</strong>{' από το 2025 συστήματα ορυκτών καυσίμων, όπως λέβητες και καυστήρες πετρελαίου ή αερίου.'}</li>
        </ul>
        <p className="lg-p">{'Οι προϋποθέσεις ισχύουν όλες μαζί:'}</p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Ηλεκτρονική πληρωμή.'}</strong>{' Με κάρτα ή με μεταφορά από λογαριασμό, μέσα στην ίδια χρονιά. Όσα πληρώθηκαν με μετρητά δεν μετρούν, όσο σωστή κι αν είναι η απόδειξη.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Απόδειξη ή τιμολόγιο με τα στοιχεία σου.'}</strong>{' Γράφει το όνομα και το ΑΦΜ σου, τον αριθμό του ακινήτου στο Ε9 (ΑΤΑΚ) και χωριστά την εργασία και τα υλικά. Χωρίς ΑΤΑΚ η δαπάνη δεν αναγνωρίζεται· στα κοινόχρηστα αρκεί η διεύθυνση.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Πάροχος εγκατεστημένος στην Ελλάδα.'}</strong>{' Το συνεργείο ή ο προμηθευτής έχει φορολογική κατοικία ή μόνιμη εγκατάσταση στην Ελλάδα.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Υλικά έως το 1/${MAT_DIV} των υπηρεσιών.`}</strong>{` Η αξία των υλικών λαμβάνεται υπόψη μόνο έως το 1/${MAT_DIV} της αξίας των υπηρεσιών. Ό,τι περισσεύει μένει εκτός.`}</li>
        </ul>
        <p className="lg-p">
          {`Κράτησε τις αποδείξεις και τα αποδεικτικά πληρωμής από την πρώτη μέρα: θα τα ζητήσει ο λογιστής στη δήλωση. Οι εργασίες και οι προϋποθέσεις είναι στα άρθρα 3 και 4 της ${RENO_39B_KYA_BASE.replace(/ \(.*$/, '')}, όπως ισχύει μετά την ${RENO_39B_KYA.replace(/^ΚΥΑ | \(.*$/g, '')}.`}
        </p>

        {/* 4. Παράδειγμα */}
        <H2 {...S.example} />
        <p className="lg-p">
          {`Ανακαίνιση διαμερίσματος με ${feWhole(EX1.services)} εργασία και ${feWhole(EX1.materials)} υλικά, όλα πληρωμένα ηλεκτρονικά, από τον μοναδικό ιδιοκτήτη.`}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Όριο υλικών:'}</strong>{` ${feWhole(EX1.services)} / ${MAT_DIV} = ${feWhole(EX1.services * RENO_39B_MATERIALS_SHARE)}. Τα υλικά είναι ${feWhole(EX1.materials)}, άρα μετρούν ολόκληρα.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Επιλέξιμη δαπάνη:'}</strong>{` ${feWhole(EX1.services)} + ${feWhole(R1.materialsCounted)} = ${feWhole(R1.eligible)}, ακριβώς στο όριο.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Μείωση φόρου: ${feWhole(R1.total)},`}</strong>{` δηλαδή ${feWhole(R1.perYear)} τον χρόνο για ${RENO_39B_YEARS} έτη, εφόσον ο φόρος κάθε έτους φτάνει.`}</li>
        </ul>
        <p className="lg-p">
          {`Με άλλη αναλογία εργασίας και υλικών: ${feWhole(EX2.services)} εργασία και ${feWhole(EX2.materials)} υλικά, σύνολο ${feWhole(EX2.services + EX2.materials)}.`}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Όριο υλικών:'}</strong>{` ${feWhole(EX2.services)} / ${MAT_DIV} = ${feWhole(R2.materialsCounted)}. Τα υλικά είναι ${feWhole(EX2.materials)}, άρα μετρούν μόνο τα ${feWhole(R2.materialsCounted)}.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Επιλέξιμη δαπάνη:'}</strong>{` ${feWhole(EX2.services)} + ${feWhole(R2.materialsCounted)} = ${feWhole(R2.eligible)}. Τα υπόλοιπα ${feWhole(EX2.materials - R2.materialsCounted)} των υλικών δεν μετρούν.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Μείωση φόρου: ${feWhole(R2.total)},`}</strong>{` δηλαδή ${feWhole(R2.perYear)} τον χρόνο για ${RENO_39B_YEARS} έτη, αντί για ${feWhole(EX2.services + EX2.materials)} αν μετρούσαν όλα τα υλικά.`}</li>
        </ul>

        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
          {'Η αναλογία φαίνεται ήδη στην προσφορά. Ζήτα από το συνεργείο αναλυτική προσφορά που χωρίζει την εργασία από τα υλικά.'}
        </div>


        {/* 5. Τι επιβεβαιώνεις */}
        <H2 {...S.confirm} />
        <p className="lg-p">
          {`Ο κανόνας ισχύει για δαπάνες από ${RENO_39B_FROM} έως ${RENO_39B_TO}. ${RENO_39B_KYA_NOTE} Πριν από την ανάθεση της εργασίας, δύο πράγματα επιβεβαιώνονται με τον λογιστή:`}
        </p>
        <ul className="lg-ul">
          <li>{`Ότι η δαπάνη πέφτει μέσα στο διάστημα που ορίζει ο νόμος. Εργασία που γίνεται και πληρώνεται μετά τις ${RENO_39B_TO} δεν μετρά, εκτός αν δοθεί νέα παράταση.`}</li>
          <li>{`Ότι ο φόρος κάθε έτους φτάνει για να απορροφήσει έως ${PER_YEAR} τον χρόνο. Η μείωση δεν ξεπερνά τον φόρο κάθε έτους και ό,τι περισσεύει δεν επιστρέφεται.`}</li>
        </ul>
        <p className="lg-p">
          {'Για όσους νοικιάζουν ως επιχείρηση: η ίδια δαπάνη δεν εκπίπτει ταυτόχρονα ως επιχειρηματική δαπάνη και ως μείωση φόρου του άρθρου 39Β.'}
        </p>

        {/* 6. Ανακαινίζω */}
        <H2 {...S.grant} />
        {/* ΠΙΝΑΚΑΣ ΑΝΤΙ ΓΙΑ ΤΟΙΧΟ (27/12/2026). Η παράγραφος ήταν 150 λέξεις γεμάτες
            αριθμούς· τώρα οι δύο ρυθμίσεις στέκονται δίπλα δίπλα. Κάθε κελί είναι η
            ίδια φράση από τις ίδιες σταθερές (renovation39b.ts, anakainisi2026.ts). */}
        <p className="lg-p">
          <strong style={{ color: 'var(--text-primary)' }}>{'Ή το ένα ή το άλλο.'}</strong>{` Αν το κτίριο μπει σε πρόγραμμα επιδότησης, όπως το «Ανακαινίζω» ή το «Εξοικονομώ», οι δαπάνες δεν δίνουν έκπτωση φόρου. Διάλεξε πριν ξεκινήσεις. Το «Ανακαινίζω 2026», δηλαδή η δράση ${ANAK_NAME}, είναι επιχορήγηση: χρήματα που δεν επιστρέφονται, όσο τηρείς τους όρους.`}
        </p>
        <div className="po-table-box" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ '--tbl-min': '320px' } as CSSProperties}>
              <caption>{`Έκπτωση φόρου του άρθρου 39Β και δράση ${ANAK_NAME}`}</caption>
              <thead>
                <tr>
                  <th scope="col">{'Σημείο'}</th>
                  <th scope="col">{'Έκπτωση φόρου άρθρου 39Β'}</th>
                  <th scope="col">{ANAK_NAME}</th>
                </tr>
              </thead>
              <tbody>
                {([
                  ['Τι είναι', 'Μείωση του φόρου εισοδήματος.', 'Επιχορήγηση.'],
                  ['Τι καλύπτει', 'Έργα που εξοικονομούν ενέργεια ή βελτιώνουν το σπίτι, σε κτίριο κάθε χρήσης.', `${ANAK_SCOPE_TEXT.charAt(0).toUpperCase()}${ANAK_SCOPE_TEXT.slice(1)}.`],
                  ['Πόσο', `Ποσό ίσο με την επιλέξιμη δαπάνη, έως ${CAP} συνολικά, ισόποσα σε ${RENO_39B_YEARS}\u00a0έτη.`, `Επιχορήγηση ${ANAK_RATES_TEXT}. Δίνεται ${ANAK_CAP_TEXT}, ${ANAK_OTHER_TEXT}.`],
                  ['Τι δεσμεύει', 'Ηλεκτρονική πληρωμή και απόδειξη με το ΑΦΜ σου και τον ΑΤΑΚ.', `${ANAK_OBLIGATION_TEXT}.`],
                ] as const).map(([k, a, b]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td className="po-stack-full" data-label="Έκπτωση φόρου άρθρου 39Β">{a}</td>
                    <td className="po-stack-full" data-label={ANAK_NAME}>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>
          {`${anakStatusText(athensToday())}. Αιτήσεις, Οδηγός Εφαρμογής και Συχνές Ερωτήσεις είναι στην `}
          <a href={ANAK_HREF} target="_blank" rel="noopener noreferrer" className="lp-link" style={LINK_STYLE}>{'πύλη του Τεχνικού Επιμελητηρίου'}</a>
          {`: ${ANAK_FUNDING_CALL}.`}
        </p>
        <p className="lg-p">{'Πριν ζητήσεις επιδότηση:'}</p>
        <ul className="lg-ul">
          <li>{'Μετρά η σειρά: οι αιτήσεις κατατάσσονται με ημέρα και ώρα, ώσπου να τελειώσουν τα χρήματα.'}</li>
          <li>{'Πρώτα η έγκριση, μετά τα έργα. Όσα πληρώσεις πριν από την απόφαση υπαγωγής δεν επιδοτούνται, εκτός από το πιστοποιητικό ενεργειακής απόδοσης και την Ηλεκτρονική Ταυτότητα Κτιρίου.'}</li>
          <li>{`Τα έργα τελειώνουν σε ${ANAK_WORKS_MONTHS} μήνες από την υπαγωγή και όχι μετά τις ${ANAK_WORKS_BY}. Το σπίτι ανεβαίνει τουλάχιστον μία ενεργειακή κατηγορία.`}</li>
          <li>{'Σπίτι γραμμένο στο Μητρώο Βραχυχρόνιας Διαμονής δεν γίνεται δεκτό.'}</li>
          <li>{`Αν το μεταβιβάσεις μέσα στα ${ANAK_YEARS} χρόνια, επιστρέφεις όλη την επιδότηση. Αν το νοικιάσεις, το ενοίκιο δεν ανεβαίνει τα ${ANAK_RENT_FIXED_YEARS} πρώτα χρόνια.`}</li>
        </ul>

        {/* 7. Πηγές / νομική βάση */}
        <GuideSources over="7. Τεκμηρίωση" sources={SOURCES} guide={GUIDE} />

        <GuideCta title="Η μείωση για τη δική σου ανακαίνιση" href={CALC.href} action={CALC.action}>
          {'Με την εργασία, τα υλικά και τον φόρο κάθε έτους, ο υπολογιστής δείχνει την επιλέξιμη δαπάνη και τη μείωση κάθε έτους. Τι κάνει η ανακαίνιση στην απόδοση το δείχνει η '}
          <Link href="/kathari-apodosi" className="lp-link" style={LINK_STYLE}>καθαρή απόδοση</Link>.
        </GuideCta>

        {/* Συχνές ερωτήσεις */}
        <GuideFaq title="Ό,τι ρωτούν για την έκπτωση ανακαίνισης" faq={FAQ} />

        <RelatedGuides current={GUIDE} />

        {/* Αποποίηση */}
        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {'Ο παρών οδηγός είναι ενημερωτικός. Η μείωση εξαρτάται από τη διάταξη που ισχύει την ημέρα της δαπάνης, από τον φόρο κάθε έτους και από τα παραστατικά. Δεν αποτελεί επίσημη γνωμάτευση ούτε υποκαθιστά λογιστή ή φοροτεχνικό.'}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}
