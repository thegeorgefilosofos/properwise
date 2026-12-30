// Μεικτή και καθαρή απόδοση ανά ενοίκιο, από την `propertyYield` της φόρμας. Η
// αξία είναι η προεπιλογή της φόρμας· ο ΕΝΦΙΑ και οι δαπάνες είναι παραδοχές και
// το λέει η γραμμή κάτω από τον πίνακα.
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { propertyYield, type YieldResult } from '@/lib/tools/apodosi';
import { AnswerTable } from '../AnswerTable';
import { SPEC } from './spec';

const RENTS = [500, 700, 900, 1_100] as const;
const EG = { rent: 700, enfia: 350, expenses: 800 } as const;
const VALUE = Number(SPEC.axia);

export function YieldAnswers({ year, locale = 'el' }: { year: number; locale?: Locale }) {
  const f = fmtFor(locale);
  const at = (monthlyRent: number): YieldResult => propertyYield({
    value: VALUE, monthlyRent, monthsRented: 12, enfia: EG.enfia, expenses: EG.expenses, otherRentalIncome: 0, year, viaBank: true,
  });
  const pct = (x: number | null) => f.fp((x ?? 0) * 100);
  const eg = at(EG.rent);
  const rows = RENTS.map(m => { const r = at(m); return [f.feWhole(m), f.fe(r.tax), f.fe(r.net), pct(r.grossYield), pct(r.netYield)]; });
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over={`A home worth ${f.feWhole(VALUE)}`} q="How far apart are gross and net yield?"
        lead={`A home worth ${f.feWhole(VALUE)}, let at ${f.feWhole(EG.rent)} a month, yields ${pct(eg.grossYield)} gross and ${pct(eg.netYield)} net in ${year}.`}
        caption={`Gross and net yield by monthly rent, ${year} tax`}
        head={['Monthly rent', 'Income tax', 'Left a year', 'Gross yield', 'Net yield']} rows={rows}
        note={`Assumes ${f.feWhole(EG.enfia)} of ENFIA and ${f.feWhole(EG.expenses)} of running costs a year, twelve months let and no other rental income.`} />
    );
  }
  return (
    <AnswerTable over={`Ακίνητο αξίας ${f.feWhole(VALUE)}`} q="Πόσο απέχει η μεικτή από την καθαρή απόδοση;"
      lead={`Ακίνητο αξίας ${f.feWhole(VALUE)} με ενοίκιο ${f.feWhole(EG.rent)} τον μήνα έχει μεικτή απόδοση ${pct(eg.grossYield)} και καθαρή ${pct(eg.netYield)}, με τον φόρο του ${year}.`}
      caption={`Μεικτή και καθαρή απόδοση ανά ενοίκιο, φόρος ${year}`}
      head={['Τον μήνα', 'Φόρος', 'Μένουν τον χρόνο', 'Μεικτή', 'Καθαρή']} rows={rows}
      note={`Με παραδοχή ${f.feWhole(EG.enfia)} ΕΝΦΙΑ και ${f.feWhole(EG.expenses)} δαπάνες τον χρόνο, δώδεκα μήνες μίσθωσης και κανένα άλλο ενοίκιο.`} />
  );
}
