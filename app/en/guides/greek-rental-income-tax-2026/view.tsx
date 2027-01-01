import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import {
  RENTAL_TAX_BRACKETS_2026, rentalIncomeTax, rentalBracketsForYear, FIRST_YEAR_NEW_BRACKETS,
  FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT, STR_INDIVIDUAL_MAX_PROPERTIES,
} from '@/lib/billing/greekTax';
import { VACANT, VACANT_TERMS } from '@/lib/accounting/updates2026';
import { SOURCES as SRC } from '@/lib/guides/sources';
import { MIDA_USE } from '@/lib/guides/kfd';
import { longDateEn } from '@/lib/i18n/en/dates';
import { E1_4D2 } from '@/lib/accounting/e1Codes';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { bracketSlices } from '../../../odigos/taxText';
import { LAW_5222_PDF, LAW_5246_PDF } from '../../../odigos/fek';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// Ο οδηγός «Φορολογία ενοικίων 2026» στα αγγλικά. Κάθε συντελεστής, όριο και
// ημερομηνία από το lib/billing· τα ποσά των παραδειγμάτων είναι τα ίδια
// ενοίκια με τον ελληνικό οδηγό και ο φόρος τους βγαίνει από το `rentalIncomeTax`.
const PATH = '/en/guides/greek-rental-income-tax-2026';
const EL = '/odigos/forologia-enoikion-2026';
const f = fmtFor('en');
const pct = (rate: number) => f.fpRate(rate * 100);
const NEW = RENTAL_TAX_BRACKETS_2026;
const OLD_YEAR = FIRST_YEAR_NEW_BRACKETS - 1;
/** Rent collected now: the brackets have no end date (Article 47(3) of Law 5246/2025). */
const RENT_YEAR = FIRST_YEAR_NEW_BRACKETS + 1;
const OLD = rentalBracketsForYear(OLD_YEAR);
const SCALE = `${NEW.map(b => f.fn(b.rate * 100)).join(' / ')}%`;
const THRESHOLD = NEW[NEW.length - 1].from;
const TOP = pct(NEW[NEW.length - 1].rate);
const DEDUCTION = pct(PRESUMPTIVE_DEDUCTION_RATE);
const TAXED = f.fpRate((1 - PRESUMPTIVE_DEDUCTION_RATE) * 100);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const BANK_FROM = `1 ${MONTHS[FIRST_MONTH_BANK_RECEIPT - 1]} ${FIRST_YEAR_BANK_RECEIPT}`;
const words = (year: number) => {
  const parts = rentalBracketsForYear(year).map(b => (b.to === Infinity ? `${pct(b.rate)} over ${f.feWhole(b.from)}` : `${pct(b.rate)} up to ${f.feWhole(b.to)}`));
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
};

const H1 = `Greek rental income tax in ${FIRST_YEAR_NEW_BRACKETS}: brackets, ${DEDUCTION} deduction and the bank rule`;
// Ο ΤΙΤΛΟΣ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ ΧΩΡΙΣΤΑ ΑΠΟ ΤΟ H1 (έλεγχος SEO 14/12/2026): το H1
// ξεπερνούσε τους 65 χαρακτήρες και η Google θα τον έκοβε στη μέση.
const TITLE = `Greek rental income tax ${FIRST_YEAR_NEW_BRACKETS}: rates, ${DEDUCTION} deduction, bank rule`;
const DESC =
  `Rent earned in Greece in ${FIRST_YEAR_NEW_BRACKETS} and ${RENT_YEAR} is taxed from ${pct(NEW[0].rate)} to ${TOP}, after a ${DEDUCTION} deduction. See the brackets, the bank rule and worked examples.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-rental-income-tax') });
}

function example(gross: number, deduction = true) {
  const ded = deduction ? gross * PRESUMPTIVE_DEDUCTION_RATE : 0;
  const taxable = gross - ded;
  const tax = rentalIncomeTax(taxable, NEW);
  return { gross, ded, taxable, tax, eff: (tax / gross) * 100 };
}
type Ex = ReturnType<typeof example>;
const rows = (e: Ex) => [
  ['Gross rent', f.fe(e.gross)], [`Deduction ${DEDUCTION}`, f.fe(e.ded)], ['Taxable', f.fe(e.taxable)],
  ['Tax', f.fe(e.tax)], ['Effective rate on gross rent', f.fp(e.eff)],
] as const;
const ORDINAL: Record<number, string> = { 2: 'second', 3: 'third', 4: 'fourth' };
/** The last signing year of the exemption, and the years the home had to be empty. */
const VACANT_LAST = Number(VACANT.validTo.slice(0, 4));
const VACANT_YEARS = Array.from({ length: VACANT_TERMS.vacantYears }, (_, i) => String(VACANT_LAST - VACANT_TERMS.vacantYears + i));
const VACANT_YEARS_TEXT = `${VACANT_YEARS.slice(0, -1).join(', ')} and ${VACANT_YEARS.at(-1)}`;
// Η χρονική πορεία της τραπεζικής είσπραξης, ίδια με του ελληνικού οδηγού.
const FIRST_START = longDateEn('2026-04-01'), FIRST_DELAY = longDateEn('2026-10-01');
const TIMELINE: { step: string; what: string; source: string }[] = [
  { step: 'Adopted', what: 'Paragraph 5 added to Article 39 of the Income Tax Code', source: 'Law 5222/2025, Article 210' },
  { step: 'First start date', what: FIRST_START, source: 'Law 5264/2025, Article 129(1), Government Gazette A 239/19.12.2025' },
  { step: 'First postponement', what: FIRST_DELAY, source: 'Law 5294/2026, Article 48, Government Gazette A 58/08.04.2026' },
  { step: 'Second postponement (in force)', what: BANK_FROM, source: 'AADE Decision A.1187/2026, Government Gazette B 5590/17.09.2026' },
];
const GLANCE: readonly GlanceFact[] = [
  { k: `Brackets ${FIRST_YEAR_NEW_BRACKETS}`, v: SCALE },
  { k: `${TOP} rate`, v: `above ${f.feWhole(THRESHOLD)}` },
  { k: 'Standard deduction', v: DEDUCTION },
  { k: 'Through a bank', v: `from ${BANK_FROM}` },
];
const EX1_MONTHLY = 650, EX2_MONTHLY = 1_800, EX3_GROSS = 40_000;
const EX1 = example(EX1_MONTHLY * 12), EX2 = example(EX2_MONTHLY * 12);
const EX3 = example(EX3_GROSS), EX3_CASH = example(EX3_GROSS, false);
const [EX2_LOW, EX2_HIGH] = bracketSlices(EX2.taxable, NEW);

const FAQ: EnFaq[] = [
  {
    q: `Which brackets apply to rent I collect in ${RENT_YEAR}?`,
    a: `The same as in ${FIRST_YEAR_NEW_BRACKETS}: ${words(RENT_YEAR)}, after the ${DEDUCTION} deduction. The law applies them to income from tax year ${FIRST_YEAR_NEW_BRACKETS}, with no end date (Article 47(3) of Law 5246/2025). Rent for ${RENT_YEAR} is declared in ${RENT_YEAR + 1}.`,
  },
  {
    q: `I am letting a home in ${VACANT_LAST} that stood empty. Can I still get the three-year exemption?`,
    a: `Yes, if the lease is signed by ${longDateEn(VACANT.validTo)} and runs for at least ${VACANT_TERMS.minLeaseYears} years. The home must be up to ${VACANT_TERMS.maxSqm} m² (more if the tenant has over ${VACANT_TERMS.childrenBefore} children) and declared empty for ${VACANT_YEARS_TEXT}. The rent is then tax-free for ${VACANT_TERMS.months} months (Article 13(2) of Law 5355/2026).`,
  },
  {
    q: `Is all rent taxed at ${pct(NEW[1].rate)} or ${pct(NEW[2].rate)}?`,
    a: `No. Tax is progressive: each slice of income is taxed at its own rate. Only the amount above ${f.feWhole(THRESHOLD)} reaches ${TOP}.`,
  },
  {
    q: `Does the ${DEDUCTION} deduction need receipts?`,
    a: `No. Article 39(3)(a) of the Greek Income Tax Code presumes ${DEDUCTION} for repairs and upkeep without any receipts.`,
  },
  {
    q: `When is the ${DEDUCTION} lost on rent collected in cash?`,
    a: `The bank requirement was introduced by Article 210 of Law 5222/2025, but the penalty was postponed to ${BANK_FROM} (AADE Decision A.1187/2026). For ${FIRST_YEAR_BANK_RECEIPT - 2} and ${FIRST_YEAR_BANK_RECEIPT - 1} income, the deduction applies however the rent is collected.`,
  },
  {
    q: 'Does the same apply to short-term rentals?',
    a: `For income tax, yes, if you are an individual with up to ${STR_INDIVIDUAL_MAX_PROPERTIES} short-term properties and provide no services beyond bed linen: the same brackets and the same ${DEDUCTION} deduction. With more properties, the income is business income. Short-term rentals also have charges of their own: the climate crisis resilience fee per night and, for some hosts, the municipal visitor fee.`,
  },
  {
    q: 'What is the declaration of use in MIDA?',
    a: `MIDA is AADE’s new property register. For every property that is let, or used by someone else without rent, its use is declared there by the end of the ${ORDINAL[MIDA_USE.byEndOfMonth]} month from the start. Without the declaration, the law sets a fine of ${f.feWhole(MIDA_USE.fine)} (Article 128 of Law 5313/2026). AADE can postpone the start of the fines. Check on myAADE whether the application has opened.`,
  },
  {
    q: 'Is ENFIA deducted from rental income?',
    a: 'No. ENFIA, Greece’s annual property tax, is charged on ownership and calculated separately; it is not deducted from rental income.',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const UNPAID = E1_4D2.unpaid.home!;
const h3 = { fontSize: 18, fontWeight: 600, margin: '28px 0 8px', letterSpacing: '-0.01em' } as const;

// The answer first (22/12/2026), 40 to 60 words, numbers from the same brackets and examples.
const QUICK = `In Greece, rental income for ${FIRST_YEAR_NEW_BRACKETS} and ${RENT_YEAR} is taxed separately from salary, on brackets of ${SCALE} (${TOP} above `
  + `${f.feWhole(THRESHOLD)}), applied to ${TAXED} of gross rent after the ${DEDUCTION} standard deduction. Rent of ${f.feWhole(EX1_MONTHLY)} `
  + `a month pays ${f.fe(EX1.tax)} a year. From ${BANK_FROM}, residential rent taken in cash loses the deduction.`;

export default function Page() {
  const sections = [
    {
      id: 'brackets', over: '1. The brackets', title: 'What are the rental income tax rates in Greece?',
      body: <>
        <p className="lg-p">{`Legal basis: Article 8 of Law 5246/2025, amending Article 40(4) of the Greek Income Tax Code (Law 4172/2013). It applies to income from tax year ${FIRST_YEAR_NEW_BRACKETS}.`}</p>
        <GuideTable caption="Income from property (per year)" head={['Income', 'Rate']} min="280px"
          rows={NEW.map(b => [b.to === Infinity ? `Over ${f.feWhole(b.from)}` : `${f.fn(b.from)} – ${f.feWhole(b.to)}`, pct(b.rate)] as const)} />
        <ul className="lg-ul" style={{ marginTop: 16 }}>
          <li><strong style={{ color: 'var(--text-primary)' }}>Progressive:</strong> each slice of taxable income is taxed at its own rate.</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>There is no tax-free allowance, unlike salaries:</strong> {pct(NEW[0].rate)} applies from the first euro.</li>
          <li>{`Taxable income is usually ${TAXED} of gross rent (see the next section).`}</li>
        </ul>
        <p className="lg-p">{`Up to tax year ${OLD_YEAR}, the brackets were: ${words(OLD_YEAR)}. From ${FIRST_YEAR_NEW_BRACKETS}: ${words(FIRST_YEAR_NEW_BRACKETS)}. The ${pct(NEW[NEW.length - 2].rate)} bracket now runs up to ${f.feWhole(NEW[NEW.length - 2].to)} of taxable income (up to ${OLD_YEAR} it stopped at ${f.feWhole(OLD[OLD.length - 2].to)}).`}</p>
      </>,
    },
    {
      id: 'deduction', over: '2. Expenses', title: `What is the ${DEDUCTION} standard deduction?`,
      body: <>
        <p className="lg-p">{`Legal basis: Article 39(3)(a) of the Income Tax Code. An individual who lets property deducts ${DEDUCTION} for repairs, maintenance, renovation and other running costs, without receipts for this presumed expense.`}</p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>Gross rent for the year:</strong> R</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Standard deduction:</strong> {f.fn(PRESUMPTIVE_DEDUCTION_RATE, 2)} × R</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Taxable (as a rule):</strong> {f.fn(1 - PRESUMPTIVE_DEDUCTION_RATE, 2)} × R</li>
        </ul>
      </>,
    },
    {
      id: 'bank', over: '3. How rent is paid', title: 'Does rent have to be paid through a bank?',
      body: <>
        <p className="lg-p">{`Legal basis: Article 210 of Law 5222/2025, which added paragraph 5 to Article 39 of the Income Tax Code. If rent is not paid into the landlord’s bank account declared to AADE (Greece’s tax authority), the ${DEDUCTION} standard deduction is lost. A tenant who pays in cash loses state benefits for rent (paragraph 3 of the same article).`}{' What counts as a bank payment, and what happens with cash, is in '}<Link href="/en/guides/rent-paid-through-a-bank" className="lp-link" style={LINK}>Rent through a bank in Greece</Link>.</p>
        <div className="po-table-box" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ '--tbl-min': '280px' } as CSSProperties}>
              <caption>How the rule reached its start date</caption>
              <thead><tr><th scope="col">Stage</th><th scope="col">What it sets, and where</th></tr></thead>
              <tbody>
                {TIMELINE.map(t => (
                  <tr key={t.step}>
                    <th scope="row">{t.step}</th>
                    <td className="po-stack-full">{t.what}<span style={{ display: 'block', marginTop: 2, fontSize: 12, color: 'var(--text-tertiary)' }}>{t.source}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
          {`For ${FIRST_YEAR_BANK_RECEIPT - 2} and ${FIRST_YEAR_BANK_RECEIPT - 1} income, the ${DEDUCTION} deduction applies however the rent is collected. The penalty (no bank payment, no ${DEDUCTION} deduction) starts on ${BANK_FROM}.`}
        </div>
      </>,
    },
    {
      id: 'exemption', over: '4. Three-year exemption', title: 'When is rent tax-free for three years?',
      body: <>
        <p className="lg-p">{`When you let long term a home that was empty or used for short-term rentals. The rent is not taxed for ${VACANT_TERMS.months} months, starting the month after you sign. All of these must be true:`}</p>
        <ul className="lg-ul">
          <li>{`You are an individual and the home is up to ${VACANT_TERMS.maxSqm} m². The limit rises by ${VACANT_TERMS.childSqm} m² for each dependent child of the tenant beyond the first ${VACANT_TERMS.childrenBefore}.`}</li>
          <li>{`The lease is for at least ${VACANT_TERMS.minLeaseYears} years and is signed from ${f.date(VACANT.validFrom)} to ${f.date(VACANT.validTo)}.`}</li>
          <li>{`The home was empty for the ${VACANT_TERMS.vacantYears} previous tax years, or used only for short-term rentals in the previous one. For a lease signed in ${VACANT_LAST}, the years that count are ${VACANT_YEARS_TEXT}, or ${VACANT_LAST - 1} for short-term rentals.`}</li>
          <li>The short-term rentals of that year had been declared.</li>
          <li>You had not declared another long-term lease for the same home earlier in the year.</li>
          <li>The lease declaration and the tax returns were filed on time. A late one does not count as proof.</li>
        </ul>
        <h3 style={h3}>What if something changes within the three years?</h3>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>The tenant leaves:</strong> the exemption stops from the year the home becomes empty. It resumes for the time left if the home is empty only once and is let long term again.</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>The home goes to short-term rental:</strong> the exemption is lost from the first year of the lease, so for the years already passed too. Registering it for short-term rental is enough.</li>
        </ul>
        <p className="lg-p">For public-sector doctors, nurses and teachers, the armed forces and the security forces, a lease of six consecutive months is enough.</p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>On form E2, column 17 takes code 64 if the home was empty or 65 if it was in short-term rental. For the six-month leases the codes are 66 and 67. The lease declaration number in column 19 is mandatory.</div>
      </>,
    },
    {
      id: 'unpaid', over: '5. Unpaid rent', title: 'Is rent I never received taxed?',
      body: <>
        <p className="lg-p">Not if you act in time. By the filing deadline of the tax return, one of these must exist against the tenant:</p>
        <ul className="lg-ul">
          <li>A payment order or an order to return the home.</li>
          <li>A court ruling for the eviction or for the rent.</li>
          <li>A lawsuit that has been served on the tenant.</li>
        </ul>
        <p className="lg-p">{`File the copies with AADE before you submit the return. Enter the amount in column 16 of form E2 (codes ${UNPAID.code} and ${UNPAID.spouseCode} on form E1). If you collect the rent later, it is taxed in the year you receive it. Without these documents, you pay tax on money you never received.`}</p>
      </>,
    },
    {
      id: 'examples', over: '6. In practice', title: 'How much tax do you pay? Three examples',
      body: <>
        <p className="lg-p">{`Assumptions: an individual, a long-term lease, the ${DEDUCTION} deduction, the ${FIRST_YEAR_NEW_BRACKETS} brackets.`}</p>
        <h3 style={h3}>{`Example 1: rent of ${f.feWhole(EX1_MONTHLY)} a month (${f.feWhole(EX1.gross)} a year)`}</h3>
        <p className="lg-p">{`All taxable income stays in the ${pct(NEW[0].rate)} bracket.`}</p>
        <GuideTable caption="Example 1" head={['Step', 'Result']} min="260px" rows={rows(EX1)} />
        <h3 style={h3}>{`Example 2: rent of ${f.feWhole(EX2_MONTHLY)} a month (${f.feWhole(EX2.gross)} a year)`}</h3>
        <p className="lg-p">{`The first ${f.feWhole(EX2_LOW.width)} is taxed at ${pct(EX2_LOW.rate)} (${f.feWhole(EX2_LOW.tax)}) and the remaining ${f.feWhole(EX2_HIGH.width)} at ${pct(EX2_HIGH.rate)} (${f.feWhole(EX2_HIGH.tax)}).`}</p>
        <GuideTable caption="Example 2" head={['Step', 'Result']} min="260px" rows={rows(EX2)} />
        <h3 style={h3}>{`Example 3: the ${f.feWhole(THRESHOLD)} limit`}</h3>
        <p className="lg-p">{`With taxable income of exactly ${f.feWhole(THRESHOLD)}, the tax is ${f.feWhole(rentalIncomeTax(THRESHOLD, NEW))} and nothing reaches ${TOP}. Above that, here is gross rent of ${f.feWhole(EX3_GROSS)} with and without the ${DEDUCTION} deduction:`}</p>
        <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ '--tbl-min': '320px' } as CSSProperties}>
              <caption>Example 3</caption>
              <thead><tr><th scope="col">Step</th><th scope="col" className="num">With the {DEDUCTION}</th><th scope="col" className="num">Without it</th></tr></thead>
              <tbody>
                {rows(EX3).map(([k, v], i) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td className="num" data-label={`With the ${DEDUCTION}`}>{v}</td>
                    <td className="num" data-label="Without it">{rows(EX3_CASH)[i][1]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>{`Difference: ${f.feWhole(EX3_CASH.tax - EX3.tax)}. The “Without it” column shows the tax when a whole year’s rent is collected in cash, as from ${FIRST_YEAR_BANK_RECEIPT + 1}; in ${FIRST_YEAR_BANK_RECEIPT} the penalty covers only rent collected from 1 ${MONTHS[FIRST_MONTH_BANK_RECEIPT - 1]}. For ${FIRST_YEAR_BANK_RECEIPT - 1} income, the column with the deduction applies.`}</p>
      </>,
    },
  ];
  return (
    <GuideShellEn share="en-guide-rental-income-tax" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC} about="Tax on rental income in Greece"
      intro={<>
        <p className="lg-p">For a property let in Greece, rental income is not taxed with salary or pension. Greece’s rental income tax has its own progressive brackets, from the first euro.</p>
        <p className="lg-p">{`For income earned in tax year ${FIRST_YEAR_NEW_BRACKETS} (declared in ${FIRST_YEAR_NEW_BRACKETS + 1}), the reformed brackets of Article 8 of Law 5246/2025 apply. Rental income is declared on form E2, the schedule of property income inside the Greek income tax return (form E1), filed on myAADE, the AADE online portal.`}</p>
        <p className="lg-p">This guide gives you a rough figure before you talk to your accountant. For short-term lets, see <Link href="/en/guides/airbnb-tax-greece-2026" className="lp-link" style={LINK}>Airbnb tax in Greece</Link>.</p>
      </>}
      sections={sections}
      sources={[
        <>{`Rental income brackets ${FIRST_YEAR_NEW_BRACKETS} (${SCALE}): Article 8 of `}<a href={LAW_5246_PDF} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>Law 5246/2025 (Government Gazette A 198/11.11.2025)</a>{', in force under Article 47(3).'}</>,
        `Standard deduction ${DEDUCTION}: Article 39(3)(a) of Law 4172/2013 (Income Tax Code).`,
        <>{'Three-year exemption: Article 72(91) of the Income Tax Code, as set by Article 13(2) of '}<a href={SRC.law5355.url} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>Law 5355/2026 (Government Gazette A 188/13.11.2026)</a>{'. Unpaid rent and form E2: '}<a href={SRC.a1062.url} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>AADE Decision A.1062/2026 (Government Gazette B 1280/09.03.2026)</a>{'.'}</>,
        <>{'Collecting rent through a bank: Article 210 of '}<a href={LAW_5222_PDF} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>Law 5222/2025 (Government Gazette A 134/28.07.2025)</a>{`, which adds paragraph 5 to Article 39 of the Income Tax Code. The start was set for ${FIRST_START} by Article 129(1) of Law 5264/2025 (Government Gazette A 239/19.12.2025), then moved to ${FIRST_DELAY} by Article 48 of Law 5294/2026 (Government Gazette A 58/08.04.2026) and to ${BANK_FROM} by AADE Decision A.1187/2026 (Government Gazette B 5590/17.09.2026).`}</>,
        <>{'Declaration of use in MIDA: Article 128(4) and (5) of '}<a href={SRC.law5313.url} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>Law 5313/2026 (Government Gazette A 102/25.06.2026)</a>.</>,
      ]}
      faq={FAQ} faqTitle="What people ask about rental income tax"
      cta={{ title: 'Rental income tax for a specific rent', href: '/en/rental-income-tax-calculator', action: 'Calculate the tax',
        body: <>Enter the rent and the months. The calculation runs on the device. ENFIA is worked out separately, in the <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link>. The <Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>net yield calculator</Link> shows the two together as a share of the property’s value. Where the rent goes on the return is in the <Link href="/en/form-e2-guide" className="lp-link" style={LINK}>form E2 tool</Link>.</> }} />
  );
}
