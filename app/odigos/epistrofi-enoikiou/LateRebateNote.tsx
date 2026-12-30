'use client';
// Η ΠΡΟΘΕΣΜΙΑ ΤΗΣ 30/12/2026, ΜΕ ΤΗ ΜΕΡΑ ΤΟΥ ΑΝΑΓΝΩΣΤΗ (27/12/2026). Η σελίδα είναι
// αποθηκευμένη έως μία ημέρα: το HTML φέρνει τη μέρα που αποδόθηκε (`today`) και ο
// περιηγητής τη διορθώνει μόλις φορτώσει, ώστε στις 31/12 να μη γράφει «προλαβαίνεις».
// Το κείμενο κάθε κατάστασης: lib/guides/rentRebate.ts. Ο αγγλικός οδηγός δείχνει το ίδιο
// πλαίσιο (`lang="en"`), με τις ίδιες ημερομηνίες και την ίδια κατάσταση, από το `WORDS_EN`.
import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { athensToday, daysBetweenIso } from '@/lib/core/time';
import { lateRebateText, REBATE, REBATE_2026_LATE as L } from '@/lib/guides/rentRebate';

const never = () => () => {};
const now = () => athensToday();

/** «2026-12-30» → «30 December 2026». Ο φύλακας guard-en-client δεν αφήνει εδώ το lib/i18n/en. */
const dateEn = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/ /g, '\u00a0');
const leftEn = (d: number) => (d === 0 ? 'today' : d === 1 ? 'tomorrow' : `${d}\u00a0days left`);

const WORDS_EN = {
  open: (day: string) => ({
    title: `${L.year} rebate: you have until ${dateEn(L.to)} (${leftEn(daysBetweenIso(day, L.to))}).`,
    body: `This is for anyone who paid rent in ${L.taxYear} and got no rebate, or got less than they were due. `
      + `If you have not filed a tax return for ${L.taxYear}, file it now on myAADE, the tax authority’s portal. If you filed it with mistakes, file an amended return. `
      + 'In table 6 of form E1, the income tax return, check the rent and the number of the lease declaration. '
      + `The landlord must have declared the lease by ${dateEn(`${L.year}-${String(REBATE.leaseDeclBy.month).padStart(2, '0')}-${REBATE.leaseDeclBy.day}`)}. `
      + `Whatever you are due is paid by ${dateEn(L.paidBy)}.`,
    line: `Didn’t get the ${L.year} rebate? The ${L.taxYear} tax return can be filed or corrected until ${dateEn(L.to)} (${leftEn(daysBetweenIso(day, L.to))}).`,
  }),
  closed: () => ({
    title: `${L.year} rebate: the deadline for corrections passed on ${dateEn(L.to)}.`,
    body: `Anyone who filed or corrected their ${L.taxYear} tax return from ${dateEn(L.from)} to ${dateEn(L.to)} is paid whatever they are due by ${dateEn(L.paidBy)}.`,
    line: `Corrections for the ${L.year} rebate closed on ${dateEn(L.to)}. Payments are made by ${dateEn(L.paidBy)}.`,
  }),
} as const;

/** Η μικρή γραμμή (`compact`): τη δείχνει ο κόμβος των ενοικιαστών, στις δύο γλώσσες. */
type Props = { today: string; lang?: 'el' | 'en'; compact?: boolean };

export function LateRebateNote({ today, compact, lang = 'el' }: Props) {
  const day = useSyncExternalStore(never, now, () => today);
  const t = lateRebateText(day);
  if (!t) return null;
  const en = lang === 'en';
  const { title, body, line } = en ? WORDS_EN[t.open ? 'open' : 'closed'](day) : t;
  if (compact) return (
    <p className="lg-note lg-note-tip" style={{ margin: '0 0 24px' }}>
      {line}{' '}
      <Link href={en ? '/en/guides/rent-rebate-greece' : '/odigos/epistrofi-enoikiou'} className="lp-link po-tap-inline" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{en ? (t.open ? 'What to do today' : 'The guide') : t.open ? 'Τι κάνεις σήμερα' : 'Ο οδηγός'}</Link>
    </p>
  );
  return (
    <div className="lg-note lg-note-tip" style={{ margin: '0 0 20px' }}>
      <strong style={{ display: 'block', marginBottom: 4, color: 'var(--text-primary)' }}>{title}</strong>
      {body}
    </div>
  );
}
