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
const DESC = `From ${ON}, tax residents outside the EU/EEA pay ${MAIN} transfer tax on a home in Greece, not ${USUAL}. See the exceptions and worked examples.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: `Greek transfer tax for non-EU residents: ${MAIN} from ${FROM.slice(0, 4)}`, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-non-eu-transfer-tax') });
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
    a: `Not on its own. What counts first is where you are tax-resident on the day of the final contract, not your passport. An American who is tax-resident in Greece pays ${USUAL}. A Greek who is tax-resident in the United States pays ${MAIN}, unless they are settling in Greece.`,
  },
  {
    q: 'I signed a preliminary contract before the start date. Which rate applies?',
    // Δύο διατάξεις με αντίθετο αποτέλεσμα: βλ. το σχόλιο του ελληνικού οδηγού.
    a: `It isn’t settled, because two provisions give different answers. One applies ${MAIN} to every final contract from ${ON} (Article 53(8) of Law 5355/2026). The other keeps the ${USUAL} of the day of the preliminary contract, if it was signed before a notary and the final one follows within two years (Article 26 of the Property Tax Code). On a ${f.feWhole(EX.price)} home the tax is ${f.feWhole(EX.before)} or ${f.feWhole(EX.after)}. Before you sign the final contract, ask your notary to get a written answer from AADE, the Greek tax authority. A private agreement or a deposit alone doesn’t keep the rate.`,
  },
  {
    q: 'Does it apply to land, shops or offices?',
    a: `No. The law covers only a home bought by an individual. Land, commercial property and purchases by companies keep the usual ${USUAL}.`,
  },
  {
    q: `Is the municipal surcharge added on top of the ${MAIN}?`,
    a: `Count on it: ${MAIN} × ${f.fn(1 + RATES.municipal, 2)} = ${TOTAL}. Article 27 adds ${MUNI} for municipalities to the tax due “under this article” (paragraph 5), and the new rate is in the same article (paragraph 1A). It doesn’t name the new rate separately, so confirm the final amount with your notary.`,
  },
];

export default function Page() {
  const sections = [
    {
      id: 'what-changes', over: '1. The rule', title: `What changes on ${ON}?`,
      body: <>
        <p className="lg-p">{`Transfer tax becomes ${MAIN} instead of ${USUAL} when the buyer of a home is tax-resident outside the European Union (EU) and the European Economic Area (EEA). As before, it is calculated on the higher of the price you agreed and the objective value, which the Greek state sets for each property.`}</p>
        <p className="lg-p">{`With the municipal surcharge, which is ${MUNI} of the tax, you pay ${TOTAL} of the value instead of ${USUAL_TOTAL}. The rule is a new paragraph 1A in Article 27 of the Property Tax Code, added by Article 16 of Law 5355/2026.`}</p>
      </>,
    },
    {
      id: 'from-when', over: '2. Start date', title: 'From when does it apply?',
      body: <>
        <p className="lg-p">{`It applies to final contracts drawn up on ${ON} or later (Article 53(8) of Law 5355/2026). For a final contract up to ${f.date(LAST_OLD_DAY)}, every buyer pays the usual ${USUAL_TOTAL}.`}</p>
        <p className="lg-p"><strong style={STRONG}>If you already have a preliminary contract.</strong>{` This is the contract, signed before a notary, in which you promise to sign the final one. Here the law isn’t clear: another provision keeps the rate of the day of the preliminary contract, if the final one follows within two years (Article 26 of the Property Tax Code). Budget for the higher amount and ask AADE for a written answer through your notary.`}</p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`If you have read another start date, such as January ${FROM.slice(0, 4)}, the law’s own date applies: ${ON} (Government Gazette A 188/2026, Article 53(8)).`}</div>
      </>,
    },
    {
      id: 'who', over: '3. Who', title: 'Who counts as resident outside the EU/EEA?',
      body: <>
        <p className="lg-p">Anyone who, on the day of the final contract, is tax-resident outside the EU, Iceland, Liechtenstein and Norway. Your tax residence is the country that taxes you as its resident, usually where you spend most of your time. The United Kingdom, Switzerland, the United States, Australia and Singapore are all outside the EU and the EEA. Citizenship alone doesn’t decide it.</p>
        <p className="lg-p"><strong style={STRONG}>Who is exempt.</strong> Tax residents of Greece, the EU or the EEA. Among other buyers, you are exempt if you live permanently in Greece or are coming to settle there, and you belong to one of these groups (Article 42 of the Code):</p>
        <ul className="lg-ul">
          <li>Greek citizens and citizens of EU or EEA countries.</li>
          <li>People of Greek origin from Albania, Turkey and the countries of the former Soviet Union.</li>
          <li>Recognized refugees and holders of long-term resident status in Greece.</li>
        </ul>
        <p className="lg-p">The law doesn’t say whether they must also claim the first-home exemption. Ask your notary before the deed.</p>
        <p className="lg-p"><strong style={STRONG}>Example.</strong>{` A Greek citizen living in New York who buys a holiday home pays ${MAIN}. If they are buying to move back for good, they pay ${USUAL}.`}</p>
      </>,
    },
    {
      id: 'examples', over: '4. Examples', title: 'How much more does a buyer pay?',
      body: <>
        <p className="lg-p">{`On a ${f.feWhole(EX.price)} home, ${f.feWhole(EX.extra)} more. The amounts in the table are for a resale home with an objective value no higher than the price.`}</p>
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
        <p className="lg-p" style={{ marginTop: 16 }}>{`How it adds up: ${f.feWhole(EX.price)} × ${MAIN} = ${f.fe(EX.price * RATES.main)}. Add ${MUNI} of that tax for municipalities and the total is ${f.fe(EX.after)}. With a contract up to ${f.date(LAST_OLD_DAY)} the tax is ${f.fe(EX.before)}.`}</p>
      </>,
    },
    {
      id: 'what-to-do', over: '5. In practice', title: 'What should a buyer do before signing?',
      body: <>
        <ul className="lg-ul">
          <li>Check where you are tax-resident on the day of the final contract, with your accountant if you split your year between countries.</li>
          <li>{`If you already have a notarial preliminary contract and the final one will be signed on or after ${ON}, ask the notary for a written answer from AADE on the rate.`}</li>
          <li>If you live in Greece or are moving there for good, tell the notary before the deed.</li>
          <li>Put the right rate into the budget: the <Link href={CALC} className="lp-link" style={LINK}>purchase costs calculator</Link> opens with a non-EU/EEA buyer selected and shows every line with its source.</li>
        </ul>
        <p className="lg-p">After the purchase, ENFIA, rental income tax and the yearly deadlines are the same for every owner: the guide <Link href="/en/guides/owning-property-in-greece-from-abroad" className="lp-link" style={LINK}>Owning property in Greece from abroad</Link> covers them.</p>
      </>,
    },
  ];

  return (
    <GuideShellEn share="en-guide-non-eu-transfer-tax" el={NON_EU_GUIDE} path={PATH} h1={H1} description={DESC}
      about="Transfer tax on homes bought in Greece by tax residents outside the EU/EEA"
      quick={`From ${ON}, a home bought in Greece by a tax resident outside the EU/\u2060EEA pays ${MAIN} transfer tax, not ${USUAL} (${TOTAL} with the municipal surcharge). On ${f.feWhole(EX.price)} that is ${f.feWhole(EX.after)}, not ${f.feWhole(EX.before)} (Law\u00a05355/2026, Article\u00a016). Tax residents of Greece, the EU or the EEA are not affected. Article\u00a042 exempts some buyers resident outside the EU/\u2060EEA.`}
      glance={[
        { k: 'New rate', v: `${MAIN} (${TOTAL} with surcharge)` },
        { k: 'Usual rate', v: `${USUAL} (${USUAL_TOTAL})` },
        { k: 'Final contracts from', v: ON },
        { k: `On ${f.feWhole(EX.price)}`, v: `${f.fe(EX.extra)} more` },
      ]}
      intro={<>
        <p className="lg-p">{`This guide explains when the higher rate starts, who pays it, who is exempt and how much it comes to on three example prices.`}</p>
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
