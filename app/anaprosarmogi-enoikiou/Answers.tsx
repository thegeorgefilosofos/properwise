// Το νέο ενοίκιο με τον ΔΤΚ του τελευταίου δελτίου της ΕΛΣΤΑΤ, με το 75% του και
// με σταθερό όρο. Ο δείκτης από το lib/market/cpi.ts, το ποσό στο λεπτό.
import { fmtFor } from '@/lib/core/format';
import { roundHalfUp } from '@/lib/core/money';
import type { Locale } from '@/lib/i18n/locale';
import { RENT_INDEX, RENT_INDEX_LATEST, rentAdjustmentPct, indexMonthAcc } from '@/lib/market/cpi';
import { AnswerTable } from '../AnswerTable';

const RENTS = [400, 600, 800, 1_000] as const;
const EG = 600;
const FIXED = 3;
const FULL = RENT_INDEX[RENT_INDEX_LATEST];
const PART = rentAdjustmentPct(FULL, true);

export function RaiseAnswers({ locale = 'el', month: monthName }: {
  locale?: Locale;
  /** Ο μήνας στα αγγλικά, από τη σελίδα του /en: εδώ δεν εισάγεται αγγλικό λεξικό. */
  month?: string;
}) {
  const f = fmtFor(locale);
  const to = (rent: number, pct: number) => f.fe(roundHalfUp(rent * (1 + pct / 100), 2));
  const rows = RENTS.map(r => [f.feWhole(r), to(r, FULL), to(r, PART), to(r, FIXED)]);
  if (locale === 'en') {
    const month = monthName ?? '';
    return (
      <AnswerTable locale="en" over="New rent by clause" q="How much does the rent rise with the Greek CPI?"
        lead={`A rent of ${f.feWhole(EG)} becomes ${to(EG, FULL)} when the lease follows the full CPI (${f.fpRate(FULL)} for an adjustment in ${month}), or ${to(EG, PART)} when it follows 75% of it.`}
        caption={`New rent, adjustment in ${month}`}
        head={['Rent now', `CPI ${f.fpRate(FULL)}`, `75% of CPI, ${f.fpRate(PART)}`, `Fixed ${f.fpRate(FIXED)}`]} rows={rows}
        note="Source of the index: ELSTAT, Greece’s statistics office. The rent only rises if the lease says so. A home has no general cap." />
    );
  }
  const month = indexMonthAcc(RENT_INDEX_LATEST);
  return (
    <AnswerTable over="Νέο ενοίκιο ανά όρο" q="Πόσο γίνεται το ενοίκιο με τον ΔΤΚ;"
      lead={`Ενοίκιο ${f.feWhole(EG)} γίνεται ${to(EG, FULL)} όταν η σύμβαση ορίζει όλο τον ΔΤΚ (${f.fpRate(FULL)} για αναπροσαρμογή τον ${month}) και ${to(EG, PART)} όταν ορίζει το 75% του.`}
      caption={`Νέο ενοίκιο, αναπροσαρμογή τον ${month}`}
      head={['Ενοίκιο σήμερα', `ΔΤΚ ${f.fpRate(FULL)}`, `75% του ΔΤΚ, ${f.fpRate(PART)}`, `Σταθερό ${f.fpRate(FIXED)}`]} rows={rows}
      note="Πηγή του δείκτη: ΕΛΣΤΑΤ. Το ενοίκιο ανεβαίνει μόνο αν το γράφει η σύμβαση. Για κατοικία δεν υπάρχει γενικό πλαφόν." />
  );
}
