import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { ENFIA_AGE_BANDS, ENFIA_PRE_YEAR, ENFIA_CENTURY_YEARS, ENFIA_REDUCTIONS, ENFIA_SURCHARGE_THRESHOLD, ENFIA_ZONE_TAX, ENFIA_WEALTH_REDUCTION, enfiaOldBuildingYears } from '@/lib/billing/enfia';
import { ENFIA_INSTALMENTS } from '@/lib/tools/enfiaSchedule';
import { enfiaSignupHref } from '@/lib/tools/enfiaCarry';
import { ENFIA_PAGE_EN, enfiaFaqEn, smallSettlementReliefEn } from '@/lib/i18n/en/tools/enfia';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { AADE_DESTINATIONS, OBJECTIVE_VALUES } from '@/lib/tax/aade';
import { SectionHead, ToolCta } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED, limitsChecked } from '../../pageUpdated';
import { EnfiaCalculator } from '../lazy';
import { SPEC } from '../../ypologismos-enfia/spec';
import { ToolPageEn } from '../ToolPageEn';
import { EnfiaAnswers } from '../../ypologismos-enfia/Answers';
import EnfiaEn from './en';
import { ZoneToEnfiaEn } from './ZoneToEnfiaEn';

// Ο υπολογιστής ΕΝΦΙΑ στα αγγλικά. Ο ίδιος υπολογιστής (locale από τη διαδρομή),
// οι ίδιες πηγές και ημερομηνίες ελέγχου με το /ypologismos-enfia.
const PATH = '/en/enfia-calculator';
const EL = '/ypologismos-enfia';
const D = ENFIA_PAGE_EN;

const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const MORE = { marginTop: 'clamp(40px,5vw,60px)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;
const AADE = AADE_DESTINATIONS.enfia;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: D.title(athensParts().year), description: D.description, url: siteUrl(PATH), image: shareImage('en-enfia-calculator') });
}

const band = (key: string) => ENFIA_AGE_BANDS.find(b => b.key === key)!;
const reduction = (key: string) => ENFIA_REDUCTIONS.find(x => x.key === key)!;

export default function Page() {
  const { year } = athensParts();
  const f = fmtFor('en');
  const insurance = reduction('insurance');
  const faq = enfiaFaqEn(year, {
    surcharge: f.feWhole(ENFIA_SURCHARGE_THRESHOLD),
    ageNew: { max: band('y0_4').maxYears as number, coef: f.fn(band('y0_4').coef, 2) },
    age26: { from: (band('y20_25').maxYears as number) + 1, coef: f.fn(band('y26_plus').coef, 2) },
    pre: { year: ENFIA_PRE_YEAR, coef: f.fn(band('pre1930').coef, 2) },
    over: { years: ENFIA_CENTURY_YEARS, coef: f.fn(band('over100').coef, 2), to: enfiaOldBuildingYears(year).over100.to },
    lowIncome: f.fpRate(reduction('low_income').pct),
    insurance: f.fpRate(insurance.pct),
    insuranceOver: { pct: f.fpRate(insurance.pctOver!.pct), above: f.feWhole(insurance.pctOver!.above) },
    small: smallSettlementReliefEn(year),
  });
  // ANSWER FIRST AND «AT A GLANCE» (21/12/2026): the same numbers as the Greek
  // calculator, from lib/billing/enfia.ts, with the legal basis.
  const zones = Object.values(ENFIA_ZONE_TAX);
  const zoneRange = `${f.feRate(Math.min(...zones))} to ${f.feRate(Math.max(...zones))}`;
  const wealthMax = f.fpRate(ENFIA_WEALTH_REDUCTION[0].pct);
  const quick = {
    q: `How is ENFIA ${year} calculated?`,
    a: `ENFIA ${year} on a building is its floor area times the zone’s base tax (${zoneRange} per m²), times the floor and age coefficients `
     + `and your ownership share (Law 5219/2025). An automatic reduction of up to ${wealthMax} applies depending on `
     + `the total value of your property, and the tax is paid in up to ${ENFIA_INSTALMENTS} installments.`,
  };
  const glance = [
    { k: 'Base zone tax', v: `${zoneRange} per m²` },
    { k: 'Automatic reduction', v: `up to ${wealthMax}` },
    { k: 'Surcharge', v: `above ${f.feWhole(ENFIA_SURCHARGE_THRESHOLD)}` },
    { k: 'Installments', v: `up to ${ENFIA_INSTALMENTS}` },
    { k: 'Official amount', v: 'the AADE assessment notice' },
  ];
  return (
    <ToolPageEn answers={<EnfiaAnswers year={year} locale="en" />} quick={quick} glance={glance} foot={'Source: Property Tax Code, Law\u00a05219/2025 (Government Gazette A\u00a0130/2025)'}
      guide={{ href: '/en/guides/how-enfia-is-calculated', label: 'The guide: how ENFIA is calculated' }}
      path={PATH} name={D.title(year)} label={enToolLabel(EL)} description={D.description}
      h1={D.h1(year)} lede={D.lede} lawYear={year}
      sources={{ kind: 'enfia', checked: limitsChecked(EL), updated: PAGE_UPDATED[EL] }} faq={faq}
      after={<>
        <section className="po-tool-more" style={MORE}>
          <SectionHead over={D.officialOver} title={D.officialTitle} />
          <p style={PROSE}>
            {D.official[0]}<a href={AADE.url} {...EXT}>{AADE.portal}</a>{D.official[1]}{AADE.steps.slice(0, -1).map(s => `“${s}”`).join(' › ')}{D.officialSteps}{D.officialEnd}
          </p>
        </section>
        <section id="zone-price" className="po-tool-more" style={{ ...MORE, scrollMarginTop: 96 }}>
          <SectionHead over={D.zoneOver} title={D.zoneTitle} />
          <p style={{ ...PROSE, marginBottom: 16 }}>
            {D.zoneBody[0]}<a href={OBJECTIVE_VALUES} {...EXT}>{D.zoneBody[1]}</a>{D.zoneBody[2]}
            <Link href="/en/guides/greek-zone-price-objective-value" className="lp-link" style={LINK}>{D.zoneBody[3]}</Link>{D.zoneBody[4]}
          </p>
          <ZoneToEnfiaEn label={D.zoneOpen} />
        </section>
        <section className="po-tool-more" style={MORE}>
          <SectionHead over={D.guideOver} title={D.guideTitle} />
          <p style={PROSE}>
            {D.guideBody[0]}<Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>{D.guideBody[1]}</Link>{D.guideBody[2]}
            <Link href="/en/tax-deadlines" className="lp-link" style={LINK}>{D.guideBody[3]}</Link>{D.guideBody[4]}
          </p>
        </section>
        <section className="po-tool-more" style={MORE}>
          <SectionHead over={D.nextOver} title={D.nextTitle} />
          <p style={PROSE}>
            {D.nextBody[0]}<Link href="/en/rental-income-tax-calculator" className="lp-link" style={LINK}>{D.nextBody[1]}</Link>{D.nextBody[2]}
            <Link href="/en/short-term-vs-long-term-rental" className="lp-link" style={LINK}>{D.nextBody[3]}</Link>{D.nextBody[4]}
            <Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>{D.nextBody[5]}</Link>{D.nextBody[6]}
          </p>
          <p style={{ ...PROSE, marginTop: 12 }}>
            {D.buyBody[0]}<Link href="/en/mortgage-calculator" className="lp-link" style={LINK}>{D.buyBody[1]}</Link>{D.buyBody[2]}
            <Link href="/en/property-purchase-costs" className="lp-link" style={LINK}>{D.buyBody[3]}</Link>{D.buyBody[4]}
          </p>
        </section>
      </>}>
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <EnfiaEn>
          <EnfiaCalculator year={year} today={athensToday()} cta={
            <ToolCta locale="en" tool="/ypologismos-enfia" href={enfiaSignupHref(SPEC)} title={D.ctaTitle} body={D.ctaBody} />
          }/>
        </EnfiaEn>
      </Suspense>
    </ToolPageEn>
  );
}
