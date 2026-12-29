import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { ENFIA_ZONE_TAX, art6Coefs, zoneKeyFromPricePerSqm } from '@/lib/billing/enfia';
import { OBJECTIVE_VALUES } from '@/lib/tax/aade';
import { OBJECTIVE, APAA_FORMS } from '@/lib/guides/propertyRegister';
import { SOURCES, kfpPage } from '@/lib/guides/sources';
import { gazetteEn, kyaEn, kyaWithGazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { ENFIA_FLAT } from '../../../odigos/enfiaText';
import type { GlanceFact } from '../../../odigos/GuideParts';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Τιμή ζώνης και αντικειμενική αξία» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Οι προθεσμίες και τα έντυπα από το lib/guides/propertyRegister.ts, ο φόρος
// ζώνης και οι συντελεστές από το lib/billing/enfia.ts, το παράδειγμα από το ίδιο
// διαμέρισμα με τον ελληνικό οδηγό (app/odigos/enfiaText.ts). Οι αριθμοί άρθρων και
// τα ΦΕΚ των διορθώσεων είναι γραμμένοι με το χέρι και στον ελληνικό οδηγό.
//
// Η ΑΝΑΖΗΤΗΣΗ ΖΩΝΗΣ είναι στον αγγλικό υπολογιστή ΕΝΦΙΑ (ZoneToEnfiaEn.tsx), όπου η τιμή
// που βρέθηκε μπαίνει κατευθείαν στον υπολογισμό.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/greek-zone-price-objective-value';
const EL = '/odigos/timi-zonis-antikeimeniki-axia';
const f = fmtFor('en');

const MAP_HOST = OBJECTIVE_VALUES.replace(/^https?:\/\/(www\.)?/, '');
const ZONE_TAXES = Object.values(ENFIA_ZONE_TAX);
const EX_PRICE = ENFIA_FLAT.price;
const EX_COEF = art6Coefs({ sqm: ENFIA_FLAT.sqm, floor: ENFIA_FLAT.floor, ageYears: ENFIA_FLAT.years });
const EX_ZONE = zoneKeyFromPricePerSqm(EX_PRICE)!;
const EX_TAX = ENFIA_ZONE_TAX[EX_ZONE];
const EX_RANGE = EX_ZONE.split('_').map(Number);

const LAW = lawEn(SOURCES.kfp.cite);
const LAW_GAZETTE = gazetteEn(/\(([^)]*)\)/.exec(SOURCES.kfp.cite)?.[1] ?? '');
const MAP_DECISION = kyaEn(SOURCES.valuemaps.cite);

/** Οι κωδικοί των εντύπων έχουν ελληνικό «Ε» (U+0395): εδώ με διαφυγή, ώστε νέο έντυπο να κόβει στους τύπους. */
const FORMS_EN: Record<(typeof APAA_FORMS)[number]['code'], { code: string; kind: string }> = {
  '\u03951': { code: 'E1', kind: 'House or flat' },
  '\u03952': { code: 'E2', kind: 'Business premises' },
  '\u03953': { code: 'E3', kind: 'Building plot' },
  '\u03954': { code: 'E4', kind: 'Storage buildings' },
  '\u03955': { code: 'E5', kind: 'Parking space' },
};

const H1 = 'Zone price and objective value in Greece';
const DESC = `What the zone price is, how to find it on ${MAP_HOST}, how it leads to a property’s objective value and how to challenge that value within ${OBJECTIVE.appealDays} days.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-zone-price') });
}

const GLANCE: readonly GlanceFact[] = [
  { k: 'Where', v: MAP_HOST },
  { k: 'Login', v: 'not needed' },
  { k: 'ENFIA zone tax', v: `${f.feRate(Math.min(...ZONE_TAXES))} to ${f.feRate(Math.max(...ZONE_TAXES))}/m²` },
  { k: 'Court challenge', v: `${OBJECTIVE.appealDays} days` },
];

const FAQ: EnFaq[] = [
  {
    q: 'Do I need Taxisnet codes to see the zone price?',
    a: `No. Anyone can use ${MAP_HOST}, without identification or a login (${MAP_DECISION}, Article 1(4)).`,
  },
  {
    q: 'Is the zone price the same as the objective value?',
    a: `No. The zone price is a price per square meter for the whole area. The objective value is the total amount for your own property: the zone price times the floor area, adjusted for its floor, age and position (Article 4(1) of ${LAW}).`,
  },
  {
    q: 'Can I see what the price was in the past?',
    a: `Yes. The map also shows the previous zones and lets you compare areas and periods (${MAP_DECISION}, Articles 1(3) and 2(2)).`,
  },
  {
    q: 'How often do zone prices change?',
    a: `There is no fixed schedule. They last changed across the whole country in 2021, by a decision of the Minister of Finance (57732/2021, ${gazetteEn(SOURCES.zones2021.cite)}). For ENFIA, the annual property tax, the price in force on 1 January counts. On the map, each zone shows the date its price took effect and the year of the decision.`,
  },
  {
    q: 'Who is responsible for the value the map gives?',
    a: 'You are, for what you enter. The map doesn’t check whether the floor area, the floor or the age is right (Article 3(3) of the same decision). Wrong details give a wrong value.',
  },
  {
    q: 'Can I challenge the objective value?',
    a: `Yes, for a transfer, a parental gift, a donation or an inheritance. You appeal to the Administrative Court of First Instance within ${OBJECTIVE.appealDays} days of filing the tax declaration (Article 4(3)).`,
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

const QUICK = `Look it up on the official map, ${MAP_HOST}, by address. No login is needed. The zone price is the official price `
  + 'per square meter of an area. Multiply it by the floor area, adjust it for the floor and the age of the building, and '
  + `you get the objective value of the property (Article 4 of ${LAW}).`;

const SECTIONS = [
  {
    id: 'your-zone', over: '1. Your zone', title: 'What is the zone price in my area?',
    body: <>
      <p className="lg-p">Find your area on the <a href={OBJECTIVE_VALUES} {...EXT}>official map</a>. For each zone you can read the price and the description that defines it. In many smaller settlements there is one price for the whole place.</p>
      <p className="lg-p">The <Link href="/en/enfia-calculator#zone-price" className="lp-link" style={LINK}>ENFIA calculator</Link> also has a search by area name, in English letters or in Greek. It covers every zone in the country inside a town plan or the boundaries of a settlement, with the streets that define it. Before you sign a deed or file a declaration, use the zone’s code to confirm the zone on the official map.</p>
    </>,
  },
  {
    id: 'definitions', over: '2. Definitions', title: 'What are the zone price and the objective value?',
    body: <>
      <p className="lg-p">{`The zone price (timi zonis) is the official price per square meter of an area. The Ministry of Finance divides the country into zones and sets one price for each. It is the starting point of the calculation, not the price homes sell for (Article 4(1) and (2) of ${LAW}).`}</p>
      <p className="lg-p">The objective value (antikeimeniki axia) is the value the Greek state works out for your own property: the zone price times the floor area, times a set of coefficients. A coefficient is a number that raises or lowers the value. It depends on the floor, the age, the quality of construction, the position in the city block and how commercial the street is.</p>
      <p className="lg-p"><strong style={STRONG}>Example.</strong>{` A ${ENFIA_FLAT.sqm} m² flat on the third floor, ${ENFIA_FLAT.years} years old, with a zone price of ${f.feWhole(EX_PRICE)}: ${ENFIA_FLAT.sqm} × ${f.feWhole(EX_PRICE)} × ${f.fn(EX_COEF.floor, 2)} (floor) × ${f.fn(EX_COEF.age, 2)} (age) = ${f.feWhole(ENFIA_FLAT.value)}. This is the value ENFIA uses for it (Article 6 of ${LAW}). For a sale or a parental gift, the calculation takes in more details: work it out on the official map.`}</p>
      <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`Some areas have no zone price. There, AADE, the Greek tax authority, sets a provisional value within ${OBJECTIVE.provisionalWorkdays} working days of your declaration. If you agree with it, you accept it by filing an amended declaration within ${OBJECTIVE.acceptMonths} months (Article 3(2)(a)).`}</div>
    </>,
  },
  {
    id: 'how-to-find-it', over: '3. Step by step', title: 'How do I find the zone price and work out the objective value of my property?',
    body: <>
      <p className="lg-p">You find it on the official map, <a href={OBJECTIVE_VALUES} {...EXT}>{MAP_HOST}</a>, run by the Ministry of Finance and the Ministry of Digital Governance. These are the steps, as set out in the joint ministerial decision on the map:</p>
      <ol className="lg-ul">
        <li><strong style={STRONG}>Enter.</strong> Press the button that opens the service (Eisodos stin ypiresia). No login is needed. A map of the whole country opens, with the zones drawn on it (Article 1(4)).</li>
        <li><strong style={STRONG}>Search.</strong> Type the address (street and number), the name of the area or the zone’s code, if you know it (Article 2(3)).</li>
        <li><strong style={STRONG}>Open the zone.</strong> Press on the zone. A window shows the price, the date it took effect, the year of the decision and the description, with a link to the decision’s price table and map (Article 2(4)).</li>
        <li><strong style={STRONG}>Work out the value.</strong> With the euro button, top right, choose the property and the calculation form. Fill in the floor area, the floor, the age and the other details (Article 3(1) and (3)).</li>
        <li><strong style={STRONG}>Save the sheet.</strong> You can download the completed calculation sheet as a PDF or XLSX file (Article 3(4)).</li>
      </ol>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '280px' } as CSSProperties}>
            <caption>Calculation forms for property inside a town plan</caption>
            <thead><tr><th scope="col">Type of property</th><th scope="col">Form</th></tr></thead>
            <tbody>{APAA_FORMS.map(x => <tr key={x.code}><th scope="row">{FORMS_EN[x.code].kind}</th><td>{FORMS_EN[x.code].code}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>These are the map’s own calculation forms, not the income tax forms E1 and E2.</p>
      <p className="lg-p">The same decisions, with their price tables and maps, are also on the <a href={SOURCES.minfinZones.url} {...EXT}>ministry’s page of zone price tables</a>.</p>
    </>,
  },
  {
    id: 'where-it-counts', over: '4. Uses', title: 'Where does the zone price count?',
    body: <>
      <p className="lg-p">In almost every property tax. The objective value is the basis for the tax when a property changes hands: a sale (see <Link href="/en/property-purchase-costs" className="lp-link" style={LINK}>purchase costs</Link>), a <Link href="/en/guides/parental-gift-property-greece" className="lp-link" style={LINK}>parental gift</Link>, a donation or an <Link href="/en/guides/inheriting-property-in-greece" className="lp-link" style={LINK}>inheritance</Link> (Article 4(1)). In a sale, if the price paid is higher, the tax is worked out on the price paid. For ENFIA, the zone price decides how much tax you pay for each square meter.</p>
      <p className="lg-p"><strong style={STRONG}>Example.</strong>{` With a zone price of ${f.feWhole(EX_PRICE)}, the ${ENFIA_FLAT.sqm} m² flat falls in the band from ${f.feWhole(EX_RANGE[0])} to ${f.feWhole(EX_RANGE[1])}. The base tax there is ${f.feRate(EX_TAX)} per square meter. With the floor, the age and the automatic reduction, its ENFIA comes to ${f.fe(ENFIA_FLAT.annual)} a year.`}</p>
      <p className="lg-p">The guide <Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>How ENFIA is calculated</Link> shows the whole formula with worked examples.</p>
      <p className="lg-p">From 2027, the municipal charge on the electricity bill is based on the same value. It is called the Local Development Charge (Telos Topikis Anaptyxis).</p>
    </>,
  },
  {
    id: 'challenge', over: '5. Challenge', title: 'What can I do if the value looks wrong?',
    body: <>
      <p className="lg-p">First check the details of the property. If the floor area, the floor or the year of construction is wrong, you correct it by filing form E9, the list of your properties held by AADE. See the guide <Link href="/en/guides/correct-form-e9" className="lp-link" style={LINK}>Correcting form E9</Link>.</p>
      <p className="lg-p">{`If the details are right but the property is worth less on the market, you can appeal to the Administrative Court of First Instance. You have ${OBJECTIVE.appealDays} days from the declaration for the transfer, donation, parental gift or inheritance. AADE then checks the market value and sends you its report before the hearing (Article 4(3)).`}</p>
    </>,
  },
];

export default function Page() {
  return (
    <GuideShellEn share="en-guide-zone-price" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about={`Zone price and objective value of property in Greece (Articles 3 and 4 of ${LAW})`}
      intro={<p className="lg-p">This guide covers the whole of Greece. It explains what the zone price is, how to find it for your own property, where it counts and what to do if the value looks wrong to you.</p>}
      sections={SECTIONS}
      sources={[
        <>{'Starting prices by zone, coefficients, ministerial decisions and appeal: Article 4 of the Property Tax Code, '}<a href={kfpPage(3215)} {...EXT}>{`${LAW} (${LAW_GAZETTE})`}</a>{'. Market value outside the system: Article 3.'}</>,
        <>{'The map, the search, the calculation and the forms: '}<a href={SOURCES.valuemaps.url} {...EXT}>{kyaWithGazetteEn(SOURCES.valuemaps.cite)}</a>{', Articles 1 to 3.'}</>,
        <>{'The zone price decisions with their tables and maps: '}<a href={SOURCES.minfinZones.url} {...EXT}>Ministry of National Economy and Finance, tables of zone prices and coefficients of the objective value system (APAA)</a>{'.'}</>,
        <>{'The zone prices in the search on the Greek page: Decision 57732/2021, '}<a href={SOURCES.zones2021.url} {...EXT}>{gazetteEn(SOURCES.zones2021.cite)}</a>{', with the corrections in Government Gazette B 771/21.02.2022, B 4212/09.08.2022 and B 7130/30.12.2024. The zone boundaries: the same decision and the tables in Government Gazette B 269/28.02.2007, which remain in force (Article 1(2)).'}</>,
        `ENFIA base zone tax: Article 11. Value in the example: Article 6(8.1) of the Property Tax Code (${LAW}, ${LAW_GAZETTE}), from the same table the ENFIA calculator uses.`,
      ]}
      faq={FAQ} faqTitle="What people ask about the zone price"
      cta={{ title: 'From the zone price to ENFIA', href: '/en/enfia-calculator', action: 'Calculate ENFIA',
        body: 'Enter the zone price, the floor area, the age and the floor. The calculator shows the annual ENFIA and what each coefficient does to it.' }} />
  );
}
