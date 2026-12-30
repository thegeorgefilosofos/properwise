// Ο φόρος για κάθε μηνιαίο ενοίκιο, από την ίδια κλήση με το λυμένο παράδειγμα (seo.ts).
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { AnswerTable } from '../AnswerTable';
import { ratePct } from '../odigos/taxText';
import { rentExample } from './seo';

const RENTS = [300, 500, 700, 1_000, 1_500, 2_000, 3_000] as const;
const EG = 500;

export function RentAnswers({ year, locale = 'el' }: { year: number; locale?: Locale }) {
  const f = fmtFor(locale);
  const eg = rentExample(year, EG);
  const rows = RENTS.map(m => {
    const x = rentExample(year, m);
    return [f.feWhole(m), f.feWhole(x.gross), f.fe(x.tax), f.fe(x.net)];
  });
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over={`Tax by monthly rent, ${year}`} q="How much tax do I pay on each monthly rent?"
        lead={`Rent of ${f.feWhole(EG)} a month, or ${f.feWhole(eg.gross)} a year, costs ${f.fe(eg.tax)} in Greek income tax for ${year} and leaves ${f.fe(eg.net)}.`}
        caption={`Tax on rental income of ${year}, twelve months let`}
        head={['Monthly rent', 'Yearly rent', 'Tax', 'Left after tax']} rows={rows}
        note={`For an individual with no other rental income, after the ${ratePct(eg.rate)} standard deduction (Income Tax Code, Articles 39 and 40). ENFIA is separate.`} />
    );
  }
  return (
    <AnswerTable over={`Φόρος ανά ενοίκιο, ${year}`} q="Πόσος φόρος βγαίνει για κάθε μηνιαίο ενοίκιο;"
      lead={`Για ενοίκιο ${f.feWhole(EG)} τον μήνα, δηλαδή ${f.feWhole(eg.gross)} τον χρόνο, ο φόρος του ${year} είναι ${f.fe(eg.tax)} και μένουν ${f.fe(eg.net)}.`}
      caption={`Φόρος για ενοίκια του ${year}, δώδεκα μήνες μίσθωσης`}
      head={['Τον μήνα', 'Τον χρόνο', 'Φόρος', 'Μένουν']} rows={rows}
      note={`Για φυσικό πρόσωπο χωρίς άλλα ενοίκια, μετά την τεκμαρτή έκπτωση ${ratePct(eg.rate)} (άρθρα 39 και 40 ΚΦΕ). Ο ΕΝΦΙΑ είναι χωριστός.`} />
  );
}
