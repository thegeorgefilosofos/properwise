// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΘΑΡΗ ΑΠΟΔΟΣΗ ΣΤΑ ΑΓΓΛΙΚΑ (/en/rental-yield-calculator)
// ─────────────────────────────────────────────────────────────────────────
// Ο ίδιος υπολογισμός (lib/tools/apodosi.ts)· εδώ μόνο λέξεις.
// ═══════════════════════════════════════════════════════════════════════════

export const YIELD_EN = {
  property: 'The property', costs: 'What it costs you',
  value: 'Property value', monthly: 'Monthly rent', months: 'Months rented', monthsUnit: 'months',
  clamp: (max: number) => `Up to ${max} months; calculated with ${max}.`,
  enfia: 'ENFIA per year', enfiaHint: 'Greece’s annual property tax. Due even when the property is empty.', enfiaLink: 'Calculate it',
  expenses: 'Expenses per year', expensesHint: 'Maintenance, insurance, building charges you pay yourself.',
  other: 'Other rent per year', otherHint: 'Gross, from other properties. It pushes this one into a higher bracket.',
  afterTax: 'Yield after tax', net: 'Net yield', gross: 'Gross yield', grossShort: 'Gross',
  keep: 'Net', tax: 'Tax', enfiaShort: 'ENFIA', expensesShort: 'Expenses',
  noCosts: 'No ENFIA or expenses entered, so the yield deducts tax only. Fill in both to see the net yield.',
  needValue: 'Yield needs a value. Enter what the property is worth, or what you would pay for it, and the rest follows.',
  split: (parts: string) => `Where the rent goes: ${parts}.`,
  paper: (name: string) => (name ? `Net yield · ${name}` : 'Net rental yield'),
  pValue: 'Value', pMonths: 'Months', pOther: 'Other rent',
  notEntered: 'not entered',
  annual: 'Annual rent', incomeTax: 'Income tax', keepYear: 'Net per year',
  perMonth: 'Net per month', payback: 'Payback years', needs: 'Needs a value', never: 'Never pays back',
  marginal: 'Marginal rate',
  printName: 'Name for the printout', printPh: 'e.g. Downtown apartment, 3rd floor',
  notLead: 'What it includes and what it doesn’t.',
  not: (year: number, scale: string, deduction: string, from: string) =>
    `Tax uses the ${year} rental income brackets (${scale}) and the ${deduction} standard deduction, which from ${from} requires rent to be paid through a bank (Law 5222/2025); here, payment through a bank is assumed. It does not include changes in value, a loan and interest, buying or selling costs, renovation, unpaid rent, short-term rentals, companies or income other than rent.`,
};

export const YIELD_PAGE_EN = {
  title: (year: number) => `Net rental yield calculator ${year}: after Greek tax and ENFIA`,
  h1: 'Net rental yield: what a Greek property really earns',
  description: 'Gross and net rental yield on a property in Greece, after income tax at your own bracket, ENFIA and running costs. With the breakdown. No sign-up.',
  lede: 'Gross yield is the rent over the value. Net yield is what is left after tax, ENFIA (Greece’s annual property tax) and expenses.',
  nextOver: 'What comes next', nextTitle: 'The two amounts the calculation needs',
  ctaTitle: 'The yield with your actual expenses',
  ctaBody: 'The rent you entered carries over to the first property in your account, and every expense you record changes the yield.',
};

export function yieldFaqEn(x: {
  deduction: string; scale: string; year: number;
  /** Το ίδιο παράδειγμα με τη σύντομη απάντηση: μόνο του και πάνω σε άλλα ενοίκια. */
  ex: { rent: string; alone: string; other: string; onTop: string; diff: string };
}) {
  return [
    {
      q: 'What is the difference between gross and net yield?',
      a: 'Gross yield is the annual rent divided by the property’s value. Net yield subtracts income tax, ENFIA and running costs first. The gap between the two is often larger than owners expect.',
    },
    {
      q: 'How is the tax calculated?',
      a: `With the ${x.year} rental income brackets (${x.scale}) on the rent minus the ${x.deduction} standard deduction. If you have other rental income, enter it: it pushes this property’s rent into a higher bracket.`,
    },
    {
      q: 'Why does other rent matter?',
      a: 'Greek rental income is taxed on the owner’s total from all properties. Rent from another property fills the lower brackets first, so the rent from this one is taxed at a higher rate. '
        + `A flat with ${x.ex.rent} of rent a year costs ${x.ex.alone} in tax if it is the only one and ${x.ex.onTop} if ${x.ex.other} is already declared from others. Same flat, a difference of ${x.ex.diff} a year.`,
    },
    {
      q: 'Which property value should I enter?',
      a: 'What the property is worth today, or what you would pay for it. Not the objective value used for ENFIA, which is usually lower than the market price.',
    },
    {
      q: 'Which expenses are taken off for net yield?',
      a: `Maintenance and repairs, insurance, the building charges that fall on the owner and any management fee. Use what you actually spend. The ${x.deduction} standard deduction only lowers the tax and is not an estimate of your real costs. The calculator already applies it.`,
    },
    {
      q: 'Does it include a rise in the property’s value?',
      a: 'No. It covers only the cash the property brings in over the year. A change in value is not income until the property is sold, and nobody can predict it. The calculator leaves it out.',
    },
    {
      q: 'Where do I find the ENFIA for the property?',
      a: 'On the ENFIA assessment issued by AADE, the tax authority. If you do not have it to hand, the ENFIA calculator estimates it from the floor area and the zone price.',
    },
    {
      q: 'Does the calculation work for short-term rentals?',
      a: 'No. A short-term rental has a resilience fee per night, a platform fee that an individual cannot deduct, running costs for every stay and its own limits before it counts as a business. The short-term or long-term calculator compares the two.',
    },
  ];
}
