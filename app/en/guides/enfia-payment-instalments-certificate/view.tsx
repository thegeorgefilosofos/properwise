import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import { longDateEn, dayMonthEn, monthNameEn } from '@/lib/i18n/en/dates';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import { AADE_CALENDAR_URL } from '@/lib/tax/greekTaxCalendar';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT, enfiaInstalments as splitAnnual } from '@/lib/tools/enfiaSchedule';
import { SOURCES as LAW } from '@/lib/guides/sources';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { enfiaInstalments, enfiaIssueBasis, instalmentStatus, obligationOf } from '../../../odigos/enfia-2026-pliromi-doseis-pistopoiitiko/schedule';
import { ENFIA_FLAT, E9_FIX } from '../../../odigos/enfiaText';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «ΕΝΦΙΑ 2026: πληρωμή, δόσεις, πιστοποιητικό» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Οι δόσεις και η κατάστασή τους βγαίνουν από το ίδιο schedule.ts με τον
// ελληνικό (φορολογικό ημερολόγιο). Η απόφαση της ΑΑΔΕ διαβάζεται από τις
// σημειώσεις του ημερολογίου (`enfiaIssueBasis`) και γράφεται με τον αριθμό
// της. Τα μενού του myAADE μένουν με τα ελληνικά τους ονόματα, όπως στην οθόνη.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/enfia-payment-instalments-certificate';
const EL = '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko';
const f = fmtFor('en');
const long = longDateEn;

/** Ο οδηγός αφορά το εκκαθαριστικό αυτού του έτους, όπως ο ελληνικός. */
const YEAR = 2026;
const DATES = enfiaInstalments(YEAR);
const N = DATES.length;
const FIRST = DATES[0];
const LAST = DATES[N - 1];
const FIRST_OBL = obligationOf(YEAR, 'enfia-first');
const ISSUED = FIRST_OBL.confidence === 'statutory';
const BASIS = enfiaIssueBasis(YEAR);
const DECISION = BASIS ? /(\d+\/\d{2}-\d{2}-\d{4})/.exec(BASIS.decision)?.[1] ?? '' : '';
const AUTOFILE = obligationOf(YEAR, 'income-autofile').date;
const PORTAL = AADE_DESTINATIONS.enfia;
/** The instalments of the example flat (odigos/enfiaText.ts), from the engine. */
const PARTS = splitAnnual(ENFIA_FLAT.annual, YEAR);
const STRONG = { color: 'var(--text-primary)' } as const;
const ENFIA_PATH = PORTAL.steps.slice(0, -1);
const PATH_TEXT = ENFIA_PATH.map(s => `“${s}”`).join(' › ');
const RULE = `up to ${ENFIA_INSTALMENTS} monthly installments, the last one no later than ${monthNameEn(Number(LAST.slice(5, 7)))} of the following year, as the law provides. Each installment must be at least ${f.feWhole(ENFIA_MIN_INSTALMENT)}, so a small amount means fewer installments.`;
const MITOS_CERT = 'https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%A0%CE%B9%CF%83%CF%84%CE%BF%CF%80%CE%BF%CE%B9%CE%B7%CF%84%CE%B9%CE%BA%CF%8C_%CE%95%CE%9D.%CE%A6.%CE%99.%CE%91.';
const GOV_FINALIZE = 'https://www.gov.gr/arxes/anexartete-arkhe-demosion-esodon-aade/anexartete-arkhe-demosion-esodon-aade/egkuroteta-oristikopoiese-pistopoietikou-enphia';

const H1 = `ENFIA ${YEAR}: payment, installments and the certificate`;
// Ο ΤΙΤΛΟΣ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ ΧΩΡΙΣΤΑ ΑΠΟ ΤΟ H1 (έλεγχος SEO 14/12/2026): το H1
// ξεπερνούσε τους 65 χαρακτήρες και η Google θα τον έκοβε στη μέση.
// «HOW TO PAY … ONLINE» (26/12/2026): ο κόσμος γράφει «how to pay enfia tax online»
// και «pay enfia online»· ο τίτλος έλεγε μόνο «payment».
const TITLE = `How to pay ENFIA ${YEAR} online: installments and the certificate`;
const DESC = `When each ${YEAR} ENFIA installment is due, where to click on myAADE to pay, how to get an ENFIA certificate for a sale and who finalizes it, with sources.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-enfia-payment') });
}

const FAQ: EnFaq[] = [
  { q: `When is ENFIA ${YEAR} paid?`, a: `${ISSUED ? 'From' : 'The installments are expected from'} ${long(FIRST)} to ${long(LAST)}, in one payment or in up to ${ENFIA_INSTALMENTS} monthly installments. Each installment is due on the last working day of its month.` },
  { q: 'In how many installments can ENFIA be paid?', a: `ENFIA is paid in one payment or in ${RULE} With ${N} installments, the first is due on ${long(FIRST)} and the last on ${long(LAST)}.` },
  { q: 'What happens if I pay an ENFIA installment late?', a: 'Interest runs on that installment from the day after it was due until the day you pay (Tax Procedure Code, Article 52(1)). myAADE shows the exact amount on the day of payment.' },
  { q: 'How is ENFIA paid?', a: `Sign in to ${PORTAL.portal} with TAXISnet credentials and go to ${PATH_TEXT}. The assessment notice shows a payment ID, the code that tells the bank which tax you are paying. You pay with it through web banking.` },
  { q: 'How is an ENFIA certificate issued?', a: `You get it online, at no cost, from ${PORTAL.portal}: ${PATH_TEXT}, then Certificates, where you enter the property’s ATAK, its number on form E9. For a sale you get it even if you owe ENFIA. For a parental gift or a donation, the debts must be settled first.` },
  { q: 'What is finalizing the ENFIA certificate?', a: 'It ties the certificate to one deed. The notary does it, not the owner. After that the certificate can’t be used again: a second deed needs a new one.' },
];

const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } } as const;
const LINK = EXT.style;

// The answer first (22/12/2026), 40 to 60 words, dates from the same calendar as the table.
const QUICK = `ENFIA ${YEAR} is paid in one go or in up to ${ENFIA_INSTALMENTS} monthly installments. `
  + (ISSUED ? `The first is due on ${longDateEn(FIRST)} and the last on ${longDateEn(LAST)}. ` : `The installments are expected from ${longDateEn(FIRST)} to ${longDateEn(LAST)}. `)
  + 'Pay online through your bank, with the payment ID on your myAADE assessment notice.';

export default function Page() {
  const today = athensToday();
  const { left, next } = instalmentStatus(DATES, today);
  const sections = [
    {
      id: 'installments', over: '1. Installments', title: `When is each ${YEAR} ENFIA installment due?`,
      body: <>
        <p className="lg-p">Each installment is due on the last working day of its month. When the month ends on a weekend or holiday, the installment is due earlier, not later. The dates in the table already allow for that.</p>
        <p className="lg-p"><strong style={STRONG}>Example.</strong>{` A ${ENFIA_FLAT.sqm} m² flat on the third floor, ${ENFIA_FLAT.years} years old, with a zone price of ${f.feWhole(ENFIA_FLAT.price)} per m², has an ENFIA of about ${f.fe(ENFIA_FLAT.annual)} a year. In ${PARTS.length} installments you pay ${f.fe(PARTS[0].amount)} a month.`}</p>
        <p className="lg-p">{next
          ? `Today, ${long(today)}, ${left} of the ${N} installments remain. The next one is due on ${long(next)}.`
          : `All ${YEAR} ENFIA installments are past due. The next assessment and its first installment are on the tax deadlines page.`}</p>
        <div className="po-table-box gd-table gd-table-wide" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table" style={{ ['--tbl-min' as string]: '300px' }}>
              <caption>{`ENFIA ${YEAR} installments`}</caption>
              <thead><tr><th scope="col">Installment</th><th scope="col">Due</th></tr></thead>
              <tbody>
                {DATES.map((d, i) => (
                  <tr key={d}>
                    <th scope="row">
                      <span style={{ display: 'block', fontWeight: 600, color: 'var(--text-primary)' }}>{`Installment ${i + 1}`}</span>
                      <span style={{ display: 'block', marginTop: 2, fontSize: 13, color: 'var(--text-tertiary)' }}>
                        {d < today ? 'Past due' : d === next ? 'Next' : FIRST_OBL.confidence === 'statutory' ? 'Date set by law' : 'Last year’s date'}
                      </span>
                    </th>
                    <td className="gd-date"><time dateTime={d}>{f.date(d)}</time></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>,
    },
    {
      id: 'pay', over: '2. Payment', title: 'How do you pay ENFIA on myAADE?',
      body: <>
        <ol className="lg-ul">
          <li>Sign in to <a href={PORTAL.url} {...EXT}>{PORTAL.portal}</a> with TAXISnet credentials.</li>
          <li>{`Go to ${PATH_TEXT}. The assessment notice is shown and saved there.`}</li>
          <li>Find the payment ID (“Tautotita Ofeilis”) on the assessment notice, the code that tells the bank which tax you are paying.</li>
          <li>Pay through web banking, with that payment ID.</li>
        </ol>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>If you miss the date of an installment, interest runs on it from the next day until the day you pay (Article 52(1) of the Tax Procedure Code).</div>
      </>,
    },
    {
      id: 'check', over: '3. Before you pay', title: 'How do you check that the amount is right?',
      body: <>
        <p className="lg-p">Compare it with your own estimate. The assessment comes from what you declared on form E9, the list of your properties at AADE. If a purchase, sale or inheritance wasn’t declared, the amount is wrong.</p>
        <p className="lg-p">The <Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link> gives an estimate from floor area, zone price, age and floor. If it is far off the assessment, check form E9 or ask an accountant. The formula is in the guide <Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>How ENFIA is calculated</Link>.</p>
        <p className="lg-p"><strong style={{ color: 'var(--text-primary)' }}>Found a mistake in form E9?</strong>{` ${E9_FIX.en}`}</p>
        <p className="lg-p">{E9_FIX.municipalityEn}</p>
      </>,
    },
    {
      id: 'certificate', over: '4. Certificate', title: 'How do you get the ENFIA certificate for a sale?',
      body: <>
        <p className="lg-p">You get it yourself on myAADE, at no cost, with TAXISnet credentials. The notary asks for it when a property changes hands or a charge such as a mortgage is registered on it (Article 60 of the Tax Procedure Code, Law 5104/2024).</p>
        <ol className="lg-ul">
          <li>Sign in to <a href={PORTAL.url} {...EXT}>{PORTAL.portal}</a>{` and go to ${PATH_TEXT}.`}</li>
          <li>From the available actions choose Certificates.</li>
          <li>Enter the ATAK (the property’s tax ID number) of the property you need the certificate for. Have it to hand before you start.</li>
        </ol>
        <p className="lg-p" style={{ marginTop: 16 }}>What to know before you ask for it:</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>What it confirms for a sale.</strong> Only that the property appears on form E9 for the previous five years. If it is issued after that year’s assessment, it covers six years, including the year of the sale.</li>
          <li><strong style={STRONG}>If you owe ENFIA.</strong>{` For a sale you still get it, since ${long('2023-06-01')} (Article 16 of Law 5036/2023).`}</li>
          <li><strong style={STRONG}>How long it is valid.</strong> If it was issued before that year’s ENFIA assessments come out, it is valid only until the day they do. If it was issued after them, it is valid until 31 December of the same year (AADE Decision A.1085/2023, Article 1(6), as in force).</li>
          <li><strong style={STRONG}>Small differences in floor area.</strong> A difference of up to 5 m² for a building or 2% for a plot doesn’t stop the deed (Article 60(1)).</li>
          <li><strong style={STRONG}>For an inheritance.</strong> The notary can issue it for the property of the deceased, with the heir’s authorization.</li>
        </ul>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>For a parental gift or a donation the rules are stricter. You must not owe overdue ENFIA on the property you are giving. The ENFIA on your other properties must be paid or in a payment arrangement. If you owe tax on the property you are giving, the deed can go ahead only if the notary pays it to AADE within three working days (Article 60(1) and (3), Law 5104/2024).</div>
      </>,
    },
    {
      id: 'finalization', over: '5. Finalization', title: 'What does finalizing the ENFIA certificate mean?',
      body: <>
        <p className="lg-p">The notary does it, when the deed is signed. You don’t have to do anything. It concerns the certificate, not the tax: the notary checks on TAXISnet that the certificate is valid, attaches it to the deed and ties it to that deed. A second deed needs a new certificate.</p>
        <p className="lg-p">{`It isn’t the same as the automatic finalization of the income tax return, which AADE does for pre-filled returns left unchanged until ${dayMonthEn(AUTOFILE)}. The dates are in the `}<Link href="/en/tax-deadlines" className="lp-link" style={LINK}>tax deadlines for property owners</Link>.</p>
      </>,
    },
  ];
  return (
    <GuideShellEn share="en-guide-enfia-payment" quick={QUICK} el={EL} path={PATH} h1={H1} description={DESC} about={`ENFIA ${YEAR}: payment, installments, the ENFIA certificate and its finalization`}
      intro={<>
        <p className="lg-p">{ISSUED
          ? `The ${YEAR} ENFIA assessment notices are posted on ${PORTAL.portal}, the online portal of AADE, the Greek tax authority. ENFIA is Greece’s annual property tax.`
          : `The ${YEAR} ENFIA assessment hasn’t been issued yet. The dates on this page follow last year’s schedule and will be confirmed when it is issued.`}</p>
        <p className="lg-p">The guide covers when each installment is due, how to pay, how to get an ENFIA certificate for a sale and what finalizing it means.</p>
      </>}
      sections={sections}
      sources={[
        BASIS
          ? `ENFIA ${YEAR} assessment: AADE Decision A.${DECISION}. Installments and deadlines: Article 15 of Law 5219/2025, Government Gazette A 130/18.07.2025 (each installment by the last working day of its month).`
          : `ENFIA installments and deadlines: Article 15 of Law 5219/2025, Government Gazette A 130/18.07.2025. The ${YEAR} assessment is announced by AADE.`,
        `Access to the assessment (${ENFIA_PATH.map(s => `“${s}”`).join(' › ')}) and payment with the payment ID through web banking: AADE press releases of ${f.date(`${YEAR}-03-15`)} and ${f.date(`${YEAR}-05-08`)}.`,
        'ENFIA certificate, legal basis: Article 60 of Law 5104/2024 (Tax Procedure Code), formerly Article 54A of Law 4987/2022 as amended by Article 16 of Law 5036/2023. From 01.06.2023, for a sale it only confirms that the property appears on the ENFIA return for the previous five years (six, including the year of transfer, if it is issued after that year’s assessment). Start: AADE press release of 31.05.2023.',
        <>{'Interest on late payment: Article 52(1) of the Tax Procedure Code, '}<a href={LAW.kfd.url} {...EXT}>Law 5104/2024 (Government Gazette A 58/2024)</a>{', p. 1361.'}</>,
        <>{'Form, content, validity and issuing procedure of the certificate: AADE Decision A.1085/2023 (Government Gazette B 3617/31.05.2023), as amended by A.1082/2024 (Government Gazette B 2900/22.05.2024, how long it is valid) and A.1114/2024 (Government Gazette B 4293/22.07.2024, new templates and digital issue by the notary on acceptance of an inheritance) · '}<a href={MITOS_CERT} {...EXT}>ENFIA certificate in the National Register of Administrative Procedures</a>.</>,
        <>{'Finalization by the notary: '}<a href={GOV_FINALIZE} {...EXT}>Validity and finalization of the ENFIA certificate on gov.gr</a>.</>,
        <>{'Automatic finalization of the income tax return and every other deadline: '}<a href={AADE_CALENDAR_URL} {...EXT}>AADE tax calendar</a>.</>,
        E9_FIX.sourceEn,
      ]}
      faq={FAQ} faqTitle="What people ask about paying ENFIA"
      cta={{ title: 'Check the amount before paying', href: '/en/enfia-calculator', action: 'Check the amount',
        body: 'Enter floor area, zone price, age and floor and compare the estimate with the assessment notice. The calculation runs on the device.' }} />
  );
}
