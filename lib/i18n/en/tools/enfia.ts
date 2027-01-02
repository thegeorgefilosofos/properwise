// ═══════════════════════════════════════════════════════════════════════════
// Ο ΥΠΟΛΟΓΙΣΤΗΣ ΕΝΦΙΑ ΣΤΑ ΑΓΓΛΙΚΑ (app/ypologismos-enfia, /en/enfia-calculator)
// ─────────────────────────────────────────────────────────────────────────
// Ο ίδιος υπολογισμός (lib/billing/enfia.ts, lib/tools/*)· εδώ μόνο λέξεις.
// Οι ετικέτες ορόφου και παλαιότητας βγαίνουν από τα ΙΔΙΑ κλειδιά και τα ΙΔΙΑ
// όρια ετών του νόμου, ώστε κάθε επιλογή να σημαίνει ακριβώς ό,τι η ελληνική.
// ═══════════════════════════════════════════════════════════════════════════
import { ENFIA_AGE_BANDS, ENFIA_PRE_YEAR, ENFIA_CENTURY_YEARS, ENFIA_REDUCTIONS, enfiaOldBuildingYears, enfiaReductionInForce, enfiaReductionPopulation, enfiaReductionRate, type ENFIA_FLOOR_COEF } from '@/lib/billing/enfia';
import { fmtFor } from '@/lib/core/format';

type FloorKey = keyof typeof ENFIA_FLOOR_COEF;

export const ENFIA_FLOOR_EN: Record<FloorKey, string> = {
  basement: 'Basement',
  ground: 'Ground floor',
  first: '1st floor',
  second: '2nd floor',
  third: '3rd floor',
  fourth: '4th floor',
  fifth: '5th floor',
  fifth_plus: '6th floor or higher',
  house: 'Detached house',
};

/** Η σύντομη ετικέτα δίπλα στο κλειδί «Floor» του χαρτιού (#398): «Floor 3rd», όχι «Floor 3rd floor». */
export const ENFIA_FLOOR_SHORT_EN: Record<FloorKey, string> = {
  basement: 'Basement',
  ground: 'Ground',
  first: '1st',
  second: '2nd',
  third: '3rd',
  fourth: '4th',
  fifth: '5th',
  fifth_plus: '6th or higher',
  house: 'Detached house',
};

/** Οι ζώνες παλαιότητας στα αγγλικά, από τα ίδια όρια του ENFIA_AGE_BANDS. */
export function enfiaAgeChoicesEn(taxYear: number): { key: string; label: string }[] {
  const yrs = enfiaOldBuildingYears(taxYear);
  const out: { key: string; label: string }[] = [];
  let prev = -1;
  for (const b of ENFIA_AGE_BANDS) {
    let label: string;
    if (b.key === 'pre1930') {
      const p = yrs.pre1930;
      if (!p) continue;
      label = `Built before ${ENFIA_PRE_YEAR} (${p.from === p.to ? p.to : `${p.from} to ${p.to}`})`;
    } else if (b.key === 'over100') {
      label = `Over ${ENFIA_CENTURY_YEARS} years old (up to ${yrs.over100.to})`;
    } else if (b.maxYears === Infinity) {
      label = `${prev + 1} years or more`;
    } else if (prev < 0) {
      label = `Up to ${b.maxYears} years`;
    } else {
      label = `${prev + 1}–${b.maxYears} years`;
    }
    if (typeof b.maxYears === 'number' && Number.isFinite(b.maxYears)) prev = b.maxYears;
    out.push({ key: b.key, label });
  }
  return out;
}

export const ENFIA_EN = {
  eyebrow: 'Calculator',
  sqm: 'Floor area', sqmUnit: 'm²',
  zone: 'Zone price', zoneUnit: '€/m²',
  zoneHint: ['On the deed, on form E9 or on the ', 'map of objective values', '.'] as const,
  floor: 'Floor',
  age: 'Building age',
  ageHint: `Years count from the most recent building permit (without a permit, from construction); “before ${ENFIA_PRE_YEAR}” depends on the year the building was erected.`,
  share: 'Ownership share', shareHint: 'For a jointly owned property.',
  aux: 'Ancillary spaces', auxHint: 'Storage room or parking space. Optional.',
  clamp: (pct: string) => `The ownership share is between 1% and 100%; calculated with ${pct}.`,
  paper: (year: number) => `ENFIA estimate ${year}`,
  empty: 'Enter the floor area and zone price to see the estimate.',
  annual: 'ENFIA per year',
  dock: 'Breakdown',
  perMonth: 'Per month',
  nextDue: (date: string) => `Next installment, due ${date}`,
  perInstalment: (n: number) => `Per installment, ${n} installments`,
  sayMonthly: (a: string, m: string) => `ENFIA ${a} a year, ${m} a month.`,
  sayInstalments: (a: string, n: number, i: string) => `ENFIA ${a} a year, in ${n} installments of ${i}.`,
  notDue: (cap: string) => `To pay: up to ${cap} isn’t collected`,
  sayNotDue: (a: string) => `ENFIA ${a} a year, nothing to pay.`,
  sayOnce: (a: string) => `ENFIA ${a} a year, paid at once.`,
  value: 'Taxable value (estimate)', valueStated: 'Taxable value, from the assessment',
  more: 'Do you have the assessment notice?', stated: 'Property value',
  statedHint: 'Enter the value the assessment gives for the whole property. Without it, we work it out from what you entered.',
  yourShare: (pct: string) => `Ownership share (${pct})`,
  zoneTax: 'Base zone tax',
  floorCoef: 'Floor coefficient',
  ageCoef: 'Age coefficient',
  facadeCoef: 'Frontage coefficient (one)',
  basic: 'Main building tax',
  auxRow: (c: string) => `Ancillary spaces (coefficient ${c}, no floor coefficient)`,
  extra: (t: string) => `Additional tax (value above ${t})`,
  surcharge: (t: string) => `Surcharge (property above ${t})`,
  reduction: (pct: string, b: string | null) => `Automatic reduction ${pct}${b ? ` (property up to ${b})` : ''}`,
  notIncludedLead: 'What it doesn’t include.',
  notIncluded: (relief: string | null) =>
    `The estimate covers one building and assumes total real estate equals that building. With other properties, plots or storage units, the reduction and the surcharge change, so the amount on the assessment will differ. It does not include the legal reductions and exemptions that depend on criteria (low income, families with three or more children, disability), the reduction for an insured home${relief ? `, ${relief}` : ''}, or special features such as a second frontage, a commercial street or surplus land. The value is worked out for one frontage on a residential street, and a detached house counts as ground floor. Eligibility for a reduction or exemption is confirmed by an accountant.`,
  estimate: 'It is an estimate to give you the order of magnitude, not tax advice.',
  caption: (n: number, year: number) => n === 1 ? `The ${year} installment` : `The ${n} installments of ${year}`,
  upcoming: 'Upcoming installments',
  colNo: 'Installment', colDue: 'Due', colAmount: 'Amount',
  next: 'next', past: 'past due',
  onlyNext: 'Upcoming only', all: (n: number) => `All ${n} installments`,
  schedule: (max: number, min: string, year: number, confirmed: boolean) =>
    `ENFIA is paid at once or in up to ${max} monthly installments, the last one at the latest in February of the following year, as the law provides. Each installment must be at least ${min}, so for a small amount there are fewer installments. The exact dates are on the assessment; ${confirmed ? `for ${year} they are those in the table, the last working day of each month.` : `for ${year} they have not been announced, and the table shows the last working day of each month, as in recent years.`} The last installment takes the rounding difference, so the installments add up exactly to the annual amount.`,
};

/** Η μείωση των μικρών οικισμών (lib/tools/enfiaRelief.ts), στα αγγλικά. Ιδια πηγή, ίδιοι αριθμοί. */
export function smallSettlementReliefEn(year: number): string | null {
  const rd = ENFIA_REDUCTIONS.find(r => r.key === 'small_settlement_2026');
  if (!rd || !enfiaReductionInForce('small_settlement_2026', year)) return null;
  const num = fmtFor('en');
  const rate = enfiaReductionRate('small_settlement_2026', year);
  const population = enfiaReductionPopulation('small_settlement_2026', year);
  const pop = population ? ` of up to ${num.fn(population.base)} residents (up to ${num.fn(population.border)} in border areas)` : '';
  const cap = rd.maxHomeValue != null ? ` worth up to ${num.feWhole(rd.maxHomeValue)}` : '';
  const what = rate >= 100 ? 'the full exemption' : `the ${num.fn(rate)}% reduction`;
  return `${what} for ${year} on a main home${cap} in a settlement${pop}, outside the Attica Region (except the Islands regional unit)`;
}

// ── Η σελίδα (app/en/enfia-calculator) ─────────────────────────────────────
export const ENFIA_PAGE_EN = {
  title: (year: number) => `ENFIA calculator ${year}: what you pay on a property in Greece`,
  h1: (year: number) => `ENFIA ${year}: Greek property tax, estimated per property`,
  description: 'Estimate ENFIA, Greece’s annual property tax, from floor area, zone price, floor and building age, with every step of the calculation. No sign-up.',
  lede: 'ENFIA is Greece’s annual tax on real estate. It depends on the floor area, the zone price, the floor and the age of the building.',
  ctaTitle: 'A reminder before every installment',
  ctaBody: 'What you entered here carries over to the first property in your account, and every installment comes as a reminder before it falls due.',
  officialOver: 'The official amount', officialTitle: 'Where do you find the ENFIA you actually owe?',
  official: ['It is on the assessment notice from AADE, the Greek tax authority. Sign in to ', ' with TAXISnet credentials and go to '] as const,
  officialEnd: '. There you find the assessment, the installments and the payment ID, the code that tells the bank which tax you are paying.',
  /** Τα ελληνικά βήματα τα δίνει το AADE_DESTINATIONS.enfia (lib/tax/aade.ts), όπως φαίνονται στην οθόνη. Εδώ τι σημαίνουν. */
  officialSteps: ' (Applications, Popular applications, Form E9 and ENFIA)',
  zoneOver: 'Zone price', zoneTitle: 'How do you find the zone price of your property?',
  zoneBody: ['The Ministry of Finance sets one price per square meter for each zone. Search for your area below or enter the address on the ', 'official map', '. The guide ', 'Zone price and objective value in Greece', ' explains what the price means.'] as const,
  zoneOpen: 'Search the zone price by area', zoneUse: 'Use it in the calculation',
  guideOver: 'The full guide', guideTitle: 'Where each coefficient comes from',
  guideBody: ['The guide ', 'How ENFIA is calculated', ' explains each coefficient with examples in euros. The ', 'tax deadlines for property owners', ' show which installment is due this month.'] as const,
  nextOver: 'After ENFIA', nextTitle: 'The tax on rent is worked out separately',
  nextBody: ['ENFIA is a tax on owning property. It is not deducted from rental income, so you pay both. For a property you let, use the ', 'rental income tax calculator',
    '. For holiday lets, compare ', 'short-term and long-term rental', '. To see whether the property is worth what it costs, the ', 'net yield calculator', ' puts the tax, ENFIA and the expenses on one page.'] as const,
  buyBody: ['If you are buying with a loan, the ', 'mortgage calculator', ' shows the monthly payment, the interest and how much your income allows you to borrow. The ', 'purchase costs calculator',
    ' shows the transfer tax and the cash you need on top of the loan.'] as const,
};

export function enfiaFaqEn(year: number, f: {
  surcharge: string; ageNew: { max: number; coef: string }; age26: { from: number; coef: string };
  pre: { year: number; coef: string }; over: { years: number; coef: string; to: number };
  lowIncome: string; insurance: string; insuranceOver: { pct: string; above: string }; small: string | null;
}) {
  return [
    {
      q: 'How is ENFIA calculated?',
      a: 'The main building tax is the floor area times the base tax of the zone, times the floor, age and frontage coefficients, times the ownership share. On top of that come the automatic reduction, which depends on the total taxable value of the real estate, and the surcharge, if that value exceeds '
        + `${f.surcharge}. The taxable value is the floor area times the zone price, adjusted for the floor, the size and the age of the building (Article 6 of the Property Tax Code).`,
    },
    {
      q: 'Where is the zone price shown?',
      a: 'On the property deed, on form E9 (the Greek real estate register) or on the AADE map of objective values. It is the price in euros per square meter set for the property’s area.',
    },
    {
      q: 'Why do newer buildings pay more?',
      a: `The age coefficient falls as the years pass: a building up to ${f.ageNew.max} years old has a coefficient of ${f.ageNew.coef}, while one ${f.age26.from} years or older has ${f.age26.coef}. `
        + `For old buildings the law has two more: ${f.pre.coef} for those erected before ${f.pre.year} and ${f.over.coef} for those over ${f.over.years} years old. `
        + `Years count from the most recent building permit or, without a permit, from the year of construction (for ENFIA ${year}, over ${f.over.years} years means up to ${f.over.to}). `
        + `“Before ${f.pre.year}” depends on the year the building was erected, even if there is a newer permit.`,
    },
    {
      q: 'Who is exempt from ENFIA or pays less?',
      a: `Within income and property limits: nothing to pay for families with three or more children and for people with a disability of 80% or more, and ${f.lowIncome} off the whole family’s ENFIA for low incomes. Both require tax residence in Greece. `
        + `An insured home gets ${f.insurance} off (${f.insuranceOver.pct} for a value above ${f.insuranceOver.above}). `
        + (f.small ? `${f.small.charAt(0).toUpperCase()}${f.small.slice(1)} also applies. ` : '')
        + 'The calculator does not apply them, because they depend on details not entered here. Eligibility for any of these legal reductions or exemptions is confirmed by an accountant.',
    },
    {
      q: 'Is this exactly the assessed amount?',
      a: 'No. It is an estimate for one building and assumes total real estate is only that building. With other properties, plots or storage units, both the reduction and the surcharge change. The official amount comes from the AADE assessment.',
    },
  ];
}
