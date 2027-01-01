import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { computeRentAdjustment } from '@/lib/documents/rentAdjustment';
import { COMMERCIAL_RENT_CAP_2027 as CAP, rentCapNewLeaseEn, rentCapSecondYearEn, COMMERCIAL_RENT_CAPS } from '@/lib/documents/rentCap';
import { articleEn, lawsIn } from '@/lib/i18n/en/guides/cite';
import { COMMERCIAL_STAMP_DUTY } from '@/lib/billing/commercialLease';
import { RENT_ADJUSTMENT_SHARE, RENT_INDEX, RENT_INDEX_LATEST } from '@/lib/market/cpi';
import { monthEn } from '@/lib/i18n/en/tools/raise';
import { longDateEn } from '@/lib/i18n/en/dates';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Πλαφόν στις επαγγελματικές μισθώσεις 2026» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Το όριο, η περίοδος και το έτος βάσης από το `COMMERCIAL_RENT_CAP_2027`, το
// παράδειγμα από την `computeRentAdjustment`, το τέλος από το
// `COMMERCIAL_STAMP_DUTY` και το μερίδιο του ΔΤΚ από το `RENT_ADJUSTMENT_SHARE`
// (ο ελληνικός οδηγός το γράφει με το χέρι). Οι αριθμοί νόμων, το ΠΔ 34/1995,
// τα 15.000 τ.μ. του εμπορικού κέντρου και το 100% του Δημοσίου είναι γραμμένα
// με το χέρι στον ελληνικό οδηγό, χωρίς σταθερά· εδώ τον ακολουθούν.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/commercial-rent-cap-greece-2026';
const EL = '/odigos/plafon-3-emporikes-misthoseis-2026';
const f = fmtFor('en');

const CAP_PCT = f.fpRate(CAP.pct);
const FROM = longDateEn(CAP.from);
const TO = longDateEn(CAP.to);
const YEAR = Number(CAP.from.slice(0, 4));
const BASE_YEAR = YEAR - 1;
const CAP_FACTOR = f.fn(1 + CAP.pct / 100, 2);
const STAMP = f.fpRate(COMMERCIAL_STAMP_DUTY * 100);
const CPI_SHARE = f.fpRate(RENT_ADJUSTMENT_SHARE * 100);
const EX = { rent: 1_500, clause: 5, low: 2 } as const;
const R = computeRentAdjustment({ currentRent: EX.rent, method: 'percent', percent: EX.clause, capPct: CAP.pct });
const R_LOW = computeRentAdjustment({ currentRent: EX.rent, method: 'percent', percent: EX.low, capPct: CAP.pct });
const DIFF = R.uncappedRent - R.newRent;
const stamp = (rent: number) => f.fe(rent * COMMERCIAL_STAMP_DUTY);
// ΚΑΙ ΟΙ ΔΥΟ ΠΕΡΙΟΔΟΙ ΑΠΟ ΤΗΝ ΑΡΧΗ (27/12/2026), όπως στον ελληνικό οδηγό: από το
// `COMMERCIAL_RENT_CAPS`. Η διάταξη κάθε περιόδου διαβάζεται από τη σταθερά (αριθμός
// άρθρου πριν από τον αριθμό του νόμου) και γράφεται με τον κανόνα του cite.ts.
// Ποιες μισθώσεις πιάνει το 2027: `rentCapSecondYearEn`.
const PERIODS = COMMERCIAL_RENT_CAPS.map(c => {
  const year = Number(c.from.slice(0, 4));
  const article = articleEn(c.law.slice(0, c.law.search(/\d+\/\d{4}/)));
  return { year, span: `${longDateEn(c.from)} to ${longDateEn(c.to)}`, pct: f.fpRate(c.pct), base: year - 1, law: `${article} of ${lawsIn(c.law)[0]}` };
});
const NOW = PERIODS[PERIODS.length - 1];
/** The period that has ended, for comparison only. */
const PAST = PERIODS[PERIODS.length - 2];
const GAZETTE = 'Government Gazette A 221/23.12.2026';
const INDEX = RENT_INDEX[RENT_INDEX_LATEST];
const YEARS = PERIODS.map(p => p.year).join(' and ');

const H1 = `Greece’s ${CAP_PCT} cap on commercial rent increases in ${YEARS}`;
// Ο ΤΙΤΛΟΣ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ ΧΩΡΙΣΤΑ ΑΠΟ ΤΟ H1 (έλεγχος SEO 14/12/2026): το H1
// ξεπερνούσε τους 65 χαρακτήρες και η Google θα τον έκοβε στη μέση.
const TITLE = `Greece’s ${CAP_PCT} commercial rent cap in ${YEARS}`;
const DESC = `In ${YEAR}, rent increases on existing commercial leases in Greece stop at ${CAP_PCT} of the ${BASE_YEAR} rent. Who it covers, with an example.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-rent-cap') });
}

const EXEMPT = [
  'Real estate investment companies (REICs).',
  'Companies majority-owned by alternative investment funds (AIFs), unless the funds are based in a non-cooperative or high-risk country.',
  'Operators of shopping centers with at least 15,000 m² of floor space.',
  'Companies wholly owned by the Greek state, and their subsidiaries.',
];

const FAQ: EnFaq[] = [
  {
    q: `How much can commercial rent go up in ${YEAR}?`,
    a: `Up to ${CAP_PCT} of the ${BASE_YEAR} rent, even if the lease or the index gives more. The cap runs from ${FROM} to ${TO} (${NOW.law}, ${GAZETTE}). ELSTAT’s index for an increase in ${monthEn(RENT_INDEX_LATEST)} is ${f.fpRate(INDEX)}${INDEX > CAP.pct ? ', above the cap' : ''}.`,
  },
  {
    q: `Does the ${CAP_PCT} cap apply to residential leases?`,
    a: `No. The cap applies only to existing commercial leases under Presidential Decree 34/1995. There is no general state cap on residential rents; there, an increase rests on the rent review clause in the lease or a new agreement the tenant accepts.`,
  },
  {
    q: `What if the lease sets a ${f.fpRate(EX.clause)} increase?`,
    a: `In ${YEAR} the increase cannot exceed ${CAP_PCT} of the ${BASE_YEAR} rent. With rent of ${f.feWhole(EX.rent)}, the new rent goes up to ${f.feWhole(R.newRent)}, not ${f.feWhole(R.uncappedRent)}. If the clause gives less than ${CAP_PCT}, the clause applies. The cap also covers increases agreed in advance: the law does not exclude them.`,
  },
  {
    q: 'What if the lease has no rent review clause?',
    a: `The law provides for a first review two years after the lease starts. Its size depends on the value of the property, so ask a lawyer. After that, the rent rises every year by ${CPI_SHARE} of the change in the consumer price index. The new rent is due from the landlord’s written notice (Article 7 of Presidential Decree 34/1995).`,
  },
  {
    q: `Does it apply to a lease signed in ${YEAR}?`,
    a: `${rentCapNewLeaseEn(YEAR)} ${rentCapSecondYearEn()}`,
  },
  {
    q: `Which landlords are exempt from the ${CAP_PCT} cap?`,
    a: `${EXEMPT.join(' ')} If you’re not sure whether you fall into one of these, check with a lawyer or an accountant.`,
  },
  {
    q: `Will the cap apply in ${YEAR + 1}?`,
    a: `That has not been decided. The law in force today sets the cap until ${TO} (${NOW.law}).`,
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

// The answer first (22/12/2026), 40 to 60 words, with the worked example from the engine.
const QUICK = `Rent increases on existing commercial leases in Greece stop at ${CAP_PCT} of the ${BASE_YEAR} rent in ${YEAR}, whatever the lease says (${NOW.law}). `
  + `The cap runs until ${TO}. `
  + `A ${f.feWhole(EX.rent)} rent with a ${f.fpRate(EX.clause)} clause becomes `
  + `${f.fe(R.newRent)} instead of ${f.fe(R.uncappedRent)}. Homes are not covered; new leases are generally treated as exempt.`;

export default function Page() {
  const sections = [
    {
      id: 'the-cap', over: '1. The rule', title: 'How much can commercial rent go up?',
      body: <>
        <p className="lg-p">{`On existing commercial leases under Presidential Decree 34/1995, a rent increase from ${FROM} to ${TO} may not exceed ${CAP_PCT} of the ${BASE_YEAR} rent. The cap applies even if market rents rose further. The legal basis is Article 96(1) of Law 5007/2022, as amended by ${NOW.law} (${GAZETTE}).`}</p>
        <p className="lg-p">{`In ${PAST.year} the same percentage applied to the ${PAST.base} rent (${PAST.law}).`}</p>
        <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ ['--tbl-min' as string]: '320px' }}>
              <caption>{`The two periods of the ${CAP_PCT} cap`}</caption>
              <thead><tr><th scope="col">Period</th><th scope="col">Cap and base</th><th scope="col">Provision</th></tr></thead>
              <tbody>
                {PERIODS.map(p => (
                  <tr key={p.year}>
                    <th scope="row">{p.span}</th>
                    <td data-label="Cap and base">{`${p.pct} of the ${p.base} rent`}</td>
                    <td data-label="Provision">{p.law}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p">{`${CAP_PCT} is a ceiling, not a required increase. If the clause in the lease gives a smaller increase, the clause applies.`}</p>
      </>,
    },
    {
      id: 'which-leases', over: '2. Scope', title: 'Which leases does it cover?',
      body: <>
        <p className="lg-p">{`For the ${YEAR} period, the cap applies when all three are true:`}</p>
        <ul className="lg-ul">
          <li>The lease is commercial or professional and governed by Presidential Decree 34/1995.</li>
          <li>{`The lease already exists, meaning it wasn’t signed in ${YEAR}.`}</li>
          <li>{`The increase takes effect between ${FROM} and ${TO}.`}</li>
        </ul>
        <p className="lg-p">{`The calculation starts from the ${BASE_YEAR} rent, not the rent in the original lease. The same goes for a clause linked to the consumer price index: if the change the lease calls for exceeds ${CAP_PCT}, the increase stops at ${CAP_PCT}.`}</p>
        <p className="lg-p">{`${rentCapSecondYearEn()} Only the starting rent of leases signed in ${YEAR} is agreed freely. The cap also covers increases agreed in advance as a fixed amount or percentage.`}</p>
      </>,
    },
    {
      id: 'outside', over: '3. Outside the cap', title: 'Does it cover homes and new leases?',
      body: <>
        <p className="lg-p">{`The cap doesn’t apply to residential leases. There is no general state cap on residential rents. There, an increase rests on the rent review clause in the lease or a new agreement the tenant accepts.`}</p>
        <p className="lg-p">{rentCapNewLeaseEn(YEAR)}</p>
      </>,
    },
    {
      id: 'exemptions', over: '4. Exemptions', title: 'Which landlords are exempt?',
      body: <>
        <p className="lg-p">Four kinds of landlord are not bound by the cap:</p>
        <ul className="lg-ul">{EXEMPT.map(x => <li key={x}>{x}</li>)}</ul>
        <p className="lg-p">{`If you’re not sure whether you fall into one of these, check with a lawyer or an accountant before you apply an increase above ${CAP_PCT}.`}</p>
      </>,
    },
    {
      id: 'example', over: '5. Example', title: `Example: the lease says ${f.fpRate(EX.clause)}, the cap is ${CAP_PCT}`,
      body: <>
        <p className="lg-p">{`A commercial lease with rent of ${f.feWhole(EX.rent)} a month in ${BASE_YEAR}. The lease provides for a ${f.fpRate(EX.clause)} increase each year and the increase takes effect in ${YEAR}.`}</p>
        <ul className="lg-ul">
          <li><strong style={STRONG}>Under the lease clause:</strong>{` ${f.feWhole(EX.rent)} × ${f.fpRate(EX.clause)} = ${f.feWhole(R.uncappedRent - EX.rent)}, so ${f.feWhole(R.uncappedRent)}.`}</li>
          <li><strong style={STRONG}>{`With the cap: ${f.feWhole(EX.rent)} × ${CAP_PCT} = ${f.feWhole(R.increase)}, so up to ${f.feWhole(R.newRent)}.`}</strong></li>
          <li><strong style={STRONG}>Difference:</strong>{` ${f.feWhole(R.uncappedRent)} − ${f.feWhole(R.newRent)} = ${f.feWhole(DIFF)} a month, or ${f.feWhole(DIFF * 12)} over twelve months.`}</li>
        </ul>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`If the clause gave ${f.fpRate(EX.low)}, the new rent would be ${f.feWhole(EX.rent)} × ${f.fn(1 + EX.low / 100, 2)} = ${f.feWhole(R_LOW.newRent)}. That is below the ${f.feWhole(R.newRent)} cap, so the clause applies unchanged.`}</div>
      </>,
    },
    {
      id: 'in-practice', over: '6. In practice', title: 'What should the landlord do?',
      body: <>
        <ul className="lg-ul">
          <li>Read the rent review clause: a percentage or an index, and the month it applies.</li>
          <li>{`Work out the rent under the clause and compare it with the previous year’s rent × ${CAP_FACTOR} (the ${BASE_YEAR} rent for ${YEAR}). Keep the lower of the two.`}</li>
          <li>The <Link href="/en/rent-increase-calculator" className="lp-link" style={LINK}>rent increase calculator</Link>{' does the comparison for you and shows the rent year by year, with the cap where it applies.'}</li>
          <li>Charge the lower of the two amounts.</li>
          <li>If the clause is worded unclearly or you are considering an exemption, check with a lawyer or an accountant before you send the notice to the tenant.</li>
        </ul>
      </>,
    },
    {
      id: 'transaction-duty', over: '7. The duty', title: 'What is the Digital Transaction Duty on commercial leases?',
      body: <>
        <p className="lg-p">{`The Digital Transaction Duty is ${STAMP} of the rent on a commercial lease. It replaced stamp duty, at the same rate (Article 6 of Law 5177/2025). In the example, on ${f.feWhole(R.newRent)} it is ${stamp(R.newRent)} a month, instead of ${stamp(R.uncappedRent)} on ${f.feWhole(R.uncappedRent)}. It isn’t owed if the lease has lawfully opted into VAT.`}</p>
        <p className="lg-p">The landlord declares and pays it. Residential leases don’t carry it.</p>
      </>,
    },
  ];
  return (
    <GuideShellEn share="en-guide-rent-cap" quick={QUICK} el={EL} path={PATH} h1={H1} description={DESC} about={`The ${CAP_PCT} cap on rent increases for existing commercial leases in Greece in ${YEARS}`}
      intro={<>
        <p className="lg-p">{`If you let commercial property on a lease that is already running, a rent increase has a ${CAP_PCT} ceiling in ${YEAR} too, even if the clause in the lease gives a higher percentage. This guide shows the two periods, which leases the cap covers, which it leaves out, which landlords are exempt and how much the rent changes in a worked example.`}</p>
      </>}
      sections={sections}
      sources={[
        `Cap of ${CAP_PCT} on the ${BASE_YEAR} rent for increases on existing commercial leases (Presidential Decree 34/1995), from ${FROM} to ${TO}: ${NOW.law} (${GAZETTE}), amending Article 96(1) of Law 5007/2022. For ${PAST.year}: ${PAST.law}.`,
        `Outside the cap: residential leases and landlords that are real estate investment companies, companies majority-owned by alternative investment funds, shopping center operators of at least 15,000 m² or companies wholly owned by the state, with their subsidiaries (Article 96(2) of Law 5007/2022, Government Gazette A 241/23.12.2022). New leases signed in ${YEAR} are not excluded explicitly; their exclusion is the prevailing reading.`,
        `Digital Transaction Duty of ${STAMP} on the rent of a commercial lease, replacing stamp duty at the same rate · Article 6 of Law 5177/2025. Residential leases and who pays: Article 6(2) and (3) (Government Gazette A 21/14.02.2025).`,
        'Leases with no rent review clause: Article 7(2), (3) and (5) of Presidential Decree 34/1995 (Government Gazette A 30/10.02.1995).',
        `Rent increases linked to the consumer price index: the twelve-month change or ${CPI_SHARE} of it, as the lease specifies (ELSTAT monthly release).`,
      ]}
      faq={FAQ} faqTitle="What people ask about the cap"
      cta={{ title: 'What is left of the new rent after tax', href: '/en/rental-yield-calculator', action: 'Calculate the net amount',
        body: `In the rental yield calculator you enter the new rent and see what is left after tax, ENFIA and costs. The ${PRODUCT_NAME} dashboard works it out the same way.` }} />
  );
}
