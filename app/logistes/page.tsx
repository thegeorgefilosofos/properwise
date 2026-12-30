// ═══════════════════════════════════════════════════════════════════════════
// ΓΙΑ ΛΟΓΙΣΤΕΣ: /logistes, Η ΔΗΜΟΣΙΑ ΣΕΛΙΔΑ ΤΟΥ ΑΛΛΟΥ ΑΝΘΡΩΠΟΥ ΤΟΥ ΦΑΚΕΛΟΥ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Η πύλη του λογιστή, ο χώρος με όλους τους πελάτες του και ο
// φάκελος ανά ΑΦΜ υπάρχουν στον κώδικα, αλλά ο λογιστής τα μάθαινε μόνο αν
// ένας πελάτης του έστελνε σύνδεσμο.
//
// ΣΤΟ ΕΠΙΠΕΔΟ ΤΗΣ ΑΡΧΙΚΗΣ (11/12/2026). Ηταν σελίδα κειμένου στη στήλη των
// οδηγών, σε δεύτερο πρόσωπο. Τώρα έχει τη δομή και την κλίμακα της αρχικής
// (./AccountantsView.tsx, κοινό με το /en/for-accountants) και ουδέτερη φωνή
// (docs/org/fonitiko-yfos.md).
//
// ΚΑΝΟΝΑΣ ΣΥΝΤΑΞΗΣ: κάθε πρόταση αντιστοιχεί σε κάτι που κάνει ήδη ο κώδικας
// και οι αριθμοί διαβάζονται από την πηγή τους. Η διάρκεια του συνδέσμου από
// το lib/data/accountantLink.ts, τα ονόματα των αρχείων του φακέλου από το
// lib/accounting/meetingPack.ts, οι εκκρεμότητες από το lib/data/accountant.ts,
// οι στόχοι του προγράμματος από το lib/referral/referral.ts, η χρέωση και η
// ανταμοιβή του γραφείου από το lib/legal/billingWords.ts. Ό,τι δεν υπάρχει ακόμη δεν γράφεται.
//
// ΧΩΡΙΣ ΠΡΟΣΩΠΙΚΑ ΣΤΟΙΧΕΙΑ. Μόνο το όνομα του προϊόντος και η διεύθυνση της
// υποστήριξης· το παράδειγμα δεν έχει όνομα πελάτη.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { hy } from '@/components/Hyphen';
import { fpRate } from '@/lib/core/format';
import { SITE, siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { organizationNode, ORG_REF } from '@/lib/seo/organization';
import { athensToday } from '@/lib/core/time';
import { declarationYear } from '@/lib/core/declarationYear';
import { IDENTITY } from '@/lib/legal/identity';
import { billingWords, freePlanPrice, priceFrom, FIRM_REWARD_RULE, MYDATA_VIA_FIRM } from '@/lib/legal/billingWords';
import { INVITE_BATCH } from '@/lib/data/inviteBatch';
import { FIRM_REWARD_CLIENTS } from '@/lib/billing/firmReward';
import { ASSISTANT_NAME, ASSISTANT_ACC } from '@/lib/assistant/identity';
import { PLANS, TRIAL_DAYS } from '@/lib/billing/plans';
import { FEATURE_MIN_PLAN } from '@/lib/billing/entitlements';
import {
  PRO_PAID_TARGET, PRO_PAID_BONUS_MONTHS, STREAK_TARGET_MONTHS,
  PARTNER_WELCOME_MONTHS, PARTNER_MONTHLY_FREE_MONTHS, partnerWelcomeTier,
} from '@/lib/referral/referral';
import { ACCOUNTANT_LINK_DAYS } from '@/lib/data/accountantLink';
import { PACK_FILES } from '@/lib/accounting/meetingPack';
import { FIRM_KIND_PARAM } from '@/lib/auth/accountKind';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { MYDATA_ON } from '@/lib/mydata/flag';
import { PublicHeader, PublicFooter, JsonLd } from '../PublicChrome';
import { TRUST_LINE } from '../trustLine';
import { shareImage } from '../og/share';
import { publicMetadata } from '../publicMetadata';
import { AccountantsView, type AccountantsCopy } from './AccountantsView';
import { ACCOUNTANT_ICONS as I } from './icons';
import { sampleStatement, sampleClient } from './sample';
import { INVITE_PREVIEW, INVITE_WORDS_EL } from './invitePreview';

const PATH = '/logistes';
const URL = siteUrl(PATH);
const H1 = 'Πρόγραμμα για λογιστές: ενοίκια και Ε2 των πελατών σε Excel';
// Κάτω από 60 χαρακτήρες πριν από το όνομα: τόσα δείχνει η σελίδα αποτελεσμάτων.
const TITLE = `Πρόγραμμα για λογιστές: ενοίκια και Ε2 σε Excel · ${PRODUCT_NAME}`;
// Κάτω από 160 χαρακτήρες. Λέει τι βλέπει ο λογιστής, όχι τι είμαστε.
const DESC =
  'Ο ιδιοκτήτης στέλνει στον λογιστή έναν σύνδεσμο: ενοίκια, δαπάνες, βραχυχρόνια και Ε2 ανά ΑΦΜ σε Excel. '
  + 'Όλοι οι πελάτες σε μία λίστα, με ό,τι λείπει.';

// Η ΧΡΗΣΗ ΤΟΥ ΠΑΡΑΔΕΙΓΜΑΤΟΣ ΓΥΡΙΖΕΙ ΤΗΝ 1η ΑΥΓΟΥΣΤΟΥ ΧΩΡΙΣ ΑΝΑΠΤΥΞΗ: υπολογίζεται
// μέσα στην απόδοση και η σελίδα ανανεώνεται κάθε μέρα, όπως οι προθεσμίες.
export const revalidate = 86400;

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('logistes') });

/** Μήνες σε αιτιατική, όπως στους Όρους: «έναν μήνα», «2 μήνες». */
const monthsAcc = (n: number): string => (n === 1 ? 'έναν μήνα' : `${n}\u00A0μήνες`);

// ΤΟ ΠΑΚΕΤΟ ΠΟΥ ΑΝΟΙΓΕΙ ΤΟΝ ΣΥΝΔΕΣΜΟ ΔΙΑΒΑΖΕΤΑΙ, ΔΕΝ ΓΡΑΦΕΤΑΙ. Η πύλη και η
// εξαγωγή Ε2 κρίνονται από το ίδιο δικαίωμα (`e2_export`) στη Λογιστική.
const LINK_PLAN_ID = FEATURE_MIN_PLAN.e2_export;
const LINK_PLAN = PLANS[LINK_PLAN_ID].name;


/** Η εγγραφή ανοίγει κατευθείαν στη φόρμα του γραφείου (lib/auth/accountKind.ts). */
const SIGNUP_FIRM = `/signup?kind=${FIRM_KIND_PARAM}`;

// Οι ερωτήσεις τροφοδοτούν ΚΑΙ την ορατή λίστα ΚΑΙ το δομημένο σχήμα.
const FAQ = [
  {
    q: 'Χρειάζονται οι κωδικοί TAXISnet του πελάτη;',
    a: `${TRUST_LINE.el[0]} Ο σύνδεσμος ανοίγει χωρίς κανέναν κωδικό του ιδιοκτήτη. Το προσυμπληρωμένο Ε2 κατεβαίνει από το myAADE και ανεβαίνει χωριστά.`,
  },
  {
    q: 'Χρειάζεται λογαριασμός για τα στοιχεία ενός πελάτη;',
    a: 'Όχι. Ο σύνδεσμος που στέλνει ο ιδιοκτήτης ανοίγει χωρίς λογαριασμό και χωρίς κωδικό, μόνο για ανάγνωση. '
     + 'Ο λογαριασμός γραφείου χρειάζεται μία φορά, για όλους τους πελάτες μαζί, για αιτήματα και για τη λήψη του φακέλου που στέλνουν.',
  },
  {
    q: 'Πόσο ισχύει ο σύνδεσμος;',
    a: `${ACCOUNTANT_LINK_DAYS}\u00A0ημέρες από τη στιγμή που τον βγάζει ο ιδιοκτήτης. Ανακαλείται οποτεδήποτε: `
     + 'ο παλιός σταματά αμέσως να λειτουργεί και βγαίνει καινούριος.',
  },
  {
    q: 'Αλλάζουν τα στοιχεία του πελάτη από τον λογιστή;',
    a: 'Όχι. Ό,τι λείπει ζητείται από τον ιδιοκτήτη με αίτημα και το καταχωρεί εκείνος. Για λογαριασμό του ανεβαίνει '
     + 'μόνο το προσυμπληρωμένο Ε2 της ΑΑΔΕ, για να γίνει η σύγκριση.',
  },
  {
    q: 'Φαίνονται ενοικιαστές ή επισκέπτες από τον σύνδεσμο;',
    a: 'Όχι. Ο σύνδεσμος μεταφέρει ποσά και στοιχεία ακινήτων, καμία ταυτότητα τρίτου: ούτε ενοικιαστή, ούτε επισκέπτη, '
     + 'ούτε προμηθευτή. Ενοικιαστές, ΑΦΜ και παραστατικά υπάρχουν μόνο στον φάκελο που στέλνει ο ίδιος ο ιδιοκτήτης.',
  },
  {
    q: 'Το Ε2 σε Excel ακολουθεί το έντυπο;',
    a: 'Ναι. Οι στήλες ακολουθούν το έντυπο Ε2 με την αρίθμησή του, ένα φύλλο ανά ΑΦΜ, με τα Συμπληρωματικά Ι και ΙΙ. '
     + 'Ό,τι η εφαρμογή δεν καταγράφει, όπως μεταβιβάσεις ή διαταγή πληρωμής για ανείσπρακτα, γράφεται στο φύλλο '
     + 'ελέγχου για να το συμπληρώσει ο λογιστής.',
  },
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    organizationNode(),
    {
      '@type': 'WebPage', '@id': `${URL}#webpage`, url: URL, name: H1, description: DESC, inLanguage: 'el',
      isPartOf: { '@id': `${SITE}/#website` }, publisher: ORG_REF,
      audience: { '@type': 'Audience', audienceType: 'Λογιστές και φοροτεχνικοί' },
      about: { '@type': 'Thing', name: 'Ενοίκια, δαπάνες και έντυπο Ε2 πελατών σε Excel για λογιστές' },
    },
    breadcrumbJsonLd([{ name: 'Για λογιστές', path: PATH }]),
    { '@type': 'FAQPage', mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  ],
};

export default function Page() {
  // Η χρήση που ανοίγει η πύλη του λογιστή (`declarationYear`, app/accountant/[token]/page.tsx),
  // σε κάθε απόδοση: στην κορυφή του module έμενε η χρήση της μέρας που φορτώθηκε.
  const PACK_YEAR = declarationYear(athensToday());
  const words = billingWords();
  const sample = sampleStatement(PACK_YEAR);
  const free = PLANS[LINK_PLAN_ID].priceMonthly === 0 ? freePlanPrice('el') : null;
  const iw = INVITE_WORDS_EL;
  const partner = { fromOwner: PLANS[partnerWelcomeTier('owner')].name, otherwise: PLANS[partnerWelcomeTier('office')].name };

  const c: AccountantsCopy = {
    kicker: 'Για λογιστές',
    h1: H1,
    lede: `Ο ιδιοκτήτης κρατά στο ${PRODUCT_NAME} ενοίκια, δαπάνες και διαμονές όλο τον χρόνο. Ο λογιστής βλέπει τη χρήση όπως θα δηλωθεί, με ό,τι λείπει γραμμένο πρώτο και αρχείο Excel ή CSV με τις κινήσεις.`,
    cta: ['Λογαριασμός γραφείου', SIGNUP_FIRM],
    folderLink: 'Ο φάκελος του λογιστή',
    trust: [TRUST_LINE.el[0], `Ο σύνδεσμος ισχύει ${ACCOUNTANT_LINK_DAYS}\u00A0ημέρες.`],
    win: {
      label: 'Παράδειγμα: ένας πελάτης στην πύλη του λογιστή',
      portal: 'Πύλη λογιστή', client: 'Παράδειγμα πελάτη', year: String(PACK_YEAR),
      meta: `${sample.rows.length}\u00A0ακίνητα · Χρήση ${PACK_YEAR}`,
      cols: ['Ακίνητο', 'Έσοδα', 'Δαπάνες'], total: 'Σύνολο',
      sub: r => r.shortGross > 0
        ? `Βραχυχρόνια${r.missingAtak ? ' · χωρίς ΑΤΑΚ' : ''}`
        : `Ενοίκια Ε2${r.share ? ` · ${fpRate(r.share)}` : ''}`,
      gaps: 'Τι λείπει', gapText: (_k, item) => item, more: n => `${n} ακόμη`,
      ready: sampleClient.ready.label,
      source: 'Παράδειγμα με εικονικά ποσά. Σύνολα και εκκρεμότητες από τον ίδιο υπολογισμό με την πύλη.',
    },
    gets: {
      over: 'Τι παίρνει ο λογιστής',
      h: 'Όλοι οι πελάτες με ακίνητα, σε ένα μέρος',
      items: [
        { i: I.list, t: 'Μία λίστα πελατών', d: 'Πόσο έτοιμος είναι ο καθένας για τη χρήση, σε μία λέξη. Πρώτοι όσοι δεν κλείνουν, με ό,τι λείπει σε φράσεις.' },
        { i: I.sheet, t: 'Το Ε2 σε Excel', d: 'Στήλες με την αρίθμηση του εντύπου, ένα φύλλο ανά ΑΦΜ. Μαζί οι κωδικοί του Ε1 και τα ΑΤΑΚ για τη διασταύρωση με το Ε9.' },
        { i: I.building, t: 'Η χρήση ανά ακίνητο', d: 'Ενοίκια όπως στο Ε2, βραχυχρόνια με το δηλωτέο ακαθάριστο, δαπάνες ανά κατηγορία και η αναλογία του ιδιοκτήτη.' },
        { i: I.check, t: 'Σύγκριση με την ΑΑΔΕ', d: 'Ανεβαίνει το προσυμπληρωμένο Ε2 και η λίστα γράφει αν συμφωνεί ή πόσες διαφορές βρέθηκαν.' },
        { i: I.message, t: 'Αιτήματα αντί για τηλέφωνα', d: 'Ένα αίτημα δίπλα σε κάθε έλλειψη. Ο ιδιοκτήτης το βλέπει στη Λογιστική του και το κλείνει.' },
        { i: I.download, t: 'Λήψη με ένα πάτημα', d: 'Ένα βιβλίο Excel ανά πελάτη, όλα μαζί σε έναν φάκελο, με αριθμητικά κελιά.' },
      ],
    },
    firm: {
      id: 'grafeio', over: 'Για το γραφείο', h: 'Όλοι οι πελάτες με μία πρόσκληση',
      p: 'Όποιος δεχτεί μπαίνει στη λίστα με τον φάκελό του.',
      rows: [
        { t: 'Λίστα ή αρχείο CSV', d: `Έως ${INVITE_BATCH}\u00A0διευθύνσεις τη φορά. Ο πελάτης αποφασίζει· τίποτα δικό του δεν φαίνεται πριν πει «ναι».` },
        { t: iw.reward.title, d: FIRM_REWARD_RULE },
        // Απόφαση ιδιοκτήτη 21/12/2026: myDATA μέσω του γραφείου σε κάθε πακέτο.
        ...(MYDATA_ON ? [{ t: 'myDATA', d: MYDATA_VIA_FIRM }] : []),
      ],
      win: {
        label: iw.title,
        bar: ['Οι πελάτες', iw.title], title: iw.title, emails: iw.emails, lines: INVITE_PREVIEW.lines.el,
        csv: iw.csv, send: iw.sendTo(INVITE_PREVIEW.rows.length),
        sent: iw.sentOf(INVITE_PREVIEW.rows.filter(r => r.status === 'sent').length, INVITE_PREVIEW.rows.length),
        results: INVITE_PREVIEW.rows.map(r => ({ email: r.email, status: iw.status[r.status], ok: r.status === 'sent' })),
        reward: {
          title: iw.reward.title, count: iw.reward.count(INVITE_PREVIEW.linked), rule: iw.reward.rule,
          pct: Math.round((INVITE_PREVIEW.linked / FIRM_REWARD_CLIENTS) * 100),
        },
        source: 'Παράδειγμα με διευθύνσεις example.gr.',
      },
    },
    access: {
      over: 'Η πρόσβαση',
      h: 'Χωρίς κωδικούς του ιδιοκτήτη',
      p: 'Η πρόσβαση ανήκει στον ιδιοκτήτη: τη δίνει με σύνδεσμο και την παίρνει πίσω με ένα πάτημα.',
      steps: [
        // ΣΕ ΚΑΘΕ ΠΑΚΕΤΟ: το «υπάρχει από το πακέτο Ιδιοκτήτης» διαβαζόταν σαν πληρωμένο.
        { t: 'Ο ιδιοκτήτης βγάζει τον σύνδεσμο', d: `Από τη Λογιστική του, για όλα τα ακίνητά του. ${free ? `${free.line}.` : `Υπάρχει από το πακέτο «${LINK_PLAN}».`}` },
        { t: 'Ανοίγει χωρίς λογαριασμό', d: 'Μόνο για ανάγνωση, χωρίς κωδικό και χωρίς email. Ανοίγει στη χρήση που δηλώνεται τώρα.' },
        { t: 'Μπαίνει στη λίστα του γραφείου', d: 'Με λογαριασμό γραφείου ο σύνδεσμος επικολλάται μία φορά και ο πελάτης μένει στη λίστα.' },
      ],
      guards: [
        { i: I.eye, t: 'Μόνο ανάγνωση', d: 'Τα στοιχεία του πελάτη δεν αλλάζουν από τον σύνδεσμο. Ό,τι λείπει ζητείται με αίτημα.' },
        { i: I.clock, t: 'Λήξη και ανάκληση', d: `Ο σύνδεσμος ισχύει ${ACCOUNTANT_LINK_DAYS}\u00A0ημέρες. Ανακαλείται οποτεδήποτε και ο παλιός σταματά αμέσως.` },
        { i: I.shield, t: 'Καμία ταυτότητα τρίτου', d: 'Ούτε ενοικιαστής, ούτε επισκέπτης, ούτε προμηθευτής. Αυτά μένουν στον φάκελο του ιδιοκτήτη.' },
        { i: I.lock, t: 'Επαλήθευση και ιστορικό', d: 'Τα μέλη γραφείου ανοίγουν φακέλους με επαλήθευση δύο βημάτων. Κάθε άνοιγμα γράφεται στο ιστορικό του γραφείου.' },
      ],
    },
    folder: {
      id: 'fakelos', over: 'Ο φάκελος', h: 'Ε2 σε Excel, ένας φάκελος ανά ΑΦΜ',
      p: [
        'Ο ιδιοκτήτης φτιάχνει από τη Λογιστική του έναν φάκελο για κάθε ΑΦΜ και χρήση και τον στέλνει στον λογιστή. Ακίνητα δύο συζύγων δεν μπαίνουν στο ίδιο έντυπο: κάθε υπόχρεος έχει το δικό του Ε2.',
        'Κατεβαίνει από τη λίστα των πελατών όσο ισχύει η σύνδεση.',
      ],
      card: `Ο φάκελος της χρήσης ${PACK_YEAR}`,
      tree: [
        { name: PACK_FILES.cover, what: 'Μία σελίδα: ποιος, τι, πόσα και τι λείπει.' },
        { name: PACK_FILES.e2(PACK_YEAR), what: 'Το Ε2 του ΑΦΜ, στήλη προς στήλη, με τα Συμπληρωματικά Ι και ΙΙ.' },
        { name: PACK_FILES.review, what: 'Σύγκριση με το προσυμπληρωμένο της ΑΑΔΕ ανά ακίνητο, βραχυχρόνια και τι λείπει.' },
        { name: `${PACK_FILES.papers}/`, what: 'Τα παραστατικά της χρήσης.' },
        { name: '«ακίνητο»/', what: 'Ένας υποφάκελος για κάθε ακίνητο του ΑΦΜ.', sub: true },
        { name: `${PACK_FILES.aade}/`, what: 'Το πρωτότυπο προσυμπληρωμένο, όταν έχει ανέβει.' },
      ],
      fine: 'Τα ονόματα είναι όπως μέσα στο zip.',
    },
    saved: {
      over: 'Πριν φτάσει στον λογιστή',
      h: 'Λιγότερη πληκτρολόγηση, λιγότερα τηλεφωνήματα',
      rows: [
        { t: 'Ποσά', d: 'Αριθμητικά κελιά στο .xlsx. Ο υπολογισμός είναι ο ίδιος με της οθόνης, οπότε αρχείο και οθόνη δεν διαφωνούν.' },
        { t: 'Βραχυχρόνια', d: 'Το τέλος ανθεκτικότητας έχει αφαιρεθεί, γιατί δεν είναι έσοδο. Η διαμονή που περνά την αλλαγή του έτους μοιράζεται με τις νύχτες της.' },
        { t: 'Συνιδιοκτησία', d: 'Έσοδα και δαπάνες γράφονται και στην αναλογία του ιδιοκτήτη.' },
        { t: ASSISTANT_NAME, d: `Στα πακέτα με ${ASSISTANT_ACC}, από το «${PLANS.owner.name}», ο ιδιοκτήτης ρωτά για τα δικά του δεδομένα. Για φόρους και δηλώσεις η ${ASSISTANT_NAME} παραπέμπει ρητά σε λογιστή.` },
      ],
    },
    price: {
      over: 'Τιμή',
      h: 'Τι κοστίζει',
      lines: [
        words.firmAccount,
        // Η ανταμοιβή και το myDATA μέσω του γραφείου λέγονται μία φορά, στο «Για το γραφείο».
        <>Ο σύνδεσμος του ιδιοκτήτη υπάρχει από το πακέτο <b style={{ color: 'var(--text-primary)', fontWeight: 600 }}>«{LINK_PLAN}»</b>{free ? ` (${free.line.toLocaleLowerCase('el')})` : ` (${priceFrom(PLANS[LINK_PLAN_ID].priceMonthly)})`}.</>,
      ],
      partner: {
        h: 'Πρόγραμμα συνεργατών',
        rows: [
          { t: 'Μηνιαίος στόχος', d: `${PRO_PAID_TARGET} λογαριασμοί με συνδρομή, ενεργοποιημένοι μέσα στον ίδιο ημερολογιακό μήνα, δίνουν ${monthsAcc(PRO_PAID_BONUS_MONTHS)} «${PLANS.agency.name}».` },
          { t: 'Ιδιότητα συνεργάτη', d: `Με τον στόχο σε ${STREAK_TARGET_MONTHS} συνεχόμενους μήνες: ${monthsAcc(PARTNER_WELCOME_MONTHS)} «${partner.fromOwner}» με «${PLANS.owner.name}», αλλιώς «${partner.otherwise}».` },
          { t: 'Από εκεί και πέρα', d: `Κάθε μήνας με τον στόχο δίνει ${monthsAcc(PARTNER_MONTHLY_FREE_MONTHS)} συνδρομής χωρίς χρέωση.` },
        ],
        fine: `${words.compMonths}${words.partnerTarget ? ` ${words.partnerTarget}` : ''} Ο προσκεκλημένος ξεκινά με τη δοκιμή των ${TRIAL_DAYS}\u00A0ημερών, όπως κάθε νέος λογαριασμός.`,
        terms: ['Οι όροι του προγράμματος', '/terms#systaseis'],
      },
    },
    final: {
      h: 'Ο πρώτος πελάτης, από σήμερα',
      p: 'Λογαριασμός γραφείου, μετά πρόσκληση στους πελάτες ή επικόλληση του συνδέσμου τους.',
      second: ['Οι πελάτες', '/accountant/workspace'],
      mail: ['Για γραφείο με πολλούς πελάτες ή για μια ερώτηση πριν από την εγγραφή: ', '.'],
    },
    faq: { over: 'Συχνές ερωτήσεις', title: 'Ό,τι ρωτούν οι λογιστές', list: FAQ },
    fine: 'Τα ποσά είναι όπως τα καταχώρησε ο ιδιοκτήτης. Η πύλη δείχνει και ενδεικτικό φόρο ως διασταύρωση, όχι εκκαθαριστικό· τη δήλωση την ελέγχει και την υποβάλλει ο λογιστής.',
  };

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader />
      <AccountantsView c={c} sample={sample} client={sampleClient} supportEmail={IDENTITY.supportEmail} hyphen={x => hy(x)} />
      <div style={{ height: 'clamp(56px,7vw,88px)' }} />
      <PublicFooter />
    </div>
  );
}

