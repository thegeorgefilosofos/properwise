// Το ανώτατο εισόδημα ανά νοικοκυριό, από την `spitiMou3IncomeLimit` του ελέγχου.
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { SPITI_MOU_3_TERMS as K, spitiMou3IncomeLimit, type Household } from '@/lib/loans/spitiMou3';
import { AnswerTable } from '../AnswerTable';

const HOMES: readonly { el: string; en: string; who: Household; children: number }[] = [
  { el: 'Άγαμος', en: 'Single', who: 'single', children: 0 },
  { el: 'Ζευγάρι χωρίς παιδιά', en: 'Couple, no children', who: 'married', children: 0 },
  { el: 'Ζευγάρι με 1 παιδί', en: 'Couple, 1 child', who: 'married', children: 1 },
  { el: 'Ζευγάρι με 2 παιδιά', en: 'Couple, 2 children', who: 'married', children: 2 },
  { el: 'Ζευγάρι με 3 παιδιά', en: 'Couple, 3 children', who: 'married', children: 3 },
  { el: 'Μονογονέας με 1 παιδί', en: 'Single parent, 1 child', who: 'single_parent', children: 1 },
  { el: 'Μονογονέας με 2 παιδιά', en: 'Single parent, 2 children', who: 'single_parent', children: 2 },
];

export function Spiti3Answers({ name, article, locale = 'el' }: { name: string; article: string; locale?: Locale }) {
  const f = fmtFor(locale);
  const min = f.feWhole(K.incomeMin.value);
  const max = (who: Household, children = 0) => f.feWhole(spitiMou3IncomeLimit(who, children));
  const rows = HOMES.map(h => [h[locale], min, max(h.who, h.children)]);
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over="Income limits" q={`What are the income limits for ${name}?`}
        lead={`A single applicant needs a taxable income of ${min} to ${max('single')} a year. A couple can earn up to ${max('married')}, plus ${f.feWhole(K.incomeMarriedPerChild.value)} for each child.`}
        caption="Yearly taxable income by household"
        head={['Household', 'From', 'Up to']} rows={rows}
        note={`Source: ${article}. Age ${K.ageMin.value} to ${K.ageMax.value}, home worth up to ${f.feWhole(K.maxPropertyValue.value)}, loan up to ${f.feWhole(K.maxAmount.value)}.`} />
    );
  }
  return (
    <AnswerTable over="Εισοδηματικά όρια" q={`Ποια είναι τα εισοδηματικά όρια για το ${name};`}
      lead={`Ο άγαμος χρειάζεται φορολογητέο εισόδημα ${min} έως ${max('single')} τον χρόνο. Το ζευγάρι φτάνει έως ${max('married')}, συν ${f.feWhole(K.incomeMarriedPerChild.value)} για κάθε παιδί.`}
      caption="Ετήσιο φορολογητέο εισόδημα ανά νοικοκυριό"
      head={['Νοικοκυριό', 'Από', 'Έως']} rows={rows}
      note={`Πηγή: ${article}. Ηλικία ${K.ageMin.value} έως ${K.ageMax.value}\u00a0ετών, κατοικία έως ${f.feWhole(K.maxPropertyValue.value)}, δάνειο έως ${f.feWhole(K.maxAmount.value)}.`} />
  );
}
