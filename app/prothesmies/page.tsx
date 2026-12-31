// ═══════════════════════════════════════════════════════════════════════════
// /prothesmies — οι προθεσμίες του ιδιοκτήτη για τον τρέχοντα και τον επόμενο μήνα
// ─────────────────────────────────────────────────────────────────────────
// Ξαναχτίζεται μία φορά την ημέρα (`revalidate`): την 1η του μήνα ο «τρέχων»
// αλλάζει μόνος του, χωρίς νέα έκδοση. Ολο το περιεχόμενο από το φορολογικό
// ημερολόγιο (lib/seo/prothesmies.ts).
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { PROTHESMIES_PATH, deadlinesOfMonth, monthKeyOf, monthLabel, monthLabelAcc, shiftMonth } from '@/lib/seo/prothesmies';
import { shareImage } from '../og/share';
import { publicMetadata } from '../publicMetadata';
import { ProthesmiesPage, prothesmiesJsonLd, HUB_NAME, H1_STYLE } from './view';

export const revalidate = 86400;

const months = (today: string) => [monthKeyOf(today), shiftMonth(monthKeyOf(today), 1)];
/** «Ιανουάριος και Φεβρουάριος 2027»: η χρονιά μία φορά, όταν είναι ίδια. */
const titleOf = (today: string) => {
  const [a, b] = months(today).map(monthLabel);
  return `${HUB_NAME}: ${a.slice(-4) === b.slice(-4) ? a.slice(0, -5) : a} και ${b}`;
};
const descOf = (today: string) => {
  const [a, b] = months(today);
  const n = deadlinesOfMonth(a).length + deadlinesOfMonth(b).length;
  return `Οι ${n} προθεσμίες του ιδιοκτήτη για ${monthLabelAcc(a)} και ${monthLabelAcc(b)}: πότε λήγει καθεμία, ποιον αφορά και ποια είναι η πηγή της.`;
};

export function generateMetadata(): Metadata {
  const today = athensToday();
  return publicMetadata({ title: titleOf(today), description: descOf(today), url: siteUrl(PROTHESMIES_PATH), image: shareImage('prothesmies') });
}

export default function Page() {
  const today = athensToday();
  const ms = months(today);
  return (
    <ProthesmiesPage
      heading={<h1 style={H1_STYLE}>{titleOf(today)}</h1>}
      intro={<>Ό,τι λήγει αυτόν και τον επόμενο μήνα για όποιον έχει ακίνητο: ΕΝΦΙΑ, δηλώσεις και, όπου υπάρχει
        βραχυχρόνια μίσθωση, οι μηνιαίες της υποχρεώσεις. Οι ημερομηνίες είναι του φορολογικού ημερολογίου της
        εφαρμογής, με την επίσημη πηγή δίπλα σε κάθε μία.</>}
      months={ms} today={today}
      jsonLd={prothesmiesJsonLd({ name: titleOf(today), description: descOf(today), path: PROTHESMIES_PATH, months: ms,
        crumbs: [{ name: HUB_NAME, path: PROTHESMIES_PATH }] })} />
  );
}
