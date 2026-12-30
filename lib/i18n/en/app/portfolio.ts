// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΧΑΡΤΟΦΥΛΑΚΙΟ ΣΤΑ ΑΓΓΛΙΚΑ (app/dashboard/components/PortfolioTab.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Η οθόνη. Η κατάσταση ιδιοκτήτη (PDF με αριθμό εγγράφου) και το Excel μένουν
// ελληνικά, όπως κάθε αρχείο που φεύγει από την εφαρμογή.
// ═══════════════════════════════════════════════════════════════════════════

import type { PropertyType } from '@/lib/property/types';
import { NET_LABELS } from '@/lib/facts/labels';

export const PROPERTY_TYPES_EN: Record<PropertyType, string> = {
  apartment: 'Apartment', house: 'House', maisonette: 'Maisonette', studio: 'Studio', villa: 'Villa',
  office: 'Office', shop: 'Shop', warehouse: 'Commercial storage unit', land: 'Plot of land',
  parking: 'Parking space', storage: 'Storage room', other: 'Other',
};

export const PORTFOLIO_EN = {
  sub: 'Income, expenses and yield for each property, side by side',
  /** Η στήλη «Ανεξόφλητες» (UNPAID_LABEL του lib/facts). */
  unpaid: 'Unpaid',
  /** Ενοίκια που έληξαν και δεν εισπράχθηκαν (CASH_LABELS.owedToMe). */
  uncollected: 'Unpaid rent',
  /** YIELD_LABELS.net_pre_tax. */
  netYield: 'Net yield before tax',
  noOwner: 'No owner',
  ownerAssign: {
    title: 'Owner',
    sub: (n: number) => (n === 1 ? 'For the property you selected.' : `For the ${n} properties you selected.`),
    newOwner: 'New owner', none: 'No owner', name: 'Full name or business name', afm: 'AFM (optional)', afmShort: 'AFM',
    needsName: 'Enter the owner’s name.', badAfm: 'The owner’s AFM isn’t valid. Check the 9 digits.',
    notSaved: 'The owner wasn’t saved',
    saved: (n: number) => (n === 1 ? 'Owner saved for the property' : `Owner saved for ${n} properties`),
    cancel: 'Cancel', save: 'Save', saving: 'Saving…',
    replace: 'Replace',
    clash: (n: number) => (n === 1 ? 'One property has a different owner AFM on file. Replace it?' : `${n} properties have a different owner AFM on file. Replace it?`),
    how: 'To set an owner, select properties in the table and press “Owner”.',
  },
  /** Ο τύπος του ακινήτου από το κλειδί του· ό,τι δεν αναγνωρίζεται μένει όπως ήρθε. */
  typeOf: (key: string | null, fallback: string) => (key && key in PROPERTY_TYPES_EN ? PROPERTY_TYPES_EN[key as PropertyType] : key ? fallback : 'Property'),
  // ── PortfolioTab.tsx ──
  property: 'Property',
  declarableGrossFromThe: (p0: string | number) => `Declarable gross from the stays recorded this year: what guests paid minus the climate resilience fee. The same figure as in “Pricing” and on form E2.${p0}`,
  anEstimateNotMoney: (p0: string | number, p1: string | number, p2: string | number) => `An estimate, not money received: monthly rent × ${p0} ${p1} gone by. There is no rent installment recorded for ${p2}.`,
  receivedOfDueTo: (p0: string | number, p1: string | number) => `Received ${p0} of ${p1} due to date, based on the installments you have recorded.`,
  fromTheRentInstallments: 'From the rent installments you have recorded and marked as received.',
  nightsInAvailableDays: (p0: string | number, p1: string | number, p2: string | number) => `${p0} nights in ${p1} available days; the same calculation as “Occupancy” on the Overview. Available = the months from the first to the last booking of the year.${p2}`,
  theTaskWasnT: 'The task wasn’t added',
  taskAddedTo: (p0: string | number, p1: string | number) => `Task added to ${p0} ${p1}`,
  portfolio: 'Portfolio',
  noPropertiesYet: 'No properties yet',
  addYourFirstProperty: 'Add your first property to see the overall picture here.',
  countYear: (p0: string | number, p1: string | number, p2: string | number) => `${p0} ${p1} · ${p2}`,
  more: 'More',
  ownerStatements: 'Owner statements',
  incomeExpensesAndNet: 'Income, expenses and net per owner, as PDF or Excel.',
  exportToExcel: 'Export to Excel',
  thePropertyTableFor: 'The property table, for a spreadsheet.',
  collectRent: (p0: string | number) => `Collect rent · ${p0}`,
  portfolioSummary: 'Portfolio summary',
  /** NET_LABELS: ίδιο σχήμα με την Επισκόπηση («Net after tax 2026, full-year estimate»). */
  netToDate: NET_LABELS.en.preTaxToDate,
  netOtherBasis: NET_LABELS.en.otherBasis,
  income: 'Income',
  withAnEstimate: (p0: string | number, p1: string | number) => `${p0} ${p1} with an estimate`,
  rentReceivedAndStays: 'rent received and stays',
  expenses: 'Expenses',
  toDate: 'to date',
  averageOccupancyShortTerm: (p0: string | number) => `Average occupancy, ${p0} short-term`,
  occupancy: 'Occupancy',
  /** Η πληρότητα του συνόλου μετρά μόνο τα βραχυχρόνια· το πλήθος τους κάτω από το ποσοστό. */
  shortOccupancy: 'Occupancy',
  shortCount: (n: number) => `${n} short-term`,
  nightsOverDays: 'nights over available days',
  averageShortTerm: (p0: string | number) => `average, ${p0} short-term`,
  across: (p0: string | number, p1: string | number) => `across ${p0} ${p1}`,
  nothingOutstanding: 'nothing outstanding',
  portfolioYield: 'Portfolio yield',
  annualizedRunRateEstimate: (p0: string | number, p1: string | number, p2: string | number, p3: string | number, p4: string | number) => `Annualized (run-rate estimate) · ${p0} of ${p1} ${p2} leased with a recorded value${p3}${p4}`,
  leasedValue: 'Leased value',
  portfolioValue: 'Portfolio value',
  annualIncomeRunRate: 'Annual income, run-rate estimate',
  grossYield2: 'Gross yield',
  selectAll: 'Select all',
  status: 'Status',
  net: NET_LABELS.en.preTax,
  select: (p0: string | number) => `Select ${p0}`,
  estimate: 'estimate',
  nA: 'N/A',
  unpaidCount: (p0: string | number, p1: string | number, p2: string | number) => `${p0} ${p1}, ${p2}`,
  none: 'None',
  overdueOrUrgent: (p0: string | number, p1: string | number) => `${p0} open ${p1}`,
  open: (p0: string | number, p1: string | number) => `Open ${p0}: ${p1}`,
  select2: (p0: string | number) => `Select ${p0}`,
  incomeEstimate: 'Income, estimate',
  unpaidCount2: (p0: string | number, p1: string | number, p2: string | number) => `${p0} ${p1}, ${p2}`,
  overdueOrUrgent2: (p0: string | number, p1: string | number) => `${p0} open ${p1}`,
  tasksAfter: (p0: string | number, p1: string | number, p2: string | number) => `${p0}${p1} ${p2}`,
  nothingOpen: 'Nothing open',
  occupancy2: (p0: string | number) => ` · Occupancy ${p0}`,
  whereNoRentInstallment: 'Where no rent installment is recorded, the amount is an estimate and is marked next to it.',
  allSelected: 'all selected',
  selected: 'selected',
  selectAll2: (p0: string | number) => `Select all (${p0})`,
  newTaskForSelected: 'New task for selected', newTaskShort: 'New task',
  oneIdenticalTaskIs: (p0: string | number, p1: string | number) => `One identical task is created for ${p0} ${p1}.`,
  cancel: 'Cancel',
  creating: 'Creating…',
  create: 'Create',
  description: 'Description',
  checkTheAirConditioners: 'Check the air conditioners',
  category: 'Category',
  priority: 'Priority',
  incomeExpensesAndNet2: (p0: string | number) => `Income, expenses and net per property\u00a0·\u00a0${p0}`,
  officialPdf: 'Official PDF',
  statementInExcel: 'Statement in Excel',
  owner2: 'Owner',
  ownerOption: (p0: string | number, p1: string | number, p2: string | number) => `${p0} · ${p1} ${p2}`,
  total: 'Total',
  youHaveDeclaredIt: (p0: string | number) => `Declared “${p0}”, but there is income this year. If it is rented out, choose the lease. If it became empty during the year, leave it as it is.`,
  changeStatus: 'Change status',
  saved: 'Saved',
  withIncome: (p0: string | number) => `${p0}, with income`,
};

export type PortfolioEn = typeof PORTFOLIO_EN;
