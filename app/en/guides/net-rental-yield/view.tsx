import Link from 'next/link';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import {
  FIRST_YEAR_NEW_BRACKETS, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT, rentalBracketsForYear,
  DEPOSIT_INTEREST_WITHHOLDING_RATE,
} from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { propertyYield } from '@/lib/tools/apodosi';
import { estimateENFIA, taxableValueArt6, zoneKeyFromPricePerSqm, enfiaAgeKeyFromYears } from '@/lib/billing/enfia';
import { ENFIA_FLOOR_EN } from '@/lib/i18n/en/tools/enfia';
import { longDateEn } from '@/lib/i18n/en/dates';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;

// Ο οδηγός «Καθαρή απόδοση ακινήτου» στα αγγλικά. Το ίδιο διαμέρισμα με τον
// ελληνικό οδηγό, με τον ίδιο υπολογισμό (`propertyYield`, `estimateENFIA`).
const PATH = '/en/guides/net-rental-yield';
const EL = '/odigos/kathari-apodosi-akinitou';
const f = fmtFor('en');
const pctOf = (r: number | null) => f.fp((r ?? 0) * 100);
const rate = (r: number) => f.fpRate(r * 100);

const H1 = 'Net rental yield in Greece: what is left after tax and costs';
const DESC = 'Gross versus net rental yield on a Greek property: income tax at the owner’s own bracket, ENFIA and running costs, with a worked example in euros.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-net-yield') });
}

const EX_VALUE = 200_000, EX_MONTHLY = 700, EX_EXPENSES = 800, EX_OTHER_GROSS = 12_000;
const EX_ENFIA_INPUT = { sqm: 100, zonePrice: 2_000, years: 12, floor: 'third' } as const;
// Η μείωση κρίνεται με τη φορολογητέα αξία του άρθρου 6, όπως στον ελληνικό οδηγό.
const EX_TAXABLE = taxableValueArt6({ sqm: EX_ENFIA_INPUT.sqm, pricePerSqm: EX_ENFIA_INPUT.zonePrice, floor: EX_ENFIA_INPUT.floor, ageYears: EX_ENFIA_INPUT.years });
const EX_ENFIA = estimateENFIA({
  sqm: EX_ENFIA_INPUT.sqm, zone: zoneKeyFromPricePerSqm(EX_ENFIA_INPUT.zonePrice)!, floor: EX_ENFIA_INPUT.floor,
  age: enfiaAgeKeyFromYears(EX_ENFIA_INPUT.years)!, totalValue: EX_TAXABLE, propertyValue: EX_TAXABLE,
})!.annual;
const yieldWith = (otherRentalIncome: number) => propertyYield({
  value: EX_VALUE, monthlyRent: EX_MONTHLY, monthsRented: 12, enfia: EX_ENFIA, expenses: EX_EXPENSES,
  otherRentalIncome, year: FIRST_YEAR_NEW_BRACKETS, viaBank: true,
});
const BASE = yieldWith(0), STACKED = yieldWith(EX_OTHER_GROSS);
const DEDUCTION = rate(PRESUMPTIVE_DEDUCTION_RATE);
const GAP = f.fn((BASE.yieldGap ?? 0) * 100, 2);
const PAYBACK = f.fn(BASE.paybackYears ?? 0);
const BANK_FROM = longDateEn(`${FIRST_YEAR_BANK_RECEIPT}-${String(FIRST_MONTH_BANK_RECEIPT).padStart(2, '0')}-01`);
const OTHER_TAXABLE = EX_OTHER_GROSS * (1 - PRESUMPTIVE_DEDUCTION_RATE);
/** Πόσο από το φορολογητέο του ακινήτου πέφτει σε κάθε κλιμάκιο, πάνω στα άλλα ενοίκια. */
const STACKED_SLICES = rentalBracketsForYear(FIRST_YEAR_NEW_BRACKETS)
  .map(b => ({ rate: b.rate, width: Math.max(0, Math.min(OTHER_TAXABLE + STACKED.taxable, b.to) - Math.max(OTHER_TAXABLE, b.from)) }))
  .filter(x => x.width > 0);
const STACKED_MAIN = STACKED_SLICES.reduce((a, b) => (b.width > a.width ? b : a));
const STACKED_SPLIT = STACKED_SLICES.map((x, i) => `${f.feWhole(x.width)}${i === 0 ? ' is taxed' : ''} at ${rate(x.rate)}`).join(' and ');
// Το επιτόκιο είναι υπόθεση του παραδείγματος (όπως στον ελληνικό οδηγό)· η παρακράτηση είναι του νόμου.
const EX_DEPOSIT_RATE = 0.02;
const DEPOSIT_TAX = rate(DEPOSIT_INTEREST_WITHHOLDING_RATE);
const DEPOSIT_GROSS = rate(EX_DEPOSIT_RATE);
const DEPOSIT_NET = rate(EX_DEPOSIT_RATE * (1 - DEPOSIT_INTEREST_WITHHOLDING_RATE));

const FAQ: EnFaq[] = [
  {
    q: 'What is the difference between gross and net yield?',
    a: `Gross yield is a year’s rent divided by the property’s value, before any cost. Net yield is what is left after income tax, ENFIA and running costs, divided by the same value. In this guide’s example the gap is ${GAP} percentage points.`,
  },
  {
    q: 'Why does the tax depend on other rent?',
    a: 'The brackets are progressive and apply to all the rent an owner receives, not to a salary or pension. So the tax a property adds is the tax with it minus the tax without it. It is charged at the highest bracket the owner reaches, not as if this were the only rent.',
  },
  {
    q: 'Is ENFIA part of the calculation?',
    a: 'Yes. ENFIA, Greece’s annual property tax, is due every year, even if the property is empty, and is not deducted from income. It reduces the net yield directly.',
  },
  {
    q: 'Which expenses are deducted in the net yield?',
    a: 'The running costs the owner pays: maintenance and repairs, insurance and the building charges that are not the tenant’s. Months without a tenant also reduce the year’s rent.',
  },
  {
    q: 'How many years until the property pays for itself?',
    a: `Roughly the value divided by the net annual income. With ${f.feWhole(BASE.net)} net on a ${f.feWhole(EX_VALUE)} property, about ${PAYBACK} years, without counting price rises or inflation. It is a measure for comparing properties and does not predict prices.`,
  },
];

// The answer first (22/12/2026), 40 to 60 words, with the worked example from the engine.
const QUICK = 'Net rental yield is what is left of a year’s rent after income tax, ENFIA and running costs, divided by the property’s value. '
  + `A ${f.feWhole(EX_VALUE)} apartment let at ${f.feWhole(EX_MONTHLY)} a month has a gross yield of ${pctOf(BASE.grossYield)} and a net yield of `
  + `${pctOf(BASE.netYield)}, after ${f.feWhole(BASE.tax)} in tax, ${f.feWhole(BASE.enfia)} ENFIA and ${f.feWhole(BASE.expenses)} in costs a year.`;

export default function Page() {
  const sections = [
    {
      id: 'gap', over: '1. The difference', title: 'What is the difference between gross and net rental yield?',
      body: <>
        <p className="lg-p">Gross yield ignores every cost, so it is always higher than net yield. Comparing it with deposit interest gives the wrong answer. The bank keeps the tax on the interest before it pays you, while rent arrives in full and its costs show up months later.</p>
        <div className="lg-note lg-note-tip gd-formula" style={{ marginTop: 12 }}>
          <strong style={{ color: 'var(--text-primary)' }}>{'Net yield = (annual\u00a0rent − income\u00a0tax − ENFIA − running\u00a0costs) ÷ property\u00a0value'}</strong>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>Three things reduce it:</p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>Tax, at the owner’s own bracket.</strong> The rate is the one that all your rent together reaches. The brackets are in <Link href="/en/guides/greek-rental-income-tax-2026" className="lp-link" style={LINK}>Greek rental income tax</Link>. If the home was empty or used for short-term rentals, a <Link href="/en/guides/greek-rental-income-tax-2026#exemption" className="lp-link" style={LINK}>three-year exemption</Link> may apply.</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>ENFIA.</strong> It is a tax on ownership, paid every year, even with the property empty. See <Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>How ENFIA is calculated</Link>.</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Expenses.</strong> These are the maintenance, insurance and building charges that fall on the owner. Months without a tenant count too, because they reduce the year’s rent.</li>
        </ul>
      </>,
    },
    {
      id: 'example', over: '2. Example', title: 'How do you calculate net yield? A worked example',
      body: <>
        <p className="lg-p">{`An apartment of ${f.fn(EX_ENFIA_INPUT.sqm)} m² worth ${f.feWhole(EX_VALUE)} (zone price ${f.feWhole(EX_ENFIA_INPUT.zonePrice)}/m², ${EX_ENFIA_INPUT.years} years old, ${ENFIA_FLOOR_EN[EX_ENFIA_INPUT.floor]}), let for ${f.feWhole(EX_MONTHLY)} a month all year. ENFIA is ${f.fe(EX_ENFIA)}, as the `}<Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link>{` gives it, and expenses are ${f.feWhole(EX_EXPENSES)}. The ${FIRST_YEAR_NEW_BRACKETS} brackets apply and the rent is paid through a bank. First, the tax:`}</p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>Gross rent:</strong>{` ${f.feWhole(EX_MONTHLY)} × 12 = ${f.feWhole(BASE.gross)}.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Standard deduction ${DEDUCTION}:`}</strong>{` −${f.feWhole(BASE.deduction)}, so taxable income is ${f.feWhole(BASE.taxable)}.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Tax, as the only rental income (bracket ${rate(BASE.marginal)}):`}</strong>{` ${f.fn(BASE.taxable)} × ${rate(BASE.marginal)} = ${f.feWhole(BASE.tax)}.`}</li>
        </ul>
        <p className="lg-p">Then, what is left:</p>
        <ul className="lg-ul">
          <li>{`${f.fe(BASE.gross)} − ${f.fe(BASE.tax)} (tax) − ${f.fe(BASE.enfia)} (ENFIA) − ${f.fe(BASE.expenses)} (expenses) = `}<strong style={{ color: 'var(--text-primary)' }}>{`${f.fe(BASE.net)} net.`}</strong></li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Gross yield:</strong>{` ${f.fn(BASE.gross)} / ${f.fn(EX_VALUE)} = ${pctOf(BASE.grossYield)}.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>{`Net yield: ${f.fn(BASE.net)} / ${f.fn(EX_VALUE)} = ${pctOf(BASE.netYield)}.`}</strong>{` A gap of ${GAP} percentage points.`}</li>
        </ul>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
          {`The tax on one property depends on your other rent. Take the same apartment and an owner who already collects ${f.feWhole(EX_OTHER_GROSS)} a year gross from other properties (${f.feWhole(OTHER_TAXABLE)} taxable). Most of this rent now falls in the ${rate(STACKED_MAIN.rate)} bracket: ${STACKED_SPLIT}. The tax is ${f.feWhole(STACKED.tax)} instead of ${f.feWhole(BASE.tax)}. What is left drops to ${f.feWhole(STACKED.net)} and the net yield to ${pctOf(STACKED.netYield)}. That is why two owners of identical properties keep different amounts.`}
        </div>
      </>,
    },
    {
      id: 'payback', over: '3. Payback', title: 'How many years until the property pays for itself?',
      body: <p className="lg-p">{`A rough comparison measure is the value divided by the net annual income. In the example, ${f.fn(EX_VALUE)} / ${f.fn(BASE.net)} ≈ ${PAYBACK} years, with today’s rent and costs and without counting price rises or inflation. It lets you compare the property with other investments on the same scale. It does not predict prices.`}</p>,
    },
  ];
  return (
    <GuideShellEn share="en-guide-net-yield" quick={QUICK} el={EL} path={PATH} h1={H1} description={DESC} about="Net rental yield of residential property in Greece"
      intro={<>
        <p className="lg-p">{`A “yield of ${pctOf(BASE.grossYield)}” is twelve months of rent divided by the property’s value. That is gross yield, the money before tax, ENFIA and repairs. Owners often compare it, wrongly, with the interest on a term deposit. There the bank withholds ${DEPOSIT_TAX} tax at source, so ${DEPOSIT_GROSS} reaches the account as ${DEPOSIT_NET}. With rent, you pay the tax, ENFIA and costs yourself, later.`}</p>
        <p className="lg-p">This guide shows, with sources, what is really left: gross yield minus tax at the owner’s own bracket, ENFIA and expenses.</p>
      </>}
      sections={sections}
      sources={[
        `Rental income brackets ${FIRST_YEAR_NEW_BRACKETS}: Article 8 of Law 5246/2025 · standard deduction ${DEDUCTION}: Article 39(3)(a) of the Income Tax Code (Law 4172/2013) · the condition of rent paid through a bank (Article 210 of Law 5222/2025, Government Gazette A 134/28.07.2025) starts on ${BANK_FROM} (AADE Decision A.1187/2026, Government Gazette B 5590/17.09.2026).`,
        `Deposit interest: ${DEPOSIT_TAX} tax withheld at source (Article 64 of Law 4172/2013). ${DEPOSIT_NET} is ${DEPOSIT_GROSS} × (1 − ${DEPOSIT_TAX}).`,
        'ENFIA: a tax on ownership, not worked out from income · Article 11 of the Property Tax Code (Law 5219/2025, Government Gazette A 130/18.07.2025).',
        'The brackets apply to all the income from property together (Article 40(4) of Law 4172/2013), so the tax on one property is measured as the difference it adds to the total tax.',
      ]}
      faq={FAQ} faqTitle="What people ask about rental yield"
      cta={{ title: 'The net yield of a specific property', href: '/en/rental-yield-calculator', action: 'Calculate net yield',
        body: 'Enter the real value, rent, ENFIA and expenses. The tax is worked out at your own bracket, as in the PROPERWISE dashboard.' }} />
  );
}
