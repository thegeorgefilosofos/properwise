// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ΣΤΑ ΑΓΓΛΙΚΑ (app/prothesmies, /en/tax-deadlines)
// ─────────────────────────────────────────────────────────────────────────
// Ιδιο φορολογικό ημερολόγιο (lib/tax/greekTaxCalendar.ts μέσω του
// lib/seo/prothesmies.ts): ίδιες ημερομηνίες, ίδιες επίσημες πηγές. Εδώ μόνο
// ο τίτλος κάθε υποχρέωσης ανά ΕΙΔΟΣ (`kind`) και η σειρά της δόσης από το
// αναγνωριστικό της· το ελληνικό κείμενο του ημερολογίου δεν διαβάζεται.
// ═══════════════════════════════════════════════════════════════════════════
import type { MonthDeadline } from '@/lib/seo/prothesmies';
import type { TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { parseMonthKey } from '@/lib/seo/prothesmies';
import { taxTitleEn } from '../taxTitleEn';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

/** «2026-11» → «November 2026». */
export const monthLabelEn = (key: string): string => {
  const p = parseMonthKey(key);
  return p ? `${MONTHS[p.month - 1]} ${p.year}` : key;
};

/** Ο τίτλος της υποχρέωσης του μήνα, από το είδος της. */
export const deadlineTitleEn = (d: MonthDeadline): string => obligationTitleEn(d.obligation);

/** Ο τίτλος μιας υποχρέωσης του ημερολογίου, από το είδος της (όχι από το ελληνικό `title`). */
export const obligationTitleEn = (o: TaxObligation): string => taxTitleEn(o);

/** «ENFIA, short-term rentals and tax returns»: μόνο όσα έχει ο μήνας, από το είδος των προθεσμιών του. */
function topicsOf(rows: readonly MonthDeadline[]): string {
  const has = (re: RegExp) => rows.some(d => re.test(d.obligation.kind));
  const t = [has(/^enfia-/) && 'ENFIA', has(/^str-/) && 'short-term rentals', has(/^(e9|income-decl|income-autofile)$/) && 'tax returns', has(/^income-instalment$/) && 'income tax']
    .filter((x): x is string => !!x);
  return t.length < 2 ? t.join('') : `${t.slice(0, -1).join(', ')} and ${t[t.length - 1]}`;
}

export const DEADLINES_EN = {
  hub: 'Tax deadlines for property owners in Greece',
  // Η χρονιά μία φορά όταν είναι ίδια: με δύο, Σεπτέμβριος και Οκτώβριος κόβονταν στη Google.
  title: (a: string, b: string) => `Greek property tax deadlines: ${a.slice(-4) === b.slice(-4) ? a.slice(0, -5) : a} and ${b}`,
  description: (n: number, a: string, b: string) =>
    `The ${n} deadlines for property owners in Greece in ${a} and ${b}, with the date, who it applies to and the official source.`,
  intro: 'What falls due this month and next for anyone who owns property in Greece: ENFIA (the annual property tax), tax returns and, for short-term rentals, the monthly obligations. Dates come from the app’s tax calendar, with the official source next to each. AADE is the Greek tax authority and myAADE is its online portal.',
  // Η ΣΕΛΙΔΑ ΕΝΟΣ ΜΗΝΑ (/en/tax-deadlines/2027-01), το ζεύγος του /prothesmies/2027-01.
  monthTitle: (m: string) => `Greek property tax deadlines in ${m}`,
  monthDescription: (rows: readonly MonthDeadline[], m: string) => {
    const t = topicsOf(rows), n = rows.length;
    return `Property owners in Greece have ${n === 1 ? 'one deadline' : `${n} deadlines`} in ${m}${/,| and /.test(t) || n === 1 ? ': ' : n === 2 ? ', both for ' : ', all for '}${t}. `
      + (t.includes(',') ? 'See dates and sources.' : 'See when each is due and who it applies to.');
  },
  monthIntro: (m: string, past: boolean) =>
    `What ${past ? 'fell' : 'falls'} due in ${m} for anyone who owns property in Greece, in date order. ENFIA is the annual property tax and AADE is the tax authority. The dates come from the app’s tax calendar, with the official source next to each.`,
  ahead: 'Coming months', nowAndNext: 'This month and next',
  nav: { nav: 'Other months', prev: 'Previous', next: 'Next', month: 'month' },
  none: 'The calendar has no owner deadline this month.',
  caption: (m: string) => `Deadlines in ${m}`,
  obligation: 'Obligation', by: 'Due',
  shortOnly: 'Short-term rentals only', everyone: 'Every owner', anyLet: 'Anyone who lets property', longOnly: 'Long-term rentals only',
  confidence: { statutory: 'Date set by law', announced: 'Last year’s date' } as Record<MonthDeadline['obligation']['confidence'], string>,
  source: 'Official source',
  fewer: 'If your amount is small, there are fewer installments; check your assessment notice.',
  ctaTitle: 'Reminders that come on their own',
  ctaBody: 'The app adds these deadlines to your property’s calendar and reminds you by email or phone notification, with the installment amount when it knows it.',
  more: ['What ENFIA comes to is worked out by the ', 'ENFIA calculator', ', and the tax on your rent by the ', 'rental income tax calculator', '.'] as const,
};
