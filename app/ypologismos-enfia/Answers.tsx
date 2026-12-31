// Πόσο ΕΝΦΙΑ πληρώνει ένα διαμέρισμα, ανά τετραγωνικά και τιμή ζώνης. Κάθε ποσό
// από την `estimateENFIA`, με τη φορολογητέα αξία του άρθρου 6, όπως η φόρμα.
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { AnswerTable } from '../AnswerTable';
import { enfiaFlat, FLAT } from './seo';

const SQM = [50, 80, 100, 120] as const;
const ZONES = [700, 1_200, 2_000, 3_000] as const;
const EG = { sqm: 80, zone: 1_200 } as const;

export function EnfiaAnswers({ year, locale = 'el' }: { year: number; locale?: Locale }) {
  const f = fmtFor(locale);
  const eg = f.fe(enfiaFlat(EG.sqm, EG.zone, year));
  const rows = SQM.map(m => [`${f.fn(m)} ${locale === 'el' ? 'τ.μ.' : 'm²'}`, ...ZONES.map(z => f.fe(enfiaFlat(m, z, year)))]);
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over="Amounts by size and zone" q={`How much is ENFIA for a home in Greece in ${year}?`}
        lead={`ENFIA ${year} on an apartment of ${f.fn(EG.sqm)}\u00a0m² with a zone price of ${f.feWhole(EG.zone)} per m² is about ${eg} a year.`}
        caption={`Yearly ENFIA ${year} by floor area and zone price`}
        head={['Floor area', ...ZONES.map(z => `Zone ${f.feWhole(z)}`)]} rows={rows}
        note={`For a second-floor apartment that is ${FLAT.years}\u00a0years old, with one facade, full ownership and no other property. The automatic reduction is already taken off (Law 5219/2025, Articles 6 and 11). Your own amount is on the AADE assessment notice.`} />
    );
  }
  return (
    <AnswerTable over="Ποσά ανά μέγεθος και ζώνη" q={`Πόσο είναι ο ΕΝΦΙΑ για ένα σπίτι το ${year};`}
      lead={`Διαμέρισμα ${f.fn(EG.sqm)}\u00a0τ.μ. με τιμή ζώνης ${f.feWhole(EG.zone)} ανά τ.μ. πληρώνει περίπου ${eg} ΕΝΦΙΑ για το ${year}.`}
      caption={`Ετήσιος ΕΝΦΙΑ ${year} ανά τετραγωνικά και τιμή ζώνης`}
      head={['Εμβαδόν', ...ZONES.map(z => `Ζώνη ${f.feWhole(z)}`)]} rows={rows}
      note={`Για διαμέρισμα ${FLAT.years}\u00a0ετών στον 2ο όροφο, με μία πρόσοψη, πλήρη κυριότητα και κανένα άλλο ακίνητο. Η αυτόματη μείωση έχει ήδη αφαιρεθεί (ν. 5219/2025, άρθρα 6 και 11). Το δικό σου ποσό είναι στο εκκαθαριστικό.`} />
  );
}
