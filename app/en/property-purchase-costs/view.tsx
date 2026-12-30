import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { regulated } from '@/lib/legal/validity';
import { BUY_PAGE_EN, buyFaqEn, ledgerRowsEn } from '@/lib/i18n/en/tools/buy';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { SectionHead, ToolCta } from '../../PublicChrome';
import { ToolLedger } from '../../ToolParts';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED } from '../../pageUpdated';
import { PurchaseCostsCalculator } from '../lazy';
import { SPEC, purchaseInputOf } from '../../exoda-agoras-akinitou/spec';
import { purchaseCosts } from '@/lib/tools/exodaAgoras';
import { ToolPageEn } from '../ToolPageEn';
import { BuyAnswers } from '../../exoda-agoras-akinitou/Answers';
import { CAPITAL_GAINS_RATE, TRANSFER_TAX_RATE, NEW_BUILD_VAT_RATE, SERVICES_VAT_RATE, firstHomeExemption, cadastreFee, notaryFee } from '@/lib/accounting/transfer';
import BuyEn from './en';

// The answer first (22/12/2026): the same constants and worked example as the Greek page.
const f = fmtFor('en');
const EX = purchaseCosts(purchaseInputOf(SPEC));
const QUICK = {
  q: 'How much does it cost to buy a property in Greece?',
  a: `For a ${f.feWhole(EX.price)} home the costs are ${f.fe(EX.total)}, before agent and lawyer. With a ${f.feWhole(EX.loan)} loan you need ${f.fe(EX.cashNeeded)} in cash. `
   + `The largest cost is transfer tax, ${f.fpRate(TRANSFER_TAX_RATE * 100)} of the value. A first home is exempt up to ${f.feWhole(firstHomeExemption({ married: false }))} for a single buyer. `
   + `A new build bought from the developer carries ${f.fpRate(NEW_BUILD_VAT_RATE * 100)} VAT instead, unless it is suspended.`,
};

// Τα έξοδα αγοράς στα αγγλικά: ο ίδιος υπολογιστής, οι ίδιες πηγές. Η λήξη της
// αναστολής ΦΠΑ από το ίδιο μητρώο ισχύος (lib/legal/validity.ts).
const PATH = '/en/property-purchase-costs';
const EL = '/exoda-agoras-akinitou';
const D = BUY_PAGE_EN;

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;

/** The worked example is the form's default, from the same engine and the same breakdown as the Greek page. */
const AFTER = (
  <>
    <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
      <SectionHead over={D.exampleOver} title={`A price of ${f.feWhole(EX.price)}, buying costs of ${f.fe(EX.total)}`} />
      <p style={{ ...PROSE, marginBottom: 16 }}>{`A resale home at a price of ${f.feWhole(EX.price)}, with an objective value no higher than the price and without the first-home exemption. The objective value is the value the state gives the property for tax.`}</p>
      <ToolLedger rows={ledgerRowsEn(EX, 0)} />
      <p style={{ ...PROSE, marginTop: 16 }}>
        {`With a loan of ${f.feWhole(EX.loan)} you need ${f.fe(EX.cashNeeded)} in cash, before the agent’s and lawyer’s fees. The `}
        <Link href={`/en/mortgage-calculator?poso=${EX.loan}`} className="lp-link" style={LINK}>mortgage calculator</Link> shows the monthly payment.
      </p>
    </section>
    <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
      <SectionHead over={D.nextOver} title={D.nextTitle} />
      <p style={PROSE}>
        The <Link href="/en/mortgage-calculator" className="lp-link" style={LINK}>mortgage calculator</Link> also shows how much you can borrow on your income. Every year the owner pays ENFIA, Greece’s annual property tax. The <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link> shows the amount. If you plan to let the property, the <Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>net yield calculator</Link> shows what is left after tax and expenses.
      </p>
    </section>
  </>
);

export function generateMetadata(): Metadata {
  return publicMetadata({ title: D.title, description: D.description, url: siteUrl(PATH), image: shareImage('en-property-purchase-costs') });
}

export default function Page() {
  const f = fmtFor('en');
  const vatUntil = f.date(regulated('new-build-vat-suspension').validTo);
  // The same price with a buyer tax-resident outside the EU/EEA, from the same engine as the form.
  const tax = (r: ReturnType<typeof purchaseCosts>) => f.fe(r.lines.find(l => l.key === 'transferTax')?.amount ?? 0);
  const eu = purchaseCosts(purchaseInputOf(SPEC)), nonEu = purchaseCosts(purchaseInputOf({ ...SPEC, katoikia: 'ektos', symvolaio: 'apo' }));
  return (
    <ToolPageEn answers={<BuyAnswers locale="en" />} quick={QUICK} after={AFTER} path={PATH} name={D.title} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede} lawYear={athensParts().year}
      sources={{ kind: 'buy', checked: null, updated: PAGE_UPDATED[EL] }} faq={buyFaqEn({ vatUntil, gains: { until: f.date(regulated('capital-gains-suspension').validTo), rate: f.fpRate(CAPITAL_GAINS_RATE * 100) }, nonEu: { price: f.fe(nonEu.price), tax: tax(nonEu), eu: tax(eu) },
        cadastre: { price: f.feWhole(eu.price), book: f.fe(cadastreFee(eu.price)), old: f.fe(cadastreFee(eu.price, { operates: false })) },
        notary: { gross: f.fe(notaryFee(eu.price) * (1 + SERVICES_VAT_RATE)) } })}>
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <BuyEn><PurchaseCostsCalculator today={athensToday()} vatUntil={vatUntil} cta={<ToolCta locale="en" tool="/exoda-agoras-akinitou" title={D.ctaTitle} body={D.ctaBody} />}/></BuyEn>
      </Suspense>
    </ToolPageEn>
  );
}
