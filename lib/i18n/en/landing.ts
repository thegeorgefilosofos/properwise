// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΡΧΙΚΗ ΣΤΑ ΑΓΓΛΙΚΑ (/en): ΜΕΤΑΦΟΡΑ, ΟΧΙ ΜΕΤΑΦΡΑΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο αναγνώστης είναι ο Αμερικανός επενδυτής και ο ξένος ιδιοκτήτης που δεν
// ξέρει το ελληνικό φορολογικό σύστημα. Γι' αυτό η Ελλάδα λέγεται από την
// πρώτη γραμμή και κάθε ελληνικός όρος (ENFIA, E2, myAADE) εξηγείται μία φορά.
//
// ΚΑΝΕΝΑΣ ΑΡΙΘΜΟΣ ΓΡΑΜΜΕΝΟΣ ΜΕ ΤΟ ΧΕΡΙ. Τιμές, όρια, πλήθη και ποσοστά
// έρχονται από τον κώδικα, όπως και στην ελληνική αρχική.
//
// Αρχική C (10/12/2026): η σελίδα είναι το κοινό app/HomeLanding.tsx και οι
// λέξεις της ζουν στο app/homeCopy.ts. Εδώ μένουν ο τίτλος για την αναζήτηση,
// οι εγγυήσεις ασφαλείας και οι συχνές ερωτήσεις.
// ═══════════════════════════════════════════════════════════════════════════
import { PLANS, PLAN_ORDER, TEAM_LINE } from '@/lib/billing/plans';
import { firstPlanWith } from '@/lib/billing/planFeatures';
import { PER_PROPERTY_BILLING_LIVE } from '@/lib/billing/pricing';
import { aiLimitsFor, SCAN_LIMITS, TRIAL_SCANS_PER_MONTH } from '@/lib/billing/aiLimits';
import { billingWordsEn } from '@/lib/legal/billingWords';
import { ASSISTANT_NAME_EN as NOA, AI_DISCLOSURE_EN } from '@/lib/i18n/en/noa';
import { fmtFor } from '@/lib/core/format';
import { PLAN_NAMES_EN } from './planNames';
import { BRAND_ABOUT } from '@/lib/seo/organization';
import { PRODUCT_NAME, HOME_HERO } from '@/lib/core/site';
import { APP_LANGUAGE_EN } from './appScreens';

const f = fmtFor('en');
const name = (id: keyof typeof PLAN_NAMES_EN) => PLAN_NAMES_EN[id];

export const LANDING_EN = {
  title: 'Property, tax and deadlines in Greece',
  // Ο μεγάλος τίτλος της σελίδας και της κάρτας κοινοποίησης (αρχική C, 10/12/2026),
  // ίδιος με τον ελληνικό. Ο `title` μένει για την καρτέλα και την αναζήτηση.
  titleLines: HOME_HERO.en.h1,
  description:
    'Rent, expenses, ENFIA, form E2 and tax deadlines for every property in Greece, with the source next to every amount. '
    + 'Scan a bill and approve the entry.',
  appLanguage: APP_LANGUAGE_EN,
};

export const SECURITY_EN = {
  over: 'Security',
  title: 'Your data belongs to you',
  items: [
    { t: 'Encrypted connection', d: 'Always over TLS, on every device and network.', i: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4' },
    { t: 'Per-account isolation', d: 'Every account is isolated. Access only with the owner’s permission.', i: 'M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z' },
    { t: 'No model training', d: 'By contract, the AI provider never trains models on user data.', i: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' },
    { t: 'Database in the EU', d: 'Database, sign-in and files hosted in Frankfurt.', i: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20' },
  ],
  fine: 'Which providers process data outside the EU, and under which contracts, is set out on',
  fineLink: 'our About page',
};

const monthsSaved = PLAN_ORDER
  .filter(id => PLANS[id].priceMonthly > 0)
  .reduce((most, id) => Math.max(most, Math.round(12 - PLANS[id].priceAnnual / PLANS[id].priceMonthly)), 0);

/** Η γραμμή εμπιστοσύνης της αρχικής, ίδια με το TRUST_SHORT (app/landingContent.ts). */
export const TRUST_SHORT_EN = ['No TAXISnet credentials required.', 'Database hosted in the EU.'] as const;

export const FAQ_PRICE_Q_EN = 'How much does it cost?';

export function faqEn() {
  const w = billingWordsEn();
  // ΙΔΙΑ ΣΕΙΡΑ ΚΑΙ ΙΔΙΟ ΝΟΗΜΑ ΜΕ ΤΟ ΕΛΛΗΝΙΚΟ FAQ (app/landingContent.ts) και με
  // τον κανόνα ύφους του docs/org/fonitiko-yfos.md: πρώτα οι κωδικοί TAXISnet.
  return [
    { q: 'Are TAXISnet credentials required?', a: `${TRUST_SHORT_EN[0]} The E9 or the ENFIA assessment is downloaded from myAADE and uploaded by the account holder. Nothing is filed on the user’s behalf.` },
    { q: 'How secure is the data?', a: 'Connections are encrypted and every account is isolated in the database. The AI provider is contractually bound not to train models on user documents. The database and files are hosted in Frankfurt. Anything that leaves the EU is listed on the About page.' },
    { q: FAQ_PRICE_Q_EN, a: `“${name('free')}” has no subscription, covers one property and includes every tax tool. ${PER_PROPERTY_BILLING_LIVE
      ? `“${name('owner')}” adds ${NOA} and starts at ${f.fe(PLANS.owner.priceMonthly)} a month for one property, plus ${f.fe(PLANS.owner.extraPropertyMonthly)} for each additional property, up to ${PLANS.owner.propertyCap}. “${name('agency')}” starts at ${f.fe(PLANS.agency.priceMonthly)} with ${PLANS.agency.includedProperties} properties included and “${name('office')}” at ${f.fe(PLANS.office.priceMonthly)} with ${PLANS.office.includedProperties}.`
      : `“${name('owner')}” adds ${NOA} and costs ${f.fe(PLANS.owner.priceMonthly)} a month for up to ${PLANS.owner.propertyCap} properties. “${name('agency')}” costs ${f.fe(PLANS.agency.priceMonthly)} for up to ${PLANS.agency.propertyCap} properties and “${name('office')}” ${f.fe(PLANS.office.priceMonthly)}, with no property limit.`} Team roles start with “${name(firstPlanWith(TEAM_LINE))}”. Annual billing is the default and costs ${monthsSaved} months less.` },
    { q: 'What happens when the trial ends?', a: w.afterTrialShort },
    { q: 'Does it replace an accountant?', a: 'No. The figures reach the accountant ready, not at the last minute. The app’s calculations are indicative.' },
    { q: 'Who is it for?', a: 'Property owners in Greece, from a single apartment to an agency managing client portfolios. Homes, commercial space, storage and land, on long-term or short-term lets.' },
    { q: 'How accurate is the ENFIA calculation?', a: 'It is calculated from the E9 details with the coefficients set by law. Every rule has an official source and a review date in the methodology. The figure is indicative; the binding amount is on the AADE assessment.' },
    { q: `What is ${PRODUCT_NAME}?`, a: BRAND_ABOUT.en },
    { q: 'How does photo scanning work?', a: `A photo of a bill, lease, insurance policy or ENFIA statement is enough. The app reads the amount, provider and due date. Nothing is saved without approval. ${SCAN_LIMITS.free} scans a month without a subscription, ${TRIAL_SCANS_PER_MONTH} during the trial and from ${SCAN_LIMITS.owner} to ${SCAN_LIMITS.office} a month with a subscription, depending on the plan.` },
    { q: `Does ${NOA} speak English?`, a: `Yes. When the app is in English, ${NOA} answers in English, in writing or by voice in Chrome and Safari. ${NOA} sees the properties, expenses and deadlines in the account and refers legal and accounting questions to a professional. ${AI_DISCLOSURE_EN}` },
    { q: `How many ${NOA} questions does each plan include?`, a: `The no-subscription “${name('free')}” plan includes ${aiLimitsFor('free').perMonth} questions a month. Subscriptions range from ${aiLimitsFor('owner').perMonth} (${name('owner')}) to ${aiLimitsFor('office').perMonth} (${name('office')}), renewed on the 1st, with a daily limit from ${aiLimitsFor('owner').perDay} to ${aiLimitsFor('office').perDay}.` },
    { q: 'What happens to the data after cancellation?', a: w.lapsedRetentionShort },
    { q: 'Does it work on mobile?', a: 'Yes, on phone, tablet and desktop. It can be added to the home screen as an app.' },
    { q: 'How does sign-up work?', a: 'With Google or email. The first property needs only the E9 or a few basic details. Demo data is available for a first look.' },
  ];
}

// Τα μέρη της αρχικής ζουν στο ./landingParts: τα φορτώνει και ο
// LandingCalculator, που τρέχει στον browser και δεν πρέπει να τραβήξει το
// billingWords (αυτό φέρνει μαζί τον κώδικα του εμπόρου, μόνο για τον διακομιστή).
export { PARTS_EN } from './landingParts';
