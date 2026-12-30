// ═══════════════════════════════════════════════════════════════════════════
// Ο ΥΠΟΛΟΓΙΣΤΗΣ ΣΤΕΓΑΣΤΙΚΟΥ ΣΤΑ ΑΓΓΛΙΚΑ (/en/mortgage-calculator)
// ─────────────────────────────────────────────────────────────────────────
// Ο ίδιος υπολογισμός (lib/tools/stegastiko.ts, lib/loans/affordability.ts)·
// εδώ μόνο λέξεις. Οι τιμές της αγοράς έρχονται από τις ίδιες σειρές της ΕΚΤ·
// ο μήνας γράφεται από την ημερομηνία παρατήρησης (`asOf`), όχι από το ελληνικό
// κείμενο της σειράς.
// ═══════════════════════════════════════════════════════════════════════════
import type { MarketFact, MortgageMarket } from '@/lib/tools/stegastiko';
import { freshFact, startRates } from '@/lib/tools/stegastiko';
import { fmtFor } from '@/lib/core/format';
import { BOG_EXCEPTION_SHARE, LOAN_LEVY_PCT, LTV_LIMIT } from '@/lib/loans/dstiLimit';
import { SPITI_MOU_3_KYA, SPITI_MOU_3_OPENING, SPITI_MOU_3_TERMS as K, spitiMou3IncomeLimit, spitiMou3MaxSqm, spitiMou3SuitableHomeSqm } from '@/lib/loans/spitiMou3';
import { longDateEn } from '@/lib/i18n/en/dates';
import { SPITI3_EN_LABEL, SPITI3_EN_SHARE_URL } from '@/app/spiti-mou-3/path';
import type { Spiti3Words } from '@/app/ypologismos-stegastikou-daneiou/Spiti3Check';

const f = fmtFor('en');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (fact: MarketFact) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fact.asOf);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : fact.asOf;
};
const SOURCE = 'ECB, with Bank of Greece data';

export const MORTGAGE_EN = {
  loan: 'The loan', amount: 'Loan amount', term: 'Term', years: 'years',
  rate: 'Interest rate', fixed: 'Fixed', floating: 'Floating',
  fixedRate: 'Fixed rate', margin: 'Bank margin',
  fixedHint: 'The nominal rate on the bank’s offer.',
  euriborHint: 'The index in the loan contract, usually 3-month.',
  marginHint: 'The margin on the offer, above Euribor.',
  /** Η τιμή της αγοράς ως βοήθεια, όσο το πεδίο την κρατά. */
  fixedMarket: (fact: MarketFact) => `Average rate on new mortgages fixed for over 1 year, ${monthOf(fact)}, ${SOURCE}. If the bank’s offer differs, that rate applies.`,
  euriborMarket: (fact: MarketFact) => `3-month Euribor, monthly average, ${monthOf(fact)}, ECB. If the bank’s offer differs, that rate applies.`,
  marginMarket: (m: MortgageMarket): string | null => {
    const fl = freshFact(m.floating);
    if (!fl || !startRates(m).spread) return null;
    return `New mortgages, floating or fixed for up to 1 year, ${f.fp(fl.value)} (${monthOf(fl)}, ${SOURCE}), minus Euribor. If the bank’s offer differs, that rate applies.`;
  },
  clampYears: (max: number) => `Maximum term ${max} years; calculated with ${max}.`,
  clampRate: (max: string) => `Maximum rate ${max}; calculated with ${max}.`,
  paper: 'Mortgage payment',
  pAmount: 'Amount', pFloating: 'Floating', notGiven: 'not given', pIncome: 'Net income', pDebts: 'Other payments',
  yearsOf: (n: string) => `${n} years`,
  needLoan: 'The payment needs an amount and a term.',
  shortTerm: 'The term is at least one month.',
  needFixed: 'The payment is calculated from the rate on the offer, shown on the bank’s offer or its rate sheet.',
  needFloating: 'Enter Euribor and the bank’s margin to see the payment.',
  monthly: 'Monthly payment', totalInterest: 'Total interest',
  say: (m: string, i: string) => `Monthly payment ${m}. Total interest ${i}.`,
  plus1: (eur: string, pay: string) => `This payment holds while Euribor stays at ${eur}. If it rises by one point, it becomes ${pay}.`,
  principal: 'Principal', interest: 'Interest', total: (n: string) => `Total of ${n} payments`,
  y1Interest: 'First-year interest', y1Principal: 'First-year principal', y1Share: 'Interest share, first year',
  schedule: 'Interest and principal by year',
  colYear: 'Year', colInterest: 'Interest', colPrincipal: 'Principal', colBalance: 'Balance',
  onlyFirst: (n: number) => `Only the first ${n} years`, allYears: (n: number) => `All ${n} years`,
  howMuch: 'Borrowing capacity',
  income: 'Net monthly income', incomeHint: 'For the household, after taxes and social security.',
  debts: 'Other monthly payments', debtsHint: 'Personal loans, cards, another mortgage.',
  first: 'First time borrowing?', yes: 'Yes', no: 'No',
  firstHint: (first: string, other: string) =>
    `All payments together up to ${first} of net income if you have never had a housing loan; up to ${other} if you have.`,
  capNeedRate: 'The maximum loan uses the rate and term above. Fill those in first.',
  capNeedIncome: 'The loan limit is calculated from net monthly income.',
  upTo: 'Loan up to', payUpTo: 'Payment up to',
  sayCap: (l: string, p: string) => `Loan up to ${l}, with a payment up to ${p}.`,
  within: (loan: string, burden: string, share: string, limit: string) =>
    `A loan of ${loan} needs ${burden} a month together with other payments, or ${share} of income: within the ${limit} limit.`,
  overBy: (loan: string, burden: string, share: string, limit: string, over: string) =>
    `A loan of ${loan} needs ${burden} a month together with other payments, or ${share} of income: over the ${limit} limit by ${over} a month.`,
  capNote: 'This is the maximum the debt-service-to-income limit allows, not an approval. The bank also checks the down payment, income stability and payment history.',
  notLead: 'What it includes and what it doesn’t.',
  not: 'The payment uses the standard amortizing loan formula, the same every month for the whole term. It does not include application, valuation or lien registration fees, insurance premiums or changes in Euribor. To compare offers, look at the APR each offer states.',
};

export const MORTGAGE_PAGE_EN = {
  title: (year: number) => `Greek mortgage calculator ${year}: payment and loan size`,
  h1: 'Greek mortgage calculator: monthly payment and how much to borrow',
  description: 'See the monthly payment, total interest and the largest loan your income allows under the Bank of Greece limit, with market rates from the ECB.',
  lede: 'Monthly payment and total interest for a fixed or floating rate, and the largest loan the Bank of Greece limit allows for a given income.',
  market: 'Average market rate',
  avg: 'Average rate on new mortgages in Greece', newLoans: 'New mortgages in Greece',
  floating: 'Floating or fixed for up to 1 year', fixed: 'Fixed for over 1 year', euribor: '3-month Euribor',
  stale: 'the source has not published a newer figure',
  marketFoot: 'The bank’s offer may differ.',
  noMarket: 'The average market rate is not available right now. The rate on the bank’s offer applies.',
  /** Ο μήνας μιας τιμής, από την ημερομηνία παρατήρησης. */
  monthOf,
  spitiOver: 'Spiti mou III', spitiTitle: 'Do I qualify for Spiti mou III?',
  formulaOver: 'The formula', formulaTitle: 'How the monthly payment is calculated',
  exampleOver: 'Worked example', rateOver: 'Rate type', rateTitle: 'Fixed or floating rate',
  driversOver: 'What changes the payment', driversTitle: 'Rate, term and amount',
  nextOver: 'What comes next', nextTitle: 'After the purchase: ENFIA and yield',
  ctaTitle: 'Already have a mortgage?',
  ctaBody: 'PROPERWISE keeps the loan with each property, tracks every payment and shows what the interest does to the yield.',
};

/** Η ΠΕΕ 227/1/08.03.2024, όπως τη γράφουν οι αγγλικοί οδηγοί. */
const BOG_ACT = 'Bank of Greece Executive Committee Act 227/1/08.03.2024';

export function mortgageFaqEn(x: {
  first: string; other: string;
  /** Το λυμένο παράδειγμα για το εισόδημα, από την `borrowingCapacity`. */
  cap: { income: string; payment: string; rate: string; years: number; loan: string };
  /** Η δόση του παραδείγματος με την εισφορά πάνω στο επιτόκιο. */
  levyMonthly: string;
  spiti2: string;
}) {
  return [
    {
      q: 'How much can be borrowed on a salary in Greece?',
      a: `The Bank of Greece caps the payment. All loan payments together can take up to ${x.first} of net income if you have never had a housing loan and up to ${x.other} if you have (${BOG_ACT}, from 1 Jan 2025). What counts is a past housing loan, not whether you already own a home. `
        + `With net income of ${x.cap.income} a month and a first loan, the payment can reach ${x.cap.payment}. At ${x.cap.rate} over ${x.cap.years} years that is a loan of up to ${x.cap.loan}. This is not an approval. The bank also looks at your own funds, how stable your income is and your payment history.`,
    },
    {
      q: 'How much of my own money do I need?',
      a: `The bank can lend up to ${f.fpRate(LTV_LIMIT.firstTimeBuyer * 100)} of the home’s value if you have never had a housing loan and up to ${f.fpRate(LTV_LIMIT.other * 100)} if you have. The rest is yours to pay, together with the buying costs (${BOG_ACT}, para. 4). A bank may go over the limits in up to one loan in ${f.fn(1 / BOG_EXCEPTION_SHARE)}.`,
    },
    {
      q: 'What is the Law 128/1975 levy?',
      a: `An extra ${f.fn(LOAN_LEVY_PCT, 2)}% a year that the bank collects for the state on ordinary mortgages. If the offer says the levy is not included in the rate, add it to the rate in the form. In the example on this page the payment becomes ${x.levyMonthly}. Spiti mou III loans do not pay it.`,
    },
    {
      q: 'Should I choose a fixed or floating rate for a Greek mortgage?',
      a: 'A fixed rate keeps the payment the same for the fixed period. A floating rate is Euribor plus the bank’s margin, so the payment changes when Euribor moves. The calculator shows what the payment would be if Euribor rose by one point.',
    },
    {
      q: 'Is Spiti mou II still open?',
      a: `${x.spiti2} The calculator works out the bank’s loan as it is, without the program.`,
    },
    {
      q: 'When do applications for Spiti mou III open?',
      a: `${spiti3LineEn()} `
        + `The loan is up to ${f.fpRate(K.maxLtvPct.value)} of the value and no more than ${f.feWhole(K.maxAmount.value)}, for a home worth up to ${f.feWhole(K.maxPropertyValue.value)}. You can check the criteria on this page.`,
    },
    {
      q: 'Is the result a loan offer from a bank?',
      a: 'No. It is an estimate. The bank decides on approval and terms. Its offer states the full cost, including fees, as an APR.',
    },
  ];
}

// ═══ «ΔΙΚΑΙΟΥΜΑΙ ΤΟ ΣΠΙΤΙ ΜΟΥ ΙΙΙ;» ΣΤΑ ΑΓΓΛΙΚΑ ═══════════════════════════════
// Οι λέξεις του Spiti3Check. Τα όρια από τις ίδιες σταθερές και συναρτήσεις του
// lib/loans/spitiMou3.ts. Οι γραμμές των κριτηρίων ξαναγράφονται από το `id` και
// τα στοιχεία της φόρμας, γιατί η `spitiMou3Check` τις επιστρέφει στα ελληνικά.

/** «ΕΞ» με κωδικούς: ο φύλακας του αγγλικού κειμένου δεν δέχεται ελληνικά στην πηγή. */
export const SPITI3_DECISION_EN = `Joint Ministerial Decision ${SPITI_MOU_3_KYA.number.replace(/\s*\u0395\u039e\s*/, '/')}`;
export const SPITI3_KYA_EN = `${SPITI3_DECISION_EN} (Government Gazette B ${SPITI_MOU_3_KYA.fek.replace(/^\S+\s*/, '')})`;

/** Η κατάσταση του προγράμματος στα αγγλικά, ό,τι λέει η `spitiMou3Line`. */
export const spiti3LineEn = (): string => `The terms are set by ${SPITI3_KYA_EN}. The Hellenic Development Bank and the banks will announce the day applications open. As of ${longDateEn(SPITI_MOU_3_OPENING.readOn)} it had not been announced. Approvals run until ${longDateEn(K.applicationDeadline.value)}.`;

/** Οι ερωτήσεις του ελέγχου /en/spiti-mou-3-eligibility, ίδιες με της ελληνικής σελίδας. */
export const spiti3FaqEn = (): { q: string; a: string }[] => [
  {
    q: 'What home can I buy with the program?',
    a: `A home worth up to ${f.feWhole(K.maxPropertyValue.value)}, with up to ${K.maxSqm.value} m² of main rooms, built by ${f.date(K.builtBy.value)}. The limits change with more than ${K.sqmBonusAboveChildren.value} children or a disability of ${f.fpRate(K.disabilityPct.value)} or more (Article 4 of the decision).`,
  },
  {
    q: 'How much does the program lend?',
    a: `Up to ${f.fpRate(K.maxLtvPct.value)} of the value and no more than ${f.feWhole(K.maxAmount.value)}, for a home worth up to ${f.feWhole(K.maxPropertyValue.value)} (${refEn(K.maxAmount.ref)} of the decision). The rest comes from your own funds.`,
  },
  {
    q: 'Is what I enter stored?',
    a: 'No. The check runs on your device. Nothing is sent or stored. You don’t need an email address or an account.',
  },
];

const GR_POINT: Record<string, string> = { '\u03b1': 'a', '\u03b2': 'b', '\u03b3': 'c', '\u03b4': 'd', '\u03b5': 'e', '\u03c3\u03c4': 'f', '\u03b6': 'g', '\u03b7': 'h', '\u03b8': 'i', '\u03b9': 'j' };
/** «άρθρο 3 παρ. 3 περ. α΄» → «Article 3 para. 3 point (a)», όπως στον αγγλικό οδηγό. */
const refEn = (ref: string) => ref
  .replace(/\u03ac\u03c1\u03b8\u03c1\u03bf/g, 'Article').replace(/\u03c0\u03b1\u03c1\./g, 'para.')
  .replace(/\u03c0\u03b5\u03c1\.\s*([\u03b1-\u03c9]+)[\u0384\u2032\u02b9\u0374\u00b4]?/g, (_, l: string) => `point (${GR_POINT[l] ?? l})`);
const M2 = '\u00a0m²';
const PENDING = 'To be confirmed';
const YEAR_OF = (iso: string) => iso.slice(0, 4);

export const SPITI3_EN: Spiti3Words = {
  state: { pass: 'Met', fail: 'Not met', unknown: 'To be confirmed' },
  privacy: 'No sign-up. What you enter stays on your device and is not stored anywhere.',
  yes: 'Yes', no: 'No',
  you: 'You and your household', household: 'Household',
  single: 'Single', married: 'Couple', singleParent: 'Single parent',
  householdHint: 'A civil partnership counts as a couple. A divorced person without children counts as single.',
  age: 'Age by 31 December', ageHint: 'The age you reach in the year you apply.', yearsUnit: 'years', yearsPad: 52,
  partner: 'Your partner’s age', partnerHint: 'For a couple, one of the two within the limit is enough.',
  children: 'Children', childrenHint: 'Dependent children.',
  income: 'Taxable income',
  incomeHint: 'The yearly taxable income of the last tax year, from the Greek tax assessment notice. For a couple, the income of both. Not the monthly salary times twelve.',
  avg: 'Three-year average',
  avgHint: limit => `The last tax year is above ${f.feWhole(limit)}. Add up the taxable income of the last three tax years and divide by three. If the result is within the limit, the criterion is met.`,
  disability: `Do you have a disability of ${f.fpRate(K.disabilityPct.value)} or more?`,
  disabilityHint: 'It changes the limits on the age of the building and on homes you already own.',
  childDisability: `A child with a disability of ${f.fpRate(K.disabilityPct.value)} or more?`,
  childDisabilityHint: 'It changes only the limit on the age of the building.',
  property: 'The property', value: 'Property value', valueHint: 'As stated in the purchase contract.',
  sqm: 'Main living space', sqmHint: 'Without storage rooms or parking.', sqmUnit: 'm²',
  built: 'Year built', builtHint: 'With a building permit, two years after it was issued.',
  owns: limit => `Do you already own a home larger than ${f.fn(limit)}${M2}?`,
  ownsHint: `The main living space of all your homes together. The limit is ${f.fn(K.suitableHomeBaseSqm.value)}${M2}, plus ${f.fn(K.suitableHomeSpouseSqm.value)} for a spouse, `
    + `${f.fn(K.suitableHomeFirstChildrenSqm.value)} for each of the first two children and ${f.fn(K.suitableHomeNextChildSqm.value)} from the third.`,
  result: 'The program’s criteria against your details',
  failed: n => n === 1 ? 'One of the program’s criteria is not met.' : `${f.fn(n)} of the program’s criteria are not met.`,
  open: n => n === 1 ? 'One criterion needs more details.' : `${f.fn(n)} criteria need more details.`,
  all: 'All the program’s criteria are met.',
  eur: n => f.feWhole(n),
  loanUpTo: 'Loan up to', forValue: `for this value (${refEn(K.maxAmount.ref)}).`,
  bankDecides: 'The bank decides.',
  notOpen: 'Applications have not opened yet. The bank makes the final decision.',
  payment: n => `The payment for ${f.feWhole(n)}`, loanPath: '/en/mortgage-calculator',
  shareUrl: SPITI3_EN_SHARE_URL, shareTitle: SPITI3_EN_LABEL,
  shareWords: { share: 'Share', copy: 'Copy link', copied: 'Link copied', field: 'The page link' },
  row: (c, i) => {
    const ref = refEn(c.ref);
    const children = Math.max(0, i.children ?? 0);
    const couple = i.household === 'married';
    const unknown = c.state === 'unknown';
    switch (c.id) {
      case 'age': {
        const ages = [i.age, couple ? i.partnerAge : undefined].filter((a): a is number => a !== undefined);
        return { ref, label: `Age ${K.ageMin.value} to ${K.ageMax.value}${couple ? ', for one of the two' : ''}`,
          detail: ages.length ? `${ages.map(a => f.fn(a)).join(' and ')} years old` : PENDING };
      }
      case 'income': {
        const limit = spitiMou3IncomeLimit(i.household ?? 'single', children);
        const over = i.income !== undefined && i.income > limit;
        return { ref, label: `Income from ${f.feWhole(K.incomeMin.value)} to ${f.feWhole(limit)}`,
          detail: i.income === undefined ? PENDING : over && i.incomeAvg3 !== undefined ? `${f.feWhole(i.incomeAvg3)} on average over three years` : `${f.feWhole(i.income)} a year`,
          note: unknown && over ? `The last tax year is above the limit, so the average of the last three tax years counts. If it is up to ${f.feWhole(limit)}, the criterion is met.` : undefined };
      }
      case 'home': {
        const lim = spitiMou3SuitableHomeSqm({ married: couple, children, disability67: i.disability67 });
        // Η φόρμα ρωτά «πάνω από το όριο;»: το «ναι» γίνεται όριο συν ένα, άρα δεν γράφεται ως εμβαδόν.
        return { ref, label: `First home, with no suitable home already owned (homes up to ${f.fn(lim)}${M2})`,
          detail: i.ownedHomeSqm === undefined ? PENDING : i.ownedHomeSqm > lim ? `More than ${f.fn(lim)}${M2} already owned` : 'No home above the limit' };
      }
      case 'value':
        return { ref, label: `Property value up to ${f.feWhole(K.maxPropertyValue.value)}`, detail: i.propertyValue ? f.feWhole(i.propertyValue) : PENDING };
      case 'sqm':
        return { ref, label: `Main living space up to ${f.fn(spitiMou3MaxSqm(children))}${M2}`, detail: i.sqm ? `${f.fn(i.sqm)}${M2}` : PENDING };
      case 'built':
        return { ref, label: `Built by the end of ${YEAR_OF((i.disability67 || i.childDisability67 ? K.builtByDisability : K.builtBy).value)}`, detail: i.builtYear ? `Built in ${i.builtYear}` : PENDING };
      default:
        throw new Error(`Spiti mou III criterion without English words: ${c.id}`);
    }
  },
  subsidy: `For this household the program pays ${f.fpRate(K.rateSubsidyShare.value * 100)} of the interest on the bank’s part of the loan (${refEn(K.rateSubsidyShare.ref)}).`,
};
