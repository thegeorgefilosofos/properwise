// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΕΛΙΔΑ ΤΩΝ ΠΡΟΘΕΣΜΙΩΝ: σκελετός, διαδρομή, σχήμα και σύνδεσμοι
// ─────────────────────────────────────────────────────────────────────────
// Κοινός για τη ρίζα (τρέχων και επόμενος μήνας) και για κάθε μήνα. Το σχήμα
// είναι ItemList: κάθε προθεσμία μία γραμμή, με την ημερομηνία στο όνομα και
// την επίσημη πηγή ως διεύθυνση. Οχι Event: μια προθεσμία δεν είναι εκδήλωση
// με τόπο· η Google δεν δείχνει τέτοια ως αποτέλεσμα εκδήλωσης.
// ═══════════════════════════════════════════════════════════════════════════
import { CalendarSubscribe } from '../CalendarSubscribe';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { grDate } from '@/lib/core/format';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { organizationNode, pageNode } from '@/lib/seo/organization';
import {
  PROTHESMIES_PATH, PROTHESMIES_UPDATED, deadlinesOfMonth, hasMonthPage, monthLabel, monthPath, shiftMonth, upcomingMonths,
} from '@/lib/seo/prothesmies';
import { PublicHeader, PublicFooter, JsonLd, ToolCta, WRAP, WRAP_PAD } from '../PublicChrome';
import { MonthDeadlines, isEnfiaInstalment } from './MonthDeadlines';
import { ENFIA_FEWER_HINT } from '@/lib/tax/greekTaxCalendar';

export const HUB_NAME = 'Προθεσμίες ιδιοκτήτη';
export const GUIDE_PATH = '/odigos/forologikes-prothesmies-idioktiton';

/** Το σχήμα μιας σελίδας με τους μήνες της. */
export function prothesmiesJsonLd({ name, description, path, months, crumbs }: {
  name: string; description: string; path: string; months: readonly string[];
  crumbs: readonly { name: string; path: string }[];
}) {
  const items = months.flatMap(m => deadlinesOfMonth(m));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        ...pageNode('CollectionPage', siteUrl(path), 'el'), name, description, dateModified: PROTHESMIES_UPDATED,
        // ΟΙ ΕΠΙΣΗΜΕΣ ΠΗΓΕΣ ΣΤΟ `citation`, ΟΧΙ ΣΤΟ `url` ΤΗΣ ΛΙΣΤΑΣ (30/12/2026): το `ListItem.url`
        // είναι σελίδα του ιστότοπου· εδώ έδειχνε σε aade.gr, με την ίδια διεύθυνση σε πολλές γραμμές.
        citation: [...new Set(items.map(d => d.obligation.official_url))],
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: items.map((d, i) => ({
            '@type': 'ListItem', position: i + 1,
            name: `${grDate(d.obligation.date)} · ${d.obligation.title}`,
          })),
        },
      },
      breadcrumbJsonLd(crumbs),
    ],
  };
}

const link = (href: string, text: ReactNode) => (
  <Link href={href} className="lp-link po-tap-inline" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{text}</Link>
);

/**
 * ΠΡΟΗΓΟΥΜΕΝΟΣ ΚΑΙ ΕΠΟΜΕΝΟΣ ΜΗΝΑΣ, ΜΟΝΟ ΜΕΣΑ ΣΤΟ ΠΑΡΑΘΥΡΟ (έλεγχος SEO 22/12/2026).
 * Σύνδεσμος μόνο προς μήνα που ανοίγει (`hasMonthPage`): ο πρώτος μήνας του
 * παραθύρου δεν δείχνει «Προηγούμενος» και ο τελευταίος δεν δείχνει «Επόμενος».
 *
 * Δύο ίσες στήλες, η καθεμία κάρτα με ετικέτα και μήνα (`.pth-step`, app/globals.css).
 * Στην άκρη μένει μία κάρτα, στο ίδιο πλάτος και ύψος, στο κέντρο: ούτε κενό
 * στοιχείο που κρατά τη θέση της άλλης, ούτε κάρτα κολλημένη στη μία πλευρά,
 * ούτε αλλαγή ύψους από μήνα σε μήνα.
 */
/** Η κατεύθυνση ως σχήμα, όχι ως χαρακτήρας βέλους μέσα στο κείμενο (guard-no-arrows). */
const Chevron = ({ dir }: { dir: 'prev' | 'next' }) => (
  <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="pth-chev">
    <path d={dir === 'prev' ? 'M7.5 2.5 4 6l3.5 3.5' : 'M4.5 2.5 8 6l-3.5 3.5'} />
  </svg>
);

/** Οι λέξεις και οι διευθύνσεις της πλοήγησης· τα αγγλικά τα δίνει το app/en/tax-deadlines/shell.tsx. */
const NAV_EL = { nav: 'Άλλοι μήνες', prev: 'Προηγούμενος', next: 'Επόμενος', month: 'μήνας', label: monthLabel, path: monthPath };
export type MonthNavWords = typeof NAV_EL;

export function MonthNav({ month, today, words: w = NAV_EL }: { month: string; today: string; words?: MonthNavWords }) {
  const sides = [
    { key: shiftMonth(month, -1), dir: 'prev' as const, label: w.prev },
    { key: shiftMonth(month, 1), dir: 'next' as const, label: w.next },
  ].filter(s => hasMonthPage(s.key, today));
  if (!sides.length) return null;
  const single = sides.length === 1;
  return (
    <nav aria-label={w.nav} className="pth-nav">
      {sides.map(s => (
        <Link key={s.dir} href={w.path(s.key)} rel={s.dir} className="lp-link pth-step" data-dir={s.dir} data-single={single ? '' : undefined}>
          {/* Ο αναγνώστης οθόνης ακούει «Προηγούμενος μήνας: Μάιος 2026»· η κατεύθυνση είναι σχήμα, δεν διαβάζεται. */}
          <span className="pth-step-label">
            {s.dir === 'prev' && <Chevron dir="prev" />}{s.label}<span className="sr-only">{` ${w.month}:`}</span>
            {s.dir === 'next' && <Chevron dir="next" />}
          </span>
          <span className="pth-step-month">{w.label(s.key)}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Ο σκελετός: τίτλος, εισαγωγή, μήνες, πλοήγηση, υπενθυμίσεις. */
/** Το ύφος του τίτλου της σελίδας· ο ίδιος ο `<h1>` γράφεται στη σελίδα. */
export const H1_STYLE = { fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em', lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' } as const;

export function ProthesmiesPage({ heading, intro, months, today, nav, jsonLd }: {
  heading: ReactNode; intro: ReactNode; months: readonly string[]; today: string;
  /** Ο μήνας της σελίδας, για προηγούμενο/επόμενο. Κενό στη ρίζα. */
  nav?: string; jsonLd: object;
}) {
  const ahead = upcomingMonths(today).filter(m => !months.includes(m));
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader entry="guide" />
      <main data-nohy="" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        {heading}
        <p className="po-just" style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>{intro}</p>
        <CalendarSubscribe />

        {months.map(m => <MonthDeadlines key={m} month={m} linkTitle={!nav} />)}
        {/* Η σημείωση για τις λιγότερες δόσεις, μία φορά ανά σελίδα. */}
        {months.some(m => deadlinesOfMonth(m).some(isEnfiaInstalment)) && (
          <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-tertiary)' }}>{ENFIA_FEWER_HINT}</p>
        )}

        {nav && <MonthNav month={nav} today={today} />}

        <ToolCta
          title="Οι υπενθυμίσεις έρχονται μόνες τους"
          body={<>Η εφαρμογή γράφει αυτές τις προθεσμίες στο ημερολόγιο του ακινήτου και στέλνει υπενθύμιση με
            email ή ειδοποίηση στο κινητό, με το ποσό της δόσης όταν το ξέρει.</>} />

        <section style={{ marginTop: 'clamp(28px,4vw,40px)' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 10px' }}>Οι επόμενοι μήνες</h2>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '8px 18px' }}>
            {ahead.map(m => <li key={m}>{link(monthPath(m), monthLabel(m))}</li>)}
            {nav && <li>{link(PROTHESMIES_PATH, 'Τρέχων και επόμενος μήνας')}</li>}
          </ul>
          <p style={{ margin: '16px 0 0', fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
            Τι σημαίνει κάθε προθεσμία και ποιος την κάνει το εξηγεί ο {link(GUIDE_PATH, 'οδηγός για τις φορολογικές προθεσμίες')}.
            Το ποσό του ΕΝΦΙΑ το βγάζει ο {link('/ypologismos-enfia', 'υπολογισμός ΕΝΦΙΑ')} και τον φόρο των ενοικίων ο{' '}
            {link('/ypologismos-forou-enoikion', 'υπολογισμός φόρου ενοικίων')}.
          </p>
        </section>
      </main>
      <PublicFooter entry="guide" />
    </div>
  );
}
