// ═══════════════════════════════════════════════════════════════════════════
// «DO I QUALIFY FOR SPITI MOU III?» (/en/spiti-mou-3-eligibility, 30/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ζεύγος του /spiti-mou-3, της μόνης δημόσιας σελίδας που έμενε μόνο στα
// ελληνικά: ίδιος έλεγχος, ίδια σειρά, ίδια κριτήρια από την `spitiMou3Check`.
// Οι λέξεις και οι ερωτήσεις στο lib/i18n/en/tools/mortgage.ts· κανένα ψηφίο εδώ.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS as K } from '@/lib/loans/spitiMou3';
import { SPITI3_KYA_EN, SPITI3_DECISION_EN, spiti3FaqEn, spiti3LineEn } from '@/lib/i18n/en/tools/mortgage';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { organizationNode, ORG_REF, WEBSITE_ID } from '@/lib/seo/organization';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { PublicHeader, PublicFooter, JsonLd, ToolCta, WRAP, WRAP_PAD } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED } from '../../pageUpdated';
import { Spiti3Answers } from '../../spiti-mou-3/Answers';
import { SPITI3_PATH, SPITI3_EN_PATH, SPITI3_EN_LABEL } from '../../spiti-mou-3/path';
import Spiti3En from '../mortgage-calculator/spiti3';

const URL = siteUrl(SPITI3_EN_PATH);
const GUIDE = '/en/guides/spiti-mou-3-greek-home-loan-program';
const CALC = '/en/mortgage-calculator';

const TITLE = 'Spiti mou III: check if you qualify';
const DESC = `Check the criteria for Spiti mou III, Greece’s state-backed home loan: age, income, value, floor area and year built, with the article next to each.`;

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('en-spiti-mou-3') });

const f = fmtFor('en');
const FAQ = spiti3FaqEn();
const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;
const LINK = { color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 } as const;
const H2 = { fontSize: 'clamp(22px,2.4vw,28px)', fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.15 } as const;

export default function Page() {
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          {
            '@type': 'WebApplication', '@id': `${URL}#app`, name: SPITI3_EN_LABEL, url: URL, isPartOf: { '@id': WEBSITE_ID },
            applicationCategory: 'FinanceApplication', operatingSystem: 'Web', inLanguage: 'en', description: DESC,
            dateModified: PAGE_UPDATED[SPITI3_PATH], offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
            author: ORG_REF, publisher: ORG_REF,
          },
          breadcrumbJsonLd([{ name: 'Tools', path: '/en/tools' }, { name: SPITI3_EN_LABEL, path: SPITI3_EN_PATH }], HOME_CRUMB_EN),
          { '@type': 'FAQPage', inLanguage: 'en', mainEntity: FAQ.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
        ],
      }} />
      <PublicHeader locale="en" entry="guide" />

      <main style={{ ...WRAP, padding: `clamp(24px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        <div className="lp-eyebrow">{SPITI3_DECISION_EN}</div>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 12px', textWrap: 'balance' }}>
          {SPITI3_EN_LABEL}
        </h1>
        <p style={{ ...PROSE, fontSize: 'clamp(15px,2vw,17px)', lineHeight: 1.6, margin: '0 0 clamp(18px,2.6vw,26px)' }}>
          {`Greece’s state-backed first-home loan is for people aged ${K.ageMin.value} to ${K.ageMax.value} with a taxable income of ${f.feWhole(K.incomeMin.value)} to ${f.feWhole(K.incomeSingle.value)} if single, `
            + `or up to ${f.feWhole(K.incomeMarriedBase.value)} for a couple plus ${f.feWhole(K.incomeMarriedPerChild.value)} per child. See which criteria you meet, with the article for\u00a0each.`}
        </p>

        <Spiti3En today={athensToday()} cta={
          <ToolCta
            locale="en"
            href={withSignupEntry('/en/signup', 'calculator')}
            title="When applications open, the property in one place"
            body="PROPERWISE keeps the loan together with the property: the payment, the balance, ENFIA and the deadlines. It does not approve loans or speak for any bank."
          />
        } />

        <Spiti3Answers locale="en" name="Spiti mou III" article={`Article 3, ${SPITI3_KYA_EN}`} />

        <section style={{ marginTop: 'clamp(40px,5vw,60px)' }} aria-labelledby="spiti3-next">
          <h2 id="spiti3-next" style={{ ...H2, margin: '0 0 12px' }}>When do applications open?</h2>
          <p style={{ ...PROSE, marginBottom: 12 }}>{spiti3LineEn()}</p>
          <p style={PROSE}>
            All the terms with their articles, and how they compare with I and II, are in the guide{' '}
            <Link href={GUIDE} style={LINK}>Spiti mou III</Link>. The <Link href={CALC} style={LINK}>mortgage calculator</Link> shows the monthly{'\u00a0'}payment.
          </p>
        </section>

        <section style={{ marginTop: 'clamp(40px,5vw,60px)' }} aria-labelledby="spiti3-faq">
          <h2 id="spiti3-faq" style={{ ...H2, margin: '0 0 4px' }}>Frequently asked questions</h2>
          <div style={{ borderBottom: '1px solid var(--border-subtle)' }}>
            {FAQ.map(x => (
              <details key={x.q} className="lp-faq">
                <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 15,
                  fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  {x.q}
                  <span className="lp-plus" aria-hidden="true" style={{ color: 'var(--text-tertiary)', fontSize: 20, fontWeight: 400, lineHeight: 1, flexShrink: 0 }}>+</span>
                </summary>
                <p style={{ ...PROSE, margin: '0 0 18px' }}>{x.a}</p>
              </details>
            ))}
          </div>
        </section>

        <p style={{ ...PROSE, marginTop: 'clamp(28px,4vw,40px)', fontSize: 13, color: 'var(--text-tertiary)' }}>
          {'Source of the criteria: '}
          <a href={SPITI_MOU_3_KYA.url} rel="noopener noreferrer" hrefLang="el" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 }}>{SPITI3_KYA_EN}</a>
          {'. The bank makes the final decision.'}
        </p>
      </main>

      <PublicFooter locale="en" entry="guide" />
    </div>
  );
}
