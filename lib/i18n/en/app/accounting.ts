// ═══════════════════════════════════════════════════════════════════════════
// Η ΛΟΓΙΣΤΙΚΗ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 5)
// ─────────────────────────────────────────────────────────────────────────
// Ο μετρητής «Έτοιμη για τον λογιστή» (lib/accounting/yearReady.ts, ίδιος στη
// Λογιστική και στην κορυφή της αρχικής), το αρχείο για τον λογιστή
// (YearReadyCard), το πακέτο ανά ΑΦΜ (MeetingPackCard), η σύγκριση με το
// προσυμπληρωμένο Ε2 (E2ReconcileCard, E2PrefilledImport) και η κεφαλίδα της
// Λογιστικής: μενού αναφορών, επιλογέας χρονιάς, άδεια χρονιά, αποτυχημένη
// ανάγνωση και η κάρτα του συνδέσμου λογιστή. Οροι από το
// docs/i18n/GLOSSARY-EN.md §4.
//
// ΤΙ ΜΕΝΕΙ ΕΛΛΗΝΙΚΟ, ΕΠΙΤΗΔΕΣ. Ό,τι φεύγει προς τον λογιστή ή την ΑΑΔΕ: το
// αρχείο της χρονιάς (CSV, Pylon), το πακέτο ανά ΑΦΜ, το Ε2 σε Excel και οι
// αναφορές PDF. Η οθόνη το λέει στα αγγλικά δίπλα στο κουμπί.
//
// Ποσά και ημερομηνίες με τους ίδιους μορφοποιητές με τα ελληνικά
// (lib/i18n/en/app/format.ts). Ποσοστά, ψηφία και ονόματα πακέτων από τις
// σταθερές τους, ποτέ με το χέρι.
// ═══════════════════════════════════════════════════════════════════════════
import { bookLineEn } from '@/lib/i18n/greekLineEn';
import { ACCOUNTANT_SEES_EN } from '@/lib/accountant/whatTheySee';
import { STR_BUSINESS_EN } from '@/lib/i18n/en/app/strBusiness';
import { APP_FMT } from '@/lib/i18n/en/app/format';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { MONTHS_EN } from '@/lib/i18n/en/dates';
import type { PlanId } from '@/lib/billing/plans';
import type { YearReadyEn } from '@/lib/accounting/yearReady';
import type { E2ReconcileEn } from '@/lib/billing/e2Reconcile';

const f = APP_FMT;
const count = (n: number, one: string, many: string) => `${f.fn(n)} ${n === 1 ? one : many}`;
const props = (n: number) => count(n, 'property', 'properties');
const plan = (id: PlanId) => PLAN_COPY_EN[id].name;

/** Ο,τι φεύγει προς τον λογιστή μένει ελληνικό· η οθόνη το λέει μία φορά. */
const GREEK_FILE = 'The official file stays in Greek, because AADE and your accountant receive it in Greek.';

/**
 * Τα δικαιολογητικά του φακέλου (lib/accounting/dossier.ts), ανά αναγνωριστικό.
 * Το τεστ δύο γλωσσών ελέγχει ότι κάθε γραμμή του καταλόγου έχει εδώ τίτλο.
 */
const DOCS: Record<string, string> = {
  atak: 'The property’s ATAK (its tax ID number)',
  enfia: 'ENFIA assessment notice',
  expenses: 'Summary of the year’s expenses',
  e1_residence: 'Main residence details for form E1',
  e2: 'Form E2, the schedule of property income',
  e2_prefilled: 'Printed copy of the pre-filled E2',
  lease_declaration: 'Lease declaration',
  lease_contract: 'Signed lease',
  rent_receipts: 'Rent receipts or bank transactions',
  unpaid_rent: 'Legal action for unpaid rent',
  ama: 'The property registry number (AMA)',
  short_stays: 'Short-term stay declarations',
  platform_statements: 'Annual platform statements',
  climate_levy: 'Climate crisis resilience fee',
  e2_short: 'Form E2 marked as short-term rental',
  e2_vacant: 'Form E2 marked as vacant, with the months',
  vacancy_proof: 'Proof the property was vacant',
  reno_invoices: 'Invoices with your tax number (AFM)',
  reno_permit: 'Small-scale works permit or engineer’s certificate',
  pea: 'Energy performance certificate (PEA), before and after',
  acquisition_cost: 'Proof of acquisition cost',
  legal_docs: 'Court documents with dates',
  legal_fees: 'Lawyer’s invoices',
  e3: 'Form E3, the statement of business figures',
  books_single: 'Income and expense book',
  vat_returns: 'Periodic VAT returns',
  efka: 'Social security (EFKA) contributions certificate',
  balance_sheet: 'Balance sheet',
  income_statement: 'Income statement',
  notes: 'Notes to the financial statements',
  form_n: 'Form N, the company tax return',
  e3_company: 'Form E3',
  gemi: 'Filing with the business registry (GEMI)',
  inventory_count: 'Physical inventory count at 31 December',
  e9: 'Form E9, your property register at AADE',
  loan_interest: 'Loan interest certificate',
};

const months = (n: number) => count(n, 'month', 'months');

/** Τα ευρήματα της σύγκρισης με το προσυμπληρωμένο Ε2 (lib/billing/e2Reconcile.ts). */
const E2_FIND_EN: E2ReconcileEn = {
  fix: { aade: 'Fix it on myAADE', app: 'Fix it in the app', check: 'Check with your accountant' },
  column: { 13: 'col. 13 (leased)', 14: 'col. 14 (given at no cost)', 15: 'col. 15 (own use)', 16: 'col. 16 (unpaid rent)' },
  months: (app, aade, d, perMonth, amount) => `The app counts ${months(app)}, AADE ${aade}: ${months(d)} × ${perMonth} = ${amount}.`,
  ownership: (aadeGross, pct, appGross) => `AADE shows the whole rent (${aadeGross}). Your share, ${pct}, is ${appGross}.`,
  platformFee: fees => `The difference equals the platform fee (${fees}). The platform reports gross amounts. If you recorded what reached your account, the fee is missing: it is an expense, not a reduction of income.`,
  climateLevy: levy => `The difference equals the climate crisis resilience fee you collected and paid over (${levy}). It isn’t your income.`,
  unpaid: unpaid => `You have ${unpaid} of unpaid rent. Form E2 declares what is owed, whether or not it was collected. It moves to col. 16 only with a payment order or a lawsuit.`,
  estimated: 'The app’s amount is an estimate from the monthly rent, not a record of payments.',
  columnText: (ours, theirs) => `The app puts the amount in ${ours}, AADE in ${theirs}.`,
  columnAction: 'the type of use decides the column and the tax.',
  whatEstimated: 'record the year’s actual rent and look at the comparison again.',
  whatOwnership: (gross, pct) => `declare only your share, ${gross}, with ${pct} in col. 12.`,
  whatPlatform: 'record the stays with the gross amount and the fee separately.',
  whatLevy: levy => `take the climate fee (${levy}) out of the gross amount.`,
  whatMonths: (n, gross) => `the lease dates give ${months(n)}; the gross amount is ${gross}.`,
  whatUnexplained: amount => `${amount} isn’t explained by the app’s details.`,
  whatDecide: 'the difference is explained, but the fix needs a decision.',
  gross: (app, aade, diff) => `Gross: the app ${app}, AADE ${aade}, difference ${diff}.`,
  monthsText: (app, aade, diff) => `Months: the app ${app}, AADE ${aade}, difference ${diff}.`,
  monthsAade: n => `in col. 10 write ${n}, the months the lease covers within the year.`,
  monthsApp: 'fill in the lease dates, so the months come from them.',
  share: (app, aade) => `Share: the app ${app}, AADE ${aade}.`,
  shareAction: pct => `AADE’s share comes from form E9. If form E9 is right, set ${pct} on the property.`,
  tenantAfm: (app, appOk, aade, aadeOk) => `Tenant’s tax number: the app ${app}${appOk ? '' : ' (invalid)'}, AADE ${aade}${aadeOk ? '' : ' (invalid)'}.`,
  tenantAfmApp: 'the tenant’s tax number isn’t valid. Use the one on the lease.',
  tenantAfmAade: 'the tax number on the lease declaration isn’t valid. Correct the declaration.',
  tenantAfmCheck: 'one of the two is wrong. Compare them with the lease.',
  declRef: (app, aade) => `Lease declaration number: the app ${app}, AADE ${aade}.`,
  declRefAction: ref => `AADE issues the number. Write ${ref} in the property’s lease declaration.`,
  power: (app, aade) => `Electricity supply number: the app ${app}, AADE ${aade}.`,
  powerAction: 'compare with the property’s electricity bill and fix whichever side differs.',
  missingInAade: (gross, n, hasAtak) => `Missing from AADE: the app has ${gross}${n ? ` for ${months(n)}` : ''}${hasAtak ? '' : ' (no ATAK in the app)'}.`,
  missingInAadeEstimated: 'the amount is an estimate. If there was no lease, change the property’s status.',
  missingInAadeAdd: hasAtak => `add the row to form E2${hasAtak ? '' : ' and fill in the ATAK in the app, so the rows can be matched'}.`,
  aadeRow: atak => (atak ? `ATAK ${atak}` : 'AADE row'),
  missingInApp: (gross, n, afm) => `Missing from the app: AADE shows ${gross}${n ? ` for ${months(n)}` : ''}${afm ? `, tenant ${afm}` : ''}.`,
  missingInAppAction: 'record the lease with its ATAK and the tenant’s tax number. If there was no such lease, ask for a correction on myAADE.',
  matches: (n, total) => `AADE and the app agree ${n === 1 ? 'on the one row' : `on all ${n} rows`}: ${total}.`,
  differences: (theirs, ours, n) => `AADE shows ${theirs}, the app ${ours}. ${n === 1 ? 'One row needs' : `${n} rows need`} fixing.`,
};

/** Ο μετρητής: ίδια βήματα, ίδια σειρά, αγγλικό κείμενο. */
const READY_EN: YearReadyEn = {
  firstProperty: 'Add your first property',
  addRent: name => `${name}: add the rent`,
  monthsUnpaid: (name, n) => `${name}: ${count(n, 'month', 'months')} with no rent recorded`,
  uncategorised: n => count(n, 'expense without a category', 'expenses without a category'),
  doc: id => DOCS[id],
  e9: n => `Bring in form E9: the ATAK is missing on ${props(n)}`,
  mydata: 'Connect myDATA, AADE’s electronic books, through your accountant',
  ready: year => `Your ${year} is ready for your accountant`,
  steps: n => `${count(n, 'step', 'steps')} to your accountant`,
  props: (x, n, common) => `${f.fn(x)} of ${props(n)} ready for your accountant${common ? ` · ${count(common, 'shared step', 'shared steps')}` : ''}`,
  addRentShort: 'Add the rent',
  monthsUnpaidShort: n => `${count(n, 'month', 'months')} with no rent recorded`,
  e9Short: 'Bring in form E9: the ATAK is missing',
  commonGroup: 'For all properties',
};

type LockState = 'open' | 'locked' | 'drift' | 'unknown';
type StatementOpts = { business: boolean; rate: string; dividend: string; enfia: 'declared' | 'lastYear' | 'estimate'; claimed: boolean; kind: string; strBusiness?: boolean };

/** Οι γραμμές της κατάστασης αποτελεσμάτων (lib/accounting/statement.ts), ανά κλειδί. */
const statementLine = (key: string, o: StatementOpts): string | undefined => ({
  gross: 'Gross income',
  expenses: 'Deductible expenses',
  ekfa: 'Social security (EFKA) contributions',
  depreciation: 'Equipment depreciation',
  buildingDepreciation: 'Building depreciation',
  interest: 'Loan interest',
  presumptive: `Standard deduction ${o.rate}`,
  taxable: 'Taxable income',
  incomeTax: 'Income tax',
  incomeTaxShare: 'Income tax (this property’s share)',
  dividendTax: `Dividend tax (${o.dividend} on distribution)`,
  netProfit: o.business ? 'Net result (after tax)' : 'Income after income tax',
  enfia: o.enfia === 'estimate' ? 'ENFIA (estimate)' : o.enfia === 'lastYear' ? 'ENFIA (last year’s amount)' : 'ENFIA',
  climate: 'Climate fee not collected',
  municipal: 'Visitors’ tax',
  principal: o.business ? 'Loan principal' : 'Loan installments',
  otherCash: 'Other cash expenses',
  uncollected: o.claimed ? 'Unpaid rent (claimed, not taxed)' : 'Unpaid rent',
  notYetDue: 'Due by 31/12',
  longTax: STR_BUSINESS_EN.longTax,
  netBeforeLoan: o.strBusiness ? STR_BUSINESS_EN.net : 'Net after tax',
  netCash: o.strBusiness ? STR_BUSINESS_EN.netCash : 'Cash balance',
} as Record<string, string>)[key];

/** Ο φόρος, η κατάσταση αποτελεσμάτων, η συμφωνία, οι κινήσεις και το κλείδωμα (TabAccounting). */
const TAX_EN = {
  strBusiness: STR_BUSINESS_EN,
  scale: (is2026: boolean, rates: string) => (is2026 ? `2026 scale (${rates})` : `scale up to 2025 (${rates})`),
  strTitle: (n: string) => `With ${n} short-term rental properties, the income counts as business income`,
  strBody: (max: string) => `An individual with more than ${max} properties in short-term rental needs to register a business activity: the income is taxed as business income, VAT applies and the standard deduction doesn’t (Article 39A of the Income Tax Code, Law 5073/2023). AADE counts the properties with a registry number (AMA) under your tax number. That is why we don’t calculate income tax for the short-term rentals here. If you have already registered, if a property isn’t yours or its AMA has been deactivated, this may not apply to you. Talk to your accountant before your next tax return.`,
  strDone: 'I’ve already sorted this',
  kpi: (propertyTaxes: boolean, year: number, business = false) => (propertyTaxes ? (business ? `Income tax and fees ${year}` : `Taxes and fees ${year}`) : `Income tax ${year}`),
  notIncluded: 'Not included: EFKA contributions, VAT, bookkeeping and your accountant’s fee.',
  recorded: (year: number) => `From what was recorded for ${year}`,
  received: 'From what was collected so far',
  fullYear: (year: number) => `Estimate for the whole of ${year}`,
  overviewTax: (basis: string, amount: string, coOwned: boolean) => ` ${basis}: ${amount} rent tax${coOwned ? ' for the whole property' : ''}, the same figure as on the Overview.`,
  kpiNote: (p: { business: boolean; sole: boolean; basis: string; propertyTaxes: string | null; enfiaApart?: boolean; incomeTax: string | null; monthly: string | null; overview: string | null }) =>
    (p.business ? `${p.sole ? ' Includes the minimum presumed income of Article 28A.' : ''} So this figure isn’t a comparison with personal rent: your accountant makes that comparison. ` : '')
    + `${p.basis}. `
    + (p.propertyTaxes ? (p.incomeTax ? `Income tax ${p.incomeTax} and ${p.propertyTaxes} in property taxes and fees. ` : 'No income tax: the whole amount is property taxes and fees. ') : '')
    + (p.enfiaApart ? 'ENFIA counts as a deductible expense and is shown separately, further down. ' : '')
    + (p.monthly ? `Indicative. One twelfth is ${p.monthly} a month.` : 'Indicative.')
    + (p.overview ?? '')
    + ' The tax is calculated for one taxpayer.',
  statement: 'Income statement',
  line: statementLine,
  viaBank: ['Rent is collected ', 'through a bank', '.'],
  bankRule: (from: string, rate: string) => `From ${from} (Law 5222/2025, Article 210; in force with AADE Decision A.1187/2026), residential rent must be collected by bank or electronic payment (deposit, IRIS, transfer). With cash you lose the ${rate} standard deduction and are taxed on 100% of the rent. For the 2025 and 2026 tax years the deduction applies however the rent is collected.`,
  yourAnswer: ' You changed this; your answer counts.',
  cash: 'Without bank collection, the tax is calculated on 100% of the rent.',
  uncollectedRule: 'Unpaid rent isn’t taxed if, by the tax return deadline, a payment or eviction order or a court judgment has been issued, or a lawsuit has been filed and served (Article 39(4) of the Income Tax Code). Copies are submitted before the return. Check with your accountant.',
  uncollected: [(amount: string) => `The unpaid rent (${amount}) has been `, 'claimed through the courts', ', so it isn’t taxed this year.'] as const,
  how: 'How the tax is worked out',
  howText: (p: { business: boolean; company: boolean; longTerm: boolean; corporate: string; rate: string; scale: string; share: boolean; incomeTax: string[] | null; perMonth: string | null; enfia: boolean; advance: string[] | null }) => {
    const share = p.share ? ', on all your rent together as on form E1: the tax here is this property’s share' : '';
    let s = p.business
      ? (p.company ? `A flat ${p.corporate} rate on net profit, after deductible expenses, depreciation and interest.` : 'The Article 15 scale on net profit, after deductible expenses, EFKA contributions, depreciation and interest.')
      : p.longTerm ? `A ${p.rate} standard deduction and the progressive ${p.scale}${share}.` : `A ${p.rate} standard deduction and the progressive ${p.scale} on gross income${share}. Actual expenses aren’t deductible.`;
    if (p.incomeTax) s += ` Income tax comes to ${p.incomeTax[0]} on taxable income of ${p.incomeTax[1]}, that is ${p.incomeTax[2]} of gross income.`;
    if (p.perMonth) s += ` Income tax works out to ${p.perMonth} a month.${p.enfia ? ' ENFIA is paid separately, in one go or in installments until February.' : ''}`;
    if (p.advance) s += ` Plus an advance payment of ${p.advance[0]}, credited the following year: ${p.advance[1]} in total for the first year.`;
    return s;
  },
  indicative: 'Indicative amounts. Your accountant confirms the final amount, or the assessment notice on ',
  info: (p: { business: boolean; company: boolean; longTerm: boolean; corporate: string; advanceCompany: string; dividend: string; soleFrom: string; soleTo: string; minNet: string; minNetYear: number[] | null; advanceSole: string; rate: string; strMax: string | null; enfiaEstimate: string[] | null; enfiaLastYear: string | null; enfiaBlock: boolean }) => {
    let s = p.business
      ? (p.company
        ? `Legal entity: ${p.corporate} on net profit (after deductible expenses, depreciation of building and equipment, and interest), plus an advance tax payment of ${p.advanceCompany} and ${p.dividend} tax on dividend distribution.`
        : `Sole trader: the Article 15 scale (${p.soleFrom} to ${p.soleTo}) on net profit, after deductible expenses, EFKA, depreciation and interest, with a presumed minimum net income of ${p.minNet}${p.minNetYear ? ` (the ${p.minNetYear[0]} amount: the minimum wage for ${p.minNetYear[1]} hasn’t been announced)` : ''} and an advance tax payment of ${p.advanceSole}.`)
      : p.longTerm
        ? `Long-term rental by an individual: the income is taxed under Article 40, with a ${p.rate} standard deduction for repairs and maintenance. Other expenses, ENFIA and loan interest aren’t deductible.`
        : `Short-term rental by an individual: property income, with a ${p.rate} standard deduction on gross income (Article 39 of the Income Tax Code). Actual expenses aren’t deductible. On top come the climate fee per night and the visitors’ tax where it applies.${p.strMax ? ` With more than ${p.strMax} properties in short-term rental, the business income rules apply.` : ''}`;
    if (p.enfiaEstimate) s += ` ENFIA (${p.enfiaEstimate[0]}) is an estimate${p.enfiaEstimate[1] === 'form' ? ' from the form on the ENFIA line' : ` from the property’s recorded details: ${p.enfiaEstimate[1] === 'objective' ? 'objective value' : 'market value (you haven’t entered the objective value)'}, floor area, year built and floor`}. Enter last year’s or this year’s amount on the ENFIA line below.`;
    if (p.enfiaLastYear) s += ` ENFIA (${p.enfiaLastYear}) is last year’s amount that you entered. When this year’s assessment notice is out, enter it on the ENFIA line.`;
    if (p.enfiaBlock) s += ' ENFIA is missing from the estimate until you enter it on the ENFIA line below.';
    return s;
  },
  efka: 'EFKA contributions / year',
  efkaLabel: 'EFKA contributions per year',
  efkaNote: 'Deductible; they reduce your cash.',
  age: 'Age',
  ageTitle: 'Optional. Turns on the reduced scale for young people (Law 5246/2025) for a sole trader.',
  ageNote: 'Reduced scale for young people (up to 30).',
  children: 'Dependent children',
  childrenNote: (n: number) => `Lower rates in the first three brackets. With ${n} or more, no tax in the first two.`,
  distribution: 'Profit distribution',
  distributionLabel: 'Profit distribution as a percentage',
  dividendNote: (rate: string) => `Dividends are taxed a further ${rate}.`,
  soleYears: 'Years in business',
  soleYearsOf: { first3: 'Years 1 to 3', fourth: 'Year 4', fifth: 'Year 5', later: 'Year 6 and later' },
  soleYearsNote: (now: string) => `Minimum presumed income ${now}.`,
  newBusiness: 'New business (first three years)',
  newBusinessNote: (first: string, usual: string, cap: string) => `The first 3 years of activity: first bracket ${first} (instead of ${usual}) with gross income up to ${cap} a year, no minimum presumed income and the advance tax payment cut by 50%.`,
  recon: 'Rent reconciliation',
  details: 'Details',
  stripNone: 'no installment',
  stripSource: (year: number) => `Source: rent installments ${year}`,
  collected: 'Collected',
  noRent: (year: number) => `No rent recorded for ${year}.`,
  monthLabel: (id: string) => { const [y, m] = id.split('-').map(Number); return `${(MONTHS_EN[m - 1] ?? '').slice(0, 3)} ${y}`; },
  reconStatus: { paid: 'Paid', partial: 'Partial', unpaid: 'Pending', overdue: 'Overdue' } as Record<string, string>,
  certTitle: 'Annual certificate of rent paid (PDF) for the tenant, in Greek',
  cert: 'Rent certificate',
  certOfficialTitle: 'The rent certificate as a PDF with a document number and QR code, so whoever receives it can check it hasn’t changed. In Greek.',
  creating: 'Creating…',
  certOfficial: 'Verifiable PDF',
  book: 'Income and expense book',
  recent: 'Recent transactions',
  noMoves: (year: number) => `No transactions for ${year}.`,
  cols: ['Date', 'Description', 'Amount', 'Balance'],
  /** Η κίνηση που έγραψε η εφαρμογή· η δαπάνη μένει όπως τη γράφει ο χρήστης. */
  moveLine: bookLineEn,
  balanceAfter: 'Balance after the transaction',
  enfiaMeta: (source: string, amount: string) => (source === 'none' ? 'Enter the amount' : source === 'estimate' ? `${amount} · estimate` : source === 'lastYear' ? `${amount} · last year` : amount),
  advanced: 'Advanced tools',
  lock: {
    badge: { open: 'OPEN', locked: 'LOCKED', drift: 'CHANGED', unknown: 'UNKNOWN STATUS' } as Record<LockState, string>,
    text: (st: LockState, year: number, current: boolean, future: boolean, month: number, lockedAt: string | null) =>
      st === 'unknown' ? `We couldn’t read whether the ${year} tax year is locked. There’s no lock button: if it is already locked, a new lock would erase the original snapshot. Refresh the page.`
      : st === 'open' ? (current ? `Tax year ${year} in progress · month ${month} of 12.` : future ? `The ${year} tax year hasn’t started yet.` : `Tax year ${year} complete, ready to lock.`)
      : st === 'drift' ? `The ${year} tax year was locked, but the data has changed since.`
      : `Tax year ${year}, locked on ${lockedAt ? f.date(lockedAt.slice(0, 10)) : ''}.`,
    hint: 'Locking keeps an unchanging snapshot of the year’s figures (useful after filing with AADE). If you later change rent or expenses, a warning appears, and the original lock is kept.',
    lock: 'Lock the year',
    update: 'Update',
    unlock: 'Unlock',
  },
  entity: 'Legal entity',
  entityText: (corporate: string, dividend: string) => `A flat ${corporate} tax on net profit, whatever the income (AE, EPE, IKE, OE, EE companies). A ${dividend} tax is added on dividend distribution, and an advance tax payment applies for the following year.`,
  rate: 'Rate',
};

/** Ο φάκελος για τον λογιστή (AccountantDossier): ο κατάλογος και η κεφαλίδα του. */
const DOSSIER_EN = {
  why: {
    atak: 'The one number that identifies the property. Without it nothing links up.',
    enfia: 'Confirms the property’s details (floor area, floor, zone) and what you pay this year.',
    expenses: 'One page with everything paid, by category.',
    e1_residence: 'Floor area, ATAK and share. The presumed living costs are worked out from these.',
    e2: 'The main form for any income from property.',
    e2_prefilled: 'So we can compare what AADE says with your own details, before you sign it.',
    e2_prefilled_str: 'Platforms send your details to AADE. We compare what they sent with what you recorded.',
    lease_declaration: 'It must have been filed when the lease started, not now.',
    lease_contract: 'Shows the amount, the term and the tenant’s tax number.',
    rent_receipts: 'They prove the rent was actually collected.',
    unpaid_rent: 'The only way not to be taxed on rent you didn’t receive.',
    ama: 'Without it no booking is legally allowed.',
    short_stays: 'One per stay, within the deadline.',
    platform_statements: 'Gross income, as AADE also sees it.',
    climate_levy: 'Collected from the guest and paid over to the state.',
    e2_short: 'A separate row from long-term rental.',
    e2_vacant: 'Declares that the property earned nothing, and for how long.',
    vacancy_proof: 'Zero or minimal bills, or a disconnected power supply.',
    reno_invoices: 'Retail receipts aren’t accepted.',
    reno_permit: 'Where the type of work requires it.',
    pea: 'For energy upgrades and for subsidy programs.',
    acquisition_cost: 'Purchase deed or acceptance of inheritance, and every improvement.',
    legal_docs: 'Lawsuit, payment order, formal notice.',
    legal_fees: 'An expense you can document.',
    e3: 'The business’s income and expenses.',
    books_single: 'The basis for form E3.',
    vat_returns: 'Filed during the year, checked at the end.',
    efka: 'Deductible from income.',
    balance_sheet: 'The company’s position on 31 December.',
    income_statement: 'What the tax year earned.',
    notes: 'The explanations that go with the statements.',
    form_n: 'The company’s tax return.',
    e3_company: 'Goes with form N.',
    gemi: 'Mandatory for legal entities.',
    inventory_count: 'Closes the tax year.',
    e9: 'Filed only when something changes in what you own.',
    loan_interest: 'Issued once a year by the bank.',
  } as Record<string, string>,
  source: {
    atak: 'myAADE, in your form E9 property register', enfia: 'myAADE', e2_prefilled: 'myAADE', lease_declaration: 'myAADE',
    rent_receipts: 'e-banking', unpaid_rent: 'your lawyer', ama: 'Short-Term Rental Property Registry, myAADE', short_stays: 'myAADE',
    platform_statements: 'Airbnb, Booking, from your account', climate_levy: 'myAADE', reno_permit: 'an engineer',
    pea: 'an energy inspector', legal_docs: 'your lawyer', efka: 'EFKA', loan_interest: 'e-banking or a bank branch',
  } as Record<string, string>,
  trap: {
    e1_residence: 'The floor area must be split into main and auxiliary spaces. The presumed living costs count them differently.',
    e2_prefilled: 'The pre-filled form is often wrong; that is exactly why AADE lets you correct it. If you sign it without checking, the mistake becomes yours.',
    e2_prefilled_str: 'The platform reports gross amounts, before its fee. If you recorded what reached your account, the pre-filled form will show a bigger figure and will be right.',
    lease_declaration: 'If it wasn’t filed on time, the lease isn’t recognized and a fine applies.',
    unpaid_rent: 'Unpaid rent isn’t taxed if, by the tax return deadline, a payment or eviction order or a court judgment has been issued, or a lawsuit has been filed and served (Article 39(4) of the Income Tax Code). Copies are submitted before the return. Check with your accountant.',
    ama: 'It must appear on every listing on Airbnb and Booking.',
    platform_statements: 'Declare the gross amount, before the platform’s fee. The fee goes in as an expense and doesn’t reduce the income.',
    climate_levy: 'It isn’t your income. You hold it for the state and pay it over.',
    e2_vacant: 'The months must be exact. A mistake here means tax on rent that never existed.',
    vacancy_proof: 'Asked for in an audit. Keep the bills even when they are zero.',
    reno_invoices: 'Payment must have been electronic. Cash means no deduction, however correct the invoice.',
    acquisition_cost: 'IMPROVEMENT costs add to the acquisition cost and reduce the gain. Maintenance costs don’t. Keep the invoices separate.',
    legal_docs: 'The filing date decides whether unpaid rent is taxed or not.',
    e9: 'A wrong form E9 means a wrong ENFIA for every year that follows, not just this one.',
  } as Record<string, string>,
  who: { app: 'We prepare it', owner: 'Needed from you', accountant: 'Your accountant does it' } as Record<string, string>,
  forms: { individual: 'Individual', sole_trader: 'Sole trader', partnership: 'OE / EE partnership', company: 'AE / EPE / IKE company' } as Record<string, string>,
  books: { none: 'No books', single_entry: 'Single-entry', double_entry: 'Double-entry' } as Record<string, string>,
  status: { rent_long: 'Leased', rent_short: 'Short-term rental', vacant: 'Vacant', own_use: 'Own use', renovation: 'Under renovation', for_sale: 'For sale', disputed: 'Legal dispute' } as Record<string, string>,
  yearStatus: (now: string, extra: string[]) => (extra.length ? `${now} today · during the tax year: ${extra.join(' and ')}` : now),
  /** Η φράση της κεφαλίδας: ίδιοι κανόνες με το `readiness` και το `dossierCompleteness`. */
  message: (p: { missing: number; blocking: number; bYours: number; yours: number; waitOwner: number; waitAcc: number; gaps: number }) => {
    if (p.missing === 0) return p.gaps > 0 ? `The documents are complete. ${p.gaps === 1 ? 'One gap remains' : `${p.gaps} gaps remain`} in the data.` : 'Your file is complete. You can send it to your accountant.';
    if (p.blocking === 0) {
      const t = p.waitOwner + p.waitAcc;
      const parts = [p.waitOwner ? `${p.waitOwner === 1 ? 'one of yours' : `${p.waitOwner} of yours`}` : '', p.waitAcc ? `${p.waitAcc === 1 ? 'one for your accountant' : `${p.waitAcc} for your accountant`}` : ''].filter(Boolean);
      return `The return has what it needs.${t ? ` ${parts.join(' and ')} can wait.` : ''}`;
    }
    const b = p.blocking === 1 ? 'One thing is missing' : `${p.blocking} things are missing`;
    if (p.bYours > 0) {
      const from = p.bYours === p.blocking ? (p.bYours === 1 ? 'from you' : 'all from you') : (p.bYours === 1 ? 'one from you' : `${p.bYours} from you`);
      return `The return still needs ${p.blocking === 1 ? 'one item' : `${p.blocking} items`}, ${from}.`;
    }
    if (p.yours > 0) return `${b} to complete the return, none of them yours. You have ${p.yours === 1 ? 'one open item' : `${p.yours} open items`} with no deadline.`;
    return `${b} to complete the return. Nothing is needed from you.`;
  },
  book: 'Property workbook',
  bookDesc: 'The open property’s accounts in one Excel file, in Greek, with its receipts numbered.',
  preparing: 'Preparing',
  downloaded: 'Downloaded',
  creating: 'Creating…',
  notesNotLoaded: 'Your file notes didn’t load',
  notesNotSaved: 'Your notes weren’t saved and will be lost if you close the page',
  inData: 'In your details',
  notInData: 'Missing from your details',
  canWait: 'Can wait',
  fromData: 'From your properties’ details.',
  missingFrom: (names: string) => `Missing from the details of: ${names}. Fill it in on the property’s details.`,
  forProps: (names: string) => `For: ${names}`,
  where: 'Where (myAADE menus in Greek): ',
  openMyaade: 'Open on myAADE',
  details: (title: string) => `Details: ${title}`,
  waitOpen: (n: number) => `Can wait (${n})`,
  waitDone: 'Can wait · all ready',
  done: (n: number) => `Done (${n})`,
  eyebrow: (year: number, n: number) => `For your accountant · ${year}${n > 1 ? ` · ${n} properties` : ''}`,
  summary: (doneN: number, waiting: number, total: number) => [
    doneN > 0 ? `${doneN === 1 ? `We already produce one of the ${total}` : `We already produce ${doneN} of the ${total}`} from your data.` : '',
    waiting > 0 ? `${doneN > 0 ? (waiting === 1 ? 'One more will follow' : `${waiting} more will follow`) : (waiting === 1 ? `We’ll produce one of the ${total}` : `We’ll produce ${waiting} of the ${total}`)} once you record income and expenses.` : '',
  ].filter(Boolean).join(' '),
  packLabel: 'What the pack contains',
  bookNote: 'The property workbook, under “⋯”, covers only the open property, with its receipts numbered.',
  bar: (done: number, total: number) => `Ready for the return: ${done} of ${total}`,
  stepsLeft: (n: number) => `${n === 1 ? 'One step' : `${n} steps`} to go`,
  nextVerb: { rent: 'Fill in the rent', expenses: 'Add categories', documents: 'See what’s missing', property: 'Open the details', mydata: 'Connect myDATA' },
  more: 'More',
  moreTitle: 'More: other exports for your accountant',
  retry: 'Try again',
  close: 'Close the list',
  open: 'See what your accountant will need',
  accountantPrepares: 'Your accountant prepares these from what you give them.',
  traps: 'Before you send it',
  trapIntro: (n: number) => (n === 1 ? 'One point that is costly when it goes wrong.' : `${n} points that are costly when they go wrong.`),
  basis: 'What this list is based on',
  form: 'Legal form',
  booksLabel: 'Books',
  booksNote: 'The balance sheet and the notes exist only in double-entry books. OE/EE partnerships move to double-entry above a turnover threshold.',
  within: (year: number) => `During ${year}`,
  flags: {
    hasRenovation: ['Renovation or improvement work was done', 'Adds the invoices and permits your accountant asks for.'],
    hasLoan: ['There is a loan on the property', 'You need the bank’s annual interest certificate.'],
    ownershipChanged: ['Something changed in ownership (purchase, sale, inheritance)', 'Then, and only then, form E9 is filed.'],
  } as Record<string, readonly [string, string]>,
  yourProps: 'Your properties',
  propsNote: 'Each property’s status decides what your accountant asks for. Change it from the property’s Overview.',
  disclaimer: 'The list says which documents are needed and who brings them. It doesn’t replace your accountant’s tax advice.',
  asked: (n: number) => (n === 1 ? 'Your accountant asked for' : `Your accountant asked for ${n} things`),
  sent: 'I sent it',
  notApplicable: 'Doesn’t apply',
  answer: {
    done: 'Your accountant sees that you sent it.',
    dismissed: 'Your accountant sees that it doesn’t apply.',
    undo: 'Undo',
    failed: 'Your answer wasn’t saved. Try again.',
  },
};

/**
 * Τα προχωρημένα εργαλεία (accounting/AdvancedTools.tsx). Οι προτάσεις
 * (lib/accounting/advisory.ts), οι αλλαγές του 2026 (updates2026.ts) και τα
 * ονόματα του λογιστικού σχεδίου μένουν ελληνικά, σημειωμένα `lang="el"`·
 * η κάρτα το λέει.
 */
const ADV_EN = {
  scaleBusiness: '2026 business income scale',
  scaleRent: 'Rental income tax scale',
  over: 'Over',
  consolidation: 'Portfolio consolidation',
  noOther: (year: number) => `No income on other properties for ${year}.`,
  progressive: ['Personal income tax is progressive on ', 'all', ' your rent together (as on form E1), not per property.'],
  totals: ['Total income', 'Total tax', 'Average rate'],
  tax: (amount: string) => `tax ${amount}`,
  deductibleTitle: 'Deductible expenses',
  deductible: ['Deductible', 'Not deductible'],
  deductNote: ['For an individual, expenses aren’t itemized. Under ', 'Business (Greek accounting standards)', ' they are fully deductible.'],
  deductHint: (rate: string, depr: string, interest: string) => `An individual with a long-term residential lease gets the ${rate} standard deduction instead of itemized expenses. As a business, expenses are itemized, along with equipment depreciation (${depr} a year) and loan interest (${interest} a year).`,
  advisory: 'Advice',
  advisoryCount: (n: number) => `${n === 1 ? 'One idea' : `${n} ideas`} on tax, financing and making the most of the property, from your own data. The ideas are in Greek.`,
  tone: { opportunity: 'Opportunity', action: 'Action', insight: 'Idea', caution: 'Caution' } as Record<string, string>,
  more: 'More',
  advisoryNote: 'Suggestions for information, not official advice.',
  advisoryHint: 'The suggestions don’t replace your accountant, lawyer or notary. For official conclusions and filings, ask a certified professional.',
  changes: 'What applies today',
  changesCount: (n: number) => `${n === 1 ? 'One current rule' : `${n} current rules`} for your profile. The rules are in Greek.`,
  effective: 'In force: ',
  ended: (date: string) => `Ended ${date}`,
  source: 'Source',
  changesNote: 'For information, with official sources.',
  changesHint: 'Rules change. Confirm on myAADE or gov.gr, or with your accountant.',
  xfer: 'Cost of buying and selling',
  xferSub: 'Taxes, notary and agent fees. An estimate before the transfer.',
  side: 'Side', buy: 'Buying', sell: 'Selling', buyPrice: 'Purchase price', sellPrice: 'Sale price',
  firstHome: 'First home',
  firstHomeHint: (limit: string) => `Transfer tax exemption up to ${limit}: tax only on what exceeds the limit.`,
  family: 'Family status', single: 'Single', married: 'Married', children: 'Children',
  limit: (limit: string) => `Exemption limit ${limit}`,
  agent: 'Agent',
  agentHint: 'Agent’s fee plus VAT.',
  residence: 'Buyer’s tax residence', residenceEu: 'EU/EEA', residenceNonEu: 'Outside the EU/EEA',
  contractDate: 'Final contract', today: 'Today',
  art42: 'Settling permanently in Greece',
  art42Hint: 'For a buyer tax-resident outside the EU/EEA only: a Greek, a person of Greek origin, an EU/EEA citizen, a refugee or a long-term resident who lives or will settle permanently in Greece (Article 42 of the Property Tax Code): the usual tax applies.',
  nonEuNote: (date: string, rate: string) => `From ${date}, transfer tax on a home bought by a tax resident outside the EU/EEA is ${rate} plus the municipal surcharge.`,
  xferLine: {
    vat: 'VAT on a new build', transferTax: 'Transfer tax', notary: 'Notary fees', lawyer: 'Lawyer', agent: 'Agent’s fee',
    cadastre: 'Land registry fees', certs: 'Certificates and fees', pea: 'Energy performance certificate (PEA)',
    buildingId: 'Electronic Building ID / engineer’s certificates', capitalGains: 'Capital gains tax',
  } as Record<string, string>,
  xferTotal: 'Total costs and taxes',
  cashOut: 'Total outlay',
  netProceeds: 'Net proceeds from the sale',
  xferNote: 'An indicative estimate. A notary or AADE sets the exact amounts.',
  xferHint: 'The rates are the current ones. Scaled notary fees, the objective value and exemptions are finalized by a notary, a lawyer or AADE. Capital gains tax is suspended.',
  givePrice: 'Enter a price to see the cost breakdown.',
  cash: 'Cash flow',
  noMoves: (year: number) => `No transactions for ${year}.`,
  out: 'Expenses', in: 'Income', net: 'Net flow', total: 'Total',
  month: (i: number) => MONTHS_EN[i] ?? '',
  trial: 'Double-entry trial balance',
  noTrial: (year: number) => `No receipts or payments for ${year} to build a trial balance.`,
  trialCols: ['Account code', 'Account (in Greek)', 'Debit', 'Credit', 'Balance'],
  totalsRow: 'Totals',
  balanced: 'Balanced',
  difference: (amount: string) => `Difference ${amount}`,
  cashBasis: 'Cash basis, under the Greek Accounting Standards.',
  cashBasisHint: 'The chart of accounts of Law 4308/2014, the one that feeds form E3. Every entry balances (debit equals credit), ready for your accountant to post. The mapping to the old chart of accounts travels in the Excel file.',
};

/** Το λογιστικό ημερολόγιο (JournalExport). Τα αρχεία και οι λογαριασμοί μένουν ελληνικοί. */
const JOURNAL_EN = {
  pickOne: 'Choose at least one property.',
  noLines: 'There are no income or expense entries for this period.',
  calcFailed: 'The calculation didn’t finish',
  exportFailed: 'The export didn’t finish',
  props: (n: number) => count(n, 'property', 'properties'),
  period: (year: number, month: number) => (month === 0 ? `${year}` : `${MONTHS_EN[month - 1]} ${year}`),
  checking: 'Checking…', recheck: 'Check again', check: 'Check the trial balance',
  exporting: 'Exporting…', getExcel: 'Download Excel', getCsv: 'Download CSV',
  title: 'Accounting journal',
  subtitle: 'Double-entry, ready for your accountant · Excel · CSV for accounting software · QuickBooks · Xero. The files and account names are in Greek.',
  periodLabel: 'Period', year: 'Year', month: 'Month', wholeYear: 'Whole year',
  monthName: (i: number) => MONTHS_EN[i] ?? '',
  properties: 'Properties', format: 'Format',
  label: { generic: 'Generic CSV' } as Record<string, string>,
  hint: { excel: 'Full book', epsilon: 'Fast Import (Excel)', generic: 'Journal entries' } as Record<string, string>,
  trial: 'Trial balance', balanced: 'Balanced', balancedWarn: 'Balanced · check', needsFix: 'Needs fixing', mismatch: 'Mismatch',
  collapse: 'Collapse', show: 'Show',
  trialPeriod: 'Trial balance for the period',
  cols: ['ACCOUNT', 'DEBIT', 'CREDIT', 'TOTALS'],
  debit: 'Debit', credit: 'Credit', balancedLow: 'balanced', mismatchLow: 'mismatch',
  checks: 'Detailed checks (in Greek)',
  suggestion: 'Suggestion:',
  ok: (n: number) => `${n} OK`, warn: (n: number) => `${n} to check`, fail: (n: number) => `${n} ${n === 1 ? 'error' : 'errors'}`,
  status: { pass: 'OK', warn: 'Check', fail: 'Error' } as Record<string, string>,
};

/** Τα αιτήματα πρόσβασης λογιστή (AccountantInvites). Συγκατάθεση: πιστή απόδοση. */
const INVITES_EN = {
  confirmTitle: (who: string) => `Let the account ${who} see your file?`,
  confirmBody: `${ACCOUNTANT_SEES_EN}\nAccept only if you know the sender. You can withdraw access at any time in Settings.`,
  confirm: 'Yes, give access',
  mfa: 'Giving your accountant access needs two-step verification. Turn it on in your Account, under Security, and try again.',
  linkNotCreated: 'The link for your accountant wasn’t created.',
  acceptFailed: 'Accepting didn’t go through.',
  replyFailed: 'Your reply wasn’t sent.',
  accepted: (who: string) => `The account ${who} can now see your file, read-only`,
  heading: (n: number) => (n === 1 ? 'A request to access your file' : `${n} requests to access your file`),
  only: 'Accept only if you know the sender. The address belongs to the account that is asking; the name was written by its owner.',
  asks: (claimed: string | null) => `${claimed ? ` · says “${claimed}”` : ''} · asks to see your file, read-only`,
  locked: (id: PlanId) => `The link for your accountant comes with the “${plan(id)}” plan and above.`,
  accept: 'Accept',
  no: 'No',
  // Το γραφείο από τον σύνδεσμο του οποίου γράφτηκε (20261230220000).
  firmTitle: (firm: string) => `Invitation from “${firm}”`,
  firmNote: 'If you accept, the firm sees your file, read-only.',
  firmConfirmTitle: (firm: string) => `Give “${firm}” access?`,
  firmConfirmBody: `${ACCOUNTANT_SEES_EN}\nAccept only if this is your accountant. You can withdraw access at any time in Settings.`,
  firmAccepted: 'Access given, read-only',
};

export const ACCOUNTING_EN = {
  invites: INVITES_EN,
  journal: JOURNAL_EN,
  adv: ADV_EN,
  dossier: DOSSIER_EN,
  tax: TAX_EN,
  docs: DOCS,
  ready: READY_EN,
  e2Find: E2_FIND_EN,
  greekFile: GREEK_FILE,

  /** Η εικόνα του μετρητή (YearReadyMeter). */
  meter: {
    label: 'Ready for your accountant',
    rentGroup: (n: number) => `${f.fn(n)} properties with months not collected`,
    yours: 'Tax year',
    ring: (done: number, total: number) => `${f.fn(done)} of ${f.fn(total)} ready`,
    yourYear: (headline: string, year?: number) => `Tax year${year ? ` ${year}` : ''}: ${headline}`,
    more: (n: number) => `${f.fn(n)} more`,
    /** Τα βήματα άλλων ακινήτων, μαζεμένα σε μία γραμμή στην αρχική. */
    othersNeed: (n: number) => n === 1 ? '1 property needs attention' : `${f.fn(n)} properties need attention`,
    otherProps: 'Other properties',
  },

  /** Το αρχείο της χρονιάς για τον λογιστή (YearReadyCard). */
  file: {
    button: 'File for your accountant',
    busy: 'Preparing…',
    title: 'In the format your accountant chose',
    withPack: 'Your accountant gets it with the pack.',
    desc: 'This year’s entries as a generic CSV.',
    failed: 'The file didn’t download. Try again.',
    doneByAccountant: 'Downloaded in the format your accountant works with.',
    done: 'Downloaded as a generic CSV.',
  },

  /** Το πακέτο ανά ΑΦΜ (MeetingPackCard). */
  pack: {
    eyebrow: (year: number) => `Pack for your accountant · ${year}`,
    contents: 'One pack per tax number (AFM): a one-page summary, form E2, the comparison with AADE’s pre-filled E2, amounts and receipts per property, short-term rentals, what is missing, and the year’s file in your accountant’s format. The files are in Greek, as your accountant needs them.',
    ownersFailed: 'The properties’ tax numbers didn’t load. Open Accounting again in a moment.',
    noOwners: 'The pack is made per taxpayer’s tax number (AFM). Set the owner’s tax number in ',
    afm: (afm: string) => `Tax number ${afm}`,
    properties: props,
    sent: (date: string, size: string | null) => ` · sent to your accountant on ${date}${size ? `, ${size}` : ''}`,
    notSent: ' · not sent yet',
    missing: (n: number) => ` · ${f.fn(n)} missing`,
    preparing: 'Preparing',
    download: 'Download pack',
    sending: 'Sending',
    sendAgain: 'Send again',
    send: 'Send to your accountant',
    noProperties: 'No properties found for this tax number.',
    downloaded: (year: number, files: number) => `The ${year} pack downloaded · ${count(files, 'file', 'files')}`,
    notPrepared: 'The pack wasn’t prepared. Try again.',
    shareFailed: 'The pack wasn’t sent. Try again.',
    sentOk: 'Pack sent. Your accountant finds it in their list.',
  },

  /** «Επεξεργασία στοιχείων» του ακινήτου (EditDetailsLink), μέσα σε πρόταση. */
  editLink: {
    fromMenu: 'Edit details, in the property’s menu',
    one: 'Edit details',
    oneTail: ' for the property',
    each: 'Edit details for each property: ',
    property: 'Property',
    more: (n: number) => ` and ${f.fn(n)} more`,
  },

  /** Η σύγκριση με το προσυμπληρωμένο Ε2 (E2ReconcileCard). */
  e2: {
    status: {
      match: 'Matches',
      differs: 'Differs',
      missing_in_aade: 'Missing from AADE',
      missing_in_app: 'Missing from the app',
      vacant: 'Vacant or no amount',
    } as Record<string, string>,
    source: { pdf: 'from a PDF', paste: 'by pasting', manual: 'by hand' } as Record<string, string>,
    exportFailed: 'The export didn’t finish. Try again.',
    nothingToExport: 'There is no property to export.',
    exported: (year: number, n: number) => `Form E2 ${year} downloaded · ${props(n)}. It is the schedule of property income you file with AADE; the file is in Greek, as AADE needs it.`,
    atakSaved: 'ATAK saved',
    atakNotSaved: 'The ATAK wasn’t saved',
    originalFailed: 'The original can’t be opened right now. Try again.',
    loadFailed: (year: number) => `Your details for form E2 ${year} didn’t load. That doesn’t mean they’re missing.`,
    retry: 'Try again',
    emptyTitle: 'Comparison with the pre-filled form E2',
    emptyHint: 'Once a property has an ATAK and recorded rent, you compare it here with the form E2 that AADE pre-fills, before you sign.',
    upload: 'Upload the pre-filled form E2',
    exporting: 'Exporting…',
    download: 'Download form E2 (in Greek)',
    downloadXlsx: 'Download form E2 (Excel, in Greek)',
    noAfmOne: 'One property without the owner’s tax number (AFM) is left out.',
    noAfmMany: (n: number) => `${props(n)} without the owner’s tax number (AFM) are left out.`,
    setIt: ' Set it in ',
    title: (year: number) => `Comparison with the pre-filled form E2 · ${year}`,
    intro: 'AADE, the Greek tax authority, sends form E2 pre-filled, often with mistakes. Upload it once and the app compares it, lease by lease, with your own details.',
    afmGroup: 'Taxpayer’s tax number',
    afmChip: (afm: string, n: number) => `Tax number ${afm} · ${props(n)}`,
    storedFailed: 'The saved pre-filled form didn’t load. That doesn’t mean it wasn’t uploaded.',
    perAfm: 'Form E2 is filed per tax number (AFM), and the comparison opens here once one is set. Set the owner’s tax number in ',
    notUploaded: (afm: string) => `The pre-filled form for tax number ${afm} hasn’t been uploaded yet.`,
    appHas: (amount: string, n: number) => `The app has ${amount} on ${props(n)}. You or your accountant can upload it.`,
    uploadShort: 'Upload form E2',
    aadeSays: 'AADE says',
    app: 'The app',
    difference: 'Difference',
    appAmount: (amount: string) => `App ${amount}`,
    notInApp: 'Not in the app',
    aadeAmount: (amount: string) => `AADE ${amount}`,
    notInAade: 'not at AADE',
    uploaded: (rows: number, source: string, byAccountant: boolean, date: string) =>
      `${count(rows, 'AADE row', 'AADE rows')} · uploaded ${source} ${byAccountant ? 'by your accountant' : 'by you'} on ${date}`,
    original: 'The original',
    replace: 'Replace',
    noAfmLeftOne: 'One property has no owner’s tax number (AFM) and is left out of the comparison.',
    noAfmLeftMany: (n: number) => `${props(n)} have no owner’s tax number (AFM) and are left out of the comparison.`,
    withoutAtak: 'Without an ATAK, AADE’s rows can only be matched by the tenant’s tax number.',
    atakSource: (digits: number) => ` The ATAK is ${digits} digits and is on form E9, your property register at AADE.`,
    fromE9: 'Fill in from form E9',
    searchPlaceholder: 'Name or address',
    searchLabel: 'Search properties without an ATAK',
    property: 'Property',
    digits: (n: number) => `${n} digits`,
    saving: 'Saving…',
    save: 'Save',
    noMatch: (q: string) => `No property matches “${q}”.`,
    fewer: 'Fewer',
    moreWithout: (n: number) => `+${props(n)} without an ATAK`,
    foot: 'Where the details don’t show which figure is right, you decide with your accountant. Here you see where they differ, why, and where to fix it.',
  },

  /** Το ανέβασμα του προσυμπληρωμένου Ε2 (E2PrefilledImport). */
  e2Import: {
    columns: ['Col. 13 · Leased', 'Col. 14 · Given at no cost', 'Col. 15 · Own use', 'Col. 16 · Unpaid rent'],
    pdfFailure: {
      encrypted: 'The PDF is password-protected and can’t be read. Copy the table from myAADE and paste it.',
      no_text: 'The PDF has no text: it is a scan or a photo. Copy the table from myAADE or fill in the rows by hand.',
      not_pdf: 'The file isn’t a PDF.',
    } as Record<string, string>,
    unreadRows: (n: number) => `Found ${count(n, 'row', 'rows')} with amounts, but none with an ATAK, tenant’s tax number or dates. Try entering it by hand.`,
    noTable: 'No form E2 table was found in the text. Copy the whole table, with its headings.',
    pdfUnread: 'The PDF couldn’t be read. Copy the table from myAADE and paste it.',
    pdfNotUploaded: 'The PDF didn’t upload. The rows are saved without the original.',
    notLinked: 'The link with the owner is no longer valid. Ask for a new link.',
    notSaved: 'The rows weren’t saved. Try again.',
    saved: (n: number, year: number) => `Saved ${count(n, 'row', 'rows')} of the ${year} pre-filled form`,
    title: (year: number) => `Pre-filled form E2 · ${year}`,
    subtitle: 'The rows of Table I as myAADE shows them, to compare with the app.',
    analyze: 'Analyze',
    continue: 'Continue',
    back: 'Back',
    saving: 'Saving…',
    saveRows: (n: number) => `Save ${count(n, 'row', 'rows')}`,
    sourceLabel: 'Where the pre-filled form comes from',
    sources: ['PDF', 'Paste', 'By hand'],
    pdfHint: (year: number) => `On myAADE, AADE’s online portal, open the E1 and E2 application, open your ${year} form E2 and print it to PDF. Upload the file here: the original stays in your files.`,
    reading: 'Reading…',
    pickPdf: 'Choose the PDF',
    pasteHint: 'On myAADE, select the whole form E2 table, with its Greek headings, copy it and paste it here.',
    pasteLabel: 'The pre-filled table',
    manualKnown: (n: number) => `You start with ${n === 1 ? 'the ATAK of the property' : `the ${n} ATAKs of the properties`} in the app. Next to each one, write what myAADE shows.`,
    manualBlank: 'Write one row for each row of Table I that myAADE shows.',
    afmLabel: 'Taxpayer’s tax number (AFM)',
    nineDigits: '9 digits',
    afmInvalid: 'Write the tax number of the taxpayer on the form E2: 9 digits, with a valid check digit.',
    afmUnknown: (afm: string, list: string) => `${afm} isn’t the owner’s tax number on any property in the app (${list}). The comparison will only show rows saved under those.`,
    afmClash: (theirs: string, ours: string) => `The file shows taxpayer tax number ${theirs}. The rows will be saved under ${ours}: check that it is the right form.`,
    yearClash: (theirs: number, ours: number) => `The file is for ${theirs}. This saves ${ours}: change the year and try again.`,
    unread: (n: number) => `${n === 1 ? 'One row with an amount wasn’t' : `${n} rows with amounts weren’t`} recognized. If a row is missing below, add it by hand.`,
    check: (n: number) => `${n === 1 ? 'One row needs' : `${n} rows need`} checking: a field was read from its position, not from a heading.`,
    row: (i: number) => `Row ${i}`,
    checkBadge: 'Check',
    removeRow: (i: number) => `Remove row ${i}`,
    elevenDigits: '11 digits',
    tenantAfm: 'Tenant’s tax number',
    months: 'Months',
    monthlyRent: 'Monthly rent',
    share: 'Share',
    gross: 'Gross',
    column: 'Amount column',
    declRef: 'Lease declaration no.',
    addRow: 'Add a row',
    total: (amount: string, afm: string | null, year: number) => `Total of the rows: ${amount}. Saving replaces what was uploaded for ${afm ? `tax number ${afm}` : 'the taxpayer’s tax number'} and ${year}.`,
  },

  /** Η Λογιστική: κεφαλίδα, μενού, άδεια χρονιά, σύνδεσμος λογιστή. */
  screen: {
    title: 'Accounting',
    readFailed: 'Your financial data didn’t load',
    readFailedBody: 'Income, expenses and stays didn’t load. Don’t export form E2, a rent certificate or your accountant’s file before they do: they would come out with zeros. Your data hasn’t been lost.',
    retry: 'Try again',
    coOwned: (pct: string) => `Co-ownership ${pct}`,
    coOwnedLabel: 'Co-ownership',
    coOwnedHint: 'Every amount here is your own share, not the whole property’s. Expenses you marked as shared keep their own percentage.',
    taxation: 'Taxation',
    personal: 'Personal rent',
    personalTitle: (rate: string) => `Article 40: its own scale, with a ${rate} standard deduction`,
    business: 'Through a business',
    businessTitle: 'Article 15 or the corporate rate, when the property belongs to the business',
    more: 'More',
    moreTitle: 'Reports and actions',
    print: ['Download accounting report', 'Income, tax and net in a PDF for your accountant. The report is in Greek.'],
    bookItem: ['Property workbook', 'The open property’s accounts in Excel, with its documents numbered.'],
    e2Item: ['E2 in Excel', 'The E2 from your recorded data.'],
    official: ['Download verifiable report', 'A PDF with a document number and QR code, so your accountant can check it hasn’t changed. In Greek.'],
    adjust: ['Rent increase', 'A legal notice to the tenant, with an electronic signature'],
    builder: ['Build a report', 'A custom report for the whole portfolio'],
    bank: ['Import from your bank', 'Upload an account statement and match rent payments automatically'],
    split: ['Split between owners', 'Net per co-owner, with a management fee'],
    prevYear: 'Previous year',
    nextYear: 'Next year',
    start: (year: number) => `Start your accounting for ${year}`,
    startHintLabel: 'What you get',
    startHintIncome: (noun: string) => `Record ${noun} and expenses. From them come your tax, your cash balance and the reports for your accountant.`,
    startHint: 'Record the property’s expenses. From them come your cash balance and the reports for your accountant.',
    newExpense: 'New expense',
    /** Το έσοδο κάθε κατάστασης (lib/property/visibility `incomeEntry`), ανά καρτέλα. */
    income: {
      tenant: ['Record rent', 'rent'],
      clients: ['Record a stay', 'stays'],
      pricing: ['Price per night', 'the price per night'],
    } as Record<string, readonly [string, string]>,
    excel: ['Download only the Excel file', 'Transactions and the income statement in one file, in Greek. It is already in the property workbook.'],
    journal: 'Journal entries',
    journalOn: 'The journal and a CSV export (generic, QuickBooks, Xero), in Greek.',
    journalLocked: (id: PlanId) => `Journal entries and the double-entry trial balance come with the “${plan(id)}” plan and above.`,
    linkReady: 'The link is ready',
    send: 'Copy link',
    sendTitle: 'A read-only link, with no passwords and no email. It covers all your properties.',
    sendLocked: (id: PlanId) => `Comes with the “${plan(id)}” plan and above, like the form E2 export.`,
    linkLabel: 'Accountant link',
    copied: 'Copied',
    copy: 'Copy',
    openPortal: 'Open the link',
    copyFailed: 'The link wasn’t copied. The browser didn’t allow access to the clipboard.',
    revoked: 'The old link was canceled and your accountant was signed out.',
    scope: ['Read-only access to ', 'all', ' your properties, not just this one.'],
    until: (date: string) => ` Valid until ${date}.`,
    revoke: 'Revoke',
    revokeTitle: 'Cancels the current link and creates a new one. The old link stops working at once, and any accountant who had opened it loses access.',
    linkNotCreated: 'The link for your accountant wasn’t created.',
    linkNotRevoked: 'The link wasn’t revoked.',
    insecure: 'The browser can’t create a secure link. Try again over a secure connection (https).',
    mfa: 'Giving your accountant access needs two-step verification. Turn it on in your Account, under Security, and try again.',
  },
};

export type AccountingEn = typeof ACCOUNTING_EN;
