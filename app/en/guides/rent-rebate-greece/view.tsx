import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import {
  REBATE, REBATE_2026_LATE, REBATE_INCOME, REBATE_PROPERTY, REGIONAL_REBATE, rebateAmount, rebateIncomeLimit, rebateEligible,
} from '@/lib/guides/rentRebate';
import { SOURCES } from '@/lib/guides/sources';
import { longDateEn, monthNameEn } from '@/lib/i18n/en/dates';
import { countEn, gazetteEn, kyaEn, kyaWithGazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import type { GlanceFact } from '../../../odigos/GuideParts';
import { LateRebateNote } from '../../../odigos/epistrofi-enoikiou/LateRebateNote';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Επιστροφή ενοικίου» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Ποσά, όρια, ημερομηνίες και παραδείγματα από το lib/guides/rentRebate.ts, όπως
// στον ελληνικό οδηγό· η έναρξη του κανόνα της τράπεζας από το lib/billing/greekTax.ts.
// Τα άρθρα είναι γραμμένα με το χέρι και εκεί· νόμοι και ΦΕΚ από το `SOURCES`.
//
// Το πλαίσιο της προθεσμίας της 30/12/2026 είναι το ίδιο με του ελληνικού (`lang`).
// Ο ελληνικός οδηγός στέλνει στη δήλωση μίσθωσης· εδώ ο σύνδεσμός της είναι στο
// κείμενο και η δράση δείχνει το Ε2, που μετρά κι αυτό στο ποσό (Α.1132/2025, άρθρο 6).
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/rent-rebate-greece';
const EL = '/odigos/epistrofi-enoikiou';
const LEASE_GUIDE = '/en/guides/declare-a-lease-in-greece';
const f = fmtFor('en');

const CAP = f.feWhole(REBATE.cap);
const PER_CHILD = f.feWhole(REBATE.capPerChild);
const STUDENT_CAP = f.feWhole(REBATE.studentCap);
/** 1/12 → «one twelfth», 2/12 → «two twelfths»: the words come from the share itself. */
const twelfths = (share: number) => {
  const n = Math.round(share * 12);
  return `${countEn(n)} ${n === 1 ? 'twelfth' : 'twelfths'}`;
};
const SHARE = twelfths(REBATE.share);
/** From when rent paid in cash costs the tenant state benefits (Article 210(3) of Law 5222/2025, A.1187/2026). */
const BANK_FROM = `1 ${monthNameEn(FIRST_MONTH_BANK_RECEIPT)} ${FIRST_YEAR_BANK_RECEIPT}`;
/** The next rebate counts the rent of the year before it. */
const NEXT_YEAR = REBATE_2026_LATE.year + 1;
const NOV = monthNameEn(REBATE.paidByMonth);
const SEP = monthNameEn(REBATE.incomeReturnAsOfMonth);
const DECL_BY = `${REBATE.leaseDeclBy.day} ${monthNameEn(REBATE.leaseDeclBy.month)}`;
const LATE_FROM = longDateEn(REBATE_2026_LATE.from);
const LATE_TO = longDateEn(REBATE_2026_LATE.to);
const LATE_2026 = `For the ${REBATE_2026_LATE.year} rebate there is an exception. If the tenant’s income tax return for tax year ${REBATE_2026_LATE.taxYear} `
  + `was filed or amended from ${LATE_FROM} to ${LATE_TO}, the amount is worked out again. What the tenant is due, or any shortfall against `
  + `what has already been paid, is paid by ${longDateEn(REBATE_2026_LATE.paidBy)} (${kyaEn(SOURCES.a1293.cite)}, ${gazetteEn(/\(([^)]*)\)/.exec(SOURCES.a1293.cite)?.[1] ?? '')}).`;
const INC = {
  single: f.feWhole(REBATE_INCOME.single), married: f.feWhole(REBATE_INCOME.married),
  perChild: f.feWhole(REBATE_INCOME.perChild), parent: f.feWhole(REBATE_INCOME.singleParent),
  parentExtra: f.feWhole(REBATE_INCOME.singleParentPerExtraChild),
};
const PROP = { single: f.feWhole(REBATE_PROPERTY.single), step: f.feWhole(REBATE_PROPERTY.step) };

// Το παράδειγμα και τα τέσσερα ποσά του ελληνικού οδηγού, από τον ίδιο υπολογισμό.
const FAMILY = { status: 'married', children: 2, income: 38000, propertyValue: 0, monthlyRent: 750 } as const;
const FAMILY_LIMIT = rebateIncomeLimit(FAMILY);
const FAMILY_OK = rebateEligible(FAMILY).eligible;
const FAMILY_REBATE = rebateAmount({ annualRent: FAMILY.monthlyRent * 12, children: FAMILY.children });
const AMOUNTS = [
  { rent: 500, children: 0 }, { rent: 1000, children: 0 }, { rent: 1000, children: 2 }, { rent: 1200, children: 2 },
].map(r => ({ ...r, got: rebateAmount({ annualRent: r.rent * 12, children: r.children }) }));
const kids = (n: number) => (n === 0 ? 'none' : countEn(n));

/** Το ΦΕΚ μιας παραπομπής του `SOURCES`, από την παρένθεσή της. */
const gazette = (cite: string) => gazetteEn(/\(([^)]*)\)/.exec(cite)?.[1] ?? cite);
const lawCite = (cite: string) => `${lawEn(cite)} (${gazette(cite)})`;
const LAW_5217 = lawEn(SOURCES.law5217.cite);
const LAW_5313 = lawEn(SOURCES.law5313.cite);
const LAW_5222 = lawEn(SOURCES.law5222.cite);

const H1 = 'Greece’s annual rent rebate for tenants';
const DESC = `Greece’s rent rebate is ${SHARE} of the rent, up to ${CAP} plus ${PER_CHILD} per child, with no application. Income limits from ${INC.single} and when it is paid.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-rent-rebate') });
}

const GLANCE: readonly GlanceFact[] = [
  { k: 'Amount', v: `${SHARE} of the year’s rent` },
  { k: 'Cap', v: `${CAP} + ${PER_CHILD} per child` },
  { k: 'Income, single', v: `up to ${INC.single}` },
  { k: 'Paid', v: `by the end of ${NOV}` },
];

const FAQ: EnFaq[] = [
  {
    q: 'Do I have to apply for the rent rebate?',
    a: `No. It is worked out without an application from the tenant’s income tax return, as it stands on the last working day of ${SEP}. It is paid into the account the tenant has declared to AADE, the tax authority (Article 70(2) and (5) of ${LAW_5217}).`,
  },
  {
    q: `I filed my tax return late in ${REBATE_2026_LATE.year}. Will I get the rent rebate?`,
    a: `Yes, if you meet the criteria and the return was filed by ${LATE_TO}. ${LATE_2026} No application is needed.`,
  },
  {
    q: 'What happens if the landlord did not declare the lease?',
    a: `As a rule, no rebate is paid. The lease declaration must have been filed, even if late, by ${DECL_BY} of the year of payment, and its number must be on the tenant’s income tax return (paragraph 6). A decision of the finance minister can set exceptions (paragraph 10).`,
  },
  {
    q: 'I share the home with flatmates. How much does each of us get?',
    a: 'Each of you gets a part that matches your share of the rent, as shown on your tax return and in the lease declaration. A subtenant is entitled to it too (Article 3 of Decision A.1132/2025).',
  },
  {
    q: 'What if the landlord declared a lower rent?',
    a: `The rebate cannot be more than ${SHARE} of the larger of two amounts: the rent in the lease declaration and the rent the landlord wrote on form E2, the schedule of property income. If the landlord declared unpaid rent, only their form E2 counts (Article 6(3) of Decision A.1132/2025).`,
  },
  {
    q: 'Can the rebate be taxed or seized?',
    a: 'No. It is exempt from tax, cannot be assigned to anyone else and cannot be seized. It is not set off against debts to the tax authority, the state or e-EFKA, the social security fund (paragraph 8).',
  },
  {
    q: 'Does it cover student housing?',
    a: `Yes, up to ${STUDENT_CAP} a year for each student. Only the income test applies (paragraphs 3(b) and 4). If a student aged up to 25 files their own tax return and rents their main home themselves, the amounts for a main home apply.`,
  },
  {
    q: 'What if I moved home during the year?',
    a: 'The rents of the successive leases in that year are added together and the rebate is worked out on the total (paragraph 1).',
  },
  {
    q: 'What if the rebate was paid on the basis of wrong details?',
    a: `If the details on the return were inaccurate, the money goes back to the state with interest and the recipient is excluded for the next ${REBATE.exclusionYears}\u00a0years (paragraph 7).`,
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;

const QUICK = `The rebate is ${SHARE} of last year’s rent on a main home, up to ${CAP} plus ${PER_CHILD} per child. It is paid automatically by the end of ${NOV}. `
  + `The limits are family income of ${INC.single} (single) or ${INC.married} (couple, plus ${INC.perChild} per child) and property of ${PROP.single} (single). `
  + `The lease must be declared (Article 70 of ${LAW_5217}).`;

const SECTIONS: readonly EnSection[] = [
  {
    id: 'who-qualifies', over: '1. Who qualifies', title: 'Who gets the rent rebate, and what are the income limits?',
    body: <>
      <p className="lg-p">The rebate goes to a tenant who rents a main home or student housing as an individual and passes two tests: income and property. Paragraph numbers in brackets refer to Article 70 of {LAW_5217}, unless another source is given.</p>
      <p className="lg-p">Income means family income: the tenant’s own, that of a spouse or civil partner, and that of dependent children. All of it counts, even income that is not taxed. So does deemed income, which is what the tax authority works out from things such as a home or a car.</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack tbl-fixed" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>{`Highest family income, for rebates paid from ${REBATE_INCOME.fromYear}`}</caption>
            <colgroup><col style={{ width: '42%' }} /><col /></colgroup>
            <thead><tr><th scope="col">Family</th><th scope="col">Income up to</th></tr></thead>
            <tbody>
              <tr><th scope="row">Single person</th><td className="po-stack-full">{INC.single}</td></tr>
              <tr><th scope="row">Couple, married or in a civil partnership</th><td className="po-stack-full">{`${INC.married} + ${INC.perChild} per child`}</td></tr>
              <tr><th scope="row">Single-parent family</th><td className="po-stack-full">{`${INC.parent} + ${INC.parentExtra} per child after the first`}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>{`Property is measured by the assessment for ENFIA, the annual property tax, in the year of payment. For a single person it must not be worth more than ${PROP.single}. The limit rises by ${PROP.step} for a spouse and for each additional dependent child (paragraph 4(b)).`}</p>
      <p className="lg-p">
        <strong style={STRONG}>Example.</strong>
        {` A couple with ${kids(FAMILY.children)} children has a family income of ${f.feWhole(FAMILY.income)}. Their limit is ${f.feWhole(FAMILY_LIMIT)}, so ${FAMILY_OK ? 'they pass the income test' : 'they do not pass the income test'}. With rent of ${f.feWhole(FAMILY.monthlyRent)} a month and no property of their own, the rebate is ${f.fe(FAMILY_REBATE)}.`}
      </p>
      <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`The limits in the table apply to rebates paid from ${REBATE_INCOME.fromYear}, which means rent paid from ${REBATE_INCOME.fromYear - 1} onwards (Article 3 of ${LAW_5313}).`}</div>
    </>,
  },
  {
    id: 'amount', over: '2. Amount', title: 'How much is the rebate?',
    body: <>
      <p className="lg-p">{`It is ${SHARE} of the rent paid on a main home in the previous year, or about one month’s rent. The most it can be is ${CAP} a year, plus ${PER_CHILD} for each dependent child. If the parents have separated, each of them gets the ${PER_CHILD} per child in their own rebate (paragraph 3(a)).`}</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table" style={{ '--tbl-min': '280px' } as CSSProperties}>
            <caption>Example rebates for a main home</caption>
            <thead><tr><th scope="col">Rent a month</th><th scope="col">Children</th><th scope="col" className="num">Rebate</th></tr></thead>
            <tbody>
              {AMOUNTS.map(r => (
                <tr key={`${r.rent}-${r.children}`}>
                  <th scope="row">{f.feWhole(r.rent)}</th><td>{kids(r.children)}</td><td className="num">{f.fe(r.got)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>If you moved home during the year, the rents of the successive leases are added together.</p>
    </>,
  },
  {
    id: 'student-housing', over: '3. Students', title: 'What applies to student housing?',
    body: <>
      <p className="lg-p">{`The rebate covers student housing too. The most it can be is ${STUDENT_CAP} a year for each student (paragraph 3(b)). For student housing, only the income test applies (paragraph 4).`}</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>The student files no tax return of their own.</strong> The rebate goes to whoever pays the rent.</li>
        <li><strong style={STRONG}>A student aged up to 25 files their own return and rents their main home themselves.</strong> The amounts for a main home apply.</li>
        <li><strong style={STRONG}>Two siblings, both students, share a home.</strong> The rebate is paid once.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>In all three cases only the income test applies (Articles 2 and 3 of Decision A.1132/2025).</p>
    </>,
  },
  {
    id: 'payment', over: '4. Payment', title: 'When and how is the rent rebate paid?',
    body: <>
      <p className="lg-p">{`It is paid once a year by the end of ${NOV}, without an application, into the bank account (IBAN) declared to AADE, the Greek tax authority (paragraph 2). AADE works out whether you qualify, and for how much, from your income tax return for the previous year, as it stands on the last working day of ${SEP} (paragraph 5).`}</p>
      <p className="lg-p">{`${LATE_2026} The same applies to the support under Article 70A, described in the next section.`}</p>
      <p className="lg-p">There are two conditions (paragraph 6):</p>
      <ol className="lg-ul">
        <li>{`The landlord has filed the lease declaration, even if late, by ${DECL_BY} of the year of payment.`}</li>
        <li>The tenant has written the number of that declaration on their income tax return.</li>
      </ol>
      <p className="lg-p" style={{ marginTop: 16 }}>{`From ${BANK_FROM} there is a third: the rent must go into the landlord’s bank account. A tenant who pays in cash loses state support for that lease (Article 210(3) of ${LAW_5222}). The guide `}<Link href="/en/guides/rent-paid-through-a-bank" className="lp-link" style={LINK}>Rent through a bank in Greece</Link> explains the rule.</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>{`Dates for the ${NEXT_YEAR} rebate`}</caption>
            <thead><tr><th scope="col">What counts</th><th scope="col">Which year or day</th></tr></thead>
            <tbody>
              <tr><th scope="row">Rent paid</th><td className="po-stack-full">{`during ${NEXT_YEAR - 1}`}</td></tr>
              <tr><th scope="row">Landlord’s lease declaration</th><td className="po-stack-full">{`filed by ${DECL_BY} ${NEXT_YEAR}`}</td></tr>
              <tr><th scope="row">Tenant’s tax return</th><td className="po-stack-full">{`as it stands at the end of ${SEP} ${NEXT_YEAR}`}</td></tr>
              <tr><th scope="row">Property value</th><td className="po-stack-full">{`from the ${NEXT_YEAR} ENFIA assessment`}</td></tr>
              <tr><th scope="row">Payment</th><td className="po-stack-full">{`by the end of ${NOV} ${NEXT_YEAR}`}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`The exact payment day is an announcement, not law. The Ministry of Finance and AADE announce it each year. The law only says that payment is made by the end of ${NOV}.`}</div>
    </>,
  },
  {
    id: 'teachers-and-doctors', over: '5. Teachers and doctors', title: 'Two months’ rent for teachers and doctors outside Athens and Thessaloniki: who gets it?',
    body: <>
      <p className="lg-p">{`Article 70A gives ${twelfths(REGIONAL_REBATE.share)} of the year’s rent to two groups who serve outside Attica (the Athens region) and outside the Regional Unit of Thessaloniki:`}</p>
      <ul className="lg-ul">
        <li>Teachers in state schools, whether permanent or substitute, and special education and support staff (EEP and EVP).</li>
        <li>Doctors, nurses and other health workers employed by the state.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The islands of Attica (the Regional Unit of Islands) qualify, although they belong to Attica. The article sets no income or property limits of its own.</p>
      <p className="lg-p">It covers the main or second home they rent in the area where they serve. Any length of service during the year is enough.</p>
      <p className="lg-p">{`Someone who already gets the Article 70 rebate for their main home gets one more twelfth under Article 70A, either for the same home or for the second home in the area where they serve. The two together cannot be more than ${f.feWhole(REGIONAL_REBATE.totalCap)} a year, plus ${f.feWhole(REGIONAL_REBATE.totalCapPerChild)} for each dependent child (paragraph 4 of Article 70A).`}</p>
    </>,
  },
  {
    id: 'landlord', over: '6. The landlord', title: 'What does the landlord have to do?',
    body: <>
      <p className="lg-p">The rebate goes to the tenant, but it depends on the landlord’s lease declaration. If the declaration is missing, or shows the wrong rent, the tenant gets nothing or gets less.</p>
      <p className="lg-p">The landlord files it by the end of the month after the lease starts. Every change, and the end of the lease, is declared within the same time limit. The guide <Link href={LEASE_GUIDE} className="lp-link" style={LINK}>Declaring a lease in Greece on myAADE</Link> shows who files it, by when and how the tenant accepts it.</p>
    </>,
  },
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-rent-rebate" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Annual rent rebate for a main home or student housing in Greece (Articles 70 and 70A of Law 5217/2025)"
      intro={<>
        <LateRebateNote today={athensToday()} lang="en" />
        <p className="lg-p">This guide sets out the income and property limits as the law states them, how much comes back in euros and when it is paid. It also covers what applies to students and what the landlord must have done.</p>
      </>}
      sections={SECTIONS}
      sources={[
        <>{'Rent rebate (amount, cap, payment, conditions): Article 70 of '}<a href={`${SOURCES.law5217.url}#page=47`} {...EXT}>{lawCite(SOURCES.law5217.cite)}</a>{', pp. 2847 and 2848.'}</>,
        <>{`Income limits from ${REBATE_INCOME.fromYear} and Article 70A (two months’ rent for teachers and health workers): Articles 3 and 4 of `}<a href={`${SOURCES.law5313.url}#page=7`} {...EXT}>{lawCite(SOURCES.law5313.cite)}</a>{'.'}</>,
        <>{`The ${REBATE_2026_LATE.year} rebate for income tax returns filed or amended from ${LATE_FROM} to ${LATE_TO}: Article 1 of `}<a href={SOURCES.a1293.url} {...EXT}>{kyaWithGazetteEn(SOURCES.a1293.cite)}</a>{', pp. 83890 and 83891.'}</>,
        <>{'Extension of the deadline for updating the details: Article 92 of '}<a href={SOURCES.law5264.url} {...EXT}>{lawCite(SOURCES.law5264.cite)}</a>{'.'}</>,
        <>{'The lease declaration: '}<a href={SOURCES.pol1162.url} {...EXT}>{`AADE Decision POL.1162/2018 (${gazette(SOURCES.pol1162.cite)})`}</a>{', as amended by '}<a href={SOURCES.a1139.url} {...EXT}>{`AADE Decision A.1139/2020 (${gazette(SOURCES.a1139.cite)})`}</a>{'.'}</>,
        <>{'Flatmates, students and the upper limit from the landlord’s own declarations: Articles 2, 3 and 6 of '}<a href={SOURCES.a1132.url} {...EXT}>{kyaWithGazetteEn(SOURCES.a1132.cite)}</a>{', pp. 64778 and 64779.'}</>,
        <>{'Rent paid in cash: Article 210(3) of '}<a href={SOURCES.law5222.url} {...EXT}>{lawCite(SOURCES.law5222.cite)}</a>{`, p. 3572. In force from ${BANK_FROM}: `}<a href={SOURCES.a1187.url} {...EXT}>{`AADE Decision A.1187/2026 (${gazette(SOURCES.a1187.cite)})`}</a>{'.'}</>,
        `Article 70 has changed twice: by ${lawEn(SOURCES.law5264.cite)} (Article 92) and by ${LAW_5313} (Articles 3 and 4). The original income limits applied only to the ${REBATE_INCOME.fromYear - 1} rebate.`,
      ]}
      faq={FAQ} faqTitle="What people ask about the rent rebate"
      cta={{ over: 'Next step', title: 'The rent on the landlord’s form E2', href: '/en/form-e2-guide', action: 'Open the form E2 guide',
        body: 'The rent the landlord writes on form E2, the schedule of property income, can limit the tenant’s rebate. The guide shows what goes in each column.' }} />
  );
}
