import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { TARIFFS_MAX_AGE_DAYS, TARIFFS_VERIFIED } from '@/lib/energy/catalogue';
import { ETMEAR, ELECTRICITY_VAT_PCT } from '@/lib/energy/tariff';
import { POWER_EN, POWER_MONTH_EN, POWER_PAGE_EN, powerFaqEn } from '@/lib/i18n/en/tools/power';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { SectionHead, ToolCta } from '../../PublicChrome';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED } from '../../pageUpdated';
import { ToolPageEn } from '../ToolPageEn';
import { PowerAnswers } from '../../sygkrisi-timologion-revmatos/Answers';
import { PowerCompare, PowerEn } from '../lazy';

// Η σύγκριση τιμολογίων ρεύματος στα αγγλικά: ο ίδιος κατάλογος, ο ίδιος
// τύπος και η ίδια ημερομηνία ελέγχου με το /sygkrisi-timologion-revmatos.
const PATH = '/en/electricity-tariffs';
const EL = '/sygkrisi-timologion-revmatos';
const D = POWER_PAGE_EN;

const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const MORE = { marginTop: 'clamp(40px,5vw,60px)' } as const;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: D.title, description: D.description, url: siteUrl(PATH), image: shareImage('en-electricity-tariffs') });
}

export default function Page() {
  const f = fmtFor('en');
  const faq = powerFaqEn({ vat: f.fpRate(ELECTRICITY_VAT_PCT), etmear: f.feRate(ETMEAR), maxAgeDays: TARIFFS_MAX_AGE_DAYS });
  // ANSWER FIRST AND «AT A GLANCE» (21/12/2026): what the comparison counts, with
  // the check date, ETMEAR and VAT from the catalogue and tariff.ts.
  const quick = {
    q: 'Which electricity tariff in Greece is cheapest?',
    a: `It depends on how many kWh you use. The comparison runs every residential tariff in the table of RAAEY, Greece’s energy regulator `
     + `(checked ${f.date(TARIFFS_VERIFIED)}), on the same usage, with the standing charge, energy, the ETMEAR levy of ${f.feRate(ETMEAR)} per kWh `
     + `and ${f.fpRate(ELECTRICITY_VAT_PCT)} VAT. Network charges and municipal fees are the same with every supplier and are left out.`,
  };
  const glance = [
    { k: 'Prices for', v: POWER_MONTH_EN },
    { k: 'Prices checked', v: f.date(TARIFFS_VERIFIED) },
    { k: 'ETMEAR levy', v: `${f.feRate(ETMEAR)} per kWh` },
    { k: 'VAT', v: f.fpRate(ELECTRICITY_VAT_PCT) },
    { k: 'Network charges', v: 'same for every supplier' },
  ];
  return (
    <ToolPageEn answers={<PowerAnswers today={athensToday()} en={{ month: POWER_MONTH_EN, colour: POWER_EN.colour }} locale="en" />} quick={quick} glance={glance} foot="Source: RAAEY, energycost.gr" path={PATH} name={D.h1} label={enToolLabel(EL)} description={D.description}
      h1={D.h1} lede={D.lede} sources={{ kind: 'power', checked: PAGE_UPDATED[EL] }} faq={faq}
      after={
        <section className="po-tool-more" style={MORE}>
          <SectionHead over={D.nextOver} title={D.nextTitle} />
          <p style={PROSE}>
            {D.nextBody[0]}<Link href="/en/short-term-vs-long-term-rental" className="lp-link" style={LINK}>{D.nextBody[1]}</Link>{D.nextBody[2]}
            <Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>{D.nextBody[3]}</Link>{D.nextBody[4]}
          </p>
        </section>
      }>
      <Suspense fallback={<div style={{ minHeight: 640 }} aria-hidden/>}>
        <PowerEn><PowerCompare serverToday={athensToday()} cta={<ToolCta locale="en" tool="/sygkrisi-timologion-revmatos" title={D.ctaTitle} body={D.ctaBody} />}/></PowerEn>
      </Suspense>
    </ToolPageEn>
  );
}
