// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: ΑΚΙΝΗΤΟ ΣΤΗΝ ΕΛΛΑΔΑ, ΙΔΙΟΚΤΗΤΗΣ ΣΤΟ ΕΞΩΤΕΡΙΚΟ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο Έλληνας της Γερμανίας με το σπίτι στο χωριό και ο αγοραστής
// με άδεια επενδυτή ρωτούν τα ίδια: τι πληρώνω, τι δηλώνω, πότε. Η σελίδα τα
// βάζει σε μία θέση, μόνο με ό,τι μοντελοποιεί ο κώδικας ή διαβάστηκε στην
// πηγή (./sources.ts). Golden Visa χωρίς όρια αξίας: δεν επιβεβαιώθηκε το
// ισχύον κείμενο. Χωρίς δικό του `page.tsx` (../exoteriko.ts). Server Component.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { feWhole, fpRate, grDate } from '@/lib/core/format';
import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS } from '@/lib/billing/greekTax';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import { bracketsSentence } from '@/lib/facts/taxLimits';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt, guideSlug } from '../guides';
import { ABROAD_GUIDE, NON_EU_GUIDE } from '../exoteriko';
import { upcomingRows, nextOfKind } from '../forologikes-prothesmies-idioktiton/next';
import { RATES, FROM, CALC_QUERY } from '../foros-metavivasis-agorastes-ektos-ee-2027/numbers';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer,
  RelatedGuides, guideJsonLd, longDate, LINK_STYLE, type GuideFaqItem,
} from '../GuideParts';
import { ABROAD } from './sources';
import { withSignupEntry } from '@/lib/analytics/signupEntry';

const GUIDE = guideAt(ABROAD_GUIDE);
const pct = (r: number) => fpRate(r * 100);
// Η ΦΡΑΣΗ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ ΣΤΟΝ ΤΙΤΛΟ (27/12/2026). Ο κόσμος γράφει «κάτοικος εξωτερικού
// με ακίνητο στην Ελλάδα»· το «ιδιοκτήτης εξωτερικού» του παλιού τίτλου δεν έδινε καμία
// πρόταση στην αυτόματη συμπλήρωση. Η φράση μπαίνει μία φορά στον τίτλο και μία στη
// σύντομη απάντηση. Ο τίτλος της αναζήτησης μένει κάτω από 60 χαρακτήρες.
const H1 = `${GUIDE.title}: φόροι και δηλώσεις`;
const TITLE = `${GUIDE.title}: ΕΝΦΙΑ, ενοίκια`;
const DESC = 'Τι πληρώνει και τι δηλώνει στην Ελλάδα ο ιδιοκτήτης που ζει στο εξωτερικό: ΑΦΜ, ΕΝΦΙΑ, φόρος ενοικίων, προθεσμίες και ο φόρος μεταβίβασης εκτός ΕΕ.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(GUIDE.href), type: 'article', image: shareImage(guideSlug(GUIDE)) });
}

const STRONG = { color: 'var(--text-primary)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: LINK_STYLE } as const;

const FAQ: GuideFaqItem[] = [
  {
    q: 'Πληρώνω ΕΝΦΙΑ αν δεν μένω στην Ελλάδα;',
    a: 'Ναι. Ο ΕΝΦΙΑ επιβάλλεται σε ακίνητα που βρίσκονται στην Ελλάδα και ανήκουν σε κάποιον την 1η Ιανουαρίου κάθε έτους (άρθρο 8 ΚΦΠερ). Το πού μένει ο ιδιοκτήτης δεν έχει σημασία.',
  },
  {
    q: 'Φορολογείται στην Ελλάδα το ενοίκιο αν μένω στο εξωτερικό;',
    a: 'Ναι. Ο φορολογούμενος χωρίς φορολογική κατοικία στην Ελλάδα φορολογείται για το εισόδημα που προκύπτει στην Ελλάδα (άρθρο 3 παρ. 2 ΚΦΕ) και το εισόδημα από ακίνητο στην Ελλάδα είναι τέτοιο (άρθρο 5 παρ. 1 περ. ζ΄). Αν και πώς το φορολογεί και η χώρα όπου ζεις εξαρτάται από τον νόμο της και τη σύμβαση με την Ελλάδα: θα σου το πει λογιστής εκεί.',
  },
  {
    q: 'Αλλάζει κάτι στους φόρους η άδεια επενδυτή (Golden Visa);',
    a: 'Η άδεια διαμονής δεν αλλάζει τον υπολογισμό του ΕΝΦΙΑ ή του φόρου ενοικίων. Τι απαιτεί από το ακίνητο και αν επιτρέπεται η μίσθωσή του το ορίζει ο Κώδικας Μετανάστευσης και το επιβεβαιώνουν δικηγόρος και η αρμόδια υπηρεσία.',
  },
  {
    q: 'Γίνονται όλα από το εξωτερικό;',
    a: `Οι υπηρεσίες της ΑΑΔΕ γίνονται ηλεκτρονικά στο myAADE, με ΑΦΜ και κωδικούς. Το ${PRODUCT_NAME} κρατά τις προθεσμίες, την εκτίμηση ΕΝΦΙΑ, τα ενοίκια και τα έγγραφα κάθε ακινήτου σε έναν πίνακα, ώστε να βλέπεις τι οφείλεται χωρίς να είσαι στην Ελλάδα.`,
  },
];

const S = {
  owe: { id: 'ofeilo', over: '1. Η βάση', title: 'Οφείλω φόρους αν ζω στο εξωτερικό;' },
  afm: { id: 'afm', over: '2. ΑΦΜ', title: 'Χρειάζομαι ελληνικό ΑΦΜ και κωδικούς;' },
  enfia: { id: 'enfia', over: '3. ΕΝΦΙΑ', title: 'Πώς υπολογίζεται και πληρώνεται ο ΕΝΦΙΑ;' },
  rent: { id: 'enoikia', over: '4. Ενοίκια', title: 'Πώς φορολογείται το ενοίκιο;' },
  dates: { id: 'prothesmies', over: '5. Προθεσμίες', title: 'Ποιες προθεσμίες έχει ο ιδιοκτήτης στο εξωτερικό;' },
  buy: { id: 'agora', over: '6. Αγορά', title: 'Τι φόρο μεταβίβασης πληρώνει ο αγοραστής εκτός ΕΕ;' },
  visa: { id: 'golden-visa', over: '7. Golden Visa', title: 'Τι ισχύει για αγορά με άδεια επενδυτή;' },
  app: { id: 'properwise', over: `8. ${PRODUCT_NAME}`, title: 'Πώς παρακολουθώ το ακίνητο από το εξωτερικό;' },
} as const;

export default function Page() {
  const today = athensToday();
  const rows = upcomingRows(today);
  const issue = nextOfKind(rows, 'enfia-issue', today), decl = nextOfKind(rows, 'income-decl', today), e9 = nextOfKind(rows, 'e9', today);
  const jsonLd = guideJsonLd({ guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: 'Φόροι και προθεσμίες ακινήτου στην Ελλάδα για ιδιοκτήτες που ζουν στο εξωτερικό' });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: Object.values(S), cta: { href: '/ypologismos-enfia', action: 'Υπολογισμός ΕΝΦΙΑ' }, glance: [
        { k: 'ΕΝΦΙΑ', v: 'οφείλεται όπου κι αν μένεις' },
        { k: 'Επόμενο εκκαθαριστικό', v: `περίπου ${longDate(issue.date)}` },
        { k: 'Φορολογική δήλωση', v: longDate(decl.date) },
        { k: 'Αγοραστές εκτός ΕΕ', v: `${pct(RATES.main)} από ${grDate(FROM)}` },
      ] }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        {/* Η ΑΠΑΝΤΗΣΗ ΠΡΙΝ ΑΠΟ ΤΑ ΠΕΡΙΕΧΟΜΕΝΑ (27/12/2026), όπως στους υπόλοιπους οδηγούς. */}
        <GuideQuickAnswer>
          {`Ναι: ο κάτοικος εξωτερικού πληρώνει κανονικά τους φόρους του ακινήτου του στην Ελλάδα. Ο ΕΝΦΙΑ οφείλεται για ό,τι έχεις την 1η Ιανουαρίου, το ενοίκιο φορολογείται στην Ελλάδα ως εισόδημα ελληνικής πηγής και οι δηλώσεις γίνονται με τον ελληνικό ΑΦΜ στο myAADE. Ο ΕΝΦΙΑ πληρώνεται σε έως ${ENFIA_INSTALMENTS}\u00a0δόσεις.`}
        </GuideQuickAnswer>
        <p className="lg-p">
          <Link href="/ypologismos-enfia" className="lp-link po-tap" style={LINK_STYLE}>{'Υπολόγισε τον ΕΝΦΙΑ του ακινήτου σου'}</Link>
        </p>
        <GuideToc sections={Object.values(S)} />

        <H2 {...S.owe} />
        <p className="lg-p">{'Ναι, για το ακίνητο και για ό,τι αποφέρει. Ο ΕΝΦΙΑ επιβάλλεται σε ακίνητα που βρίσκονται στην Ελλάδα και ανήκουν σε κάποιον την 1η Ιανουαρίου, όπου κι αν μένει ο ιδιοκτήτης (άρθρο 8 ΚΦΠερ). Το ενοίκιο από ακίνητο στην Ελλάδα είναι εισόδημα ελληνικής πηγής και φορολογείται στην Ελλάδα, ακόμη κι αν η φορολογική σου κατοικία είναι αλλού (άρθρα 3 παρ. 2 και 5 παρ. 1 περ. ζ΄ ΚΦΕ).'}</p>
        <p className="lg-p">{'Η χώρα όπου ζεις μπορεί να φορολογεί κι αυτή το ίδιο εισόδημα· ποια χώρα φορολογεί τι το ορίζει η σύμβαση για την αποφυγή διπλής φορολογίας. Αυτό εξαρτάται από τη χώρα σου και θα σου το πει λογιστής εκεί.'}</p>

        <H2 {...S.afm} />
        <p className="lg-p">{'Το εκκαθαριστικό του ΕΝΦΙΑ, το Ε9 (η καταγραφή των ακινήτων σου) και η φορολογική δήλωση εκδίδονται και υποβάλλονται με τον ελληνικό ΑΦΜ, ηλεκτρονικά στο myAADE. Αν δεν έχεις ΑΦΜ ή κωδικούς, η επίσημη αφετηρία είναι η '}<a href={ABROAD.aadeNonResidents} {...EXT} hrefLang="en">{'ενότητα της ΑΑΔΕ για Έλληνες του εξωτερικού και μη κατοίκους'}</a>{'.'}</p>

        <H2 {...S.enfia} />
        <p className="lg-p">{'Ο ΕΝΦΙΑ υπολογίζεται ανά ακίνητο από την τιμή ζώνης, τα τετραγωνικά και τους συντελεστές ορόφου και παλαιότητας, με μειώσεις και προσαύξηση στις μεγαλύτερες αξίες. Βήμα βήμα τα εξηγεί ο οδηγός '}<Link href="/odigos/pos-ypologizetai-o-enfia" className="lp-link" style={LINK_STYLE}>{'Πώς υπολογίζεται ο ΕΝΦΙΑ'}</Link>{' και το ποσό για συγκεκριμένο ακίνητο το δίνει ο '}<Link href="/ypologismos-enfia" className="lp-link" style={LINK_STYLE}>{'υπολογισμός ΕΝΦΙΑ'}</Link>{'.'}</p>
        <p className="lg-p">{`Το εκκαθαριστικό αναμένεται γύρω στις ${longDate(issue.date)}. Πληρώνεται εφάπαξ ή σε έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις, καθεμία τουλάχιστον ${feWhole(ENFIA_MIN_INSTALMENT)}.`}</p>
        <p className="lg-p">{'Αν δεν έχεις φορολογική κατοικία στην Ελλάδα, δεν δικαιούσαι τις εκπτώσεις ΕΝΦΙΑ για χαμηλό εισόδημα, τρίτεκνους ή αναπηρία, ούτε την απαλλαγή μικρού οικισμού (άρθρα 10, 13 και 17 ΚΦΠερ). Η αυτόματη μείωση ανάλογα με την αξία της περιουσίας ισχύει κανονικά.'}</p>

        <H2 {...S.rent} />
        <p className="lg-p">{`Το ενοίκιο δηλώνεται στο Ε2 μαζί με τη φορολογική δήλωση. Από τα εισοδήματα του ${FIRST_YEAR_NEW_BRACKETS} η κλίμακα είναι ${bracketsSentence(RENTAL_TAX_BRACKETS_2026)}. Τον φόρο για το δικό σου ενοίκιο τον δίνει ο `}<Link href="/ypologismos-forou-enoikion" className="lp-link" style={LINK_STYLE}>{'υπολογισμός φόρου ενοικίων'}</Link>{' και την έκπτωση και τον κανόνα της τράπεζας ο οδηγός '}<Link href="/odigos/forologia-enoikion-2026" className="lp-link" style={LINK_STYLE}>{'Φορολογία ενοικίων'}</Link>{'.'}</p>

        <H2 {...S.dates} />
        <ul className="lg-ul">
          <li><strong style={STRONG}>{'ΕΝΦΙΑ:'}</strong>{` το εκκαθαριστικό βγαίνει γύρω στις ${longDate(issue.date)} και μετά ακολουθούν οι δόσεις.`}</li>
          <li><strong style={STRONG}>{'Φορολογική δήλωση:'}</strong>{` υποβάλλεται έως ${longDate(decl.date)}, με Ε2 αν το ακίνητο είναι μισθωμένο.`}</li>
          <li><strong style={STRONG}>{'Ε9:'}</strong>{` υποβάλλεται μόνο μετά από αλλαγή, όπως αγορά, πώληση ή κληρονομιά, έως 31 Ιανουαρίου του επόμενου έτους. Η επόμενη προθεσμία είναι ${longDate(e9.date)}.`}</li>
        </ul>
        <p className="lg-p">{'Κάθε ημερομηνία, με τη βεβαιότητα και την πηγή της, είναι στις '}<Link href="/odigos/forologikes-prothesmies-idioktiton" className="lp-link" style={LINK_STYLE}>{'φορολογικές προθεσμίες ιδιοκτήτη'}</Link>{'.'}</p>

        <H2 {...S.buy} />
        <p className="lg-p">{`Για οριστικά συμβόλαια από ${grDate(FROM)}, η κατοικία που αγοράζει φορολογικός κάτοικος εκτός ΕΕ/ΕΟΧ φορολογείται με ${pct(RATES.main)} αντί για ${pct(RATES.usual)}, εκτός αν τον καλύπτει το άρθρο 42, όπως τον Έλληνα που εγκαθίσταται στην Ελλάδα. Τα εξηγεί ο οδηγός `}<Link href={NON_EU_GUIDE} className="lp-link" style={LINK_STYLE}>{'Φόρος μεταβίβασης για αγοραστές εκτός ΕΕ'}</Link>{' και τον υπολογίζει ο '}<Link href={`/exoda-agoras-akinitou${CALC_QUERY}`} className="lp-link" style={LINK_STYLE}>{'υπολογισμός εξόδων αγοράς'}</Link>{'.'}</p>

        <H2 {...S.visa} />
        <p className="lg-p">{'Η άδεια διαμονής επενδυτή διέπεται από το άρθρο 100 του Κώδικα Μετανάστευσης, όπως αντικαταστάθηκε με το άρθρο 64 του ν. 5100/2024 και τροποποιήθηκε από τότε. Τα ελάχιστα ποσά, οι περιοχές και οι περιορισμοί μίσθωσης άλλαξαν περισσότερες από μία φορές και οι περιλήψεις που κυκλοφορούν διαφωνούν μεταξύ τους, γι’ αυτό δεν τα γράφουμε εδώ. Τα ισχύοντα είναι στην '}<a href={ABROAD.goldenVisa} {...EXT}>{'επίσημη σελίδα του gov.gr'}</a>{' και την επιλεξιμότητα την κρίνουν οι αρχές, με τον δικηγόρο σου.'}</p>
        <p className="lg-p">{`Το ${PRODUCT_NAME} καλύπτει ό,τι ακολουθεί την αγορά: ΕΝΦΙΑ, φόρο ενοικίων, προθεσμίες και κόστη, ίδια για κάθε ιδιοκτήτη.`}</p>

        <H2 {...S.app} />
        <p className="lg-p">{'Προσθέτεις το ακίνητο μία φορά και ο πίνακας κρατά μαζί την εκτίμηση ΕΝΦΙΑ, τα ενοίκια, τα έξοδα και τα έγγραφά του, στα ελληνικά ή στα αγγλικά. Οι προθεσμίες αυτής της σελίδας μπαίνουν στο ημερολόγιό του και την εποχή των δηλώσεων ο φάκελος για τον λογιστή σου στην Ελλάδα είναι έτοιμος σε ένα αρχείο.'}</p>
        <p className="lg-p">
          <Link href={withSignupEntry('/signup', 'guide')} className="lp-link po-tap" style={LINK_STYLE}>{`Εγγραφή στο ${PRODUCT_NAME}`}</Link>
        </p>

        <GuideSources over="9. Τεκμηρίωση" guide={GUIDE} sources={[
          <><a href={ABROAD.kfper} {...EXT}>{'ΚΦΠερ, ν. 5219/2025'}</a>{' (ΦΕΚ Α΄ 130/2025): ΕΝΦΙΑ σε ακίνητα στην Ελλάδα που ανήκουν σε κάποιον την 1η Ιανουαρίου, άρθρο 8· φόρος μεταβίβασης, άρθρο 27.'}</>,
          <><a href={ABROAD.kfe} {...EXT}>{'ΚΦΕ, ν. 4172/2013'}</a>{` (ΦΕΚ Α΄ 167/2013): ο μη κάτοικος φορολογείται για εισόδημα που προκύπτει στην Ελλάδα, άρθρο 3 παρ. 2· εισόδημα από ακίνητο στην Ελλάδα, άρθρο 5 παρ. 1 περ. ζ΄.`}</>,
          <><a href={ABROAD.fek188} {...EXT}>{'Άρθρο 16 ν. 5355/2026'}</a>{` (ΦΕΚ Α΄ 188/2026): ${pct(RATES.main)} για αγοραστές εκτός ΕΕ/ΕΟΧ από ${grDate(FROM)}.`}</>,
          <><a href={ABROAD.law5100} {...EXT}>{'Άρθρο 64 ν. 5100/2024'}</a>{' (ΦΕΚ Α΄ 49/2024): το άρθρο 100 του Κώδικα Μετανάστευσης όπως αντικαταστάθηκε τότε· τροποποιήθηκε από τότε.'}</>,
          `Δόσεις ΕΝΦΙΑ και ετήσιες προθεσμίες: το φορολογικό ημερολόγιο του ${PRODUCT_NAME}, με τις ανακοινώσεις της ΑΑΔΕ.`,
        ]} />

        <GuideCta title="Ο ΕΝΦΙΑ του ακινήτου σου" href="/ypologismos-enfia" action="Υπολογισμός ΕΝΦΙΑ">
          {'Η εκτίμηση του ετήσιου φόρου από την τιμή ζώνης, τα τετραγωνικά και τον όροφο, πριν έρθει το εκκαθαριστικό.'}
        </GuideCta>

        <GuideFaq title="Ό,τι ρωτούν οι ιδιοκτήτες στο εξωτερικό" faq={FAQ} />
        <RelatedGuides current={GUIDE} />

        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {'Ο οδηγός είναι ενημερωτικός. Φορολογική κατοικία, διπλή φορολογία και άδεια διαμονής κρίνονται ανά περίπτωση· δεν αποτελεί νομική ή φορολογική συμβουλή ούτε υποκαθιστά λογιστή ή δικηγόρο.'}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}
