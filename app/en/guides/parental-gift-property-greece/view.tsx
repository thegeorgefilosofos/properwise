import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import {
  PARENTAL_A, CASH_GIFT_RATES, FIRST_HOME, DISABILITY_REDUCTION, GIFT_DECL, TAX_PAYMENT, INHERITANCE_SCALES,
  USUFRUCT_SHARES, usufructPct, parentalGiftTax, scaleTax, cashGiftTax, firstHomeExemption, type TaxCategory,
} from '@/lib/guides/inheritanceGift';
import {
  notaryFee, cadastreFee, NOTARY_FEE_FIXED, NOTARY_FEE_BANDS, NOTARY_FEK, CADASTRE_FEK,
  CADASTRE_GIFT_RATE, CADASTRE_BOOK_RATE, CADASTRE_GIFT_FIXED,
} from '@/lib/accounting/transfer';
import { E9, OBJECTIVE } from '@/lib/guides/propertyRegister';
import { SOURCES, kfpPage } from '@/lib/guides/sources';
import { gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Γονική παροχή ακινήτου» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Συντελεστές, αφορολόγητο, κλίμακες, απαλλαγή, επικαρπία και προθεσμίες από το
// lib/guides/inheritanceGift.ts, η αμοιβή του συμβολαιογράφου και τα τέλη του
// Κτηματολογίου από το lib/accounting/transfer.ts, όπως στον ελληνικό οδηγό
// (ίδια παραδείγματα, ίδιες συναρτήσεις). Οι κατηγορίες συγγένειας είναι χάρτης
// πάνω στο `TaxCategory`: νέα κατηγορία χωρίς αγγλικό κείμενο δεν περνά τον
// έλεγχο τύπων. Με το χέρι μένουν μόνο οι αριθμοί άρθρων και αποφάσεων που
// γράφει με το χέρι και ο ελληνικός.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/parental-gift-property-greece';
const EL = '/odigos/goniki-paroxi-akinitou';
const f = fmtFor('en');
const pct = (r: number) => f.fpRate(r * 100);

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const OUT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;

const EXEMPT = f.feWhole(PARENTAL_A.taxFree);
const RATE = pct(PARENTAL_A.rate);

/** The relatives of each category (Article 78), written to sit inside a sentence. */
const MEMBERS: Record<TaxCategory, string> = {
  A: 'spouse or partner under a cohabitation agreement, children, grandchildren and parents',
  B: 'great-grandchildren and further descendants, grandparents, brothers and sisters, nephews and nieces, uncles and aunts, stepfather and stepmother, the spouse’s children from a previous marriage, sons-in-law and daughters-in-law, father-in-law and mother-in-law',
  C: 'any other relative, or a person who is not related',
};

/** Three parental gifts in Category A, from the engine: the same as in the Greek guide. */
const EXAMPLES = [
  { label: 'Apartment, first gift', value: 250000, prior: 0 },
  { label: 'Apartment building, first gift', value: 900000, prior: 0 },
  { label: 'Second gift, after an earlier gift of', value: 200000, prior: 700000 },
].map(e => ({ ...e, tax: parentalGiftTax({ value: e.value, prior: e.prior }) }));

/** The Category B and C scales for property (Articles 79 and 98). */
function scaleRows(c: TaxCategory) {
  let from = 0;
  return INHERITANCE_SCALES[c].map(b => {
    const label = b.width === Infinity ? `over ${f.feWhole(from)}` : `${f.feWhole(from)} to ${f.feWhole(from + b.width)}`;
    from += b.width === Infinity ? 0 : b.width;
    return [label, pct(b.rate)] as const;
  });
}

/** The property of the costs example. */
const COST_EX = 150_000;
const HOME_MARRIED_2 = firstHomeExemption({ kind: 'home', married: true, children: 2 });
const perThousand = (rate: number) => f.feWhole(rate * 1000);

const H1 = 'Gifting property to your children in Greece';
const DESC = `A parental gift to a child in Greece is taxed at ${RATE} only above ${EXEMPT} from the same parent. First-home exemption, gifts to grandchildren and the steps.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-parental-gift') });
}

const FAQ: EnFaq[] = [
  {
    q: 'Do I pay tax on a parental gift of an apartment?',
    a: `No, if its value plus everything the same parent has already given you is not more than ${EXEMPT}. For an apartment worth ${f.feWhole(EXAMPLES[0].value)} with no earlier gifts, the tax is ${f.fe(EXAMPLES[0].tax)}. Above ${EXEMPT} you pay ${RATE} on the difference only. The tax return is filed even if no tax is due (Articles 98 and 100 of Law 5219/2025).`,
  },
  {
    q: 'Does the exempt amount start again with each gift?',
    a: 'No. It counts once for all gifts from the same parent to the same child. Earlier gifts are added to the new one, for as long as AADE, the Greek tax authority, still has the right to tax them. The tax that corresponded to them is deducted, so you don’t pay twice (Articles 91 and 98). The child has a separate exempt amount from the other parent.',
  },
  {
    q: 'Is it the same for a gift from a grandparent to a grandchild?',
    a: `Yes. Grandchildren, a spouse and parents follow the same rule as children: ${RATE} only above ${EXEMPT} (Articles 78 and 98).`,
  },
  {
    q: 'Does a parental gift count later, in the inheritance?',
    a: 'For tax, no: it is not added to the inheritance (Article 98(1) of Law 5219/2025). In the division between brothers and sisters, it may. Without a will, the gift counts towards the share of the child who received it, unless the parent specified otherwise. Brothers and sisters may also ask for it to be counted if they are losing their forced share, the share the law secures for them. They have three years from the death to do so. Ask a notary before you sign (Civil Code, Articles 1827, 1830, 1886 and 1890, as in force from 16 September 2026).',
  },
  {
    q: 'How long is the tax return valid before the deed?',
    a: `Up to ${GIFT_DECL.contractWithinMonths}\u00a0months. After that, the deed can be signed only if the area has objective values (values set by the state) and they have not changed in the meantime (Article 100(6)).`,
  },
  {
    q: 'Can I sell the property if I have not settled the tax on the gift?',
    a: 'Yes, since April 2026. The return for the gift is filed together with the transfer tax return. The notary withholds from the price the amount set by law and pays it to AADE. The same applies to property from a donation or an inheritance (Article 103(1a) of Law 5219/2025, added by Article 17 of Law 5293/2026).',
  },
  {
    q: 'Do I have to keep the property for five years?',
    a: `Only if you received the first-home exemption. If you sell before ${FIRST_HOME.holdYears}\u00a0years have passed, you first pay the tax you were spared (Article 76, Section E, with Article 96).`,
  },
];

const QUICK = `A parental gift to a child is taxed at ${RATE} only on the value above ${EXEMPT}. The exempt amount counts once, for all gifts from the same parent to the same child. `
  + 'The same rule applies to a spouse, grandchildren and parents. A tax return is filed before the deed, even when no tax is due (Law 5219/2025).';

export default function Page() {
  const sections = [
    {
      id: 'definition', over: '1. Definition', title: 'What is a parental gift?',
      body: <>
        <p className="lg-p">A parental gift (goniki parochi) is what a parent gives their child during the parent’s lifetime, to help the child become independent, start a family or begin a profession (Article 88, Section B, of Law 5219/2025 and Article 1509 of the Civil Code). It can be a home, a building plot or money. A donation is similar, but it can be made to anyone, not only to a child.</p>
        <p className="lg-p">{'The tax is worked out on the objective value: the value the state sets from the location, the floor space and the age of the property (Article 4). The guide '}<Link href="/en/guides/greek-zone-price-objective-value" className="lp-link" style={LINK}>Zone price and objective value in Greece</Link>{' shows how to find it.'}</p>
      </>,
    },
    {
      id: 'tax', over: '2. Tax', title: 'How much is the tax?',
      body: <>
        <p className="lg-p">{`Zero up to ${EXEMPT}, and ${RATE} on the difference above that amount. The exempt amount counts once for all gifts from the same parent to the same child. The rule covers the closest relatives, which the law calls “Category A”: ${MEMBERS.A} (Articles 78 and 98(1)).`}</p>
        <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table" style={{ '--tbl-min': '320px' } as CSSProperties}>
              <caption>Tax on a parental gift to a child</caption>
              <thead><tr><th scope="col">Case</th><th scope="col" className="num">Value</th><th scope="col" className="num">Tax</th></tr></thead>
              <tbody>
                {EXAMPLES.map(e => (
                  <tr key={e.label}>
                    <th scope="row">{e.prior ? `${e.label} ${f.feWhole(e.prior)}` : e.label}</th>
                    <td className="num">{f.feWhole(e.value)}</td><td className="num">{f.fe(e.tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>{`For more distant relatives and for people who are not related, the tax is higher. Category B covers: ${MEMBERS.B}. Category C covers: ${MEMBERS.C}. Each has its own scale (Articles 79 and 98(1)):`}</p>
        {(['B', 'C'] as const).map(c => (
          <div key={c} className="po-table-box gd-table" style={{ marginTop: 14 }}>
            <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
              <table className="po-table po-stack" style={{ '--tbl-min': '280px' } as CSSProperties}>
                <caption>{`Category ${c} scale`}</caption>
                <thead><tr><th scope="col">Band of value</th><th scope="col" className="num">Rate</th></tr></thead>
                <tbody>{scaleRows(c).map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td className="num">{b}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        ))}
        <p className="lg-p" style={{ marginTop: 16 }}>{`Example: donating an apartment worth ${f.feWhole(300000)} to a nephew or niece carries tax of ${f.fe(scaleTax('B', 300000))}. For a child, the tax on the same apartment is ${f.fe(parentalGiftTax({ value: 300000 }))}.`}</p>
      </>,
    },
    {
      id: 'first-home', over: '3. First home', title: 'Is there a first-home exemption?',
      body: <>
        <p className="lg-p">{`Yes, but a child needs it only when the gifts are above ${EXEMPT}: below that, the tax is already zero. The child must receive the whole home or building plot. The child must not already have a home that covers their needs in a settlement of more than ${f.fn(FIRST_HOME.settlementAbove)} residents (Articles 96 and 76).`}</p>
        <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table" style={{ '--tbl-min': '320px' } as CSSProperties}>
              <caption>Exempt amount for a first home received as a parental gift</caption>
              <thead><tr><th scope="col">Who receives it</th><th scope="col" className="num">Home</th><th scope="col" className="num">Building plot</th></tr></thead>
              <tbody>
                <tr><th scope="row">Unmarried adult</th><td className="num">{f.feWhole(FIRST_HOME.home.unmarried)}</td><td className="num">{f.feWhole(FIRST_HOME.plot.unmarried)}</td></tr>
                <tr><th scope="row">Married, divorced, widowed or a parent with custody</th><td className="num">{f.feWhole(FIRST_HOME.home.married)}</td><td className="num">{f.feWhole(FIRST_HOME.plot.married)}</td></tr>
                <tr><th scope="row">For each of the first two children</th><td className="num">{`+${f.feWhole(FIRST_HOME.home.firstTwoChildren)}`}</td><td className="num">{`+${f.feWhole(FIRST_HOME.plot.firstTwoChildren)}`}</td></tr>
                <tr><th scope="row">From the third child, for each</th><td className="num">{`+${f.feWhole(FIRST_HOME.home.thirdOnward)}`}</td><td className="num">{`+${f.feWhole(FIRST_HOME.plot.thirdOnward)}`}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>{`For a couple with two children, a home is exempt up to ${f.feWhole(HOME_MARRIED_2)}. The amount includes one parking space and one storage room of up to ${FIRST_HOME.annexSqm}\u00a0m² each, in the same building. If the property belongs to both parents, the exemption is given when the child acquires it at the same time, with the same deed.`}</p>
        <p className="lg-p">{`Housing needs count as covered with ${FIRST_HOME.needs.base}\u00a0m² (${FIRST_HOME.needs.disabled}\u00a0m² with a disability of at least ${f.fpRate(DISABILITY_REDUCTION.minPct)}), plus ${FIRST_HOME.needs.firstTwoChildren}\u00a0m² for each of the first two children and ${FIRST_HOME.needs.thirdOnward}\u00a0m² for each further child. The property stays in the child’s ownership for at least ${FIRST_HOME.holdYears}\u00a0years.`}</p>
      </>,
    },
    {
      id: 'steps', over: '4. Procedure', title: 'What are the steps up to the deed?',
      body: <>
        <ol className="lg-ul">
          <li><strong style={STRONG}>The parent’s form E9.</strong>{' The parent checks that the property is correct on form E9, the statement of their properties held by AADE, the Greek tax authority (Article 2(11)). If there is a mistake, the guide '}<Link href="/en/guides/correct-form-e9" className="lp-link" style={LINK}>Correcting form E9</Link>{' shows what to do.'}</li>
          <li><strong style={STRONG}>Tax return.</strong>{' It is filed before the deed, even if no tax is due. The notary, the public official who drafts property deeds in Greece, completes it with the details the parent and the child provide (Articles 99(3) and 100(1)).'}</li>
          <li><strong style={STRONG}>Value.</strong>{` Where the objective value system does not apply, AADE makes a provisional assessment of the value within ${OBJECTIVE.provisionalWorkdays}\u00a0working days (Article 3(2)(a)).`}</li>
          <li><strong style={STRONG}>Payment.</strong>{` The tax, if any, is paid in ${TAX_PAYMENT.instalments} installments, one every two months, of at least ${f.feWhole(TAX_PAYMENT.minInstalment)} each, or in one payment with a ${pct(TAX_PAYMENT.lumpSumDiscount)} discount by the first installment (Article 87 with Article 101(2)). If the child is a minor, the number of installments doubles to ${TAX_PAYMENT.instalments * 2}.`}</li>
          <li><strong style={STRONG}>Deed.</strong>{` It is signed within ${GIFT_DECL.contractWithinMonths}\u00a0months of the return (Article 100(6)).`}</li>
          <li><strong style={STRONG}>Form E9 after the deed.</strong>{` The notary files the change on form E9 within ${E9.notaryDays}\u00a0days, unless you declare that you will do it yourself (Article 2(6)).`}</li>
        </ol>
      </>,
    },
    {
      id: 'costs', over: '5. Costs', title: 'What do you pay when the tax is zero?',
      body: <>
        <p className="lg-p">{`Even when the tax is zero, you pay the notary and the Hellenic Cadastre, the national land registry. The notary charges a fixed ${f.fe(NOTARY_FEE_FIXED)} and a percentage that starts at ${pct(NOTARY_FEE_BANDS[0].rate)} and gets smaller as the value rises, plus VAT. The registration fee is ${perThousand(CADASTRE_GIFT_RATE + CADASTRE_BOOK_RATE)} per ${f.feWhole(1000)} of value where the Cadastre operates, otherwise ${perThousand(CADASTRE_GIFT_RATE)} per ${f.feWhole(1000)}. A fixed ${f.fe(CADASTRE_GIFT_FIXED)} is added.`}</p>
        <p className="lg-p">{`For a property worth ${f.feWhole(COST_EX)}, that is ${f.fe(notaryFee(COST_EX))} plus VAT for the notary and ${f.fe(cadastreFee(COST_EX, { gift: true }))} for the Cadastre. Extra pages, copies and the engineer’s certificates are charged separately: ask for a quote before you start.`}</p>
        <p className="lg-p">{'The notary will also ask for an ENFIA certificate, which covers the annual property tax. For a parental gift or a donation, unlike a sale, you must have no overdue ENFIA on the property you are giving. For your other properties, ENFIA must be paid or in a payment arrangement (Article 60(1) of Law 5104/2024). How to get the certificate is in the guide '}<Link href="/en/guides/enfia-payment-instalments-certificate" className="lp-link" style={LINK}>ENFIA payment and certificate</Link>{'.'}</p>
      </>,
    },
    {
      id: 'usufruct', over: '6. Usufruct', title: 'Can a parent give the home and go on living there?',
      body: <>
        <p className="lg-p">Yes. The parent gives the home and keeps the right to live in it or let it for life. This right is called usufruct (epikarpia). What the child receives is called bare ownership (psili kyriotita): it becomes full ownership when the usufruct ends. The value of the usufruct depends on the parent’s age:</p>
        <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table" style={{ '--tbl-min': '300px' } as CSSProperties}>
              <caption>The parent’s and the child’s share, by the parent’s age</caption>
              <thead><tr><th scope="col">Parent’s age</th><th scope="col" className="num">Usufruct</th><th scope="col" className="num">Bare ownership</th></tr></thead>
              <tbody>{USUFRUCT_SHARES.filter(s => s.over >= 40).map(s => (
                <tr key={s.over}><th scope="row">{`over ${s.over}`}</th><td className="num">{f.fpRate(s.pct)}</td><td className="num">{f.fpRate(100 - s.pct)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>{`ENFIA is split in the same percentages: a parent aged 65 with usufruct pays ${f.fpRate(usufructPct(65))} and the child ${f.fpRate(100 - usufructPct(65))} (Articles 9(4), 65 and 66 of Law 5219/2025).`}</p>
      </>,
    },
    {
      id: 'money', over: '7. Money', title: 'What applies to a parental gift of money?',
      body: <>
        <p className="lg-p">{`Send it by bank transfer. Money to a child, spouse, grandchild or parent then follows the same rule as property: ${RATE} only above ${EXEMPT}, within the same exempt amount. If you give cash, tax starts from the first euro: ${pct(CASH_GIFT_RATES.A)} for the same relatives, ${pct(CASH_GIFT_RATES.B)} in Category B and ${pct(CASH_GIFT_RATES.C)} in Category C (Article 98(1) and (2)). Example: ${f.feWhole(10000)} in cash to your child carries tax of ${f.fe(cashGiftTax({ category: 'A', amount: 10000 }))}, and by bank transfer ${f.fe(parentalGiftTax({ value: 10000 }))}.`}</p>
        <p className="lg-p">{`A tax return is needed here too. As there is no deed, it is filed within ${GIFT_DECL.noContractMonths}\u00a0months of the day the money was given (Article 100(2)).`}</p>
      </>,
    },
  ];
  return (
    <GuideShellEn early={false} share="en-guide-parental-gift" quick={QUICK} el={EL} path={PATH} h1={H1} description={DESC}
      about="Tax on parental gifts and donations of property in Greece (Articles 88 to 101 of Law 5219/2025)"
      glance={[
        { k: 'Exempt amount for a child', v: `up to ${EXEMPT}, once` },
        { k: 'Tax above it', v: RATE },
        { k: 'Tax return', v: 'before the deed' },
        { k: 'Costs even at zero tax', v: 'notary, Cadastre' },
        { k: 'Return valid for', v: `${GIFT_DECL.contractWithinMonths}\u00a0months` },
      ]}
      intro={<p className="lg-p">{'This guide explains the tax with examples in euros, the first-home exemption, the costs that remain even when there is no tax, usufruct and the steps up to the deed. What applies after a death is in the guide '}<Link href="/en/guides/inheriting-property-in-greece" className="lp-link" style={LINK}>Inheriting property in Greece</Link>{'.'}</p>}
      sections={sections}
      sources={[
        <>{'Tax on donations and parental gifts: Articles 88 to 101 of the Property Tax Code, '}<a href={kfpPage(3269)} {...OUT}>{`${lawEn(SOURCES.kfp.cite)} (${gazetteEn(SOURCES.kfp.cite.slice(0, -1))})`}</a>{'. Category B and C scales: Article 79, p. 3263. Categories of relatives: Article 78.'}</>,
        'First-home exemption: Article 96, on the terms of Article 76 (pp. 3260–3262). Payment in installments: Article 87, which also applies to gifts under Article 101(2).',
        <>{'Sale of property from a parental gift with an amount withheld from the price: Article 17 of '}<a href={SOURCES.law5293.url} {...OUT}>{`${lawEn(SOURCES.law5293.cite)} (${gazetteEn(SOURCES.law5293.cite.slice(0, -1))})`}</a>{'.'}</>,
        'Updating form E9 before the return, and filing by the notary: Article 2(6) and (11). Value: Articles 3 and 4.',
        <>{'Notary fees: Joint Ministerial Decision 111376/2011, '}<a href={NOTARY_FEK} {...OUT}>Government Gazette B 13/11.01.2012</a>{', as amended by Decision 72386/2015 (Government Gazette B 2170/09.10.2015). Cadastre fees: Joint Ministerial Decision 2/2026, Article 3, '}<a href={CADASTRE_FEK} {...OUT}>Government Gazette B 64/13.01.2026</a>{'.'}</>,
        'Forced share and bringing gifts into account: Civil Code, Articles 1827, 1830, 1886 and 1890, as written by Law 5303/2026 (Government Gazette A 81/22.05.2026). ENFIA certificate: Article 60 of Law 5104/2024 (Government Gazette A 58/2024). Usufruct: Articles 9(4), 65 and 66 of Law 5219/2025.',
      ]}
      faq={FAQ} faqTitle="What people ask about parental gifts"
      cta={{ title: 'ENFIA on the property that passes to the child', href: '/en/enfia-calculator', action: 'Estimate ENFIA',
        body: 'ENFIA, the annual property tax, falls on whoever owns the property on 1 January of each year (Article 8 of Law 5219/2025). With the zone price, floor area, age and floor, the calculator shows the annual amount.' }} />
  );
}
