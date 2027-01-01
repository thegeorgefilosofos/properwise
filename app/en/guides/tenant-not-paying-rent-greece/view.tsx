import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { incomeTaxDeadline } from '@/lib/onboarding/firstTax';
import { CIVIL_LEASE, CIVIL_PAGES, limitationEnd } from '@/lib/guides/leaseCivil';
import { LEASE_RETURN as R } from '@/lib/guides/leaseReturn';
import { LEASE_ARREARS as A, arrearsDates } from '@/lib/guides/leaseArrears';
import { SOURCES } from '@/lib/guides/sources';
import { gazetteEn, kyaWithGazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { longDateEn } from '@/lib/i18n/en/dates';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { LegalForm } from '../../../LegalForm';
import { ArrearsDates } from '../../../odigos/o-enoikiastis-den-plironei/ArrearsDates';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Ο ενοικιαστής δεν πληρώνει» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Οι προθεσμίες, οι αμοιβές και οι ημερομηνίες από τα lib/guides/leaseReturn.ts,
// leaseArrears.ts και leaseCivil.ts, η προθεσμία της δήλωσης από το φορολογικό
// ημερολόγιο. Οι αριθμοί άρθρων και σελίδων είναι γραμμένοι με το χέρι και στον
// ελληνικό οδηγό. Ισχύουν και εδώ όσα εκείνος ΔΕΝ γράφει (βλ. την κεφαλίδα του).
//
// Ο υπολογιστής ημερομηνιών και το υπόδειγμα είναι τα ίδια με του ελληνικού (`lang`).
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/tenant-not-paying-rent-greece';
const EL = '/odigos/o-enoikiastis-den-plironei';
const E2_GUIDE = '/en/form-e2-guide';
const f = fmtFor('en');

const NOTICE = `${R.arrearsNoticeDays} days`;
const ENFORCE = `${R.arrearsEnforceDays} days`;
/** Rent declared in 2027: the deadline comes from the tax calendar. */
const TAX_YEAR = 2026;
const TAX = incomeTaxDeadline('rent_long', TAX_YEAR);
const TAX_BY = TAX && TAX.confidence === 'statutory' ? `by ${longDateEn(TAX.date)}` : 'by the filing deadline';
const CLAIM_UNTIL = longDateEn(limitationEnd(TAX_YEAR, CIVIL_LEASE.rentClaimYears));
const EX_SERVED = `${TAX_YEAR + 1}-01-07`;
const EX = arrearsDates(EX_SERVED);
const [FEE_NEAR, , , FEE_FAR] = A.serviceFees;
const MEDIATION = longDateEn(A.mediationFrom);

const H1 = 'Your tenant in Greece is not paying: step by step';
const DESC =
  `Eviction for unpaid rent in Greece starts with a formal notice and ${NOTICE} to pay, then an order enforced after ${ENFORCE}. See the steps and costs.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: 'Tenant not paying rent in Greece: eviction step by step', description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-tenant-not-paying') });
}

const REMINDER: readonly string[] = [
  'Good morning,',
  'the rent has not reached my account yet.',
  '',
  'Month: ______________',
  'Amount: ______________ euros',
  'Due date: __/__/____',
  '',
  'When will you make the payment?',
];

const GLANCE: readonly GlanceFact[] = [
  { k: 'First step', v: 'notice served by bailiff' },
  { k: 'Then', v: `wait ${NOTICE}` },
  { k: 'Next', v: 'eviction order' },
  { k: 'Enforcement', v: `${ENFORCE} after service` },
];

const FAQ: EnFaq[] = [
  {
    q: 'How many unpaid rents does it take to evict a tenant?',
    a: 'The law sets no number. It speaks of late payment through wilful default, dystropia in Greek (Article 637 of the Code of Civil Procedure). Whether that is the case is decided by whoever issues the order.',
  },
  {
    q: 'The tenant paid within the notice period. What happens?',
    a: 'No order is issued, as long as a document proves the payment. The exception is repeated late payment through wilful default. The next time, no new notice is needed (Article 637 of the Code of Civil Procedure).',
  },
  {
    q: 'Who issues the eviction order?',
    a: `For applications filed from ${longDateEn(A.lawyerIssuesFrom)}, a lawyer from the bar association’s list. This is not your own lawyer, who files the application.`,
  },
  {
    q: 'When do I pay the fee for the eviction order, and is there VAT?',
    a: `You pay it in advance to the bar association and file the receipt with the application. It is ${f.feWhole(A.orderFee)}, or ${f.feWhole(A.orderWithRentFee)} if you also claim the rent. No VAT is charged on it (Article 4 of Decision 2124/2026, Government Gazette B 2497/2026).`,
  },
  {
    q: 'Can the tenant stop the eviction?',
    a: `The tenant has ${R.objectionWorkingDays} working days from service of the order to file an objection (anakopi). The objection doesn’t stop enforcement on its own. A stay is needed too, which a judge grants on a separate application (Articles 640 and 643 of the Code of Civil Procedure).`,
  },
  {
    q: 'Can I change the locks or cut off the electricity?',
    a: 'Don’t do it. Only a court bailiff can carry out an eviction (Article 943 of the Code of Civil Procedure). Anyone who enforces their own right arbitrarily risks a criminal complaint for taking the law into their own hands and, if they enter the home, for breach of domestic peace (Articles 331 and 334 of the Penal Code).',
  },
  {
    q: 'Do I pay tax on rent I never received?',
    a: 'No, if by the deadline for the tax return an order or a judgment has been issued, or a lawsuit has been filed and served. A formal notice alone is not enough, and neither is an application for an order that has not been issued yet (Article 39(4) of the Income Tax Code).',
  },
  {
    q: 'The tenant has left and owes rent. How long can I claim it?',
    a: `For ${CIVIL_LEASE.rentClaimYears} years from the end of the year (Articles 250 and 253 of the Civil Code). Claims for ${TAX_YEAR} rent become time-barred on ${CLAIM_UNTIL}.`,
  },
  {
    q: 'Do the same rules apply to a shop or an office?',
    a: 'The eviction order is the same for every property. The difference is a home that serves as the family residence: there, notice of termination is also served on the tenant’s spouse.',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

const QUICK = `If a tenant stops paying, have a court bailiff serve a notice. If ${NOTICE} pass unpaid, your lawyer applies for an eviction order. `
  + `It is enforced at the earliest ${ENFORCE} after service (Articles 637 and 640 of the Code of Civil Procedure). `
  + `If the notice is served on ${longDateEn(EX_SERVED)}, you can apply from ${longDateEn(EX.apply)}.`;

const SECTIONS = [
  {
    id: 'first-days', over: '1. The first days', title: 'What do I do as soon as the rent is late?',
    body: <>
      <p className="lg-p">Write the same week. A short message gives the tenant a chance to answer and leaves a written record.</p>
      <LegalForm lines={REMINDER} label="Rent reminder message" lang="en" />
      <p className="lg-p" style={{ marginTop: 16 }}>If your tenant reads Greek, the Greek version of this page has the same message in Greek, ready to copy.</p>
      <p className="lg-p">Start collecting what the lawyer will ask for:</p>
      <ul className="lg-ul">
        <li>The lease and the tenant’s acceptance of the lease declaration, which is filed online with AADE, the Greek tax authority.</li>
        <li>The bank account statements showing what has been paid.</li>
        <li>Which months are missing, with the amount and due date of each.</li>
        <li>Unpaid building charges (koinochrista) and utility bills.</li>
      </ul>
    </>,
  },
  {
    id: 'formal-notice', over: '2. Formal notice', title: 'The tenant still hasn’t paid. What is the next step?',
    body: <>
      <p className="lg-p">A written demand for payment, known in Greek as an exodiko. A lawyer drafts it and a court bailiff (dikastikos epimelitis), the officer who serves legal documents and carries out evictions, serves it on the tenant. Without it you can’t apply for an eviction order (Article 637 of the Code of Civil Procedure).</p>
      <p className="lg-p">{`From the day of service the tenant has ${NOTICE} to pay. If they pay, the process stops, unless they are repeatedly late.`}</p>
      <p className="lg-p"><strong style={STRONG}>If you also want to end the lease,</strong>{' you can give notice of termination under Article 597 of the Civil Code. For a lease of one year or more, the notice period is at least one month. A term in the lease that shortens it is void (Article 598). If the property is a family residence and you have been told so, the termination must also be served on the tenant’s spouse, or it is void (Article 612A).'}</p>
    </>,
  },
  {
    id: 'eviction-order', over: '3. Eviction order', title: 'How is the order issued and when is it enforced?',
    body: <>
      <p className="lg-p">{`Your lawyer files an application with the lease and the bailiff’s report that the notice was served. The order (diatagi apodosis) is issued by another lawyer, from the bar association’s list, within ${A.issueDays} days of being assigned the case. In the same application you can also claim the rent, building charges and utility bills, if documents prove them (Article 645 of the Code of Civil Procedure).`}</p>
      <p className="lg-p">{`The order is served on the tenant. It is enforced once ${ENFORCE} have passed (Article 640 of the Code of Civil Procedure).`}</p>
      <ArrearsDates initial={EX_SERVED} lang="en" />
      <p className="lg-p" style={{ marginTop: 16 }}>{`These dates follow from the time limits in the rules. They are not a forecast. They assume that the application is filed on the first possible day, that the lawyer takes the full ${A.issueDays} days and that the order is served as soon as it is issued. Public holidays, requests for clarification or an objection push the dates back.`}</p>
    </>,
  },
  {
    id: 'cost', over: '4. Cost', title: 'How much does an eviction cost?',
    body: <>
      <GuideTable
        min="300px"
        caption="Amounts set by ministerial decision"
        head={['What', 'Amount']}
        rows={[
          ['Issuing the eviction order', f.feWhole(A.orderFee)],
          ['Issuing it together with a claim for rent', f.feWhole(A.orderWithRentFee)],
          ['Each service of a document', `${f.feWhole(FEE_NEAR)} to ${f.feWhole(FEE_FAR)}`],
          ['Eviction by the bailiff', `from ${f.feWhole(A.evictionFee)}`],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}>No VAT is charged on the amounts for the order. The fee for serving a document depends on the distance. The eviction fee can go up by agreement, depending on how difficult it is. Your own lawyer’s fee is a matter of agreement: ask for it in writing before you start.</p>
    </>,
  },
  {
    id: 'tax', over: '5. Tax', title: 'How do I avoid tax on rent I never received?',
    body: <>
      <p className="lg-p">{`For ${TAX_YEAR} rent, one of these must exist ${TAX_BY}:`}</p>
      <ul className="lg-ul">
        <li>An eviction order or a payment order that has been issued.</li>
        <li>A court judgment for eviction or awarding the rent.</li>
        <li>A lawsuit that has been filed and served.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}><strong style={STRONG}>Applying for an order is not enough.</strong>{' What counts is the day it was issued. If you start in the last few weeks, you risk paying tax on money you never received.'}</p>
      <p className="lg-p">Copies are submitted to AADE before the tax return. The amounts go in the column for uncollected rent on form E2, the schedule of property income. If you collect them later, they are taxed then. The <Link href={E2_GUIDE} className="lp-link" style={LINK}>form E2 guide</Link> shows how to fill it in.</p>
    </>,
  },
  {
    id: 'what-to-avoid', over: '6. What to avoid', title: 'What am I not allowed to do?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Evict the tenant yourself.</strong> Only a court bailiff can carry out an eviction.</li>
        <li><strong style={STRONG}>Enter the home without the tenant’s permission.</strong> It is a criminal offence (Article 334 of the Penal Code).</li>
        <li><strong style={STRONG}>Threaten the tenant.</strong> This is punishable too (Article 330).</li>
        <li><strong style={STRONG}>Keep the tenant’s belongings.</strong> Even in an eviction, the tenant collects them or they are put into safekeeping.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}><strong style={STRONG}>What about the deposit?</strong>{' First check what the lease says. If it says that the deposit can’t be set off against rent, ask your lawyer before you keep it. The rest is in '}<Link href="/en/guides/rental-deposit-greece" className="lp-link" style={LINK}>Rental deposit in Greece</Link>.</p>
    </>,
  },
  {
    id: 'lawsuit', over: '7. Lawsuit', title: `What changes from ${MEDIATION}?`,
    body: <p className="lg-p">{`Instead of applying for an order, you can file a lawsuit, for example when there is no written proof of the lease. From ${MEDIATION}, lawsuits over leases need a mediation session first (${lawEn(SOURCES.law5344.cite)}). The law speaks of lawsuits. It doesn’t mention the eviction order.`}</p>,
  },
];

type Source = { cite: string; url: string };
const gazette = (s: Source) => gazetteEn(/\(([^)]*)\)/.exec(s.cite)?.[1] ?? '');
const number = (s: Source) => /\d+\/\d{4}/.exec(s.cite)?.[0] ?? '';
const law = (s: Source) => `${lawEn(s.cite)} (${gazette(s)})`;
const src = (s: Source, page: number, text: string) =>
  <a href={`${s.url}#page=${page}`} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>{text}</a>;

const SOURCE_LINES = [
  <>{'Demand for payment, order and enforcement (Articles 637 and 640 of the Code of Civil Procedure): Article 37 of '}{src(SOURCES.law5303, 55, law(SOURCES.law5303))}{', pp. 3259 and 3260. Family residence (Article 612A of the Civil Code): Article 7, p. 3248.'}</>,
  <>{'Who issues the order (Article 638 of the Code of Civil Procedure): Article 73 of '}{src(SOURCES.law5221, 27, law(SOURCES.law5221))}{', p. 3405. Start date: '}{src(SOURCES.law5264, 47, law(SOURCES.law5264))}{', p. 6821.'}</>,
  <>{'Stay of enforcement (Article 643 of the Code of Civil Procedure): Article 33 of '}{src(SOURCES.law5282, 16, law(SOURCES.law5282))}{', p. 784. Amounts claimed together (Article 645): '}{src(SOURCES.law4335, 22, law(SOURCES.law4335))}{', p. 816.'}</>,
  <>{'Eviction by a court bailiff (Article 943): '}{src(SOURCES.pd503, 69, `Code of Civil Procedure, Presidential Decree ${number(SOURCES.pd503)} (${gazette(SOURCES.pd503)})`)}{', p. 3431.'}</>,
  <>{'Termination for late payment (Articles 597 and 598) and limitation period (Articles 250 and 253): '}{src(SOURCES.civil, CIVIL_PAGES.leaseDuties, `Civil Code, Presidential Decree ${number(SOURCES.civil)} (${gazette(SOURCES.civil)})`)}{', pp. 1940 and 1922.'}</>,
  <>{'Uncollected rent (Article 39(4) of the Income Tax Code): Article 11 of '}{src(SOURCES.law4346, 6, law(SOURCES.law4346))}{'. Supporting documents and the column of form E2: '}{src(SOURCES.a1062, 13, `AADE Decision A.${number(SOURCES.a1062)} (${gazette(SOURCES.a1062)})`)}{', p. 12591.'}</>,
  <>{'Fee and time limit for issuing the order: '}{src(SOURCES.ya2124, 3, `Decision ${number(SOURCES.ya2124)} (${gazette(SOURCES.ya2124)})`)}{'. Bailiffs’ fees: '}{src(SOURCES.kya21798, 1, kyaWithGazetteEn(SOURCES.kya21798.cite))}{', pp. 8363 and 8364.'}</>,
  <>{'Taking the law into one’s own hands (Article 331 of the Penal Code): '}{src(SOURCES.law4855, 29, law(SOURCES.law4855))}{'. Unlawful coercion and domestic peace (Articles 330 and 334): '}{src(SOURCES.law4619, 46, law(SOURCES.law4619))}{'.'}</>,
  <>{'Mediation in lawsuits over leases: Articles 15 and 217 of '}{src(SOURCES.law5344, 13, law(SOURCES.law5344))}{', pp. 8085 and 8163.'}</>,
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-tenant-not-paying" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Eviction order for late payment of rent in Greece (Articles 637 to 645 of the Code of Civil Procedure)"
      intro={null}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      faq={FAQ} faqTitle="What owners ask"
      cta={{ title: 'Unpaid rent on form E2', href: E2_GUIDE, action: 'Open the form E2 guide',
        body: 'See which column of form E2 takes the rent you collected and which takes the rent you never received.' }} />
  );
}
