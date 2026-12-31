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
import { fe, feWhole, fpRate, grDate } from '@/lib/core/format';
import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS } from '@/lib/billing/greekTax';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import { bracketsSentence } from '@/lib/facts/taxLimits';
import { rentTaxFigures } from '@/lib/tools/rentTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { SOURCES as LAW } from '@/lib/guides/sources';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt, guideSlug } from '../guides';
import { ABROAD_GUIDE, NON_EU_GUIDE } from '../exoteriko';
import { upcomingRows, nextOfKind } from '../forologikes-prothesmies-idioktiton/next';
import { RATES, FROM, CALC_QUERY } from '../foros-metavivasis-agorastes-ektos-ee-2027/numbers';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer, GuideNext,
  RelatedGuides, guideJsonLd, longDate, LINK_STYLE, type GuideFaqItem,
} from '../GuideParts';
import { ABROAD } from './sources';
import { ENFIA_FLAT, E9_FIX } from '../enfiaText';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { AnswerGrid } from '../../AnswerTable';
import { regulated } from '@/lib/legal/validity';

const GUIDE = guideAt(ABROAD_GUIDE);
const pct = (r: number) => fpRate(r * 100);
// Η ΦΡΑΣΗ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ ΣΤΟΝ ΤΙΤΛΟ (27/12/2026). Ο κόσμος γράφει «κάτοικος εξωτερικού
// με ακίνητο στην Ελλάδα»· το «ιδιοκτήτης εξωτερικού» του παλιού τίτλου δεν έδινε καμία
// πρόταση στην αυτόματη συμπλήρωση. Η φράση μπαίνει μία φορά στον τίτλο και μία στη
// σύντομη απάντηση. Ο τίτλος της αναζήτησης μένει κάτω από 60 χαρακτήρες.
const H1 = `${GUIDE.title}: φόροι και δηλώσεις`;
const TITLE = `${GUIDE.title}: ΕΝΦΙΑ, ενοίκια`;
const DESC =
  'Αν ζεις στο εξωτερικό με ακίνητο στην Ελλάδα, θέλεις ΑΦΜ και πληρώνεις ΕΝΦΙΑ και φόρο ενοικίων. '
  + 'Δες προθεσμίες και φόρο αγοράς εκτός ΕΕ.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(GUIDE.href), type: 'article', image: shareImage(guideSlug(GUIDE)) });
}

const STRONG = { color: 'var(--text-primary)' } as const;
/** Το ενοίκιο του παραδείγματος, όλο τον χρόνο, από τη μηχανή του υπολογιστή φόρου ενοικίων. */
const EX_RENT = 500;
const RENT = rentTaxFigures(EX_RENT, 12, FIRST_YEAR_NEW_BRACKETS, true);
const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: LINK_STYLE } as const;

const GAINS_UNTIL = grDate(regulated('capital-gains-suspension').validTo);

const FAQ: GuideFaqItem[] = [
  {
    q: 'Πληρώνω ΕΝΦΙΑ αν δεν μένω στην Ελλάδα;',
    a: 'Ναι. Τον πληρώνει όποιος έχει ακίνητο στην Ελλάδα την 1η Ιανουαρίου κάθε χρονιάς, όπου κι αν μένει (άρθρο 8 του Κώδικα Φορολογίας Περιουσίας).',
  },
  {
    q: 'Φορολογείται στην Ελλάδα το ενοίκιο αν μένω στο εξωτερικό;',
    a: 'Ναι. Το ενοίκιο από ακίνητο στην Ελλάδα φορολογείται στην Ελλάδα και για όσους ζουν αλλού (άρθρα 3 παρ. 2 και 5 παρ. 1 περ. ζ΄ του Κώδικα Φορολογίας Εισοδήματος). Αν το φορολογεί και η χώρα όπου ζεις, εξαρτάται από τον νόμο της και τη σύμβασή της με την Ελλάδα: ρώτησε λογιστή εκεί.',
  },
  {
    q: 'Πρέπει να ορίσω φορολογικό εκπρόσωπο στην Ελλάδα;',
    a: 'Ο νόμος σου δίνει τη δυνατότητα, δεν το γράφει ως υποχρέωση. Ο εκπρόσωπος έχει φορολογική κατοικία στην Ελλάδα, παίρνει την αλληλογραφία της ΑΑΔΕ για σένα και φροντίζει τις τυπικές υποχρεώσεις. Δεν ευθύνεται για τους φόρους σου (άρθρο 8 του Κώδικα Φορολογικής Διαδικασίας).',
  },
  {
    q: 'Πληρώνω φόρο υπεραξίας αν πουλήσω το ακίνητο;',
    a: `Όχι έως ${GAINS_UNTIL}, αν πουλάς ως ιδιώτης: ο φόρος υπεραξίας έχει ανασταλεί (άρθρο 72 παρ. 33 ΚΦΕ, άρθρο 13 παρ. 1 ν. 5355/2026). `
      + 'Η χώρα όπου ζεις μπορεί να φορολογεί το κέρδος: ρώτησε λογιστή εκεί.',
    link: { href: '/exoda-agoras-akinitou', label: 'Τι πληρώνει ο αγοραστής' },
  },
  {
    q: 'Αλλάζει κάτι στους φόρους η άδεια επενδυτή (Golden Visa);',
    a: 'Όχι. Ο ΕΝΦΙΑ και ο φόρος ενοικίων υπολογίζονται το ίδιο. Η άδεια έχει όμως δικούς της όρους για το ακίνητο και για το αν μπορείς να το νοικιάσεις. Τους ορίζει ο Κώδικας Μετανάστευσης: ρώτησε δικηγόρο πριν το νοικιάσεις.',
  },
  {
    q: 'Γίνονται όλα από το εξωτερικό;',
    a: `Οι δηλώσεις και οι πληρωμές, ναι: γίνονται στο myAADE, με ΑΦΜ και κωδικούς. Το ${PRODUCT_NAME} κρατά τις προθεσμίες, την εκτίμηση ΕΝΦΙΑ, τα ενοίκια και τα έγγραφα κάθε ακινήτου σε έναν πίνακα, ώστε να βλέπεις τι οφείλεται χωρίς να είσαι στην Ελλάδα.`,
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
          {`Ναι: ο κάτοικος εξωτερικού πληρώνει στην Ελλάδα τους φόρους του ακινήτου του. Κάθε χρόνο πληρώνεις ΕΝΦΙΑ για ό,τι έχεις την 1η Ιανουαρίου. Αν το νοικιάζεις, πληρώνεις και φόρο για το ενοίκιο. Όλα γίνονται ηλεκτρονικά στο myAADE, με ελληνικό ΑΦΜ. Ο ΕΝΦΙΑ πληρώνεται σε έως ${ENFIA_INSTALMENTS}\u00a0δόσεις.`}
        </GuideQuickAnswer>
        <GuideNext guide={GUIDE} tool={{ href: '/ypologismos-enfia', action: 'Υπολογισμός ΕΝΦΙΑ' }} />
        <GuideToc sections={Object.values(S)} />

        <H2 {...S.owe} />
        <p className="lg-p">{'Ναι, για το ακίνητο και για το ενοίκιο που σου φέρνει. Ο ΕΝΦΙΑ, ο ετήσιος φόρος για τα ακίνητα, βαρύνει όποιον έχει ακίνητο στην Ελλάδα την 1η Ιανουαρίου, όπου κι αν μένει (άρθρο 8 του Κώδικα Φορολογίας Περιουσίας, ΚΦΠερ). Το ενοίκιο φορολογείται στην Ελλάδα, ακόμη κι αν η φορολογική σου κατοικία, η χώρα που σε φορολογεί ως κάτοικό της, είναι άλλη (άρθρα 3 παρ. 2 και 5 παρ. 1 περ. ζ΄ του Κώδικα Φορολογίας Εισοδήματος, ΚΦΕ).'}</p>
        <p className="lg-p">{'Η χώρα όπου ζεις μπορεί να φορολογεί κι αυτή το ίδιο ενοίκιο. Για να μην πληρώνεις δύο φορές, η Ελλάδα έχει με πολλές χώρες σύμβαση αποφυγής διπλής φορολογίας. Τι ισχύει στη δική σου θα το πει λογιστής εκεί.'}</p>

        <H2 {...S.afm} />
        <p className="lg-p">{'Ναι. Με τον ελληνικό ΑΦΜ (Αριθμό Φορολογικού Μητρώου) μπαίνεις στο myAADE, βλέπεις το εκκαθαριστικό του ΕΝΦΙΑ και υποβάλλεις τη φορολογική δήλωση και το Ε9, τη δήλωση με τα ακίνητά σου. Αν δεν έχεις ΑΦΜ ή κωδικούς, ξεκίνα από την '}<a href={ABROAD.aadeNonResidents} {...EXT} hrefLang="en">{'ενότητα της ΑΑΔΕ για Έλληνες του εξωτερικού και μη κατοίκους'}</a>{'.'}</p>
        <p className="lg-p">{'Μπορείς να ορίσεις φορολογικό εκπρόσωπο: ένα πρόσωπο με φορολογική κατοικία στην Ελλάδα, που παίρνει την αλληλογραφία της ΑΑΔΕ για σένα. Δεν ευθύνεται για τους φόρους σου (άρθρο 8 του Κώδικα Φορολογικής Διαδικασίας).'}</p>

        <H2 {...S.enfia} />
        <p className="lg-p"><strong style={STRONG}>{'Παράδειγμα. '}</strong>{`Διαμέρισμα ${ENFIA_FLAT.sqm}\u00a0τ.μ. στον τρίτο όροφο, ${ENFIA_FLAT.years}\u00a0ετών, με τιμή ζώνης ${feWhole(ENFIA_FLAT.price)} το τετραγωνικό, έχει ΕΝΦΙΑ περίπου ${fe(ENFIA_FLAT.annual)} τον χρόνο. Τιμή ζώνης είναι η επίσημη τιμή της περιοχής ανά τετραγωνικό. Μετρούν ακόμη ο όροφος, η παλαιότητα και η συνολική αξία των ακινήτων σου. Βήμα βήμα τα εξηγεί ο οδηγός `}<Link href="/odigos/pos-ypologizetai-o-enfia" className="lp-link" style={LINK_STYLE}>{'Πώς υπολογίζεται ο ΕΝΦΙΑ'}</Link>{' και το ποσό για συγκεκριμένο ακίνητο το δίνει ο '}<Link href="/ypologismos-enfia" className="lp-link" style={LINK_STYLE}>{'υπολογισμός ΕΝΦΙΑ'}</Link>{'.'}</p>
        <p className="lg-p">{`Το εκκαθαριστικό αναμένεται γύρω στις ${longDate(issue.date)}. Πληρώνεται εφάπαξ ή σε έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις, καθεμία τουλάχιστον ${feWhole(ENFIA_MIN_INSTALMENT)}.`}</p>
        <p className="lg-p">{'Χωρίς φορολογική κατοικία στην Ελλάδα δεν παίρνεις τις εκπτώσεις για χαμηλό εισόδημα, τρίτεκνους ή αναπηρία, ούτε την απαλλαγή μικρού οικισμού (άρθρα 10, 13 και 17 ΚΦΠερ). Παίρνεις όμως την αυτόματη μείωση, που εξαρτάται μόνο από την αξία της περιουσίας σου.'}</p>
        <p className="lg-p"><strong style={STRONG}>{'Το Ε9 έχει λάθος; '}</strong>{`${E9_FIX.el} `}<Link href="/odigos/diorthosi-e9" className="lp-link" style={LINK_STYLE}>{'Πώς διορθώνεται το Ε9'}</Link>{'.'}</p>

        <H2 {...S.rent} />
        <p className="lg-p">{`Πρώτα αφαιρείται το ${pct(PRESUMPTIVE_DEDUCTION_RATE)} του ενοικίου για έξοδα, χωρίς αποδείξεις. Στο υπόλοιπο ο φόρος είναι ${bracketsSentence(RENTAL_TAX_BRACKETS_2026)}, για εισοδήματα από το ${FIRST_YEAR_NEW_BRACKETS} και μετά.`}</p>
        <p className="lg-p"><strong style={STRONG}>{'Παράδειγμα. '}</strong>{`Με ενοίκιο ${feWhole(EX_RENT)} τον μήνα εισπράττεις ${feWhole(RENT.gross)} τον χρόνο. Φορολογούνται τα ${feWhole(RENT.taxable)} και ο φόρος είναι ${fe(RENT.tax)}.`}</p>
        <p className="lg-p">{`Το ενοίκιο δηλώνεται στο Ε2, το έντυπο για τα ακίνητα που νοικιάζεις, μαζί με τη φορολογική δήλωση (Ε1). Τον φόρο για το δικό σου ποσό τον δίνει ο `}<Link href="/ypologismos-forou-enoikion" className="lp-link" style={LINK_STYLE}>{'υπολογισμός φόρου ενοικίων'}</Link>{' και την έκπτωση και τον κανόνα της τράπεζας ο οδηγός '}<Link href="/odigos/forologia-enoikion-2026" className="lp-link" style={LINK_STYLE}>{'Φορολογία ενοικίων'}</Link>{'.'}</p>

        <H2 {...S.dates} />
        <AnswerGrid text caption="Οι επόμενες προθεσμίες" head={['Υποχρέωση', 'Πότε', 'Τι ισχύει']} rows={[
          ['Ε9', `Έως ${longDate(e9.date)}`, 'Μόνο αν άλλαξε κάτι την προηγούμενη χρονιά: αγορά, πώληση ή κληρονομιά'],
          ['ΕΝΦΙΑ', `Εκκαθαριστικό γύρω στις ${longDate(issue.date)}, μετά οι δόσεις`, 'Οφείλεται όπου κι αν ζεις'],
          ['Φορολογική δήλωση', `Έως ${longDate(decl.date)}`, 'Με το Ε2, αν το ακίνητο είναι μισθωμένο'],
        ]} />
        <p className="lg-p">{'Κάθε ημερομηνία, με τη βεβαιότητα και την πηγή της, είναι στις '}<Link href="/odigos/forologikes-prothesmies-idioktiton" className="lp-link" style={LINK_STYLE}>{'φορολογικές προθεσμίες ιδιοκτήτη'}</Link>{'.'}</p>

        <H2 {...S.buy} />
        <p className="lg-p">{`Για οριστικά συμβόλαια από ${grDate(FROM)}, η κατοικία που αγοράζει φορολογικός κάτοικος εκτός ΕΕ/ΕΟΧ φορολογείται με ${pct(RATES.main)} αντί για ${pct(RATES.usual)}, εκτός αν είναι Έλληνας ή πολίτης ΕΕ που έρχεται να μείνει μόνιμα στην Ελλάδα. Όλες τις εξαιρέσεις τις εξηγεί ο οδηγός `}<Link href={NON_EU_GUIDE} className="lp-link" style={LINK_STYLE}>{'Φόρος μεταβίβασης για αγοραστές εκτός ΕΕ'}</Link>{' και τον υπολογίζει ο '}<Link href={`/exoda-agoras-akinitou${CALC_QUERY}`} className="lp-link" style={LINK_STYLE}>{'υπολογισμός εξόδων αγοράς'}</Link>{'.'}</p>

        <H2 {...S.visa} />
        <p className="lg-p">{'Ο αγοραστής μπορεί να πάρει άδεια διαμονής, αν το ακίνητο φτάνει ένα ελάχιστο ποσό, που αλλάζει ανά περιοχή. Υπάρχουν και περιορισμοί στη μίσθωση. Οι όροι έχουν αλλάξει περισσότερες από μία φορές (άρθρο 100 του Κώδικα Μετανάστευσης, όπως αντικαταστάθηκε με το άρθρο 64 του ν. 5100/2024 και τροποποιήθηκε από τότε), γι’ αυτό δες τα ποσά που ισχύουν σήμερα στην '}<a href={ABROAD.goldenVisa} {...EXT}>{'επίσημη σελίδα του gov.gr'}</a>{'. Πριν δώσεις προκαταβολή, ρώτησε δικηγόρο αν το ακίνητο πληροί τους όρους.'}</p>
        <p className="lg-p">{`Το ${PRODUCT_NAME} καλύπτει ό,τι ακολουθεί την αγορά: ΕΝΦΙΑ, φόρο ενοικίων, προθεσμίες και κόστη, ίδια για κάθε ιδιοκτήτη.`}</p>

        <H2 {...S.app} />
        <p className="lg-p">{'Προσθέτεις το ακίνητο μία φορά και ο πίνακας κρατά μαζί την εκτίμηση ΕΝΦΙΑ, τα ενοίκια, τα έξοδα και τα έγγραφά του, στα ελληνικά ή στα αγγλικά. Οι προθεσμίες αυτής της σελίδας μπαίνουν στο ημερολόγιό του και την εποχή των δηλώσεων ο φάκελος για τον λογιστή σου στην Ελλάδα είναι έτοιμος σε ένα αρχείο.'}</p>
        <p className="lg-p">
          <Link href={withSignupEntry('/signup', 'guide')} className="lp-link po-tap" style={LINK_STYLE}>{`Εγγραφή στο ${PRODUCT_NAME}`}</Link>
        </p>

        <GuideSources over="9. Τεκμηρίωση" guide={GUIDE} sources={[
          <><a href={ABROAD.kfper} {...EXT}>{'ΚΦΠερ, ν. 5219/2025'}</a>{' (ΦΕΚ Α΄ 130/2025): ΕΝΦΙΑ σε ακίνητα στην Ελλάδα που ανήκουν σε κάποιον την 1η Ιανουαρίου, άρθρο 8· φόρος μεταβίβασης, άρθρο 27.'}</>,
          <><a href={ABROAD.kfe} {...EXT}>{'ΚΦΕ, ν. 4172/2013'}</a>{` (ΦΕΚ Α΄ 167/2013): ο μη κάτοικος φορολογείται για εισόδημα που προκύπτει στην Ελλάδα, άρθρο 3 παρ. 2· εισόδημα από ακίνητο στην Ελλάδα, άρθρο 5 παρ. 1 περ. ζ΄· έκπτωση και κλίμακα για τα ενοίκια, άρθρα 39 παρ. 3 και 40 παρ. 4.`}</>,
          <><a href={LAW.kfd.url} {...EXT}>{'Κώδικας Φορολογικής Διαδικασίας, ν. 5104/2024'}</a>{' (ΦΕΚ Α΄ 58/2024): φορολογικός εκπρόσωπος, άρθρο 8.'}</>,
          E9_FIX.sourceEl,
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
