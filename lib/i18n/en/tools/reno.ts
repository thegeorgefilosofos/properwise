// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΚΠΤΩΣΗ ΦΟΡΟΥ ΑΝΑΚΑΙΝΙΣΗΣ ΣΤΑ ΑΓΓΛΙΚΑ (/en/renovation-tax-credit-calculator)
// ─────────────────────────────────────────────────────────────────────────
// Ο ίδιος υπολογισμός (lib/accounting/renovation39b.ts)· εδώ μόνο λέξεις. Το
// όριο, τα έτη, το μερίδιο υλικών και οι ημερομηνίες έρχονται από εκεί.
// ═══════════════════════════════════════════════════════════════════════════
import {
  RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_MATERIALS_SHARE, RENO_39B_FROM, RENO_39B_TO,
  RENO_39B_KYA, RENO_39B_KYA_BASE, RENO_39B_EXTENSION, RENO_39B_KYA_TO,
} from '@/lib/accounting/renovation39b';
import { fmtFor } from '@/lib/core/format';
import { firstArticleEn, lawsIn, gazetteEn, kyaWithGazetteEn } from '@/lib/i18n/en/guides/cite';

const f = fmtFor('en');
/** «01/01/2024» (η γραφή του μητρώου) → «1 Jan 2024». */
const dmy = (s: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  return m ? f.date(`${m[3]}-${m[2]}-${m[1]}`) : s;
};
export const RENO_FROM_EN = dmy(RENO_39B_FROM);
export const RENO_TO_EN = dmy(RENO_39B_TO);
/** Το RENO_39B_EXTENSION στα αγγλικά, με τους ίδιους αριθμούς. */
export const RENO_EXTENSION_EN = `${firstArticleEn(RENO_39B_EXTENSION)} of ${lawsIn(RENO_39B_EXTENSION)[0]} (${gazetteEn(/\(([^)]*)\)/.exec(RENO_39B_EXTENSION)?.[1] ?? '')})`;
/** Ο αγγλικός δίδυμος του RENO_39B_KYA_NOTE. */
export const RENO_KYA_NOTE_EN = `${RENO_EXTENSION_EN} extended the window to ${RENO_TO_EN}. The law prevails over ${kyaWithGazetteEn(RENO_39B_KYA)}, which still states ${dmy(RENO_39B_KYA_TO)}.`;
const SHARE = `${f.fn(1)}/${f.fn(Math.round(1 / RENO_39B_MATERIALS_SHARE))}`;
const YEARS = f.fn(RENO_39B_YEARS);

export const RENO_EN = {
  costs: 'Costs',
  services: 'Services (labor)',
  servicesHint: 'Fees for tradespeople and contractors, invoiced to the owner’s Greek tax number (AFM) and paid electronically.',
  materials: 'Materials', materialsHint: `Count up to ${SHARE} of the value of the services.`,
  ownership: 'Your ownership share', ownershipHint: 'The cap follows your share. If you own half the property, it is half.',
  capShare: (p: string) => `Cap for a ${p} share`,
  taxes: `Income tax over the ${YEARS} years (optional)`,
  taxYear: (i: number) => `Tax, year ${i}`,
  taxNote: 'Income tax for each year, as shown on the assessment. The credit never exceeds it, and any excess is not refunded.',
  paper: 'Renovation tax credit',
  notGiven: 'not given',
  needServices: 'Enter the amount for services to see the credit.',
  total: 'Total tax credit', perYear: 'Per year', eligible: 'Eligible cost',
  say: (t: string, y: string) => `Tax credit ${t}, ${y} a year for ${YEARS} years.`,
  counted: `Materials counted (up to ${SHARE} of services)`,
  cap: 'Cap, across all years',
  equal: 'Tax credit, equal to the cost',
  shares: `Per year, in ${YEARS} equal shares`,
  byYear: 'The credit each year',
  colYear: 'Year', colTax: 'Tax', colCredit: 'Credit', year: (i: number) => `Year ${i}`,
  noteTax: (applied: string, total: string) => `In years with no tax, the credit is zero. In total, income tax falls by ${applied} out of the ${total} the cost allows.`,
  noteNoTax: 'Each year, the credit does not exceed that year’s tax. With the tax for each year entered, the actual credit appears.',
  window: ` It applies to costs from ${RENO_FROM_EN} to ${RENO_TO_EN}. ${RENO_KYA_NOTE_EN}`,
};

export const RENO_PAGE_EN = {
  title: `Greek renovation tax credit calculator: up to ${f.feWhole(RENO_39B_CAP)}`,
  h1: 'Greek renovation tax credit: how much it cuts income tax',
  description: `Renovation work cuts your Greek income tax by what you spend, up to ${f.feWhole(RENO_39B_CAP)} over ${YEARS} years `
    + `(${f.feWhole(RENO_39B_PER_YEAR)} a year), with materials up to ${SHARE} of services. No sign-up.`,
  lede: `Greek income tax falls by what you spend on renovation services, up to ${f.feWhole(RENO_39B_CAP)} over ${YEARS} years, under Article 39B of the Income Tax Code.`,
  ctaTitle: 'Keep the invoices where you can find them.',
  ctaBody: 'PROPERWISE keeps renovation invoices with the property and reminds you which year’s credit is coming up.',
  /** The answer first (22/12/2026), 40 to 60 words, from the same constants as the calculator. */
  quick: {
    q: 'How much does the Greek renovation tax credit cut my tax?',
    a: `Your Greek income tax falls by the eligible renovation cost, up to ${f.feWhole(RENO_39B_CAP)} in total, in ${YEARS} equal yearly `
     + `shares of up to ${f.feWhole(RENO_39B_PER_YEAR)}. Materials count up to ${SHARE} of the services, and each year’s cut never `
     + `exceeds that year’s tax. It covers costs from ${RENO_FROM_EN} to ${RENO_TO_EN}, paid electronically.`,
  },
  glance: [
    { k: 'Maximum credit', v: f.feWhole(RENO_39B_CAP) },
    { k: 'Per year', v: `up to ${f.feWhole(RENO_39B_PER_YEAR)}` },
    { k: 'Materials', v: `up to ${SHARE} of services` },
    { k: 'Costs until', v: RENO_TO_EN },
  ],
};

export function renoFaqEn() {
  return [
    {
      q: 'How large is the renovation tax credit?',
      a: `The tax cut equals the eligible cost, up to ${f.fe(RENO_39B_CAP)} in total across all years, in ${YEARS} equal annual shares, or up to ${f.fe(RENO_39B_PER_YEAR)} a year.`,
    },
    {
      q: 'What if the tax is lower than the annual share?',
      a: 'Each year’s credit cannot exceed that year’s tax, and any excess is neither refunded nor carried forward. With each year’s tax entered, the calculator shows the credit actually granted.',
    },
    {
      q: 'How much of the materials cost counts?',
      a: `Materials count up to ${SHARE} of the value of the services. Anything above that does not count, however much you bought.`,
    },
    {
      q: 'Which renovation costs qualify for the credit?',
      a: `Costs from ${RENO_FROM_EN} to ${RENO_TO_EN}, invoiced or receipted to the owner’s Greek tax number (AFM), paid electronically, to a provider tax-resident or with a permanent establishment in Greece (${kyaWithGazetteEn(RENO_39B_KYA_BASE)}). Each invoice states your name, your AFM and the property’s number on the E9 return (ATAK). The same cost cannot also be deducted as a business expense. ${RENO_KYA_NOTE_EN}`,
    },
  ];
}
