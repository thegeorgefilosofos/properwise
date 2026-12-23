// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΚΕΙΜΕΝΑ ΤΩΝ ΜΙΚΡΩΝ ΑΓΓΛΙΚΩΝ ΣΕΛΙΔΩΝ: ΤΙΜΕΣ ΚΑΙ ΚΟΜΒΟΣ ΕΡΓΑΛΕΙΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Ο κόμβος δείχνει μόνο υπολογισμούς με αγγλική σελίδα (lib/i18n/en/tools.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { ASSISTANT_NAME_EN as NOA } from '@/lib/i18n/en/noa';
import type { TopicId } from '@/lib/core/topics';

export const PRICING_EN = {
  title: 'Plans and pricing: what each plan includes · PROPERWISE',
  description: `Prices and features for every plan, line by line: properties, questions to ${NOA}, document scanning, form E2 export, accounting journal and portfolio.`,
  crumb: 'Pricing',
  eyebrow: 'Plans',
  h1: 'Pricing',
  lede: 'From a single property to large portfolios.',
  compare: 'Compare all features',
  faq: 'Frequently asked questions',
};

export const TOOLS_HUB_EN = {
  title: 'Property calculators for Greece: tax, ENFIA, mortgage',
  h1: 'Calculators for property owners in Greece: tax, ENFIA, mortgage',
  description: (n: number) => `${n} calculators for owners of property in Greece, no sign-up needed: rental income tax, ENFIA, short-term lets, mortgages, yield and electricity.`,
  crumb: 'Tools',
  lede: 'Every calculation runs on the device, with no sign-up required. They are the same calculations the app uses: indicative, not an official document, and each one cites its sources. Each applies Greek tax law for the year it states.',
  kicker: 'Calculator',
  cta: 'Open the calculator',
  gives: 'You get',
  count: (n: number) => `${n} ${n === 1 ? 'calculator' : 'calculators'}`,
  other: 'Other calculators',
  ledes: {
    enoikia: 'Tax on rental income with the year’s brackets, and what a short-term let leaves you with next to a long-term one.',
    enfia: 'ENFIA, Greece’s annual property tax, for one property, as an indicative amount.',
    agora: 'The mortgage payment and how much an income allows, what rent leaves after costs, and what electricity costs on each tariff.',
  } satisfies Record<TopicId, string>,
};
