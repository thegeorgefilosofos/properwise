// ═══════════════════════════════════════════════════════════════════════════
// /en/methodology: ΑΠΟ ΠΟΥ ΒΓΑΙΝΕΙ ΚΑΘΕ ΑΡΙΘΜΟΣ, ΣΤΑ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Ζεύγος του /methodologia (app/methodologia/view.tsx): ίδια διάταξη, ίδιο μητρώο
// διαβασμένο τη στιγμή της απόδοσης, ίδιες σταθερές. Τα αγγλικά ονόματα κανόνων και
// πηγών από το lib/i18n/en/rules.ts. Αλλαγή στο ένα κείμενο θέλει αλλαγή και στο άλλο.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { RENTAL_TAX_BRACKETS_2026 } from '@/lib/billing/greekTax';
import { IDENTITY } from '@/lib/legal/identity';
import { RECHECK_MONTHS, WARN_DAYS } from '@/lib/legal/validity';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { organizationNode, ORG_REF, WEBSITE_ID, shareImageNode } from '@/lib/seo/organization';
import { rulesMetaEn } from '@/lib/i18n/en/rules';
import { topicEn } from '@/lib/i18n/en/topics';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../../PublicChrome';
import { HubLink } from '../../HubParts';
import { LINK_STYLE } from '../../linkStyle';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { RuleList } from '../../thema/RuleList';
import { allRuleRows, ruleGroups } from '../../thema/rules';
import { Crumbs, Section, Byline, TwoCol, FactCard, LinkBox, Fold } from '../../thema/parts';
import { METHOD_PUBLISHED, METHOD_UPDATED } from '../../thema/hubDates';
import { HUBS } from '../../thema/hubs';

const PATH = '/en/methodology';
const URL = siteUrl(PATH);
const LABEL = 'How we calculate';
const TITLE = 'How we calculate: one engine, official sources';
const DESC =
  `Every rate, limit and deadline on ${PRODUCT_NAME} is written in one place in the code, `
  + 'with the law behind it and the day the source was read.';

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('en-methodology') });

/** «15% up to €12,000, … and 45% above €36,000», από τα ίδια κλιμάκια με το `RENT_SCALE` των κόμβων. */
const f = fmtFor('en');
const RENT_SCALE = (() => {
  const parts = RENTAL_TAX_BRACKETS_2026.map(b => (Number.isFinite(b.to)
    ? `${f.fpRate(b.rate * 100)} up to ${f.feWhole(b.to)}` : `${f.fpRate(b.rate * 100)} above ${f.feWhole(b.from)}`));
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
})();

const months = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`;
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

const P = { fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: `0 0 ${T.sp.lg}px`, textWrap: 'pretty' } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

export default function Page() {
  const rows = allRuleRows();
  const gazette = rows.filter(r => r.href.includes('et.gr/apiFEK/')).length;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'Article',
        '@id': `${URL}#article`,
        url: URL,
        headline: TITLE,
        description: DESC,
        inLanguage: 'en',
        image: shareImageNode(siteUrl('/og/en-methodology')),
        datePublished: METHOD_PUBLISHED.en,
        dateModified: METHOD_UPDATED,
        mainEntityOfPage: URL,
        isPartOf: { '@id': WEBSITE_ID },
        author: ORG_REF,
        publisher: ORG_REF,
        about: { '@type': 'Thing', name: 'Calculation methodology and sources' },
      },
      { '@id': `${URL}#breadcrumb`, ...breadcrumbJsonLd([{ name: LABEL, path: PATH }], HOME_CRUMB_EN) },
    ],
  };

  const aside = <>
    <FactCard title="The register at a glance" facts={[
      { k: 'Rules in the register', v: String(rows.length) },
      { k: 'With a link to the Government Gazette', v: String(gazette) },
      { k: 'Alert before a rule expires', v: days(WARN_DAYS) },
      { k: 'Read again within', v: months(RECHECK_MONTHS) },
    ]} note="The counts come from the register each time this page is built." />
    <LinkBox title="The rules in practice" links={[
      ...HUBS.map(h => topicEn(h.slug)).map(t => ({ href: t.href, label: t.label })),
      { href: '/en/guides', label: 'All guides' },
      { href: '/en/trust', label: 'About us' },
      { href: '/en/press', label: 'Press' },
    ]} />
  </>;

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader locale="en" entry="guide" />
      <main data-nohy="" style={{ ...WRAP, padding: `clamp(24px,3.4vw,40px) ${WRAP_PAD} clamp(48px,6vw,80px)` }}>
        <Crumbs home={['/en', 'Home', 'Breadcrumb']} trail={[]} current={LABEL} />
        <TwoCol asideLabel="Summary of the register" aside={aside} main={<>
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
            lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
            {TITLE}
          </h1>
          <Byline locale="en" updated={METHOD_UPDATED} anchor={{ href: '#register', label: 'The register' }} />
          <p style={{ ...P, fontSize: 18, color: 'var(--text-primary)' }}>
            {`Every number on ${PRODUCT_NAME} comes from the same code that does the calculations in the app. Every rule has its official source next to it, with the day that source was read.`}
          </p>
          <Section id="one-source" over="The engine" title="One source for every number">
            <p style={P}>
              Every rate, limit, fee and deadline lives in one place in the app’s engine: the brackets for rental income, the
              coefficients of ENFIA (Greece’s annual property tax), the climate crisis resilience fee on short-term stays, the
              installments and the dates of the tax calendar. The calculators, the guides, the topic pages and the app itself all
              read from there. When the law changes, one place changes and every page follows.
            </p>
            <p style={P}>
              {`The rental income brackets in the guides, for example, are not a copy. They are the same table that calculates the tax: ${RENT_SCALE}.`}
            </p>
            <p style={{ ...P, margin: 0 }}>
              No figure for tax, ENFIA, a deadline or a price is typed by hand into the text of a page. Automatic checks run on
              every change to the code. They stop it when a digit does not come from the engine or when a page shows a different
              date from the site map.
            </p>
          </Section>
        </>} />

        <Section id="register" over="The register of rules" title="How long each rule applies and where it comes from"
          lede={`Brackets, limits and fees apply for a set period. For each one, the app keeps how long it applies, where it lives in the engine, its official source (the Government Gazette, a law or a decision by AADE, the Greek tax authority) and the day that source was read. An automatic check sends an alert ${days(WARN_DAYS)} before a rule expires and when ${months(RECHECK_MONTHS)} have passed since its source was last read.`}>
          <div className="th-folds">
            {ruleGroups().map((g, i) => (
              <Fold key={g.titleEn} title={g.titleEn} open={i === 0} meta={rulesMetaEn(g.rows)}>
                <RuleList locale="en" label={`The register of rules: ${g.titleEn}`} rows={g.rows} />
              </Fold>
            ))}
          </div>
        </Section>

        <div className="th-split">
          <Section id="dates" over="The dates" title="What each date means">
            <ul className="lg-ul" style={{ margin: 0 }}>
              <li style={{ ...P, margin: `0 0 ${T.sp.md}px` }}>
                <strong style={STRONG}>Last updated.</strong> The last real change to the text or the numbers of the page. Search
                engines read the same date in the site map. It does not change for style corrections.
              </li>
              <li style={{ ...P, margin: `0 0 ${T.sp.md}px` }}>
                <strong style={STRONG}>Source read.</strong> The day the official text of the rule was read and compared with what
                the engine calculates.
              </li>
              <li style={{ ...P, margin: 0 }}>
                What counts is always the law in force on the day of the transaction. Before you sign or file anything, ask an
                accountant or a lawyer.
              </li>
            </ul>
          </Section>

          <div>
            <Section id="limits" over="The limits" title="What the calculations are not">
              <p style={{ ...P, margin: 0 }}>
                The amounts are estimates. The official document is AADE’s assessment notice, and your accountant decides what goes
                on the return. Where the law leaves room for interpretation or a date has not been announced yet, the page says so
                and shows the official source instead of an unmarked estimate.
              </p>
            </Section>

            <Section id="corrections" over="Who writes" title="Authorship and corrections">
              <p style={{ ...P, margin: 0 }}>
                {`The ${PRODUCT_NAME} team writes the guides, the calculators and this page. If you find a mistake in a number or a source, write to `}
                <a href={`mailto:${IDENTITY.supportEmail}`} className="lp-link" style={LINK_STYLE}>{IDENTITY.supportEmail}</a>
                {' with the address of the page. The correction also changes the page’s “last updated” date. For the team and where the data is kept, see '}
                <HubLink href="/en/trust">About us</HubLink>.
              </p>
            </Section>
          </div>
        </div>
      </main>
      <PublicFooter locale="en" entry="guide" />
    </div>
  );
}
