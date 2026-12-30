// Σε ποιον κωδικό του Ε1 πηγαίνει κάθε χρήση, από τον πίνακα της μηχανής του Ε2.
import type { Locale } from '@/lib/i18n/locale';
import { E1_4D2, E1_NO_DUTY, type E1Code } from '@/lib/accounting/e1Codes';
import { AnswerTable } from '../AnswerTable';

type Row = { el: string; en: string; col: number; code: E1Code | null };
const ROWS: readonly Row[] = [
  { el: 'Ενοίκιο κατοικίας', en: 'Rent from a home', col: 13, code: E1_4D2.lease.home },
  { el: 'Ενοίκιο καταστήματος ή γραφείου', en: 'Rent from a shop or office', col: 13, code: E1_4D2.lease.business },
  { el: 'Αποθήκη ή στάθμευση σε ιδιώτη', en: 'Storage or parking, let to an individual', col: 13, code: E1_NO_DUTY },
  { el: 'Ενοίκιο που δεν εισέπραξες', en: 'Rent you did not collect', col: 16, code: E1_4D2.unpaid.home },
  { el: 'Επαγγελματικός χώρος που χρησιμοποιείς', en: 'Business space you use yourself', col: 15, code: E1_4D2.own_use.business },
];
const HOME = E1_4D2.lease.home!, SHOP = E1_4D2.lease.business!;

export function E2Answers({ locale = 'el' }: { locale?: Locale }) {
  const rows = ROWS.filter((r): r is Row & { code: E1Code } => !!r.code)
    .map(r => [r[locale], String(r.col), String(r.code.code), String(r.code.spouseCode)]);
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over="Columns and codes" q="Which E1 code does each type of rent go to?"
        lead={`Rent from a home goes to code ${HOME.code} on form E1, or ${HOME.spouseCode} for a spouse. Rent from a shop or office goes to ${SHOP.code} and ${SHOP.spouseCode}.`}
        caption="E2 column and E1 codes by use"
        head={['Income', 'E2 column', 'E1 code', 'Spouse']} rows={rows}
        note="From the codes on form E1, as set by AADE decision A.1062/2026." />
    );
  }
  return (
    <AnswerTable over="Στήλες και κωδικοί" q="Σε ποιον κωδικό του Ε1 πηγαίνει κάθε ενοίκιο;"
      lead={`Το ενοίκιο κατοικίας πηγαίνει στον κωδικό ${HOME.code} του Ε1 και στον ${HOME.spouseCode} για σύζυγο. Το ενοίκιο καταστήματος ή γραφείου στους ${SHOP.code} και ${SHOP.spouseCode}.`}
      caption="Στήλη του Ε2 και κωδικοί του Ε1 ανά εισόδημα"
      head={['Εισόδημα', 'Στήλη Ε2', 'Κωδικός Ε1', 'Σύζυγος']} rows={rows}
      note="Πίνακας 4Δ2 του Ε1, απόφαση ΑΑΔΕ Α.1062/2026 (ΦΕΚ Β΄ 1280/09.03.2026)." />
  );
}
