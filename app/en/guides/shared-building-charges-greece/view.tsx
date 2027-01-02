import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { CIVIL_PAGES } from '@/lib/guides/leaseCivil';
import {
  CLOSED_FLAT_EXAMPLE as FLAT, CLOSED_FLAT_MIN_MONTHS, HEATING_EXAMPLE, HEATING_STUDY_FROM, PROPERTY_CODE_READ_AT,
  SHARE_EXAMPLE as SHARE, closedFlatShare, shareOf,
} from '@/lib/guides/buildingCharges';
import { SOURCES } from '@/lib/guides/sources';
import { gazetteEn, lawEn, countEn } from '@/lib/i18n/en/guides/cite';
import { longDateEn } from '@/lib/i18n/en/dates';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { LegalForm } from '../../../LegalForm';
import { GuideSum } from '../../lazy';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// Ο οδηγός «Κοινόχρηστα» στα αγγλικά: ίδιες ενότητες, ίδια παραδείγματα από το
// lib/guides/buildingCharges.ts. Ισχύουν και εδώ όσα ο ελληνικός ΔΕΝ γράφει
// (κεφαλίδα του app/odigos/koinoxrista-polykatoikias/view.tsx).
const PATH = '/en/guides/shared-building-charges-greece';
const EL = '/odigos/koinoxrista-polykatoikias';
const f = fmtFor('en');

const CLOSED = closedFlatShare(FLAT);
const STUDY_YEAR = HEATING_STUDY_FROM.slice(0, 4);

const H1 = 'Building charges in Greece: who pays what';
const TITLE = 'Building charges in Greece (koinochrista): who pays what';
const DESC = 'See who pays for cleaning, heating, the elevator and the reserve fund in a Greek apartment building and what an empty apartment owes.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-building-charges') });
}

const CLAUSE: readonly string[] = [
  'Building charges',
  '',
  'The tenant pays the charges for use: cleaning, shared electricity and water, heating, routine elevator maintenance and the management fee.',
  '',
  'The landlord pays for repairs and replacements, works on the building, building insurance and the reserve fund.',
  '',
  'The tenant pays the building manager directly and keeps the receipts.',
];

const GLANCE: readonly GlanceFact[] = [
  { k: 'Use', v: 'usually the tenant' },
  { k: 'Works and repairs', v: 'usually the owner' },
  { k: 'How it is split', v: 'building rules' },
  { k: 'Towards the building', v: 'the owner' },
];

const FAQ: EnFaq[] = [
  {
    q: 'Who pays to repair the elevator?',
    a: 'The tenant usually pays for routine maintenance. The owner pays for repairs and upgrades, because they stay with the building. If the lease says otherwise, the lease applies.',
  },
  {
    q: 'Does the tenant pay into the reserve fund?',
    a: 'Usually not. It is money for future works on the building, and the tenant may have left by then. If the tenant paid it with the monthly charges, they agree with the owner in writing how to get it back.',
  },
  {
    q: 'Does a ground-floor apartment pay for the elevator and the stairs?',
    a: 'Check the building rules first. Without an agreement, the stairs and main hallways are maintained by the owners of the floors they serve (Article 6(2) of Law 3741/1929).',
  },
  {
    q: 'I disconnected from the central heating. Do I still pay?',
    a: 'No, if the building rules allow permanent disconnection and you have your own permanent system. You are then charged neither the running costs nor the extraordinary costs of the network (Presidential Decree of 1985, paragraph 3.3.1). You pay to insulate the pipes that pass through your home.',
  },
  {
    q: 'How is the building manager appointed?',
    a: 'As the building rules say. If there are none, the co-owners must agree unanimously. To remove the manager, a majority at the assembly is enough (Article 4 of Law 3741/1929).',
  },
  {
    q: 'Is a new law changing building charges?',
    a: `The new Property Ownership Code is a draft. As of ${longDateEn(PROPERTY_CODE_READ_AT)} it has not been published in the Government Gazette. What you read here applies.`,
  },
  {
    q: 'Are the municipal charges on the electricity bill part of the building charges?',
    a: 'No. They come with the electricity bill of each apartment.',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

const QUICK = 'In Greece the tenant usually pays what is used each month: cleaning, shared electricity and heating. The owner pays for repairs, works and the reserve fund. '
  + 'The law has no list, so what the lease says applies. Towards the building, the owner is liable (Article 5 of Law 3741/1929). Each apartment’s share is in the building rules.';

const SECTIONS = [
  {
    id: 'who-pays', over: '1. Who pays', title: 'What does the tenant pay and what does the owner pay?',
    body: <>
      <p className="lg-p">In Greek, these charges are called koinochrista. The law has no list of who pays what. It says that the owner pays the burdens and taxes on the property (Article 590 of the Civil Code) and keeps it fit for use (Article 575). The lease sets the rest. This is the usual split:</p>
      <GuideTable
        min="300px"
        caption="The usual split"
        head={['Cost', 'Paid by']}
        rows={[
          ['Cleaning', 'tenant'],
          ['Shared electricity and water', 'tenant'],
          ['Heating', 'tenant'],
          ['Elevator maintenance', 'tenant'],
          ['Management fee', 'tenant'],
          ['Breakdowns and replacements', 'owner'],
          ['Roof, facade, new boiler', 'owner'],
          ['Reserve fund', 'owner'],
          ['Building insurance', 'owner'],
          ['ENFIA property tax', 'owner'],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}><strong style={STRONG}>The simple rule:</strong> the tenant pays what is used up in the month they live there. The owner pays for what stays with the building.</p>
      <p className="lg-p">For a breakdown inside the apartment, see <Link href="/en/guides/who-pays-for-repairs-rental-greece" className="lp-link" style={LINK}>who pays for each repair</Link>.</p>
      <p className="lg-p">To avoid discussing it every month, write it down from the start:</p>
      <LegalForm label="Building charges clause for the lease" lines={CLAUSE} lang="en" />
      <p className="lg-p" style={{ marginTop: 16 }}>The Greek version of this page has the same text in Greek, ready to copy.</p>
    </>,
  },
  {
    id: 'split', over: '2. The split', title: 'How are the costs divided between apartments?',
    body: <>
      <p className="lg-p">By the building rules (kanonismos). They give each apartment a share in thousandths (chiliosta) for each type of cost. The rules are a notarized document recorded with the property titles. The building manager or the notary has a copy.</p>
      <p className="lg-p">If there is no agreement at all, each owner pays according to the value of their apartment (Article 5 of Law 3741/1929).</p>
      <p className="lg-p">{`A cost of ${f.feWhole(SHARE.cost)} and an apartment with ${f.fn(SHARE.permille)} thousandths: the share is ${f.feWhole(shareOf(SHARE.cost, SHARE.permille))}. Enter your own figures:`}</p>
      <GuideSum kind="share" lang="en" />
    </>,
  },
  {
    id: 'heating', over: '3. Heating', title: 'The apartment is empty. Do I pay for heating?',
    body: <>
      <p className="lg-p">{`Yes, part of it. An empty apartment takes heat from the ones next to it and has pipes of the network inside. So the heating study gives each apartment a coefficient, called “f”. It applies when the apartment stays closed for at least ${countEn(CLOSED_FLAT_MIN_MONTHS)} month and its supply has been cut (Presidential Decree of 27.9/7.11.1985).`}</p>
      <p className="lg-p"><strong style={STRONG}>Example:</strong>{` an apartment of ${f.fn(FLAT.sqm)} m² on a middle floor of an insulated building. The coefficient is ${f.fn(CLOSED, 2)}. If it would pay ${f.feWhole(HEATING_EXAMPLE)} when open, it pays ${f.feWhole(HEATING_EXAMPLE * CLOSED)} when closed, or ${f.fpRate(CLOSED * 100)}.`}</p>
      <p className="lg-p">{`Buildings with a permit from early ${STUDY_YEAR} have a study. In older ones, the building rules apply. If you changed the radiators, the table in the study must be corrected at your expense.`}</p>
      <p className="lg-p">The other charges don’t go down just because the apartment is empty. They do only if the building rules or the assembly say so.</p>
    </>,
  },
  {
    id: 'unpaid', over: '4. Unpaid charges', title: 'The tenant doesn’t pay the building charges. What happens?',
    body: <>
      <p className="lg-p">The law makes the co-owner liable (Article 5 of Law 3741/1929). The building manager will turn to you, and you turn to the tenant if the lease puts the charges on them.</p>
      <ul className="lg-ul">
        <li>Ask the manager to tell you from the first unpaid month.</li>
        <li>Keep the notices. They are the document that proves the amount.</li>
        <li>If the tenant owes rent too, you claim both in the same application (Article 645 of the Code of Civil Procedure).</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The whole process is in <Link href="/en/guides/tenant-not-paying-rent-greece" className="lp-link" style={LINK}>Your tenant in Greece is not paying</Link>. What can be deducted at the end is in <Link href="/en/guides/rental-deposit-greece" className="lp-link" style={LINK}>Rental deposit in Greece</Link>.</p>
    </>,
  },
  {
    id: 'check', over: '5. Checking', title: 'How do I check that I was charged correctly?',
    body: <ul className="lg-ul">
      <li>Ask for the breakdown of the month: type of cost, total and thousandths.</li>
      <li>Compare the thousandths with the building rules. Heating has different ones from the general costs.</li>
      <li>Separate works and the reserve fund from the costs of the month.</li>
      <li>Keep a receipt for every payment, with the month and the amount.</li>
    </ul>,
  },
];

type Source = { cite: string; url: string };
const gazette = (s: Source) => gazetteEn(/\(([^)]*)\)/.exec(s.cite)?.[1] ?? '');
const law = (s: Source) => `${lawEn(s.cite)} (${gazette(s)})`;
const src = (s: Source, page: number, text: string) =>
  <a href={`${s.url}#page=${page}`} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>{text}</a>;

const SOURCE_LINES = [
  <>{'Building rules and manager (Article 4), common costs (Article 5), stairs (Article 6) and form of the rules (Article 13): '}{src(SOURCES.law3741, 4, law(SOURCES.law3741))}{', pp. 28 and 29.'}</>,
  <>{'Division of heating costs, closed and disconnected apartments: '}{src(SOURCES.pdHeating, 3, `Presidential Decree of 27.9/7.11.1985 (${gazette(SOURCES.pdHeating)})`)}{', pp. 6322 to 6327.'}</>,
  <>{'Fit for use (Article 575 of the Civil Code): '}{src(SOURCES.civil, CIVIL_PAGES.leaseStart, `Presidential Decree 456/1984 (${gazette(SOURCES.civil)})`)}{', p. 1939. Burdens and taxes on the property (Article 590): '}{src(SOURCES.civil, CIVIL_PAGES.leaseDuties, 'Civil Code')}{', p. 1940.'}</>,
  <>{'Building charges claimed with the eviction order (Article 645 of the Code of Civil Procedure): '}{src(SOURCES.law4335, 22, law(SOURCES.law4335))}{', p. 816.'}</>,
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-building-charges" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Shared building charges (koinochrista) in Greek apartment buildings and how owner and tenant split them"
      intro={null}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      faq={FAQ} faqTitle="What people ask about building charges"
      cta={{ title: 'What is left after the property’s costs', href: '/en/rental-yield-calculator', action: 'Calculate net yield',
        body: 'Enter the rent, ENFIA and the building charges you pay yourself. The calculator shows what is left each year.' }} />
  );
}
