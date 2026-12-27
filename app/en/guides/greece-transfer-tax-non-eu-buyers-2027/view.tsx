import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { NON_EU_GUIDE } from '../../../odigos/exoteriko';
import {
  FROM, LAST_OLD_DAY, RATES, EXAMPLES, SOURCE_URL, CALC_QUERY,
} from '../../../odigos/foros-metavivasis-agorastes-ektos-ee-2027/numbers';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο 15% ΓΙΑ ΑΓΟΡΑΣΤΕΣ ΕΚΤΟΣ ΕΕ/ΕΟΧ, ΣΤΑ ΑΓΓΛΙΚΑ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το ερώτημα έχει ημερομηνία και τα ξένα μέσα γράφουν άλλες. Η σελίδα λέει τι
// γράφει το ΦΕΚ με το άρθρο και υπολογίζει με τη μηχανή του υπολογιστή
// εξόδων αγοράς (../../../odigos/…/numbers.ts). Κανένα ποσοστό στο χέρι.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/greece-transfer-tax-non-eu-buyers-2027';
const CALC = `/en/property-purchase-costs${CALC_QUERY}`;
const f = fmtFor('en');
const pct = (r: number) => f.fpRate(r * 100);
const ON = f.date(FROM);
const MAIN = pct(RATES.main), USUAL = pct(RATES.usual), MUNI = pct(RATES.municipal);
const TOTAL = pct(RATES.total), USUAL_TOTAL = pct(RATES.usualTotal);

const H1 = 'Greece’s higher transfer tax for buyers resident outside the EU/EEA';
const DESC = `From ${ON}, a home bought in Greece by a tax resident outside the EU/EEA pays ${MAIN} transfer tax, not ${USUAL}. Who it covers, exceptions, examples.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-non-eu-transfer-tax') });
}

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
/** Ποσό σε μία γραμμή: «250.000€», ποτέ «250.0 / 00€». */
const NOWRAP = { whiteSpace: 'nowrap' } as const;
const EX = EXAMPLES[1];

const FAQ: EnFaq[] = [
  {
    q: 'Does the higher rate depend on citizenship?',
    a: `No. The law looks at where you are tax-resident on the day the tax arises, normally the day of the final contract, not at the passport. A Greek or EU citizen who is tax-resident outside the EU/EEA falls under the ${MAIN} unless Article 42 covers them; a non-EU citizen who is tax-resident in Greece pays the usual ${USUAL}.`,
  },
  {
    q: 'I signed a preliminary contract before the start date. Which rate applies?',
    // Δύο διατάξεις με αντίθετο αποτέλεσμα: βλ. το σχόλιο του ελληνικού οδηγού.
    a: `It isn’t settled. The ${MAIN} rule covers final contracts signed on or after ${ON} (Article 53(8) of Law 5355/2026). But the Property Tax Code also says that, when a preliminary contract was signed before a notary and the final one follows within two years, the rate in force on the day of the preliminary contract applies (Article 26), which would be ${USUAL}. On a home of ${f.feWhole(EX.price)} the gap is large: ${f.feWhole(EX.before)} or ${f.feWhole(EX.after)}. Before you sign the final contract, ask your notary to get a written answer from AADE, the Greek tax authority. A private agreement or a deposit alone isn’t a notarial preliminary contract.`,
  },
  {
    q: 'Does it apply to land, shops or offices?',
    a: `The new paragraph speaks of the purchase of a home by a natural person. Land, commercial property and purchases by companies are not in its text and keep the usual ${USUAL}.`,
  },
  {
    q: `Is the municipal surcharge added on top of the ${MAIN}?`,
    a: `Our calculators add it: paragraph 5 of the same Article 27 imposes ${MUNI} on the tax due “under this article”, and paragraph 1A is part of it, so ${MAIN} × ${f.fn(1 + RATES.municipal, 2)} = ${TOTAL}. The law doesn’t say so in as many words for paragraph 1A; your notary confirms the final amount.`,
  },
];

export default function Page() {
  const sections = [
    {
      id: 'what-changes', over: '1. The rule', title: `What changes on ${ON}?`,
      body: <>
        <p className="lg-p">{`For a final contract signed on or after ${ON}, a home bought in Greece by a natural person who is tax-resident outside the European Union and the European Economic Area pays transfer tax of ${MAIN} on its taxable value, instead of ${USUAL}. The taxable value is the higher of the price and the objective value, as before.`}</p>
        <p className="lg-p">{`With the municipal surcharge of ${MUNI} on the tax, the total is ${TOTAL} of the value instead of ${USUAL_TOTAL}. The rule is a new paragraph 1A in Article 27 of the Property Tax Code, added by Article 16 of Law 5355/2026.`}</p>
      </>,
    },
    {
      id: 'from-when', over: '2. Start date', title: 'From when does it apply?',
      body: <>
        <p className="lg-p">{`It applies to final contracts drawn up on ${ON} or later (Article 53(8) of Law 5355/2026). For a final contract up to ${f.date(LAST_OLD_DAY)}, every buyer pays the usual ${USUAL_TOTAL}.`}</p>
        <p className="lg-p"><strong style={STRONG}>If you signed a preliminary contract before a notary earlier than that</strong>{`, the answer isn’t clear. Article 26 of the Property Tax Code keeps the rate of the day of the preliminary contract when the final one follows within two years. The two provisions give different amounts and we found no AADE text saying which one prevails. Budget for both and ask for a written answer through your notary.`}</p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`Some foreign media give a different start date, such as January ${FROM.slice(0, 4)}. The date on this page is the one in the Government Gazette (A 188/2026, Article 53(8)).`}</div>
      </>,
    },
    {
      id: 'who', over: '3. Who', title: 'Who counts as resident outside the EU/EEA?',
      body: <>
        <p className="lg-p">It is a natural person whose tax residence, when the tax liability arises, is in a country outside the EU member states and Iceland, Liechtenstein and Norway. The United Kingdom, Switzerland, the United States and Singapore are all outside. What counts is tax residence, not citizenship.</p>
        <p className="lg-p"><strong style={STRONG}>Who is exempt.</strong>{` Tax residents of Greece, the EU or the EEA never fall under the higher rate. A buyer who is tax-resident outside the EU/EEA can still avoid it as a beneficiary of Article 42 of the Code: Greek citizens, people of Greek origin from Albania, Turkey or the former Soviet Union, EU/EEA citizens, recognised refugees and long-term residents, provided they live permanently in Greece or intend to settle there. The law doesn’t say whether they must also claim the first-home exemption; the notary applies it to each deed.`}</p>
        <p className="lg-p">{`So a Greek living in New York who buys a holiday flat in Athens, with no plan to move back, pays ${MAIN}. The same buyer settling in Greece is covered by Article 42 and pays ${USUAL}.`}</p>
      </>,
    },
    {
      id: 'examples', over: '4. Examples', title: 'How much more does a buyer pay?',
      body: <>
        <p className="lg-p">{`A resale home bought by a tax resident outside the EU/EEA, with an objective value no higher than the price. The amounts come from the same calculation as the purchase costs calculator.`}</p>
        <div className="po-table-box gd-table gd-table-wide" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table" style={{ ['--tbl-min' as string]: '320px' }}>
              <caption>{`Transfer tax, contract before and from ${ON}`}</caption>
              <thead><tr><th scope="col">Price</th><th scope="col">{`To ${f.date(LAST_OLD_DAY)}`}</th><th scope="col">{`From ${ON}`}</th><th scope="col">Extra</th></tr></thead>
              <tbody>
                {EXAMPLES.map(x => (
                  <tr key={x.price}>
                    <th scope="row" style={NOWRAP}>{f.feWhole(x.price)}</th>
                    <td style={NOWRAP}>{f.feWhole(x.before)}</td><td style={NOWRAP}>{f.feWhole(x.after)}</td><td style={NOWRAP}>{f.feWhole(x.extra)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p">{`For ${f.feWhole(EX.price)}: ${f.feWhole(EX.price)} × ${MAIN} = ${f.fe(EX.price * RATES.main)}, plus ${MUNI} of that for municipalities, ${f.fe(EX.after)} in total, against ${f.fe(EX.before)} a day earlier.`}</p>
      </>,
    },
    {
      id: 'what-to-do', over: '5. In practice', title: 'What should a buyer do before signing?',
      body: <>
        <ul className="lg-ul">
          <li>Check where you are tax-resident on the day of the final contract, with your accountant if you split your year between countries.</li>
          <li>{`If you already have a notarial preliminary contract and the final one will be signed on or after ${ON}, ask the notary for a written answer from AADE on the rate.`}</li>
          <li>If you live in Greece or are moving here and Article 42 may cover you, raise it with the notary before the deed.</li>
          <li>Put the right rate into the budget: the <Link href={CALC} className="lp-link" style={LINK}>purchase costs calculator</Link> opens with a non-EU/EEA buyer selected and shows every line with its source.</li>
        </ul>
        <p className="lg-p">After the purchase, ENFIA, rental income tax and the yearly deadlines are the same for every owner: the guide <Link href="/en/guides/owning-property-in-greece-from-abroad" className="lp-link" style={LINK}>Owning property in Greece from abroad</Link> covers them.</p>
      </>,
    },
  ];

  return (
    <GuideShellEn share="en-guide-non-eu-transfer-tax" el={NON_EU_GUIDE} path={PATH} h1={H1} description={DESC}
      about="Transfer tax on homes bought in Greece by tax residents outside the EU/EEA"
      quick={`From ${ON}, a home bought in Greece by a tax resident outside the EU/\u2060EEA pays transfer tax of ${MAIN} instead of ${USUAL} (${TOTAL} with the municipal surcharge). Tax residents of Greece, the EU or the EEA are not affected, and buyers resident outside the EU/\u2060EEA who qualify for the Article\u00a042 exemption keep ${USUAL} (Law\u00a05355/2026, Article\u00a016).`}
      glance={[
        { k: 'New rate', v: `${MAIN} (${TOTAL} with surcharge)` },
        { k: 'Usual rate', v: `${USUAL} (${USUAL_TOTAL})` },
        { k: 'Final contracts from', v: ON },
        { k: `On ${f.feWhole(EX.price)}`, v: `${f.fe(EX.extra)} more` },
      ]}
      intro={<>
        <p className="lg-p">{`Greece raises the transfer tax on homes bought by buyers who are tax-resident outside the EU and the EEA. The rule has a precise start date, an exception for buyers who live or settle in Greece, and it applies to the home’s taxable value like the usual rate.`}</p>
      </>}
      sections={sections}
      sources={[
        <><a href={SOURCE_URL} {...EXT}>Law 5355/2026, Article 16</a>{` (Government Gazette A 188/13.11.2026, p. 8908): new paragraph 1A in Article 27 of the Property Tax Code, ${MAIN} for a home bought by a tax resident outside the EU/EEA, except beneficiaries of Article 42. Start: Article 53(8), final contracts from ${ON} (p. 8927).`}</>,
        'Preliminary contracts: Article 26(a) of the Property Tax Code, Law 5219/2025 (Government Gazette A 130/2025, pp. 3242-3243).',
        `Usual rate ${USUAL} and municipal surcharge ${MUNI} on the tax: Article 27(1) and (5) of the Property Tax Code, Law 5219/2025 (Government Gazette A 130/2025). Beneficiaries of Article 42: the same Code.`,
      ]}
      faq={FAQ} faqTitle="What buyers ask about the higher rate"
      cta={{ title: 'The costs of a specific purchase', href: CALC, action: 'Calculate the buying costs',
        body: `The calculator opens with a buyer outside the EU/EEA and a contract from ${ON}. Switch either and every line updates, with its source.` }} />
  );
}
