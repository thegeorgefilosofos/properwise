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
//   · Το όριο, η περίοδος 1/1/2026 έως 31/12/2026, η βάση (μίσθωμα του 2025),
//     η εξαίρεση της κατοικίας και των νέων μισθώσεων του 2026 και οι τρεις
//     εξαιρούμενοι εκμισθωτές: lib/accounting/updates2026.ts, εγγραφή
//     `commercial-rent-cap-3pct` (άρθρο 59 ν. 5255/2025 · άρθρο 96 ν. 5007/2022).
//     Η ίδια διατύπωση υπάρχει στο TabTenantCare.tsx («Νόμιμη αύξηση ενοικίου»).
//   · Κατοικία χωρίς γενικό κρατικό πλαφόν το 2026 και αύξηση μόνο με ρητό όρο
//     ή νέα συμφωνία: TabTenantCare.tsx, ίδιο μπλοκ, κλάδος κατοικίας.
//   · Ψηφιακό Τέλος Συναλλαγής 3,6% επί του μισθώματος, όχι σε μίσθωση που
//     υπήχθη νομίμως σε ΦΠΑ: TabTenantCare.tsx (άρθρο 6 ν. 5177/2025).
//   · Αναπροσαρμογή με ΔΤΚ (δωδεκάμηνη μεταβολή ή 75% αυτής, κατά τη σύμβαση):
//     lib/market/cpi.ts.
//   · Το όριο, η περίοδος και το έτος βάσης από το `COMMERCIAL_RENT_CAP_2026`
//     (lib/documents/rentAdjustment.ts), τη σταθερά που εφαρμόζει και η
//     ειδοποίηση αναπροσαρμογής. Το παράδειγμα το βγάζει η `computeRentAdjustment`
//     με την ίδια σταθερά και το τέλος το `COMMERCIAL_STAMP_DUTY`
//     (lib/billing/commercialLease.ts). Ως τις 20/10/2026 και τα τρία ήταν
//     γραμμένα με το χέρι σε περίπου τριάντα πέντε σημεία της σελίδας.
//
// ΤΙ ΔΕΝ ΛΕΕΙ. Για το 2027 η πηγή δεν ορίζει τίποτα· η σελίδα το λέει και
// παραπέμπει σε δικηγόρο ή λογιστή.
//
// Server Component για SEO/ταχύτητα. Καμία εξάρτηση από 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer,
  RelatedGuides, guideJsonLd, type GuideFaqItem,
} from '../GuideParts';
import { fe, feWhole, fn, fpRate, grDate } from '@/lib/core/format';
import { COMMERCIAL_RENT_CAP_2026 as CAP, RENT_CAP_EXEMPT, computeRentAdjustment } from '@/lib/documents/rentAdjustment';
import { rentCapNewLease } from '@/lib/documents/rentCap';
import { notYetPublished } from '@/lib/legal/nextYear';
import { COMMERCIAL_STAMP_DUTY } from '@/lib/billing/commercialLease';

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

const H1 = `Πλαφόν ${CAP_PCT} στις επαγγελματικές μισθώσεις ${YEAR}: ποιον αφορά`;
const TITLE = H1;
// Κάτω από 160 χαρακτήρες: τόσα δείχνει η σελίδα αποτελεσμάτων πριν κόψει.
const DESC =
  `Το ${YEAR} η αναπροσαρμογή στις υφιστάμενες επαγγελματικές μισθώσεις σταματά στο ${CAP_PCT} `
  + `του μισθώματος του ${BASE_YEAR}. Ποιους αφορά και ποιους όχι, με παράδειγμα.`;
// Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (22/12/2026), 40 με 60 λέξεις, με το παράδειγμα της μηχανής.
const QUICK = `Από ${FROM} έως ${TO} η αναπροσαρμογή του μισθώματος στις υφιστάμενες επαγγελματικές μισθώσεις `
  + `σταματά στο ${CAP_PCT} του μισθώματος του ${BASE_YEAR}, ό,τι κι αν λέει η σύμβαση (άρθρο 59 ν. 5255/2025). `
  + `Μίσθωμα ${feWhole(EX.rent)} με όρο ${fpRate(EX.clause)} γίνεται ${fe(R.newRent)} αντί για ${fe(R.uncappedRent)}. `
  + 'Δεν αφορά κατοικίες· τις νέες μισθώσεις η κρατούσα ερμηνεία τις εξαιρεί.';
const GUIDE = guideAt('/odigos/plafon-3-emporikes-misthoseis-2026');
const URL = siteUrl(GUIDE.href);

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, type: 'article', image: shareImage('odigos-plafon-3-emporikes-misthoseis-2026') });

// Οι ερωτήσεις τροφοδοτούν ΚΑΙ την ορατή λίστα ΚΑΙ το δομημένο σχήμα: μία πηγή.
const FAQ: GuideFaqItem[] = [
  {
    q: `Ισχύει το πλαφόν ${CAP_PCT} και για ενοίκιο κατοικίας;`,
    a: 'Όχι. Το όριο αφορά μόνο τις υφιστάμενες επαγγελματικές μισθώσεις του ΠΔ 34/1995. '
     + `Για το ${YEAR} δεν υπάρχει γενικό κρατικό πλαφόν στα ενοίκια κατοικίας· εκεί η αύξηση `
     + 'χρειάζεται ρητό όρο αναπροσαρμογής στη σύμβαση ή νέα συμφωνία που αποδέχεται ο μισθωτής.',
  },
  {
    q: `Τι ισχύει αν η σύμβαση ορίζει αύξηση ${fpRate(EX.clause)};`,
    a: `Μέσα στο ${YEAR} η αναπροσαρμογή δεν ξεπερνά το ${CAP_PCT} επί του μισθώματος του ${BASE_YEAR}. Με `
     + `μίσθωμα ${feWhole(EX.rent)} το νέο ποσό φτάνει έως ${feWhole(R.newRent)} και όχι ${feWhole(R.uncappedRent)}. Αν ο όρος δίνει λιγότερο `
     + `από ${CAP_PCT}, ισχύει ο όρος.`,
  },
  {
    q: `Ισχύει σε μίσθωση που υπογράφω μέσα στο ${YEAR};`,
    a: rentCapNewLease(YEAR),
  },
  {
    q: 'Ποιοι εκμισθωτές εξαιρούνται από το πλαφόν στο επαγγελματικό ενοίκιο;',
    // ΟΙ ΕΞΑΙΡΕΣΕΙΣ ΟΠΩΣ ΤΙΣ ΓΡΑΦΟΥΝ ΟΙ ΠΗΓΕΣ (απόφαση ιδιοκτήτη 20/10/2026): όχι
    // «ΟΣΕΚΑ», που δεν το ονομάζει καμία, αλλά ΟΕΕ· και «τουλάχιστον», όχι «άνω
    // των», 15.000 τ.μ. (άρθρο 96 ν. 5007/2022, όπως το παραθέτουν ΠΟΜΙΔΑ και lawspot).
    a: 'Οι ΑΕΕΑΠ, οι εταιρείες που ανήκουν κατά πλειοψηφία σε Οργανισμούς Εναλλακτικών '
     + 'Επενδύσεων (ΟΕΕ), οι επιχειρήσεις εκμετάλλευσης εμπορικού κέντρου επιφάνειας τουλάχιστον '
     + '15.000 τ.μ. και οι εταιρείες που ανήκουν κατά 100% στο Δημόσιο. Αν η υπαγωγή σε κάποια από αυτές δεν είναι βέβαιη, '
     + 'την επιβεβαιώνει δικηγόρος ή λογιστής.',
  },
  {
    q: `Ισχύει το πλαφόν και το ${YEAR + 1};`,
    a: `Η διάταξη ορίζει το όριο μόνο για το διάστημα ${FROM} έως ${TO}. ${notYetPublished(YEAR + 1)}`,
  },
];

// Οι πηγές/νομική βάση, ορατές όπως στα εργαλεία (E-E-A-T).
const SOURCES: string[] = [
  `Πλαφόν αναπροσαρμογής ${CAP_PCT} επί του μισθώματος του ${BASE_YEAR} στις υφιστάμενες επαγγελματικές μισθώσεις (ΠΔ 34/1995), από ${FROM} έως ${TO} · άρθρο 59 ν. 5255/2025 (ΦΕΚ Α΄ 219/2025) · άρθρο 96 ν. 5007/2022.`,
  `Εκτός ορίου: μισθώσεις κατοικίας και εκμισθωτές που είναι ${RENT_CAP_EXEMPT} (ίδιες διατάξεις). Οι νέες μισθώσεις του ${YEAR} δεν εξαιρούνται ρητά· η εξαίρεσή τους είναι η κρατούσα ερμηνεία.`,
  notYetPublished(YEAR + 1),
  `Ψηφιακό Τέλος Συναλλαγής ${STAMP} επί του μισθώματος της επαγγελματικής μίσθωσης, στη θέση του χαρτοσήμου με τον ίδιο συντελεστή · άρθρο 6 ν. 5177/2025.`,
  'Αναπροσαρμογή με τον Δείκτη Τιμών Καταναλωτή: δωδεκάμηνη μεταβολή ή 75% αυτής, όπως ορίζει η σύμβαση (μηνιαίο δελτίο ΕΛΣΤΑΤ).',
];

// Οι ενότητες τροφοδοτούν ΚΑΙ τις κεφαλίδες ΚΑΙ τα περιεχόμενα: μία πηγή.
const S = {
  cap: { id: 'orio', over: '1. Ο κανόνας', title: 'Τι ορίζει το όριο' },
  covers: { id: 'poies-misthoseis', over: '2. Πεδίο', title: 'Ποιες μισθώσεις αφορά' },
  outside: { id: 'ektos-oriou', over: '3. Εκτός ορίου', title: 'Κατοικία και νέες μισθώσεις' },
  exempt: { id: 'exaireseis', over: '4. Εξαιρέσεις', title: 'Ποιοι εκμισθωτές εξαιρούνται' },
  example: { id: 'paradeigma', over: '5. Παράδειγμα', title: `Όρος ${fpRate(EX.clause)}, όριο ${CAP_PCT}` },
  todo: { id: 'ti-kaneis', over: '6. Στην πράξη', title: 'Τι κάνει ο εκμισθωτής' },
} as const;

export default function Page() {
  const jsonLd = guideJsonLd({
    guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: `Όριο αναπροσαρμογής ${CAP_PCT} στις υφιστάμενες επαγγελματικές μισθώσεις για το ${YEAR}`,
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
        <GuideToc sections={Object.values(S)} />

        {/* Εισαγωγή */}
        <p className="lg-p">
          {`Σε επαγγελματικό ακίνητο με μίσθωση που ήδη τρέχει, η αναπροσαρμογή του μισθώματος μέσα στο ${YEAR} έχει ανώτατο όριο: ${CAP_PCT} επί του μισθώματος του ${BASE_YEAR}. Το όριο ισχύει από ${FROM} έως ${TO}, ακόμη κι αν ο όρος της σύμβασης δίνει μεγαλύτερο ποσοστό.`}
        </p>
        <p className="lg-p">
          {'Ο οδηγός δείχνει ποιες μισθώσεις πιάνει το όριο, ποιες μένουν έξω, ποιοι εκμισθωτές εξαιρούνται και πόσο αλλάζει το μίσθωμα σε ένα παράδειγμα με αριθμούς.'}
        </p>

        {/* 1. Ο κανόνας */}
        <H2 {...S.cap} />
        <p className="lg-p">
          {`Στις υφιστάμενες επαγγελματικές μισθώσεις του ΠΔ 34/1995 η αναπροσαρμογή του μισθώματος από ${FROM} έως ${TO} δεν επιτρέπεται να ξεπεράσει το ${CAP_PCT} επί του μισθώματος του ${BASE_YEAR}. Το όριο ισχύει ακόμη κι αν οι αγοραίες τιμές ανέβηκαν περισσότερο. Νομική βάση είναι το άρθρο 59 του ν. 5255/2025 και το άρθρο 96 του ν. 5007/2022.`}
        </p>
        <p className="lg-p">
          {`Το ${CAP_PCT} είναι ανώτατο όριο, όχι υποχρεωτική αύξηση. Αν ο όρος της σύμβασης δίνει μικρότερη αναπροσαρμογή, ισχύει ο όρος.`}
        </p>

        {/* 2. Πεδίο */}
        <H2 {...S.covers} />
        <p className="lg-p">{'Το όριο εφαρμόζεται όταν ισχύουν και τα τρία:'}</p>
        <ul className="lg-ul">
          <li>{'Η μίσθωση είναι επαγγελματική ή εμπορική και διέπεται από το ΠΔ 34/1995.'}</li>
          <li>{`Η μίσθωση είναι υφιστάμενη, δηλαδή δεν υπογράφηκε μέσα στο ${YEAR} (κατά την κρατούσα ερμηνεία· ο νόμος δεν το γράφει ρητά).`}</li>
          <li>{`Η αναπροσαρμογή γίνεται μέσα στο διάστημα ${FROM} έως ${TO}.`}</li>
        </ul>
        <p className="lg-p">
          {`Βάση του υπολογισμού είναι το μίσθωμα του ${BASE_YEAR}, όχι το μίσθωμα της αρχικής σύμβασης. Το ίδιο ισχύει όταν ο όρος συνδέεται με τον Δείκτη Τιμών Καταναλωτή: αν η μεταβολή που ορίζει η σύμβαση ξεπερνά το ${CAP_PCT}, η αύξηση σταματά στο ${CAP_PCT}.`}
        </p>

        {/* 3. Εκτός ορίου */}
        <H2 {...S.outside} />
        <p className="lg-p">
          {`Το όριο δεν ισχύει στη μίσθωση κατοικίας. Για το ${YEAR} δεν υπάρχει γενικό κρατικό πλαφόν στα ενοίκια κατοικίας. Εκεί το ενοίκιο αυξάνεται μόνο με ρητό όρο αναπροσαρμογής στη σύμβαση ή με νέα συμφωνία που αποδέχεται ο μισθωτής.`}
        </p>
        <p className="lg-p">
          {rentCapNewLease(YEAR)}
        </p>

        {/* 4. Εξαιρέσεις */}
        <H2 {...S.exempt} />
        <p className="lg-p">{'Το όριο δεν δεσμεύει τρεις κατηγορίες εκμισθωτών:'}</p>
        <ul className="lg-ul">
          <li>{'ΑΕΕΑΠ και εταιρείες που ανήκουν κατά πλειοψηφία σε Οργανισμούς Εναλλακτικών Επενδύσεων (ΟΕΕ).'}</li>
          <li>{'Επιχειρήσεις εκμετάλλευσης εμπορικού κέντρου επιφάνειας τουλάχιστον 15.000 τ.μ.'}</li>
          <li>{'Εταιρείες που ανήκουν κατά 100% στο Δημόσιο.'}</li>
        </ul>
        <p className="lg-p">
          {`Αν η υπαγωγή σε κάποια από αυτές δεν είναι βέβαιη, την επιβεβαιώνει δικηγόρος ή λογιστής πριν από αύξηση πάνω από ${CAP_PCT}.`}
        </p>

        {/* 5. Παράδειγμα */}
        <H2 {...S.example} />
        <p className="lg-p">
          {`Επαγγελματική μίσθωση με μίσθωμα ${feWhole(EX.rent)} τον μήνα το ${BASE_YEAR}. Η σύμβαση προβλέπει ετήσια αναπροσαρμογή ${fpRate(EX.clause)}.`}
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
          <li>{'Ο όρος αναπροσαρμογής: το ποσοστό ή ο δείκτης και ο μήνας που εφαρμόζεται.'}</li>
          <li>{`Το μίσθωμα κατά τον όρο, δίπλα στο μίσθωμα του ${BASE_YEAR} × ${CAP_FACTOR}. Ισχύει το μικρότερο από τα δύο.`}</li>
          <li>{`Ο υπολογισμός αναπροσαρμογής ενοικίου κάνει τη σύγκριση μόνος του και δείχνει το μίσθωμα ανά έτος, με το όριο μέσα στο ${YEAR}.`}</li>
          <li>{`Χρέωση του σωστού ποσού. Το Ψηφιακό Τέλος Συναλλαγής ${STAMP} υπολογίζεται επί του μισθώματος: στα ${feWhole(R.newRent)} είναι ${stamp(R.newRent)} τον μήνα αντί για ${stamp(R.uncappedRent)} στα ${feWhole(R.uncappedRent)}. Δεν οφείλεται αν η μίσθωση έχει νομίμως υπαχθεί σε ΦΠΑ.`}</li>
          <li>{'Αν ο όρος είναι διατυπωμένος ασαφώς ή αν τίθεται θέμα εξαίρεσης, επιβεβαίωση με δικηγόρο ή λογιστή πριν από την ειδοποίηση του μισθωτή.'}</li>
        </ul>

        {/* 7. Πηγές / νομική βάση */}
        <GuideSources over="7. Τεκμηρίωση" sources={SOURCES} guide={GUIDE} />

        <GuideCta title="Το μίσθωμα μέσα στο όριο, καθαρό" href="/kathari-apodosi" action="Υπολογισμός του καθαρού ποσού">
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

      <PublicFooter />
    </div>
  );
}
