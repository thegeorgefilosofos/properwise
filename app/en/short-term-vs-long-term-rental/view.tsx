import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { SHORT_PAGE_EN, shortFaqEn } from '@/lib/i18n/en/tools/short';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { ToolCta, SectionHead } from '../../PublicChrome';
import { STR_FREEZE_WHERE_EN } from '@/lib/i18n/en/guides/strRules';
import { STR_DAY_CAP, STR_VAT } from '@/lib/legal/strRules';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED, limitsChecked } from '../../pageUpdated';
import { ShortVsLongCalculator } from '../lazy';
import { REGULATORY_UPDATES_2026 } from '@/lib/accounting/updates2026';

// Ο κανόνας ΑΜΑ διαβάζεται εδώ στον server και περνά στον υπολογιστή ως δεδομένα.
const AMA_RULE = REGULATORY_UPDATES_2026.find(u => u.id === 'ama-red-zones');
import { ToolPageEn } from '../ToolPageEn';
import { ShortAnswers } from '../../vraxyxronia-i-makroxronia/Answers';
import { compareShortVsLong, shortVsLongInput } from '@/lib/tools/shortVsLong';
import { fmtFor } from '@/lib/core/format';
import { SPEC } from '../../vraxyxronia-i-makroxronia/spec';

// The answer first (22/12/2026): the form's own example, from the same engine as the Greek page.
const f = fmtFor('en');
const EX_IN = shortVsLongInput(SPEC);
const EX = compareShortVsLong(EX_IN);
const QUICK = {
  q: 'Does short-term or long-term rental pay more in Greece?',
  a: 'Short-term pays more only above the break-even occupancy, once income tax, the resilience fee, platform fees and running '
   + `costs are taken off. At ${f.feWhole(EX_IN.monthlyRent)} a month, a long-term lease leaves ${f.fe(EX.long.net)} a year. At `
   + `${f.feWhole(EX_IN.nightlyPrice)} a night with a ${f.fpRate(EX_IN.platformFeePct)} platform fee, short-term overtakes it `
   + (EX.breakEvenPct === null ? 'at no occupancy.' : `from ${f.fpRate(Math.ceil(EX.breakEvenPct))} occupancy (${EX.breakEvenNights} nights a year).`),
};
const GLANCE = [
  { k: 'Long-term, net', v: f.fe(EX.long.net) },
  { k: `Short-term at ${f.fpRate(EX_IN.occupancyPct)}`, v: f.fe(EX.short.net) },
  ...(EX.breakEvenPct === null ? [] : [{ k: 'Break-even occupancy', v: f.fpRate(Math.ceil(EX.breakEvenPct)) }]),
];
import ShortEn from './en';

// Βραχυχρόνια ή μακροχρόνια, στα αγγλικά: ο ίδιος υπολογιστής, οι ίδιες πηγές.
const PATH = '/en/short-term-vs-long-term-rental';
const EL = '/vraxyxronia-i-makroxronia';
const D = SHORT_PAGE_EN;
const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 } as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: D.title, description: D.description, url: siteUrl(PATH), image: shareImage('en-short-term-vs-long-term-rental') });
}

export default function Page() {
  const faq = shortFaqEn({ freeze: STR_FREEZE_WHERE_EN, dayCap: STR_DAY_CAP, vat: f.fpRate(STR_VAT.pct) });
  const after = (
    <>
      <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
        <SectionHead over={D.guideOver} title={D.guideTitle} />
        <p style={PROSE}>
          The comparison shows which one pays more. The guide{' '}
          <Link href="/en/guides/airbnb-tax-greece-2026" className="lp-link" style={LINK}>Airbnb tax in Greece in 2026</Link>{' '}
          explains the fee per night, the income tax on short-term rentals and the municipal visitor fee, with examples in euros.
        </p>
      </section>
      <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
        <SectionHead over={D.nextOver} title={D.nextTitle} />
        <p style={PROSE}>
          The comparison shows what each option leaves you. The{' '}
          <Link href="/en/rental-income-tax-calculator" className="lp-link" style={LINK}>rental income tax calculator</Link>{' '}
          shows the tax itself. ENFIA, the annual property tax, is owed either way and the{' '}
          <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link> works it out. The{' '}
          <Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>net yield calculator</Link>{' '}
          shows what is left in the end as a share of the property’s value.
        </p>
      </section>
    </>
  );
  return (
    <ToolPageEn answers={<ShortAnswers locale="en" />} quick={QUICK} glance={GLANCE} after={after} guide={{ href: '/en/guides/airbnb-tax-greece-2026', label: 'The guide: Airbnb tax in Greece' }}
      path={PATH} name={D.title} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede} lawYear={athensParts().year}
      sources={{ kind: 'short', checked: limitsChecked(EL), updated: PAGE_UPDATED[EL] }} faq={faq}>
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <ShortEn><ShortVsLongCalculator today={athensToday()} amaRule={AMA_RULE} cta={<ToolCta locale="en" tool="/vraxyxronia-i-makroxronia" title={D.ctaTitle} body={D.ctaBody} />}/></ShortEn>
      </Suspense>
    </ToolPageEn>
  );
}
