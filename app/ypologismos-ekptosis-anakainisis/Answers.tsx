// Η μείωση φόρου για κάθε δαπάνη, από την `renovationCredit` της φόρμας.
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { renovationCredit, RENO_39B_MATERIALS_SHARE, RENO_39B_YEARS, RENO_39B_TO } from '@/lib/accounting/renovation39b';
import { AnswerTable } from '../AnswerTable';

const SERVICES = [3_000, 6_000, 9_000, 12_000, 20_000] as const;
const EG = 6_000;
/** Υλικά όσα επιτρέπει το όριο: το 1/3 της εργασίας. */
const credit = (services: number) => renovationCredit({ services, materials: services * RENO_39B_MATERIALS_SHARE });

export function RenoAnswers({ locale = 'el' }: { locale?: Locale }) {
  const f = fmtFor(locale);
  const eg = credit(EG);
  const rows = SERVICES.map(s => {
    const x = credit(s);
    return [f.feWhole(s), f.feWhole(x.materialsCounted), f.feWhole(x.total), f.feWhole(x.perYear)];
  });
  const [d, m, y] = RENO_39B_TO.split('/');
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over="Credit by amount spent" q="How much tax credit does each renovation cost earn?"
        lead={`${f.feWhole(EG)} of labor plus ${f.feWhole(eg.materialsCounted)} of materials cuts your income tax by ${f.feWhole(eg.total)}: ${f.feWhole(eg.perYear)} a year for ${f.fn(RENO_39B_YEARS)}\u00a0years.`}
        caption="Tax credit with materials at the highest share allowed"
        head={['Labor', 'Materials counted', 'Total credit', 'Each year']} rows={rows}
        note={`For costs paid electronically up to ${f.date(`${y}-${m}-${d}`)}, with full ownership of the property. You need at least that much income tax each year to use the whole credit (Income Tax Code, Article 39B).`} />
    );
  }
  return (
    <AnswerTable over="Μείωση ανά δαπάνη" q="Πόση μείωση φόρου δίνει κάθε δαπάνη ανακαίνισης;"
      lead={`Εργασίες ${f.feWhole(EG)} και υλικά ${f.feWhole(eg.materialsCounted)} μειώνουν τον φόρο εισοδήματος κατά ${f.feWhole(eg.total)}: ${f.feWhole(eg.perYear)} τον χρόνο για ${f.fn(RENO_39B_YEARS)}\u00a0έτη.`}
      caption="Μείωση φόρου με υλικά στο ανώτατο που μετρά"
      head={['Εργασίες', 'Υλικά που μετρούν', 'Μείωση συνολικά', 'Κάθε έτος']} rows={rows}
      note={`Για δαπάνες πληρωμένες ηλεκτρονικά έως ${RENO_39B_TO}, με πλήρη κυριότητα. Για να πάρεις όλη τη μείωση, ο φόρος σου κάθε έτος πρέπει να φτάνει το ποσό της τελευταίας στήλης (άρθρο 39Β ΚΦΕ).`} />
  );
}
