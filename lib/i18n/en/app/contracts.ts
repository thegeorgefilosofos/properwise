// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΥΜΒΟΛΑΙΑ ΣΤΑ ΑΓΓΛΙΚΑ (app/dashboard/components/TabBills.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Η κεφαλίδα, οι κάρτες των οκτώ κατηγοριών (lib/contracts/overview.ts) και η
// ειδοποίηση «πληρώνεις παραπάνω» (ExpenseSwitchAlert.tsx). Τα πάνελ κάθε
// κατηγορίας (ρεύμα, αέριο, ασφάλεια…) έχουν τα δικά τους κείμενα.
// Οροι από το docs/i18n/GLOSSARY-EN.md: «Building charges» όπως στις Δαπάνες.
//
// Φτάνει μόνο στα αγγλικά, με δυναμικό import() (lib/i18n/appEn.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import { APP_FMT } from '@/lib/i18n/en/app/format';
import type { ContractKind } from '@/lib/contracts/overview';

const f = APP_FMT;
const cadence = (m: number): string => (m === 2 ? 'every two months' : m === 3 ? 'every three months'
  : m === 6 ? 'every six months' : m === 12 ? 'every year' : `every ${m} months`);

export const CONTRACTS_EN = {
  title: 'Contracts',
  /** Το όνομα κάθε κάρτας και κάθε πάνελ (CONTRACT_LABEL). */
  label: {
    electricity: 'Electricity',
    gas: 'Heating and natural gas',
    water: 'Water',
    internet: 'Internet and phone',
    insurance: 'Home insurance',
    common: 'Building charges',
    subscriptions: 'Subscriptions',
    services: 'Fees and other services',
  } as Record<ContractKind, string>,
  /** Το σύντομο όνομα στο κουμπί «Add» (CONTRACT_CHIP). */
  chip: {
    electricity: 'Electricity',
    water: 'Water',
    gas: 'Heating',
    common: 'Building',
    internet: 'Internet',
    insurance: 'Insurance',
    subscriptions: 'Subscriptions',
    services: 'Fees',
  } as Record<ContractKind, string>,
  /** Τι μπαίνει σε κάθε άδεια κατηγορία (CONTRACT_EMPTY_HINT). */
  emptyHint: {
    electricity: 'Add an electricity bill and we read the provider, tariff, usage and contract terms from it.',
    gas: 'Add a natural gas bill or, if there’s no gas supply, tell us how the home is heated.',
    water: 'Add your latest water bill. Water is usually billed every two months, not monthly.',
    internet: 'Add a landline or internet bill. We read the provider, monthly fee and speed from it.',
    insurance: 'Add your insurance policy and we read the insurer, premium, cover and expiry date from it.',
    common: 'Add the building charges notice your building manager sends you.',
    subscriptions: 'Add your subscriptions. They go into Expenses and the Calendar, with the share you pay.',
    services: 'Add municipal fees and other costs of the property, such as cleaning and the elevator.',
  } as Record<ContractKind, string>,
  /** «every two months · from 5 bills», για τον αναγνώστη οθόνης και το `title`. */
  how: (everyMonths: number, bills: number) => [everyMonths === 1 ? '' : cadence(everyMonths), `from ${bills} ${bills === 1 ? 'bill' : 'bills'}`].filter(Boolean).join(' · '),
  perMonth: 'a month',
  fixedMonthly: 'Fixed costs per month',
  totalTitle: 'The sum of the cards below. Each category is measured from its own history using the median, and a bill that covers two months is spread across both. A category without enough history isn’t counted.',
  add: 'Add',
  addGroup: 'Add a contract',
  uncontractedGroup: 'Recurring charges without a contract',
  uncontracted: 'found, no contract',
  createContract: 'Create contract',
  close: 'Close',
  loadFailed: 'Your fixed costs didn’t load. Try refreshing the page.',
  /** «Πληρώνεις παραπάνω» (ExpenseSwitchAlert.tsx). */
  switch: {
    title: { electricity: 'Electricity', insurance: 'Insurance' } as Record<string, string>,
    youPay: ': you pay ',
    perMonthWith: (best: string) => ` a month. With ${best} you’d pay `,
    saving: ', saving ',
    aMonth: ' a month, ',
    aYear: (v: number) => `${f.fe(v)} a year.`,
    basedOn: 'Based on: ',
    electricity: (kwh: number, from: 'history' | 'bills' | 'entered') => `${f.fn(kwh)} kWh a month${from === 'history' ? ', from your history' : from === 'bills' ? ', from your bills' : ''}`,
    insurance: (sqm: number, source: string | null, date: string | null) =>
      `${sqm} m², same or better cover; ${source ? `base price from ${source}, ${date ?? ''}` : 'a catalog price that isn’t published anywhere'}; an estimate, not a quote`,
    compare: 'See the comparison',
    hide: 'Dismiss',
  },
};

export type ContractsEn = typeof CONTRACTS_EN;
