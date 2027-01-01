import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import {
  ANAK_KYA, ANAK_KYA_AMEND, ANAK_KYA_AMEND2, ANAK_PCT_I, ANAK_PCT_II, ANAK_PCT_I_MAX, ANAK_PCT_II_MAX,
  ANAK_PER_SQM, ANAK_CAP, ANAK_OTHER_COSTS, ANAK_MAX_SQM, ANAK_MAX_SQM_LARGE_FAMILY, ANAK_PERMIT_BY,
  ANAK_ENERGY_CLASS, ANAK_YEARS, ANAK_ELIGIBILITY_OPEN_TO, ANAK_ELIGIBILITY_CLOSED_TO,
  ANAK_FUNDING_CLOSED_FROM, ANAK_FUNDING_CLOSED_TO, ANAK_HREF, ANAK_RENT_FIXED_YEARS, ANAK_WORKS_BY, ANAK_WORKS_MONTHS, anakFundingState,
} from '@/lib/accounting/anakainisi2026';
import {
  renovationCap, renovationCredit, RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_FROM, RENO_39B_TO,
  RENO_39B_LAW, RENO_39B_KYA, RENO_39B_KYA_BASE, RENO_39B_OLD_RATE, RENO_39B_MATERIALS_SHARE, RENO_39B_KYA_TO,
} from '@/lib/accounting/renovation39b';
import { RENO_KYA_NOTE_EN, RENO_EXTENSION_EN } from '@/lib/i18n/en/tools/reno';
import { longDateEn, isoOfDmy } from '@/lib/i18n/en/dates';
import { countEn, firstArticleEn, greekLetterEn, kyaWithGazetteEn, lawsIn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Έκπτωση φόρου για ανακαίνιση» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Ο ίδιος κανόνας με τον ελληνικό: όριο, έτη, μερίδιο υλικών, παράθυρο
// δαπανών και παλιός συντελεστής από το lib/accounting/renovation39b.ts, τα
// παραδείγματα από τη `renovationCredit`. Το «Ανακαινίζω 2026» από το
// lib/accounting/anakainisi2026.ts: εκεί οι προτάσεις είναι ελληνικές, οπότε
// εδώ ξαναγράφονται στα αγγλικά από τις ΙΔΙΕΣ σταθερές. Τα έτη 2024 και 2025
// της «κλειστής κατοικίας» είναι γραμμένα μέσα στο ελληνικό ANAK_SCOPE_TEXT,
// όχι σε σταθερά: εδώ ακολουθούν το ίδιο κείμενο.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/renovation-tax-credit-greece';
const EL = '/odigos/ekptosi-forou-anakainisis';
const f = fmtFor('en');


const CAP = f.feWhole(RENO_39B_CAP);
const PER_YEAR = f.feWhole(RENO_39B_PER_YEAR);
const YEARS = countEn(RENO_39B_YEARS);
const FROM = longDateEn(isoOfDmy(RENO_39B_FROM));
const TO = longDateEn(isoOfDmy(RENO_39B_TO));
const MAT_DIV = f.fn(1 / RENO_39B_MATERIALS_SHARE);
const SHARE = `${f.fn(1)}/${MAT_DIV}`;
const OLD_PCT = f.fpRate(RENO_39B_OLD_RATE * 100);
const OLD_TIMES = f.fn(1 / RENO_39B_OLD_RATE, 1);
const [ITC, NEW_LAW] = lawsIn(RENO_39B_LAW);
const ARTICLE = firstArticleEn(RENO_39B_LAW);
const KYA = kyaWithGazetteEn(RENO_39B_KYA);
const KYA_BASE = kyaWithGazetteEn(RENO_39B_KYA_BASE);

// Τα δύο παραδείγματα και η δαπάνη πάνω από το όριο, όπως στον ελληνικό οδηγό.
const EX1 = { services: 12000, materials: 4000 };
const EX2 = { services: 9000, materials: 5000 };
const R1 = renovationCredit(EX1);
const R2 = renovationCredit(EX2);
const OVER = 25000;
const R_OVER = renovationCredit({ services: OVER, materials: 0 });

// «Ανακαινίζω 2026», από τις σταθερές της δράσης.
const ANAK = 'Anakainizo 2026';
const ANAK_RATES = `${f.fpRate(ANAK_PCT_I)} (income category I) or ${f.fpRate(ANAK_PCT_II)} (category II), rising to ${f.fpRate(ANAK_PCT_I_MAX)} and ${f.fpRate(ANAK_PCT_II_MAX)} with top-ups`;
const ANAK_CAPS = `up to ${f.feWhole(ANAK_PER_SQM)} per m² of main living space and up to ${f.feWhole(ANAK_CAP)} per home, including VAT`;
const ANAK_OTHER = `plus up to ${f.feWhole(ANAK_OTHER_COSTS)} at 100% for engineers, the energy performance certificate, the Electronic Building ID and permits`;
const ANAK_SCOPE = `homes with up to ${ANAK_MAX_SQM} m² of main living space (${ANAK_MAX_SQM_LARGE_FAMILY} m² for families with three or more children who will live there), a building permit dated no later than ${longDateEn(isoOfDmy(ANAK_PERMIT_BY))} and energy class ${greekLetterEn(ANAK_ENERGY_CLASS)} or lower. That covers vacant homes (unused in 2024 and 2025) that will become a main home or be let long-term as a main home, and homes the applicant already lives in`;
const ANAK_OBLIGATION = `The renovated home, vacant or owner-occupied, must remain a main home for at least ${countEn(ANAK_YEARS)} years after the work is completed, with no short-term rental, subletting or free use by others`;
const FUND_TO = longDateEn(isoOfDmy(ANAK_FUNDING_CLOSED_TO));
const fundingLine = (today: string) => anakFundingState(today) === 'closed'
  ? `Funding applications for vacant homes closed on ${FUND_TO}`
  : `Funding applications for vacant homes run from ${longDateEn(isoOfDmy(ANAK_FUNDING_CLOSED_FROM))} to ${FUND_TO}, on anakainisi.tee.gov.gr`;
const anakStatus = (today: string) => `Eligibility certificates closed on ${longDateEn(isoOfDmy(ANAK_ELIGIBILITY_OPEN_TO))} for owner-occupied homes and on ${longDateEn(isoOfDmy(ANAK_ELIGIBILITY_CLOSED_TO))} for vacant ones. ${fundingLine(today)}. Owner-occupied homes come after that, on a date to be announced. Only people who already hold a certificate can apply for funding. The certificate is not an approval: eligibility is checked again`;

const H1 = `Greek renovation tax credit: up to ${CAP} over ${YEARS} years`;
const DESC = `The Greek renovation tax credit equals what you spend, up to ${CAP} over ${YEARS} years, for costs until ${TO}. See the conditions.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-renovation-credit') });
}

const faqFor = (today: string): EnFaq[] => [
  {
    q: `Is the credit ${OLD_PCT} of the cost?`,
    a: `No. ${OLD_PCT} applied to costs from 2020 to 2022. For costs from ${FROM} to ${TO}, the tax cut equals the eligible cost, up to ${CAP} in total across all years.`,
  },
  {
    q: 'Over how many years is the credit spread?',
    a: `In ${YEARS} equal annual shares, so at most ${PER_YEAR} a year. In any year the credit cannot exceed the tax you owe for that year, and anything left over is not refunded.`,
  },
  {
    q: 'Does a cost paid in cash count?',
    a: 'No. Whatever you paid in cash does not count, however correct the receipt. Pay by card or by transfer from your account.',
  },
  {
    q: 'What must the receipt or invoice show?',
    a: `Your name and Greek tax number (AFM), the property’s number on the E9 return (ATAK), and labor and materials separately. Without the ATAK the cost is not recognized (${KYA_BASE}, Article 4).`,
  },
  {
    q: 'Can I get both a grant and the tax credit for the same renovation?',
    a: `No, it is one or the other. If the building joins a grant program such as Anakainizo or Exoikonomo, the costs give no tax credit (${ARTICLE}(1) of the Income Tax Code).`,
  },
  {
    q: 'How much of the materials cost counts?',
    a: `Materials count up to ${SHARE} of the value of the services. With ${f.feWhole(EX2.services)} of labor, up to ${f.feWhole(R2.materialsCounted)} of materials counts; anything above that is not an eligible cost.`,
  },
  {
    q: `Is this the same as ${ANAK}?`,
    a: `No. ${ANAK} (officially the Home Renovation program) is a grant of ${ANAK_RATES}, ${ANAK_CAPS}. ${fundingLine(today)}. The ${ARTICLE} credit reduces income tax instead.`,
  },
  {
    q: 'Can I apply for Anakainizo now?',
    a: anakFundingState(today) === 'closed'
      ? `Not for a vacant home: applications closed on ${FUND_TO}. For owner-occupied homes, the date is announced on anakainisi.tee.gov.gr and concerns only people who already hold an eligibility certificate. No new certificates are issued.`
      : `Only if you already hold an eligibility certificate for a vacant home, until ${FUND_TO}. For owner-occupied homes, the date will be announced. No new certificates are issued.`,
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

// The answer first (22/12/2026), 40 to 60 words, from the same constants as the calculator.
const QUICK = `Greece’s Article 39B cuts your income tax by what you spend on renovation, up to ${CAP}, `
  + `in ${YEARS} equal yearly shares of up to ${PER_YEAR}. Materials count up to ${SHARE} of services; each year’s `
  + `cut never exceeds that year’s tax. It covers costs from ${FROM} to ${TO}, paid electronically, with a receipt showing the ATAK.`;

export default function Page() {
  const sections = [
    {
      id: 'what', over: '1. The credit', title: 'Who can claim the renovation tax credit?',
      body: <>
        <p className="lg-p">The owner who paid for the renovation can claim it, and so can someone with usufruct (the right to use the home or its rent) or bare ownership (ownership without that use); a tenant cannot. It does not lower the income you declare: it lowers the tax itself.</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>If the property has another owner,</strong>{` the cap follows your share. With 50% it becomes ${f.feWhole(renovationCap(50))}. With usufruct or bare ownership it follows the value of that right.`}</li>
          <li><strong style={STRONG}>For work in common areas,</strong>{' your share of the building counts, with a certificate from the building manager.'}</li>
          <li><strong style={STRONG}>What a year’s tax cannot absorb is lost.</strong>{' It is not refunded and does not pass to the next year or to your spouse.'}</li>
        </ul>
        <p className="lg-p" style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-tertiary)' }}>{`${KYA_BASE}, Articles 1 and 2.`}</p>
      </>,
    },
    {
      id: 'limit', over: '2. The cap', title: 'How much is the credit at most?',
      body: <>
        <p className="lg-p">{`${CAP} is both the maximum eligible cost and the maximum tax credit, across all years together. Spread over ${YEARS} years, that is at most ${PER_YEAR} a year. Anyone working with the old ${OLD_PCT} sees at most ${f.feWhole(RENO_39B_CAP * RENO_39B_OLD_RATE)}, which is ${OLD_TIMES} times less than they are entitled to.`}</p>
        <p className="lg-p">{`Spending more than the cap doesn’t raise the credit. A renovation with an eligible cost of ${f.feWhole(OVER)} also gives at most ${f.feWhole(R_OVER.total)}. Nor can one year’s credit exceed that year’s tax: if the annual tax is below ${PER_YEAR}, the credit for that year is cut to the amount of tax.`}</p>
      </>,
    },
    {
      id: 'conditions', over: '3. Conditions', title: 'Which works count, and on what conditions?',
      body: <>
        <p className="lg-p">Work that saves energy or improves the home counts, in a building of any use:</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>Energy:</strong>{' insulation, windows and glazing, heating and cooling, a solar water heater or other hot water from renewables, solar panels for your own use, with or without a battery, ventilation with heat recovery, lighting in common areas.'}</li>
          <li><strong style={STRONG}>The home itself:</strong>{' plumbing, electrics, roof, walls and painting, floors, awnings and shading, an elevator, a car charging point.'}</li>
          <li><strong style={STRONG}>Not since 2025:</strong>{' fossil-fuel systems, such as oil or gas boilers and burners.'}</li>
        </ul>
        <p className="lg-p">All of these conditions apply together:</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>Electronic payment.</strong>{' By card or by transfer from an account, within the same year. Whatever you paid in cash does not count, however correct the receipt.'}</li>
          <li><strong style={STRONG}>A receipt or invoice with your details.</strong>{' It shows your name and Greek tax number (AFM), the property’s number on the E9 return (ATAK), and labor and materials separately. Without the ATAK the cost is not recognized; for common areas the address is enough.'}</li>
          <li><strong style={STRONG}>A provider established in Greece.</strong>{' The contractor or supplier is tax-resident in Greece or has a permanent establishment there.'}</li>
          <li><strong style={STRONG}>{`Materials up to ${SHARE} of services.`}</strong>{` Materials count only up to ${SHARE} of the value of the services. Anything above that is left out.`}</li>
        </ul>
        <p className="lg-p">{`Keep receipts and proof of payment from the first day: the accountant will ask for them at tax return time. The works and conditions are in Articles 3 and 4 of ${KYA_BASE}, as amended by ${KYA}.`}</p>
      </>,
    },
    {
      id: 'example', over: '4. Example', title: 'How is it worked out? Two examples',
      body: <>
        <p className="lg-p">{`An apartment renovation with ${f.feWhole(EX1.services)} of labor and ${f.feWhole(EX1.materials)} of materials, all paid electronically by the only owner.`}</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>Materials limit:</strong>{` ${f.feWhole(EX1.services)} / ${MAT_DIV} = ${f.feWhole(EX1.services * RENO_39B_MATERIALS_SHARE)}. Materials come to ${f.feWhole(EX1.materials)}, so they count in full.`}</li>
          <li><strong style={STRONG}>Eligible cost:</strong>{` ${f.feWhole(EX1.services)} + ${f.feWhole(R1.materialsCounted)} = ${f.feWhole(R1.eligible)}, exactly at the cap.`}</li>
          <li><strong style={STRONG}>{`Tax credit: ${f.feWhole(R1.total)},`}</strong>{` or ${f.feWhole(R1.perYear)} a year for ${YEARS} years, as long as each year’s tax is high enough.`}</li>
        </ul>
        <p className="lg-p">{`Now a different mix: ${f.feWhole(EX2.services)} of labor and ${f.feWhole(EX2.materials)} of materials, ${f.feWhole(EX2.services + EX2.materials)} in total.`}</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>Materials limit:</strong>{` ${f.feWhole(EX2.services)} / ${MAT_DIV} = ${f.feWhole(R2.materialsCounted)}. Materials come to ${f.feWhole(EX2.materials)}, so only ${f.feWhole(R2.materialsCounted)} counts.`}</li>
          <li><strong style={STRONG}>Eligible cost:</strong>{` ${f.feWhole(EX2.services)} + ${f.feWhole(R2.materialsCounted)} = ${f.feWhole(R2.eligible)}. The other ${f.feWhole(EX2.materials - R2.materialsCounted)} of materials doesn’t count.`}</li>
          <li><strong style={STRONG}>{`Tax credit: ${f.feWhole(R2.total)},`}</strong>{` or ${f.feWhole(R2.perYear)} a year for ${YEARS} years, instead of ${f.feWhole(EX2.services + EX2.materials)} if all the materials counted.`}</li>
        </ul>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>The mix is already visible in the quote. Ask the contractor for an itemized quote that separates labor from materials.</div>
      </>,
    },
    {
      id: 'confirm', over: '5. Duration', title: 'Until when does it apply?',
      body: <>
        <p className="lg-p">{`The rule applies to costs from ${FROM} to ${TO}. ${RENO_KYA_NOTE_EN} Before you commission the work, confirm two things with an accountant:`}</p>
        <ul className="lg-ul">
          <li>{`That the cost falls inside the window. Work done and paid for after ${TO} doesn’t count unless the window is extended again.`}</li>
          <li>{`That the tax is high enough to absorb up to ${PER_YEAR} a year. The credit never exceeds each year’s tax, and anything left over is not refunded.`}</li>
        </ul>
        <p className="lg-p">{`If you let property as a business: the same cost cannot be deducted both as a business expense and as an ${ARTICLE} credit.`}</p>
      </>,
    },
    {
      id: 'anakainizo', over: '6. A different program', title: `How does it differ from ${ANAK}?`,
      body: <>
        <p className="lg-p"><strong style={STRONG}>It is one or the other.</strong>{` If the building joins a grant program such as Anakainizo or Exoikonomo, the costs give no tax credit. Choose before you start. ${ANAK} (“I Renovate 2026”), officially the Home Renovation program, is a grant: money you do not pay back as long as you keep to the terms.`}</p>
        <div className="po-table-box" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ ['--tbl-min' as string]: '320px' }}>
              <caption>{`The ${ARTICLE} tax credit and the Home Renovation program`}</caption>
              <thead><tr><th scope="col">Point</th><th scope="col">{`${ARTICLE} tax credit`}</th><th scope="col">Home Renovation</th></tr></thead>
              <tbody>
                {([
                  ['What it is', 'A cut in income tax.', 'A grant.'],
                  ['What it covers', 'Work that saves energy or improves the home, in a building of any use.', `${ANAK_SCOPE.charAt(0).toUpperCase()}${ANAK_SCOPE.slice(1)}.`],
                  ['How much', `An amount equal to the eligible cost, up to ${CAP} in total, in ${YEARS} equal annual shares.`, `A grant of ${ANAK_RATES}. It is paid ${ANAK_CAPS}, ${ANAK_OTHER}.`],
                  ['What it requires', 'Electronic payment and a receipt showing your AFM and the ATAK.', `${ANAK_OBLIGATION}.`],
                ] as const).map(([k, a, b]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td className="po-stack-full" data-label={`${ARTICLE} tax credit`}>{a}</td>
                    <td className="po-stack-full" data-label="Home Renovation">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>{`${anakStatus(athensToday())}. Applications, the program guide and the FAQ are on the `}<a href={ANAK_HREF} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>Technical Chamber’s portal</a>{' (in Greek).'}</p>
        <p className="lg-p">Before you ask for the grant:</p>
        <ul className="lg-ul">
          <li>Order counts: applications are ranked by day and time until the money runs out.</li>
          <li>Approval first, work after. What you pay before the approval decision is not funded, except the energy performance certificate and the Electronic Building ID.</li>
          <li>{`Work finishes within ${ANAK_WORKS_MONTHS} months of approval and no later than ${longDateEn(isoOfDmy(ANAK_WORKS_BY))}. The home must go up at least one energy class.`}</li>
          <li>A home listed in the short-term rental registry is not accepted.</li>
          <li>{`If you transfer the home within ${countEn(ANAK_YEARS)} years, you return the whole grant. If you rent it out, the rent cannot rise for the first ${countEn(ANAK_RENT_FIXED_YEARS)} years.`}</li>
        </ul>
      </>,
    },
  ];
  return (
    <GuideShellEn share="en-guide-renovation-credit" quick={QUICK} el={EL} path={PATH} h1={H1} description={DESC} about={`Greek renovation tax credit: ${ARTICLE} of the Income Tax Code, cap and conditions`}
      intro={<>
        <p className="lg-p">{`${ARTICLE} of the Greek Income Tax Code (${ITC}) cuts the tax by an amount equal to the eligible cost of a renovation, up to ${CAP} in total. You will still hear “${OLD_PCT}”: that was the rule for costs from 2020 to 2022, and under it the benefit comes out ${OLD_TIMES} times smaller than today’s.`}</p>
        <p className="lg-p">{`This guide shows how the credit is worked out, which conditions to meet before you pay the first invoice and what to confirm before ${TO}.`}</p>
      </>}
      sections={sections}
      sources={[
        `Renovation tax credit: ${ARTICLE} of the Income Tax Code (${ITC}), as replaced by ${NEW_LAW}, in force from ${FROM} · a tax cut equal to the eligible cost · up to ${CAP} across all years, in ${YEARS} equal annual shares · materials up to ${SHARE} of the value of the services · electronic payment.`,
        `${RENO_EXTENSION_EN}: the rule applies to costs up to ${TO} (Article 66(14) of Law 4646/2019).`,
        `${KYA_BASE}: who qualifies, which works count and what the receipt must show. Amended by ${KYA}, which still states costs up to ${longDateEn(isoOfDmy(RENO_39B_KYA_TO))}; the law prevails.`,
        `Home Renovation (${ANAK}): ${kyaWithGazetteEn(ANAK_KYA)}, as amended by ${kyaWithGazetteEn(ANAK_KYA_AMEND)} and ${kyaWithGazetteEn(ANAK_KYA_AMEND2)}; the call for vacant homes (Technical Chamber of Greece, 56009/27.10.2026), the program guide and the FAQ on anakainisi.tee.gov.gr.`,
      ]}
      faq={faqFor(athensToday())} faqTitle="What people ask about the renovation tax credit"
      cta={{ title: 'The credit for a specific renovation', href: '/en/renovation-tax-credit-calculator', action: 'Calculate the credit',
        body: <>{`Labor, materials and, optionally, the tax for each year give the credit year by year. For what the renovation does to the yield, the `}<Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>rental yield calculator</Link>{` works it out the same way the ${PRODUCT_NAME} dashboard does.`}</> }} />
  );
}
