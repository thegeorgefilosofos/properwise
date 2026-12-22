// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΠΑΚΕΤΑ ΣΤΑ ΑΓΓΛΙΚΑ: ΟΝΟΜΑΤΑ ΚΑΙ ΓΡΑΜΜΕΣ, ΟΧΙ ΤΙΜΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Τιμές, όρια και πλήθη ζουν ΜΟΝΟ στο lib/billing/plans.ts και διαβάζονται
// από εκεί. Εδώ ζει μόνο η διατύπωση. Κάθε λίστα γραμμών έχει το ίδιο μήκος
// και την ίδια σειρά με την ελληνική (lib/i18n/en/plans.test.ts), ώστε η
// γραμμή «σάρωση» να είναι η ίδια θέση και στις δύο γλώσσες.
// ═══════════════════════════════════════════════════════════════════════════
import { PLANS, FREE_SCANS_PER_MONTH, FREE_QUESTIONS_PER_MONTH, type PlanId } from '@/lib/billing/plans';
import { PLAN_FEATURES } from '@/lib/billing/planFeatures';
import type { Locale } from '@/lib/i18n/locale';
import { PLAN_NAMES_EN } from './planNames';

export interface PlanCopy { name: string; tagline: string; features: string[] }

const upTo = (n: number) => `Up to ${n} properties`;

export const PLAN_COPY_EN: Record<PlanId, PlanCopy> = {
  free: {
    name: PLAN_NAMES_EN.free, tagline: 'One property, no subscription',
    features: [
      'E2 ready for your accountant',
      'Lease declaration check',
      'ENFIA and legal reductions',
      'Tenants and rent received',
      'Airbnb and Booking: monthly declarations and the AMA',
      `Scans: ${FREE_SCANS_PER_MONTH} a month`,
      `Noa: ${FREE_QUESTIONS_PER_MONTH} questions a month`,
    ],
  },
  solo: {
    name: PLAN_NAMES_EN.solo, tagline: 'Noa answers in English',
    features: ['Noa, in English', 'More scans a month'],
  },
  owner: {
    name: PLAN_NAMES_EN.owner, tagline: `${upTo(PLANS.owner.propertyCap)}, with Noa`,
    features: [upTo(PLANS.owner.propertyCap), 'Yield comparison by property', 'Bank transactions from CSV', 'Early access to new features'],
  },
  agency: {
    name: PLAN_NAMES_EN.agency, tagline: 'Team, roles and accountability',
    features: [
      upTo(PLANS.agency.propertyCap),
      'Clients and portfolio',
      'Team with roles, no limit',
      'Reports under your brand',
      'Accounting journal',
      'IRR, NPV and DSCR analysis',
    ],
  },
  office: {
    name: PLAN_NAMES_EN.office, tagline: 'For large portfolios',
    features: ['No property limit', 'First in line for new releases', 'Priority email support'],
  },
};

/** Η διατύπωση ενός πακέτου στη γλώσσα της σελίδας. Τα ελληνικά: ό,τι λέει το plans.ts. */
export function planCopy(locale: Locale, id: PlanId): PlanCopy {
  if (locale === 'en') return PLAN_COPY_EN[id];
  const p = PLANS[id];
  return { name: p.name, tagline: p.tagline, features: PLAN_FEATURES[id] };
}
