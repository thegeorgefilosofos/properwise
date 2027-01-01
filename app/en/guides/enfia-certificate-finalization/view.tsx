import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { athensParts } from '@/lib/core/time';
import { longDateEn } from '@/lib/i18n/en/dates';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import { AADE_CALENDAR_URL } from '@/lib/tax/greekTaxCalendar';
import { SOURCES as LAW } from '@/lib/guides/sources';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { CERT_TOLERANCE as TOL, GOV_FINALIZE, MITOS_CERT } from '../../../odigos/enfiaCertificate';
import type { GlanceFact } from '../../../odigos/GuideParts';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Οριστικοποίηση ΕΝΦΙΑ» στα αγγλικά (31/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ίδιο περιεχόμενο και ίδιες πηγές με τον ελληνικό. Τι δεν γράφεται και γιατί:
// κεφαλίδα του app/odigos/oristikopoiisi-enfia/view.tsx.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/enfia-certificate-finalization';
const EL = '/odigos/oristikopoiisi-enfia';
const E9_FIX_GUIDE = '/en/guides/correct-form-e9';

const f = fmtFor('en');
const PORTAL = AADE_DESTINATIONS.enfia;
const PATH_TEXT = PORTAL.steps.slice(0, -1).map(s => `“${s}”`).join(' › ');

const H1 = 'Finalizing the ENFIA certificate: who does it and when';
const DESC = 'The notary finalizes the ENFIA certificate when the deed is signed. The owner only issues it on myAADE. See the steps and how long it is valid.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-enfia-finalization') });
}

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;

const VALIDITY = 'If it was issued before that year’s ENFIA assessments come out, it is valid until the day they do. If it was issued after them, it is valid until 31 December of the same year.';

const GLANCE: readonly GlanceFact[] = [
  { k: 'Who', v: 'the notary' },
  { k: 'When', v: 'when the deed is signed' },
  { k: 'The owner', v: 'issues the certificate' },
  { k: 'Each certificate', v: 'covers one deed' },
];

/** Step, who, where. */
const ROLES: readonly (readonly [string, string, string])[] = [
  ['Check form E9', 'The owner', 'myAADE'],
  ['Issue the certificate', 'The owner', 'myAADE'],
  ['Check that it is valid', 'The notary', 'TAXISnet'],
  ['Attach it', 'The notary', 'To the deed'],
  ['Finalize it', 'The notary', 'Service on gov.gr'],
];

const faqFor = (year: number): EnFaq[] => [
  { q: 'Who finalizes the ENFIA certificate?', a: 'The notary who draws up the deed, when attaching the certificate to it.' },
  { q: 'Can I finalize it myself?', a: 'No. The owner issues the certificate on myAADE and gives it to the notary. There is nothing more for the owner to do.' },
  { q: 'How long is the ENFIA certificate valid?', a: VALIDITY },
  { q: `Is the ENFIA certificate I got in ${year - 1} still valid?`, a: `No, it expired on 31 December ${year - 1} at the latest. For a deed in ${year} you issue a new one. If you get it before the ${year} assessments come out, it is valid until the day they do. Certificates for the property of a deceased person are an exception.` },
  { q: 'Do I need a new certificate for a second deed?', a: 'Yes. Once finalized, the certificate can’t be used again. For the next deed you issue a new one, at no cost.' },
  { q: 'I am selling and I owe ENFIA. Can I get the certificate?', a: 'Yes, for a sale you still get it. For a parental gift or a donation, you must not owe overdue ENFIA on the property you are giving.' },
];

const QUICK = 'The notary finalizes the ENFIA certificate when the deed is signed, by checking that the owner’s certificate is valid and tying it to that deed. As the owner, you only issue the certificate on myAADE, at no cost, and get a new one for each deed.';

const SECTIONS: readonly EnSection[] = [
  {
    id: 'who', over: '1. Roles', title: 'Who does what?',
    body: <>
      <p className="lg-p">The notary checks that the certificate is valid, attaches it to the deed and ties it to that deed. Finalization concerns the certificate, not the tax.</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '320px' } as CSSProperties}>
            <caption>Who does what</caption>
            <thead><tr><th scope="col">Step</th><th scope="col">Who</th><th scope="col">Where</th></tr></thead>
            <tbody>
              {ROLES.map(([step, who, where]) => (
                <tr key={step}>
                  <th scope="row">{step}</th>
                  <td className="po-stack-full" data-label="Who">{who}</td>
                  <td className="po-stack-full" data-label="Where">{where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>,
  },
  {
    id: 'steps', over: '2. Before the deed', title: 'What does the owner do before the deed?',
    body: <>
      <ol className="lg-ul">
        <li><strong style={STRONG}>Check form E9,</strong> the list of your properties at AADE, the Greek tax authority. For a sale, the certificate confirms that the property appears on it for the previous five years. If it is issued after that year’s assessment, it also covers the year of the sale. If you find a mistake, see <Link href={E9_FIX_GUIDE} className="lp-link" style={LINK}>how to correct form E9</Link>.</li>
        <li><strong style={STRONG}>Find the ATAK,</strong> the property’s tax ID number. It is on form E9.</li>
        <li><strong style={STRONG}>Get the certificate.</strong> Sign in to <a href={PORTAL.url} {...EXT}>{PORTAL.portal}</a>{` with TAXISnet credentials, go to ${PATH_TEXT}, choose Certificates and enter the ATAK. It costs nothing.`}</li>
        <li><strong style={STRONG}>Give it to the notary,</strong> who finalizes it.</li>
      </ol>
      <p className="lg-p" style={{ marginTop: 16 }}><strong style={STRONG}>Small differences in floor area.</strong>{` A difference of up to ${TOL.buildingSqm} m² for a building or ${f.fpRate(TOL.plotPct)} for a plot doesn’t stop the deed (Article 60(1) of Law 5104/2024).`}</p>
    </>,
  },
  {
    id: 'validity', over: '3. Validity', title: 'How long is the ENFIA certificate valid?',
    body: <>
      <p className="lg-p">{`${VALIDITY} This is set by AADE Decision A.1085/2023 (Article 1(6), as in force).`}</p>
      <p className="lg-p"><strong style={STRONG}>One certificate, one deed.</strong> Once finalized, it can’t be used again. A second deed needs a new certificate.</p>
    </>,
  },
  {
    id: 'debts', over: '4. Debts', title: 'What if you owe ENFIA?',
    body: <>
      <p className="lg-p">It depends on the deed:</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Sale.</strong>{` You still get the certificate, since ${longDateEn('2023-06-01')} (Article 16 of Law 5036/2023).`}</li>
        <li><strong style={STRONG}>Parental gift or donation.</strong> You must not owe overdue ENFIA on the property you are giving. The ENFIA on your other properties must be paid or in a payment arrangement. If you owe tax on the property you are giving, the deed can go ahead only if the notary pays it to AADE within three working days (Article 60(1) and (3), Law 5104/2024).</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The tax and the steps of a transfer to a child are in the guide <Link href="/en/guides/parental-gift-property-greece" className="lp-link" style={LINK}>Gifting property to your children in Greece</Link>.</p>
    </>,
  },
  {
    id: 'inheritance', over: '5. Inheritance', title: 'Who issues the certificate for an inheritance?',
    body: <>
      <p className="lg-p">The notary can issue it for the property of the deceased, with the heir’s authorization. The other steps of accepting an inheritance are in the guide <Link href="/en/guides/inheriting-property-in-greece" className="lp-link" style={LINK}>Inheriting property in Greece</Link>.</p>
      <p className="lg-p"><strong style={STRONG}>Validity for a deceased owner.</strong> A certificate issued in a year after the death, or in the year of the death once the assessments are out, doesn’t expire on 31 December. It stays valid until it is used in a deed (A.1082/2024, Government Gazette B 2900/2024).</p>
    </>,
  },
  {
    id: 'tax-return', over: '6. Income tax return', title: 'Is it the same as finalizing the income tax return?',
    body: <p className="lg-p">No. AADE automatically finalizes pre-filled income tax returns that are left unchanged. The date is in the <Link href="/en/tax-deadlines" className="lp-link" style={LINK}>tax deadlines for property owners</Link>.</p>,
  },
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-enfia-finalization" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Finalization of the ENFIA certificate by the notary"
      intro={<>
        <p className="lg-p"><strong style={STRONG}>Are you a notary?</strong> The service is on gov.gr: <a href={GOV_FINALIZE} {...EXT}>Validity and finalization of the ENFIA certificate</a> (in Greek).</p>
        <p className="lg-p">ENFIA is Greece’s annual property tax. The certificate is the document the notary asks for when a property changes hands.</p>
      </>}
      sections={SECTIONS}
      sources={[
        <>{'Check and finalization by the notary: '}<a href={GOV_FINALIZE} {...EXT}>Validity and finalization of the ENFIA certificate on gov.gr</a>.</>,
        <>{'ENFIA certificate, legal basis: Article 60 of the Tax Procedure Code, '}<a href={LAW.kfd.url} {...EXT}>Law 5104/2024 (Government Gazette A 58/2024)</a>{', formerly Article 54A of Law 4987/2022 as amended by Article 16 of Law 5036/2023.'}</>,
        <>{'Form, validity and issuing of the certificate: AADE Decision A.1085/2023 (Government Gazette B 3617/31.05.2023), as amended by A.1082/2024 (Government Gazette B 2900/22.05.2024) and A.1114/2024 (Government Gazette B 4293/22.07.2024, issue by the notary on acceptance of an inheritance). The procedure: '}<a href={MITOS_CERT} {...EXT}>ENFIA certificate in the National Register of Administrative Procedures</a>.</>,
        <>{'Automatic finalization of the income tax return: '}<a href={AADE_CALENDAR_URL} {...EXT}>AADE tax calendar</a>.</>,
      ]}
      faq={faqFor(athensParts().year)} faqTitle="What people ask about finalizing the ENFIA certificate"
      cta={{ title: 'ENFIA on a specific property', href: '/en/enfia-calculator', action: 'Estimate ENFIA',
        body: 'Enter the zone price, floor area, building age and floor from form E9. The calculator shows the annual ENFIA and how it is made up.' }} />
  );
}
