import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { PLAN_ORDER, RECOMMENDED_PLAN, type PlanId } from '@/lib/billing/plans';
import { TRIAL_PLAN } from '@/lib/billing/entitlements';
import { trialOfferShortEn, TRIAL_POOL_LINE_EN } from '@/lib/billing/trialOffer';
import { billingWordsEn, PRICES_VAT_EN, CANCEL_ANYTIME_EN, BILLING_FACTS_TITLE_EN } from '@/lib/legal/billingWords';
import { BillingFacts } from '@/components/BillingFacts';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { organizationNode, pageNode } from '@/lib/seo/organization';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { PRICING_EN } from '@/lib/i18n/en/pages';
import type { PlanWords } from '@/components/PropertyPricing';
import { PlanMatrix, PropertyPricing } from '../lazy';
import { ANNUAL_PAID_MONTHS, chargeNoteFor } from '@/lib/billing/pricing';
import { ANNUAL_PILL_EN, PER_PROPERTY_CHARGE_EN } from '@/lib/legal/billingWords';
import { aiLimitsFor } from '@/lib/billing/aiLimits';
import { faqEn } from '@/lib/i18n/en/landing';
import { FaqList } from '../../LandingParts';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PaymentsBadge } from '../../paketa/PaymentsBadge';

// Οι τιμές στα αγγλικά: ο ίδιος πίνακας (components/PlanMatrix.tsx) με
// `locale="en"`, οι ίδιοι αριθμοί από το lib/billing/plans.ts.
const PATH = '/en/pricing';
const URL = siteUrl(PATH);
export const metadata: Metadata = publicMetadata({ title: PRICING_EN.title, description: PRICING_EN.description, url: URL, image: shareImage('en-pricing') });

export default function Page() {
  const words = billingWordsEn();
  // Όπως στο /paketa: το «only the base price is charged» μόνο με ανοιχτό ταμείο.
  const chargeNote = chargeNoteFor(words, PER_PROPERTY_CHARGE_EN);
  return (
    <div className="pub-root min-h-dvh" data-mode="dark">
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          { ...pageNode('WebPage', URL, 'en'), name: PRICING_EN.title, description: PRICING_EN.description },
          breadcrumbJsonLd([{ name: PRICING_EN.crumb, path: PATH }], HOME_CRUMB_EN),
        ],
      }} />
      <PublicHeader current="paketa" locale="en" />
      <main style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        {/* Ιδια δομή με το /paketa (επανασχεδίαση 10/12/2026). */}
        <header className="pp-head">
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em', lineHeight: 1.1, margin: 0 }}>{PRICING_EN.h1}</h1>
          <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '12px 0 0' }}>{PRICING_EN.lede}</p>
        </header>
        <PropertyPricing locale="en" annualPill={ANNUAL_PILL_EN(12 - ANNUAL_PAID_MONTHS)} chargeNote={chargeNote} noaOwner={aiLimitsFor('owner').perMonth} copy={Object.fromEntries(PLAN_ORDER.map(id => [id, { name: PLAN_COPY_EN[id].name, tagline: PLAN_COPY_EN[id].tagline, features: PLAN_COPY_EN[id].features }])) as unknown as Record<PlanId, PlanWords>} freeDesc="Every tax tool" />
        <details className="pp-compare">
          <summary>{PRICING_EN.compare}</summary>
          <PlanMatrix recommended={RECOMMENDED_PLAN} headingLevel={3} locale="en" compact />
        </details>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'clamp(14px,2vw,22px)' }}><PaymentsBadge locale="en" /></div>
        <BillingFacts title={BILLING_FACTS_TITLE_EN} items={[trialOfferShortEn(PLAN_COPY_EN[TRIAL_PLAN].name), words.firstCharge, `${PRICES_VAT_EN} ${CANCEL_ANYTIME_EN}`, words.moneyBack]} />
        <section className="pp-faq" aria-labelledby="pp-faq-t">
          <h2 id="pp-faq-t" className="pp-h2">{PRICING_EN.faq}</h2>
          <FaqList list={[...faqEn().filter(f => f.q === 'What happens when the trial ends?' || f.q.startsWith('How many') || f.q.startsWith('What happens to the data')), { q: 'What limit does the trial have?', a: TRIAL_POOL_LINE_EN }]} />
          {/* Η ερώτηση πριν από την τιμή, όπως στο /paketa: μόνος του, με στόχο αφής 44. */}
          <p style={{ fontSize: 15, lineHeight: 1.6, margin: '20px 0 0' }}>
            <Link href="/en/excel-myaade-comparison" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Excel, myAADE or PROPERWISE</Link>
          </p>
        </section>
      </main>
      <PublicFooter locale="en" entry="pricing" />
    </div>
  );
}
