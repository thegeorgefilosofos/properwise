import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { DEADLINES_EN_PATH, deadlinesOfMonth, monthKeyOf, shiftMonth } from '@/lib/seo/prothesmies';
import { DEADLINES_EN as D, monthLabelEn } from '@/lib/i18n/en/deadlines';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { H1_STYLE } from '../../prothesmies/view';
import { DeadlinesPageEn } from './shell';

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΣΤΑ ΑΓΓΛΙΚΑ: Ο ΚΟΜΒΟΣ, ΜΕ ΤΟΝ ΤΡΕΧΟΝΤΑ ΚΑΙ ΤΟΝ ΕΠΟΜΕΝΟ ΜΗΝΑ
// ─────────────────────────────────────────────────────────────────────────
// Ως τις 29/12/2026 υπήρχε μόνο αυτή η σελίδα. Τώρα κάθε μήνας έχει τη δική του
// και στα αγγλικά (months.tsx), όπως το /prothesmies/yyyy-mm.
// ═══════════════════════════════════════════════════════════════════════════
const months = (today: string) => [monthKeyOf(today), shiftMonth(monthKeyOf(today), 1)];
const titleOf = (today: string) => { const [a, b] = months(today); return D.title(monthLabelEn(a), monthLabelEn(b)); };
const descOf = (today: string) => {
  const [a, b] = months(today);
  return D.description(deadlinesOfMonth(a).length + deadlinesOfMonth(b).length, monthLabelEn(a), monthLabelEn(b));
};

export function generateMetadata(): Metadata {
  const today = athensToday();
  return publicMetadata({ title: titleOf(today), description: descOf(today), url: siteUrl(DEADLINES_EN_PATH), image: shareImage('en-tax-deadlines') });
}

export default function Page() {
  const today = athensToday();
  return (
    <DeadlinesPageEn heading={<h1 style={H1_STYLE}>{titleOf(today)}</h1>} name={titleOf(today)} description={descOf(today)}
      path={DEADLINES_EN_PATH} intro={D.intro} months={months(today)} today={today} />
  );
}
