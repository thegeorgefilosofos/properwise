import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { rentalBracketsForYear, rentalIncomeTax } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { YIELD_PAGE_EN, yieldFaqEn } from '@/lib/i18n/en/tools/yield';
import { rateScaleEn } from '@/lib/i18n/en/tools/rent';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { ToolCta, SectionHead } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED, limitsChecked } from '../../pageUpdated';
import { ApodosiCalculator } from '../lazy';
import { ToolPageEn } from '../ToolPageEn';
import { YieldAnswers } from '../../kathari-apodosi/Answers';
import YieldEn from './en';

// Η καθαρή απόδοση στα αγγλικά: ο ίδιος υπολογιστής, οι ίδιες πηγές.
const PATH = '/en/rental-yield-calculator';
const EL = '/kathari-apodosi';
const D = YIELD_PAGE_EN;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: D.title(athensParts().year), description: D.description, url: siteUrl(PATH), image: shareImage('en-rental-yield-calculator') });
}

export default function Page() {
  const { year } = athensParts();
  const f = fmtFor('en');
  // The answer first (22/12/2026), with the same worked example as the Greek page.
  const EX_RENT = 8400, EX_OTHER = 20000;
  const taxable = (gross: number) => gross * (1 - PRESUMPTIVE_DEDUCTION_RATE);
  const alone = rentalIncomeTax(taxable(EX_RENT));
  const onTop = rentalIncomeTax(taxable(EX_RENT + EX_OTHER)) - rentalIncomeTax(taxable(EX_OTHER));
  const quick = {
    q: 'How is net rental yield calculated in Greece?',
    a: 'Net yield is the year’s rent minus income tax, ENFIA and running costs, divided by the property’s value. Gross yield is '
     + `rent over value alone. The tax depends on your own bracket: ${f.feWhole(EX_RENT)} of rent a year costs ${f.feWhole(alone)} in tax `
     + `if it is your only rental income, and ${f.feWhole(onTop)} if you already declare ${f.feWhole(EX_OTHER)} from other property.`,
  };
  const glance = [
    { k: 'Gross yield', v: 'rent ÷ value' },
    { k: 'Net yield', v: 'after tax, ENFIA, costs' },
    { k: 'Standard deduction', v: f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100) },
    { k: `Tax on ${f.feWhole(EX_RENT)}`, v: `${f.feWhole(alone)} to ${f.feWhole(onTop)}` },
  ];
  const faq = yieldFaqEn({ year, deduction: f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100), scale: rateScaleEn(rentalBracketsForYear(year)),
    ex: { rent: f.feWhole(EX_RENT), alone: f.feWhole(alone), other: f.feWhole(EX_OTHER), onTop: f.feWhole(onTop), diff: f.feWhole(onTop - alone) } });
  const after = (
    <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
      <SectionHead over={D.nextOver} title={D.nextTitle} />
      <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
        The <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link> works from the floor area and the zone price.
        The <Link href="/en/rental-income-tax-calculator" className="lp-link" style={LINK}>rental income tax calculator</Link>{' '}
        shows the tax bracket by bracket. If you are thinking of short-term letting, the{' '}
        <Link href="/en/short-term-vs-long-term-rental" className="lp-link" style={LINK}>short-term or long-term comparison</Link>{' '}
        shows the occupancy at which it starts to pay. The yield here does not take off a loan. If you are buying with one, the{' '}
        <Link href="/en/mortgage-calculator" className="lp-link" style={LINK}>mortgage calculator</Link> shows the monthly payment.
      </p>
    </section>
  );
  return (
    <ToolPageEn answers={<YieldAnswers year={year} locale="en" />} quick={quick} glance={glance} after={after} guide={{ href: '/en/guides/net-rental-yield', label: 'The guide: net rental yield in Greece' }}
      path={PATH} name={D.title(year)} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede} lawYear={year}
      sources={{ kind: 'yield', checked: limitsChecked(EL), updated: PAGE_UPDATED[EL] }} faq={faq}>
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <YieldEn><ApodosiCalculator year={year} today={athensToday()} cta={<ToolCta locale="en" tool="/kathari-apodosi" title={D.ctaTitle} body={D.ctaBody} />}/></YieldEn>
      </Suspense>
    </ToolPageEn>
  );
}
