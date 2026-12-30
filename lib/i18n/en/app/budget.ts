// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΡΟΫΠΟΛΟΓΙΣΜΟΣ ΣΤΑ ΑΓΓΛΙΚΑ (app/dashboard/components/BillsBudget.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Η οθόνη, τα φύλλα της (στόχος μήνα, κατηγορία, νέα κατηγορία), οι
// παρατηρήσεις και τα μηνύματα του `useBudget` και τα γραφήματα. Τα ονόματα
// των κατηγοριών είναι τα ίδια με τις Δαπάνες (lib/i18n/en/app/categories.ts).
// Ο,τι μετονόμασε ο χρήστης δείχνεται όπως το έγραψε.
//
// ΚΑΝΕΝΑ ΨΗΦΙΟ ΓΡΑΜΜΕΝΟ ΜΕ ΤΟ ΧΕΡΙ: τα ποσά φτάνουν μορφοποιημένα από την οθόνη.
// Φτάνει μόνο στα αγγλικά, με δυναμικό import() (lib/i18n/appEn.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import { STR_BUSINESS_EN } from '@/lib/i18n/en/app/strBusiness';
import { CATEGORY_EN } from '@/lib/i18n/en/app/categories';
import { MONTHS_EN } from '@/lib/i18n/en/dates';

const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const list = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export const BUDGET_EN = {
  strBusiness: STR_BUSINESS_EN,
  /** Οι δέκα κατηγορίες του Προϋπολογισμού (BUDGET_BUCKETS), με τα ονόματα των Δαπανών. */
  cats: {
    electricity: CATEGORY_EN.electricity,
    water: CATEGORY_EN.water,
    internet: CATEGORY_EN.internet,
    heating: CATEGORY_EN.heating,
    insurance: CATEGORY_EN.insurance,
    subscriptions: CATEGORY_EN.subscription,
    services: 'Services and ENFIA',
    common: CATEGORY_EN.common,
    maintenance: CATEGORY_EN.repair,
    other: 'Other expenses',
  } as Record<string, string>,
  /** Ποιος πληρώνει μια δαπάνη που εξαιρείται, με τη σειρά του PAYERS (budget/model.ts). */
  payers: ['Family', 'Tenant', 'Insurer', 'Someone else'] as const,
  month: (i: number) => MONTHS_EN[i] ?? '',
  monthShort: (i: number) => MONTHS_SHORT_EN[i] ?? '',
  monthYear: (ym: string) => `${MONTHS_EN[Number(ym.slice(5, 7)) - 1] ?? ''} ${ym.slice(0, 4)}`,

  // ── Κεφαλίδα ──
  title: 'Budget',
  note: 'Totals count bills and expenses together, in the month of their date. Unpaid items count too and are marked “pending”.',
  howWeCount: 'How we count',
  monthGroup: 'Month',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  today: 'Today',
  saving: 'Saving…',
  newExpense: 'New expense',

  // ── Σφάλμα, παράδειγμα, κενό ──
  loadFailedTitle: 'Your budget didn’t load',
  loadFailedBody: 'Your amounts aren’t zero, we just can’t see them right now. Check your connection and try again.',
  retry: 'Try again',
  demoLeftover: 'There are sample expenses from an older version of the app.',
  removing: 'Removing…',
  removeSample: 'Remove samples',
  emptyTitle: 'Start with a monthly target',
  emptyBody: 'Set how much you want to spend on the property each month, or record your first expense with “New expense”. You’ll see here where the money goes.',
  setTarget: 'Set a monthly target',
  seeExample: 'See an example',
  exampleTitle: 'An example budget',
  exampleSub: 'Nothing is saved and your expenses aren’t touched.',
  closeExample: 'Close the example',

  // ── «Ξόδεψες X από Y» ──
  parts: { deductions: 'income deductions', fixed: 'fixed costs', loan: 'loan installment' },
  list,
  forMonth: 'This month’s share',
  spent: 'Spent',
  whereFrom: 'Where this comes from',
  breakdown: (recorded: string, share: string) => `Recorded ${recorded} · monthly share of what isn’t recorded yet ${share}`,
  changeTarget: 'Change target',
  of: 'of ',
  noTarget: 'no target',
  ofTarget: (pct: string) => `${pct} of target`,
  over: (v: string) => `Over by ${v}`,
  left: (v: string) => `${v} left`,
  pace: 'At the pace so far, the month ends at ',
  paceEnd: '.',
  carry: (month: string) => `Carried over from ${month} `,
  available: ' · actually available ',
  cashLabel: { pro: 'Cash flow this month', owner: 'Left this month', cost: 'Monthly cost of the property' },
  heroLines: { income: 'Income', fixed: 'Fixed costs', loan: 'Loan payment' },
  cashInfo: {
    income: (short: boolean, income: string, parts: string) => `${short ? 'Payouts' : 'Rent'} ${income}${parts ? ` minus ${parts}` : ''}.`,
    costs: (parts: string) => `${parts}.`,
    waterfall: 'Payouts after the platform fee and the tax estimate, minus fixed costs and the loan installment. An estimate.',
    rent: 'This month’s rent minus fixed costs and the loan installment, before tax. An estimate.',
    fixed: 'This month’s fixed costs (electricity, water, heating, phone, insurance, subscriptions, building charges) and the loan installment.',
  },

  // ── «Θέλουν προσοχή» ──
  attention: 'Needs your attention',
  unpaid: 'Unpaid',
  overdue: (n: number) => `${n} overdue`,
  pending: (n: number) => `${n} not yet due`,
  overCats: (n: number) => `${n} ${n === 1 ? 'category' : 'categories'} over target`,
  reminder: 'You’ll get a reminder by email and in the Calendar.',
  strWarn: (n: number, from: number) => [`You have `, `${n} short-term rental properties`, `. From ${from} upward, the activity counts as a business, with VAT, EFKA (social security) and advance tax payments. See Accounting or ask your accountant.`] as const,

  // ── Κατηγορίες ──
  byCategory: 'By category',
  byCategoryInfo: 'Tap a category to see its transactions, change its target or exclude something. Changes save automatically.',
  projectedOver: 'projected to go over',
  overSr: (v: string) => `, over by ${v}`,
  noTargetSr: ', no target',
  hiddenCats: 'Hidden categories',
  noActivity: 'No transactions this month.',
  newCategory: 'New category',
  fewer: 'Fewer categories',
  showIdle: (n: number) => `Show ${n} with no transactions`,

  // ── Φύλλο κατηγορίας ──
  ofTargetSub: (target: string) => ` of ${target}`,
  noTargetSub: ', no target',
  removeCategory: 'Remove category',
  done: 'Done',
  monthlyTarget: 'Monthly target',
  leaveEmpty: 'Leave empty for a category without a target.',
  averageCta: (v: string) => `Use the average: ${v}`,
  name: 'Name',
  monthTx: 'This month’s transactions',
  monthTxHint: 'Switch off anything that shouldn’t count, for example if someone else paid for it.',
  noTx: 'No transactions in this category.',
  pendingTag: ' · pending',
  countsOnly: (v: string) => ` · counts ${v}`,
  notCounted: ' · not counted',
  countsToggle: (name: string) => `${name}: counts toward the budget`,
  reason: 'Reason',
  noReason: 'No reason',
  paidBy: (p: string) => `Paid by: ${p}`,
  excludedAmount: 'Amount to exclude',
  emptyExcludes: 'Leave empty to exclude it in full.',

  // ── Στόχος μήνα ──
  targetSaved: 'Monthly target saved',
  targetRemoved: 'Overall target removed',
  targetTitle: 'Monthly target',
  noOverall: 'No overall target',
  save: 'Save',
  howMuch: 'How much you want to spend a month',
  avgLast: 'The average of recent months is ',
  sumCats: 'Your category targets add up to ',
  withoutOverall: 'Without an overall target, we use the sum of your category targets.',

  // ── Νέα κατηγορία ──
  newCatTitle: 'New category',
  cancel: 'Cancel',
  add: 'Add',
  catName: 'Category name',
  catPlaceholder: 'Cleaning, security',
  restore: 'Or bring back one you removed',

  // ── Ετήσια εικόνα, επαναλαμβανόμενες ──
  annual: 'This year',
  ytd: 'Since the start of the year',
  yearPace: 'At this pace, the year ends at',
  yearForecast: 'Expected for the year',
  yearRecorded: 'Recorded for the year',
  yearForecastInfo: 'Month by month: what was recorded; for this month and the months ahead, each contract at its monthly amount or what has already been entered, whichever is higher, plus anything entered outside a contract.',
  chart: {
    chart: (year: string) => `Expenses by month, ${year}`, expected: 'expected', target: 'Target', none: 'no expenses',
    max: 'highest', dashed: 'Dashed: expected.',
    source: (year: string, date: string) => `Source: expenses and bills ${year}${date ? ` · updated ${date}` : ''}`,
  },
  uncontracted: 'found, no contract',
  createContract: 'Create contract',
  fixedTotal: 'Fixed costs per month',
  yearTarget: 'Target for the year',
  cadence: { monthly: 'Every month', bimonthly: 'Every two months', quarterly: 'Every three months', yearly: 'Every year', irregular: 'Irregular' } as Record<string, string>,
  recurring: 'Recurring charges',
  recurringInfo: 'Subscriptions and fixed costs found in your recorded expenses, when the same provider repeats over several months.',
  perMonth: '/month',
  perYear: '/year',
  next: (date: string) => ` · next ${date}`,
  allYear: 'All together, per year',

  // ── Περισσότερα ──
  week: 'This week',
  exclusions: (n: number) => `Exclusions (${n})`,
  exclusionsInfo: 'Transactions that don’t count toward the budget, for example because someone else paid. You exclude a transaction from its category sheet.',
  excludedOf: (excl: string, total: string) => ` · ${excl} of ${total} excluded`,
  countIt: 'Count it',
  observations: 'Observations',
  notNow: 'Not now',
  grossToNet: 'From gross to net',
  grossToNetInfo: 'This month’s short-term rental income minus the platform fee, the climate crisis resilience fee per night, management and the tax estimate. An estimate: you can change the assumptions below.',
  nights: (n: number, formatted: string) => (n === 1 ? '1 night' : `${formatted} nights`),
  wf: { gross: 'Gross income', platform: 'Platform fee', climate: 'Climate fee', mgmt: 'Management', tax: 'Tax set aside (estimate)' },
  missingNights: 'Nights missing',
  netNoFee: 'Net (without the fee)',
  net: 'Net',
  netPerNight: 'Net per night ',
  margin: 'Margin ',
  assume: { platform: 'Platform fee %', mgmt: 'Management %', tax: 'Tax rate %' },
  investment: 'Investment return',
  investmentInfo: (onPurchase: boolean) => `Net operating income: income minus operating expenses, before the loan installment. Cash flow: that minus the installment. Net yield: net operating income / ${onPurchase ? 'purchase price' : 'current value'}, before tax. Cash-on-cash return: cash flow / equity. Indicative, on an annual basis.`,
  noi: 'Net operating income',
  cashFlow: 'Cash flow',
  netYield: 'Net yield before tax',
  onPurchase: 'on purchase price',
  onValue: 'on current value',
  preTax: 'before tax',
  coc: 'Cash-on-cash return',
  cocNeeds: 'needs purchase price and down payment',
  business: 'Business obligations',
  businessBody: 'As a business, besides income tax you have monthly EFKA (social security) contributions, advance tax for the next year and, if you provide services, VAT. The exact amounts are in Accounting.',
  settings: 'Settings',
  notifyTitle: 'Alert when over target',
  notifyDesc: 'A message when a category goes over its target, by email and in the Calendar.',
  rolloverTitle: 'Carry over the balance',
  rolloverDesc: 'Whatever is left over or short carries into the next month.',
  allocation: 'Split by category',
  split: { data: 'Data by category', category: 'Category', amount: 'Amount', share: 'Share', total: 'Total' },
  more: 'More',

  // ── Γραφήματα ──
  otherCats: 'Other categories',
  total: 'TOTAL',

  // ── useBudget: μηνύματα και παρατηρήσεις ──
  catFallback: 'Category',
  removed: (label: string, custom: boolean) => `Category “${label}” removed. ${custom ? 'Anything spent there now counts under “Other expenses”.' : 'Anything spent there now counts under hidden categories.'}`,
  undo: 'Undo',
  saveFailed: 'Your budget targets weren’t saved',
  samplesFailed: 'The samples weren’t deleted',
  insightProjected: (label: string) => `At the current pace, “${label}” will go over its target before the end of the month.`,
  insightTrend: (pct: string, up: boolean) => `At the pace so far, the month will end ${pct} ${up ? 'above' : 'below'} the three-month average.`,
  insightBiggest: (label: string, v: string) => `This month’s largest spending is in “${label}”, at ${v}.`,
  spanAll: (n: number) => `over the last ${n} months`,
  spanSome: (n: number, of: number) => `in ${n} of the last ${of} months`,
  sugAbove: (label: string, avg: string, span: string, target: string) => `“${label}” averaged ${avg} ${span}, above its ${target} target.`,
  sugBelow: (label: string, avg: string, span: string, target: string) => `“${label}” averaged ${avg} ${span}, below its ${target} target.`,
  sugSet: (v: string) => `Set target to ${v}`,
  sugUpdated: (label: string) => `Target for “${label}” updated`,
  sugTotal: (total: string, sum: string) => `Your overall monthly target (${total}) differs from the sum of your categories (${sum}).`,
  sugAligned: 'Overall target aligned',
  overTitle: (labels: string) => `Over budget: ${labels}`,
};

export type BudgetEn = typeof BUDGET_EN;
