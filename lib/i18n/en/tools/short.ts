// ═══════════════════════════════════════════════════════════════════════════
// ΒΡΑΧΥΧΡΟΝΙΑ Ή ΜΑΚΡΟΧΡΟΝΙΑ ΣΤΑ ΑΓΓΛΙΚΑ (/en/short-term-vs-long-term-rental)
// ─────────────────────────────────────────────────────────────────────────
// Ο ίδιος υπολογισμός (lib/tools/shortVsLong.ts)· εδώ μόνο λέξεις. Ο αριθμός
// ακινήτων, η τεκμαρτή έκπτωση και το τέλος παρεπιδημούντων έρχονται από τις
// σταθερές του lib/billing. Οσα η ελληνική σελίδα γράφει με το χέρι (ΦΠΑ, όριο
// τετραγωνικών) εδώ λέγονται χωρίς αριθμό.
// ═══════════════════════════════════════════════════════════════════════════
import { VACANT_TERMS, VACANT_WINDOW } from '@/lib/accounting/updates2026';
import { STR_INDIVIDUAL_MAX_PROPERTIES, MUNICIPAL_ACCOM_TAX_RATE, CLIMATE_LEVY_FROM_2025 } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { fmtFor } from '@/lib/core/format';

const f = fmtFor('en');
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five'];
const word = (n: number) => WORD[n] ?? f.fn(n);

export const SHORT_EN = {
  rent: 'Monthly rent', night: 'Nightly rate', occ: 'Occupancy', fee: 'Platform fee',
  cleaning: 'Cleaning', perNight: '€/night', fixed: 'Fixed costs', perMonth: '€/month', sqm: 'Floor area', sqmUnit: 'm²',
  type: 'Property type', types: { flat: 'Apartment', house: 'Detached house' } as Record<string, string>,
  season: 'When it fills', even: 'All year', high: 'Mostly in summer',
  seasonHigh: (nights: number, levy: string) =>
    `Bookings fall first in the seven months of the high season, up to ${nights} nights, when the fee is ${levy} per night. This changes what guests pay, not what you keep.`,
  seasonEven: (high: string, low: string) =>
    `Bookings are spread evenly across the twelve months. The fee is ${high} per night from April to October and ${low} in the other months.`,
  hint: 'The nightly rate excludes the climate crisis resilience fee, which guests pay and the host passes on to the state. Use the average achieved over the year, not the peak rate. Fixed costs are electricity, water and internet, which a long-term tenant pays.',
  clampOcc: 'Occupancy goes up to 100%; calculated with 100%.',
  clampFee: 'The platform fee goes up to 100%; calculated with 100%.',
  paper: 'Short-term vs long-term rental',
  pNight: 'Nightly rate', pProperty: 'Property', pCleaning: (x: string) => `${x} per night, on average`,
  pFixed: (x: string) => `${x} per month`,
  gapEven: 'Difference per year',
  gapFor: (short: boolean) => `In favor of ${short ? 'short-term' : 'long-term'}, per year`,
  longNet: 'Long-term, net', shortNet: 'Short-term, net',
  sayEven: 'Both options leave you with essentially the same.',
  say: (short: boolean, gap: string, long: string, shortNet: string) =>
    `${short ? 'Short-term' : 'Long-term'} leaves you ${gap} more per year. Long-term ${long}, short-term ${shortNet} net.`,
  breakEven: 'Break-even occupancy',
  never: 'With these figures, short-term does not catch up with long-term even at full occupancy.',
  first: 'Short-term comes out ahead from the very first booking.',
  from: ['From ', ' occupancy and up, short-term leaves you more, which means from ', ' nights a year.'] as const,
  money: 'Where the money goes, per year',
  category: 'Category', long: 'Long-term', longShort: 'Long', short: 'Short-term', shortShort: 'Short',
  lines: {
    gross: 'Takings', levy: 'Resilience fee', tax: 'Income tax', platform: 'Platform fee',
    running: 'Cleaning and fixed costs', net: 'Net',
  },
  na: 'n/a',
  moneyNote: 'For short-term, takings include the resilience fee that guests pay and you pass on, which is why it is deducted on the next line.',
  miss: 'If occupancy differs',
  colOcc: 'Occupancy', colNet: 'Net', colNetSr: ' short-term', colDiff: 'Difference', colDiffSr: ' versus long-term',
  yours: 'yours', nights: (n: string) => `${n} nights`,
  notLead: 'What it assumes and what it doesn’t.',
  not: (firstLevyYear: number, flatHigh: string, flatLow: string, houseHigh: string, houseLow: string) =>
    `It assumes an individual with up to ${word(STR_INDIVIDUAL_MAX_PROPERTIES)} properties who provides no services beyond bed linen: a ${f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)} standard deduction and no municipal visitor fee, as AADE’s short-term rental FAQ states. The law itself does not state this exemption explicitly. `
    + `From ${word(STR_INDIVIDUAL_MAX_PROPERTIES + 1)} properties and up, the activity becomes a business: different brackets, no deduction, plus the ${f.fpRate(MUNICIPAL_ACCOM_TAX_RATE * 100)} municipal visitor fee, VAT and business bookkeeping. `
    + `The climate crisis resilience fee uses the amounts in force from ${firstLevyYear}: ${flatHigh} and ${flatLow} per night for apartments, ${houseHigh} and ${houseLow} for large detached houses, with the high season from April to October (Article 44 of Law 5177/2025). `
    + 'Not included: ENFIA, insurance, furniture and equipment, gaps for renovation, the owner’s time.',
  amaOver: 'Before deciding',
  amaTitle: 'Short-term rentals: AMA “red zones” and non-transferable registration',
  amaBody: 'New registrations in the short-term rental property registry (AMA, the registration number every short-term rental in Greece needs) are suspended in central Athens and in central Thessaloniki for a set period. Inside the suspended zones, a property sold or given away (a transfer between living persons) is removed from the registry and cannot be registered again for as long as the suspension lasts. Inheritance is not affected. Check the zone before you invest.',
  amaSource: 'Source (Greek)',
};

export const SHORT_PAGE_EN = {
  title: 'Short-term vs long-term rental in Greece: which pays more',
  h1: 'Short-term or long-term rental: which leaves you more in Greece',
  description: 'Short-term let or long-term lease in Greece? Compare what each leaves after income tax, the resilience fee and platform fees, and the break-even.',
  lede: 'What each option leaves you with after Greek tax, the climate crisis resilience fee, the platform fee and running costs, and the occupancy at which short-term starts to pay.',
  guideOver: 'The guide', guideTitle: 'The fee and the tax on short-term rentals',
  nextOver: 'What comes next', nextTitle: 'Income tax and ENFIA are worked out separately',
  ctaTitle: 'Whichever you choose, the costs need keeping in order.',
  ctaBody: 'The monthly rent you entered carries over to the first property in your account, and the figures for form E2 (the Greek schedule of property income) are prepared for the accountant.',
};

/** `freeze`: πού και ως πότε ισχύει η αναστολή (lib/i18n/en/guides/strRules.ts), από τη σελίδα ώστε να μη φτάνει στον πελάτη. */
export function shortFaqEn(rules: { freeze: string; dayCap: { days: number; islandDays: number; islandPopulation: number }; vat: string }) {
  const x = {
    deduction: f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100),
    levyHigh: f.feWhole(CLIMATE_LEVY_FROM_2025.small.high), levyLow: f.feWhole(CLIMATE_LEVY_FROM_2025.small.low),
    vacantUntil: f.date(VACANT_WINDOW.split('–')[1].split('/').reverse().join('-')),
  };
  return [
    {
      q: 'How is short-term rental income taxed in Greece?',
      a: `For an individual with up to ${word(STR_INDIVIDUAL_MAX_PROPERTIES)} properties and no services beyond bed linen, the same way as long-term rent: the rental income brackets of Law 5246/2025 with the ${x.deduction} standard deduction. From ${word(STR_INDIVIDUAL_MAX_PROPERTIES + 1)} properties, it is a business.`,
    },
    {
      q: 'What is the climate crisis resilience fee?',
      a: `A fee per night that guests pay and you pass on to the state. For apartments it is ${x.levyHigh} per night from April to October and ${x.levyLow} in the other months. Larger detached houses pay more. It is not your income and does not reduce what you keep. It does raise what the guest pays, and with it how your price compares with others.`,
    },
    {
      q: 'What is break-even occupancy?',
      a: 'The share of nights a year the property must be booked for short-term to leave you as much as a long-term lease, after all costs. Below it, a long-term lease leaves more.',
    },
    {
      q: 'Can I deduct the platform fee?',
      a: `Not as an individual who declares the income as rent. Tax is worked out on the gross amount minus the ${x.deduction} standard deduction, whatever the platform kept. You pay tax on money you never received, so the platform fee counts twice in the comparison.`,
    },
    {
      q: 'Why is the result different from price times 365?',
      a: 'Because that sum leaves out five things: occupancy, the resilience fee, the platform fee, running costs (cleaning, supplies, electricity, water, internet) and the move into a higher tax bracket. In a long-term lease the tenant pays the running costs.',
    },
    {
      q: 'Is there a limit on days per year?',
      a: `Not in general. A short-term rental is a let of up to 59 days with no services beyond bed linen. That limit applies to each let on its own, not to the year. The law allows ministries to set a yearly limit of ${rules.dayCap.days} days in specific areas, or ${rules.dayCap.islandDays} on islands with fewer than ${f.fn(rules.dayCap.islandPopulation)} residents (Article 111(8) of Law 4446/2016).`,
    },
    {
      q: 'What do I gain by switching from short-term to long-term?',
      a: `Tax-free rent for ${VACANT_TERMS.months} months, if the home is up to ${VACANT_TERMS.maxSqm} m², was let only short-term the year before and the new lease is for at least ${VACANT_TERMS.minLeaseYears} years. The lease must be signed by ${x.vacantUntil} and the past short-term lets must have been declared. Going back to short-term ends the exemption (Article 72(91) of the Income Tax Code, Article 13 of Law 5355/2026).`,
    },
    {
      q: `What changes from ${word(STR_INDIVIDUAL_MAX_PROPERTIES + 1)} properties?`,
      a: `The whole regime, not only the rate. With ${word(STR_INDIVIDUAL_MAX_PROPERTIES + 1)} or more properties on short-term let, an individual has to register a business. The income is taxed on the business brackets instead of the rental ones and the ${x.deduction} standard deduction is lost. The municipal visitor fee of ${f.fpRate(MUNICIPAL_ACCOM_TAX_RATE * 100)} is owed, VAT of ${rules.vat} is charged on the rent and on that fee, and accounting books are kept. This calculator covers an individual with up to ${word(STR_INDIVIDUAL_MAX_PROPERTIES)} properties. According to AADE’s FAQ, an individual with up to ${word(STR_INDIVIDUAL_MAX_PROPERTIES)} and no registered business does not owe the visitor fee. The law itself does not state this exemption.`,
    },
    {
      q: 'Is short-term letting allowed everywhere?',
      a: `No. Every short-term rental needs a number (AMA) from the registry kept by AADE, the tax authority. ${rules.freeze} Check the zone before you decide.`,
    },
  ];
}
