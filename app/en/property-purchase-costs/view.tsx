import { Suspense } from 'react';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { regulated } from '@/lib/legal/validity';
import { BUY_PAGE_EN, buyFaqEn } from '@/lib/i18n/en/tools/buy';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { ToolCta } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED } from '../../pageUpdated';
import { PurchaseCostsCalculator } from '../lazy';
import { SPEC, purchaseInputOf } from '../../exoda-agoras-akinitou/spec';
import { purchaseCosts } from '@/lib/tools/exodaAgoras';
import { ToolPageEn } from '../ToolPageEn';
import { TRANSFER_TAX_RATE, NEW_BUILD_VAT_RATE, SERVICES_VAT_RATE, firstHomeExemption, cadastreFee, notaryFee } from '@/lib/accounting/transfer';
import BuyEn from './en';

// The answer first (22/12/2026): the same constants and worked example as the Greek page.
const f = fmtFor('en');
const EX = purchaseCosts(purchaseInputOf(SPEC));
const QUICK = {
  q: 'How much does it cost to buy a property in Greece?',
  a: `Transfer tax is ${f.fpRate(TRANSFER_TAX_RATE * 100)} of the taxable value and the buyer pays it; a new build bought from the developer `
   + `carries ${f.fpRate(NEW_BUILD_VAT_RATE * 100)} VAT instead, unless suspended. A first home is exempt up to ${f.feWhole(firstHomeExemption({ married: false }))} `
   + `for a single buyer. A ${f.fe(EX.price)} price with a ${f.fe(EX.loan)} loan needs ${f.fe(EX.cashNeeded)} in cash, including registry and notary fees.`,
};

// Τα έξοδα αγοράς στα αγγλικά: ο ίδιος υπολογιστής, οι ίδιες πηγές. Η λήξη της
// αναστολής ΦΠΑ από το ίδιο μητρώο ισχύος (lib/legal/validity.ts).
const PATH = '/en/property-purchase-costs';
const EL = '/exoda-agoras-akinitou';
const D = BUY_PAGE_EN;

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
    <ToolPageEn quick={QUICK} path={PATH} name={D.title} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede} lawYear={athensParts().year}
      sources={{ kind: 'buy', checked: null, updated: PAGE_UPDATED[EL] }} faq={buyFaqEn({ vatUntil, nonEu: { price: f.fe(nonEu.price), tax: tax(nonEu), eu: tax(eu) },
        cadastre: { price: f.feWhole(eu.price), book: f.fe(cadastreFee(eu.price)), old: f.fe(cadastreFee(eu.price, { operates: false })) },
        notary: { net: f.fe(notaryFee(eu.price)), gross: f.fe(notaryFee(eu.price) * (1 + SERVICES_VAT_RATE)) } })}>
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <BuyEn><PurchaseCostsCalculator today={athensToday()} vatUntil={vatUntil} cta={<ToolCta locale="en" tool="/exoda-agoras-akinitou" title={D.ctaTitle} body={D.ctaBody} />}/></BuyEn>
      </Suspense>
    </ToolPageEn>
  );
}
