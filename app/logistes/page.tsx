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
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { PLANS, TRIAL_DAYS } from '@/lib/billing/plans';
import { FEATURE_MIN_PLAN } from '@/lib/billing/entitlements';
import {
  PRO_PAID_TARGET, PRO_PAID_BONUS_MONTHS, STREAK_TARGET_MONTHS,
  PARTNER_WELCOME_MONTHS, PARTNER_MONTHLY_FREE_MONTHS, partnerWelcomeTier,
} from '@/lib/referral/referral';
import { ACCOUNTANT_LINK_DAYS } from '@/lib/data/accountantLink';
import { PACK_FILES } from '@/lib/accounting/meetingPack';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { MYDATA_ON } from '@/lib/mydata/flag';
import { PublicHeader, PublicFooter, JsonLd, SIGNUP_FIRM, FIRM_CTA } from '../PublicChrome';
import { TRUST_LINE } from '../trustLine';
import { shareImage } from '../og/share';
import { publicMetadata } from '../publicMetadata';
import { AccountantsView, type AccountantsCopy } from './AccountantsView';
import { ACCOUNTANT_ICONS as I } from './icons';
import { sampleStatement, sampleClient } from './sample';
import { INVITE_PREVIEW, INVITE_WORDS_EL } from './invitePreview';
import { CLIENT_LINK_EL } from '../accountant/workspace/clientLinkWords';
import { clientInviteUrl, clientSignupHref, clientLoginHref, inviteMessage, linkParts } from '@/lib/accountant/clientInvite';
import { signupCta } from '@/lib/billing/trialOffer';
import { OWNER_INVITE_FREE } from '@/lib/legal/billingWords';

const PATH = '/logistes';
const URL = siteUrl(PATH);
const H1 = 'Πρόγραμμα για λογιστές: ενοίκια και Ε2 των πελατών σε Excel';
// Η ΥΠΟΣΧΕΣΗ ΣΤΟ ΟΡΑΤΟ <h1> (23/12/2026, ο ιδιοκτήτης τη διάλεξε, όπως τον τίτλο
// της αρχικής, γι' αυτό κρατά το «σου»). Το `H1` από πάνω μένει το όνομα της
// σελίδας στα δομημένα δεδομένα· μεταδεδομένα και JSON-LD δεν αλλάζουν εδώ.
const PROMISE = 'Οι πελάτες σου φέρνουν τα στοιχεία τους έτοιμα· εσύ τα βλέπεις με έναν σύνδεσμο';

// ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΤΟΥ ΣΥΝΔΕΣΜΟΥ ΓΙΑ ΠΕΛΑΤΕΣ. Κωδικός με τη μορφή της γεννήτριας
// που διαβάζεται ως «παράδειγμα» και γραφείο που λέει ότι είναι παράδειγμα. Το
// QR είναι πραγματικό: σαρωμένο ανοίγει την ουδέτερη πρόσκληση, γιατί ο
// κωδικός δεν ανήκει σε κανένα γραφείο.
const EXAMPLE_CODE = 'POPARADIG';
const EXAMPLE_FIRM = 'Γραφείο του παραδείγματος';
/** Ο χαιρετισμός του μηνύματος σταθερός (09:00 Αθήνα): η σελίδα ανανεώνεται μία φορά την ημέρα. */
const EXAMPLE_MORNING = new Date('2026-12-23T07:00:00Z');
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
    h1: PROMISE,
    lede: `Ο ιδιοκτήτης κρατά στο ${PRODUCT_NAME} ενοίκια, δαπάνες και διαμονές όλο τον χρόνο. Ο λογιστής βλέπει τη χρήση όπως θα δηλωθεί, με ό,τι λείπει γραμμένο πρώτο και το Ε2 σε Excel.`,
    cta: [FIRM_CTA.el.label, SIGNUP_FIRM],
    folderLink: 'Ο φάκελος του λογιστή',
    trust: [TRUST_LINE.el[0], `Ο σύνδεσμος ισχύει ${ACCOUNTANT_LINK_DAYS}\u00A0ημέρες.`],
    heroLink: ['Πώς έρχονται οι πελάτες', '#syndesmos'],
    link: {
      id: 'syndesmos', over: 'Για τους πελάτες', h: 'Ένας σύνδεσμος και ένα QR για όλους',
      p: [`Για Viber, WhatsApp ή email, με έτοιμο μήνυμα. Ο πελάτης δίνει πρόσβαση με ένα «Αποδοχή».`, OWNER_INVITE_FREE].filter(Boolean).join(' '),
      rows: [],
      win: {
        label: `Παράδειγμα: ${CLIENT_LINK_EL.title}`,
        bar: ['Οι πελάτες', CLIENT_LINK_EL.title], title: CLIENT_LINK_EL.title, linkLabel: CLIENT_LINK_EL.linkLabel,
        urlBase: linkParts(clientInviteUrl(EXAMPLE_CODE))?.base ?? '', code: EXAMPLE_CODE,
        channels: [CLIENT_LINK_EL.copy, CLIENT_LINK_EL.viber, CLIENT_LINK_EL.whatsapp, CLIENT_LINK_EL.email], preview: CLIENT_LINK_EL.preview,
        qrText: clientInviteUrl(EXAMPLE_CODE, 'qr') ?? '', qrAlt: CLIENT_LINK_EL.qrAlt, qrNote: CLIENT_LINK_EL.qrNote, qrDownload: CLIENT_LINK_EL.qrDownload,
        message: CLIENT_LINK_EL.message,
        messageText: inviteMessage({ url: clientInviteUrl(EXAMPLE_CODE) ?? '', firm: EXAMPLE_FIRM, free: OWNER_INVITE_FREE, now: EXAMPLE_MORNING, oneTap: true }),
        firmLine: CLIENT_LINK_EL.firmShown(EXAMPLE_FIRM),
        source: 'Παράδειγμα, από τον κώδικα της οθόνης.',
      },
      phone: {
        label: 'Παράδειγμα: τι βλέπει ο πελάτης',
        copy: { firm: EXAMPLE_FIRM, signup: clientSignupHref(EXAMPLE_CODE), login: clientLoginHref(), cta: signupCta(), free: OWNER_INVITE_FREE },
        source: 'Παράδειγμα.',
      },
    },
    win: {
      label: 'Παράδειγμα: ένας πελάτης στην πύλη του λογιστή',
      portal: 'Πύλη λογιστή', client: 'Παράδειγμα πελάτη', year: String(PACK_YEAR),
      meta: `${sample.rows.length}\u00A0ακίνητα · Χρήση ${PACK_YEAR}`,
      cols: ['Ακίνητο', 'Έσοδα', 'Δαπάνες'], total: 'Σύνολο',
      sub: r => r.shortGross > 0
        // Κόμμα, όχι «·» (26/12/2026): στα 390 η γραμμή έσπαγε «Βραχυχρόνια ·» και «χωρίς ΑΤΑΚ».
        ? `Βραχυχρόνια${r.missingAtak ? ', χωρίς\u00A0ΑΤΑΚ' : ''}`
        : `Ενοίκια Ε2${r.share ? `\u00A0·\u00A0${fpRate(r.share)}` : ''}`,
      gaps: 'Τι λείπει', gapText: (_k, item) => item, more: n => `${n} ακόμη`,
      ready: sampleClient.ready.label,
      source: 'Παράδειγμα με εικονικά ποσά, από τον υπολογισμό της πύλης.',
    },
    gets: {
      over: 'Τι παίρνει ο λογιστής',
      h: 'Όλοι οι πελάτες με ακίνητα, σε ένα μέρος',
      items: [
        { i: I.list, t: 'Μία λίστα πελατών', d: 'Πόσο έτοιμος είναι ο καθένας, σε μία λέξη. Πρώτοι όσοι δεν κλείνουν, με ό,τι λείπει.' },
        { i: I.sheet, t: 'Το Ε2 σε Excel', d: 'Στήλες με την αρίθμηση του εντύπου, ένα φύλλο ανά ΑΦΜ, με κωδικούς Ε1 και ΑΤΑΚ για τη διασταύρωση με το Ε9.' },
        { i: I.building, t: 'Η χρήση ανά ακίνητο', d: 'Ενοίκια όπως στο Ε2, βραχυχρόνια με το δηλωτέο ακαθάριστο, δαπάνες ανά κατηγορία, αναλογία ιδιοκτήτη.' },
        { i: I.check, t: 'Σύγκριση με την ΑΑΔΕ', d: 'Το προσυμπληρωμένο Ε2 ανεβαίνει και η λίστα γράφει αν συμφωνεί ή πόσες διαφορές έχει.' },
        { i: I.message, t: 'Αιτήματα αντί για τηλέφωνα', d: 'Ένα αίτημα δίπλα σε κάθε έλλειψη, που ο ιδιοκτήτης κλείνει από τη Λογιστική του.' },
        { i: I.download, t: 'Λήψη με ένα πάτημα', d: 'Ένα βιβλίο Excel ανά πελάτη, όλα μαζί σε έναν φάκελο.' },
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
        { t: 'Ανοίγει χωρίς λογαριασμό', d: 'Μόνο για ανάγνωση, χωρίς κωδικό, στη χρήση που δηλώνεται τώρα.' },
        { t: 'Μπαίνει στη λίστα του γραφείου', d: 'Ο σύνδεσμος επικολλάται μία φορά και ο πελάτης μένει.' },
      ],
      guards: [
        { i: I.eye, t: 'Μόνο ανάγνωση', d: 'Τα στοιχεία του πελάτη δεν αλλάζουν από τον σύνδεσμο. Ό,τι λείπει ζητείται με αίτημα.' },
        { i: I.clock, t: 'Λήξη και ανάκληση', d: `Ο σύνδεσμος ισχύει ${ACCOUNTANT_LINK_DAYS}\u00A0ημέρες. Ανακαλείται οποτεδήποτε και ο παλιός σταματά αμέσως.` },
        { i: I.shield, t: 'Καμία ταυτότητα τρίτου', d: 'Ούτε ενοικιαστής, ούτε επισκέπτης, ούτε προμηθευτής. Αυτά μένουν στον φάκελο του ιδιοκτήτη.' },
        { i: I.lock, t: 'Επαλήθευση και ιστορικό', d: 'Επαλήθευση δύο βημάτων για τα μέλη και κάθε άνοιγμα φακέλου στο ιστορικό του γραφείου.' },
      ],
    },
    folder: {
      id: 'fakelos', over: 'Ο φάκελος', h: 'Ε2 σε Excel, ένας φάκελος ανά ΑΦΜ',
      p: [
        'Ένας φάκελος για κάθε ΑΦΜ και χρήση, από τη Λογιστική του ιδιοκτήτη. Κάθε υπόχρεος έχει το δικό του Ε2, ακόμη και στα ακίνητα δύο συζύγων.',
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
        { t: 'Ποσά', d: 'Αριθμητικά κελιά στο .xlsx, με τον υπολογισμό της οθόνης: αρχείο και οθόνη δεν διαφωνούν.' },
        { t: 'Βραχυχρόνια', d: 'Χωρίς το τέλος ανθεκτικότητας, που δεν είναι έσοδο. Η διαμονή στην αλλαγή του έτους μοιράζεται ανά νύχτα.' },
        { t: 'Συνιδιοκτησία', d: 'Έσοδα και δαπάνες γράφονται και στην αναλογία του ιδιοκτήτη.' },
        { t: ASSISTANT_NAME, d: `Από το «${PLANS.owner.name}» ο ιδιοκτήτης ρωτά την ${ASSISTANT_NAME} για τα δικά του δεδομένα· για φόρους και δηλώσεις παραπέμπει σε λογιστή.` },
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
      p: 'Λογαριασμός γραφείου και μετά ο σύνδεσμος στους πελάτες.',
      second: ['Οι πελάτες', '/accountant/workspace'],
      mail: ['Για γραφείο με πολλούς πελάτες ή για μια ερώτηση πριν από την εγγραφή: ', '.'],
    },
    faq: { over: 'Συχνές ερωτήσεις', title: 'Ό,τι ρωτούν οι λογιστές', list: FAQ },
    fine: 'Τα ποσά είναι όπως τα καταχώρησε ο ιδιοκτήτης. Ο ενδεικτικός φόρος της πύλης είναι διασταύρωση, όχι εκκαθαριστικό· τη δήλωση την ελέγχει και την υποβάλλει ο λογιστής.',
  };

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="logistes" />
      <AccountantsView c={c} sample={sample} client={sampleClient} supportEmail={IDENTITY.supportEmail} hyphen={x => hy(x)} />
      <div style={{ height: 'clamp(56px,7vw,88px)' }} />
      <PublicFooter />
    </div>
  );
}

