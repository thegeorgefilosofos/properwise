import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { CIVIL_LEASE, CIVIL_PAGES, LAW_1703_UNTIL } from '@/lib/guides/leaseCivil';
import { LEASE_ARREARS } from '@/lib/guides/leaseArrears';
import { DEPOSIT_EXAMPLE as D, depositReturn } from '@/lib/guides/deposit';
import { SOURCES } from '@/lib/guides/sources';
import { gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { longDateEn } from '@/lib/i18n/en/dates';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { LegalForm } from '../../../LegalForm';
import { GuideSum } from '../../lazy';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// Ο οδηγός «Εγγύηση ενοικίου» στα αγγλικά: ίδιες ενότητες, ίδιο παράδειγμα
// (lib/guides/deposit.ts) και ίδιος υπολογισμός. Ισχύουν και εδώ όσα ο ελληνικός
// ΔΕΝ γράφει (κεφαλίδα του app/odigos/eggyisi-enoikiou/view.tsx).
const PATH = '/en/guides/rental-deposit-greece';
const EL = '/odigos/eggyisi-enoikiou';
const HANDOVER = '/en/guides/property-handover-report-greece';
const f = fmtFor('en');

const CAP_UNTIL = longDateEn(LAW_1703_UNTIL);
const MONTHS = CIVIL_LEASE.landlordDamageClaimMonths;
const EX = depositReturn(D.deposit, D.damage, D.unpaid);
const MEDIATION = longDateEn(LEASE_ARREARS.mediationFrom);

const H1 = 'Rental deposit in Greece: amount and return';
const TITLE = 'Rental deposit in Greece: how much and when you get it back';
const DESC = 'See how much deposit a landlord in Greece can ask for, what can be kept and when it must be returned. With letter templates and a calculator.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-deposit') });
}

const CLAUSE: readonly string[] = [
  'Deposit',
  '',
  'The tenant pays a deposit of ____________ euros today, by transfer to account ______________________.',
  '',
  'The deposit is not rent and does not cover the last month.',
  '',
  'The landlord returns it within ____ days of the day the property is handed back.',
  '',
  'The landlord deducts only unpaid rent, building charges and bills, and damage beyond ordinary use.',
  'For every amount deducted, the landlord gives a written breakdown and a receipt or invoice.',
];
const DEMAND: readonly string[] = [
  'To: ______________________',
  '',
  'On __/__/____ I handed back the property at ____________________________________________.',
  '',
  'At the start of the lease I paid you a deposit of ____________ euros.',
  '',
  'Please return it by __/__/____ to this account:',
  'IBAN ______________________________________.',
  '',
  'If you believe an amount should be kept, please send me a written breakdown with the receipts.',
  '',
  'Date and signature: ______________________',
];

const GLANCE: readonly GlanceFact[] = [
  { k: 'Amount', v: 'what you agree' },
  { k: 'Deadline', v: 'what the lease says' },
  { k: 'Ordinary wear', v: 'can’t be deducted' },
  { k: 'Claim for damage', v: `${MONTHS} months after handover` },
];

const FAQ: EnFaq[] = [
  {
    q: 'Can a landlord in Greece ask for more than two months’ deposit?',
    a: `Yes. The cap of ${CIVIL_LEASE.formerDepositCapMonths} months’ rent applied until ${CAP_UNTIL} (Law 1703/1987 and Law 2235/1994). Since then, the two sides agree the amount.`,
  },
  {
    q: 'Can I skip the last month’s rent and let the landlord keep the deposit?',
    a: 'Only if the landlord agrees. To set one amount off against another, both must already be due (Article 440 of the Civil Code). The deposit is returned at the end, so you can’t claim it before you leave.',
  },
  {
    q: 'Can the deposit be kept for repainting?',
    a: 'Not for ordinary wear. The tenant isn’t liable for wear that comes from the agreed use (Article 592 of the Civil Code). It is different if there is damage, such as large holes or strong colors that weren’t agreed.',
  },
  {
    q: 'Do I earn interest while the landlord holds the deposit?',
    a: 'Only if the lease says so. Interest is owed when the landlord is late in returning it, from the agreed day or from your written demand (Articles 340, 341 and 345 of the Civil Code).',
  },
  {
    q: 'The home was sold. Who returns my deposit?',
    a: 'If the lease is in a document with a certain date, the new owner takes over its rights and obligations, unless the lease says otherwise (Article 614 of the Civil Code). Ask the old and the new owner to confirm in writing who holds the deposit.',
  },
  {
    q: 'Is the deposit declared as income?',
    a: 'Form E2, the schedule of property income, takes the rent. If you keep part of the deposit for unpaid rent, ask your accountant how to declare it.',
  },
  {
    q: 'There is no written lease. Is the deposit lost?',
    a: 'No, as long as you can prove you paid it. The best proof is a bank transfer marked “deposit” or a signed receipt.',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

const QUICK = 'Greek law sets no maximum deposit today and no deadline for returning it. The lease decides. The landlord can deduct damage and unpaid amounts, '
  + `but not ordinary wear (Article 592 of the Civil Code). A claim for damage expires ${MONTHS} months after the property is handed back (Article 602). A landlord who returns the deposit late owes interest.`;

const SECTIONS = [
  {
    id: 'amount', over: '1. The amount', title: 'How much deposit can a landlord ask for?',
    body: <>
      <p className="lg-p">{`As much as the two sides agree. It is usually one or two months’ rent. The old cap of ${CIVIL_LEASE.formerDepositCapMonths} months stopped applying after ${CAP_UNTIL}.`}</p>
      <p className="lg-p">The law sets neither an amount nor a deadline, so everything depends on the lease. Write down the amount, the days for returning it and what can be deducted:</p>
      <LegalForm label="Deposit clause for the lease" lines={CLAUSE} lang="en" />
      <p className="lg-p" style={{ marginTop: 16 }}>If the other side reads Greek, the Greek version of this page has the same texts in Greek, ready to copy.</p>
    </>,
  },
  {
    id: 'deductions', over: '2. Deductions', title: 'What can the landlord keep?',
    body: <>
      <GuideTable
        min="300px"
        caption="Can it be deducted from the deposit?"
        head={['What', 'Deducted']}
        rows={[
          ['Ordinary wear', 'no'],
          ['Damage beyond ordinary use', 'yes, at cost'],
          ['Unpaid bills', 'yes'],
          ['Unpaid rent', 'check the lease'],
          ['Handing back late', 'yes'],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}><strong style={STRONG}>Wear or damage?</strong> Faded walls and worn parquet are use. A broken door and a burnt worktop are damage. A <Link href={HANDOVER} className="lp-link" style={LINK}>handover report</Link> and photos from the first day prove the difference. For damage during the lease, see <Link href="/en/guides/who-pays-for-repairs-rental-greece" className="lp-link" style={LINK}>who pays for the repair</Link>.</p>
      <p className="lg-p"><strong style={STRONG}>Unpaid rent.</strong> Many leases say that the deposit can’t be set off against rent. In that case, ask a lawyer before you keep it.</p>
      <p className="lg-p"><strong style={STRONG}>The tenant stayed on.</strong> They owe the agreed rent for as long as they keep the home after the lease ends (Article 601 of the Civil Code).</p>
    </>,
  },
  {
    id: 'calculation', over: '3. Calculation', title: 'How much is returned?',
    body: <>
      <p className="lg-p">{`In the example, ${f.feWhole(D.damage)} for damage and ${f.feWhole(D.unpaid)} for building charges are deducted from ${f.feWhole(D.deposit)}. The tenant gets back ${f.feWhole(EX.back)}. Enter your own amounts:`}</p>
      <GuideSum kind="deposit" lang="en" />
    </>,
  },
  {
    id: 'deadline', over: '4. The deadline', title: 'When must the deposit be returned?',
    body: <>
      <p className="lg-p">On the day the lease sets. Once it passes, the landlord also owes default interest (Articles 341 and 345 of the Civil Code).</p>
      <p className="lg-p">If the lease sets no day, interest runs from when you ask for the deposit in writing (Article 340). That is why the message in the next section has a date.</p>
      <p className="lg-p"><strong style={STRONG}>For the landlord:</strong>{` a claim for wear and damage expires ${MONTHS} months after you take the home back (Article 602). Record the damage on the day of the handover.`}</p>
    </>,
  },
  {
    id: 'dispute', over: '5. Dispute', title: 'The landlord won’t return the deposit. What do I do?',
    body: <>
      <p className="lg-p">Ask for it in writing, with a date and your IBAN:</p>
      <LegalForm label="Request to return the deposit" lines={DEMAND} lang="en" />
      <p className="lg-p" style={{ marginTop: 16 }}>If there is no answer, the next step is a formal notice (exodiko) through a lawyer. After that comes a lawsuit.</p>
      <p className="lg-p">{`From ${MEDIATION}, lawsuits over leases need a mediation session first (${lawEn(SOURCES.law5344.cite)}).`}</p>
    </>,
  },
];

type Source = { cite: string; url: string };
const gazette = (s: Source) => gazetteEn(/\(([^)]*)\)/.exec(s.cite)?.[1] ?? '');
const law = (s: Source) => `${lawEn(s.cite)} (${gazette(s)})`;
const src = (s: Source, page: number, text: string) =>
  <a href={`${s.url}#page=${page}`} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>{text}</a>;
const CIVIL = `Civil Code, Presidential Decree 456/1984 (${gazette(SOURCES.civil)})`;

const SOURCE_LINES = [
  <>{'Wear from use (Article 592), staying on after the lease (601) and the time limit for damage (602): '}{src(SOURCES.civil, CIVIL_PAGES.leaseDuties, CIVIL)}{', pp. 1940 and 1941.'}</>,
  <>{'Demand, agreed day and default interest (Articles 340, 341 and 345): '}{src(SOURCES.civil, CIVIL_PAGES.default, 'Civil Code')}{', p. 1927.'}</>,
  <>{'Set-off (Articles 440 and 441): '}{src(SOURCES.civil, CIVIL_PAGES.setOff, 'Civil Code')}{', p. 1932. Sale of the property (Article 614): '}{src(SOURCES.civil, CIVIL_PAGES.leaseEnd, 'Civil Code')}{', p. 1941.'}</>,
  <>{'The old cap on deposits (Article 2(2)): '}{src(SOURCES.law1703, 1, law(SOURCES.law1703))}{`. In force until ${CAP_UNTIL} (Article 1(1)): `}{src(SOURCES.law2235, 1, law(SOURCES.law2235))}{'.'}</>,
  <>{'Mediation in lawsuits over leases: Articles 15 and 217 of '}{src(SOURCES.law5344, 13, law(SOURCES.law5344))}{', pp. 8085 and 8163.'}</>,
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-deposit" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Rental deposits for homes in Greece: amount, deductions and return"
      intro={null}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      faq={FAQ} faqTitle="What people ask about the deposit"
      cta={{ over: 'Next step', title: 'Record the condition of the home from day one', href: HANDOVER, action: 'Handover report template',
        body: 'With a report and photos, the deposit doesn’t turn into a dispute. The template also covers handing the home back at the end.' }} />
  );
}
