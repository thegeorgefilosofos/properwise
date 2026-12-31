// Η μηνιαία δόση ανά ποσό και διάρκεια, από την `mortgagePlan` της φόρμας. Το
// επιτόκιο είναι του παραδείγματος της σελίδας και δεν παρουσιάζεται ως τρέχον.
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { mortgagePlan } from '@/lib/tools/stegastiko';
import { AnswerTable } from '../AnswerTable';
import { shownPlan } from './shownPlan';

const AMOUNTS = [50_000, 100_000, 150_000, 200_000, 250_000] as const;
const YEARS = [20, 25, 30] as const;
const EG = { amount: 100_000, years: 30 } as const;

export function LoanAnswers({ rate, locale = 'el' }: { rate: number; locale?: Locale }) {
  const f = fmtFor(locale);
  const pay = (amount: number, years: number) => f.fe(shownPlan(mortgagePlan(amount, rate, years)).monthly);
  const rows = AMOUNTS.map(a => [f.feWhole(a), ...YEARS.map(y => pay(a, y))]);
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over="Payments by amount and term" q={`What is the monthly payment on a ${f.feWhole(EG.amount)} mortgage?`}
        lead={`A ${f.feWhole(EG.amount)} mortgage over ${EG.years}\u00a0years costs ${pay(EG.amount, EG.years)} a month at a fixed rate of ${f.fp(rate)}.`}
        caption={`Monthly payment at a fixed ${f.fp(rate)}`}
        head={['Loan', ...YEARS.map(y => `${y}\u00a0years`)]} rows={rows}
        note="The rate is an example, not today’s market rate. The table leaves out bank fees and insurance." />
    );
  }
  return (
    <AnswerTable over="Δόσεις ανά ποσό και διάρκεια" q={`Πόση είναι η δόση για δάνειο ${f.feWhole(EG.amount)};`}
      lead={`Δάνειο ${f.feWhole(EG.amount)} για ${EG.years}\u00a0χρόνια έχει δόση ${pay(EG.amount, EG.years)} τον μήνα, με σταθερό επιτόκιο ${f.fp(rate)}.`}
      caption={`Μηνιαία δόση με σταθερό επιτόκιο ${f.fp(rate)}`}
      head={['Δάνειο', ...YEARS.map(y => `${y}\u00a0χρόνια`)]} rows={rows}
      note="Το επιτόκιο είναι παράδειγμα, όχι η τιμή της αγοράς σήμερα. Δεν περιλαμβάνονται έξοδα τράπεζας και ασφάλιστρα." />
  );
}
