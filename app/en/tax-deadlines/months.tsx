// ═══════════════════════════════════════════════════════════════════════════
// /en/tax-deadlines/yyyy-mm — ΤΟ ΖΕΥΓΟΣ ΤΟΥ /prothesmies/yyyy-mm
// ─────────────────────────────────────────────────────────────────────────
// ΧΩΡΙΣ ΔΙΚΗ ΤΟΥ ΣΥΝΑΡΤΗΣΗ. Τον αποδίδει ο διανομέας του /en
// (app/en/[[...slug]]/page.tsx): προαποδίδει τους δώδεκα επόμενους μήνες
// (`monthKeysEn`) και χτίζει έναν περασμένο την πρώτη φορά που ζητηθεί.
//
// ΟΙ ΙΔΙΟΙ ΟΡΟΙ ΜΕ ΤΑ ΕΛΛΗΝΙΚΑ, ΑΠΟ ΤΙΣ ΙΔΙΕΣ ΣΥΝΑΡΤΗΣΕΙΣ (lib/seo/prothesmies.ts):
// μήνας έξω από το παράθυρο, χωρίς προθεσμία ή κάτι που δεν είναι μήνας δίνει
// 404 (`hasMonthPage`). Ο περασμένος μήνας ανοίγει εκτός ευρετηρίου, χωρίς
// canonical και χωρίς hreflang (`isIndexedMonth`).
//
// ΤΟ ΑΡΧΕΙΟ ΔΕΝ ΛΕΓΕΤΑΙ view.tsx: δεν είναι μία σελίδα αλλά ένας κανόνας για
// πολλές και το ζεύγος της καθεμιάς βγαίνει με κανόνα στο lib/i18n/paths.ts.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { DEADLINES_EN_PATH, deadlinesOfMonth, hasMonthPage, isIndexedMonth, monthKeyOf, monthPathEn, upcomingMonths } from '@/lib/seo/prothesmies';
import { DEADLINES_EN as D, monthLabelEn } from '@/lib/i18n/en/deadlines';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { H1_STYLE } from '../../prothesmies/view';
import { DeadlinesPageEn } from './shell';

const titleOf = (m: string) => D.monthTitle(monthLabelEn(m));
const descOf = (m: string) => D.monthDescription(deadlinesOfMonth(m), monthLabelEn(m));

/** Οι διευθύνσεις των μηνών που προαποδίδονται, για το `generateStaticParams` του διανομέα. */
export const monthKeysEn = (): string[] => upcomingMonths(athensToday()).map(monthPathEn);

/** Η σελίδα του μήνα μιας διεύθυνσης του /en, ή `undefined` όταν δεν ανοίγει (404). */
export function monthViewEn(path: string) {
  const prefix = `${DEADLINES_EN_PATH}/`;
  const m = path.startsWith(prefix) ? path.slice(prefix.length) : '';
  if (!hasMonthPage(m, athensToday())) return undefined;
  return {
    default: function Page() {
      const today = athensToday();
      return (
        <DeadlinesPageEn heading={<h1 style={H1_STYLE}>{titleOf(m)}</h1>} name={titleOf(m)} description={descOf(m)}
          path={monthPathEn(m)} intro={D.monthIntro(monthLabelEn(m), m < monthKeyOf(today))} months={[m]} today={today} nav={m} />
      );
    },
    generateMetadata: (): Metadata => {
      const meta = publicMetadata({ title: titleOf(m), description: descOf(m), url: siteUrl(monthPathEn(m)), image: shareImage('en-tax-deadlines') });
      return isIndexedMonth(m, athensToday()) ? meta : { ...meta, robots: { index: false, follow: true }, alternates: {} };
    },
  };
}
