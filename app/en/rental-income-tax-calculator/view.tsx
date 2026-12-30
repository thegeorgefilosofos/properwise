import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT, FIRST_YEAR_NEW_BRACKETS, STR_INDIVIDUAL_MAX_PROPERTIES, rentalBracketsForYear } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE, bankReceiptMatters } from '@/lib/billing/presumptive';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import { RENT_PAGE_EN, rentFaqEn } from '@/lib/i18n/en/tools/rent';
import { enToolLabel } from '@/lib/i18n/en/tools';
import { ToolCta, SectionHead } from '../../PublicChrome';
import { ToolLedger } from '../../ToolParts';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { PAGE_UPDATED, limitsChecked } from '../../pageUpdated';
import { RentTaxCalculator } from '../lazy';
import { LAW_5222_PDF, LAW_5246_PDF } from '../../odigos/fek';
import { rentPageYear, rentExample } from '../../ypologismos-forou-enoikion/seo';
import { ToolPageEn } from '../ToolPageEn';
import { RentAnswers } from '../../ypologismos-forou-enoikion/Answers';
import RentEn from './en';

// Ο υπολογιστής φόρου ενοικίων στα αγγλικά. Ο ίδιος υπολογιστής (locale από τη
// διαδρομή), το ίδιο λυμένο παράδειγμα (seo.ts), οι ίδιες πηγές.
const PATH = '/en/rental-income-tax-calculator';
const EL = '/ypologismos-forou-enoikion';
const D = RENT_PAGE_EN;
const f = fmtFor('en');
const pct = (rate: number) => f.fpRate(rate * 100);
const firstOf = (y: number, m: number) => f.date(`${y}-${String(m).padStart(2, '0')}-01`);
const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 } as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;
const BANK_FROM = firstOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT);

const SCALE_WORDS = (() => {
  const parts = RENTAL_TAX_BRACKETS_2026.map(b => (b.from === 0 ? `${pct(b.rate)} up to ${f.feWhole(b.to)}`
    : b.to === Infinity ? `${pct(b.rate)} over ${f.feWhole(b.from)}`
    : `${pct(b.rate)} from ${f.fn(b.from)} to ${f.feWhole(b.to)}`));
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
})();

export function generateMetadata(): Metadata {
  const year = rentPageYear(athensToday());
  return publicMetadata({ title: D.title(year), description: D.description(year), url: siteUrl(PATH), image: shareImage('en-rental-income-tax-calculator') });
}

export default function Page() {
  const today = athensToday();
  const year = rentPageYear(today);
  const ex = rentExample(year);
  const deduction = pct(PRESUMPTIVE_DEDUCTION_RATE);
  const faq = rentFaqEn({
    firstYear: FIRST_YEAR_NEW_BRACKETS, scaleWords: SCALE_WORDS, deduction,
    taxedShare: f.fpRate((1 - PRESUMPTIVE_DEDUCTION_RATE) * 100),
    bankFrom: BANK_FROM, bankYear: FIRST_YEAR_BANK_RECEIPT,
    strMax: STR_INDIVIDUAL_MAX_PROPERTIES, strBusiness: STR_INDIVIDUAL_MAX_PROPERTIES + 1,
  });
  // The answer first (22/12/2026): 40 to 60 words, from the same brackets and worked example.
  const scale = rentalBracketsForYear(year).map(b => pct(b.rate)).join(' / ');
  const quick = {
    q: `How much is rental income tax in Greece in ${year}?`,
    a: `Rent is taxed separately from salary, on brackets of ${scale} applied to ${pct(1 - ex.rate)} of the rent, after the `
     + `${pct(ex.rate)} standard deduction. On ${f.fe(ex.monthly)} a month, or ${f.fe(ex.gross)} a year, the tax is ${f.fe(ex.tax)} `
     + `and you keep ${f.fe(ex.net)}. ENFIA, the annual property tax, is not deducted from rent.`,
  };
  const glance = [
    { k: 'Brackets', v: scale },
    { k: 'Standard deduction', v: pct(ex.rate) },
    { k: 'Taxed', v: `${pct(1 - ex.rate)} of the rent` },
    { k: 'Bank rule', v: `from ${BANK_FROM}` },
  ];
  const income = AADE_DESTINATIONS.income;
  const banks = bankReceiptMatters(year);
  const after = (
    <>
      <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
        <SectionHead over={D.exampleOver(year)} title={D.exampleTitle(f.fe(ex.gross), f.fe(ex.tax))} />
        <p style={{ ...PROSE, marginBottom: 16 }}>{D.exampleLede(f.fe(ex.monthly), f.fn(ex.months), year, pct(ex.rate))}</p>
        <ToolLedger rows={[
          { k: 'Annual rent', v: f.fe(ex.gross) },
          { k: D.deductionRow(pct(ex.rate)), v: f.feSigned(-ex.deduction) },
          { k: D.taxable, v: f.fe(ex.taxable) },
          ...ex.slices.map(s => ({
            k: D.slice(f.fe(s.width), pct(s.rate), s.to === Infinity ? null : f.feWhole(s.to)),
            v: f.fe(s.tax), kind: 'param' as const,
          })),
          { k: 'Income tax', v: f.fe(ex.tax), kind: 'total' },
        ]}/>
        <p style={{ ...PROSE, marginTop: 16 }}>
          {D.exampleKeep(f.fe(ex.net))}{' '}{banks ? D.exampleBank : D.exampleAnyway(year)}
          {D.bankRule}<a href={LAW_5222_PDF} {...EXT}>Law 5222/2025, Government Gazette A 134/28.07.2025</a>{D.bankFrom(BANK_FROM, banks)}
          <a href={ex.href.replace(EL, PATH)} className="lp-link" style={LINK}>{D.exampleOpen}</a>.
        </p>
      </section>
      <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
        <SectionHead over={D.fileOver} title={D.fileTitle} />
        <p style={{ ...PROSE, marginBottom: 12 }}>{D.fileLede(year)}</p>
        <ol className="lg-ul">
          <li>On <a href={income.url} {...EXT}>{income.portal}</a>{D.fileFirst}</li>
          {D.fileSteps.map(t => <li key={t}>{t}</li>)}
        </ol>
        <p style={{ ...PROSE, marginTop: 12 }}>
          The filing deadlines and the date when AADE finalizes a pre-filled return on its own are in the guide{' '}
          <Link href="/en/guides/greek-property-tax-calendar#tax-return" className="lp-link" style={LINK}>Greek property tax calendar for owners</Link>.
        </p>
      </section>
      <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
        <SectionHead over={D.guideOver} title={D.guideTitle} />
        <p style={PROSE}>
          The calculator gives the tax. The guide{' '}
          <Link href="/en/guides/greek-rental-income-tax-2026" className="lp-link" style={LINK}>Greek rental income tax in 2026</Link>{' '}
          explains the brackets, the {deduction} standard deduction, the bank rule from {BANK_FROM} and the exemptions, with examples in euros.
          The brackets that apply from tax year {FIRST_YEAR_NEW_BRACKETS} are in Article 8 of{' '}
          <a href={LAW_5246_PDF} {...EXT}>Law 5246/2025, Government Gazette A 198/2025</a>.
        </p>
      </section>
      <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
        <SectionHead over={D.nextOver} title={D.nextTitle} />
        <p style={PROSE}>
          ENFIA is a tax on <strong style={{ color: 'var(--text-primary)' }}>owning</strong> property. The{' '}
          <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link> works it out separately.
          If you are thinking of short-term letting, the{' '}
          <Link href="/en/short-term-vs-long-term-rental" className="lp-link" style={LINK}>short-term or long-term comparison</Link>{' '}
          shows the occupancy at which it starts to pay. The{' '}
          <Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>net yield calculator</Link>{' '}
          puts income tax, ENFIA and expenses together as a share of the property’s value.
        </p>
        <p style={{ ...PROSE, marginTop: 12 }}>
          Buying with a loan? The{' '}
          <Link href="/en/mortgage-calculator" className="lp-link" style={LINK}>mortgage calculator</Link>{' '}
          shows the payment, the interest and how much your income lets you borrow. The{' '}
          <Link href="/en/property-purchase-costs" className="lp-link" style={LINK}>purchase costs calculator</Link>{' '}
          shows the transfer tax and the cash you need on top of the loan.
        </p>
      </section>
    </>
  );
  return (
    <ToolPageEn answers={<RentAnswers year={year} locale="en" />} quick={quick} glance={glance} guide={{ href: '/en/guides/greek-rental-income-tax-2026', label: 'The guide: Greek rental income tax' }}
      path={PATH} name={D.title(year)} label={enToolLabel(EL)} description={D.description(year)}
      h1={D.h1(year)} lede={D.lede(deduction)} lawYear={year}
      sources={{ kind: 'rent', checked: limitsChecked(EL), updated: PAGE_UPDATED[EL] }} faq={faq} after={after}>
      <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden/>}>
        <RentEn><RentTaxCalculator today={today} cta={<ToolCta locale="en" tool="/ypologismos-forou-enoikion" title={D.ctaTitle} body={D.ctaBody} />}/></RentEn>
      </Suspense>
    </ToolPageEn>
  );
}
