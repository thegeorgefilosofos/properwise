import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import {
  INHERITANCE_SCALES, FIRST_HOME, INHERITANCE_DEADLINES, RENUNCIATION, TAX_PAYMENT, DISABILITY_REDUCTION,
  NEW_SUCCESSION_LAW_FROM, SUCCESSION_ARTICLES, inheritanceTax, firstHomeExemption, type TaxCategory,
} from '@/lib/guides/inheritanceGift';
import { E9 } from '@/lib/guides/propertyRegister';
import { SOURCES, kfpPage } from '@/lib/guides/sources';
import { longDateEn, monthNameEn } from '@/lib/i18n/en/dates';
import { gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Κληρονομιά ακινήτου» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Κλίμακες, απαλλαγές, προθεσμίες, δόσεις και άρθρα του Αστικού Κώδικα από το
// lib/guides/inheritanceGift.ts, το Ε9 από το lib/guides/propertyRegister.ts, οι
// παραπομπές από το lib/guides/sources.ts, όπως στον ελληνικό οδηγό (ίδια
// παραδείγματα). Οι κατηγορίες συγγένειας είναι χάρτης πάνω στο `TaxCategory`:
// νέα κατηγορία χωρίς αγγλικό κείμενο δεν περνά τον έλεγχο τύπων. Με το χέρι
// μένουν μόνο όσα γράφει με το χέρι και ο ελληνικός (αριθμοί άρθρων, η
// τελευταία ημέρα του παλαιού δικαίου).
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/inheriting-property-in-greece';
const EL = '/odigos/klironomia-akinitou';
const f = fmtFor('en');
const pct = (r: number) => f.fpRate(r * 100);
const months = (n: number) => (n === 12 ? 'one year' : `${n}\u00a0months`);

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const OUT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;

const EXEMPT = f.feWhole(INHERITANCE_SCALES.A[0].width);
const E9_BY = `${E9.changeBy.day} ${monthNameEn(E9.changeBy.month)}`;
const RENOUNCE = months(RENUNCIATION.months);
const RENOUNCE_ABROAD = months(RENUNCIATION.abroadMonths);
const RETURN = months(INHERITANCE_DEADLINES.domesticMonths);
const RETURN_ABROAD = months(INHERITANCE_DEADLINES.abroadMonths);
// Civil Code articles: the current ones (deaths from 16/09/2026) and the former ones.
const CC = SUCCESSION_ARTICLES.current;
const OLD = SUCCESSION_ARTICLES.former;
const NEW_FROM = longDateEn(NEW_SUCCESSION_LAW_FROM);
const OLD_UNTIL = '15 September 2026';

/** The relatives of each category (Article 78). */
const MEMBERS: Record<TaxCategory, string> = {
  A: 'Spouse or partner under a cohabitation agreement, children, grandchildren and parents',
  B: 'Great-grandchildren and further descendants, grandparents, brothers and sisters, nephews and nieces, uncles and aunts, stepfather and stepmother, the spouse’s children from a previous marriage, sons-in-law and daughters-in-law, father-in-law and mother-in-law',
  C: 'Any other relative, or a person who is not related',
};
const CATEGORIES = Object.keys(MEMBERS) as TaxCategory[];

/** The rows of one scale of Article 79. */
function scaleRows(c: TaxCategory) {
  let from = 0;
  return INHERITANCE_SCALES[c].map(b => {
    const label = b.width === Infinity ? `over ${f.feWhole(from)}` : `${f.feWhole(from)} to ${f.feWhole(from + b.width)}`;
    if (b.width !== Infinity) from += b.width;
    return [label, pct(b.rate)] as const;
  });
}

// The example: one unmarried child, a share with an apartment and other assets.
const EX = { share: 400000, home: 180000 } as const;
const EX_HOME_LIMIT = firstHomeExemption({ kind: 'home', married: false, children: 0 });
const EX_EXEMPT = Math.min(EX.home, EX_HOME_LIMIT);
const EX_TAX_NO = inheritanceTax({ category: 'A', taxable: EX.share });
const EX_TAX_YES = inheritanceTax({ category: 'A', taxable: EX.share - EX_EXEMPT });
const EX_B = { share: 100000 } as const;
const EX_B_TAX = inheritanceTax({ category: 'B', taxable: EX_B.share });

const H1 = 'Inheriting property in Greece: tax, acceptance and deadlines';
const DESC = `Greek inheritance tax by family relationship, ${EXEMPT} exempt for a spouse and children, the first-home exemption, renouncing in ${RENOUNCE} and the deadlines.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-inheritance') });
}

const A_RATES = INHERITANCE_SCALES.A.slice(1).map(b => pct(b.rate));
const A_RATES_TEXT = `${A_RATES.slice(0, -1).join(', ')} and ${A_RATES[A_RATES.length - 1]}`;

const FAQ: EnFaq[] = [
  {
    q: 'How much is inheritance tax for children and a spouse?',
    a: `They are in Category A. The first ${EXEMPT} of each heir’s share is not taxed, and the rest is taxed in bands at ${A_RATES_TEXT} (Article 79 of Law 5219/2025).`,
  },
  {
    q: 'What happens if I do nothing?',
    a: `You acquire the inheritance automatically on the death. If the deadline to renounce passes, you are treated as having accepted it (Civil Code, Articles ${CC.acquisition} and ${CC.lapse}). For the property to pass into your name, though, the acceptance must be registered (Civil Code, Articles 1193 and 1198).`,
  },
  {
    q: 'Am I liable for the debts of the inheritance with my own property?',
    a: `For deaths from ${NEW_FROM}, no: the debts are paid out of the inheritance itself (Civil Code, Article ${CC.liability}). You are also liable with your own property if you declare that you will dispose of the inheritance freely, or if you sell part of it without the court’s permission before the liquidation (Civil Code, Article ${CC.disposal}). For earlier deaths, heirs are also liable with their own property, unless they accepted with the benefit of inventory (Civil Code, Articles 1901 and 1902, as they then stood).`,
  },
  {
    q: 'How do I renounce an inheritance with debts?',
    a: `With a declaration to the clerk of the court of the succession, within ${RENOUNCE} of learning that you inherit and on what basis. The deadline is ${RENOUNCE_ABROAD} if the deceased’s last residence was abroad, or if you were living abroad when the period began. Renouncing is void if you have already accepted, expressly or by your conduct (Civil Code, Articles ${CC.deadline} to ${CC.voidAfterAcceptance}).`,
  },
  {
    q: 'Can I pay the tax in installments?',
    a: `Yes, in ${TAX_PAYMENT.instalments} equal installments, one every two months. Each is at least ${f.feWhole(TAX_PAYMENT.minInstalment)}, except the last. For a minor, the number of installments doubles. If you pay in full by the first installment, the discount is ${pct(TAX_PAYMENT.lumpSumDiscount)} (Article 87(1) to (3)).`,
  },
  {
    q: 'Can I sell the property before I have paid off the tax?',
    a: `As far as tax goes, yes. For a sale the notary refers to the inheritance tax return in the deed (Article 106(1)). If there is no certificate from AADE, the Greek tax authority, the return is filed together with the transfer tax return, and the notary withholds from the price the amount set by law (Article 103(1a), since April 2026). For a donation or a parental gift, all the tax on that property is paid first (Article 87(6)). For deaths from ${NEW_FROM}, the limit in the Civil Code applies as well: whoever disposes of the property before the liquidation, without the court’s permission, is also liable for the debts of the inheritance with their own property (Civil Code, Article ${CC.disposal}).`,
  },
  {
    q: 'When do I declare the property on form E9?',
    a: `By ${E9_BY} of the following year. If the deadline to renounce has not ended by then, by the last working day of the month after it ends (Article 2(8)).`,
  },
];

const QUICK = `You inherit automatically on a death and can renounce within ${RENOUNCE}, or ${RENOUNCE_ABROAD} if residence abroad is involved. `
  + `For deaths from ${NEW_FROM}, you don’t answer for debts with your own property, with few exceptions. `
  + `The tax return is due within ${RETURN}, or ${RETURN_ABROAD} in cases abroad. A spouse and children each have ${EXEMPT} exempt.`;

export default function Page() {
  const sections = [
    {
      id: 'acceptance', over: '1. Acceptance', title: 'How do you accept or renounce an inheritance, with or without a will?',
      body: <>
        <p className="lg-p">{`An heir acquires the inheritance automatically, as soon as they are called to inherit (Civil Code, Article ${CC.acquisition}). No application is needed to become an heir. You only need to act if you don’t want it.`}</p>
        <p className="lg-p">{`The articles quoted here are those of the Greek Civil Code as it applies to deaths from ${NEW_FROM}, after Law 5303/2026. For earlier deaths, the same rules on accepting and renouncing are in Articles ${OLD.acquisition} to ${OLD.lapse}. What differs is liability for debts, explained in the next section.`}</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>Renouncing (apopoiisi).</strong>{` The deadline is ${RENOUNCE} from when the heir learned that they inherit and on what basis (with or without a will). Under a will, the period does not begin before the will is published, which in Greece means opened and recorded officially. The deadline becomes ${RENOUNCE_ABROAD} if the deceased’s last residence was abroad, or if the heir was living abroad when the period began (Civil Code, Article ${CC.deadline}). You renounce with a declaration to the clerk of the court of the succession, the court responsible for the inheritance (Civil Code, Article ${CC.declaration}).`}</li>
          <li><strong style={STRONG}>Accepting (apodochi).</strong>{` If the deadline passes and the heir has not renounced, the inheritance is treated as accepted (Civil Code, Article ${CC.lapse}). Anyone who has already accepted, expressly or by their conduct, can no longer renounce (Civil Code, Article ${CC.voidAfterAcceptance}).`}</li>
          <li><strong style={STRONG}>Registering.</strong>{' For property, the acceptance is entered in the public property records. Without registration, ownership does not pass. Once registered, ownership is treated as having passed on the day of the death (Civil Code, Articles 1193, 1198 and 1199).'}</li>
        </ul>
        <p className="lg-p" style={{ marginTop: 16 }}>A copy of the inheritance tax return is attached to the deed of acceptance (Article 106(2) of Law 5219/2025). The return is completed by the notary who draws up the deed, with the details the heirs provide (Article 84(9)). In Greece a notary is a public official who drafts and keeps property deeds.</p>
        <p className="lg-p">{'The notary can issue the ENFIA certificate (proof about the annual property tax) for the acceptance digitally, with the heir’s authorization. It is covered in the section on the '}<Link href="/en/guides/enfia-payment-instalments-certificate#certificate" className="lp-link" style={LINK}>ENFIA certificate</Link>.</p>
      </>,
    },
    {
      id: 'debts', over: '2. Debts', title: 'Is an heir liable for the debts of the inheritance?',
      body: <>
        <p className="lg-p">{`For deaths from ${NEW_FROM}, heirs are not liable with their own property for the obligations of the inheritance (Civil Code, Article ${CC.liability}). The debts of the deceased are paid out of what they left. An heir is also liable with their own property in these cases:`}</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>Declaring free management.</strong>{` If they declare to the clerk of the court of the succession that they will manage the inheritance and dispose of it freely (Civil Code, Article ${CC.liability}).`}</li>
          <li><strong style={STRONG}>Disposing without permission.</strong>{` If, without that declaration, they dispose of assets of the inheritance without the court’s permission, before the decision that orders its liquidation (the process that settles its debts). The disposal is also void towards the creditors of the inheritance, if it prevents them from being paid (Civil Code, Article ${CC.disposal}).`}</li>
          <li><strong style={STRONG}>Loss of value.</strong>{` If the value of the inheritance fell through their own fault (Civil Code, Article ${CC.disposal}).`}</li>
          <li><strong style={STRONG}>Order of payment.</strong>{` If they paid out legacies before the creditors of the deceased and the holders of a forced share (the share the law secures for the closest family) were satisfied. The liability is towards the creditors who were left out (Civil Code, Article ${CC.disposal}).`}</li>
        </ul>
        <p className="lg-p" style={{ marginTop: 16 }}>{`The court gives permission for a serious reason that concerns the life or health of the heir, or of the heir’s spouse, parents or children. Without permission, the heir keeps the benefits the inheritance yields, and disposes of its capital only to pay its creditors or to maintain its assets (Civil Code, Article ${CC.disposal}). For a property, this means that selling it or giving it away before the liquidation takes either the declaration of free management or the court’s permission.`}</p>
        <p className="lg-p">{`For deaths up to ${OLD_UNTIL} the earlier law applies: heirs are also liable with their own property, unless they declared, within the deadline to renounce, that they accept with the benefit of inventory (Civil Code, Articles 1901 and 1902, as they then stood).`}</p>
      </>,
    },
    {
      id: 'tax', over: '3. Tax', title: 'How much is inheritance tax?',
      body: <>
        <p className="lg-p">The tax is worked out separately on each heir’s share, after deducting debts, charges and legacies and the first-home exemption (Article 77). The scale depends on the heir’s relationship to the deceased (Article 78):</p>
        <ul className="lg-ul">
          {CATEGORIES.map(c => <li key={c}><strong style={STRONG}>{`Category ${c}. `}</strong>{`${MEMBERS[c]}.`}</li>)}
        </ul>
        {CATEGORIES.map(c => (
          <div key={c} className="po-table-box gd-table" style={{ marginTop: 14 }}>
            <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
              <table className="po-table po-stack" style={{ '--tbl-min': '280px' } as CSSProperties}>
                <caption>{`Category ${c} scale`}</caption>
                <thead><tr><th scope="col">Band of the share</th><th scope="col" className="num">Rate</th></tr></thead>
                <tbody>{scaleRows(c).map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td className="num">{b}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        ))}
        <p className="lg-p" style={{ marginTop: 16 }}>{`If the heir has a disability of at least ${f.fpRate(DISABILITY_REDUCTION.minPct)}, the tax is reduced by ${pct(DISABILITY_REDUCTION.cut)} (Article 79(2)). For a nephew or niece (Category B) with a share of ${f.feWhole(EX_B.share)}, the tax is ${f.fe(EX_B_TAX)}.`}</p>
        <p className="lg-p">{'The value of the property is its objective value, the value the state sets for tax, wherever the objective value system applies. The guide '}<Link href="/en/guides/greek-zone-price-objective-value" className="lp-link" style={LINK}>Zone price and objective value in Greece</Link>{' shows how to find it.'}</p>
      </>,
    },
    {
      id: 'first-home', over: '4. First home', title: 'When is a home inherited without tax?',
      body: <>
        <p className="lg-p">{`The spouse (or partner under a cohabitation agreement) and the children of the deceased pay no tax on a home worth up to ${f.feWhole(FIRST_HOME.home.unmarried)} if they are minors or unmarried. The limit is ${f.feWhole(FIRST_HOME.home.married)} if they are married, divorced, widowed or unmarried parents with custody of children. It rises by ${f.feWhole(FIRST_HOME.home.firstTwoChildren)} for each of the first two children and by ${f.feWhole(FIRST_HOME.home.thirdOnward)} for each further child, when the home passes whole and in full ownership. For a building plot the amounts are ${f.feWhole(FIRST_HOME.plot.unmarried)} and ${f.feWhole(FIRST_HOME.plot.married)} (Article 76, Section B).`}</p>
        <p className="lg-p">{`The condition is that the heir, their spouse and their minor children have no other home that covers their needs in a settlement of more than ${f.fn(FIRST_HOME.settlementAbove)} residents. The exemption must be requested expressly in a tax return filed on time and is given once. The property stays with the heir for at least ${FIRST_HOME.holdYears}\u00a0years (Article 76, Sections A, D and E).`}</p>
        <p className="lg-p"><strong style={STRONG}>Example.</strong>{` An unmarried child inherits a share of ${f.feWhole(EX.share)}, including an apartment worth ${f.feWhole(EX.home)}. Without the exemption, the tax is ${f.fe(EX_TAX_NO)}. With it, the apartment is deducted from the share and the tax falls to ${f.fe(EX_TAX_YES)}.`}</p>
      </>,
    },
    {
      id: 'deadlines', over: '5. Deadlines', title: 'What are the deadlines, including from abroad?',
      body: <>
        <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack tbl-fixed" style={{ '--tbl-min': '300px' } as CSSProperties}>
              <caption>The deadlines of an inheritance</caption>
              <colgroup><col style={{ width: '30%' }} /><col /></colgroup>
              <thead><tr><th scope="col">What</th><th scope="col">When</th></tr></thead>
              <tbody>
                <tr><th scope="row">Renouncing</th><td>{`${RENOUNCE} from when the heir learned of it; ${RENOUNCE_ABROAD} if the deceased’s last residence was abroad or the heir was living abroad (Civil Code, Article ${CC.deadline}; for deaths up to ${OLD_UNTIL}, Article ${OLD.deadline})`}</td></tr>
                <tr><th scope="row">Tax return</th><td>{`${RETURN}; ${RETURN_ABROAD} if the death took place abroad or the heir was living abroad (Article 85)`}</td></tr>
                <tr><th scope="row">Form E9</th><td>{`by ${E9_BY} of the following year or, if the deadline to renounce ends later, by the last working day of the month after it ends (Article 2(8))`}</td></tr>
                <tr><th scope="row">First installment</th><td>the last working day of the month after the tax is assessed (Article 87)</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>The period for the tax return starts on the death for those who inherit without a will, and on the publication of the will for those who inherit under one (Article 86(2)).</p>
        <p className="lg-p">{'Form E9 is the list of your properties kept by AADE, the Greek tax authority. The guide '}<Link href="/en/guides/greek-form-e9" className="lp-link" style={LINK}>Form E9: Greece’s property register for tax</Link>{' explains it.'}</p>
      </>,
    },
    {
      id: 'payment', over: '6. Payment', title: 'How is the tax paid?',
      body: <>
        <p className="lg-p">{`The tax is paid in ${TAX_PAYMENT.instalments} equal installments, one every two months, each of at least ${f.feWhole(TAX_PAYMENT.minInstalment)} except the last. For an heir who is a minor, the number of installments doubles. If the tax is paid in full by the first installment, the discount is ${pct(TAX_PAYMENT.lumpSumDiscount)} (Article 87(1) to (3)). In the example of section 4, paying the ${f.fe(EX_TAX_NO)} in one go would cost ${f.fe(EX_TAX_NO * (1 - TAX_PAYMENT.lumpSumDiscount))}.`}</p>
        <p className="lg-p">{`For a property, the installments apply for as long as the heir keeps it. To donate it or pass it on as a parental gift, the heir first pays all the tax that corresponds to it (Article 87(6)). AADE’s certificate for the return and the payment is valid for one year (Article 102). Before a sale or donation of the property, the limit in section 2 on disposing before the liquidation also applies (Civil Code, Article ${CC.disposal}).`}</p>
      </>,
    },
  ];
  return (
    <GuideShellEn early={false} share="en-guide-inheritance" quick={QUICK} el={EL} path={PATH} h1={H1} description={DESC}
      about="Inheritance tax on property in Greece, acceptance, renunciation and liability for debts (Law 5219/2025 and the Civil Code after Law 5303/2026)"
      glance={[
        { k: 'Renouncing', v: `${RENOUNCE}, ${RENOUNCE_ABROAD} if abroad` },
        { k: 'Tax return', v: `${RETURN}, ${RETURN_ABROAD} if abroad` },
        { k: 'Category A exempt amount', v: EXEMPT },
        { k: 'Installments', v: `${TAX_PAYMENT.instalments}, every two months` },
      ]}
      intro={<p className="lg-p">This guide takes the steps in the order they happen: accepting or renouncing, liability for debts, tax by family relationship, the first-home exemption, deadlines and payment. Where the deadline is longer because someone lived abroad, it says so.</p>}
      sections={sections}
      sources={[
        <>{'Inheritance tax: Articles 53 to 87 of the Property Tax Code, '}<a href={kfpPage(3263)} {...OUT}>{`${lawEn(SOURCES.kfp.cite)} (${gazetteEn(SOURCES.kfp.cite.slice(0, -1))})`}</a>{'. Scales: Article 79 (p. 3263). Categories: Article 78. First home: Article 76. Return, deadlines and payment: Articles 84 to 87.'}</>,
        <>{'Certificate and the notary’s duties: Articles 102, 103 and 106. Sale with an amount withheld from the price (Article 103(1a)): Article 17 of '}<a href={SOURCES.law5293.url} {...OUT}>{`${lawEn(SOURCES.law5293.cite)} (${gazetteEn(SOURCES.law5293.cite.slice(0, -1))})`}</a>{'. Form E9 for heirs (Article 2(8)): as written by Article 128 of '}<a href={SOURCES.law5313.url} {...OUT}>{`${lawEn(SOURCES.law5313.cite)} (${gazetteEn(SOURCES.law5313.cite.slice(0, -1))})`}</a>{'.'}</>,
        <>{`Accepting and renouncing (Articles ${CC.acquisition} to ${CC.lapse}), the heir’s liability and disposal before the liquidation (Articles ${CC.liability} and ${CC.disposal}), for deaths from ${NEW_FROM} (Article 41(1)): Civil Code as replaced by `}<a href={SOURCES.law5303.url} {...OUT}>{`${lawEn(SOURCES.law5303.cite)} (${gazetteEn(SOURCES.law5303.cite.slice(0, -1))})`}</a>{', pp. 3226–3227, 3232–3233 and 3262.'}</>,
        <>{`For deaths up to ${OLD_UNTIL}, accepting and renouncing (Articles ${OLD.acquisition} to ${OLD.lapse}) and the heir’s liability (Articles 1901 and 1902). Registration of the acceptance (Articles 1193, 1198 and 1199), which applies to every death: `}<a href={`${SOURCES.civil.url}#page=99`} {...OUT}>{`Civil Code, Presidential Decree 456/1984 (${gazetteEn(SOURCES.civil.cite.slice(0, -1))})`}</a>{'.'}</>,
        'The Property Tax Code was also amended by Laws 5246/2025, 5264/2025, 5354/2026 and 5355/2026. None of them changes Articles 76 to 79 or 84 to 87.',
      ]}
      faq={FAQ} faqTitle="What people ask about inheriting property"
      cta={{ title: 'ENFIA on the property you inherit', href: '/en/enfia-calculator', action: 'Estimate ENFIA',
        body: 'ENFIA, the annual property tax, falls on whoever owns the property on 1 January of each year (Article 8 of Law 5219/2025). With the zone price, floor area, age and floor, the calculator shows the annual amount.' }} />
  );
}
