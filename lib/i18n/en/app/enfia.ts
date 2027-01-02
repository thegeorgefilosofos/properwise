// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΙΝΑΚΕΣ ΤΟΥ ΕΝΦΙΑ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 6)
// ─────────────────────────────────────────────────────────────────────────
// Το EnfiaPanel: από πού βγαίνει το ποσό, ο υπολογισμός, οι μειώσεις, το
// σύνολο του εκκαθαριστικού. Οροι από το docs/i18n/GLOSSARY-EN.md §4.1.
// Τα ονόματα των μειώσεων έρχονται από το lib/billing/enfia.ts
// (προστατευμένο) και μένουν ελληνικά, σημειωμένα `lang="el"`. Ποσά, όρια
// και πλήθος δόσεων από τις σταθερές τους.
// ═══════════════════════════════════════════════════════════════════════════
import { APP_FMT } from '@/lib/i18n/en/app/format';

const f = APP_FMT;
const inst = (n: number) => `${f.fn(n)} ${n === 1 ? 'installment' : 'installments'}`;
const DONT_KNOW = 'I don’t know';

export const ENFIA_EN = {
  /** Ο ΕΝΦΙΑ της χρονιάς από μία δόση (EnfiaFromInstalment.tsx). */
  fromOne: { amount: 'One installment', count: 'How many', year: 'Whole year' },
  dontKnow: DONT_KNOW,
  /** Η ζώνη από την τιμή της επιλογής («751_1500», «over_5000»): οι αριθμοί από τον κώδικα. */
  zoneLabel: (v: string) => {
    const m = /^(\d+)_(\d+)$/.exec(v), o = /^over_(\d+)$/.exec(v);
    if (m) return Number(m[1]) === 0 ? `Up to ${f.feWhole(Number(m[2]))} per m²` : `${f.fn(Number(m[1]))} to ${f.feWhole(Number(m[2]))} per m²`;
    if (o) return `Over ${f.feWhole(Number(o[1]))} per m²`;
    return 'I don’t know yet';
  },
  floors: { basement: 'Basement', ground: 'Ground floor', first: '1st floor', second: '2nd floor', third: '3rd floor', fourth: '4th floor', fifth: '5th floor', fifth_plus: '6th and above', house: 'Detached house' } as Record<string, string>,
  /** Η παλαιότητα από το κλειδί της ζώνης και τους αριθμούς του ελληνικού ονόματος (από τις σταθερές του νόμου). */
  age: (key: string, n: readonly string[]) => (
    key === 'y0_4' ? `Up to ${n[1] ?? n[0]} years`
    : key === 'y26_plus' ? `${n[0]} years or more`
    : key === 'pre1930' ? `Built before ${n[0]}${n[1] ? ` (${n[2] ? `${n[1]} to ${n[2]}` : n[1]})` : ''}`
    : key === 'over100' ? `Over ${n[0]} years old${n[1] ? ` (up to ${n[1]})` : ''}`
    : /^y\d/.test(key) && n.length >= 2 ? `${n[0]} – ${n[1]} years`
    : DONT_KNOW),
  count: (v: string) => (/^\d+$/.test(v) ? (v === '1' ? 'In one go' : inst(Number(v))) : DONT_KNOW),
  sourceNote: {
    declared: 'The amount on this year’s AADE assessment notice.',
    lastYear: 'Usually close to last year’s. It changes if objective values, your share, the property’s insurance or the law change. Indicative; check it against the assessment notice.',
    estimate: 'An estimate from the details you gave. Only AADE sets the exact amount.',
  } as Record<string, string>,
  propertyNote: 'The amount you entered on the property’s page. If this year’s assessment notice is out, enter it here.',
  factsNote: {
    objective: 'An estimate from the property’s objective value and floor area. With the zone and floor area it is more precise.',
    market: 'An estimate from the market value, because you haven’t entered the objective value. The objective value from the deed gives a more precise estimate.',
  } as Record<string, string>,
  source: { declared: 'This year’s assessment notice', lastYear: 'Last year’s amount', estimate: 'Estimate', none: '' } as Record<string, string>,
  routeHelp: {
    declared: 'Once issued, it overrides every other amount on this screen.',
    lastYear: 'Either one is enough. Anyone can see the installments at their bank.',
    estimate: 'Zone, floor area, floor and building age. What you don’t know stays neutral; nothing is guessed.',
  } as Record<string, string>,
  fromAct: 'Update from the assessment',
  e9Link: 'E9 and ENFIA',
  title: 'ENFIA calculation',
  sub: 'How much the property tax is, and how much to set aside each month',
  unknownTitle: 'We don’t know your ENFIA yet',
  unknownHint: 'The quickest way is last year’s amount, below. It is more accurate than any zone and floor calculation.',
  yearTotal: (monthly: string) => `Total for the year. One twelfth is ${monthly} a month, to set aside.`,
  instalmentsNote: 'The number of installments and their due dates change every year; the Calendar keeps them.',
  where: 'Where the amount comes from',
  whereSub: 'Three ways to the same amount. The first one with a figure wins.',
  inUse: ' · in use in the amount above',
  noAmount: 'No amount yet',
  notInUse: ' This route isn’t in use; it is kept for comparison.',
  lastAnnual: 'Last year’s ENFIA, whole year',
  oneInstalment: 'Amount of one installment',
  howMany: 'In how many installments',
  lump: (amount: string) => `${amount} a year, in one go.`,
  times: (count: string, each: string, total: string) => `${inst(Number(count))} of ${each} make ${total} a year.`,
  pickCount: 'Choose how many installments it was paid in, to get the yearly amount.',
  thisAnnual: 'This year’s ENFIA, whole year',
  sqm: 'Floor area',
  share: 'Ownership share',
  zone: 'Zone price',
  floor: 'Floor',
  ageLabel: 'Building age',
  totalValue: 'Total value of all your properties',
  totalValueInfo: (limit: string) => `The automatic reduction, and the surcharge above ${limit}, depend on it.`,
  propValue: 'Objective value of this property',
  propValueInfo: (limit: string) => `An additional tax applies when one property’s value exceeds ${limit}.`,
  insuranceNote: 'As recorded under Insurance, your policy covers earthquake, fire and flood: the three risks of the ENFIA reduction. The reduction also needs cover for a minimum period in the previous year (less than a full year counts proportionally), cover at the rebuild value, an insurer listed with the Bank of Greece, and an application on myPROPERTY, the AADE platform, within the deadline. These can’t be seen from here and the reduction doesn’t apply by itself. With “Apply”, the estimate counts the full reduction, as for insurance over the whole year.',
  apply: 'Apply',
  reductions: 'Reductions (names in Greek)',
  until: (year: number, until: number) => `Doesn’t apply to ENFIA ${year}: the measure applied up to ${until}.`,
  since: (year: number, since: number) => `Doesn’t apply to ENFIA ${year}: the measure starts from ${since}.`,
  attica: 'Not given in the Region of Attica, except the Islands regional unit (decided by the property’s postcode).',
  maxValue: (limit: string) => `Not given at this value: the measure’s limit is ${limit}.`,
  basic: 'Main building tax',
  extra: (limit: string) => `Additional tax, value above ${limit}`,
  surcharge: (limit: string) => `Surcharge, total value above ${limit}`,
  reductionTotal: (pct: string) => `Reductions, ${pct} in total`,
  estimate: 'ENFIA estimate',
  needs: 'Floor area and zone price are needed. You find the floor area on your form E9, the zone price on the map of objective values.',
  meanwhile: (basis: string, amount: string) => ` Until then the estimate comes from ${basis === 'objective' ? 'the objective value' : 'the market value'} and the property’s floor area: ${amount}.`,
  statementTotal: (year: number) => `Total on the ${year} assessment notice, all properties under the tax number`,
  statementInfo: (min: string, max: number) => `Each installment is at least ${min}, up to ${inst(max)}. The total decides how many reminders you get.`,
  instalmentsSet: (n: number) => `${n === 1 ? 'One installment' : inst(n)} in the Calendar and in your reminders, from the next sync. Applies to all properties under the same tax number.`,
  /** «Ταιριάζει με το εκκαθαριστικό» (lib/facts/enfiaMatch.ts): οι ίδιες αιτίες, με τη σειρά της φόρμας. */
  matchSame: 'Same amount as the assessment notice',
  matchSameNote: (diff: string) => diff
    ? `The estimate is ${diff} away, which is rounding.`
    : 'The estimate from your details gives exactly this.',
  matchDiffers: (diff: string) => `Differs by ${diff} from the estimate`,
  matchDiffersNote: 'Usually one detail differs: floor area, zone, floor, building age, ownership share or reductions. The assessment notice applies.',
  matchTotal: (ratio: string) => `It is at least ${ratio} times the estimate. If it is the total for all properties under the tax number, enter only this property’s line here.`,
  matchInputs: 'See the estimate’s details',
  noTotal: (max: number) => `Without a total we keep all ${inst(max)} in your reminders, so you don’t miss one.`,
};

export type EnfiaEn = typeof ENFIA_EN;
