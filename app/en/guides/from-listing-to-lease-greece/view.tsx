import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { FIRST_MONTH_BANK_RECEIPT, FIRST_YEAR_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { INFO_DECL_FINE } from '@/lib/guides/kfd';
import { CIVIL_LEASE, CIVIL_PAGES } from '@/lib/guides/leaseCivil';
import { leaseDeadlineFor } from '@/lib/guides/leaseRules';
import { PEA_PAGES, PEA_RULES } from '@/lib/guides/pea';
import { SOURCES } from '@/lib/guides/sources';
import { countEn, gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { longDateEn } from '@/lib/i18n/en/dates';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { LegalForm } from '../../../LegalForm';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// Ο οδηγός «Από την αγγελία στο μισθωτήριο» στα αγγλικά: ίδια βήματα, ίδιοι αριθμοί από τις
// ίδιες σταθερές. Ισχύουν και εδώ όσα ο ελληνικός ΔΕΝ γράφει (κεφαλίδα του
// app/odigos/apo-tin-aggelia-sto-misthotirio/view.tsx).
const PATH = '/en/guides/from-listing-to-lease-greece';
const EL = '/odigos/apo-tin-aggelia-sto-misthotirio';
const DECLARE = '/en/guides/declare-a-lease-in-greece';
const f = fmtFor('en');

const FINE = f.feWhole(INFO_DECL_FINE);
const MIN_YEARS = countEn(CIVIL_LEASE.residentialMinYears);
const PEA_YEARS = countEn(PEA_RULES.maxYears);
const SQM = `${PEA_RULES.exemptBelowSqm}\u00a0m²`;
const BANK_FROM = longDateEn(`${FIRST_YEAR_BANK_RECEIPT}-${String(FIRST_MONTH_BANK_RECEIPT).padStart(2, '0')}-01`);
const DEDUCTION = f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const EX_START = '2027-02-01';
const EX_DUE = leaseDeadlineFor(EX_START);

const H1 = 'From listing to lease in Greece';
const TITLE = 'Renting out a home in Greece: steps from listing to lease';
const DESC = 'Renting out a home in Greece? Energy certificate, listing, lease, deposit, lease declaration and first rent, in order, with a checklist to copy.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-listing-to-lease') });
}

const CHECKLIST: readonly string[] = [
  'FROM LISTING TO LEASE',
  '',
  'Before the listing',
  '[ ] Valid Energy Performance Certificate (PEA)',
  '[ ] Energy class in the listing',
  '[ ] Photos, floor area, floor, rent',
  '',
  'Before signing',
  '[ ] I showed the certificate to the prospective tenant',
  '[ ] We agreed rent, term, increases, deposit, building charges',
  '[ ] The lease has both sides’ names, tax numbers and signatures',
  '',
  'On the day of the keys',
  '[ ] Handover report with meters, keys and photos',
  '[ ] The deposit reached my account, marked “deposit”',
  '[ ] I gave the certificate to the tenant',
  '',
  'By the end of the following month',
  '[ ] Lease declaration on myAADE, with the certificate’s number',
  '',
  'Every month',
  '[ ] Rent into my bank account',
];

const GLANCE: readonly GlanceFact[] = [
  { k: 'Before the listing', v: 'energy certificate' },
  { k: 'Home lease term', v: `at least ${MIN_YEARS} years` },
  { k: 'Lease declaration', v: 'end of the following month' },
  { k: 'Late declaration', v: `${FINE} fine` },
];

const FAQ: EnFaq[] = [
  {
    q: 'Does a small apartment need an energy certificate?',
    a: `Yes. The exemption is for a stand-alone building under ${SQM}, not for an apartment inside a larger building (Articles 4 and 12 of Law 4122/2013).`,
  },
  {
    q: 'I have a certificate from the previous tenant. Do I need a new one?',
    a: `No, if it is still valid. It lasts up to ${PEA_YEARS} years and ends earlier after a major renovation (Article 11(6) of Law 4122/2013). The expiry date is on the certificate.`,
  },
  {
    q: 'Can we agree that no energy certificate is needed?',
    a: 'No. The law doesn’t allow the two sides to rule it out (Article 12(5) of Law 4122/2013).',
  },
  {
    q: 'Does a storage space need an energy certificate?',
    a: 'A building or space used as a warehouse or storage doesn’t (Articles 4 and 12 of Law 4122/2013). An energy inspector confirms it.',
  },
  {
    q: 'We signed a lease for one year. Is that valid?',
    a: `A home lease applies for at least ${MIN_YEARS} years, even if it says less. A shorter term can only be agreed later, in a notarial deed (Article 2(1) of Law 1703/1987).`,
  },
  {
    q: 'Does the lease need a notary?',
    a: 'For an ordinary home lease, a private agreement with both signatures is enough. The lease is declared on myAADE even if the agreement is verbal.',
  },
  {
    q: 'How much deposit do I ask for?',
    a: 'What you both agree. The law currently sets no amount and no deadline for returning it, so write both in the lease.',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

const QUICK = 'First get the energy certificate, because a listing in Greece must state the energy class (Article 12 of Law 4122/2013). Then sign the lease, hand over the home with a report and take the deposit. '
  + `Declare the lease on myAADE by the end of the following month, or the fine is ${FINE}. The rent goes into your bank account.`;

const SECTIONS = [
  {
    id: 'checklist', over: '1. The order', title: 'What comes first and what comes next?',
    body: <>
      <GuideTable
        min="300px"
        caption="The six steps"
        head={['Step', 'When']}
        rows={[
          ['Energy certificate (PEA)', 'before the listing'],
          ['Listing with the energy class', 'once you have the certificate'],
          ['Lease', 'before you give the keys'],
          ['Handover and deposit', 'on the day of the keys'],
          ['Lease declaration', 'by the end of the following month'],
          ['First rent', 'on the day you agreed'],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}>The same list in detail, to tick off:</p>
      <LegalForm label="Owner’s checklist" lines={CHECKLIST} lang="en" />
    </>,
  },
  {
    id: 'certificate', over: '2. Before the listing', title: 'Why do I need the energy certificate first?',
    body: <>
      <p className="lg-p">Because the listing must state the energy class, and that comes only from the certificate (Article 12(4) of Law 4122/2013). In Greek it is called PEA. An energy inspector issues it after inspecting the home.</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Required</strong> for every new tenant, in long-term lets, short-term lets and sublets.</li>
        <li><strong style={STRONG}>You show it</strong> to the prospective tenant and give it to the one who rents.</li>
        <li><strong style={STRONG}>{`It lasts up to ${PEA_YEARS} years.`}</strong> If yours is still valid, you don’t need a new one.</li>
      </ul>
    </>,
  },
  {
    id: 'lease', over: '3. The lease', title: 'What should the lease say?',
    body: <>
      <ul className="lg-ul">
        <li>Both sides’ names and Greek tax numbers (AFM).</li>
        <li>Address, floor, floor area and electricity supply number.</li>
        <li>Rent, payment day and bank account.</li>
        <li>{`Start and end. A home lease applies for at least ${MIN_YEARS} years.`}</li>
        <li>When the rent goes up and by how much.</li>
        <li>The deposit, when it is returned and what can be deducted.</li>
        <li>Who pays building charges and repairs.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>There are clauses to copy for the <Link href="/en/guides/rental-deposit-greece" className="lp-link" style={LINK}>deposit</Link> and the <Link href="/en/guides/shared-building-charges-greece" className="lp-link" style={LINK}>building charges</Link>. For breakdowns, see <Link href="/en/guides/who-pays-for-repairs-rental-greece" className="lp-link" style={LINK}>who pays for each repair</Link>.</p>
    </>,
  },
  {
    id: 'handover', over: '4. The keys', title: 'What do I do on handover day?',
    body: <>
      <p className="lg-p">Write down together the condition of the home, the meter readings and how many keys you give. Take photos and both sign the <Link href="/en/guides/property-handover-report-greece" className="lp-link" style={LINK}>handover report</Link>.</p>
      <p className="lg-p">It is better to receive the deposit by bank, separately from the first rent and marked “deposit”. That way it is clear what each amount is.</p>
    </>,
  },
  {
    id: 'declaration', over: '5. The declaration', title: 'By when do I declare the lease?',
    body: <>
      <p className="lg-p">{`By the end of the month after the lease starts, on myAADE. A lease that starts on ${longDateEn(EX_START)} is declared by ${longDateEn(EX_DUE)}. A late declaration carries a ${FINE} fine (Article 53 of the Tax Procedure Code).`}</p>
      <p className="lg-p">Have the certificate’s protocol number ready: it must go in the declaration (Article 12(8) of Law 4122/2013). You also need the tenant’s tax number, the property’s ATAK number and the electricity supply number.</p>
      <p className="lg-p">Every step of the form is in <Link href={DECLARE} className="lp-link" style={LINK}>Declaring a lease in Greece</Link>.</p>
    </>,
  },
  {
    id: 'first-rent', over: '6. The first rent', title: 'How do I collect the rent?',
    body: <>
      <p className="lg-p">{`Into your own bank account. From ${BANK_FROM}, the ${DEDUCTION} deduction on home rent applies only when the rent is paid into a bank (Article 210 of Law 5222/2025).`}</p>
      <p className="lg-p">See what changes with <Link href="/en/guides/rent-paid-through-a-bank" className="lp-link" style={LINK}>rent paid through a bank</Link> and when you need a <Link href="/en/guides/rent-receipt-greece" className="lp-link" style={LINK}>rent receipt</Link>.</p>
    </>,
  },
];

type Source = { cite: string; url: string };
const gazette = (s: Source) => gazetteEn(/\(([^)]*)\)/.exec(s.cite)?.[1] ?? '');
const law = (s: Source) => `${lawEn(s.cite)} (${gazette(s)})`;
const src = (s: Source, text: string, page?: number) =>
  <a href={page ? `${s.url}#page=${page}` : s.url} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>{text}</a>;

const SOURCE_LINES = [
  <>{'Energy certificate in the lease, the listing and the declaration: Article 12 of Law 4122/2013, as replaced by Article 65 of '}{src(SOURCES.law4685, law(SOURCES.law4685), PEA_PAGES.lease)}{', pp. 1550 and 1551. Exempt buildings (Article 4(7)): '}{src(SOURCES.law4685, lawEn(SOURCES.law4685.cite), PEA_PAGES.exempt)}{', p. 1547.'}</>,
  <>{'How long the certificate lasts: Article 11(6) of Law 4122/2013, as replaced by Article 32 of '}{src(SOURCES.law4843, law(SOURCES.law4843), PEA_PAGES.validity)}{', p. 10430.'}</>,
  <>{'Minimum term of a home lease: Article 2(1) of Law 1703/1987, as replaced by Article 1(5) of '}{src(SOURCES.law2235, law(SOURCES.law2235))}{'.'}</>,
  <>{'Condition of the home at handover and at the end (Articles 575 and 599 of the Civil Code): '}{src(SOURCES.civil, `Presidential Decree 456/1984 (${gazette(SOURCES.civil)})`, CIVIL_PAGES.leaseStart)}{', pp. 1939 and 1940.'}</>,
  <>{'Lease declaration, deadline and fields: '}{src(SOURCES.pol1162, `AADE Decision POL.1162/2018 (${gazette(SOURCES.pol1162)})`)}{'. Fine (Article 53(1)): '}{src(SOURCES.kfd, law(SOURCES.kfd))}{'.'}</>,
  <>{'Rent paid through a bank (Article 210): '}{src(SOURCES.law5222, law(SOURCES.law5222))}{'. Start date: '}{src(SOURCES.a1187, `AADE Decision A.1187/2026 (${gazette(SOURCES.a1187)})`)}{'.'}</>,
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-listing-to-lease" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="The steps for an owner to rent out a home in Greece: energy certificate, listing, lease, deposit, declaration and collecting rent"
      intro={null}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      faq={FAQ} faqTitle="What first-time landlords ask"
      cta={{ title: 'What is left after tax', href: '/en/rental-income-tax-calculator', action: 'Calculate rental income tax',
        body: 'Before you put the rent in the listing, see how much tax is due and what is left at the end of the year.' }} />
  );
}
