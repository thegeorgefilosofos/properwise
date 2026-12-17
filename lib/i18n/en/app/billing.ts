// ═══════════════════════════════════════════════════════════════════════════
// ΠΑΚΕΤΑ ΚΑΙ ΤΙΜΟΛΟΓΗΣΗ ΣΤΑ ΑΓΓΛΙΚΑ (PlanComparison.tsx, Billing.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Ονόματα και περιγραφές πακέτων από το PLAN_COPY_EN, τιμές μόνο από τον
// κώδικα (PLANS). Η κάρτα της συνδρομής και η υπαναχώρηση μένουν ελληνικές:
// χρέωση, ανανέωση, κάρτα, δοκιμή και επιστροφή χρημάτων γράφονται μόνο στο
// lib/legal/billingWords.ts. Η οθόνη τις δείχνει με lang="el" και το λέει.
// ═══════════════════════════════════════════════════════════════════════════

import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { ASSISTANT_NAME_EN } from '@/lib/i18n/en/noa';
import { APP_FMT } from '@/lib/i18n/en/app/format';
import type { PlanId } from '@/lib/billing/plans';
import type { VatDecision } from '@/lib/billing/invoicing';

const REGION = (() => {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; }
})();

export const BILLING_EN = {
  billingGreek: 'Your subscription, charges and renewal are shown in Greek. The terms are in English.',
  withdrawalGreek: 'The right of withdrawal is shown in Greek. The withdrawal page is in English.',
  noa: ASSISTANT_NAME_EN,
  loading: 'Loading',
  planName: (id: PlanId) => PLAN_COPY_EN[id].name,
  planTagline: (id: PlanId) => PLAN_COPY_EN[id].tagline,
  /** Το όνομα της χώρας στα αγγλικά, από τον κωδικό της. */
  country: (code: string, fallback: string) => REGION?.of(code) ?? fallback,
  /** Το καθεστώς ΦΠΑ (vatTreatmentLabel), με τον συντελεστή από τον κώδικα. */
  vat: (v: VatDecision): string => {
    switch (v.treatment) {
      case 'domestic': return `Greek VAT ${APP_FMT.fpRate(v.ratePct)}`;
      case 'oss_b2c': return `${v.country} VAT ${APP_FMT.fpRate(v.ratePct)} (OSS)`;
      case 'reverse_charge': return 'Reverse charge, no VAT';
      case 'outside_eu': return 'Outside the scope of EU VAT';
    }
  },
  // ── PlanComparison.tsx ──
  planComparison: 'Plan comparison',
  billingCycle: 'Billing cycle',
  monthly: 'Monthly',
  annual: 'Annual',
  allPlansHereInclude: 'All plans here include ',
  the: 'The “',
  planHasTheTax: (n: number) => `” plan has the tax tools and ${n} questions a month.`,
  choose: 'Choose',
  upgrade: 'Upgrade',
  change: 'Change',
  yourPlan: 'Your plan',
  recommended: 'Recommended',
  aMonth: 'a month',
  year: '/year',
  monthsLess: (n: string | number) => `${n} months less`,
  properties: ' properties, ',
  eachAMonth: ' each a month.',
  includesProperties: (n: number) => (n === 1 ? 'Includes the first property' : `Includes ${n} properties`),
  perExtraProperty: ' per extra property',
  forProperties: (n: number) => (n === 1 ? 'for 1 property' : `for ${n} properties`),
  upToProperties: (n: number) => `Up to ${n} properties`,
  noPropertyLimit: 'No property limit',
  allTheFeaturesLine: 'All the features, line by line.',
  whatEachPlanIncludes: 'What each plan includes',
  // ── Billing.tsx ──
  notSavedTryAgain: 'Not saved. Try again.',
  taxRegistry: 'Tax registry',
  invoiceDetails: 'Invoice details',
  youGiveTheDetails: 'You give the details for the receipt or invoice at checkout, when you pay. Here we keep only what shows your VAT status and fills in the owner details for a new property.',
  preFilledFromYour: ' Pre-filled from your property.',
  documentType: 'Document type',
  receiptIndividual: 'Receipt (individual)',
  invoiceBusiness: 'Invoice (business)',
  country2: 'Country',
  fullName: 'Full name',
  firstAndLastName: 'First and last name',
  theNameCanChange: (p0: string | number, p1: string | number) => `The name can change once a month. Again in ${p0} ${p1}.`,
  companyName: 'Company name',
  exampleLtd: 'Example Ltd',
  taxNumberAfm: 'Tax number (AFM)',
  registryNumber: 'Registry number',
  phone: 'Phone',
  saving: 'Saving…',
  saved: 'Saved',
  saveDetails: 'Save details',
  vatStatus: 'VAT status',
  aValidEuVat: '. A valid EU VAT number (VIES) is needed.',
};

export type BillingEn = typeof BILLING_EN;
