import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { CIVIL_LEASE, CIVIL_PAGES, LAW_1703_UNTIL } from '@/lib/guides/leaseCivil';
import { leaseDeadlineFor } from '@/lib/guides/leaseRules';
import { SOURCES } from '@/lib/guides/sources';
import { longDateEn } from '@/lib/i18n/en/dates';
import { countEn, gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { LegalForm } from '../../../LegalForm';
import { LocaleLink } from '../../../LangSwitcher';
import type { GlanceFact } from '../../../odigos/GuideParts';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Πρωτόκολλο παράδοσης και παραλαβής μισθίου» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Οι μήνες, τα έτη και το παλιό όριο της εγγύησης από το lib/guides/leaseCivil.ts, η
// προθεσμία της λύσης από τη `leaseDeadlineFor`, όπως στον ελληνικό οδηγό. Τα άρθρα
// είναι γραμμένα με το χέρι και εκεί. Για έξωση ο οδηγός δεν γράφει τίποτα.
//
// Τα δύο υποδείγματα είναι η αγγλική απόδοση των ελληνικών· το ελληνικό κείμενο
// μένει στον ελληνικό οδηγό. Ο σύνδεσμος προς το /thema/enoikiastes λείπει, γιατί
// δεν έχει αγγλική σελίδα· στη θέση του μπαίνει ο οδηγός της επιστροφής ενοικίου.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/property-handover-report-greece';
const EL = '/odigos/protokollo-paradosis-paralavis-misthiou';
const LEASE_GUIDE = '/en/guides/declare-a-lease-in-greece';

const MONTHS = CIVIL_LEASE.landlordDamageClaimMonths;
const RENT_YEARS = CIVIL_LEASE.rentClaimYears;
const MIN_YEARS = countEn(CIVIL_LEASE.residentialMinYears);
const SHORTEN_MONTHS = countEn(CIVIL_LEASE.shortenAfterMonths);
const CAP_MONTHS = countEn(CIVIL_LEASE.formerDepositCapMonths);
const CAP_UNTIL = longDateEn(LAW_1703_UNTIL);
// Το παράδειγμα της λύσης, το ίδιο με τον ελληνικό οδηγό και με τον οδηγό της δήλωσης.
const EX_END = '2027-06-30';
const EX_DUE = leaseDeadlineFor(EX_END);

const gazette = (cite: string) => gazetteEn(/\(([^)]*)\)/.exec(cite)?.[1] ?? cite);
const lawCite = (cite: string) => `${lawEn(cite)} (${gazette(cite)})`;
const LAW_1703 = lawEn(SOURCES.law1703.cite);
const LAW_2235 = lawEn(SOURCES.law2235.cite);

const H1 = 'Handover report for a rental in Greece, with a template';
const DESC =
  `See what a rental handover report records at the start and end of a lease in Greece and the ${MONTHS}-month limit on damage claims, with two templates.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-handover-report') });
}

const LINE = '________________________________';

const HANDOVER: readonly string[] = [
  'PROPERTY HANDOVER REPORT',
  '',
  'Place: ____________________   Date: __/__/____   Time: __:__',
  '',
  '1. THE PARTIES',
  `Landlord (owner): ${LINE}`,
  `Tenant: ${LINE}`,
  '',
  '2. THE PROPERTY',
  `Address: ${LINE}`,
  'Floor: ______   Floor area: ______ m²',
  'Date of the lease: __/__/____',
  '',
  '3. HANDOVER',
  'The landlord hands over the property to the tenant today. The tenant takes it over in the condition described below.',
  '',
  '4. METERS',
  'Electricity: supply number ______________   reading ______________',
  'Water: meter number ______________   reading ______________',
  'Natural gas: meter number ______________   reading ______________',
  '',
  '5. KEYS HANDED OVER',
  'Building entrance: ___',
  'Apartment door: ___',
  'Storage room, mailbox, remote control: ____________________',
  '',
  '6. CONDITION, ROOM BY ROOM',
  `Entrance and hallway: ${LINE}`,
  `Living room: ${LINE}`,
  `Kitchen: ${LINE}`,
  `Bedrooms: ${LINE}`,
  `Bathroom: ${LINE}`,
  `Balconies, windows and doors: ${LINE}`,
  `Heating, water heater, air conditioning: ${LINE}`,
  '',
  '7. FURNITURE AND APPLIANCES HANDED OVER',
  `${LINE}   condition: ______________`,
  `${LINE}   condition: ______________`,
  '',
  '8. DEFECTS AND DAMAGE THAT EXIST TODAY',
  LINE,
  'The tenant takes over the property with a reservation about the points above.',
  'To be repaired by: ______________   no later than: __/__/____',
  '',
  '9. DEPOSIT',
  'Amount paid by the tenant, as set in the lease: ____________ euros',
  'Payment method: cash / deposit into an account',
  '',
  '10. PHOTOGRAPHS',
  '___ photographs dated __/__/____ are attached.',
  '',
  'This report was drawn up in two copies. Each party has received one.',
  '',
  'The landlord                              The tenant',
  '(signature)                               (signature)',
];

const RETURN: readonly string[] = [
  'PROPERTY RETURN REPORT',
  '',
  'Place: ____________________   Date: __/__/____   Time: __:__',
  '',
  '1. THE PARTIES',
  `Landlord (owner): ${LINE}`,
  `Tenant: ${LINE}`,
  '',
  '2. THE PROPERTY',
  `Address: ${LINE}`,
  'Date of the handover report: __/__/____',
  '',
  '3. RETURN',
  'The tenant returns the property and its keys to the landlord today. The landlord takes them back.',
  '',
  '4. METERS',
  'Electricity: reading ______________',
  'Water: reading ______________',
  'Natural gas: reading ______________',
  '',
  '5. KEYS RETURNED',
  'Building entrance: ___',
  'Apartment door: ___',
  'Other: ____________________',
  '',
  '6. CONDITION COMPARED WITH THE HANDOVER',
  'No differences, apart from wear from normal use: YES / NO',
  `Differences found: ${LINE}`,
  '',
  '7. LANDLORD’S REMARKS',
  LINE,
  '',
  '8. TENANT’S REMARKS',
  LINE,
  '',
  '9. OUTSTANDING ITEMS',
  `Bills still to be paid: ${LINE}`,
  'Deposit that had been paid: ____________ euros',
  `Return of the deposit, as the parties agree today: ${LINE}`,
  '',
  '10. PHOTOGRAPHS',
  '___ photographs dated __/__/____ are attached.',
  '',
  'This report was drawn up in two copies. Each party has received one.',
  '',
  'The landlord                              The tenant',
  '(signature)                               (signature)',
];

const GLANCE: readonly GlanceFact[] = [
  { k: 'When', v: 'at the start and at the end' },
  { k: 'Who signs', v: 'landlord and tenant' },
  { k: 'Normal wear', v: 'not the tenant’s cost' },
  { k: 'Damage claims', v: `${MONTHS}\u00a0months from getting it back` },
];

const FAQ: EnFaq[] = [
  {
    q: 'Is a handover report compulsory?',
    a: 'Articles 574 to 614 of the Greek Civil Code, which cover leases, do not require one. If the lease says that a report is drawn up, what was agreed applies. Without a report, the condition of the property is harder to prove for both sides.',
  },
  {
    q: 'Who pays for wear from normal use?',
    a: 'Not the tenant. Under the Civil Code the tenant is not liable for wear or changes caused by the agreed use (Article 592). Otherwise, the tenant must return the property in the condition in which they received it (Article 599).',
  },
  {
    q: 'How much deposit can a landlord ask for, and when is it returned?',
    a: `The lease sets the amount and when it is returned. No upper limit under ${LAW_1703} applies to the amount today: the limit of ${CAP_MONTHS} months’ rent in Article 2(2) applied until ${CAP_UNTIL}. The report at the end of the lease records whether there is damage and what is agreed about returning the deposit.`,
  },
  {
    q: 'How long does the landlord have to claim compensation for damage?',
    a: `The landlord’s claims for changes to the property or wear and damage become time-barred ${MONTHS}\u00a0months after they took it back (Article 602 of the Civil Code). This limit covers only wear, damage and changes. Unpaid rent has its own limit of ${RENT_YEARS}\u00a0years from the end of the year (Articles 250 and 253).`,
  },
  {
    q: 'Can the report be signed after the keys are handed over?',
    a: 'Yes, if both sides agree. The closer it is to the day of the handover, the more it is worth. Until then, dated photographs and a written message to the other side listing what was found leave a record.',
  },
  {
    q: 'Are photographs needed?',
    a: 'They are not a condition, but they show what does not fit on one line: a scratch on the floor, damp on a wall, a meter reading. Write in the report how many there are and their date, and keep them with your copy.',
  },
  {
    q: 'How does the report relate to the lease declaration?',
    a: 'They are two different things. The report stays with the two sides. The landlord files the lease declaration on myAADE, the tax authority’s online portal, at the start and at the end of the lease, by the end of the following month (AADE Decision POL.1162/2018, Article 1).',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;
const civilPage = (page: number): string => `${SOURCES.civil.url}#page=${page}`;

/** Οι έξι κανόνες του Αστικού Κώδικα και τι σημαίνει ο καθένας για το έγγραφο. */
const RULES: readonly { art: string; rule: string; use: string }[] = [
  { art: 'Article 575', rule: 'The landlord hands over the property fit for the agreed use and keeps it fit for as long as the lease lasts.',
    use: 'At the start, write down anything that does not work and when it will be fixed.' },
  { art: 'Article 581', rule: 'The landlord is not liable for a defect, or for a missing feature that was agreed, if the tenant knew about it and took over the property without reservation.',
    use: 'The tenant writes a reservation for every defect they see.' },
  { art: 'Article 599', rule: 'When the lease ends, the tenant returns the property in the condition in which they received it.',
    use: 'The report from the start is what the property is compared with at the end.' },
  { art: 'Article 592', rule: 'The tenant is not liable for wear or changes caused by the agreed use.',
    use: 'At the end, keep wear from use separate from damage.' },
  { art: 'Article 601', rule: 'For as long as the tenant keeps the property after the lease ends, they owe the agreed rent as compensation.',
    use: 'The date of return shows until when it is owed.' },
  { art: 'Article 602', rule: `The landlord’s claims for changes, wear or damage become time-barred ${MONTHS}\u00a0months after they took back the property.`,
    use: 'The same date shows when the time limit starts.' },
];

/** Η σημείωση πάνω από κάθε υπόδειγμα: τι είναι και τι δεν είναι. */
const TEMPLATE_NOTE = 'A general template for information. It does not replace advice from a lawyer and does not cover every lease. '
  + 'Fill in the blanks, delete what does not apply and add whatever your lease requires.';

const QUICK = 'Landlord and tenant sign a handover report when the lease starts and again when it ends. It records the condition of the '
  + 'property, the meters and the keys. At the end the tenant returns the property as they received it, but is not liable for wear from the agreed use '
  + '(Articles 592 and 599 of the Civil Code).';

const SECTIONS: readonly EnSection[] = [
  {
    id: 'what-it-is', over: '1. Definition', title: 'What is a rental handover report?',
    body: <>
      <p className="lg-p">It is a document that the landlord and the tenant sign on the day the keys change hands. In Greek it is called protokollo paradosis kai paralavis. It records the condition of the property, the meter readings and everything handed over with it.</p>
      <p className="lg-p">It is drawn up twice: when the tenant takes over the property at the start of the lease, and when they return it at the end. Articles 574 to 614 of the Greek Civil Code, which cover leases, do not mention it. Its value is as evidence: with both signatures, it shows what condition the property was in on each of the two days.</p>
    </>,
  },
  {
    id: 'the-law', over: '2. The law', title: 'Why is it needed? What the Civil Code says',
    body: <>
      <p className="lg-p">Six articles of the Civil Code explain why it is worth writing down the condition of the property at the start and at the end:</p>
      <div className="po-table-box gd-table gd-table-wide" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack tbl-fixed" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>Leases in the Civil Code and the handover report</caption>
            <colgroup><col style={{ width: '16%' }} /><col style={{ width: '46%' }} /><col /></colgroup>
            <thead><tr><th scope="col">Article</th><th scope="col">What it says</th><th scope="col">What it means for the report</th></tr></thead>
            <tbody>
              {RULES.map(r => <tr key={r.art}><th scope="row">{r.art}</th><td className="po-stack-full">{r.rule}</td><td className="po-stack-full">{r.use}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </>,
  },
  {
    id: 'contents', over: '3. Contents', title: 'What does a handover report record?',
    body: <ul className="lg-ul">
      <li><strong style={STRONG}>Who, where and when.</strong> The details of both sides and of the property as in the lease, with the date and time of the handover.</li>
      <li><strong style={STRONG}>Meters.</strong> The electricity, water and natural gas readings, with the supply or meter number.</li>
      <li><strong style={STRONG}>Keys.</strong> How many are handed over and for which door: building entrance, apartment, storage room, mailbox, remote controls.</li>
      <li><strong style={STRONG}>Condition of each room.</strong> Walls, floors, windows and doors, plumbing, wiring, heating and air conditioning, room by room.</li>
      <li><strong style={STRONG}>Furniture and appliances.</strong> Everything that stays in the home, with its condition.</li>
      <li><strong style={STRONG}>Defects and damage.</strong> What is already there, who will repair it and by when.</li>
      <li><strong style={STRONG}>Photographs and signatures.</strong> The dated photographs as an annex, and two signed copies, one for each side.</li>
    </ul>,
  },
  {
    id: 'deposit', over: '4. Deposit', title: 'What are the rules on the deposit, and where is it recorded?',
    body: <>
      <p className="lg-p">{`The deposit is the amount the tenant pays at the start of the lease. The lease sets how much it is and when it is returned. No upper limit under ${LAW_1703} applies to the amount today. Article 2(2) of that law did not allow a deposit above ${CAP_MONTHS} months’ rent, but the law applied until ${CAP_UNTIL} (Article 1(1) of ${LAW_2235}).`}</p>
      <p className="lg-p">The report matters for the deposit at two points. At the start it records the amount paid. At the end it records whether there is damage beyond wear from use, and what the two sides agree about returning the deposit. The more clearly the condition was written down at the start, the less there is to disagree about at the end.</p>
      <p className="lg-p">{`One rule of ${LAW_1703} still applies, the one on duration. A residential lease lasts at least ${MIN_YEARS} years, even if a shorter or an indefinite term was agreed. The ${MIN_YEARS} years can be shortened only by a later agreement in a notarial deed, made at least ${SHORTEN_MONTHS} months after the lease started (Article 2(1), as replaced by Article 1(5) of ${LAW_2235}).`}</p>
    </>,
  },
  {
    id: 'template-start', over: '5. Template', title: 'How is it written at the start? A handover report template',
    body: <>
      <p className="lg-p">Copy the text with the button under the box and fill it in on a computer or by hand. For a tenant who reads Greek, the same template is in the <LocaleLink to="el" href={EL} className="lp-link" style={LINK}>Greek version of this guide</LocaleLink>.</p>
      <div className="lg-note">{TEMPLATE_NOTE}</div>
      <LegalForm lines={HANDOVER} label="Property handover report template" lang="en" />
    </>,
  },
  {
    id: 'template-end', over: '6. Template', title: 'How is it written at the end? A return report template',
    body: <>
      <p className="lg-p">At the end of the lease, the report compares the condition of the property with what was written at the start and records the return of the keys. The Greek version of this guide has this template in Greek too.</p>
      <div className="lg-note">{TEMPLATE_NOTE}</div>
      <LegalForm lines={RETURN} label="Property return report template" lang="en" />
    </>,
  },
  {
    id: 'tenant', over: '7. Tenant', title: 'What should tenants and students look out for?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Write down every defect you see.</strong> If you know about a defect and take over the home without a reservation, the landlord is not liable for it (Article 581). One line in the report is enough.</li>
        <li><strong style={STRONG}>Test before you sign.</strong> Taps, toilet flush, water heater, sockets, shutters, locks and the appliances that stay in the home.</li>
        <li><strong style={STRONG}>Photograph the meters.</strong> The reading on the first day separates your use from the previous tenant’s.</li>
        <li><strong style={STRONG}>In student housing.</strong> When a parent has signed the lease and the student will live there, arrange for whoever signed the lease to be at the handover.</li>
        <li><strong style={STRONG}>At the end, ask for your copy.</strong>{` The date of return shows that you gave back the keys. The ${MONTHS}\u00a0months in which the landlord can claim compensation for damage count from that date (Articles 601 and 602).`}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>If something breaks later, see <Link href="/en/guides/who-pays-for-repairs-rental-greece" className="lp-link" style={LINK}>who pays for the repair</Link>. Section 4 covers the deposit. Tenants in Greece may also qualify for a yearly state payment, explained in the <Link href="/en/guides/rent-rebate-greece" className="lp-link" style={LINK}>rent rebate guide</Link>.</p>
    </>,
  },
  {
    id: 'landlord', over: '8. Landlord', title: 'What should landlords look out for?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>At the start.</strong> The report shows that you handed over the property fit for the agreed use (Article 575) and in what condition it must be returned to you (Article 599).</li>
        <li><strong style={STRONG}>At the end.</strong>{` Check the property before you sign and write down whatever you find. Claims for wear, damage and changes become time-barred ${MONTHS}\u00a0months after you took it back (Article 602). Unpaid rent has its own limit of ${RENT_YEARS}\u00a0years from the end of the year (Articles 250 and 253).`}</li>
        <li><strong style={STRONG}>On myAADE.</strong>{` The end of the lease is declared on the tax authority’s portal by the end of the following month. Otherwise the lease is treated as still in force (AADE Decision POL.1162/2018, Article 1, as amended by A.1139/2020). For a lease that ends on ${longDateEn(EX_END)}, the declaration is due by ${longDateEn(EX_DUE)}, because the last day of the following month is a Saturday.`}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>A new lease is declared by the end of the month after it starts, and the tenant accepts it. The steps for a new lease, a change and the end of a lease are in the guide <Link href={LEASE_GUIDE} className="lp-link" style={LINK}>Declaring a lease in Greece on myAADE</Link>. For the rent you collect each month, see the guide to the <Link href="/en/guides/rent-receipt-greece" className="lp-link" style={LINK}>rent receipt</Link>.</p>
    </>,
  },
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-handover-report" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Handover report for a rented property in Greece (Articles 575 to 602 of the Civil Code)"
      intro={<p className="lg-p">This guide explains what the report is, which articles of the Greek Civil Code make it useful, what it records and what applies to the deposit. It gives two templates to copy, one for the start of the lease and one for the end. It closes with points for each side to watch.</p>}
      sections={SECTIONS}
      sources={[
        <>{'The landlord’s duties (Article 575), taking over without reservation (Article 581), wear from the agreed use (Article 592), return of the property (Article 599), compensation for keeping it (Article 601) and the time limit on claims for damage (Article 602): '}<a href={civilPage(CIVIL_PAGES.leaseStart)} {...EXT}>{`Civil Code, Presidential Decree 456/1984 (${gazette(SOURCES.civil.cite)})`}</a>{`, pp. 1939 to 1941 of the Gazette. ${RENT_YEARS}-year limit on claims for rent: Article 250(16), p. 1922.`}</>,
        <>{`Deposit limit of ${CAP_MONTHS} months’ rent (Article 2(2)): `}<a href={SOURCES.law1703.url} {...EXT}>{lawCite(SOURCES.law1703.cite)}</a>{`. That law applying until ${CAP_UNTIL} (Article 1(1)) and the ${MIN_YEARS}-year minimum for a residential lease (Article 1(5), which replaced Article 2(1) of ${LAW_1703}): `}<a href={SOURCES.law2235.url} {...EXT}>{lawCite(SOURCES.law2235.cite)}</a>{', pp. 1733 and 1734.'}</>,
        <>{'Declaring the end of the lease by the end of the following month: '}<a href={SOURCES.pol1162.url} {...EXT}>{`AADE Decision POL.1162/2018 (${gazette(SOURCES.pol1162.cite)})`}</a>{', Article 1, as amended by '}<a href={SOURCES.a1139.url} {...EXT}>{`AADE Decision A.1139/2020 (${gazette(SOURCES.a1139.cite)})`}</a>{'.'}</>,
        'The two templates were written by the PROPERWISE team. They do not come from a law or an AADE decision. This guide does not cover eviction.',
      ]}
      faq={FAQ} faqTitle="What people ask about the handover report"
      cta={{ title: 'The tax on the rent you collect', href: '/en/rental-income-tax-calculator', action: 'Calculate the tax',
        body: 'Once the tenant has the keys, the rent becomes taxable income. The calculator shows the tax on the year’s rent and how much you keep each month.' }} />
  );
}
