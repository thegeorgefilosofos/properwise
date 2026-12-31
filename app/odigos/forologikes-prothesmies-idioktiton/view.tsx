// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: ΦΟΡΟΛΟΓΙΚΕΣ ΠΡΟΘΕΣΜΙΕΣ ΙΔΙΟΚΤΗΤΗ, η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. «Πότε πληρώνεται ο ΕΝΦΙΑ», «μέχρι πότε το Ε9», «πότε κλείνει
// η φορολογική δήλωση»: οι ερωτήσεις που κάνει κάθε ιδιοκτήτης κάθε χρόνο και
// οι απαντήσεις είναι σκόρπιες σε ανακοινώσεις. Εδώ είναι μαζεμένες, για τους
// επόμενους δώδεκα μήνες, με το ποιος κάνει την ενέργεια και πόσο σίγουρη είναι
// η ημερομηνία.
//
// ΟΙ ΗΜΕΡΟΜΗΝΙΕΣ ΔΕΝ ΓΡΑΦΟΝΤΑΙ ΕΔΩ. Ο πίνακας βγαίνει από το ίδιο
// lib/tax/greekTaxCalendar.ts που τροφοδοτεί την Επισκόπηση, το Ημερολόγιο και
// τις Εκκρεμότητες της εφαρμογής, με μετάθεση σε εργάσιμη για Σαββατοκύριακα και
// αργίες. Η δημόσια σελίδα και ο πίνακας ελέγχου δεν μπορούν να διαφωνήσουν.
// Ο πίνακας ξαναχτίζεται μία φορά την ημέρα (`revalidate`), ώστε ο κυλιόμενος
// δωδεκάμηνος ορίζοντας να μην παλιώνει ανάμεσα σε δύο εκδόσεις.
//
// Server Component για SEO/ταχύτητα. Καμία εξάρτηση από 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import { CalendarSubscribe } from '../../CalendarSubscribe';
import Link from 'next/link';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import {
  greekPropertyTaxObligations, CONFIDENCE_LABEL, TAXHEAVEN_CALENDAR_URL, AADE_CALENDAR_URL,
  INCOME_TAX_INSTALMENTS, incomeEarlyDiscountText, type TaxObligation,
} from '@/lib/tax/greekTaxCalendar';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import { upcomingRows, nextOfKind } from './next';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import { feWhole } from '@/lib/core/format';
import { monthGen } from '@/lib/core/months';
import { enfiaInstalmentRule, enfiaInstalmentDates, E9_FIX } from '../enfiaText';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer, GuideNext,
  RelatedGuides, guideJsonLd, LINK_STYLE, longDate, dayMonth, dateCells, type GuideFaqItem,
} from '../GuideParts';

export const revalidate = 86400;

const H1 = 'Φορολογικές προθεσμίες ιδιοκτήτη ακινήτου: ΕΝΦΙΑ, Ε9, δήλωση';
const TITLE = 'Φορολογικές προθεσμίες ιδιοκτήτη: ΕΝΦΙΑ, Ε9 και δήλωση';
const DESC =
  'Δες πότε πληρώνεις ΕΝΦΙΑ, πότε χρειάζεται Ε9, ως πότε υποβάλλεις φορολογική δήλωση '
  + 'και τι δηλώνεις κάθε μήνα στη βραχυχρόνια μίσθωση.';
const GUIDE = guideAt('/odigos/forologikes-prothesmies-idioktiton');
const URL = siteUrl(GUIDE.href);

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, type: 'article', image: shareImage('odigos-forologikes-prothesmies-idioktiton') });

function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * Το πλήθος των δόσεων του φόρου εισοδήματος ολογράφως, όπως το διαβάζει ο
 * αναγνώστης («έως οκτώ δόσεις»). Ο αριθμός έρχεται από το ημερολόγιο
 * (`INCOME_TAX_INSTALMENTS`, με την πηγή του)· εδώ ζει μόνο η λέξη. Αν ο νόμος
 * ορίσει πλήθος που δεν είναι στον κατάλογο, γράφεται με ψηφία και όχι λάθος λέξη.
 * Θηλυκό γένος («τρεις», «τέσσερις»), γιατί συμφωνεί με το «δόσεις».
 */
const COUNT_WORD: Readonly<Record<number, string>> = {
  2: 'δύο', 3: 'τρεις', 4: 'τέσσερις', 5: 'πέντε', 6: 'έξι', 7: 'επτά', 8: 'οκτώ',
  9: 'εννέα', 10: 'δέκα', 11: 'έντεκα', 12: 'δώδεκα',
};
const INCOME_TAX_INSTALMENTS_WORD = COUNT_WORD[INCOME_TAX_INSTALMENTS] ?? String(INCOME_TAX_INSTALMENTS);

/** Ποιος κάνει την ενέργεια, στη γλώσσα του αναγνώστη που δεν έχει λογαριασμό. */
const WHO: Record<TaxObligation['who'], string> = { owner: 'Ιδιοκτήτης', app: 'Ιδιοκτήτης', accountant: 'Λογιστής' };
/**
 * ΤΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟ ΤΟ ΕΚΔΙΔΕΙ Η ΑΑΔΕ (20/10/2026). Στο ημερολόγιο το `owner`
 * της έκδοσης σημαίνει «σε αφορά»· ο χάρτης `WHO` το διάβαζε «το κάνεις εσύ» και
 * η γραμμή έγραφε «Εσύ» δίπλα στην έκδοση του εκκαθαριστικού.
 */
const whoOf = (o: TaxObligation): string => (o.kind === 'enfia-issue' ? 'ΑΑΔΕ' : WHO[o.who]);
/** Ο μήνας μιας ISO ημερομηνίας, από το 0. */
const month0 = (iso: string) => Number(iso.slice(5, 7)) - 1;

/**
 * ΚΑΙ ΤΟ ΚΕΙΜΕΝΟ ΠΑΙΡΝΕΙ ΤΙΣ ΗΜΕΡΟΜΗΝΙΕΣ ΑΠΟ ΤΗ ΜΗΧΑΝΗ. Οι παράγραφοι έγραφαν
 * «τέλος Μαρτίου», «15 Ιουλίου» με το χέρι: δεύτερη πηγή προθεσμιών δίπλα στον
 * πίνακα, ακριβώς ό,τι απαγορεύει το obligations.test.ts. Κάθε ημερομηνία του
 * κειμένου είναι η πρώτη επερχόμενη του ίδιου είδους στον πίνακα.
 *
 * 02.10.2026: ο ορίζοντας και η αναζήτηση ζουν στο `./next.ts`. Εδώ η
 * αναζήτηση πετούσε σφάλμα όταν ένα είδος έπεφτε λίγες μέρες έξω από το
 * δωδεκάμηνο και η σελίδα δεν χτιζόταν (βλ. το σχόλιο εκεί).
 */

// Η ΗΜΕΡΟΜΗΝΙΑ ΤΗΣ ΑΥΤΟΜΑΤΗΣ ΟΡΙΣΤΙΚΟΠΟΙΗΣΗΣ ΑΠΟ ΤΟ ΗΜΕΡΟΛΟΓΙΟ (07/10/2026). Η
// απάντηση έγραφε «ως τις 15 Απριλίου» με το χέρι, παρά τον κανόνα από πάνω· οι
// ερωτήσεις παίρνουν πλέον την ίδια επερχόμενη ημερομηνία με το κείμενο.
// ΚΑΙ ΟΙ ΜΗΝΕΣ ΤΟΥ ΕΝΦΙΑ ΑΠΟ ΤΟ ΗΜΕΡΟΛΟΓΙΟ (20/10/2026): η απάντηση έγραφε «μέσα
// Μαρτίου», «τέλος Μαρτίου» και «Φεβρουάριο» με το χέρι· και το «ακολουθούν …
// έως δώδεκα» διαβαζόταν ως δώδεκα δόσεις ΜΕΤΑ την πρώτη.
const faqFor = (at: { autofile: string; issue: string; first: string; last: string }): GuideFaqItem[] => [
  {
    q: 'Τι γίνεται αν η προθεσμία πέφτει Σαββατοκύριακο ή αργία;',
    a: 'Μετατίθεται στην επόμενη εργάσιμη. Οι δόσεις που λήγουν στο τέλος του μήνα λήγουν '
     + 'την τελευταία εργάσιμη του μήνα. Οι ημερομηνίες του πίνακα έχουν ήδη αυτή τη μετάθεση.',
  },
  {
    // ΜΕ ΤΟ ΕΤΟΣ ΤΟΥ ΕΠΟΜΕΝΟΥ ΕΚΚΑΘΑΡΙΣΤΙΚΟΥ, ΑΠΟ ΤΟ ΗΜΕΡΟΛΟΓΙΟ (27/12/2026): έτσι
    // γράφεται η ερώτηση στην αναζήτηση. Ο κανόνας των δόσεων λέγεται μία φορά στη
    // σελίδα, στην ενότητα του ΕΝΦΙΑ (../enfiaText.ts)· εδώ μένει το πλήθος και ο σύνδεσμος.
    q: `Πότε βγαίνει ο ΕΝΦΙΑ ${at.issue.slice(0, 4)};`,
    a: `Το εκκαθαριστικό βγαίνει τα τελευταία έτη γύρω στα μέσα ${monthGen(month0(at.issue))}. `
     + `Την ακριβή ημερομηνία έκδοσης την ανακοινώνει κάθε χρόνο η ΑΑΔΕ. Ο φόρος πληρώνεται εφάπαξ ή σε έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις.`,
    link: { href: '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko', label: 'Πληρωμή ΕΝΦΙΑ: δόσεις και ημερομηνίες' },
  },
  {
    q: 'Υποβάλλεται Ε9 κάθε χρόνο;',
    a: 'Όχι. Το Ε9 υποβάλλεται όταν αλλάζει κάτι στα ακίνητα: αγορά, πώληση, γονική παροχή, '
     + 'δωρεά, κληρονομιά, τακτοποίηση. Η προθεσμία είναι το τέλος Ιανουαρίου του επόμενου έτους. Αν δεν άλλαξε τίποτα, δεν απαιτείται.',
  },
  {
    q: 'Οριστικοποιείται αυτόματα η δήλωση;',
    a: 'Η αυτόματη οριστικοποίηση αφορά κυρίως όσους έχουν μόνο προσυμπληρωμένα εισοδήματα, '
     + 'δηλαδή μισθωτούς και συνταξιούχους. Με έντυπο Ε2 συνήθως δεν ανήκεις σε αυτή την ομάδα, '
     + 'αλλά το Ε2 προσυμπληρώνεται πλέον από τις δηλώσεις μίσθωσης και τις πλατφόρμες. '
     + `Ο έλεγχος της δήλωσης γίνεται ως τις ${dayMonth(at.autofile)}.`,
  },
  {
    q: 'Τι προθεσμίες έχει η βραχυχρόνια μίσθωση;',
    a: 'Έχει δύο κάθε μήνα. Έως την 20ή υποβάλλεται η δήλωση βραχυχρόνιας διαμονής για τις αναχωρήσεις του '
     + 'προηγούμενου μήνα. Έως το τέλος του μήνα αποδίδεται το τέλος ανθεκτικότητας στην '
     + 'κλιματική κρίση που εισπράχθηκε τον προηγούμενο.',
    link: { href: '/odigos/airbnb-takk-2026', label: 'Φορολογία Airbnb 2026' },
  },
];

// ΟΙ ΔΙΕΥΘΥΝΣΕΙΣ ΓΙΝΟΝΤΑΙ ΣΥΝΔΕΣΜΟΙ ΜΕ ΟΝΟΜΑ (01.10.2026). Τυπώνονταν ως
// κείμενο («https://www.aade.gr/…»): μία «λέξη» σαράντα χαρακτήρων χωρίς σημείο
// κοπής, που στο κινητό άνοιγε τρύπα στη γραμμή από πάνω και δεν πατιόταν.
const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: LINK_STYLE } as const;
const SOURCES: React.ReactNode[] = [
  `Δόσεις ΕΝΦΙΑ: άρθρο 15 του Κώδικα Φορολογίας Περιουσίας, ν. 5219/2025 (ΦΕΚ Α΄ 130/18.07.2025). Έως ${ENFIA_INSTALMENTS} δόσεις, καθεμία τουλάχιστον ${feWhole(ENFIA_MIN_INSTALMENT)}. Τη μέρα που βγαίνει το εκκαθαριστικό την ανακοινώνει κάθε χρόνο η ΑΑΔΕ.`,
  'Ε9: αλλαγές ως 31 Ιανουαρίου του επόμενου έτους, άρθρο 2 παρ. 8 του Κώδικα Φορολογίας Περιουσίας (ν. 5219/2025), όπως το έγραψε το άρθρο 128 ν. 5313/2026 (ΦΕΚ Α΄ 102/2026, σελ. 4495). Υποβολή από τον συμβολαιογράφο: άρθρο 2 παρ. 6. Μετάθεση σε εργάσιμη: άρθρο 7 παρ. 1 ν. 5104/2024.',
  'Δήλωση φορολογίας εισοδήματος (Ε1, Ε2): άρθρο 67 παρ. 3 ΚΦΕ, όπως το άλλαξε το άρθρο 84 ν. 5162/2024 (ΦΕΚ Α΄ 198/2024) · έκπτωση για νωρίτερη δήλωση: άρθρο 67 παρ. 6 ΚΦΕ, όπως το άλλαξε το άρθρο 249 ν. 5297/2026 (ΦΕΚ Α΄ 64/28.04.2026) · την αυτόματη οριστικοποίηση των προσυμπληρωμένων δηλώσεων την ανακοινώνει κάθε χρόνο η ΑΑΔΕ.',
  E9_FIX.sourceEl,
  'Βραχυχρόνια: δήλωση βραχυχρόνιας διαμονής στο Μητρώο Ακινήτων Βραχυχρόνιας Διαμονής της ΑΑΔΕ · τέλος ανθεκτικότητας στην κλιματική κρίση, άρθρο 44 ν. 5177/2025 (πρώην άρθρο 53 ν. 4389/2016).',
  <>
    <a href={AADE_CALENDAR_URL} {...EXT}>Φορολογικό ημερολόγιο ΑΑΔΕ</a> · διασταύρωση με το{' '}
    <a href={TAXHEAVEN_CALENDAR_URL} {...EXT}>ημερολόγιο του Taxheaven</a>.
  </>,
];

// ΕΠΙΚΕΦΑΛΙΔΕΣ ΣΕ ΜΟΡΦΗ ΕΡΩΤΗΣΗΣ (27/12/2026). «Μόνο όταν αλλάζει κάτι», «Απρίλιος
// και Ιούλιος», «Δύο υποχρεώσεις κάθε μήνα» δεν έλεγαν το θέμα τους έξω από τη
// σελίδα· οι αγγλικές του ίδιου οδηγού ήταν ήδη ερωτήσεις. Τα id μένουν ίδια.
const S = {
  table: { id: 'epomenoi-mines', over: '1. Ημερολόγιο', title: 'Ποιες προθεσμίες έχει ο ιδιοκτήτης τους επόμενους δώδεκα μήνες;' },
  enfia: { id: 'enfia', over: '2. ΕΝΦΙΑ', title: 'Πότε βγαίνει ο ΕΝΦΙΑ και πότε λήγουν οι δόσεις;' },
  e9: { id: 'e9', over: '3. Ε9', title: 'Πότε υποβάλλεται το Ε9;' },
  income: { id: 'dilosi', over: '4. Δήλωση εισοδήματος', title: 'Ως πότε υποβάλλεται η δήλωση εισοδήματος (Ε1 και Ε2);' },
  short: { id: 'vraxyxronia', over: '5. Βραχυχρόνια', title: 'Τι προθεσμίες έχει κάθε μήνα η βραχυχρόνια μίσθωση;' },
  certainty: { id: 'vevaiotita', over: '6. Βεβαιότητα', title: 'Πόσο σίγουρη είναι κάθε ημερομηνία;' },
} as const;

export default function Page() {
  const today = athensToday();
  const rows = upcomingRows(today);
  const nextOf = (kind: TaxObligation['kind']) => nextOfKind(rows, kind, today);
  const first = nextOf('enfia-first');
  const at = {
    issue: nextOf('enfia-issue'), first, e9: nextOf('e9'),
    autofile: nextOf('income-autofile'), decl: nextOf('income-decl'),
    // Η τελευταία δόση του ΙΔΙΟΥ εκκαθαριστικού με την πρώτη, όχι η πρώτη
    // τελευταία δόση που βρίσκεται μπροστά μας (που μπορεί να είναι της περσινής).
    last: nextOfKind(greekPropertyTaxObligations(Number(first.date.slice(0, 4)), 'owner'), 'enfia-last', first.date),
  };
  // ΤΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟ ΠΟΥ ΠΛΗΡΩΝΕΤΑΙ ΑΚΟΜΗ (03.10.2026). Από τον Απρίλιο ως τον
  // Ιανουάριο η προθεσμία που ψάχνει ο αναγνώστης δεν είναι του επόμενου
  // εκκαθαριστικού αλλά η επόμενη δόση του τρέχοντος. Ο πίνακας την έχει (μία
  // γραμμή, βλ. ./next.ts) και το κείμενο την ονομάζει. Το κλειδί της είναι
  // `enfia-instalment-${έτος}-${αριθμός}`, όπως ορίζει το ημερολόγιο.
  const running = rows.find(r => r.kind === 'enfia-instalment');
  const runningId = running ? /-(\d{4})-(\d{1,2})$/.exec(running.id) : null;
  const runningLast = runningId
    ? greekPropertyTaxObligations(Number(runningId[1]), 'owner').find(o => o.kind === 'enfia-last')
    : undefined;
  const FAQ = faqFor({ autofile: at.autofile.date, issue: at.issue.date, first: at.first.date, last: at.last.date });
  // Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (22/12/2026), με τις ημερομηνίες του ίδιου ημερολογίου με τον
  // πίνακα· ίδια με τη σύνοψη του αγγλικού οδηγού.
  const QUICK = `Ο ιδιοκτήτης ακινήτου έχει τέσσερις ημερομηνίες τον χρόνο. Το Ε9, μόνο αν άλλαξε κάτι στα ακίνητά του, έως ${longDate(at.e9.date)}. `
    + `Τον ΕΝΦΙΑ, που βγαίνει γύρω στις ${longDate(at.issue.date)} και πληρώνεται σε έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις. `
    + `Τον έλεγχο της προσυμπληρωμένης δήλωσης έως ${longDate(at.autofile.date)}. Και τη δήλωση εισοδήματος έως ${longDate(at.decl.date)}.`;
  const jsonLd = guideJsonLd({
    guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: 'Φορολογικές προθεσμίες ιδιοκτήτη ακινήτου: ΕΝΦΙΑ, Ε9, δήλωση εισοδήματος, βραχυχρόνια μίσθωση',
  });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      {/* Η ΔΕΞΙΑ ΣΤΗΛΗ ΔΕΝ ΕΠΑΝΑΛΑΜΒΑΝΕΙ ΤΟ ΚΟΥΜΠΙ ΤΟΥ ΣΩΜΑΤΟΣ. Ελεγε κι αυτή
          «Υπολόγισε τον ΕΝΦΙΑ σου», σε οδηγό για ΗΜΕΡΟΜΗΝΙΕΣ: η ενέργεια που
          ταιριάζει εδώ είναι να μπουν οι προθεσμίες στο ημερολόγιο. */}
      <GuideMain rail={{ sections: Object.values(S), cta: { href: withSignupEntry('/signup', 'guide'), action: 'Οι προθεσμίες στο ημερολόγιο' } }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        <GuideQuickAnswer>{QUICK}</GuideQuickAnswer>
        <GuideNext guide={GUIDE} tool={{ href: '/prothesmies', action: 'Όλες οι προθεσμίες' }} />
        <CalendarSubscribe />
        <GuideToc sections={Object.values(S)} />

        {/* ΧΩΡΙΣ ΕΙΣΑΓΩΓΗ ΠΟΥ ΞΑΝΑΛΕΕΙ ΤΗΝ ΑΠΑΝΤΗΣΗ (27/12/2026). Η πρώτη παράγραφος
            απαριθμούσε ξανά τις τέσσερις ημερομηνίες της «Σύντομης απάντησης»· μένει
            μόνο ό,τι εκείνη δεν λέει: η βραχυχρόνια και το τι δείχνει ο πίνακας. */}
        <p className="lg-p">
          {`Όποιος νοικιάζει βραχυχρόνια προσθέτει δύο υποχρεώσεις κάθε μήνα. Ο πίνακας δείχνει τις προθεσμίες των επόμενων δώδεκα μηνών, όπως τις βλέπει και το ημερολόγιο του ${PRODUCT_NAME}: με μετάθεση σε εργάσιμη, με το ποιος ενεργεί και αν η ημερομηνία ορίζεται στον νόμο ή είναι η περυσινή. Από τις ενδιάμεσες δόσεις του ΕΝΦΙΑ φαίνεται μόνο η επόμενη. Οι δύο υποχρεώσεις της βραχυχρόνιας δεν εμφανίζονται στον πίνακα, γιατί επαναλαμβάνονται κάθε μήνα· τις εξηγεί η ενότητα 5.`}
        </p>
        <p className="lg-p">
          Όλες οι προθεσμίες μαζί με τις μηνιαίες, ανά μήνα, είναι στις{' '}
          <Link href="/prothesmies" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>προθεσμίες του ιδιοκτήτη</Link>{' '}
          για τον τρέχοντα και τον επόμενο μήνα, από το ίδιο ημερολόγιο.
        </p>

        {/* 1. Ο πίνακας. Δύο στήλες, ώστε να χωρά στα 390 χωρίς κύλιση: ο
            υπεύθυνος και η βεβαιότητα πάνε κάτω από τον τίτλο, στο ίδιο κελί. */}
        <H2 {...S.table} />
        <div className="po-table-box gd-table gd-table-wide" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table" style={{ '--tbl-min': '300px' } as React.CSSProperties}>
              <caption>Φορολογικές προθεσμίες ιδιοκτήτη, επόμενοι δώδεκα μήνες</caption>
              <thead>
                <tr>
                  <th scope="col">Υποχρέωση</th>
                  <th scope="col">Έως</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(o => (
                  <tr key={o.id}>
                    <th scope="row">
                      <span style={{ display: 'block', fontWeight: 600, color: 'var(--text-primary)' }}>{o.title}</span>
                      <span style={{ display: 'block', marginTop: 2, fontSize: 13, color: 'var(--text-tertiary)' }}>
                        {/* Η ετικέτα βεβαιότητας σε μία γραμμή: στα 320 το «ημερομηνία» έμενε μόνο του. */}
                        {whoOf(o)}{'\u00a0· '}<span style={{ whiteSpace: 'nowrap' }}>{CONFIDENCE_LABEL[o.confidence]}</span>
                      </span>
                    </th>
                    {/* ΗΜΕΡΑ, ΜΗΝΑΣ, ΕΤΟΣ ΣΕ ΤΡΕΙΣ ΚΑΘΕΤΕΣ. Στοιχισμένο δεξιά, το «5 Οκτ»
                        δίπλα στο «30 Μαΐ» έβαζε κάθε ημέρα σε άλλη θέση: η μέρα
                        γεμίζει με διάστημα ψηφίου και ο μήνας έχει σταθερό φάρδος. */}
                    <td className="gd-date"><time dateTime={o.date}>{dateCells(o.date)}</time></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 2. ΕΝΦΙΑ */}
        <H2 {...S.enfia} />
        {running && runningId && runningLast && (
          <p className="lg-p">
            {`Το εκκαθαριστικό του ${runningId[1]} πληρώνεται ακόμη: η ${runningId[2]}η δόση λήγει στις ${longDate(running.date)} και η τελευταία στις ${longDate(runningLast.date)}. Κάθε δόση λήγει την τελευταία εργάσιμη του μήνα της.`}
          </p>
        )}
        <p className="lg-p">
          {`Ο ΕΝΦΙΑ είναι ο ετήσιος φόρος κατοχής ακινήτων. Το επόμενο εκκαθαριστικό αναμένεται γύρω στις ${longDate(at.issue.date)}. Ο φόρος πληρώνεται εφάπαξ ή σε ${enfiaInstalmentRule(Number(at.first.date.slice(0, 4)))} ${enfiaInstalmentDates(Number(at.first.date.slice(0, 4)))}${running ? '' : ' Κάθε δόση λήγει την τελευταία εργάσιμη του μήνα της.'}`}
        </p>
        <p className="lg-p">
          {'Το εκκαθαριστικό βγαίνει από όσα έχουν δηλωθεί στο Ε9. Γι’ αυτό η προθεσμία του Ε9 έρχεται πρώτη. Πώς πληρώνεται ο φόρος το δείχνει ο οδηγός '}
          <Link href="/odigos/enfia-2026-pliromi-doseis-pistopoiitiko" className="lp-link" style={LINK_STYLE}>Πληρωμή ΕΝΦΙΑ</Link>.
        </p>

        {/* 3. Ε9 */}
        <H2 {...S.e9} />
        <p className="lg-p">
          {'Το '}
          <Link href="/odigos/e9-dilosi-stoixeion-akiniton" className="lp-link" style={LINK_STYLE}>Ε9</Link>
          {` είναι η δήλωση με τα ακίνητά σου στην ΑΑΔΕ. Δεν υποβάλλεται κάθε χρόνο. Υποβάλλεται όταν αλλάξει κάτι: αγορά, πώληση, γονική παροχή, δωρεά, κληρονομιά, τακτοποίηση. Για ό,τι άλλαξε το ${Number(at.e9.date.slice(0, 4)) - 1} υποβάλλεται έως ${longDate(at.e9.date)}. Ο νόμος γράφει 31 Ιανουαρίου του επόμενου έτους και, αν η μέρα είναι αργία ή Σαββατοκύριακο, η προθεσμία πάει στην επόμενη εργάσιμη (άρθρο 2 παρ. 8 του Κώδικα Φορολογίας Περιουσίας και άρθρο 7 του Κώδικα Φορολογικής Διαδικασίας).`}
        </p>
        <p className="lg-p">
          {'Αν το συμβόλαιο έγινε σε συμβολαιογράφο, το Ε9 το υποβάλλει συνήθως εκείνος μέσα σε 30 ημέρες. Έλεγξε ότι έγινε: με λάθος Ε9 βγαίνει και λάθος ΕΝΦΙΑ.'}
        </p>
        <p className="lg-p">
          <strong style={{ color: 'var(--text-primary)' }}>Υπάρχει παλιό λάθος στο Ε9;</strong>{` ${E9_FIX.el} `}
          <Link href="/odigos/diorthosi-e9" className="lp-link" style={LINK_STYLE}>Πώς διορθώνεται το Ε9</Link>.
        </p>
        <p className="lg-p">{E9_FIX.municipalityEl}</p>

        {/* 4. Δήλωση εισοδήματος */}
        <H2 {...S.income} />
        {/* «ΕΩΣ ΟΚΤΩ ΔΟΣΕΙΣ» ΜΕΝΕΙ ΚΕΙΜΕΝΟ: ο αριθμός ζει μόνο μέσα στις σημειώσεις
            του `income-decl` (lib/tax/greekTaxCalendar.ts, προστατευμένο αρχείο),
            όχι ως σταθερά. Θέλει σταθερά εκεί για να βγαίνει από τον κώδικα. */}
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{`${dayMonth(at.autofile.date)}:`}</strong>{` είναι η τελευταία μέρα για διόρθωση της προσυμπληρωμένης δήλωσης με αρχική δήλωση. Όσες μείνουν ως έχουν οριστικοποιούνται αυτόματα από την ΑΑΔΕ την επόμενη μέρα. Αφορά κυρίως μισθωτούς και συνταξιούχους με μόνο προσυμπληρωμένα εισοδήματα.`}</li>
          <li>{`Από ${dayMonth(addDays(at.autofile.date, 2))} έως ${dayMonth(at.decl.date)}: η δήλωση που οριστικοποιήθηκε αυτόματα διορθώνεται με τροποποιητική, χωρίς κυρώσεις.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`${dayMonth(at.decl.date)}:`}</strong>{' λήγει η προθεσμία υποβολής της δήλωσης εισοδήματος (Ε1). Τα ενοίκια δηλώνονται στο '}<Link href="/symplirosi-e2" className="lp-link" style={LINK_STYLE}>έντυπο Ε2</Link>{`. ${incomeEarlyDiscountText()} Αλλιώς ο φόρος πληρώνεται σε έως ${INCOME_TAX_INSTALMENTS_WORD} δόσεις.`}</li>
        </ul>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
          {`Με ένα νοικιασμένο διαμέρισμα και έντυπο Ε2 συνήθως δεν ανήκεις στην ομάδα της αυτόματης οριστικοποίησης. Το Ε2 όμως προσυμπληρώνεται πλέον από τις δηλώσεις μίσθωσης και τις πλατφόρμες, οπότε αξίζει να ελέγξεις τη δήλωση ως τις ${dayMonth(at.autofile.date)} σε κάθε περίπτωση.`}
        </div>

        {/* 5. Βραχυχρόνια */}
        <H2 {...S.short} />
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Δήλωση βραχυχρόνιας διαμονής:'}</strong>{' υποβάλλεται για τις αναχωρήσεις κάθε μήνα, έως την 20ή του επόμενου, στο Μητρώο Ακινήτων Βραχυχρόνιας Διαμονής της ΑΑΔΕ.'}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{'Τέλος ανθεκτικότητας στην κλιματική κρίση:'}</strong>{' το εισπράττει ο οικοδεσπότης από τον επισκέπτη και το αποδίδει κάθε μήνα, έως το τέλος του μήνα που ακολουθεί την είσπραξη.'}</li>
        </ul>
        <p className="lg-p">
          {'Και οι δύο είναι προθεσμίες του νόμου, με μετάθεση σε εργάσιμη. Τα ποσά του τέλους ανά διανυκτέρευση και ο φόρος εισοδήματος της βραχυχρόνιας είναι στον οδηγό '}
          <Link href="/odigos/airbnb-takk-2026" className="lp-link" style={LINK_STYLE}>Φορολογία Airbnb</Link>.
        </p>

        {/* 6. Βεβαιότητα */}
        <H2 {...S.certainty} />
        <p className="lg-p">
          {'Κάθε γραμμή του πίνακα λέει πόσο σίγουρη είναι η ημερομηνία. «Ημερομηνία του νόμου» σημαίνει σταθερή προθεσμία που ορίζει ο νόμος. «Περυσινή ημερομηνία» σημαίνει ότι την ακριβή ημερομηνία την ανακοινώνει η ΑΑΔΕ κάθε χρόνο και ο πίνακας δείχνει τη θέση της πέρσι. Αυτές επιβεβαιώνονται στο φορολογικό ημερολόγιο της ΑΑΔΕ πριν από κάθε ενέργεια.'}
        </p>

        <GuideSources over="7. Τεκμηρίωση" sources={SOURCES} guide={GUIDE} />

        <GuideCta title="Ο ΕΝΦΙΑ ενός συγκεκριμένου ακινήτου" href="/ypologismos-enfia" action="Υπολογισμός του ΕΝΦΙΑ">
          {`Πριν έρθει το εκκαθαριστικό, ο ΕΝΦΙΑ υπολογίζεται με την τιμή ζώνης, τα τετραγωνικά και τον όροφο του ακινήτου. Στον πίνακα ελέγχου του ${PRODUCT_NAME} οι προθεσμίες αυτής της σελίδας μπαίνουν στο ημερολόγιο κάθε ακινήτου.`}
        </GuideCta>

        <GuideFaq title="Ό,τι ρωτούν για τις προθεσμίες" faq={FAQ} />

        <RelatedGuides current={GUIDE} />

        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {'Ο παρών οδηγός είναι ενημερωτικός. Οι ημερομηνίες που ανακοινώνονται κάθε χρόνο μπορεί να αλλάξουν με απόφαση της ΑΑΔΕ ή νέα ρύθμιση. Επιβεβαιώνονται στο myAADE ή με τον λογιστή πριν από κάθε ενέργεια.'}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}
