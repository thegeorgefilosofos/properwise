// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: ΠΛΑΦΟΝ 3% ΣΤΙΣ ΕΠΑΓΓΕΛΜΑΤΙΚΕΣ ΜΙΣΘΩΣΕΙΣ 2026, η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο εκμισθωτής καταστήματος ή γραφείου έχει στη σύμβαση όρο
// αναπροσαρμογής (π.χ. 5% τον χρόνο) και δεν ξέρει ότι μέσα στο 2026 ο όρος
// σταματά στο 3%. Ο ιδιοκτήτης κατοικίας ακούει «πλαφόν 3%» και νομίζει ότι
// τον αφορά. Ο οδηγός λέει ποιες μισθώσεις πιάνει το όριο, ποιες όχι, ποιοι
// εξαιρούνται και δείχνει την αριθμητική.
//
// ΑΠΟ ΠΟΥ ΕΡΧΕΤΑΙ ΚΑΘΕ ΓΕΓΟΝΟΣ.
//   · Το όριο, η περίοδος, η βάση (μίσθωμα του προηγούμενου έτους),
//     η εξαίρεση της κατοικίας και των νέων μισθώσεων και οι τέσσερις
//     εξαιρούμενοι εκμισθωτές: lib/accounting/updates2026.ts, εγγραφή
//     `commercial-rent-cap-3pct` (άρθρο 59 ν. 5255/2025 · άρθρο 96 ν. 5007/2022).
//     Η ίδια διατύπωση υπάρχει στο TabTenantCare.tsx («Νόμιμη αύξηση ενοικίου»).
//   · Κατοικία χωρίς γενικό κρατικό πλαφόν το 2026 και αύξηση μόνο με ρητό όρο
//     ή νέα συμφωνία: TabTenantCare.tsx, ίδιο μπλοκ, κλάδος κατοικίας.
//   · Ψηφιακό Τέλος Συναλλαγής 3,6% επί του μισθώματος, όχι σε μίσθωση που
//     υπήχθη νομίμως σε ΦΠΑ: TabTenantCare.tsx (άρθρο 6 ν. 5177/2025).
//   · Αναπροσαρμογή με ΔΤΚ (δωδεκάμηνη μεταβολή ή 75% αυτής, κατά τη σύμβαση):
//     lib/market/cpi.ts.
//   · Το όριο, η περίοδος και το έτος βάσης από το `COMMERCIAL_RENT_CAP_2027`
//     (lib/documents/rentCap.ts), τη σταθερά που εφαρμόζει και η
//     ειδοποίηση αναπροσαρμογής. Το παράδειγμα το βγάζει η `computeRentAdjustment`
//     με την ίδια σταθερά και το τέλος το `COMMERCIAL_STAMP_DUTY`
//     (lib/billing/commercialLease.ts). Ως τις 20/10/2026 και τα τρία ήταν
//     γραμμένα με το χέρι σε περίπου τριάντα πέντε σημεία της σελίδας.
//
// ΤΟ 2027. Το άρθρο 140 παρ. 1 ν. 5371/2026 (ΦΕΚ Α΄ 221/23.12.2026, σελ. 9934)
// όρισε το ίδιο όριο από 1/1/2027 έως 31/12/2027, επί του μισθώματος του 2026.
//
// ΚΑΙ ΟΙ ΔΥΟ ΠΕΡΙΟΔΟΙ ΑΠΟ ΤΗΝ ΑΡΧΗ (27/12/2026). Ως τώρα η σελίδα περιέγραφε μόνο
// το 01/01 έως 31/12/2026 και το 2027 ήταν η τελευταία συχνή ερώτηση: την 1η
// Ιανουαρίου θα μιλούσε για χρονιά που πέρασε. Τώρα η σύντομη απάντηση και η
// πρώτη ενότητα δείχνουν και τις δύο περιόδους, από το `COMMERCIAL_RENT_CAPS`
// (lib/documents/rentCap.ts). ΚΑΝΕΝΑΣ ΝΕΟΣ ΝΟΜΙΚΟΣ
// ΙΣΧΥΡΙΣΜΟΣ: ημερομηνίες, ποσοστό, άρθρα και ΦΕΚ είναι των σταθερών. Το ποιες
// μισθώσεις πιάνει το 2027 το λέει το `rentCapSecondYear`: ο νόμος μετρά πάνω στο μίσθωμα
// του 2026. Ο τίτλος γράφει και τα δύο έτη· η διεύθυνση κρατά το «2026».
//
// Η ΣΕΛΙΔΑ ΜΙΛΑ ΑΠΟ ΤΟ 2027 (01/01/2027). Η περίοδος του 2026 έληξε: μένει ως
// γραμμή του πίνακα και μία πρόταση. Κανόνας, παράδειγμα και ερωτήσεις διαβάζουν το 2027.
//
// Server Component για SEO/ταχύτητα. Καμία εξάρτηση από 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer, GuideNext,
  RelatedGuides, guideJsonLd, LINK_STYLE, type GuideFaqItem,
} from '../GuideParts';
import { fe, feWhole, fn, fpRate, grDate } from '@/lib/core/format';
import { RENT_CAP_EXEMPT, computeRentAdjustment } from '@/lib/documents/rentAdjustment';
import { COMMERCIAL_RENT_CAP_2027 as CAP, COMMERCIAL_RENT_CAP_2027_ACT as CAP_ACT, rentCapNewLease, rentCapSecondYear, rentCapLawNom, COMMERCIAL_RENT_CAPS } from '@/lib/documents/rentCap';
import { COMMERCIAL_STAMP_DUTY } from '@/lib/billing/commercialLease';
import { RENT_ADJUSTMENT_SHARE, RENT_INDEX, RENT_INDEX_LATEST, indexMonthAcc } from '@/lib/market/cpi';
import { SOURCES as SRC } from '@/lib/guides/sources';

// Όριο, περίοδος και έτος βάσης από τη σταθερά που εφαρμόζει και η ειδοποίηση αναπροσαρμογής.
const CAP_PCT = fpRate(CAP.pct);
const FROM = grDate(CAP.from);
const TO = grDate(CAP.to);
const YEAR = Number(CAP.from.slice(0, 4));
const BASE_YEAR = YEAR - 1;
const CAP_FACTOR = fn(1 + CAP.pct / 100, 2);
const STAMP = fpRate(COMMERCIAL_STAMP_DUTY * 100);
// Οι υποθέσεις του παραδείγματος· τα ποσά τα βγάζει ο υπολογισμός της ειδοποίησης.
const EX = { rent: 1_500, clause: 5, low: 2 } as const;
const R = computeRentAdjustment({ currentRent: EX.rent, method: 'percent', percent: EX.clause, capPct: CAP.pct });
const R_LOW = computeRentAdjustment({ currentRent: EX.rent, method: 'percent', percent: EX.low, capPct: CAP.pct });
const DIFF = R.uncappedRent - R.newRent;
const stamp = (rent: number) => fe(rent * COMMERCIAL_STAMP_DUTY);
// Οι δύο περίοδοι του ορίου, από τη σταθερά: έτος, διάστημα, έτος βάσης και διάταξη.
const PERIODS = COMMERCIAL_RENT_CAPS.map(c => {
  const year = Number(c.from.slice(0, 4));
  return { year, span: `${grDate(c.from)} έως ${grDate(c.to)}`, pct: fpRate(c.pct), base: year - 1, law: rentCapLawNom(c) };
});
/** Η περίοδος που έληξε, μόνο ως σύγκριση. */
const PAST = PERIODS[PERIODS.length - 2];
/** Ο τελευταίος δείκτης της ΕΛΣΤΑΤ για την αναπροσαρμογή μισθωμάτων. */
const INDEX = RENT_INDEX[RENT_INDEX_LATEST];
/** «το 2026 και το 2027». */
const YEARS = PERIODS.map(p => `το ${p.year}`).join(' και ');

const H1 = `Πλαφόν ${CAP_PCT} στις επαγγελματικές μισθώσεις ${PERIODS.map(p => p.year).join(' και ')}`;
const TITLE = H1;
// Κάτω από 160 χαρακτήρες: τόσα δείχνει η σελίδα αποτελεσμάτων πριν κόψει.
const DESC =
  `Στις υφιστάμενες επαγγελματικές μισθώσεις το ενοίκιο του ${YEAR} ανεβαίνει έως ${CAP_PCT} πάνω σε αυτό του ${BASE_YEAR}. `
  + 'Δες ποιους αφορά και ποιοι εξαιρούνται.';
// Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (22/12/2026), 40 με 60 λέξεις, με το παράδειγμα της μηχανής.
const QUICK = `Στις υφιστάμενες επαγγελματικές μισθώσεις η αναπροσαρμογή μέσα στο ${YEAR} σταματά στο ${CAP_PCT} επί του μισθώματος του ${BASE_YEAR}, ό,τι κι αν λέει η σύμβαση (${CAP_ACT.article}). `
  + `Το όριο ισχύει έως ${TO}. `
  + `Μίσθωμα ${feWhole(EX.rent)} με όρο ${fpRate(EX.clause)} γίνεται ${fe(R.newRent)} αντί για ${fe(R.uncappedRent)}. `
  + 'Δεν αφορά κατοικίες· τις νέες μισθώσεις η κρατούσα ερμηνεία τις εξαιρεί.';
const GUIDE = guideAt('/odigos/plafon-3-emporikes-misthoseis-2026');
const URL = siteUrl(GUIDE.href);

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, type: 'article', image: shareImage('odigos-plafon-3-emporikes-misthoseis-2026') });

// Οι ερωτήσεις τροφοδοτούν ΚΑΙ την ορατή λίστα ΚΑΙ το δομημένο σχήμα: μία πηγή.
const FAQ: GuideFaqItem[] = [
  {
    q: `Πόσο μπορεί να αυξηθεί το επαγγελματικό ενοίκιο μέσα στο ${YEAR};`,
    a: `Έως ${CAP_PCT} πάνω στο μίσθωμα του ${BASE_YEAR}, ακόμη κι αν η σύμβαση ή ο δείκτης δίνει περισσότερο. `
     + `Το όριο ισχύει από ${FROM} έως ${TO} (${CAP_ACT.article}, ${CAP_ACT.fek}). `
     + `Ο δείκτης της ΕΛΣΤΑΤ για αναπροσαρμογή τον ${indexMonthAcc(RENT_INDEX_LATEST)} είναι ${fpRate(INDEX)}${INDEX > CAP.pct ? ', πάνω από το όριο' : ''}.`,
  },
  {
    q: `Ισχύει το πλαφόν ${CAP_PCT} και για ενοίκιο κατοικίας;`,
    a: 'Όχι. Το όριο αφορά μόνο τις υφιστάμενες επαγγελματικές μισθώσεις του ΠΔ 34/1995. '
     + 'Για την κατοικία δεν υπάρχει γενικό κρατικό πλαφόν. Εκεί η αύξηση βασίζεται στον όρο της '
     + 'σύμβασης ή σε νέα συμφωνία που αποδέχεται ο ενοικιαστής.',
  },
  {
    q: `Τι ισχύει αν η σύμβαση ορίζει αύξηση ${fpRate(EX.clause)};`,
    a: `Μέσα στο ${YEAR} η αναπροσαρμογή δεν ξεπερνά το ${CAP_PCT} επί του μισθώματος του ${BASE_YEAR}. Με `
     + `μίσθωμα ${feWhole(EX.rent)} το νέο ποσό φτάνει έως ${feWhole(R.newRent)} και όχι ${feWhole(R.uncappedRent)}. Αν ο όρος δίνει λιγότερο `
     + `από ${CAP_PCT}, ισχύει ο όρος. Το όριο πιάνει και τις αυξήσεις που είχαν συμφωνηθεί από πριν: ο νόμος δεν τις εξαιρεί.`,
  },
  {
    q: 'Τι γίνεται αν η σύμβαση δεν έχει όρο αναπροσαρμογής;',
    a: 'Ο νόμος προβλέπει πρώτη αναπροσαρμογή δύο χρόνια μετά την έναρξη. Το ύψος της εξαρτάται από την αξία του ακινήτου· '
     + 'ρώτησε δικηγόρο. Έπειτα το μίσθωμα αναπροσαρμόζεται κάθε χρόνο κατά το '
     + `${fpRate(RENT_ADJUSTMENT_SHARE * 100)} της μεταβολής του ΔΤΚ. Το νέο ποσό οφείλεται από την έγγραφη όχληση (άρθρο 7 ΠΔ 34/1995).`,
  },
  {
    q: `Ισχύει σε μίσθωση που υπογράφω μέσα στο ${YEAR};`,
    a: `${rentCapNewLease(YEAR)} ${rentCapSecondYear()}`,
  },
  {
    q: 'Ποιοι εκμισθωτές εξαιρούνται από το πλαφόν στο επαγγελματικό ενοίκιο;',
    // ΟΙ ΕΞΑΙΡΕΣΕΙΣ ΟΠΩΣ ΤΙΣ ΓΡΑΦΟΥΝ ΟΙ ΠΗΓΕΣ (απόφαση ιδιοκτήτη 20/10/2026): όχι
    // «ΟΣΕΚΑ», που δεν το ονομάζει καμία, αλλά ΟΕΕ· και «τουλάχιστον», όχι «άνω
    // των», 15.000 τ.μ. (άρθρο 96 ν. 5007/2022, όπως το παραθέτουν ΠΟΜΙΔΑ και lawspot).
    // Οι θυγατρικές και ο όρος της έδρας (27/12/2026): παρ. 2 περ. β΄ και δ΄ στο ΦΕΚ.
    a: 'Τέσσερις κατηγορίες: οι ΑΕΕΑΠ, οι εταιρείες που ανήκουν κατά πλειοψηφία σε Οργανισμούς Εναλλακτικών '
     + 'Επενδύσεων (ΟΕΕ), οι επιχειρήσεις εκμετάλλευσης εμπορικού κέντρου επιφάνειας τουλάχιστον '
     + '15.000 τ.μ. και οι εταιρείες που ανήκουν κατά 100% στο Δημόσιο, μαζί με τις θυγατρικές τους (άρθρο 96 παρ. 2 ν. 5007/2022).',
  },
  {
    q: `Ισχύει το πλαφόν και το ${YEAR + 1};`,
    a: `Δεν έχει οριστεί. Ο νόμος που ισχύει σήμερα βάζει όριο έως ${TO} (${CAP_ACT.article}).`,
  },
];

// Οι πηγές/νομική βάση, ορατές όπως στα εργαλεία (E-E-A-T).
const A = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: LINK_STYLE } as const;
const SOURCES: ReactNode[] = [
  <>{'Οι τέσσερις εξαιρέσεις: άρθρο 96 παρ. 2 '}<a href={SRC.law5007.url} {...A}>{SRC.law5007.cite}</a>{', σελ. 7968.'}</>,
  <>{'Σύμβαση χωρίς όρο αναπροσαρμογής: άρθρο 7 παρ. 2, 3 και 5 '}<a href={SRC.pd34.url} {...A}>{SRC.pd34.cite}</a>{', σελ. 2929.'}</>,
  <>{'Ψηφιακό τέλος, κατοικία και υπόχρεος: άρθρο 6 παρ. 2 και 3 '}<a href={SRC.law5177.url} {...A}>{SRC.law5177.cite}</a>{', σελ. 446.'}</>,
  `Πλαφόν αναπροσαρμογής ${CAP_PCT} επί του μισθώματος του ${BASE_YEAR} στις υφιστάμενες επαγγελματικές μισθώσεις (ΠΔ 34/1995), από ${FROM} έως ${TO}: ${CAP_ACT.article} (${CAP_ACT.fek}), που αλλάζει το άρθρο 96 παρ. 1 ν. 5007/2022. Για το ${PAST.year}: ${PAST.law} (ΦΕΚ Α΄ 219/2025).`,
  `Εκτός ορίου: μισθώσεις κατοικίας και εκμισθωτές που είναι ${RENT_CAP_EXEMPT} (ίδιες διατάξεις). Οι νέες μισθώσεις του ${YEAR} δεν εξαιρούνται ρητά· η εξαίρεσή τους είναι η κρατούσα ερμηνεία.`,
  `Ψηφιακό Τέλος Συναλλαγής ${STAMP} επί του μισθώματος της επαγγελματικής μίσθωσης, στη θέση του χαρτοσήμου με τον ίδιο συντελεστή · άρθρο 6 ν. 5177/2025.`,
  'Αναπροσαρμογή με τον Δείκτη Τιμών Καταναλωτή: δωδεκάμηνη μεταβολή ή 75% αυτής, όπως ορίζει η σύμβαση (μηνιαίο δελτίο ΕΛΣΤΑΤ).',
];

// Οι ενότητες τροφοδοτούν ΚΑΙ τις κεφαλίδες ΚΑΙ τα περιεχόμενα: μία πηγή.
const S = {
  cap: { id: 'orio', over: '1. Ο κανόνας', title: 'Πόσο μπορεί να αυξηθεί το επαγγελματικό ενοίκιο;' },
  covers: { id: 'poies-misthoseis', over: '2. Πεδίο', title: 'Ποιες μισθώσεις αφορά;' },
  outside: { id: 'ektos-oriou', over: '3. Εκτός ορίου', title: 'Ισχύει για κατοικίες και για νέες μισθώσεις;' },
  exempt: { id: 'exaireseis', over: '4. Εξαιρέσεις', title: 'Ποιοι εκμισθωτές εξαιρούνται;' },
  example: { id: 'paradeigma', over: '5. Παράδειγμα', title: `Παράδειγμα: η σύμβαση λέει ${fpRate(EX.clause)}, το όριο είναι ${CAP_PCT}` },
  todo: { id: 'ti-kaneis', over: '6. Στην πράξη', title: 'Τι κάνει ο εκμισθωτής;' },
  stamp: { id: 'psifiako-telos', over: '7. Το τέλος', title: 'Τι είναι το ψηφιακό τέλος συναλλαγής στις επαγγελματικές μισθώσεις;' },
} as const;

export default function Page() {
  const jsonLd = guideJsonLd({
    guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: `Όριο αναπροσαρμογής ${CAP_PCT} στις υφιστάμενες επαγγελματικές μισθώσεις για ${YEARS}`,
  });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: Object.values(S), cta: { href: '/anaprosarmogi-enoikiou', action: 'Υπολογισμός της αναπροσαρμογής' } }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        <GuideQuickAnswer>{QUICK}</GuideQuickAnswer>
        <GuideNext guide={GUIDE} tool={{ href: '/anaprosarmogi-enoikiou', action: 'Υπολογισμός της αναπροσαρμογής' }} />
        <GuideToc sections={Object.values(S)} />

        {/* Εισαγωγή */}
        <p className="lg-p">
          {`Σε επαγγελματικό ακίνητο με μίσθωση που είναι ήδη σε ισχύ, η αναπροσαρμογή του μισθώματος, δηλαδή η αύξηση του ενοικίου, έχει ανώτατο όριο ${CAP_PCT} και το ${YEAR}, ακόμη κι αν ο όρος της σύμβασης δίνει μεγαλύτερο ποσοστό. Ο οδηγός δείχνει τις δύο περιόδους, ποιες μισθώσεις καλύπτει το όριο και ποιες όχι, ποιοι εκμισθωτές εξαιρούνται και πόσο αλλάζει το μίσθωμα σε ένα παράδειγμα με αριθμούς.`}
        </p>

        {/* 1. Ο κανόνας */}
        <H2 {...S.cap} />
        <p className="lg-p">
          {`Στις υφιστάμενες επαγγελματικές μισθώσεις του ΠΔ 34/1995 η αναπροσαρμογή του μισθώματος από ${FROM} έως ${TO} δεν επιτρέπεται να ξεπεράσει το ${CAP_PCT} επί του μισθώματος του ${BASE_YEAR}. Το όριο ισχύει ακόμη κι αν οι αγοραίες τιμές ανέβηκαν περισσότερο. Νομική βάση είναι το άρθρο 96 παρ. 1 του ν. 5007/2022, όπως άλλαξε με το ${CAP_ACT.article} (${CAP_ACT.fek}).`}
        </p>
        <p className="lg-p">{`Το ${PAST.year} ίσχυε το ίδιο ποσοστό, με βάση το μίσθωμα του ${PAST.base} (${PAST.law}).`}</p>
        <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ '--tbl-min': '320px' } as CSSProperties}>
              <caption>{`Οι δύο περίοδοι του ορίου ${CAP_PCT}`}</caption>
              <thead>
                <tr>
                  <th scope="col">Περίοδος</th>
                  <th scope="col">Όριο και βάση</th>
                  <th scope="col">Διάταξη</th>
                </tr>
              </thead>
              <tbody>
                {PERIODS.map(p => (
                  <tr key={p.year}>
                    <th scope="row">{p.span}</th>
                    <td data-label="Όριο και βάση">{`${p.pct} επί του μισθώματος του ${p.base}`}</td>
                    <td data-label="Διάταξη">{p.law}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p">
          {`Το ${CAP_PCT} είναι ανώτατο όριο, όχι υποχρεωτική αύξηση. Αν ο όρος της σύμβασης δίνει μικρότερη αναπροσαρμογή, ισχύει ο όρος.`}
        </p>

        {/* 2. Πεδίο */}
        <H2 {...S.covers} />
        <p className="lg-p">{`Για την περίοδο του ${YEAR} το όριο εφαρμόζεται όταν ισχύουν και τα τρία:`}</p>
        <ul className="lg-ul">
          <li>{'Η μίσθωση είναι επαγγελματική ή εμπορική και διέπεται από το ΠΔ 34/1995.'}</li>
          <li>{`Η μίσθωση είναι υφιστάμενη, δηλαδή δεν υπογράφηκε μέσα στο ${YEAR} (κατά την κρατούσα ερμηνεία· ο νόμος δεν το γράφει ρητά).`}</li>
          <li>{`Η αναπροσαρμογή γίνεται μέσα στο διάστημα ${FROM} έως ${TO}.`}</li>
        </ul>
        <p className="lg-p">
          {`Βάση του υπολογισμού είναι το μίσθωμα του ${BASE_YEAR}, όχι το μίσθωμα της αρχικής σύμβασης. Το ίδιο ισχύει όταν ο όρος συνδέεται με τον Δείκτη Τιμών Καταναλωτή: αν η μεταβολή που ορίζει η σύμβαση ξεπερνά το ${CAP_PCT}, η αύξηση σταματά στο ${CAP_PCT}.`}
        </p>
        <p className="lg-p">
          {`${rentCapSecondYear()} Ελεύθερα συμφωνείται μόνο το αρχικό μίσθωμα όσων υπογράφονται μέσα στο ${YEAR}.`}
        </p>
        <p className="lg-p">
          {'Το όριο πιάνει και τις αυξήσεις που είχαν συμφωνηθεί από πριν σε σταθερό ποσό ή ποσοστό. Ο νόμος δεν τις εξαιρεί.'}
        </p>

        {/* 3. Εκτός ορίου */}
        <H2 {...S.outside} />
        <p className="lg-p">
          {`Το όριο δεν ισχύει στη μίσθωση κατοικίας. Για την κατοικία δεν υπάρχει γενικό ανώτατο όριο από το κράτος. Εκεί η αύξηση βασίζεται στον όρο της σύμβασης ή σε νέα συμφωνία που αποδέχεται ο ενοικιαστής.`}
        </p>
        <p className="lg-p">
          {rentCapNewLease(YEAR)}
        </p>

        {/* 4. Εξαιρέσεις */}
        <H2 {...S.exempt} />
        <p className="lg-p">{'Το όριο δεν δεσμεύει τέσσερις κατηγορίες εκμισθωτών:'}</p>
        <ul className="lg-ul">
          <li>{'Ανώνυμες Εταιρείες Επενδύσεων Ακίνητης Περιουσίας (ΑΕΕΑΠ).'}</li>
          <li>{'Εταιρείες που ανήκουν κατά πλειοψηφία σε Οργανισμούς Εναλλακτικών Επενδύσεων (ΟΕΕ), αν η έδρα των Οργανισμών δεν είναι σε μη συνεργάσιμο κράτος ή σε χώρα υψηλού κινδύνου.'}</li>
          <li>{'Επιχειρήσεις εκμετάλλευσης εμπορικού κέντρου επιφάνειας τουλάχιστον 15.000 τ.μ.'}</li>
          <li>{'Εταιρείες που ανήκουν κατά 100% στο Δημόσιο και οι θυγατρικές τους.'}</li>
        </ul>
        <p className="lg-p">
          {`Αν η υπαγωγή σε κάποια από αυτές δεν είναι βέβαιη, την επιβεβαιώνει δικηγόρος ή λογιστής πριν από αύξηση πάνω από ${CAP_PCT}.`}
        </p>

        {/* 5. Παράδειγμα */}
        <H2 {...S.example} />
        <p className="lg-p">
          {`Επαγγελματική μίσθωση με μίσθωμα ${feWhole(EX.rent)} τον μήνα το ${BASE_YEAR}. Η σύμβαση προβλέπει ετήσια αναπροσαρμογή ${fpRate(EX.clause)} και η αναπροσαρμογή γίνεται μέσα στο ${YEAR}.`}
        </p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Κατά τον όρο της σύμβασης:'}</strong>{` ${feWhole(EX.rent)} × ${fpRate(EX.clause)} = ${feWhole(R.uncappedRent - EX.rent)}, άρα ${feWhole(R.uncappedRent)}.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Με το όριο: ${feWhole(EX.rent)} × ${CAP_PCT} = ${feWhole(R.increase)}, άρα έως ${feWhole(R.newRent)}.`}</strong></li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Διαφορά:'}</strong>{` ${feWhole(R.uncappedRent)} − ${feWhole(R.newRent)} = ${feWhole(DIFF)} τον μήνα, δηλαδή ${feWhole(DIFF * 12)} σε δώδεκα μήνες.`}</li>
        </ul>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
          {`Αν ο όρος έδινε ${fpRate(EX.low)}, το νέο μίσθωμα θα ήταν ${feWhole(EX.rent)} × ${fn(1 + EX.low / 100, 2)} = ${feWhole(R_LOW.newRent)}. Είναι κάτω από το όριο των ${feWhole(R.newRent)}, οπότε ισχύει ο όρος χωρίς αλλαγή.`}
        </div>

        {/* 6. Στην πράξη */}
        <H2 {...S.todo} />
        <ul className="lg-ul">
          <li>{'Βρες στη σύμβαση τον όρο αναπροσαρμογής: το ποσοστό ή τον δείκτη και τον μήνα που εφαρμόζεται.'}</li>
          <li>{`Υπολόγισε το μίσθωμα κατά τον όρο και σύγκρινέ το με το μίσθωμα του προηγούμενου έτους × ${CAP_FACTOR} (του ${BASE_YEAR} για το ${YEAR}). Ισχύει το μικρότερο από τα δύο.`}</li>
          <li>{'Η '}<Link href="/anaprosarmogi-enoikiou" className="lp-link" style={LINK_STYLE}>αναπροσαρμογή ενοικίου</Link>{' κάνει τη σύγκριση μόνη της και δείχνει το μίσθωμα ανά έτος, με το όριο όπου ισχύει.'}</li>
          <li>{'Χρέωσε το μικρότερο από τα δύο ποσά.'}</li>
          <li>{'Αν ο όρος δεν είναι σαφής ή αν ίσως ισχύει εξαίρεση, ρώτησε δικηγόρο ή λογιστή πριν ειδοποιήσεις τον μισθωτή.'}</li>
        </ul>

        {/* 7. Ψηφιακό Τέλος Συναλλαγής: ήταν θαμμένο σε μία κουκκίδα της ενότητας 6
            (27/12/2026). Το κείμενο είναι της κουκκίδας και της γραμμής των πηγών. */}
        <H2 {...S.stamp} />
        <p className="lg-p">
          {`Το Ψηφιακό Τέλος Συναλλαγής ${STAMP} υπολογίζεται επί του μισθώματος της επαγγελματικής μίσθωσης και πήρε τη θέση του χαρτοσήμου, με τον ίδιο συντελεστή (άρθρο 6 ν. 5177/2025). Στο παράδειγμα, στα ${feWhole(R.newRent)} είναι ${stamp(R.newRent)} τον μήνα αντί για ${stamp(R.uncappedRent)} στα ${feWhole(R.uncappedRent)}. Δεν οφείλεται αν η μίσθωση έχει νομίμως υπαχθεί σε ΦΠΑ.`}
        </p>
        <p className="lg-p">{'Το δηλώνει και το αποδίδει ο ιδιοκτήτης. Στη μίσθωση κατοικίας δεν επιβάλλεται.'}</p>

        {/* 8. Πηγές / νομική βάση */}
        <GuideSources over="8. Τεκμηρίωση" sources={SOURCES} guide={GUIDE} />

        <GuideCta title="Τι μένει καθαρό από το νέο μίσθωμα" href="/kathari-apodosi" action="Υπολογισμός του καθαρού ποσού">
          {`Ο υπολογισμός καθαρής απόδοσης δέχεται το νέο μίσθωμα και δείχνει τι μένει μετά τον φόρο, τον ΕΝΦΙΑ και τις δαπάνες. Με τον ίδιο τρόπο υπολογίζει και ο πίνακας ελέγχου του ${PRODUCT_NAME}.`}
        </GuideCta>

        {/* Συχνές ερωτήσεις */}
        <GuideFaq title="Ό,τι ρωτούν για το πλαφόν" faq={FAQ} />

        <RelatedGuides current={GUIDE} />

        {/* Αποποίηση */}
        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {'Ο παρών οδηγός είναι ενημερωτικός. Η εφαρμογή του ορίου εξαρτάται από τη σύμβαση και από το ποιος είναι ο εκμισθωτής. Δεν αποτελεί νομική συμβουλή ούτε υποκαθιστά δικηγόρο ή λογιστή.'}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}
