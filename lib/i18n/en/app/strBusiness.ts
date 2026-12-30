// Τα αγγλικά του lib/facts/strBusiness.ts, κοινά για όσα λεξικά της εφαρμογής τα
// δείχνουν. Χωριστό αρχείο, ώστε ο Ελληνας χρήστης να μην τα κατεβάζει.
import { STR_BUSINESS_FROM } from '@/lib/facts/strBusiness';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { APP_FMT as f } from './format';

const BEFORE = 'Before income tax';

interface WhyOpts { company?: boolean; longTax?: boolean }
const why = (o: WhyOpts = {}) =>
  `${o.company ? 'When a company is the landlord, short-term rental income is business income.' : `With ${STR_BUSINESS_FROM} or more short-term rentals, their income is business income.`} Tax applies to profit after expenses, without the ${f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)} deduction. We don’t calculate it here.${o.longTax ? ' The tax shown is only for the long-term rent.' : ''}`;

export const STR_BUSINESS_EN = {
  before: BEFORE,
  omitted: 'Not calculated',
  tax: (year: number) => `Income tax ${year}`,
  short: `From ${STR_BUSINESS_FROM} short-term rentals up, business tax applies`,
  net: 'Net before income tax',
  left: 'Left for you before income tax',
  netYear: (year: number) => `Net before income tax ${year}, full-year estimate`,
  netCash: 'Cash balance before income tax',
  longTax: 'Tax on long-term rent',
  why,
  note: (o: WhyOpts = {}) => `${BEFORE}. ${why(o)}`,
  mixed: 'Short-term rentals are shown before income tax, so they don’t compare with the others.',
};
