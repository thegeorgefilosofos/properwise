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
import { PLANS, PLAN_ORDER, TEAM_LINE, firstPlanWith } from '@/lib/billing/plans';
import { aiLimitsFor, SCAN_LIMITS, TRIAL_SCANS_PER_MONTH } from '@/lib/billing/aiLimits';
import { billingWordsEn } from '@/lib/legal/billingWords';
import { ASSISTANT_NAME_EN as NOA, AI_DISCLOSURE_EN } from '@/lib/i18n/en/noa';
import { fmtFor } from '@/lib/core/format';
import { PLAN_COPY_EN } from './plans';
import { BRAND_ABOUT } from '@/lib/seo/organization';
import { PRODUCT_NAME, HOME_HERO } from '@/lib/core/site';
import { APP_LANGUAGE_EN } from './appScreens';

const f = fmtFor('en');
const name = (id: keyof typeof PLAN_COPY_EN) => PLAN_COPY_EN[id].name;

export const LANDING_EN = {
  title: 'Run your Greek property from a single photo',
  // Ο μεγάλος τίτλος της σελίδας και της κάρτας κοινοποίησης (αρχική C, 10/12/2026),
  // ίδιος με τον ελληνικό. Ο `title` μένει για την καρτέλα και την αναζήτηση.
  titleLines: HOME_HERO.en.h1,
  description:
    'Income, expenses, tenants, tax and deadlines for every property you own in Greece. Snap a bill and it files itself.',
  appLanguage: APP_LANGUAGE_EN,
};

export const SECURITY_EN = {
  over: 'Security',
  title: 'Your data belongs to you',
  items: [
    { t: 'Encrypted connection', d: 'Always over TLS, on every device and network.', i: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4' },
    { t: 'Per-user isolation', d: 'Only you see your data, plus the people you choose.', i: 'M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z' },
    { t: 'No model training', d: 'Our AI provider is contractually bound not to train models on your data.', i: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' },
    { t: 'Database in the EU', d: 'Database, sign-in and files hosted in Frankfurt.', i: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20' },
  ],
  fine: 'Which providers process data outside the EU, and under which contracts, is set out on',
  fineLink: 'our About page',
};

const monthsSaved = PLAN_ORDER
  .filter(id => PLANS[id].priceMonthly > 0)
  .reduce((most, id) => Math.max(most, Math.round(12 - PLANS[id].priceAnnual / PLANS[id].priceMonthly)), 0);

export const FAQ_PRICE_Q_EN = 'How much does it cost?';

export function faqEn() {
  const w = billingWordsEn();
  return [
    // Πρώτα τι είναι: η ίδια πρόταση με το `description` του οργανισμού (app/landingContent.ts).
    { q: `What is ${PRODUCT_NAME}?`, a: BRAND_ABOUT.en },
    { q: FAQ_PRICE_Q_EN, a: `“${name('free')}” has no subscription for one property and includes every tax tool. With ${NOA} it costs ${f.fe(PLANS.solo.priceMonthly)} a month or ${f.fe(PLANS.solo.priceAnnual)} a year. Up to ${f.fe(PLANS.office.priceMonthly)} a month for unlimited properties, with team roles from “${name(firstPlanWith(TEAM_LINE))}”. Paying annually saves up to ${monthsSaved} months.` },
    { q: 'Who is it for?', a: 'Property owners in Greece, from one apartment to an agency managing client portfolios. Homes, commercial space, storage and land, on long-term or short-term lets.' },
    { q: 'How does photo scanning work?', a: `Photograph a bill, lease, insurance policy or ENFIA statement. The app reads amount, provider and due date; nothing is saved until you approve. ${SCAN_LIMITS.free} scans a month without a subscription, ${TRIAL_SCANS_PER_MONTH} during the trial, unlimited with a subscription.` },
    { q: 'Does it replace my accountant?', a: 'No, it supports them: you arrive with your figures ready instead of hunting for them in June. The app’s calculations are indicative, not binding.' },
    { q: 'Is my data safe?', a: 'Encrypted connections and per-account isolation in the database. Our AI provider is contractually bound not to train models on your documents. Database and files are hosted in Frankfurt; anything that leaves the EU is listed on our About page.' },
    { q: `What language does ${NOA} speak?`, a: `Greek, in writing or, in Chrome and Safari, by voice. ${NOA} sees your properties, expenses and deadlines and refers legal and accounting questions to a professional. ${AI_DISCLOSURE_EN}` },
    { q: `How many questions can I ask ${NOA}?`, a: `${NOA} is not included in the no-subscription “${name('free')}” plan. From ${aiLimitsFor('solo').perMonth} questions a month (${name('solo')}) to ${aiLimitsFor('office').perMonth} (${name('office')}), renewed on the 1st, with a daily limit from ${aiLimitsFor('solo').perDay} to ${aiLimitsFor('office').perDay}.` },
    { q: 'What happens when the trial ends?', a: w.afterTrialShort },
    { q: 'What happens to my data if I stop?', a: w.lapsedRetentionShort },
    { q: 'Does it work on mobile?', a: 'Yes, on phone, tablet and computer. Add it to your home screen like an app.' },
    { q: 'How quickly can I start?', a: 'Sign-up takes under a minute, with Google or email. Your first property needs a few details, and there is demo data to explore.' },
  ];
}

// Τα μέρη της αρχικής ζουν στο ./landingParts: τα φορτώνει και ο
// LandingCalculator, που τρέχει στον browser και δεν πρέπει να τραβήξει το
// billingWords (αυτό φέρνει μαζί τον κώδικα του εμπόρου, μόνο για τον διακομιστή).
export { PARTS_EN } from './landingParts';
