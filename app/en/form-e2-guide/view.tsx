import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { e2Guide, OWN_USE_RATE } from '@/lib/tools/e2Odigos';
import { E1_4D2, E1_NO_DUTY } from '@/lib/accounting/e1Codes';
import { E2_USE } from '@/lib/billing/e2';
import { E2_PAGE_EN, e2FaqEn } from '@/lib/i18n/en/tools/e2';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { SectionHead, ToolCta } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED } from '../../pageUpdated';
import { ToolPageEn } from '../ToolPageEn';
import { E2Answers } from '../../symplirosi-e2/Answers';
import { E2Calculator, E2En } from '../lazy';

// Ο οδηγός Ε2 στα αγγλικά: η ίδια μηχανή, τα ίδια παραδείγματα με τον
// ελληνικό (lib/tools/e2Odigos.ts). Οι τιμές του εντύπου μένουν ελληνικές.
const PATH = '/en/form-e2-guide';
const EL = '/symplirosi-e2';
const D = E2_PAGE_EN;
const f = fmtFor('en');

const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const MORE = { marginTop: 'clamp(40px,5vw,60px)' } as const;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: D.title, description: D.description, url: siteUrl(PATH), image: shareImage('en-form-e2-guide') });
}

const YEAR = Number(PAGE_UPDATED[EL].slice(0, 4)) - 1;
const HOME = e2Guide({ year: YEAR, propType: 'apartment', use: 'lease', leaseCategory: 'residential', monthly: 600, from: `${YEAR}-03-01`, ownershipPct: 50 });
const SHOP = e2Guide({ year: YEAR, propType: 'shop', use: 'lease', leaseCategory: 'commercial', monthly: 1000 });

export default function Page() {
  const faq = e2FaqEn({
    rent: f.fe(600), months: HOME.cells.find(c => c.no === 10)?.value ?? '', gross: f.fe(HOME.gross),
    home: { code: HOME.e1.lines[0]?.code, spouse: HOME.e1.lines[0]?.spouseCode },
    shop: { code: SHOP.e1.lines[0]?.code, spouse: SHOP.e1.lines[0]?.spouseCode },
    vacant: E2_USE.vacant, ownUse: E2_USE.ownUse, shortTerm: E2_USE.shortTerm,
    ownRate: f.fpRate(OWN_USE_RATE * 100), ownCode: E1_4D2.own_use.business?.code, ownSpouse: E1_4D2.own_use.business?.spouseCode,
    noDuty: E1_NO_DUTY.code, noDutySpouse: E1_NO_DUTY.spouseCode,
    unpaid: { code: E1_4D2.unpaid.home?.code, spouse: E1_4D2.unpaid.home?.spouseCode },
  });
  // The answer first (22/12/2026), from the same example as the FAQ.
  const months = HOME.cells.find(c => c.no === 10)?.value ?? '';
  const quick = {
    q: 'How do I fill in Greek form E2 for a rented apartment?',
    a: 'One line per property: type, use in column 17, months rented and your ownership share. Column 13 takes the gross rent '
     + `that is yours: an apartment let at ${f.fe(600)} a month from March, owned 50%, gives ${months} months and ${f.fe(HOME.gross)}. `
     + `The amount goes to code ${HOME.e1.lines[0]?.code} on form E1 (${HOME.e1.lines[0]?.spouseCode} for a spouse).`,
  };
  return (
    <ToolPageEn answers={<E2Answers locale="en" />} quick={quick} guide={{ href: '/en/guides/greek-rental-income-tax-2026', label: 'The guide: Greek rental income tax' }}
      path={PATH} name={D.h1} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede} sources={{ kind: 'e2', checked: null, updated: PAGE_UPDATED[EL] }} faq={faq}
      after={
        <section className="po-tool-more" style={MORE}>
          <SectionHead over={D.nextOver} title={D.nextTitle} />
          <p style={PROSE}>
            {D.nextBody[0]}<Link href="/en/rental-income-tax-calculator" className="lp-link" style={LINK}>{D.nextBody[1]}</Link>{D.nextBody[2]}
            <Link href="/en/guides/greek-rental-income-tax-2026" className="lp-link" style={LINK}>{D.nextBody[3]}</Link>{D.nextBody[4]}
            <Link href="/en/short-term-vs-long-term-rental" className="lp-link" style={LINK}>{D.nextBody[5]}</Link>{D.nextBody[6]}
          </p>
          <p style={{ ...PROSE, marginTop: 12 }}>
            {D.buyBody[0]}<Link href="/en/mortgage-calculator" className="lp-link" style={LINK}>{D.buyBody[1]}</Link>{D.buyBody[2]}
            <Link href="/en/property-purchase-costs" className="lp-link" style={LINK}>{D.buyBody[3]}</Link>{D.buyBody[4]}
          </p>
        </section>
      }>
      <Suspense fallback={<div style={{ minHeight: 720 }} aria-hidden/>}>
        <E2En><E2Calculator today={athensToday()} cta={<ToolCta locale="en" tool="/symplirosi-e2" title={D.ctaTitle} body={D.ctaBody} />}/></E2En>
      </Suspense>
    </ToolPageEn>
  );
}
