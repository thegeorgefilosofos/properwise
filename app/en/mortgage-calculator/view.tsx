import { Fragment, Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { DSTI_LIMIT, LOAN_LEVY_PCT } from '@/lib/loans/dstiLimit';
import { SPITI_MOU, spitiMouStatus } from '@/lib/loans/recommend';
import { SPITI_MOU_3_TERMS } from '@/lib/loans/spitiMou3';
import { MORTGAGE_PAGE_EN, SPITI3_KYA_EN, mortgageFaqEn } from '@/lib/i18n/en/tools/mortgage';
import { longDateEn } from '@/lib/i18n/en/dates';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { SectionHead, ToolCta } from '../../PublicChrome';
import { ToolLedger } from '../../ToolParts';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { MortgageCalculator } from '../lazy';
import { readMortgageMarket } from '../../ypologismos-stegastikou-daneiou/marketRates';
import { ToolPageEn } from '../ToolPageEn';
import { LoanAnswers } from '../../ypologismos-stegastikou-daneiou/Answers';
import { borrowingCapacity, mortgagePlan, rateField, RATE_SHOCK, type MarketFact, type MortgageMarket } from '@/lib/tools/stegastiko';
import { shownPlan } from '../../ypologismos-stegastikou-daneiou/shownPlan';
import { PAGE_UPDATED } from '../../pageUpdated';
import MortgageEn from './en';
import Spiti3En from './spiti3';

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

const f = fmtFor('en');
const SPITI_GUIDE = '/en/guides/spiti-mou-3-greek-home-loan-program';

// The same example as the Greek page (its `EX`), from the same functions. The rate is an example, not today's.
const EX = { amount: 150_000, rate: 3.5, years: 25, income: 2_000, shorter: 20, longer: 30, step: 10_000, checkpoint: 10 } as const;
const planOf = (amount: number, rate: number, years: number) => shownPlan(mortgagePlan(amount, rate, years));
const PLAN = planOf(EX.amount, EX.rate, EX.years);
const EX_R = EX.rate / 100 / 12;
const EX_Q = Math.pow(1 + EX_R, PLAN.months);
const SHOCK_RATE = EX.rate + RATE_SHOCK;
const SHOCK = planOf(EX.amount, SHOCK_RATE, EX.years);
const SHORT = planOf(EX.amount, EX.rate, EX.shorter);
const LONG = planOf(EX.amount, EX.rate, EX.longer);
const STEP = planOf(EX.step, EX.rate, EX.years);
const LEVY = planOf(EX.amount, EX.rate + LOAN_LEVY_PCT, EX.years);
const LEFT = PLAN.schedule[EX.checkpoint - 1]?.balance ?? 0;
const CAP = borrowingCapacity({
  incomeMonthly: EX.income, firstTimeBuyer: true, existingMonthlyDebt: 0,
  desiredAmount: EX.amount, ratePct: EX.rate, years: EX.years,
});
const EX_HREF = `${PATH}?${new URLSearchParams({ poso: String(EX.amount), eti: String(EX.years), typos: 'stathero', epitokio: rateField(EX.rate) })}`;
const FIRST = f.fpRate(DSTI_LIMIT.firstTimeBuyer * 100);
const OTHER = f.fpRate(DSTI_LIMIT.other * 100);

/** The program's dates are written «31/05/2026» or ISO. */
const dateOf = (raw: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  return longDateEn(m ? `${m[3]}-${m[2]}-${m[1]}` : raw);
};
/** Spiti mou II today, from the same status as the Greek page and the English guide. */
function spiti2(today: string): string {
  const s = spitiMouStatus(today), apply = dateOf(SPITI_MOU.applicationDeadline), sign = dateOf(SPITI_MOU.contractDeadline);
  if (s.acceptsApplications) return `Yes. It accepts applications until ${apply}.`;
  return `No. The application deadline passed on ${apply}. `
    + (s.state === 'applications-closed' ? `Those already approved can sign until ${sign}.` : `Those approved could sign until ${sign}.`);
}

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const SRC_LINK = { color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 } as const;
const GAP = { marginTop: 'clamp(40px,5vw,60px)' } as const;

/** The market averages above the form, in the page's HTML. The month and the source of every figure. */
function MarketNote({ market }: { market: MortgageMarket }) {
  const rows: [string, MarketFact | null | undefined][] = [
    [market.housing ? D.avg : D.newLoans, market.housing], [D.floating, market.floating], [D.fixed, market.fixed], [D.euribor, market.euribor],
  ];
  const shown = rows.filter((x): x is [string, MarketFact] => !!x[1]);
  return (
    <aside className="po-tool-sources" aria-label={D.market} style={{ margin: '0 0 clamp(20px,3vw,28px)' }}>
      <span className="po-src-badge">{D.market}</span>
      <span className="po-src-txt">
        {shown.length ? <>
          {!market.housing && (market.floating || market.fixed) ? `${D.newLoans}. ` : null}
          {shown.map(([label, x]) => (
            <Fragment key={label}>
              {label}: <strong style={{ ...STRONG, fontVariantNumeric: 'tabular-nums' }}>{f.fp(x.value)}</strong>
              {' '}({D.monthOf(x)}, <a href={x.url} rel="noopener noreferrer" className="lp-link" style={SRC_LINK}>ECB</a>){x.stale ? `, ${D.stale}` : ''}.{' '}
            </Fragment>
          ))}
          {D.marketFoot}
        </> : D.noMarket}
      </span>
    </aside>
  );
}

function After({ today, hasMarket }: { today: string; hasMarket: boolean }) {
  return (
    <>
      <section id="spiti-mou-3" className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)', scrollMarginTop: 96 }}>
        <SectionHead over={D.spitiOver} title={D.spitiTitle} />
        <p style={{ ...PROSE, marginBottom: 'clamp(18px,2.4vw,26px)' }}>
          {`Spiti mou is the state-backed loan program for a first home. In Spiti mou III, ${f.fpRate(SPITI_MOU_3_TERMS.programShare.value * 100)} of the loan carries no interest. The check uses the terms of ${SPITI3_KYA_EN}. The guide `}
          <Link href={SPITI_GUIDE} className="lp-link" style={LINK}>Spiti mou III</Link> explains them one by one.
        </p>
        <Spiti3En today={today} />
      </section>

      <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
        <SectionHead over={D.formulaOver} title={D.formulaTitle} />
        <p style={{ ...PROSE, marginBottom: 12 }}>A mortgage is repaid in equal monthly payments, and each payment has two parts. One is the month’s interest on what you still owe. The other is principal, which reduces what you owe. As the balance falls, the interest gets smaller every month and the principal part grows.</p>
        <details className="lp-faq">
          <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            The formula in words
            <span className="lp-plus" style={{ color: 'var(--accent)', fontSize: 20, fontWeight: T.weight.body, lineHeight: 1, transition: 'transform .2s', flexShrink: 0 }}>+</span>
          </summary>
          <p style={PROSE}>The payment comes from three things: the principal, the monthly rate r (the yearly rate divided by twelve) and the number of payments n (the years times twelve). The compounding factor q is (1 + r) to the power of n. The payment is the principal times r times q, divided by q minus one. It is the standard formula for a level payment, and the calculator uses the same one.</p>
        </details>
      </section>

      <section className="po-tool-more" style={GAP}>
        <SectionHead over={D.exampleOver} title={`${f.feWhole(EX.amount)} over ${EX.years} years at ${f.fp(EX.rate)}: ${f.fe(PLAN.monthly)} a month`} />
        <p style={{ ...PROSE, marginBottom: 16 }}>The rate is an example, not today’s market rate. The market average is in the box above the form.</p>
        <ToolLedger rows={[
          { k: 'Principal', v: f.feWhole(EX.amount) },
          { k: `Monthly rate r (${f.fp(EX.rate)} divided by twelve)`, v: `${f.fn(EX_R * 100, 4)}%`, kind: 'param' },
          { k: `Payments n: ${EX.years} years times twelve`, v: f.fn(PLAN.months), kind: 'param' },
          { k: 'Compounding factor q', v: f.fn(EX_Q, 4), kind: 'param' },
          { k: 'Monthly payment', v: f.fe(PLAN.monthly), kind: 'total' },
        ]} />
        <p style={{ ...PROSE, marginTop: 16 }}>
          {`Over ${f.fn(PLAN.months)} payments you pay ${f.fe(PLAN.totalPaid)} in total: ${f.feWhole(EX.amount)} of principal and ${f.fe(PLAN.totalInterest)} of interest. `
            + `In the first year you pay ${f.fe(PLAN.firstYear.interest)} in interest and only ${f.fe(PLAN.firstYear.principal)} in principal. After ${EX.checkpoint} years you still owe ${f.fe(LEFT)}. `}
          <Link href={EX_HREF} className="lp-link" style={LINK}>Open the example in the calculator</Link>.
        </p>
      </section>

      <section className="po-tool-more" style={GAP}>
        <SectionHead over={D.rateOver} title={D.rateTitle} />
        <p style={{ ...PROSE, marginBottom: 12 }}>With a fixed rate the payment does not change during the fixed period, which can be a few years or the whole loan. You know the payment from the start, wherever market rates go. The contract sets the rate that applies when the fixed period ends.</p>
        <p style={{ ...PROSE, marginBottom: 12 }}>A floating rate has two parts: Euribor, which moves with the market, and the bank’s margin, which the contract sets. When Euribor changes, the payment is worked out again with the same formula on the balance that is left.</p>
        <p style={PROSE}>
          {`Suppose the rate in the example were floating and rose by ${f.fn(RATE_SHOCK)} percentage point, to ${f.fp(SHOCK_RATE)}, for the whole term. The payment would be ${f.fe(SHOCK.monthly)} instead of ${f.fe(PLAN.monthly)}. `
            + `That is ${f.fe(SHOCK.monthly - PLAN.monthly)} more a month and ${f.fe(SHOCK.totalInterest - PLAN.totalInterest)} more interest in total. For a floating rate, the calculator shows the same scenario for any loan.`
            + (hasMarket ? ' The average rates on new mortgages and the 3-month Euribor are in the box above the form, with their month and source.' : '')}
        </p>
      </section>

      <section className="po-tool-more" style={GAP}>
        <SectionHead over={D.driversOver} title={D.driversTitle} />
        <ul className="lg-ul">
          <li><strong style={STRONG}>The rate.</strong>{` At ${f.fp(EX.rate)} the loan in the example costs ${f.fe(PLAN.monthly)} a month. At ${f.fp(SHOCK_RATE)} it costs ${f.fe(SHOCK.monthly)}.`}</li>
          <li><strong style={STRONG}>The term.</strong>{` The same ${f.feWhole(EX.amount)} over ${EX.shorter} years costs ${f.fe(SHORT.monthly)} a month and ${f.fe(SHORT.totalInterest)} in interest. Over ${EX.longer} years the payment falls to ${f.fe(LONG.monthly)} but the interest rises to ${f.fe(LONG.totalInterest)}.`}</li>
          <li><strong style={STRONG}>The amount.</strong>{` The payment rises in step with the loan. On the same terms, every ${f.feWhole(EX.step)} you borrow adds ${f.fe(STEP.monthly)} a month.`}</li>
        </ul>
        <p style={{ ...PROSE, marginTop: 12 }}>{`How high the payment can go depends on your income. All loan payments together can take up to ${FIRST} of net income if you have never had a housing loan and up to ${OTHER} if you have. The calculator applies the limit to the income you enter.`}</p>
      </section>

      <section className="po-tool-more" style={GAP}>
        <SectionHead over={D.nextOver} title={D.nextTitle} />
        <p style={{ ...PROSE, marginBottom: 12 }}>
          Besides the loan you need your own funds and the buying costs. The <Link href="/en/property-purchase-costs" className="lp-link" style={LINK}>property buying costs</Link> page shows the transfer tax and how much cash you need on top of the loan.
        </p>
        <p style={PROSE}>
          Every year the owner pays ENFIA, Greece’s annual property tax. The <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link> shows the amount and the guide <Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>How ENFIA is calculated</Link> explains what it depends on. If you plan to let the property, the <Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>net yield calculator</Link> shows what is left after tax and expenses, before the loan payment.
        </p>
      </section>
    </>
  );
}

export default async function Page() {
  const today = athensToday();
  const market = await readMortgageMarket(today);
  const hasMarket = !!(market.housing || market.floating || market.fixed || market.euribor);
  const faq = mortgageFaqEn({
    first: FIRST, other: OTHER, levyMonthly: f.fe(LEVY.monthly), spiti2: spiti2(today),
    cap: { income: f.feWhole(EX.income), payment: f.feWhole(CAP.maxMonthly), rate: f.fp(EX.rate), years: EX.years, loan: f.feWhole(CAP.maxLoan) },
  });
  // The answer first (22/12/2026), from the same example as the Greek page.
  const quick = {
    q: 'How much is the monthly payment on a Greek mortgage?',
    a: `The payment stays the same every month while the rate is fixed. At ${f.fp(EX.rate)}, ${f.feWhole(EX.amount)} over ${EX.years} years `
     + `costs ${f.fe(PLAN.monthly)} a month and ${f.fe(PLAN.totalInterest)} in interest overall. The Bank of Greece caps all loan payments at `
     + `${FIRST} of net income if you have never had a housing loan and at ${OTHER} if you have.`,
  };
  const glance = [
    { k: `Payment, ${f.feWhole(EX.amount)} over ${EX.years} years`, v: f.fe(PLAN.monthly) },
    { k: 'Total interest', v: f.fe(PLAN.totalInterest) },
    { k: 'Payment cap, first loan', v: FIRST },
    { k: 'Payment cap, others', v: OTHER },
  ];
  return (
    <ToolPageEn answers={<LoanAnswers rate={EX.rate} locale="en" />} quick={quick} glance={glance} foot={`Example at a fixed ${f.fp(EX.rate)}`} guide={{ href: SPITI_GUIDE, label: 'The guide: Spiti mou III' }}
      path={PATH} name={D.title(athensParts().year)} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede}
      sources={{ kind: 'loan', checked: null, updated: PAGE_UPDATED[EL] }} faq={faq} after={<After today={today} hasMarket={hasMarket} />}>
      <MarketNote market={market} />
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <MortgageEn><MortgageCalculator market={market} today={today} exampleRate={EX.rate} cta={<ToolCta locale="en" tool="/ypologismos-stegastikou-daneiou" title={D.ctaTitle} body={D.ctaBody} />}/></MortgageEn>
      </Suspense>
    </ToolPageEn>
  );
}
