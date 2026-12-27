import { Suspense } from 'react';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { rentalBracketsForYear, rentalIncomeTax } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { YIELD_PAGE_EN, yieldFaqEn } from '@/lib/i18n/en/tools/yield';
import { rateScaleEn } from '@/lib/i18n/en/tools/rent';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { ToolCta } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED, limitsChecked } from '../../pageUpdated';
import { ApodosiCalculator } from '../lazy';
import { ToolPageEn } from '../ToolPageEn';
import YieldEn from './en';

// Η καθαρή απόδοση στα αγγλικά: ο ίδιος υπολογιστής, οι ίδιες πηγές.
const PATH = '/en/rental-yield-calculator';
const EL = '/kathari-apodosi';
const D = YIELD_PAGE_EN;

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
    a: 'Net yield is the year’s rent minus income tax, ENFIA and running costs, divided by the property’s value; gross yield is '
     + `rent over value alone. The tax depends on your own bracket: ${f.feWhole(EX_RENT)} of rent a year costs ${f.feWhole(alone)} in tax `
     + `if it is your only rental income, and ${f.feWhole(onTop)} if you already declare ${f.feWhole(EX_OTHER)} from other property.`,
  };
  const glance = [
    { k: 'Gross yield', v: 'rent ÷ value' },
    { k: 'Net yield', v: 'after tax, ENFIA, costs' },
    { k: 'Standard deduction', v: f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100) },
    { k: `Tax on ${f.feWhole(EX_RENT)}`, v: `${f.feWhole(alone)} to ${f.feWhole(onTop)}` },
  ];
  const faq = yieldFaqEn({ year, deduction: f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100), scale: rateScaleEn(rentalBracketsForYear(year)) });
  return (
    <ToolPageEn quick={quick} glance={glance} guide={{ href: '/en/guides/net-rental-yield', label: 'The guide: net rental yield in Greece' }}
      path={PATH} name={D.title(year)} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede} lawYear={year}
      sources={{ kind: 'yield', checked: limitsChecked(EL), updated: PAGE_UPDATED[EL] }} faq={faq}>
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <YieldEn><ApodosiCalculator year={year} today={athensToday()} cta={<ToolCta locale="en" tool="/kathari-apodosi" title={D.ctaTitle} body={D.ctaBody} />}/></YieldEn>
      </Suspense>
    </ToolPageEn>
  );
}
