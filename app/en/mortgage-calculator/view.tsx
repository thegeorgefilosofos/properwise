import { Suspense } from 'react';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { DSTI_LIMIT } from '@/lib/loans/affordability';
import { MORTGAGE_PAGE_EN, mortgageFaqEn } from '@/lib/i18n/en/tools/mortgage';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { ToolCta } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { MortgageCalculator } from '../lazy';
import { readMortgageMarket } from '../../ypologismos-stegastikou-daneiou/marketRates';
import { ToolPageEn } from '../ToolPageEn';
import { mortgagePlan } from '@/lib/tools/stegastiko';
import { shownPlan } from '../../ypologismos-stegastikou-daneiou/shownPlan';
import { PAGE_UPDATED } from '../../pageUpdated';
import MortgageEn from './en';

// Ο υπολογιστής στεγαστικού στα αγγλικά: ο ίδιος υπολογιστής, οι ίδιες τιμές
// αγοράς (μία ανάγνωση ανά ώρα, όπως η ελληνική σελίδα).
const PATH = '/en/mortgage-calculator';
const EL = '/ypologismos-stegastikou-daneiou';
const D = MORTGAGE_PAGE_EN;

// Η ώρα της τιμής αγοράς τη φυλάει το ίδιο το αίτημα (`next.revalidate` στο
// marketRates.ts). Εδώ δεν είναι πια διαδρομή, άρα δεν έχει ρύθμιση τμήματος.

export function generateMetadata(): Metadata {
  return publicMetadata({ title: D.title(athensParts().year), description: D.description, url: siteUrl(PATH), image: shareImage('en-mortgage-calculator') });
}

export default async function Page() {
  const today = athensToday();
  const market = await readMortgageMarket(today);
  const f = fmtFor('en');
  const faq = mortgageFaqEn({ first: f.fpRate(DSTI_LIMIT.firstTimeBuyer * 100), other: f.fpRate(DSTI_LIMIT.other * 100) });
  // The answer first (22/12/2026), from the same example as the Greek page.
  const EX = { amount: 150_000, rate: 3.5, years: 25 } as const;
  // Totals from the instalment as shown, so instalment × months = principal + interest.
  const plan = shownPlan(mortgagePlan(EX.amount, EX.rate, EX.years));
  const quick = {
    q: 'How much is the monthly payment on a Greek mortgage?',
    a: `The payment stays the same every month and is mostly interest at first. At ${f.fp(EX.rate)}, ${f.feWhole(EX.amount)} over ${EX.years} years `
     + `costs ${f.fe(plan.monthly)} a month and ${f.fe(plan.totalInterest)} in interest overall. The Bank of Greece caps all loan payments at `
     + `${f.fpRate(DSTI_LIMIT.firstTimeBuyer * 100)} of net income for first-time borrowers and ${f.fpRate(DSTI_LIMIT.other * 100)} for others.`,
  };
  const glance = [
    { k: `Payment, ${f.feWhole(EX.amount)} over ${EX.years} years`, v: f.fe(plan.monthly) },
    { k: 'Total interest', v: f.fe(plan.totalInterest) },
    { k: 'Payment cap, first loan', v: f.fpRate(DSTI_LIMIT.firstTimeBuyer * 100) },
    { k: 'Payment cap, others', v: f.fpRate(DSTI_LIMIT.other * 100) },
  ];
  return (
    <ToolPageEn quick={quick} glance={glance} foot={`Example at a fixed ${f.fp(EX.rate)}`} guide={{ href: '/en/guides/spiti-mou-3-greek-home-loan-program', label: 'The guide: Spiti mou III' }}
      path={PATH} name={D.title(athensParts().year)} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede}
      sources={{ kind: 'loan', checked: null, updated: PAGE_UPDATED[EL] }} faq={faq}>
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <MortgageEn><MortgageCalculator market={market} today={today} cta={<ToolCta locale="en" tool="/ypologismos-stegastikou-daneiou" title={D.ctaTitle} body={D.ctaBody} />}/></MortgageEn>
      </Suspense>
    </ToolPageEn>
  );
}
