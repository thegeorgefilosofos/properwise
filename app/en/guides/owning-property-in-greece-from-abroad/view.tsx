import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS } from '@/lib/billing/greekTax';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import { longDateEn } from '@/lib/i18n/en/dates';
import { rentTaxFigures } from '@/lib/tools/rentTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { SOURCES as LAW } from '@/lib/guides/sources';
import { ENFIA_FLAT, E9_FIX } from '../../../odigos/enfiaText';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { ABROAD_GUIDE } from '../../../odigos/exoteriko';
import { upcomingRows, nextOfKind } from '../../../odigos/forologikes-prothesmies-idioktiton/next';
import { RATES, FROM, CALC_QUERY } from '../../../odigos/foros-metavivasis-agorastes-ektos-ee-2027/numbers';
import { ABROAD } from '../../../odigos/akinito-stin-ellada-apo-to-exoteriko/sources';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';
import { AnswerGrid } from '../../../AnswerTable';
import { regulated } from '@/lib/legal/validity';

// ═══════════════════════════════════════════════════════════════════════════
// ΙΔΙΟΚΤΗΤΗΣ ΣΤΟ ΕΞΩΤΕΡΙΚΟ, ΣΤΑ ΑΓΓΛΙΚΑ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η σελίδα-πυλώνας για τη διασπορά και για όσους αγόρασαν με άδεια επενδυτή.
// Μόνο ό,τι μοντελοποιεί ο κώδικας ή διαβάστηκε σε πρωτογενή πηγή: ΕΝΦΙΑ
// (άρθρο 8 ΚΦΠερ), εισόδημα από ακίνητο στην Ελλάδα (άρθρα 3 και 5 ΚΦΕ),
// προθεσμίες από το ημερολόγιο, ο 15% από το ΦΕΚ Α΄ 188/2026. Golden Visa:
// καμία τιμή κατωφλίου (βλ. ../../../odigos/…/sources.ts).
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/owning-property-in-greece-from-abroad';
const f = fmtFor('en');
const pct = (r: number) => f.fpRate(r * 100);
const B = RENTAL_TAX_BRACKETS_2026;
const SCALE = B.map((b, i) => (i === B.length - 1 ? `${pct(b.rate)} above ${f.feWhole(b.from)}` : `${pct(b.rate)} up to ${f.feWhole(b.to)}`)).join(', ');

// THE SEARCHED WORDS IN THE TITLE (27/12/2026): people type “property taxes … non residents”,
// and the old title had neither “taxes” nor “non-residents”.
const H1 = 'Owning property in Greece from abroad: taxes for non-residents';
const DESC = 'See what a non-resident owner pays and files in Greece: tax number, ENFIA, tax on rent, deadlines and the higher transfer tax outside the EU/EEA.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-owning-from-abroad') });
}

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: LINK } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
/** The example rent, all year, from the engine of the rental income tax calculator. */
const EX_RENT = 500;
const RENT = rentTaxFigures(EX_RENT, 12, FIRST_YEAR_NEW_BRACKETS, true);

const GAINS_UNTIL = longDateEn(regulated('capital-gains-suspension').validTo as string);

const FAQ: EnFaq[] = [
  {
    q: 'Do I pay ENFIA if I don’t live in Greece?',
    a: 'Yes. Whoever owns property in Greece on 1 January pays it for that year, wherever they live (Article 8 of the Property Tax Code).',
  },
  {
    q: 'Is rent from my Greek flat taxed in Greece if I live abroad?',
    a: 'Yes. Rent from property in Greece is taxed in Greece, even for people who live elsewhere (Articles 3(2) and 5(1)(g) of the Income Tax Code). Whether your country taxes it too depends on its law and its tax treaty with Greece: ask an accountant there.',
  },
  {
    q: 'Do I have to appoint a tax representative in Greece?',
    a: 'The law gives you the option and doesn’t write it as an obligation. A representative is tax-resident in Greece, receives AADE’s letters for you and takes care of the formalities. They are not liable for your taxes (Article 8 of the Tax Procedure Code).',
  },
  {
    q: 'Do I pay capital gains tax in Greece if I sell?',
    a: `Not until ${GAINS_UNTIL}, if you sell as an individual: the tax is suspended (Income Tax Code, Article 72(33), as amended by Article 13(1) of Law 5355/2026). The country where you live may tax the gain, so ask an accountant there.`,
  },
  {
    q: 'Does the Golden Visa change my taxes?',
    a: 'No. ENFIA and rental income tax are calculated the same way. But the permit has its own conditions for the property and for whether you may let it. They are in the Migration Code: ask a lawyer before you let it.',
  },
  {
    q: 'Can I manage everything from abroad?',
    a: `Returns and payments, yes: they are done on myAADE, with your tax number and credentials. ${PRODUCT_NAME} keeps the deadlines, ENFIA estimates, rents and documents of each property in one dashboard, in English, so you see what is due without being in Greece.`,
  },
];

export default function Page() {
  const today = athensToday();
  const rows = upcomingRows(today);
  const issue = nextOfKind(rows, 'enfia-issue', today), decl = nextOfKind(rows, 'income-decl', today), e9 = nextOfKind(rows, 'e9', today);

  const sections = [
    {
      id: 'do-you-owe', over: '1. The basics', title: 'Do you owe Greek taxes if you live abroad?',
      body: <>
        <p className="lg-p">Yes, on the property and on the rent it earns. ENFIA, the annual property tax, is paid by whoever owns property in Greece on 1 January, wherever they live (Article 8 of the Property Tax Code). Rent is taxed in Greece even if your tax residence, the country that taxes you as its resident, is elsewhere (Articles 3(2) and 5(1)(g) of the Income Tax Code).</p>
        <p className="lg-p">The country where you live may tax the same rent too. To avoid paying twice, Greece has double-taxation treaties with many countries. An accountant there can tell you what applies to you.</p>
      </>,
    },
    {
      id: 'afm', over: '2. Tax number', title: 'Do you need a Greek tax number (AFM)?',
      body: <>
        <p className="lg-p">Yes. With your Greek tax number, the AFM, you sign in to myAADE, the online portal of the Greek tax authority (AADE). There you see the ENFIA assessment and file the income tax return and form E9, the list of your properties. If you have no AFM or no credentials, start from <a href={ABROAD.aadeNonResidents} {...EXT} hrefLang="en">AADE’s section for Greeks abroad and non-residents</a>.</p>
        <p className="lg-p">You can appoint a tax representative: a person who is tax-resident in Greece and receives AADE’s letters for you. They are not liable for your taxes (Article 8 of the Tax Procedure Code).</p>
      </>,
    },
    {
      id: 'enfia', over: '3. ENFIA', title: 'How is ENFIA calculated and paid?',
      body: <>
        <p className="lg-p"><strong style={STRONG}>Example.</strong>{` A ${ENFIA_FLAT.sqm} m² flat on the third floor, ${ENFIA_FLAT.years} years old, with a zone price of ${f.feWhole(ENFIA_FLAT.price)} per m², has an ENFIA of about ${f.fe(ENFIA_FLAT.annual)} a year. The zone price is the official price per square meter of the area. The floor, the age and the total value of your properties count too. The guide `}<Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>How ENFIA is calculated</Link> goes step by step and the <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link> gives the amount for a specific property.</p>
        <p className="lg-p">{`The assessment is expected around ${longDateEn(issue.date)}. It is paid in one go or in up to ${ENFIA_INSTALMENTS} monthly installments of at least ${f.feWhole(ENFIA_MIN_INSTALMENT)} each.`}</p>
        <p className="lg-p">If you are not tax-resident in Greece, you don’t get the discounts for low income, three or more children or disability, nor the small-settlement exemption (Articles 10, 13 and 17 of the Property Tax Code). You do get the automatic reduction, which depends only on the value of your property.</p>
        <p className="lg-p"><strong style={STRONG}>Is your E9 wrong?</strong>{` ${E9_FIX.en}`}</p>
      </>,
    },
    {
      id: 'rent', over: '4. Rental income', title: 'How is rent from a Greek property taxed?',
      body: <>
        <p className="lg-p">{`First, ${pct(PRESUMPTIVE_DEDUCTION_RATE)} of the rent is deducted for expenses, with no receipts needed. The rest is taxed at ${SCALE}, for income from ${FIRST_YEAR_NEW_BRACKETS} onwards.`}</p>
        <p className="lg-p"><strong style={STRONG}>Example.</strong>{` At ${f.feWhole(EX_RENT)} a month you collect ${f.feWhole(RENT.gross)} a year. You are taxed on ${f.feWhole(RENT.taxable)} and the tax is ${f.fe(RENT.tax)}.`}</p>
        <p className="lg-p">Rent is declared on form E2, the form for let property, together with the income tax return (form E1). The <Link href="/en/rental-income-tax-calculator" className="lp-link" style={LINK}>rental income tax calculator</Link>{' gives the tax on your rent and the guide '}<Link href="/en/guides/greek-rental-income-tax-2026" className="lp-link" style={LINK}>Greek rental income tax</Link>{' explains the deduction and the bank-payment rule.'}</p>
      </>,
    },
    {
      id: 'deadlines', over: '5. Deadlines', title: 'Which deadlines does an owner abroad have?',
      body: <>
        <AnswerGrid text caption="The next deadlines" head={['What', 'When', 'What applies']} rows={[
          ['Form E9', `By ${longDateEn(e9.date)}`, 'Only after a change in the previous year: a purchase, a sale or an inheritance'],
          ['ENFIA', `Assessment around ${longDateEn(issue.date)}, then the installments`, 'Due wherever you live'],
          ['Income tax return', `By ${longDateEn(decl.date)}`, 'With form E2, if the property is let'],
        ]} />
        <p className="lg-p">Every date, with its certainty and source, is in the <Link href="/en/guides/greek-property-tax-calendar" className="lp-link" style={LINK}>Greek property tax calendar</Link>.</p>
      </>,
    },
    {
      id: 'buying', over: '6. Buying', title: 'What transfer tax does a buyer outside the EU/EEA pay?',
      body: <>
        <p className="lg-p">{`For final contracts from ${f.date(FROM)}, a home bought by a tax resident outside the EU/EEA pays transfer tax of ${pct(RATES.main)} instead of ${pct(RATES.usual)}, unless the buyer is a Greek or EU citizen settling permanently in Greece. The guide `}<Link href="/en/guides/greece-transfer-tax-non-eu-buyers-2027" className="lp-link" style={LINK}>Greece’s higher transfer tax for buyers resident outside the EU/EEA</Link>{' lists every exemption and the '}<Link href={`/en/property-purchase-costs${CALC_QUERY}`} className="lp-link" style={LINK}>purchase costs calculator</Link>{' computes it.'}</p>
      </>,
    },
    {
      id: 'golden-visa', over: '7. Golden Visa', title: 'What applies to buying for a Golden Visa?',
      body: <>
        <p className="lg-p">A buyer can get a residence permit if the property reaches a minimum value, which depends on the area. There are also limits on letting it. The conditions have changed more than once (Article 100 of the Migration Code, Law 5038/2023, as replaced by Article 64 of Law 5100/2024 and amended since), so check today’s amounts on the <a href={ABROAD.goldenVisa} {...EXT} hrefLang="el">official gov.gr page</a>. Before you pay a deposit, ask a lawyer whether the property qualifies.</p>
        <p className="lg-p">{`What ${PRODUCT_NAME} covers is what comes after the purchase: ENFIA, rental income tax, deadlines and costs, the same for every owner.`}</p>
      </>,
    },
    {
      id: 'properwise', over: `8. ${PRODUCT_NAME}`, title: 'How do you keep track from another country?',
      body: <>
        <p className="lg-p">{`Add the property once and the dashboard keeps its ENFIA estimate, rents, expenses and documents together, in English. The deadlines on this page go into its calendar, and at tax time the folder for your accountant in Greece is ready in one file.`}</p>
        <p className="lg-p"><Link href={withSignupEntry('/en/signup', 'guide')} className="lp-link po-tap" style={LINK}>{`Sign up to ${PRODUCT_NAME}`}</Link></p>
      </>,
    },
  ];

  return (
    <GuideShellEn share="en-guide-owning-from-abroad" el={ABROAD_GUIDE} path={PATH} h1={H1} description={DESC}
      about="Greek property taxes and deadlines for owners who live outside Greece"
      quick={`Yes: living abroad, you still pay Greek taxes on your property in Greece. Every year you pay ENFIA, the property tax, on what you own on 1 January, in up to ${ENFIA_INSTALMENTS} installments. If you let it, you also pay tax on the rent. You do it all online on myAADE, with a Greek tax number (AFM).`}
      glance={[
        { k: 'ENFIA', v: 'due wherever you live' },
        { k: 'Next assessment', v: `around ${longDateEn(issue.date)}` },
        { k: 'Tax return', v: longDateEn(decl.date) },
        { k: 'Buyers outside the EU/EEA', v: `${pct(RATES.main)} from ${f.date(FROM)}` },
      ]}
      intro={<>
        <p className="lg-p">{`Whether you inherited the family home or bought a flat in Athens from London, New York, Melbourne or Singapore, the Greek side is the same: a tax number, ENFIA every year, tax on any rent and a few fixed deadlines. This guide puts them on one page, with the source of each rule.`}</p>
      </>}
      sections={sections}
      sources={[
        <><a href={ABROAD.kfper} {...EXT} hrefLang="el">Property Tax Code, Law 5219/2025</a>{' (Government Gazette A 130/2025): ENFIA on property in Greece owned on 1 January, Article 8; transfer tax, Article 27.'}</>,
        <><a href={ABROAD.kfe} {...EXT} hrefLang="el">Income Tax Code, Law 4172/2013</a>{' (Government Gazette A 167/2013): non-residents taxed on income arising in Greece, Article 3(2); income from property in Greece, Article 5(1)(g); deduction and scale for rental income, Articles 39(3) and 40(4).'}</>,
        <><a href={LAW.kfd.url} {...EXT} hrefLang="el">Tax Procedure Code, Law 5104/2024</a>{' (Government Gazette A 58/2024): tax representative, Article 8.'}</>,
        E9_FIX.sourceEn,
        <><a href={ABROAD.fek188} {...EXT} hrefLang="el">Law 5355/2026, Article 16</a>{` (Government Gazette A 188/2026): ${pct(RATES.main)} for buyers resident outside the EU/EEA from ${f.date(FROM)}.`}</>,
        <><a href={ABROAD.law5100} {...EXT} hrefLang="el">Law 5100/2024, Article 64</a>{' (Government Gazette A 49/2024): Article 100 of the Migration Code, as replaced then; amended since.'}</>,
        `ENFIA installments and the yearly deadlines: the ${PRODUCT_NAME} tax calendar, with AADE’s announcements.`,
      ]}
      faq={FAQ} faqTitle="What owners abroad ask"
      cta={{ title: 'ENFIA on your property', href: '/en/enfia-calculator', action: 'Estimate ENFIA',
        body: 'Estimate the yearly tax from the zone price, floor area and floor, before the assessment arrives.' }} />
  );
}
