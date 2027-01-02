import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { LEASE_DECL, leaseDeadlineFor, type LeaseEvent } from '@/lib/guides/leaseRules';
import { INFO_DECL_FINE } from '@/lib/guides/kfd';
import { CIVIL_PAGES } from '@/lib/guides/leaseCivil';
import { REBATE } from '@/lib/guides/rentRebate';
import { SOURCES } from '@/lib/guides/sources';
import { longDateEn, monthNameEn } from '@/lib/i18n/en/dates';
import { gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Δήλωση μίσθωσης στο myAADE» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Οι προθεσμίες των παραδειγμάτων από τη `leaseDeadlineFor` (ίδιες ημερομηνίες
// με τον ελληνικό οδηγό), το πρόστιμο από το lib/guides/kfd.ts, το όριο των
// αγροτικών από το `LEASE_DECL`, η 15η Ιουλίου από το `REBATE`. Τα άρθρα είναι
// γραμμένα με το χέρι, όπως στον ελληνικό οδηγό· νόμοι και ΦΕΚ από το `SOURCES`.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/declare-a-lease-in-greece';
const EL = '/odigos/dilosi-misthosis-taxisnet';
const f = fmtFor('en');

const FINE = f.feWhole(INFO_DECL_FINE);
const AGRI = f.feWhole(LEASE_DECL.agriExemptMonthly);
const REBATE_BY = `${REBATE.leaseDeclBy.day} ${monthNameEn(REBATE.leaseDeclBy.month)}`;

// Τα τρία παραδείγματα του ελληνικού οδηγού, από τον ίδιο υπολογισμό.
const EX_START = '2026-09-15';
const EX_CHANGE = '2027-02-01';
const EX_END = '2027-06-30';

/** Οι ετικέτες του `LEASE_DECL.events`, ανά είδος: νέο είδος χωρίς αγγλικά δεν περνά τον έλεγχο τύπων. */
const EVENT_EN: Record<LeaseEvent, { label: string; from: string }> = {
  start: { label: 'New lease', from: 'the start of the lease' },
  change: { label: 'Change', from: 'the date of the change' },
  termination: { label: 'End of the lease', from: 'the end of the lease' },
};

/** Το ΦΕΚ μιας παραπομπής του `SOURCES`, από την παρένθεσή της. */
const gazette = (cite: string) => gazetteEn(/\(([^)]*)\)/.exec(cite)?.[1] ?? cite);
const lawCite = (cite: string) => `${lawEn(cite)} (${gazette(cite)})`;

const H1 = 'Declaring a lease in Greece on myAADE';
const DESC =
  `In Greece a landlord declares a lease on myAADE by the end of the following month or pays a ${FINE} fine. See the steps for a new or changed lease.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-lease-declaration') });
}

const GLANCE: readonly GlanceFact[] = [
  { k: 'Who files', v: 'the landlord' },
  { k: 'Deadline', v: 'end of the following month' },
  { k: 'End of a lease', v: 'must be declared' },
  { k: 'Late filing', v: `${FINE} fine` },
];

const FAQ: EnFaq[] = [
  {
    q: 'Who files the lease declaration, the landlord or the tenant?',
    a: 'The landlord, meaning the owner or the usufructuary (the person with the right to use the property and collect its rent). The tenant is notified on TAXISnet and either accepts it or rejects it, giving reasons (AADE Decision POL.1162/2018, Articles 1 and 7).',
  },
  {
    q: 'Does a verbal agreement need a declaration too?',
    a: 'Yes. The decision requires the details of every lease to be declared, whether the agreement is written or verbal (Article 1(1)).',
  },
  {
    q: 'Do I have to declare the end of a lease?',
    a: 'Yes, by the end of the month after the lease ends. Otherwise the lease is treated as still in force (AADE Decision A.1139/2020, Article 1).',
  },
  {
    q: 'Is the lease declaration filed on myAADE or on TAXISnet?',
    a: 'It is the same AADE application. The decision says the declaration is filed in an online AADE application with TAXISnet credentials (Article 3(1) and (2)). Today it opens from myAADE, with the same credentials.',
  },
  {
    q: 'Is a declaration needed when a lease is renewed tacitly?',
    a: 'Yes. AADE Decision A.1139/2020 names tacit renewal and a change of rent among the agreements that need a declaration (Article 4). The deadline is the same: the end of the following month.',
  },
  {
    q: 'What happens when the property has several owners?',
    a: 'One of the co-owners files the declaration and it counts for all of them. A co-owner who disagrees with the details can reject it, giving reasons, until the deadline for the income tax return (Article 1(4)(a)).',
  },
  {
    q: 'What if the application is down on the last day?',
    a: 'The landlord contacts AADE’s Taxpayer Service Center, which records the request. The declaration is filed afterwards and the tax office (DOY) is told that the delay is not the taxpayer’s fault (Article 3(5)).',
  },
  {
    q: 'Why does the declaration matter to the tenant?',
    a: `If the lease declaration has not been filed by ${REBATE_BY} of the year of payment, as a rule the tenant does not get the annual state rent rebate (Article 70(6) of ${lawEn(SOURCES.law5217.cite)}).`,
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;

const QUICK = 'The landlord files the lease declaration on myAADE, the Greek tax authority’s portal, by the end of the month after '
  + 'the lease starts. Every change, and the end of the lease, is declared within the same time limit. If the end is not declared, the lease '
  + `is treated as still in force. A late declaration carries a ${FINE} fine.`;

const SECTIONS: readonly EnSection[] = [
  {
    id: 'deadline', over: '1. Deadline', title: 'Who files the declaration, and when?',
    body: <>
      <p className="lg-p">The landlord files it, whether owner or usufructuary, for every lease of property, written or verbal. Where no other source is given, the articles in brackets are those of AADE Decision POL.1162/2018. The same applies to subletting and to letting someone use a property without charge, except where that use is exempt from tax under Article 39(2) of the Income Tax Code (Article 6). The deadline is the same in all three cases:</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack tbl-fixed" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>Deadline for the lease declaration</caption>
            <colgroup><col style={{ width: '34%' }} /><col /></colgroup>
            <thead><tr><th scope="col">What happens</th><th scope="col">By the end of the month after</th></tr></thead>
            <tbody>
              {LEASE_DECL.events.map(e => <tr key={e.kind}><th scope="row">{EVENT_EN[e.kind].label}</th><td className="po-stack-full">{EVENT_EN[e.kind].from}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>
        <strong style={STRONG}>Example.</strong>
        {` A lease that starts on ${longDateEn(EX_START)} is declared by the end of the following month. The end of that month is a Saturday, so the deadline moves to the next working day, ${longDateEn(leaseDeadlineFor(EX_START))} (Tax Procedure Code, Article 7(1)).`}
      </p>
      <p className="lg-p">{`No declaration is needed for farmland with a monthly rent of up to ${AGRI} (Article 2(1)). A short-term rental manager under Article 111 of Law 4446/2016 does not file one for short-term lets (Article 2(3)). Those come under the `}<Link href="/en/guides/short-term-rental-registry-greece" className="lp-link" style={LINK}>short-term rental registry</Link>.</p>
    </>,
  },
  {
    id: 'details', over: '2. Details', title: 'What do you need before you start?',
    body: <>
      <p className="lg-p">The form has five groups of details (AADE Decision POL.1162/2018, Article 4(1)). The fields in each group are shown in the template form of AADE Decision A.1139/2020:</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Landlords.</strong> Tax number (AFM), full name, share and capacity (such as owner or usufructuary) of each one.</li>
        <li><strong style={STRONG}>Tenants.</strong> Tax number (AFM) and full name. For a tax resident of another country with no Greek tax number, a passport or identity card.</li>
        <li><strong style={STRONG}>Lease.</strong> Type of lease, date the private lease agreement was signed, duration, start date and total monthly rent.</li>
        <li><strong style={STRONG}>Property.</strong> Type, ATAK (the property’s tax ID number), address, electricity supply number, floor area and floor.</li>
        <li><strong style={STRONG}>Energy certificate.</strong> Registration number and issue date of the Energy Performance Certificate.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>No tenant yet? All the steps are in <Link href="/en/guides/from-listing-to-lease-greece" className="lp-link" style={LINK}>From listing to lease in Greece</Link>.</p>
    </>,
  },
  {
    id: 'steps', over: '3. Step by step', title: 'How is the declaration filed?',
    body: <>
      <ol className="lg-ul">
        <li><strong style={STRONG}>Sign in</strong> to myAADE with your TAXISnet credentials and open AADE’s application for the lease declaration (Article 3(1) and (2)). Its full name is “Declaration of Information on Leases of Real Estate”.</li>
        <li><strong style={STRONG}>Fill in</strong> the required fields in each group, as listed above.</li>
        <li><strong style={STRONG}>Submit it as final.</strong> The declaration gets a unique registration number. The filing date is the day of final submission (Article 3(3)).</li>
        <li><strong style={STRONG}>Print</strong> the filing receipt, which proves the declaration to any public service (Article 4(2)).</li>
        <li><strong style={STRONG}>Wait for the tenant’s acceptance,</strong> described in the next section.</li>
      </ol>
      <p className="lg-p" style={{ marginTop: 16 }}>Where online filing is impossible, the declaration is filed on paper at the tax office (DOY) (Article 3(6)). Examples are an estate with no known heir, an owner who is a minor with a guardian, and bankruptcy.</p>
      <p className="lg-p">The declaration is filed only in AADE’s application, with your own credentials. PROPERWISE does not ask for TAXISnet credentials and does not use them.</p>
    </>,
  },
  {
    id: 'acceptance', over: '4. The tenant', title: 'How does the tenant accept the lease declaration?',
    body: <>
      <p className="lg-p">After final submission, the tenant is notified in their TAXISnet messages. They accept the declaration or reject it, giving reasons (Article 7).</p>
      <p className="lg-p">{`The tenant writes the declaration number on their income tax return to get the rent rebate, a yearly state payment to eligible tenants. If the lease declaration has not been filed by ${REBATE_BY} of the year of payment, as a rule the tenant does not get the rebate (Article 70(6) of ${lawEn(SOURCES.law5217.cite)}). Who qualifies and how much it is are in the guide `}<Link href="/en/guides/rent-rebate-greece" className="lp-link" style={LINK}>Rent rebate in Greece</Link>.</p>
    </>,
  },
  {
    id: 'changes', over: '5. Changes', title: 'How do you declare a change, a tacit renewal or the end of a lease?',
    body: <>
      <p className="lg-p">Every change to the terms, such as a new rent or an extension, is declared with an amending declaration by the end of the month after the date of the change (Article 1(1)). To work out the new rent after an increase, use the <Link href="/en/rent-increase-calculator" className="lp-link" style={LINK}>rent increase calculator</Link>.</p>
      <p className="lg-p"><strong style={STRONG}>Tacit renewal.</strong> When the lease term runs out and the tenant goes on using the property, and the landlord knows and does not object, the lease is treated as renewed for an indefinite period (Article 611 of the Civil Code). AADE Decision A.1139/2020 names tacit renewal and a change of rent among the agreements that need a declaration (Article 4).</p>
      <p className="lg-p">The end of the lease must be declared by the end of the month after it ends. If it is not, the lease is treated as still in force (AADE Decision A.1139/2020, Article 1). Before that decision, declaring the end was optional: POL.1162/2018 said that the landlord “may” declare it.</p>
      <GuideTable
        min="280px"
        caption="Example deadlines for a change and for the end of a lease"
        head={['What happens', 'Declare by']}
        rows={[
          [`New rent from ${longDateEn(EX_CHANGE)}`, longDateEn(leaseDeadlineFor(EX_CHANGE))],
          [`Lease ends on ${longDateEn(EX_END)}`, longDateEn(leaseDeadlineFor(EX_END))],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}>In the second example the deadline moves to the next working day, because the end of the following month is a Saturday (Tax Procedure Code, Article 7(1)).</p>
      <p className="lg-p">On the day the keys are returned, the condition of the property is recorded in a <Link href="/en/guides/property-handover-report-greece" className="lp-link" style={LINK}>handover report</Link>. For each month’s rent, the tenant can ask for a <Link href="/en/guides/rent-receipt-greece" className="lp-link" style={LINK}>rent receipt</Link>.</p>
    </>,
  },
  {
    id: 'late', over: '6. Late filing', title: 'What happens if the declaration is late?',
    body: <>
      <p className="lg-p">{`A late declaration is filed in the normal way, with a fine of ${FINE} for each breach (Tax Procedure Code, Article 53(1)). The tax office (DOY) charges the fine from the lists of late declarations it receives every month (AADE Decision POL.1162/2018, Article 5(2)). There is no fine when the delay is due to a proven technical failure, or when the late declaration concerns a minor (Tax Procedure Code, Article 53(13)).`}</p>
      <p className="lg-p">The lease declaration is not a tax return. Rent is declared and taxed through form E2, the property income schedule of the income tax return. The guide <Link href="/en/guides/greek-rental-income-tax-2026" className="lp-link" style={LINK}>Greek rental income tax in 2026</Link> shows the brackets and the standard deduction.</p>
    </>,
  },
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-lease-declaration" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Declaration of Information on Leases of Real Estate in Greece (AADE Decision POL.1162/2018)"
      intro={<p className="lg-p">This guide covers who files the declaration, the details you need, the filing steps and how the tenant accepts it. It then explains how to declare a change, a tacit renewal or the end of a lease, and what happens if the declaration is late.</p>}
      sections={SECTIONS}
      sources={[
        <>{'Who files, deadline, co-ownership, exceptions, filing, fields, penalties, acceptance: '}<a href={SOURCES.pol1162.url} {...EXT}>{`AADE Decision POL.1162/2018 (${gazette(SOURCES.pol1162.cite)})`}</a>{', Articles 1 to 7.'}</>,
        <>{'Mandatory declaration of the end of a lease (Article 1), tacit renewal and change of rent (Article 4) and the template form with its fields: '}<a href={SOURCES.a1139.url} {...EXT}>{`AADE Decision A.1139/2020 (${gazette(SOURCES.a1139.cite)})`}</a>{'.'}</>,
        <>{'Deadline moved when it falls on a non-working day (Article 7(1)) and fine for information declarations (Article 53(1)): Tax Procedure Code, '}<a href={SOURCES.kfd.url} {...EXT}>{lawCite(SOURCES.kfd.cite)}</a>{'. No fine for a late declaration that concerns a minor (Article 53(13)): '}<a href={SOURCES.law5301.url} {...EXT}>{lawCite(SOURCES.law5301.cite)}</a>{'.'}</>,
        <>{'Tacit renewal for an indefinite period: Article 611 of the '}<a href={`${SOURCES.civil.url}#page=${CIVIL_PAGES.leaseEnd}`} {...EXT}>{`Civil Code, Presidential Decree 456/1984 (${gazette(SOURCES.civil.cite)})`}</a>{', page 1941 of the Gazette.'}</>,
        <>{'The lease declaration as a condition for the rent rebate: Article 70(6) of '}<a href={SOURCES.law5217.url} {...EXT}>{lawCite(SOURCES.law5217.cite)}</a>{'.'}</>,
      ]}
      faq={FAQ} faqTitle="What people ask about the lease declaration"
      cta={{ over: 'Next step', title: 'From the lease to form E2', href: '/en/form-e2-guide', action: 'Fill in form E2',
        body: 'With the details of the lease, the E2 guide shows what goes in each column for the property and which code of form E1, the income tax return, the amount goes to.' }} />
  );
}
