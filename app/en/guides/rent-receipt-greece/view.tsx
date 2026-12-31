import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { COMMERCIAL_STAMP_DUTY } from '@/lib/billing/commercialLease';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { CIVIL_LEASE, CIVIL_PAGES, limitationEnd } from '@/lib/guides/leaseCivil';
import { SOURCES } from '@/lib/guides/sources';
import { longDateEn } from '@/lib/i18n/en/dates';
import { gazetteEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { LegalForm } from '../../../LegalForm';
import { LocaleLink } from '../../../LangSwitcher';
import type { GlanceFact } from '../../../odigos/GuideParts';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';
import { AnswerGrid } from '../../../AnswerTable';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Απόδειξη ενοικίου» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Η έναρξη της τραπεζικής είσπραξης και η έκπτωση από το lib/billing, η
// παραγραφή από το `CIVIL_LEASE` και τη `limitationEnd`, το ψηφιακό τέλος από το
// `COMMERCIAL_STAMP_DUTY`. Τα άρθρα και το ΦΕΚ του ν. 5177/2025 είναι γραμμένα
// με το χέρι, όπως στον ελληνικό οδηγό. Οι σύνδεσμοι προς σελίδες
// χωρίς αγγλικά (επιστροφή ενοικίου, πρωτόκολλο, ενοικιαστές) λείπουν.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/rent-receipt-greece';
const EL = '/odigos/apodeixi-enoikiou';
const BANK_GUIDE = '/en/guides/rent-paid-through-a-bank';
const f = fmtFor('en');

const BANK_FROM = longDateEn(`${FIRST_YEAR_BANK_RECEIPT}-${String(FIRST_MONTH_BANK_RECEIPT).padStart(2, '0')}-01`);
const DEDUCTION = f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const FEE = f.fpRate(COMMERCIAL_STAMP_DUTY * 100);
const YEARS = CIVIL_LEASE.rentClaimYears;
// Το παράδειγμα της παραγραφής, όπως στον ελληνικό οδηγό.
const EX_YEAR = FIRST_YEAR_BANK_RECEIPT - 1;
const EX_UNTIL = longDateEn(limitationEnd(EX_YEAR, YEARS));

const civilPage = (page: number): string => `${SOURCES.civil.url}#page=${page}`;
const CIVIL_CITE = `Civil Code, Presidential Decree 456/1984 (${gazetteEn(/\(([^)]*)\)/.exec(SOURCES.civil.cite)?.[1] ?? '')})`;

const H1 = 'Rent receipts in Greece, with a template';
const DESC = 'When a tenant in Greece can ask for a rent receipt, what it states, what applies when rent is paid through a bank, and a template to copy.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-rent-receipt') });
}

const LINE = '________________________________';

const RECEIPT: readonly string[] = [
  'RENT RECEIPT',
  '',
  'Place: ____________________   Date: __/__/____',
  '',
  `Landlord receiving the rent: ${LINE}`,
  `Tenant paying the rent: ${LINE}`,
  `Property (address): ${LINE}`,
  '',
  'Rent for the month of: ______________ of the year ______',
  'Amount: ____________ euros (in words: ______________________________)',
  'Payment method: cash / deposit into an account / other: ______________',
  'The payment settles: the full rent for the month / part of it, with a balance of ____________ euros',
  '',
  'I confirm that I have received the above amount.',
  '',
  'The landlord',
  '(signature)',
];

const GLANCE: readonly GlanceFact[] = [
  { k: 'Who can ask for it', v: 'whoever pays' },
  { k: 'When', v: 'at the time of payment' },
  { k: 'Through a bank', v: 'the transfer record remains' },
  { k: 'Keep it for', v: `${YEARS}\u00a0years from the end of the year` },
];

/** The part-payment example, as in the Greek guide. */
const PART = { rent: 600, paid: 400 } as const;

const FAQ: EnFaq[] = [
  {
    q: 'Does the landlord have to give a rent receipt?',
    a: 'Yes, when the tenant asks for one. The Greek Civil Code gives whoever pays the right to demand a written receipt for the payment (Article 424). The article makes no distinction between cash and bank payments.',
  },
  {
    q: 'I pay my rent by bank transfer. Do I need a receipt as well?',
    a: 'The transfer record already shows the date, the amount, the payer and the payee. Write the month and the property in the payment reference and keep the record. You can still ask the landlord for a receipt (Article 424).',
  },
  {
    q: 'What does the receipt state when I pay part of the rent?',
    a: `The amount paid, the month it covers and the balance: for rent of ${f.feWhole(PART.rent)} with ${f.feWhole(PART.paid)} paid, a balance of ${f.feWhole(PART.rent - PART.paid)}. When more than one month’s rent is owed, whoever pays has the right to choose which debt the payment settles (Article 422 of the Civil Code).`,
  },
  {
    q: 'How long should I keep rent receipts?',
    a: `At least as long as the rent can be claimed. Claims for rent lapse after ${YEARS}\u00a0years, counted from the end of the year (Articles 250 and 253 of the Civil Code). For ${EX_YEAR} rent, that means until ${EX_UNTIL}.`,
  },
  {
    q: 'Is a receipt needed for the state rent rebate?',
    a: 'No. The rent rebate, a yearly state payment to eligible tenants, is worked out from the tenant’s income tax return with no application. It requires the landlord to have filed a lease declaration.',
  },
  {
    q: 'Is there stamp duty or another charge on a rent receipt?',
    a: `Not for a home. A commercial lease without VAT carries a digital transaction fee of ${FEE}, which replaced stamp duty. The landlord declares it and pays it to the state (Article 6 of Law 5177/2025).`,
  },
  {
    q: 'Who pays the cost of the receipt?',
    a: 'If there is a cost, whoever makes the payment bears it, unless the relationship between the two sides points to something else (Article 425 of the Civil Code).',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;

const QUICK = 'A rent receipt confirms that the landlord has received the rent for a given month. The payer has the right to demand one in writing '
  + '(Article 424 of the Greek Civil Code). It states the date, people, property, month, amount and payment method. When rent is paid '
  + 'through a bank, the transfer record shows the same details.';

const SECTIONS: readonly EnSection[] = [
  {
    id: 'what-it-is', over: '1. Definition', title: 'What is a rent receipt and when is it needed?',
    body: <>
      <p className="lg-p">A rent receipt is the document in which the landlord confirms that they have received the rent for a given month. The Greek Civil Code gives whoever pays the right to demand a written receipt at the time of payment (Article 424). The tenant asks for it and the landlord signs it.</p>
      <p className="lg-p">It is needed mainly when rent is paid in cash, because the payment then leaves no other trace. Rent is paid on the dates that were agreed or are customary (Article 595). The receipt shows that each month’s payment was made.</p>
    </>,
  },
  {
    id: 'bank', over: '2. Bank', title: 'Is a receipt needed when rent is paid through a bank?',
    body: <>
      <p className="lg-p">A bank transfer leaves its own record, with the date, the amount, the payer and the payee. When the payment reference gives the month and the property, the record says as much as a receipt. Article 424 makes no distinction by payment method, so the tenant can still ask for a receipt.</p>
      <p className="lg-p">{`For the landlord, the bank matters for tax too. From ${BANK_FROM}, rent on a home must be collected through a bank, or the ${DEDUCTION} standard deduction is lost. What counts as collecting through a bank, and what cash costs, is covered in the guide `}<Link href={BANK_GUIDE} className="lp-link" style={LINK}>Rent through a bank in Greece</Link>.</p>
      <AnswerGrid text caption="Cash or bank" head={['What counts', 'In cash', 'Through a bank']} rows={[
        ['Proof of payment', 'The landlord’s receipt', 'The transfer record'],
        ['Right to ask for a receipt', 'Yes (Article 424)', 'Yes (Article 424)'],
        [`Landlord’s ${DEDUCTION} deduction from ${BANK_FROM}`, 'Lost', 'Applies'],
      ]} />
    </>,
  },
  {
    id: 'contents', over: '3. Contents', title: 'What does a rent receipt state?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>The date and place</strong> of payment.</li>
        <li><strong style={STRONG}>Who receives and who pays,</strong> with full names as in the lease.</li>
        <li><strong style={STRONG}>The property,</strong> with its address.</li>
        <li><strong style={STRONG}>The month</strong> the rent covers.</li>
        <li><strong style={STRONG}>The amount,</strong> in figures and in words.</li>
        <li><strong style={STRONG}>The payment method:</strong> cash or deposit.</li>
        <li><strong style={STRONG}>Whether the payment settles</strong> all of the rent or part of it, with the balance.</li>
        <li><strong style={STRONG}>The landlord’s signature.</strong></li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The month matters. When more than one month’s rent is owed, whoever pays has the right to choose which debt the payment settles (Article 422). A receipt that names the month leaves no doubt.</p>
    </>,
  },
  {
    id: 'template', over: '4. Template', title: 'How is it written? A rent receipt template',
    body: <>
      <p className="lg-p">Copy the text, then print two copies, or fill it in and send it by email. For a tenant who reads Greek, the same template is in the <LocaleLink to="el" href={EL} className="lp-link" style={LINK}>Greek version of this guide</LocaleLink>.</p>
      <div className="lg-note">A general template for information. It does not replace advice from a lawyer or an accountant. Fill in the blanks and keep one copy for each side.</div>
      <LegalForm lines={RECEIPT} label="Rent receipt template" lang="en" />
    </>,
  },
  {
    id: 'tenant', over: '5. Tenant', title: 'What should tenants and students look out for?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Ask for the receipt when you pay.</strong> Article 424 gives you the right at the time of payment.</li>
        <li><strong style={STRONG}>Prefer a bank transfer.</strong> Its record stays in your account and does not get lost.</li>
        <li><strong style={STRONG}>When a parent pays for a student,</strong> the payment reference or the receipt gives the tenant’s name, the month and the property.</li>
        <li><strong style={STRONG}>Keep receipts at least as long as the rent can be claimed.</strong>{` Claims for rent lapse ${YEARS}\u00a0years from the end of the year (Articles 250 and 253). For ${EX_YEAR} rent, that is until ${EX_UNTIL}.`}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The state rent rebate is not worked out from receipts. It is based on the tenant’s income tax return. The amounts and the income limits are in the <Link href="/en/guides/rent-rebate-greece" className="lp-link" style={LINK}>rent rebate guide</Link>.</p>
    </>,
  },
  {
    id: 'landlord', over: '6. Landlord', title: 'What should landlords look out for?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Give a receipt when you are asked for one</strong> and keep a copy.</li>
        <li><strong style={STRONG}>Write the month and the balance.</strong> If rent is overdue, this shows which month has been paid.</li>
        <li><strong style={STRONG}>A receipt does not replace filing.</strong> Rent is declared on form E2, the property income schedule of the tax return, and the lease on myAADE, the tax authority’s portal.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The lease declaration is explained in the guide <Link href="/en/guides/declare-a-lease-in-greece" className="lp-link" style={LINK}>Declaring a lease in Greece on myAADE</Link>. The condition of the property at the start and at the end of the lease is recorded in a handover report.</p>
    </>,
  },
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-rent-receipt" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Rent receipt in Greece (Article 424 of the Civil Code)"
      intro={<p className="lg-p">This guide explains when a rent receipt is needed, what applies when rent is paid through a bank and what the receipt states. It gives a template to copy, and points for the tenant and the landlord to watch.</p>}
      sections={SECTIONS}
      sources={[
        <>{'Right to a written receipt (Article 424), cost of the receipt (Article 425) and which debt a payment settles when there are several (Article 422): '}<a href={civilPage(CIVIL_PAGES.payment)} {...EXT}>{CIVIL_CITE}</a>{', page 1931 of the Gazette.'}</>,
        <>{`Payment of rent on the agreed or customary dates (Article 595, page 1940) and claims for rent lapsing ${YEARS}\u00a0years from the end of the year (Articles 250(16) and 253, page 1922): `}<a href={civilPage(CIVIL_PAGES.limitation)} {...EXT}>{CIVIL_CITE}</a>{'.'}</>,
        <>{'The standard deduction and the condition that rent is collected through a bank: as in the guide '}<Link href={BANK_GUIDE} className="lp-link" style={LINK}>Rent through a bank in Greece</Link>{', with its sources.'}</>,
        <>{'Digital transaction fee: Article 6(2) and (3) of Law 5177/2025, '}<a href="https://api.et.gr/apiFEK/1/2025/21/pdf" {...EXT}>Government Gazette A 21/14.02.2025</a>{', page 446.'}</>,
        'The template was written by the PROPERWISE team. It does not come from a law or an AADE decision.',
      ]}
      faq={FAQ} faqTitle="What people ask about rent receipts"
      cta={{ title: 'The tax on the rent you collect', href: '/en/rental-income-tax-calculator', action: 'Calculate the tax',
        body: 'The calculator shows the tax on the year’s rent, with the brackets and the standard deduction. It also shows how much you keep each month.' }} />
  );
}
