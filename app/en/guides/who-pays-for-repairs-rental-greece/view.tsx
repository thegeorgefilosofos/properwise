import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { CIVIL_LEASE, CIVIL_PAGES } from '@/lib/guides/leaseCivil';
import { SOURCES } from '@/lib/guides/sources';
import { countEn, gazetteEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { LegalForm } from '../../../LegalForm';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// Ο οδηγός «Χάλασε κάτι στο ενοικιαζόμενο» στα αγγλικά: ίδιες ενότητες, ίδια άρθρα.
// Ισχύουν και εδώ όσα ο ελληνικός ΔΕΝ γράφει (κεφαλίδα του
// app/odigos/poios-plironei-episkevi/view.tsx).
const PATH = '/en/guides/who-pays-for-repairs-rental-greece';
const EL = '/odigos/poios-plironei-episkevi';
const HANDOVER = '/en/guides/property-handover-report-greece';

const CLAIM = countEn(CIVIL_LEASE.tenantExpenseClaimMonths);
const DAMAGE = countEn(CIVIL_LEASE.landlordDamageClaimMonths);

const H1 = 'Who pays for repairs in a Greek rental?';
const TITLE = 'Repairs in a Greek rental: does the landlord or tenant pay?';
const DESC = 'Water heater, plumbing, damp or a broken window: see who pays in a Greek rental and what to do if the owner does not reply. With messages.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-repairs') });
}

const FROM_TENANT: readonly string[] = [
  'Hello,',
  '',
  'On __/__/____ the ______________________ broke in the home I rent at ____________________________.',
  '',
  'I am sending you photos. Because of this I can’t ____________________________.',
  '',
  'Please have it repaired by __/__/____. The technician can come ______________________.',
  '',
  'If it isn’t done by then, I will call a technician myself and claim the cost with the receipt (Article 578 of the Greek Civil Code).',
  '',
  'Name: ______________________',
];

const FROM_OWNER: readonly string[] = [
  'Hello,',
  '',
  'I received your message of __/__/____ about the ______________________.',
  '',
  'The technician will come on __/__/____ at __:__. Technician’s phone: ______________________.',
  '',
  'Until then, please ______________________.',
  '',
  'The technician will write down what caused the fault. If it is ordinary use or age, I pay for the repair. If there is another cause, I will send you what the technician wrote.',
  '',
  'Name: ______________________',
];

const GLANCE: readonly GlanceFact[] = [
  { k: 'Broke through use', v: 'the owner' },
  { k: 'You broke it', v: 'the tenant' },
  { k: 'First step', v: 'a written message' },
  { k: 'Above all', v: 'what the lease says' },
];

const FAQ: EnFaq[] = [
  {
    q: 'The water heater broke. Who pays?',
    a: 'The owner, if it broke through ordinary use or age. The home must stay fit for use throughout the lease (Article 575 of the Civil Code). If you brought it yourself or broke it by mistake, you pay. The lease may say otherwise.',
  },
  {
    q: 'Can I deduct the repair from the rent?',
    a: 'First agree it with the owner in writing, with the amount and the month. Without an agreement, the rest may count as unpaid rent. In that case, speak to a lawyer before you deduct anything.',
  },
  {
    q: 'I fixed it myself without asking. Do I get the money back?',
    a: `Yes, if the expense was necessary for the home (Article 591 of the Civil Code). You need a receipt and photos from before the repair. The claim lapses ${CLAIM} months after the lease ends (Article 603).`,
  },
  {
    q: 'The lease says the tenant pays for all repairs. Does that apply?',
    a: 'As a rule, what you signed applies. A clause that limits the owner’s liability is void if the owner deliberately hid the defect (Article 582 of the Civil Code). For a large expense, show the lease to a lawyer.',
  },
  {
    q: 'I knew about the problem before I signed. Does the owner pay?',
    a: 'The owner isn’t liable for a defect you knew about when you signed (Article 579 of the Civil Code). So write in the handover report what needs repair and by when it will be done.',
  },
  {
    q: 'The building’s elevator or boiler broke. Who pays?',
    a: 'The repair is divided among the owners, by each apartment’s share. The tenant usually pays only for routine maintenance.',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

const QUICK = 'In Greece the owner pays for what broke through ordinary use or age, because the home must stay fit for use throughout the lease (Articles 575 and 592 of the Civil Code). '
  + 'The tenant pays for what they broke. Tell the owner at once and in writing. The lease may say otherwise.';

const SECTIONS = [
  {
    id: 'table', over: '1. Who pays', title: 'Who pays for each kind of damage?',
    body: <>
      <p className="lg-p"><strong style={STRONG}>The simple rule:</strong> did it break on its own? The owner pays. Did you break it? You pay.</p>
      <p className="lg-p">The owner must keep the home fit for use throughout the lease (Article 575 of the Civil Code). The tenant isn’t liable for wear from the agreed use (Article 592).</p>
      <GuideTable
        min="300px"
        caption="Unless the lease says otherwise"
        head={['What happened', 'Paid by']}
        rows={[
          ['The old water heater broke', 'owner'],
          ['A pipe burst in the wall', 'owner'],
          ['Fault in the wiring', 'owner'],
          ['Damp from the roof or a wall', 'owner'],
          ['An appliance that came with the home broke', 'owner'],
          ['You broke a window or a door', 'tenant'],
          ['You blocked the drain by mistake', 'tenant'],
          ['An appliance you brought broke', 'tenant'],
          ['Light bulbs, batteries and filters', 'usually the tenant'],
          ['The damage grew because you didn’t report it', 'tenant, the extra'],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}>The law has no list of appliances. The table applies the rule to the most common cases. When the cause isn’t clear, ask the technician to write it on the receipt.</p>
    </>,
  },
  {
    id: 'messages', over: '2. Telling the owner', title: 'What do I write to the owner?',
    body: <>
      <p className="lg-p">Write the same day. If you wait and the damage grows, the owner may claim compensation (Article 589 of the Civil Code). Fill in the blanks and send it with photos:</p>
      <LegalForm label="Message from the tenant" lines={FROM_TENANT} lang="en" />
      <p className="lg-p" style={{ marginTop: 16 }}>Are you the owner? Reply in writing, with a date for the repair:</p>
      <LegalForm label="Reply from the owner" lines={FROM_OWNER} lang="en" />
      <p className="lg-p" style={{ marginTop: 16 }}>The Greek version of this page has the same messages in Greek, ready to copy.</p>
    </>,
  },
  {
    id: 'no-reply', over: '3. No reply', title: 'The owner doesn’t fix it. What can I do?',
    body: <>
      <p className="lg-p"><strong style={STRONG}>Repair it and claim the cost.</strong> If you asked for the repair in writing and the owner let the deadline pass, you can do it yourself and claim the cost (Article 578 of the Civil Code).</p>
      <p className="lg-p"><strong style={STRONG}>It is urgent, such as a leak.</strong> Stop the damage and tell the owner at once. The necessary expenses you paid for the home are refunded to you (Article 591).</p>
      <p className="lg-p"><strong style={STRONG}>Lower rent.</strong> The law allows a reduction or non-payment of rent only when the problem prevents the use of the home, partly or fully (Article 576). It doesn’t apply to every fault and the law gives no percentage.</p>
      <p className="lg-p">Don’t stop the rent on your own. If a court finds you kept too much, the difference is unpaid rent. What follows is in <Link href="/en/guides/tenant-not-paying-rent-greece" className="lp-link" style={LINK}>Your tenant in Greece is not paying</Link>. Agree the amount in writing or speak to a lawyer first.</p>
    </>,
  },
  {
    id: 'evidence', over: '4. Evidence', title: 'What do I keep so I don’t lose the money?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>A photo or video</strong> of the damage, before and after the repair.</li>
        <li><strong style={STRONG}>The message</strong> you sent, with its date and the reply.</li>
        <li><strong style={STRONG}>The technician’s receipt or invoice</strong>, saying what broke and why.</li>
        <li><strong style={STRONG}>The handover report</strong>, which shows how the home was when you moved in.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>If you have no report, use the <Link href={HANDOVER} className="lp-link" style={LINK}>template to copy</Link>.</p>
    </>,
  },
  {
    id: 'owner', over: '5. For the owner', title: 'What can the owner claim?',
    body: <>
      <p className="lg-p">{`The home is returned in the condition it was handed over (Article 599 of the Civil Code), except for wear from ordinary use. For damage beyond that, the claim lapses ${DAMAGE} months after the home is returned (Article 602).`}</p>
      <p className="lg-p">If the tenant keeps mistreating the home despite your complaints, you can end the lease at once and claim compensation (Article 594). Keep your complaints in writing.</p>
      <p className="lg-p">What can be deducted at the end is in <Link href="/en/guides/rental-deposit-greece" className="lp-link" style={LINK}>Rental deposit in Greece</Link>. Shared costs are in <Link href="/en/guides/shared-building-charges-greece" className="lp-link" style={LINK}>Building charges in Greece</Link>.</p>
    </>,
  },
];

const civil = (page: number) => (
  <a href={`${SOURCES.civil.url}#page=${page}`} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>
    {`Presidential Decree 456/1984 (${gazetteEn(/\(([^)]*)\)/.exec(SOURCES.civil.cite)?.[1] ?? '')})`}
  </a>
);

const SOURCE_LINES = [
  <>{'Civil Code, the owner’s duties (Article 575), defects and rent (576), late repair (578), known defects (579) and clauses that limit liability (582): '}{civil(CIVIL_PAGES.leaseStart)}{', p. 1939.'}</>,
  <>{'Civil Code, notice (Article 589), the tenant’s expenses (591), wear from use (592), misuse (594) and return of the home (599): '}{civil(CIVIL_PAGES.leaseDuties)}{', p. 1940.'}</>,
  <>{'Civil Code, time limits for damage (Article 602) and expenses (603): '}{civil(CIVIL_PAGES.leaseEnd)}{', p. 1941.'}</>,
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-repairs" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Repairs and breakdowns in a rented home in Greece and whether the owner or the tenant pays"
      intro={null}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      faq={FAQ} faqTitle="What people ask about repairs"
      cta={{ over: 'Next step', title: 'Write down how the home was at handover', href: HANDOVER, action: 'Handover report template',
        body: 'With a report and photos, it is clear at once whether damage was already there or came later.' }} />
  );
}
