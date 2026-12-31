// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΣΤΑ ΑΓΓΛΙΚΑ: Ο ΚΟΙΝΟΣ ΣΚΕΛΕΤΟΣ ΤΟΥ ΚΟΜΒΟΥ ΚΑΙ ΚΑΘΕ ΜΗΝΑ
// ─────────────────────────────────────────────────────────────────────────
// Το αγγλικό του app/prothesmies/view.tsx: ίδια σειρά, ίδιος πίνακας, ίδια
// πλοήγηση μηνών και ίδιο σχήμα (ItemList). Οι προθεσμίες από το ίδιο
// lib/seo/prothesmies.ts, οι τίτλοι τους από το lib/i18n/taxTitleEn.ts.
// ═══════════════════════════════════════════════════════════════════════════
import { CalendarSubscribe } from '../../CalendarSubscribe';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { organizationNode, pageNode } from '@/lib/seo/organization';
import { DEADLINES_EN_PATH, deadlinesOfMonth, hasMonthPage, monthPathEn, PROTHESMIES_UPDATED, upcomingMonths, type MonthDeadline } from '@/lib/seo/prothesmies';
import { DEADLINES_EN as D, deadlineTitleEn, monthLabelEn } from '@/lib/i18n/en/deadlines';
import { metaLine } from '@/lib/ui/metaLine';
import { PublicHeader, PublicFooter, JsonLd, ToolCta, WRAP, WRAP_PAD } from '../../PublicChrome';
import { isEnfiaInstalment } from '../../prothesmies/MonthDeadlines';
import { MonthNav } from '../../prothesmies/view';

const f = fmtFor('en');
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const AUDIENCE = { all: D.everyone, rent: D.anyLet, short: D.shortOnly, long: D.longOnly } as const satisfies Record<MonthDeadline['audience'], string>;
const NAV = { ...D.nav, label: monthLabelEn, path: monthPathEn };

const link = (href: string, text: ReactNode) => <Link href={href} className="lp-link po-tap-inline" style={LINK}>{text}</Link>;

/** Ο πίνακας ενός μήνα. Τον δείχνει και ο κόμβος ΕΝΦΙΑ (app/en/topics), με `h3` και χωρίς απόσταση από πάνω. */
export function Month({ month, today, linkTitle, heading: H = 'h2', flush = false }: { month: string; today: string; linkTitle: boolean; heading?: 'h2' | 'h3'; flush?: boolean }) {
  const rows = deadlinesOfMonth(month);
  const label = monthLabelEn(month);
  return (
    <section aria-labelledby={`m-${month}`} style={{ marginTop: flush ? 0 : 'clamp(28px,4vw,40px)' }}>
      <H id={`m-${month}`} style={{ fontSize: 'clamp(20px,2.4vw,24px)', fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 12px' }}>
        {linkTitle && hasMonthPage(month, today)
          ? <Link href={monthPathEn(month)} className="lp-link" style={{ color: 'inherit', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{label}</Link>
          : label}
      </H>
      {rows.length === 0 ? (
        <p style={{ margin: 0, fontSize: 15, color: 'var(--text-secondary)' }}>{D.none}</p>
      ) : (
        <div className="po-table-box gd-table">
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ ['--tbl-min' as string]: '420px' }}>
              <caption>{D.caption(label)}</caption>
              <thead>
                <tr>
                  <th scope="col">{D.obligation}</th>
                  <th scope="col" className="num">{D.by}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(d => (
                  <tr key={d.obligation.id}>
                    <th scope="row">
                      <span style={{ display: 'block', color: 'var(--text-primary)', fontWeight: 600 }}>{deadlineTitleEn(d)}</span>
                      <span style={{ display: 'block', marginTop: 2, fontSize: 12, color: 'var(--text-tertiary)' }}>
                        {metaLine(AUDIENCE[d.audience], D.confidence[d.obligation.confidence])}{'\u00a0·\u00a0'}
                        <a href={d.obligation.official_url} target="_blank" rel="noopener noreferrer" className="lp-link po-tap-inline"
                          style={{ color: 'var(--accent)', textDecoration: 'none', whiteSpace: 'nowrap' }}>{D.source}</a>
                      </span>
                    </th>
                    <td className="num gd-date po-stack-lead">{f.date(d.obligation.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

/** Ο κόμβος (χωρίς `nav`) ή η σελίδα ενός μήνα (`nav`: ο μήνας της). Το `<h1>` το γράφει η σελίδα. */
export function DeadlinesPageEn({ heading, name, description, path, intro, months, today, nav }: {
  heading: ReactNode; name: string; description: string; path: string; intro: string;
  months: readonly string[]; today: string; nav?: string;
}) {
  const items = months.flatMap(m => deadlinesOfMonth(m));
  const ahead = upcomingMonths(today).filter(m => !months.includes(m));
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          {
            ...pageNode('CollectionPage', siteUrl(path), 'en'), name, description, dateModified: PROTHESMIES_UPDATED,
            citation: [...new Set(items.map(d => d.obligation.official_url))],
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: items.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: `${f.date(d.obligation.date)} · ${deadlineTitleEn(d)}` })),
            },
          },
          breadcrumbJsonLd([{ name: D.hub, path: DEADLINES_EN_PATH }, ...(nav ? [{ name: monthLabelEn(nav), path }] : [])], HOME_CRUMB_EN),
        ],
      }} />
      <PublicHeader locale="en" entry="guide" />
      <main data-nohy="" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        {heading}
        <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' }}>{intro}</p>
        <CalendarSubscribe en />

        {months.map(m => <Month key={m} month={m} today={today} linkTitle={!nav} />)}
        {items.some(isEnfiaInstalment) && (
          <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-tertiary)' }}>{D.fewer}</p>
        )}

        {nav && <MonthNav month={nav} today={today} words={NAV} />}

        <ToolCta locale="en" title={D.ctaTitle} body={D.ctaBody} />

        <section style={{ marginTop: 'clamp(28px,4vw,40px)' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 10px' }}>{D.ahead}</h2>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '8px 18px' }}>
            {ahead.map(m => <li key={m}>{link(monthPathEn(m), monthLabelEn(m))}</li>)}
            {nav && <li>{link(DEADLINES_EN_PATH, D.nowAndNext)}</li>}
          </ul>
          <p style={{ margin: '16px 0 0', fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
            What each deadline means and who has to act is in the guide {link('/en/guides/greek-property-tax-calendar', 'Greek property tax calendar for owners')}.{' '}
            {D.more[0]}{link('/en/enfia-calculator', D.more[1])}{D.more[2]}{link('/en/rental-income-tax-calculator', D.more[3])}{D.more[4]}
          </p>
        </section>
      </main>
      <PublicFooter locale="en" entry="guide" />
    </div>
  );
}
