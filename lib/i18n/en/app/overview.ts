// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΠΙΣΚΟΠΗΣΗ ΣΤΑ ΑΓΓΛΙΚΑ (app/dashboard/components/OverviewTab.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Η κορυφή της Επισκόπησης: το ποσό της κεφαλίδας, το «Τι χρειάζεται τώρα»
// με ό,τι το γεμίζει (υποχρεώσεις, παρατηρήσεις, βήματα ρύθμισης), το Ταμείο
// και το «Από πού ξεκινάς». Οροι από το docs/i18n/GLOSSARY-EN.md.
//
// ΚΑΝΕΝΑ ΨΗΦΙΟ ΓΡΑΜΜΕΝΟ ΜΕ ΤΟ ΧΕΡΙ. Κάθε ποσό, ποσοστό και ημερομηνία φτάνει
// εδώ ως αριθμός από τον κώδικα που το υπολογίζει και γράφεται με το
// `APP_FMT` (lib/i18n/en/app/format.ts). Οι τίτλοι των φορολογικών υποχρεώσεων βγαίνουν από το ΕΙΔΟΣ
// τους (lib/i18n/en/deadlines.ts), όχι από το ελληνικό κείμενο.
//
// Φτάνει μόνο στα αγγλικά, με δυναμικό import() (lib/i18n/appEn.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import { STR_BUSINESS_EN } from '@/lib/i18n/en/app/strBusiness';
import { APP_FMT } from '@/lib/i18n/en/app/format';
import { NET_HERO_LABEL } from '@/lib/facts/labels';
import { athensParts, athensTime } from '@/lib/core/time';
import { obligationTitleEn } from '@/lib/i18n/en/deadlines';
import { categoryEn } from '@/lib/i18n/en/app/categories';
import { BY_SLUG, resolveCategory } from '@/lib/expenses/taxonomy';
import { monthYearEn, MONTHS_EN } from '@/lib/i18n/en/dates';
import type { TaxDeadlineRow } from '@/lib/onboarding/firstTax';
import type { TaxObligation } from '@/lib/tax/greekTaxCalendar';
import type { ForecastCopy } from '@/lib/home/forecast12';

// Ποσά «1.234,50€» και ημερομηνίες «02/11/2026», όπως στα ελληνικά (format.ts).
const f = APP_FMT;
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/** «today», «in 3 days», «3 days ago»: η προθεσμία σε λέξεις (lib/facts/deadlines.ts, dueText). */
export function dueTextEn(d: number | null | undefined): string | null {
  if (d == null || !Number.isFinite(d)) return null;
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d === -1) return 'yesterday';
  return d > 1 ? `in ${days(d)}` : `${days(-d)} ago`;
}

/** Τα κείμενα των παρατηρήσεων (lib/insights/engine.ts), ένα ανά αναγνωριστικό. */
export const INSIGHTS_EN = {
  /** Το όνομα της καρτέλας «Απόδοση», όπως στο μενού (lib/i18n/en/app/shell.ts). */
  tabRoi: 'Returns',
  insuranceExpired: (d: number) => ({ title: 'The property’s insurance has expired', detail: `It expired ${dueTextEn(d)}. Renew it so the property isn’t left uncovered.` }),
  insuranceSoon: (d: number) => ({ title: 'The insurance expires soon', detail: `In ${days(d)}. Renew it in time so the property isn’t left uncovered.` }),
  leaseExpired: (d: number) => ({ title: 'The lease has expired', detail: `It expired ${dueTextEn(d)}. Renew it or sign a new lease.` }),
  leaseSoon: (d: number) => ({ title: 'The lease ends soon', detail: `In ${days(d)}. A good time to talk to the tenant about renewing or adjusting the rent.` }),
  billsOverdue: (n: number, total: number) => ({ title: `${n} overdue ${n === 1 ? 'bill' : 'bills'}`, detail: 'The payment date has passed. Pay them to avoid surcharges or a supply cut-off.', metric: total > 0 ? f.fe(total) : undefined }),
  billsUnpaid: (n: number) => ({ title: `${n} unpaid ${n === 1 ? 'bill' : 'bills'}`, detail: 'Waiting for payment. Settle them while there is time.' }),
  tasksOverdue: (n: number) => ({ title: `${n} maintenance ${n === 1 ? 'task' : 'tasks'} overdue`, detail: 'Maintenance on time costs much less than a breakdown. See what is pending.' }),
  chkOverdue: (n: number) => ({ title: `${n} overdue ${n === 1 ? 'to-do' : 'to-dos'}`, detail: n === 1 ? 'Its deadline has passed.' : 'Their deadline has passed.' }),
  warrantySoon: (n: number, name: string | null, d: number) => ({
    title: n === 1 ? 'An appliance’s warranty is ending' : `${n} warranties are ending`,
    detail: `${name ? `“${name}”: ` : ''}${days(d)} of warranty left. If something isn’t right, the repair is covered now.`,
  }),
  vacant: (rent: number) => ({ title: 'The property is vacant', detail: `Each month without a tenant is about ${f.fe(rent)} of lost income. If you are looking, first see what rent your area gets.`, metric: `${f.fe(rent)}/month` }),
  vacantShort: () => ({ title: 'Open dates', detail: 'Gaps between bookings are normal. Before high season, review your price, photos and reviews.' }),
  energy: (total: number) => ({ title: 'Electricity takes a large share of your costs', detail: 'Electricity prices change often. Comparing providers shows whether a cheaper tariff fits your consumption.', metric: f.fe(total) }),
  spendSpike: (category: string, overPct: number, amount: number, usual: number, basedOn: number, more: number, excess: number) => ({
    title: `${categoryEn(category)}: ${f.fpRate(overPct)} above your usual`,
    detail: `Last month ${f.fe(amount)} against ${f.fe(usual)}, the median of the previous ${basedOn} months with spending in this category.`
      + (more > 0 ? ` ${more === 1 ? 'One more category' : `${more} more categories`} went over.` : '')
      + ' If it is a wrong charge, there is still time to raise it.',
    metric: `+${f.fe(excess)}`,
  }),
  yieldStrong: (y: number, tab: string) => ({ title: 'Strong return', detail: `From what you have recorded, the property returns ${f.fp(y)} net a year. The comparison with your area is in “${tab}”.`, metric: f.fp(y) }),
  yieldLow: (y: number, tab: string) => ({ title: 'There is room in the return', detail: `The net return is ${f.fp(y)}. See in “${tab}” what your area gets and which costs bring it down.`, metric: f.fp(y) }),
  loanNegative: (leased: boolean, rent: number, payment: number, short: number, cash: number) => ({
    title: 'The loan payment is more than the property leaves',
    detail: `With ${leased ? 'rent' : 'target rent'} of ${f.fe(rent)} and a loan payment of ${f.fe(payment)}, you are ${f.fe(short)} short each month after costs. Costs are this year’s monthly average.`,
    metric: `${f.feSigned(cash)}/month`,
  }),
  loanPositive: (leased: boolean, payment: number, cash: number) => ({
    title: leased ? 'The rent covers the loan payment' : 'The target rent covers the loan payment',
    detail: `After the loan payment of ${f.fe(payment)} and costs, ${f.fe(cash)} is left each month, based on this year’s average.`,
    metric: `${f.fe(cash)}/month`,
  }),
  /** Τα στοιχεία που λείπουν, με τη σειρά του κώδικα: αξία, εμβαδόν, ταχυδρομικός κώδικας. */
  profileIncomplete: (missing: readonly ('value' | 'sqm' | 'postal')[]) => {
    const words = missing.map(m => ({ value: 'the value', sqm: 'the floor area', postal: 'the postcode' })[m]);
    const list = words.length === 1 ? words[0] : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
    return { title: 'Property details are missing', detail: `Add ${list} so returns and comparisons come out right. It takes a minute.` };
  },
  noExpenses: () => ({ title: 'Start with one photo', detail: 'Take a photo of a bill or a receipt; the expense goes into the right category by itself.' }),
  stale: (n: number) => ({ title: 'It has been a while since you recorded anything', detail: `${days(n)} without a new entry. A photo of the next bill keeps the picture up to date.` }),
};
export type InsightsEn = typeof INSIGHTS_EN;

/** Οι υποχρεώσεις του ακινήτου (app/dashboard/components/obligations.ts). */
export const OBLIGATIONS_EN = {
  taxTitle: (o: TaxObligation) => obligationTitleEn(o),
  enfiaOwn: (annual: number) => `The ENFIA you recorded: ${f.fe(annual)} a year.`,
  insurance: (company: string | null) => ({ title: `Insurance expires${company ? `, ${company}` : ''}`, note: 'Renew the policy before it expires so the property isn’t left uncovered.' }),
  leaseEnd: { title: 'Lease ends', note: 'Start talking about renewal or a rent adjustment about two months before.' },
  leaseDecl: { title: 'Lease declaration (AADE)', note: 'Every new or changed lease is declared online to AADE, the Greek tax authority, by the end of the month after it starts.' },
  leaseTermination: { title: 'Declare the end of the lease to AADE', note: 'The tenant left before the lease ended. The end is declared online to AADE by the end of the month after they moved out, otherwise the lease stays active on myAADE.' },
  maintenance: (task: string, item: string | null, cost: number | null) => ({
    title: `Maintenance, ${task}${item ? `, ${item}` : ''}`,
    note: cost ? `Scheduled equipment maintenance. Estimated cost ${f.fe(cost)}.` : 'Scheduled equipment maintenance.',
  }),
};
export type ObligationsEn = typeof OBLIGATIONS_EN;

// ═══ ΟΙ ΕΠΟΜΕΝΟΙ 12 ΜΗΝΕΣ (ForecastCard.tsx, lib/home/forecast12.ts) ═══════════
const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
/** 1st, 2nd, 3rd, 4th, 11th, 12th, 21st. */
const ordinal = (n: number): string => {
  const t = n % 100;
  return `${n}${t >= 11 && t <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
};
const cadence = (m: number): string => (m === 1 ? 'every month' : m === 2 ? 'every two months' : m === 3 ? 'every three months'
  : m === 6 ? 'every six months' : m === 12 ? 'every year' : `every ${m} months`);

/** Οι γραμμές της πρόβλεψης: ονόματα, πηγές και εξηγήσεις των κενών. */
const FORECAST_COPY_EN: ForecastCopy = {
  rent: 'Rent',
  stay: 'Booking',
  stayExpected: 'Stays',
  stayHistory: year => `from the ${year} stays`,
  rentInstalment: 'rent installment',
  lease: months => (months ? `lease, ${months}-month installment` : 'lease'),
  owedHint: due => `Was due ${due}. It’s listed under “Owed to you” above.`,
  vacancyHint: end => `The lease ends on ${end}.`,
  unrecordedHint: due => `This installment was due ${due} and hasn’t been marked as received. Mark it in Tenants.`,
  enfia: 'ENFIA',
  enfiaSource: (k, y) => (k === 'actual' ? `ENFIA assessment notice ${y}`
    : k === 'declared' ? 'the declared amount'
    : k === 'lastYear' ? 'last year’s amount'
    : k === 'market' ? 'estimate from the market value'
    : 'estimate from the property details'),
  incomeTax: 'Income tax',
  incomeTaxSource: (st, T) => (st ? `income tax assessment notice ${T}` : `rental income tax estimate ${T}`),
  incomeTaxMissing: (future, T) => (future
    ? `The ${T} assessment notice will give the amount once it’s issued.`
    : `The ${T} assessment notice is missing. Scan it to add the amount.`),
  instalment: (name, no, count) => (count === 1 ? `${name}, paid in one installment`
    : no === 12 ? `${name}, last installment`
    : no === count ? `${name}, ${ordinal(no)} and last installment`
    : `${name}, ${ordinal(no)} installment`),
  loan: bank => (bank ? `Loan installment (${bank})` : 'Loan installment'),
  loanSource: k => (k === 'fixed' ? 'loan agreement' : k === 'variable' ? 'at today’s rate' : 'no start date'),
  insurance: 'Insurance renewal',
  insuranceSource: 'same premium as the current policy',
  insuranceMissing: exp => `Your insurance expires on ${exp}. Enter the premium to add the amount.`,
  billSource: 'recorded bill',
  billPeriod: (base, period) => `${base} (for ${MONTHS_EN[period]})`,
  recurringSource: every => `estimate from your recent bills, usually ${cadence(every)}`,
};

export const OVERVIEW_EN = {
  strBusiness: STR_BUSINESS_EN,
  /** Οι επόμενοι 12 μήνες: η κάρτα «Forecast: the month with the lowest net» (ForecastCard.tsx). */
  /** Η κατηγορία της δαπάνης στους 12 μήνες της αρχικής (YearFlow.tsx). */
  category: categoryEn,
  forecast: {
    copy: FORECAST_COPY_EN,
    /**
     * Λογαριασμός χωρίς τίτλο και προμηθευτή παίρνει το ελληνικό όνομα της
     * κατηγορίας του (`entryName`): στα αγγλικά, το αγγλικό. Ό,τι έγραψε ο
     * χρήστης («ΔΕΗ», «Νερό σπιτιού») μένει όπως το έγραψε.
     */
    lineLabel: (label: string) => {
      const slug = resolveCategory(label);
      return slug && BY_SLUG[slug]?.label === label ? categoryEn(slug) : label;
    },
    /** Ο μήνας με λέξεις: 0 = January. */
    month: (i: number) => MONTHS_EN[i] ?? '',
    monthShort: (i: number) => MONTHS_SHORT_EN[i] ?? '',
    note: 'Based on the leases, installments and bills already in the app. We don’t know your bank balance, so each month starts from zero. Anything already overdue is shown further up.',
    how: 'How this is calculated',
    gap: { vacancy: 'possible vacancy', missing: 'missing', unrecorded: 'unknown', owed: 'overdue' } as Record<string, string>,
    steps: { tenant: 'Add a lease', loan: 'Add a loan', accounting: 'Enter your ENFIA' } as Record<string, string>,
    region: 'Next 12\u00a0months',
    title: 'Forecast: the month with the lowest net',
    titleNone: 'Next 12\u00a0months',
    /** Βραχυχρόνια χωρίς ιστορικό: κατάταξη στις χρεώσεις, όχι «δυσκολότερος μήνας». */
    titleOut: 'Upcoming charges',
    summaryOut: (month: string, out: string) => `The month with the most going out is ${month}, at ${out}.`,
    today: 'Today',
    fromToday: 'from today',
    netLine: 'Net',
    source: (date: string) => `Source: leases, installments, bills and stays · updated ${date}`,
    summary: (month: string, net: string) => `The month with the lowest net is ${month}: ${net}.`,
    summaryNone: 'Nothing going out in the next 12\u00a0months.',
    emptyTitle: 'Nothing scheduled yet',
    emptyHint: 'Add your lease, loan and ENFIA, and you’ll see well ahead which month leaves you the least, and why.',
    vacant: 'No rent, if the property stays empty after the lease ends.',
    onlyIn: 'Only income over the next 12\u00a0months.',
    legend: 'Legend',
    in: 'Income',
    out: 'Expenses',
    expected: 'Expected',
    vacancy: 'Possible vacancy after the lease ends',
    tightest: 'The month with the lowest net',
    missing: 'Amount missing',
    chartTail: ' The table below the chart lists every month.',
    net: (v: string) => `net ${v}`,
    inOut: (i: string, o: string) => `in ${i} · out ${o}`,
    prev: 'Previous month',
    next: 'Next month',
    none: 'Nothing scheduled this month.',
    moreLines: (n: number) => `Everything this month (+${n})`,
    fewerLines: 'Fewer items',
    expectedTail: ', expected',
    showTable: 'Show the table',
    hideTable: 'Hide the table',
    caption: 'Next 12\u00a0months, month by month',
    cols: ['Month', 'In', 'Out', 'Net', 'Running total'] as const,
    footnote: '* A month with a possible vacancy, a missing amount or rent not yet marked as received.',
    /** Οι σημειώσεις της οθόνης κάτω από το «How this is calculated» (OverviewTab.tsx). */
    notes: {
      coOwned: 'The property is co-owned: rents, installments, bills and the rental tax estimate are for the whole property. ENFIA and the scanned tax assessment notice are your own.',
      shortTerm: 'For short-term rentals, each coming month expects what last year’s stays in the same month brought in, beyond the bookings already made.',
      shortTermNoHistory: 'For short-term rentals, only bookings already made are counted: there are no stays from last year to go on.',
      business: 'Income tax isn’t included here: for a business, installments follow different rules.',
    },
  },
  insights: INSIGHTS_EN,
  obligations: OBLIGATIONS_EN,
  f,
  /** «Wednesday 18/11/2026, 02:45 (Athens time)»: ώρα Ελλάδας, όπως και στα ελληνικά. */
  athensNow: (now: Date = new Date()) => {
    const p = athensParts(now);
    const iso = `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
    return `${WEEKDAYS[p.weekday]} ${f.date(iso)}, ${athensTime(now)} (Athens time)`;
  },
  /**
   * Η γραμμή του ΕΝΦΙΑ κάτω από το ποσό (lib/onboarding/firstTax.ts, enfiaDeadline),
   * από την υποχρέωση και το ποσό που κουβαλά. `head` είναι το «ENFIA 2027» του
   * εκκαθαριστικού που δεν έχει εκδοθεί ακόμη.
   */
  enfiaRow: (row: TaxDeadlineRow, o: { paidOff?: boolean; single?: boolean; head?: number; monthOnly?: boolean }): string => {
    const ob = row.ob;
    if (!ob) return '';
    // Το εκκαθαριστικό που δεν έχει εκδοθεί λέγεται μόνο με μήνα, όπως και στα ελληνικά.
    const when = ob.confidence === 'statutory' && !o.monthOnly ? f.date(ob.date) : monthYearEn(ob.date);
    const title = o.head != null ? `ENFIA ${o.head}`
      : o.paidOff ? (o.single ? obligationTitleEn(ob as TaxObligation) : 'Last installment')
      : `${obligationTitleEn(ob as TaxObligation)} ${row.amount != null ? f.fe(row.amount) : ''}`.trim();
    return `${title} · ${when}`;
  },
  hero: {
    tax: (y: number) => `Rental income tax ${y}`,
    enfia: (y: number) => `ENFIA ${y}`,
    net: NET_HERO_LABEL.en,
    parts: { income: 'Income', expenses: 'Expenses', fees: 'Platform fees', tax: 'Tax', taxShare: 'Tax for this property', net: 'Net', feesShort: 'Fees', taxShareShort: 'Rental tax', enfia: 'ENFIA', municipal: 'Visitors’ tax' },
    // Ο καταρράκτης κάτω από τον αριθμό (charts/Waterfall.tsx): το όνομά του και η λέξη της αφαίρεσης.
    flow: { title: 'From rent to net', minus: 'minus' },
    expenses: (y: number) => `Expenses ${y}`,
    enfiaMissing: 'Enter the ENFIA from your assessment notice',
    addRent: 'Add the rent',
    notLoaded: 'Didn’t load',
    taxLine: (y: number, v: string) => `Rental income tax ${y} · ${v}`,
    scan: 'Scan',
    pdf: 'Download PDF report',
    more: 'More',
    facts: 'Property details',
    pdfTitle: 'The report is in Greek, as your accountant and AADE use it.',
    pdfWaiting: 'The report waits until all amounts have loaded',
  },
  failed: {
    sentence: (n: number) => `${n === 1 ? 'One part' : `${n} parts`} of this property’s data didn’t load.`,
    money: 'Until they load, we don’t show totals: they would be half.',
    partial: 'What you see below may not be complete.',
    retry: 'Try again',
    retrying: 'Loading…',
    allLoaded: 'Everything loaded.',
    notAll: 'The new attempt didn’t load everything.',
  },
  agenda: {
    title: 'To-dos',
    late: (n: number) => `${n} overdue`,
    none: 'Nothing is pending.',
    noneIncomplete: 'Not all to-dos loaded.',
    incomplete: 'The list may not be complete.',
    all: 'All to-dos',
    pending: 'pending',
    estimate: 'estimate',
    /** Η κόκκινη ετικέτα του εκπρόθεσμου (lib/home/agenda.ts, `overdueTag`). */
    overdueTag: (date: string) => `Overdue since ${date}`,
    /** Η ληγμένη δήλωση διαμονής (lib/home/agenda.ts, `declarationAgenda`). */
    declareOverdue: (n: number) => `Short-term stay declaration, ${n} ${n === 1 ? 'stay' : 'stays'}`,
    /** Η βλάβη που δήλωσε ο ενοικιαστής (lib/home/agenda.ts, `faultAgenda`). */
    fault: { title: (n: number) => (n === 1 ? 'Problem reported by your tenant' : `${n} problems reported by your tenant`), note: (t: string) => t },
    /** Τα αιτήματα του λογιστή (lib/home/agenda.ts, `askAgenda` · lib/accountant/askClient.ts). */
    ask: {
      title: (n: number) => (n === 1 ? 'Your accountant asked for something' : `Your accountant asked for ${n} things`),
      item: (key: string, y: number, n: number): string | null => {
        const of = (one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);
        switch (key) {
          case 'no_properties': return 'Add your properties';
          case 'no_expenses': return `Add your ${y} expenses`;
          case 'uncategorised': return `Choose a category for ${of('expense', 'expenses')} from ${y}`;
          case 'no_supplier_afm': return `Add the supplier’s AFM to ${of('expense', 'expenses')} from ${y}`;
          case 'stays_no_fee': return `Add the platform commission to ${of('booking', 'bookings')} from ${y}`;
          case 'rents_unpaid': return `Mark whether ${of('rent payment', 'rent payments')} from ${y} came in`;
          case 'owner_afm': return `Add your AFM for tax year ${y}`;
          case 'aade_e2': return `Upload your prefilled E2 for ${y}`;
          case 'aade_diff': return `Check the differences with your prefilled E2 for ${y}`;
          case 'pack': return `Send your ${y} file to your accountant`;
          default: return null;
        }
      },
    },
    today: 'today', tomorrow: 'tomorrow', now: 'now',
    /** Οι επικεφαλίδες των ομάδων ανά ημερομηνία (lib/home/agenda.ts, dueHeading). */
    groups: { late: 'Overdue', now: 'Now', none: 'No date', today: 'Today', tomorrow: 'Tomorrow', inDays: (n: number) => `In ${n}\u00a0days`, ago: (n: number) => (n === 1 ? '1\u00a0day ago' : `${n}\u00a0days ago`) },
    unit: (n: number, late: boolean) => (late ? (n === 1 ? 'day late' : 'days late') : (n === 1 ? 'day left' : 'days left')),
    /** Η κοινή προϋπόθεση των δόσεων του φόρου εισοδήματος (lib/home/agenda.ts, withCondition). */
    incomeCondition: 'Only if your tax return left tax to pay that you didn’t settle in one payment.',
    /** Ενέργειες που δεν είναι καρτέλα του μενού. */
    /** Ενέργειες που δεν είναι καρτέλα του μενού. Το `enfia-import` είναι η δόση
     *  ΕΝΦΙΑ χωρίς ποσό (lib/home/agenda.ts, ENFIA_IMPORT_ACTION). */
    actions: { edit: 'Property details', scan: 'Scan', 'tenant-new': 'Tenants', 'enfia-import': 'Amount from the assessment notice' } as Record<string, string>,
  },
  /** Τα βήματα ρύθμισης του ακινήτου που μπαίνουν στη λίστα. */
  setup: {
    details: ['Add the value and the rent', 'Market or objective value and monthly rent, for accurate returns'],
    tenant: ['Add a tenant and the rent', 'For returns and a reminder before the lease ends'],
    expense: ['Record your first expense', 'Track costs and tax deductions'],
    bills: ['Set up electricity and gas', 'Compare providers and find a cheaper tariff'],
    pricing: ['See your suggested price', 'Dynamic nightly price and the tax picture of short-term renting'],
    inv: ['Start the inventory', 'Equipment, warranties and depreciation'],
  } as Record<string, readonly [string, string]>,
  /** «Στείλε στον λογιστή» (accountantSend.ts): η κάρτα της Επισκόπησης και οι Ρυθμίσεις. */
  accountantSend: 'Send to your accountant',
  /** Η ενημέρωση για τους Όρους (PolicyNotice.tsx). Το κείμενο των αλλαγών μένει ελληνικό, όπως οι ίδιοι οι Όροι. */
  policyNotice: {
    aria: 'What changed in the terms',
    short: 'New Terms and Privacy Policy.',
    open: 'What changed',
    hide: 'Hide',
    dismiss: 'Got it',
    greekNote: 'This summary is in Greek.',
    termsLink: 'See the Terms',
    privacyLink: 'See the Privacy Policy',
    firmTitle: 'New: access for your accounting firm',
    firmBody: 'You can give your accounting firm access to your file: you choose the level, see each day what they recorded and revoke it whenever you want. That is why we updated the Privacy Policy.',
    ok: 'OK',
    whatChanged: 'See what changed',
  },
  /** «Διορθώσαμε» (CorrectionNotice.tsx, lib/legal/corrections.ts). */
  corrections: {
    label: (area: string) => `Correction\u00A0·\u00A0${area}`,
    source: 'Source',
    ok: 'OK',
  },
  cash: {
    calm: 'Cash',
    owedToMe: 'Owed to you',
    owedByMe: 'You owe',
    openIn: (tab: string) => `Open in ${tab}`,
    rentIn: 'Rent received',
    /** «Πληρώθηκε» σε ένα πάτημα (RentTap, lib/home/rentTap.ts). */
    tap: {
      label: (month0: number) => `${MONTHS_EN[month0] ?? ''} rent`.trim(),
      paid: 'Paid',
      details: 'Details',
      late: (days: number) => `${days} ${days === 1 ? 'day' : 'days'} late`,
      declared: 'Your tenant reported this as paid',
      note: (month0: number) => `${MONTHS_EN[month0] ? `${MONTHS_EN[month0]} rent` : 'Rent'} recorded with today’s date.`,
      undo: 'Undo',
      failed: 'The payment was not recorded. Please try again.',
      undoFailed: 'The undo did not go through. Please try again.',
    },
    nothingLate: 'Nothing overdue',
    nothingUnpaid: 'Nothing unpaid',
    /** Η σημείωση κάτω από το ποσό (lib/home/cash.ts, cashSideNote). */
    note: (kind: 'in' | 'out', count: number, firstDays: number | null | undefined, overdueCount: number, overdue: number) => {
      const items = kind === 'in' ? `${count} ${count === 1 ? 'installment' : 'installments'}` : `${count} unpaid`;
      const oldest = kind === 'in' ? 'the oldest' : 'the oldest';
      if (firstDays != null && firstDays < 0) {
        const tail = `${oldest} ${days(Math.abs(firstDays))} late`;
        return overdueCount > 0 && overdueCount < count ? `${items} · ${f.fe(overdue)} overdue, ${tail}` : `${items} · ${tail}`;
      }
      if (firstDays != null) return firstDays === 0 ? `${items} · the first is due today` : `${items} · the first in ${days(firstDays)}`;
      return items;
    },
  },
  /** «Σήμερα» στην κορυφή (TodayPanel.tsx, lib/home/today.ts). Ποσά και ημέρες έρχονται ως αριθμοί. */
  today: {
    title: 'Today',
    /** Όπως το `NET_LABELS.el.month`: όλος ο μήνας, με τα αναμενόμενα. */
    net: (month: number) => `Cash flow for ${MONTHS_EN[month - 1] ?? ''}, incl. expected`,
    calm: 'All clear for today.',
    lateRent: (n: number) => (n === 1 ? 'Unpaid rent' : 'Unpaid rents'),
    instalments: (n: number) => `${n}\u00a0${n === 1 ? 'installment' : 'installments'}`,
    dueStart: (d: number) => { const t = dueTextEn(d) ?? ''; return t.charAt(0).toUpperCase() + t.slice(1); },
    now: 'Now',
    overdueSince: (date: string) => `Overdue since ${date}`,
    /** Ο ενοικιαστής πάτησε «Πλήρωσα» στην πύλη του. */
    declared: 'Reported as paid',
    estimate: 'estimate',
    paid: 'Paid',
    done: 'Done',
    missingAmount: 'no amount yet',
    /** Το κουμπί της γραμμής «Ανείσπρακτα ενοίκια»: ανοίγει την είσπραξη. */
    collect: 'Collect',
  },
  /** «Δηλώσεις του μήνα» και η εισαγωγή CSV (str/DeclareMonthCard.tsx, str/StayCsvImport.tsx). */
  declare: {
    title: 'This month’s declarations',
    none: 'No stay is waiting to be declared.',
    stay: (overdue: boolean, date: string) => `Stay declaration\u00a0·\u00a0${overdue ? 'was due' : 'due'} ${date}`,
    more: (n: number) => `and ${n} more`,
    levy: (month0: number, nights: number) => `Climate resilience fee for ${MONTHS_EN[month0]}\u00a0·\u00a0${nights} ${nights === 1 ? 'night' : 'nights'}`,
    until: (date: string) => `due ${date}`,
    fileLabel: 'Bookings file from Airbnb or Booking.com',
    importCsv: 'Import Airbnb CSV',
    mark: 'Mark as submitted',
    notMarked: 'The declarations weren’t marked. Try again.',
    openPortal: (portal: string) => `Open ${portal}`,
  },
  stayCsv: {
    errors: {
      empty: 'The file is empty.',
      'unknown-format': 'We didn’t recognize the file. Download your Earnings from Airbnb as CSV (or Payouts from Booking.com) and upload it as is.',
      'no-stays': 'The file has no bookings with dates.',
      reservations: 'This is the Reservations file, which doesn’t include the commission. Download your Earnings from Airbnb as CSV.',
      currency: 'The amounts in the file aren’t in euros. Download the file in euros and upload it again.',
    } as Record<string, string>,
    title: (channel: string | null) => (channel ? `Import from ${channel}` : 'Import bookings'),
    subtitle: 'The file is read on your device. We don’t keep guest names.',
    failed: 'The stays weren’t added. Try again.',
    saved: (n: number) => `Added: ${n} ${n === 1 ? 'stay' : 'stays'}`,
    close: 'Close', cancel: 'Cancel', saving: 'Adding…', save: 'Add',
    reading: 'Reading the file…',
    which: (listing: string) => `Which property is “${listing || 'no name'}”?`,
    pick: 'Choose a property',
    stays: 'Stays',
    count: (n: number, nights: number) => `${n} · ${nights} ${nights === 1 ? 'night' : 'nights'}`,
    gross: 'Gross', fee: (channel: string) => `${channel} commission`, withheld: 'Taxes withheld by the platform', net: 'Net',
    more: (n: number) => `and ${n} more`,
    skipped: (n: number) => `${n === 1 ? 'One booking without an amount or dates is left out' : `${n} bookings without an amount or dates are left out`}, for example one canceled with a full refund.`,
    coHost: (n: number) => `${n === 1 ? 'One co-host payout doesn’t count' : `${n} co-host payouts don’t count`} as income.`,
  },
  start: {
    title: 'Where to start',
    open: 'Open',
    collapse: 'Collapse',
    left: (steps: number, d: number) => `${steps} ${steps === 1 ? 'step' : 'steps'} to go, ${days(Math.max(0, Math.round(d)))} left`,
    done: (done: number, total: number) => `${done} of ${total} steps done.`,
    example: 'See an example',
    exampleNote: 'The example is a property with a full year in PROPERWISE, so you can see what the app does.',
    steps: {
      property: ['Your first property', 'Type, status and rent. The tax comes out right away.', 'Add'],
      tenant: ['Your tenant', 'With the name and the lease start, the rent installments are written for you.', 'Add tenant'],
      basics: ['The property basics', 'Address, ATAK (the property’s tax ID number), floor area and energy certificate.', 'Fill in'],
      document: ['One receipt, scanned', 'The expense is recorded automatically by tax number and category.', 'Scan'],
      deadlines: ['Deadlines on your phone', 'Connect the Calendar once with Google or Apple.', 'Connect'],
    } as Record<string, readonly [string, string, string]>,
  },
};

export type OverviewEn = typeof OVERVIEW_EN;
