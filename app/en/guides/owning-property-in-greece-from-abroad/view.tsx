import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS } from '@/lib/billing/greekTax';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import { longDateEn } from '@/lib/i18n/en/dates';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { ABROAD_GUIDE } from '../../../odigos/exoteriko';
import { upcomingRows, nextOfKind } from '../../../odigos/forologikes-prothesmies-idioktiton/next';
import { RATES, FROM, CALC_QUERY } from '../../../odigos/foros-metavivasis-agorastes-ektos-ee-2027/numbers';
import { ABROAD } from '../../../odigos/akinito-stin-ellada-apo-to-exoteriko/sources';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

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
const DESC = 'What a non-resident owner pays and files in Greece: tax number, ENFIA, rental income tax, deadlines and the higher transfer tax outside the EU/EEA.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-owning-from-abroad') });
}

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: LINK } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

const FAQ: EnFaq[] = [
  {
    q: 'Do I pay ENFIA if I don’t live in Greece?',
    a: 'Yes. ENFIA is imposed on property located in Greece that belongs to a person on 1 January of each year (Article 8 of the Property Tax Code). Where the owner lives plays no part.',
  },
  {
    q: 'Is rent from my Greek flat taxed in Greece if I live abroad?',
    a: 'Yes. A person who is not tax-resident in Greece is taxed in Greece on income arising in Greece (Article 3(2) of the Income Tax Code), and income from property located in Greece is such income (Article 5(1)(g)). Whether and how your country of residence also taxes it depends on its law and its tax treaty with Greece: ask an accountant in that country.',
  },
  {
    q: 'Does the Golden Visa change my taxes?',
    a: 'The residence permit doesn’t change how ENFIA or rental income is calculated. What it requires of the property, and whether you may let it, is set by the Migration Code and is for your lawyer and the authorities to confirm.',
  },
  {
    q: 'Can I manage everything from abroad?',
    a: `AADE’s services run online through myAADE with your tax number and credentials. ${PRODUCT_NAME} keeps the deadlines, ENFIA estimates, rents and documents of each property in one dashboard, in English, so you see what is due without being in Greece.`,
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
        <p className="lg-p">Yes, on the property and on what it earns. ENFIA, the annual property tax, falls on property located in Greece that belongs to someone on 1 January, wherever the owner lives (Article 8 of the Property Tax Code). Rent from a Greek property is Greek-source income, taxed in Greece even if you are tax-resident elsewhere (Articles 3(2) and 5(1)(g) of the Income Tax Code).</p>
        <p className="lg-p">Your country of residence may tax the same income too; the tax treaty between it and Greece decides which country taxes what. That depends on your country, so ask an accountant there.</p>
      </>,
    },
    {
      id: 'afm', over: '2. Tax number', title: 'Do you need a Greek tax number (AFM)?',
      body: <>
        <p className="lg-p">The ENFIA assessment, form E9 (the register of your property) and the income tax return are all issued and filed under your Greek tax number, the AFM, and handled online through myAADE. If you don’t have one yet, or no credentials for myAADE, the official starting point is <a href={ABROAD.aadeNonResidents} {...EXT} hrefLang="en">AADE’s section for Greeks abroad and non-residents</a>.</p>
      </>,
    },
    {
      id: 'enfia', over: '3. ENFIA', title: 'How is ENFIA calculated and paid?',
      body: <>
        <p className="lg-p">ENFIA is calculated for each property from its zone price, floor area and coefficients for floor and age, then adjusted by reductions and a surcharge on higher total values. The guide <Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>How ENFIA is calculated</Link> goes step by step, and the <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link> gives the amount for a specific property.</p>
        <p className="lg-p">{`The assessment is expected around ${longDateEn(issue.date)}. It is paid in one go or in up to ${ENFIA_INSTALMENTS} monthly instalments of at least ${f.feWhole(ENFIA_MIN_INSTALMENT)} each.`}</p>
        <p className="lg-p">If you are not tax-resident in Greece, you cannot get the ENFIA discounts for low income, three or more children or disability, nor the small-settlement exemption (Articles 10, 13 and 17 of the Property Tax Code). The automatic reduction based on total property value still applies.</p>
      </>,
    },
    {
      id: 'rent', over: '4. Rental income', title: 'How is rent from a Greek property taxed?',
      body: <>
        <p className="lg-p">{`Rental income is declared on form E2 with the Greek income tax return. From the ${FIRST_YEAR_NEW_BRACKETS} income, the scale is ${SCALE}. The `}<Link href="/en/rental-income-tax-calculator" className="lp-link" style={LINK}>rental income tax calculator</Link>{' applies it to your rent, and the guide '}<Link href="/en/guides/greek-rental-income-tax-2026" className="lp-link" style={LINK}>Greek rental income tax</Link>{' explains the deduction and the bank-payment rule.'}</p>
      </>,
    },
    {
      id: 'deadlines', over: '5. Deadlines', title: 'Which deadlines does an owner abroad have?',
      body: <>
        <ul className="lg-ul">
          <li><strong style={STRONG}>ENFIA:</strong>{` the assessment is issued around ${longDateEn(issue.date)}, then the instalments follow.`}</li>
          <li><strong style={STRONG}>Income tax return:</strong>{` it is due by ${longDateEn(decl.date)}, with form E2 if the property is let.`}</li>
          <li><strong style={STRONG}>Form E9:</strong>{` it is filed only after a change, such as a purchase, a sale or an inheritance, by 31 January of the following year. The next deadline is ${longDateEn(e9.date)}.`}</li>
        </ul>
        <p className="lg-p">Every date, with its certainty and source, is in the <Link href="/en/guides/greek-property-tax-calendar" className="lp-link" style={LINK}>Greek property tax calendar</Link>.</p>
      </>,
    },
    {
      id: 'buying', over: '6. Buying', title: 'What transfer tax does a buyer outside the EU/EEA pay?',
      body: <>
        <p className="lg-p">{`For final contracts from ${f.date(FROM)}, a home bought by a tax resident outside the EU/EEA pays transfer tax of ${pct(RATES.main)} instead of ${pct(RATES.usual)}, unless Article 42 covers the buyer (for example a Greek citizen settling in Greece). The guide `}<Link href="/en/guides/greece-transfer-tax-non-eu-buyers-2027" className="lp-link" style={LINK}>Greece’s higher transfer tax for buyers resident outside the EU/EEA</Link>{' has the details, and the '}<Link href={`/en/property-purchase-costs${CALC_QUERY}`} className="lp-link" style={LINK}>purchase costs calculator</Link>{' computes it.'}</p>
      </>,
    },
    {
      id: 'golden-visa', over: '7. Golden Visa', title: 'What applies to buying for a Golden Visa?',
      body: <>
        <p className="lg-p">The residence permit for property investors is governed by Article 100 of the Migration Code (Law 5038/2023), replaced by Article 64 of Law 5100/2024 and amended since. Minimum values, areas and letting restrictions have changed more than once and published summaries disagree, so this page doesn’t restate them. The current rules are on the <a href={ABROAD.goldenVisa} {...EXT} hrefLang="el">official gov.gr page</a> and eligibility is decided by the authorities, with your lawyer.</p>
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
      quick={`Yes: living abroad doesn’t remove Greek taxes on Greek property. ENFIA is due on property owned on 1 January, rent is taxed in Greece as Greek-source income, and returns are filed under your Greek tax number (AFM) on myAADE. ENFIA can be paid in up to ${ENFIA_INSTALMENTS} instalments.`}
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
        <><a href={ABROAD.kfe} {...EXT} hrefLang="el">Income Tax Code, Law 4172/2013</a>{' (Government Gazette A 167/2013): non-residents taxed on income arising in Greece, Article 3(2); income from property in Greece, Article 5(1)(g).'}</>,
        <><a href={ABROAD.fek188} {...EXT} hrefLang="el">Law 5355/2026, Article 16</a>{` (Government Gazette A 188/2026): ${pct(RATES.main)} for buyers resident outside the EU/EEA from ${f.date(FROM)}.`}</>,
        <><a href={ABROAD.law5100} {...EXT} hrefLang="el">Law 5100/2024, Article 64</a>{' (Government Gazette A 49/2024): Article 100 of the Migration Code, as replaced then; amended since.'}</>,
        `ENFIA instalments and the yearly deadlines: the ${PRODUCT_NAME} tax calendar, with AADE’s announcements.`,
      ]}
      faq={FAQ} faqTitle="What owners abroad ask"
      cta={{ title: 'ENFIA on your property', href: '/en/enfia-calculator', action: 'Estimate ENFIA',
        body: 'Estimate the yearly tax from the zone price, floor area and floor, before the assessment arrives.' }} />
  );
}
