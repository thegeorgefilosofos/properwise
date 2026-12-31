// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: «ΟΡΙΣΤΙΚΟΠΟΙΗΣΗ ΕΝΦΙΑ: ΤΙ ΕΙΝΑΙ, ΠΟΙΟΣ ΤΗΝ ΚΑΝΕΙ ΚΑΙ ΠΟΤΕ»
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (31/12/2026). «οριστικοποιηση ενφια», «οριστικοποίηση ενφια» και
// «οριστικοποίηση ενφια από συμβολαιογράφο»: 2.324 εμφανίσεις και 0 κλικ στο
// τρίμηνο (Search Console). Απαντούσε μόνο η 5η ενότητα του οδηγού πληρωμής.
// Εκεί έμειναν δύο προτάσεις και ο σύνδεσμος, για να μην κονταροχτυπιούνται.
//
// ΜΟΝΟ ΟΣΑ ΕΛΕΓΕ ΗΔΗ Ο ΟΔΗΓΟΣ ΠΛΗΡΩΜΗΣ, με τις ίδιες πηγές
// (data/accounting-sources.json: enfia_certificate, enfia_certificate_decision).
// Πρόστιμο, αμοιβή ή προθεσμία του συμβολαιογράφου δεν γράφονται: δεν έχουν πηγή
// που διαβάστηκε.
//
// ΧΩΡΙΣ page.tsx: τον αποδίδει ο διανομέας του /en (app/odigos/GuideDoc.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { fpRate } from '@/lib/core/format';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import { AADE_CALENDAR_URL } from '@/lib/tax/greekTaxCalendar';
import { SOURCES as LAW } from '@/lib/guides/sources';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import { LINK_STYLE, type GuideFaqItem, type GlanceFact } from '../GuideParts';
import { GuideDoc, EXT, type DocSection } from '../GuideDoc';
import { CERT_TOLERANCE as TOL, GOV_FINALIZE, MITOS_CERT } from '../enfiaCertificate';

const GUIDE = guideAt('/odigos/oristikopoiisi-enfia');
const H1 = GUIDE.title;

export const metadata: Metadata = publicMetadata({
  title: H1, description: GUIDE.desc, url: siteUrl(GUIDE.href), type: 'article',
  image: shareImage('odigos-oristikopoiisi-enfia'),
});

const STRONG = { color: 'var(--text-primary)' } as const;
const PORTAL = AADE_DESTINATIONS.enfia;
/** Μόνο όσα πατάει ο χρήστης: το τελευταίο βήμα του μητρώου λέει τι βρίσκεις εκεί. */
const PATH_TEXT = PORTAL.steps.slice(0, -1).map(s => `«${s}»`).join(', ');
const VALIDITY = 'Αν εκδόθηκε πριν βγουν τα εκκαθαριστικά ΕΝΦΙΑ της χρονιάς, ισχύει ως την ημέρα που θα βγουν. Αν εκδόθηκε μετά, ισχύει ως τις 31 Δεκεμβρίου του ίδιου έτους.';

const GLANCE: readonly GlanceFact[] = [
  { k: 'Ποιος', v: 'ο συμβολαιογράφος' },
  { k: 'Πότε', v: 'την ώρα του συμβολαίου' },
  { k: 'Ο ιδιοκτήτης', v: 'εκδίδει το πιστοποιητικό' },
  { k: 'Κάθε πιστοποιητικό', v: 'για ένα συμβόλαιο' },
];

/** Βήμα, ποιος, πού. */
const ROLES: readonly (readonly [string, string, string])[] = [
  ['Έλεγχος του Ε9', 'Ο ιδιοκτήτης', 'myAADE'],
  ['Έκδοση πιστοποιητικού', 'Ο ιδιοκτήτης', 'myAADE'],
  ['Έλεγχος ότι ισχύει', 'Ο συμβολαιογράφος', 'Taxisnet'],
  ['Επισύναψη', 'Ο συμβολαιογράφος', 'Στο συμβόλαιο'],
  ['Οριστικοποίηση', 'Ο συμβολαιογράφος', 'Υπηρεσία στο gov.gr'],
];

const FAQ: GuideFaqItem[] = [
  {
    q: 'Ποιος κάνει την οριστικοποίηση ΕΝΦΙΑ;',
    a: 'Ο συμβολαιογράφος που κάνει το συμβόλαιο, την ώρα που επισυνάπτει το πιστοποιητικό σε αυτό.',
  },
  {
    q: 'Μπορώ να κάνω εγώ την οριστικοποίηση;',
    a: 'Όχι. Ο ιδιοκτήτης εκδίδει το πιστοποιητικό στο myAADE και το δίνει στον συμβολαιογράφο. Από εκεί και πέρα δεν κάνει τίποτα.',
  },
  {
    q: 'Πόσο ισχύει το πιστοποιητικό ΕΝΦΙΑ;',
    a: VALIDITY,
  },
  {
    q: 'Χρειάζομαι νέο πιστοποιητικό για δεύτερο συμβόλαιο;',
    a: 'Ναι. Μετά την οριστικοποίηση το πιστοποιητικό δεν χρησιμοποιείται ξανά. Για το επόμενο συμβόλαιο εκδίδεις νέο, χωρίς κόστος.',
  },
  {
    q: 'Πουλάω και χρωστάω ΕΝΦΙΑ. Βγαίνει το πιστοποιητικό;',
    a: 'Ναι, για πώληση εκδίδεται κανονικά. Για γονική παροχή ή δωρεά δεν πρέπει να χρωστάς ληξιπρόθεσμο ΕΝΦΙΑ για το ακίνητο που δίνεις.',
  },
];

const SECTIONS: readonly DocSection[] = [
  {
    id: 'poios', over: '1. Οι ρόλοι', title: 'Ποιος κάνει τι στην οριστικοποίηση ΕΝΦΙΑ;',
    body: <>
      <p className="lg-p">
        {'Ο συμβολαιογράφος ελέγχει ότι το πιστοποιητικό ισχύει, το επισυνάπτει στο συμβόλαιο και το δεσμεύει σε αυτό. Η οριστικοποίηση αφορά το πιστοποιητικό, όχι τον φόρο.'}
      </p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '320px' } as CSSProperties}>
            <caption>Ποιος κάνει τι</caption>
            <thead><tr><th scope="col">Βήμα</th><th scope="col">Ποιος</th><th scope="col">Πού</th></tr></thead>
            <tbody>
              {ROLES.map(([step, who, where]) => (
                <tr key={step}>
                  <th scope="row">{step}</th>
                  <td className="po-stack-full" data-label="Ποιος">{who}</td>
                  <td className="po-stack-full" data-label="Πού">{where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>,
  },
  {
    id: 'vimata', over: '2. Πριν από το συμβόλαιο', title: 'Τι κάνει ο ιδιοκτήτης πριν από το συμβόλαιο;',
    body: <>
      <ol className="lg-ul">
        <li>
          <strong style={STRONG}>{'Έλεγξε το Ε9. '}</strong>
          {'Σε πώληση το πιστοποιητικό βεβαιώνει ότι το ακίνητο υπάρχει στο Ε9 των πέντε προηγούμενων ετών. Αν εκδοθεί μετά το εκκαθαριστικό της χρονιάς, βεβαιώνει και το έτος της πώλησης. Αν βρεις λάθος, δες '}
          <Link href="/odigos/diorthosi-e9" className="lp-link" style={LINK_STYLE}>πώς διορθώνεται το Ε9</Link>.
        </li>
        <li>
          <strong style={STRONG}>{'Βρες τον ΑΤΑΚ. '}</strong>
          {'Είναι ο Αριθμός Ταυτότητας Ακινήτου και γράφεται στο Ε9.'}
        </li>
        <li>
          <strong style={STRONG}>{'Βγάλε το πιστοποιητικό. '}</strong>
          {'Μπες στο '}
          <a href={PORTAL.url} {...EXT} style={LINK_STYLE}>{PORTAL.portal}</a>
          {` με τους κωδικούς Taxisnet, άνοιξε ${PATH_TEXT}, μετά «Πιστοποιητικά» και γράψε τον ΑΤΑΚ. Δεν κοστίζει τίποτα.`}
        </li>
        <li>
          <strong style={STRONG}>{'Δώσε το στον συμβολαιογράφο. '}</strong>
          {'Την οριστικοποίηση την κάνει εκείνος.'}
        </li>
      </ol>
      <p className="lg-p" style={{ marginTop: 16 }}>
        <strong style={STRONG}>{'Μικρή διαφορά στα τετραγωνικά. '}</strong>
        {`Διαφορά έως ${TOL.buildingSqm}\u00a0τ.μ. στο κτίσμα ή έως ${fpRate(TOL.plotPct)} στο οικόπεδο δεν εμποδίζει το συμβόλαιο (άρθρο 60 παρ. 1 ν. 5104/2024).`}
      </p>
    </>,
  },
  {
    id: 'isxys', over: '3. Ισχύς', title: 'Πόσο ισχύει το πιστοποιητικό ΕΝΦΙΑ;',
    body: <>
      <p className="lg-p">{`${VALIDITY} Το ορίζει η απόφαση ΑΑΔΕ Α.1085/2023 (άρθρο 1 παρ. 6, όπως ισχύει).`}</p>
      <p className="lg-p">
        <strong style={STRONG}>{'Ένα πιστοποιητικό, ένα συμβόλαιο. '}</strong>
        {'Μόλις οριστικοποιηθεί, δεν χρησιμοποιείται ξανά. Για δεύτερο συμβόλαιο εκδίδεις νέο.'}
      </p>
    </>,
  },
  {
    id: 'ofeiles', over: '4. Οφειλές', title: 'Τι γίνεται αν χρωστάς ΕΝΦΙΑ;',
    body: <>
      <p className="lg-p">{'Εξαρτάται από το συμβόλαιο:'}</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>{'Πώληση. '}</strong>{'Το πιστοποιητικό εκδίδεται κανονικά, από 01/06/2023 (άρθρο 16 ν. 5036/2023).'}</li>
        <li><strong style={STRONG}>{'Γονική παροχή ή δωρεά. '}</strong>{'Δεν πρέπει να χρωστάς ληξιπρόθεσμο ΕΝΦΙΑ για το ακίνητο που δίνεις. Για τα υπόλοιπα ακίνητά σου ο ΕΝΦΙΑ πρέπει να είναι πληρωμένος ή σε ρύθμιση. Αν χρωστάς για το ακίνητο που δίνεις, το συμβόλαιο γίνεται μόνο αν ο συμβολαιογράφος αποδώσει το ποσό μέσα σε τρεις εργάσιμες (άρθρο 60 παρ. 1 και 3 ν. 5104/2024).'}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>
        {'Για τον φόρο και τα βήματα της μεταβίβασης στο παιδί δες τον οδηγό '}
        <Link href="/odigos/goniki-paroxi-akinitou" className="lp-link" style={LINK_STYLE}>Γονική παροχή ακινήτου</Link>.
      </p>
    </>,
  },
  {
    id: 'klironomia', over: '5. Κληρονομιά', title: 'Ποιος εκδίδει το πιστοποιητικό σε κληρονομιά;',
    body: <>
      <p className="lg-p">
        {'Για ακίνητο του θανόντος μπορεί να το εκδώσει ο συμβολαιογράφος, με εξουσιοδότηση του κληρονόμου. Τα υπόλοιπα βήματα της αποδοχής είναι στον οδηγό '}
        <Link href="/odigos/klironomia-akinitou" className="lp-link" style={LINK_STYLE}>Κληρονομιά ακινήτου</Link>.
      </p>
    </>,
  },
  {
    id: 'dilosi', over: '6. Δήλωση εισοδήματος', title: 'Είναι το ίδιο με την οριστικοποίηση της φορολογικής δήλωσης;',
    body: <>
      <p className="lg-p">
        {'Όχι. Την αυτόματη οριστικοποίηση της δήλωσης εισοδήματος την κάνει η ΑΑΔΕ, για όσες προσυμπληρωμένες δηλώσεις μείνουν ως έχουν. Η ημερομηνία της είναι στις '}
        <Link href="/odigos/forologikes-prothesmies-idioktiton" className="lp-link" style={LINK_STYLE}>φορολογικές προθεσμίες ιδιοκτήτη</Link>.
      </p>
    </>,
  },
];

const SOURCE_LINES = [
  <>{'Έλεγχος και οριστικοποίηση από τον συμβολαιογράφο: '}<a href={GOV_FINALIZE} {...EXT} style={LINK_STYLE}>Εγκυρότητα και οριστικοποίηση πιστοποιητικού ΕΝΦΙΑ στο gov.gr</a>.</>,
  <>{'Πιστοποιητικό ΕΝΦΙΑ, νομική βάση: άρθρο 60 του Κώδικα Φορολογικής Διαδικασίας, '}<a href={LAW.kfd.url} {...EXT} style={LINK_STYLE}>{LAW.kfd.cite}</a>{', πρώην άρθρο 54Α ν. 4987/2022 όπως τροποποιήθηκε με το άρθρο 16 ν. 5036/2023.'}</>,
  <>{'Τύπος, ισχύς και έκδοση του πιστοποιητικού: απόφαση ΑΑΔΕ Α.1085/2023 (ΦΕΚ Β΄ 3617/31.05.2023), όπως τροποποιήθηκε με τις Α.1082/2024 (ΦΕΚ Β΄ 2900/22.05.2024) και Α.1114/2024 (ΦΕΚ Β΄ 4293/22.07.2024, έκδοση από τον συμβολαιογράφο σε αποδοχή κληρονομιάς). Η διαδικασία: '}<a href={MITOS_CERT} {...EXT} style={LINK_STYLE}>Πιστοποιητικό ΕΝΦΙΑ στο Εθνικό Μητρώο Διοικητικών Διαδικασιών</a>.</>,
  <>{'Αυτόματη οριστικοποίηση της δήλωσης εισοδήματος: '}<a href={AADE_CALENDAR_URL} {...EXT} style={LINK_STYLE}>Φορολογικό ημερολόγιο ΑΑΔΕ</a>.</>,
];

export default function Page() {
  return (
    <GuideDoc
      guide={GUIDE} h1={H1}
      quick="Την οριστικοποίηση ΕΝΦΙΑ την κάνει ο συμβολαιογράφος την ώρα του συμβολαίου: ελέγχει ότι το πιστοποιητικό ΕΝΦΙΑ του ιδιοκτήτη ισχύει και το δεσμεύει στο συγκεκριμένο συμβόλαιο. Εσύ, ως ιδιοκτήτης, εκδίδεις μόνο το πιστοποιητικό στο myAADE: δεν κοστίζει και για κάθε συμβόλαιο βγάζεις νέο."
      intro={
        <p className="lg-p">
          <strong style={STRONG}>{'Είσαι συμβολαιογράφος; '}</strong>
          {'Η υπηρεσία είναι στο gov.gr: '}
          <a href={GOV_FINALIZE} {...EXT} style={LINK_STYLE}>Εγκυρότητα και οριστικοποίηση πιστοποιητικού ΕΝΦΙΑ</a>.
        </p>
      }
      sections={SECTIONS}
      sources={SOURCE_LINES}
      cta={{ over: 'Επόμενο βήμα', title: 'Έλεγξε το Ε9 πριν κλείσεις συμβόλαιο', href: '/odigos/diorthosi-e9', action: 'Διόρθωση του Ε9',
        text: 'Το πιστοποιητικό βεβαιώνει ότι το ακίνητο υπάρχει στο Ε9. Ο οδηγός δείχνει πώς διορθώνεται ένα λάθος στα τετραγωνικά ή σε παλιό έτος.',
        note: 'Οδηγός με τα βήματα.' }}
      faqTitle="Ό,τι ρωτούν για την οριστικοποίηση ΕΝΦΙΑ"
      faq={FAQ}
      about="Οριστικοποίηση του πιστοποιητικού ΕΝΦΙΑ από τον συμβολαιογράφο"
      glance={GLANCE}
      fine="Ο οδηγός είναι ενημερωτικός. Οι διαδρομές στο myAADE και οι όροι του πιστοποιητικού ορίζονται από την ΑΑΔΕ και μπορεί να αλλάξουν. Επιβεβαίωσέ τους με τον συμβολαιογράφο ή τον λογιστή σου."
    />
  );
}
