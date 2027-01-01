import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import {
  LOCAL_LEVY as L, ARTA_2026, TAP_CERTIFICATE_REPEALED, localLevy, oldLevies, perMilleText, diavgeiaSearchUrl,
} from '@/lib/guides/localLevy';
import { LEVY_TOWNS, LEVY_TOWNS_READ_AT } from '@/lib/guides/levyTowns';
import { SOURCES } from '@/lib/guides/sources';
import { longDateEn } from '@/lib/i18n/en/dates';
import { TOWN_EN } from '@/lib/i18n/en/tools/towns';
import { countEn, gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { LevyTownFinder } from '../../../odigos/telos-topikis-anaptyxis/LevyTownFinder';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { signupCtaEn } from '@/lib/billing/trialOffer';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Τέλος Τοπικής Ανάπτυξης» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Συντελεστές, προθεσμίες και ποσά από το lib/guides/localLevy.ts, οι δήμοι και
// οι αποφάσεις τους από το lib/guides/levyTowns.ts, με τα ίδια παραδείγματα του
// ελληνικού οδηγού. Τα άρθρα και οι 23/12/2026, 31/12/2026 είναι γραμμένα με το
// χέρι, όπως και εκεί. Οι δήμοι διαβάζονται με τον κωδικό τους στη Διαύγεια
// (`uid`): το αγγλικό αρχείο δεν γράφει ελληνικά. Τα ονόματά τους στα αγγλικά
// είναι το `TOWN_EN` (lib/i18n/en/tools/towns.ts)· δήμος χωρίς αγγλικό όνομα σταματά το χτίσιμο.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/local-development-charge-greece';
const EL = '/odigos/telos-topikis-anaptyxis';
const f = fmtFor('en');

const townEn = (uid: number): string => {
  const name = TOWN_EN[uid]?.split('|')[0];
  if (!name) throw new Error(`local-development-charge-greece: no English name for municipality ${uid} (TOWN_EN)`);
  return name;
};

const rate = (n: number): string => perMilleText(n).replace(',', '.');
const MIN = rate(L.minPerMille);
const MAX = rate(L.maxPerMille);
const FROM = longDateEn(L.billsIssuedAfter);
const FALLBACK = longDateEn(L.fallbackUntil);
const REPEALED = longDateEn(TAP_CERTIFICATE_REPEALED);
const READ_AT = longDateEn(LEVY_TOWNS_READ_AT);

// Το παράδειγμα της σύντομης απάντησης και ο πίνακας, από τον ίδιο πολλαπλασιασμό.
const EX_VALUE = 100_000;
const EX = { min: localLevy(EX_VALUE, L.minPerMille), max: localLevy(EX_VALUE, L.maxPerMille) };
const VALUES = [30_000, 50_000, 100_000, 150_000, 200_000, 300_000] as const;
const RATES = [L.minPerMille, 0.50, L.maxPerMille] as const;

/** Οι δήμοι των παραδειγμάτων, με τον κωδικό τους. */
const TOWN = { arta: 6045, athens: 6013, lefkada: 6173, chalandri: 6314 } as const;
const rateOf = (uid: number): number => LEVY_TOWNS.find(t => t.uid === uid)!.perMille!;

// ΠΡΙΝ ΚΑΙ ΜΕΤΑ, με τα στοιχεία του Δήμου Αρταίων, όπως στον ελληνικό οδηγό.
const ARTA_RATE = rateOf(TOWN.arta);
const HOME = { sqm: 80, age: 0.60 } as const;
const COMPARE = [600, 1_400].map(zone => {
  const value = HOME.sqm * zone * HOME.age;
  return { zone, before: oldLevies({ value, sqm: HOME.sqm, ...ARTA_2026 }), after: localLevy(value, ARTA_RATE) };
});
const EVEN_ZONE = Math.round(ARTA_2026.fixPerSqm / ((ARTA_RATE - ARTA_2026.tapPerMille) / 1000) / HOME.age);

const caseRow = (what: string, value: number, uid: number, share = 1) => {
  const year = localLevy(value, rateOf(uid)) * share;
  return { what, where: `Value ${f.feWhole(value)}, Municipality of ${townEn(uid)}`, year: f.fe(year), month: f.fe(Math.round(year / 12 * 100) / 100) };
};
const CASES = [
  caseRow('Small flat', 50_000, TOWN.lefkada),
  caseRow('Flat that is let', 150_000, TOWN.athens),
  caseRow('Detached house', 200_000, TOWN.chalandri),
  caseRow('Flat with a 50% share', 100_000, TOWN.athens, 0.5),
  caseRow('Holiday home that stays closed', 30_000, TOWN.lefkada),
];

const RATED = LEVY_TOWNS.filter(t => t.perMille !== null);
const BY_RATE = [...new Set(RATED.map(t => t.perMille as number))].sort((a, b) => a - b)
  .map(r => ({ rate: r, towns: RATED.filter(t => t.perMille === r).map(t => townEn(t.uid)).sort((a, b) => a.localeCompare(b, 'en')) }));
const LOWEST = BY_RATE[0], HIGHEST = BY_RATE[BY_RATE.length - 1];
const RANGED = LEVY_TOWNS.filter(t => t.range !== null);
const AT_MAX = RATED.filter(t => t.perMille === L.maxPerMille).length;
const ABOVE = RATED.filter(t => (t.perMille as number) > L.maxPerMille).length;

const H1 = 'Greece’s Local Development Charge from 2027';
const DESC = `From ${L.billsIssuedAfter.slice(0, 4)}, one municipal charge replaces two on Greek electricity bills. Who owes it when a home is let, how much it is and who is exempt.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-local-charge') });
}

const GLANCE: readonly GlanceFact[] = [
  { k: 'Applies to', v: `bills issued after ${FROM}` },
  { k: 'Who owes it', v: 'the owner' },
  { k: 'Rate', v: `${MIN} to ${MAX}` },
  { k: 'Where it is paid', v: 'on the electricity bill' },
];

const LAW = lawEn(SOURCES.law5314.cite);
const LAW_5371 = lawEn(SOURCES.law5371.cite);
const LAW_5076 = lawEn(SOURCES.law5076.cite);
const LAW_1080 = lawEn(SOURCES.law1080.cite);

const FAQ: EnFaq[] = [
  {
    q: 'My municipality has not set a rate. What do I pay in January?',
    a: `Only the amount that corresponded to TAP, at the municipality’s last TAP rate. The old floor-area tax is not added. This applies until ${FALLBACK} at the latest (Article 448(1) of ${LAW}).`,
  },
  {
    q: 'Do I pay it all at once on the first bill?',
    a: 'No. It is split into equal installments, as many as the electricity bills issued in the year. If a bill covers a shorter or longer period than usual, the charge changes in proportion (Article 395(2) and (3)).',
  },
  {
    q: 'Can the tenant deduct the Local Development Charge from the rent?',
    a: `Yes, when the electricity account is in the tenant’s name. The tenant pays it with the electricity and deducts it from the rent, unless the lease says otherwise (Article 395(2) of ${LAW}).`,
  },
  {
    q: 'My lease mentions only “TAP”. What applies?',
    a: 'The law says that references to TAP are read as references to the new charge in laws, administrative acts and court decisions (Article 447(3)). It does not mention private leases. The safe solution is a written agreement between landlord and tenant that names the Local Development Charge (Telos Topikis Anaptyxis).',
  },
  {
    q: 'Which floor area is used, the one on E9 or the one on the electricity bill?',
    a: 'The one in the municipality’s own register, from the declaration you filed with it. The municipality can check it and ask the tax office and the Cadastre for the floor area (Articles 395(1) and 743). If it differs from your title deed, correct it with a declaration to the municipality. Changing E9, the property declaration to the tax office, is not enough.',
  },
  {
    q: 'Do storage rooms and parking spaces count?',
    a: 'The law applies the charge to the total value of each property and does not exempt storage rooms or parking spaces. It exempts the common areas of an apartment building, even if they have electricity (Article 392(1) and (3)). It says nothing specific about a ground-floor parking space with exclusive use, so ask your municipality.',
  },
  {
    q: 'Why is the new charge on a bill for electricity used in 2026?',
    a: `What counts is the date the bill is issued, not the period of use. The charge applies to bills issued after ${FROM} (Article 448(1), as in force since 23 December 2026).`,
  },
  {
    q: 'The home is closed or has no electricity. Do I owe the charge?',
    a: `Yes. The articles on the charge give no exemption or reduction for a closed property. Where there is no meter from HEDNO (DEDDIE in Greek), the electricity network operator, the municipality charges it in ${countEn(L.noMeterInstalments)} installments within the year (Article 395(7)).`,
  },
  {
    q: 'I changed supplier, or my tenant left. What happens to the rest of the charge?',
    a: 'The supplier notifies the municipality immediately of the change and of any amount left unpaid (Article 395(6)). The charge falls on the owner, whoever’s name is on the electricity account (Article 394(1)).',
  },
  {
    q: `I am selling the property in ${L.billsIssuedAfter.slice(0, 4)}. Who pays the charge?`,
    a: 'By law, the person who owes it for the year is whoever owned the property on January 1 (Article 394(1)). Whatever is owed up to the day of the transfer falls on the seller (Article 392(5)). Our advice, which is not a rule of the law: state in the contract who pays the installments that come later.',
  },
  {
    q: 'Do I need a TAP certificate to sell a property?',
    a: `No. The requirement was abolished on ${REPEALED} (Article 33 of ${LAW_5076}). For the Local Development Charge, the law says that whatever is owed up to the day of the transfer falls on the seller (Article 392(5) of ${LAW}).`,
  },
  {
    q: 'Can my electricity be cut off if I do not pay it?',
    a: 'Not for this amount. The law says that failure to pay the charge is not a reason to cut off the electricity. The supplier notifies the municipality, and the municipality goes on to collect it (Article 395(5)).',
  },
  {
    q: 'I owe old TAP. Is it written off?',
    a: 'No. Debts from TAP and the old floor-area tax that arose up to 31 December 2026 are still assessed and collected as normal (Article 448(3)).',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;
const lawCite = (cite: string) => `${lawEn(cite)} (${gazetteEn(/\(([^)]*)\)/.exec(cite)?.[1] ?? cite)})`;

const QUICK = 'The owner owes the Local Development Charge. If the electricity account is in the tenant’s name, the tenant pays it with the bill '
  + `and deducts it from the rent, unless the lease says otherwise. The charge is ${MIN} to ${MAX} (per thousand) of the property’s value: `
  + `on ${f.feWhole(EX_VALUE)}, from ${f.fe(EX.min)} to ${f.fe(EX.max)} a year.`;

const SECTIONS: readonly EnSection[] = [
  {
    id: 'what-it-is', over: '1. What it is', title: 'What is the Local Development Charge, and what does it replace?',
    body: <>
      <p className="lg-p">{`It is a charge that goes to the municipality and is based on the value of the property. In Greek it is called Telos Topikis Anaptyxis. It takes the place of two charges that used to appear on the electricity bill: the municipal property duty (TAP, Telos Akinitis Periousias) and a tax on the floor area of premises supplied with electricity (${LAW}, Articles 392 and 448). This guide calls the second one the old floor-area tax.`}</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>What stays separate.</strong> The cleaning and street lighting charge continues as its own line on the bill (Article 388). ENFIA, the annual property tax, goes to the state and is not affected.</li>
        <li><strong style={STRONG}>Which properties it covers.</strong> Inside a town plan or a settlement, every property, even an unbuilt plot. Outside a town plan, only buildings (Article 392(1)).</li>
      </ul>
    </>,
  },
  {
    id: 'start', over: '2. From when', title: 'Which electricity bill does it start with?',
    body: <>
      <p className="lg-p">{`It starts with electricity bills issued after ${FROM}. What counts is the day of issue: a January bill for electricity used in December already has the new charge. The original law went by the period of use. That was changed on 23 December 2026 by `}<a href={SOURCES.law5371.url} {...EXT}>{LAW_5371}</a>.</p>
      <p className="lg-p">{`Some municipalities may not have decided their rate in time. There, until ${FALLBACK} at the latest, the new charge is only the amount that corresponded to TAP, at the municipality’s last TAP rate (Article 448(1)).`}</p>
    </>,
  },
  {
    id: 'who-pays', over: '3. Who pays', title: 'Does the owner or the tenant pay it?',
    body: <>
      <p className="lg-p">The owner owes it, meaning whoever owns the property on 1 January of the year. Where there is a usufruct (the right to use a property and take its income), the person who holds that right owes it. Co-owners split it according to their shares (Article 394).</p>
      <GuideTable
        min="300px"
        caption="Who pays the charge when a property is let"
        head={['Electricity account', 'What happens']}
        rows={[
          ['In the tenant’s name', 'The tenant deducts it from the rent'],
          ['In the owner’s name', 'The owner pays it'],
          ['The lease says otherwise', 'The lease applies'],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}><strong style={STRONG}>What changes for the owner.</strong>{` The old floor-area tax, as introduced in 1980, fell on whoever used the premises, so in a let property it fell on the tenant (Article 10 of ${LAW_1080}). The new charge, which replaces it, falls entirely on the owner. The tenant can now deduct the whole amount, not only the old TAP.`}</p>
      <p className="lg-p"><strong style={STRONG}>What to do now.</strong> Check what the lease says. If it does not mention municipal charges at all, the rule in the table applies. If it names only TAP or the old tax, agree in writing who pays the new charge. If you disagree, ask a lawyer. A tenant who deducts the charge should keep the bill, because it shows the exact amount.</p>
    </>,
  },
  {
    id: 'how-much', over: '4. How much', title: 'How much will I pay?',
    body: <>
      <p className="lg-p">{`You multiply the value of the property by the municipality’s rate. The rate is between ${MIN} and ${MAX}, and the municipal council sets it every year. The sign ‰ means per thousand: at ${MAX}, you pay ${f.fe(localLevy(1000, L.maxPerMille))} for every ${f.feWhole(1000)} of value. The value comes from the floor area, the zone price (the state’s reference price per square meter) and an age coefficient (Articles 393 and 395). The guide `}<Link href="/en/guides/greek-zone-price-objective-value" className="lp-link" style={LINK}>Zone price and objective value</Link> shows where to find the zone price.</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '340px' } as CSSProperties}>
            <caption>The charge per year, by property value</caption>
            <thead>
              <tr>
                <th scope="col">Value</th>
                {RATES.map(r => <th key={r} scope="col" className="num">{`At ${rate(r)}`}</th>)}
              </tr>
            </thead>
            <tbody>
              {VALUES.map(v => (
                <tr key={v}>
                  <th scope="row">{f.feWhole(v)}</th>
                  {RATES.map(r => <td key={r} className="num" data-label={`At ${rate(r)}`}>{f.fe(localLevy(v, r))}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>{`The amount is spread equally over the year’s electricity bills. A rate above ${MAX} is allowed only as an exception. The municipality must show that it would otherwise collect less than ${f.fpRate(L.revenueFloorPct)} of what TAP and the old floor-area tax brought in during ${L.revenueBaseYear}.`}</p>
      <div className="po-table-box gd-table" style={{ marginTop: 20 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '340px' } as CSSProperties}>
            <caption>Five examples at the 2027 rates</caption>
            <thead>
              <tr><th scope="col">Property</th><th scope="col" className="num">Per year</th><th scope="col" className="num">Per month</th></tr>
            </thead>
            <tbody>
              {CASES.map(c => (
                <tr key={c.what}>
                  <th scope="row">{c.what}<span style={{ display: 'block', marginTop: 2, fontWeight: 400, color: 'var(--text-secondary)' }}>{c.where}</span></th>
                  <td className="num" data-label="Per year">{c.year}</td>
                  <td className="num" data-label="Per month">{c.month}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>The last column is the yearly amount in twelve equal parts. If your bill comes every two or four months, each bill carries a proportionally larger amount. A holiday home that stays closed pays in full.</p>
    </>,
  },
  {
    id: 'municipality', over: '5. Your municipality', title: 'What rate has my municipality set?',
    body: <>
      <p className="lg-p">At the top of the page you can <a href="#municipality-finder">enter your municipality</a> to see the rate, the yearly amount and the decision on Diavgeia, the site where Greek public bodies publish their decisions. The decisions are in Greek.</p>
      <p className="lg-p" style={{ marginTop: 16 }}>{`This guide was updated on ${READ_AT} with the municipalities that have published a rate on Diavgeia: ${RATED.length + RANGED.length} of ${LEVY_TOWNS.length}. In ${RANGED.length} of them the rate differs by municipal unit. Of the rest, ${AT_MAX} have the maximum of ${MAX} and ${ABOVE} go above it under the exception in the law. The lowest rate is ${rate(LOWEST.rate)}. The highest is ${rate(HIGHEST.rate)}, in the Municipality of ${HIGHEST.towns[0]}.`}</p>
      <details className="ltf-all">
        <summary>{`The rates of ${RATED.length + RANGED.length} municipalities`}</summary>
        <dl>
          {BY_RATE.map(r => (
            <div key={r.rate}><dt>{rate(r.rate)}</dt><dd>{r.towns.map(n => n.replace(/ – /g, '\u00a0– ')).join(', ')}</dd></div>
          ))}
          <div><dt>By unit</dt><dd>{RANGED.map(t => townEn(t.uid).replace(/ – /g, '\u00a0– ')).join(', ')}</dd></div>
        </dl>
      </details>
      <p className="lg-p" style={{ marginTop: 16 }}>A municipality may publish a newer decision. Each one also publishes its rates on its own website (Article 385). See <a href={diavgeiaSearchUrl()} {...EXT}>all the decisions on Diavgeia</a>.</p>
    </>,
  },
  {
    id: 'before-after', over: '6. Before and after', title: 'Will I pay more or less than before?',
    body: <>
      <p className="lg-p">It depends on the value of the property and on the municipality. The old tax counted only square meters. The new charge counts only value. So within the same municipality, properties in low-priced zones may pay less and properties in high-priced zones more.</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '320px' } as CSSProperties}>
            <caption>{`A home of ${HOME.sqm} m² in the Municipality of ${townEn(TOWN.arta)}, amounts per year`}</caption>
            <thead>
              <tr><th scope="col">Zone price</th><th scope="col" className="num">Up to 2026</th><th scope="col" className="num">From 2027</th></tr>
            </thead>
            <tbody>
              {COMPARE.map(c => (
                <tr key={c.zone}>
                  <th scope="row">{f.feWhole(c.zone)}</th>
                  <td className="num" data-label="Up to 2026">{f.fe(c.before)}</td>
                  <td className="num" data-label="From 2027">{f.fe(c.after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>{`The figures come from the municipality’s decision: TAP at ${rate(ARTA_2026.tapPerMille)}, the old tax at ${f.fe(ARTA_2026.fixPerSqm)} per square meter, an age coefficient of ${f.fn(HOME.age, 2)} and the new charge at ${rate(ARTA_RATE)}. The two amounts are equal at a zone price of ${f.feWhole(EVEN_ZONE)}.`}</p>
      <p className="lg-p">For your own property, add up TAP and the old floor-area tax from one year’s electricity bills. Compare the total with the property’s value multiplied by the new rate.</p>
    </>,
  },
  {
    id: 'exemptions', over: '7. Exemptions', title: 'Who does not pay it?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Shared areas.</strong> The shared areas of a block of flats, whether or not they have electricity.</li>
        <li><strong style={STRONG}>Listed buildings and monuments.</strong> A listed building is exempt if, according to the owner’s tax return, the owner does not use it or it brings in no income.</li>
        <li><strong style={STRONG}>Ban on use.</strong> Property reserved for a road or public space under a town plan, restricted for archaeological reasons or under any other ban on all use, for the part the ban covers.</li>
        <li><strong style={STRONG}>Natural disaster.</strong> Property that was destroyed or became uninhabitable in an area under a state of emergency, for as long as it stays that way (Article 432).</li>
        <li><strong style={STRONG}>Building under construction.</strong>{` The charge starts ${countEn(L.constructionYears)} years after the building permit, or earlier if the building is let or used.`}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The law gives no exemption for a main home, a closed home or a property without electricity. A municipality can, however, decide to reduce or waive municipal charges for some groups: people on low incomes, people with disabilities, families with three or more children, single-parent families, the long-term unemployed and recipients of the Minimum Guaranteed Income (Article 525(6)). Ask your municipality whether it applies this to the new charge.</p>
    </>,
  },
  {
    id: 'buying-selling', over: '8. Buying and selling', title: 'What changes when you sell or buy a property?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>No TAP certificate.</strong>{` Deeds used to require a certificate that no TAP was owed. It was abolished on ${REPEALED}, and the new law does not put another in its place.`}</li>
        <li><strong style={STRONG}>Who owes what.</strong>{` Whatever is owed up to the day of the transfer falls on the seller. The Hellenic Cadastre (the land registry) informs the municipality within ${L.registryNoticeDays} days (Article 392(5)).`}</li>
        <li><strong style={STRONG}>Declaration to the municipality.</strong>{` Anyone who acquires property for the first time files a declaration online within ${countEn(L.firstDeclarationMonths)} month. Changes are declared within ${countEn(L.changeDeclarationMonths)} months (Article 394(3)). If the declaration is missing or inaccurate, the fine is twice the charge (Article 396).`}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>If the floor area on your bill is wrong, you correct it at the municipality with a declaration of change. Form E9, the list of your properties held by the tax authority AADE, is a separate declaration. See <Link href="/en/guides/correct-form-e9" className="lp-link" style={LINK}>Correcting form E9</Link>.</p>
    </>,
  },
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-local-charge" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about={`Local Development Charge in Greece (Articles 392 to 396 and 448 of ${LAW})`}
      intro={<><section id="municipality-finder" aria-labelledby="finder-t" style={{ margin: '28px 0', scrollMarginTop: 96 }}>
        <h2 id="finder-t" style={{ margin: 0, fontSize: 'clamp(20px,2.4vw,24px)', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.25 }}>How much it is in your municipality</h2>
        <LevyTownFinder initialValue={EX_VALUE} lang="en" names={TOWN_EN} next={{ text: 'Your property’s expenses, ENFIA, rent and deadlines stay in one place.', action: signupCtaEn(), href: withSignupEntry('/en/signup', 'guide') }} />
      </section><p className="lg-p">{`The charge appears on electricity bills issued after ${FROM}, in place of two older municipal charges. This guide explains who pays it when a property is let, how much it comes to for your property, who is exempt and what applies when you sell.`}</p></>}
      sections={SECTIONS}
      sources={[
        <>{'Basis, exemptions, rate, who owes it, collection and fine: Articles 392 to 396 of the Local Government Code, '}<a href={SOURCES.law5314.url} {...EXT}>{lawCite(SOURCES.law5314.cite)}</a>{', pages 4759 to 4763. In the same issue of the Gazette, Articles 385, 388, 432, 447(3) and 525(6).'}</>,
        <>{`Which bill it starts with, municipalities without a decision and old debts: Article 448 of ${LAW}, as replaced by Article 39 of `}<a href={SOURCES.law5371.url} {...EXT}>{lawCite(SOURCES.law5371.cite)}</a>{', pages 9864 to 9865.'}</>,
        <>{'End of the certificate that no TAP is owed: Article 33(1) of '}<a href={SOURCES.law5076.url} {...EXT}>{lawCite(SOURCES.law5076.cite)}</a>{', page 6447.'}</>,
        <>{'The two old charges as introduced: Article 10 of '}<a href={SOURCES.law1080.url} {...EXT}>{lawCite(SOURCES.law1080.cite)}</a>{' and Article 24 of '}<a href={SOURCES.law2130.url} {...EXT}>{lawCite(SOURCES.law2130.cite)}</a>{'.'}</>,
        `Rates for 2027: the municipal councils’ decisions on Diavgeia, as they stood on ${READ_AT}. You can open each municipality’s own decision from the search at the top.`,
        'The examples multiply the value by the rate. The amount you owe is the one on the electricity bill or the one the municipality gives you.',
      ]}
      faq={FAQ} faqTitle="What people ask about the Local Development Charge"
      cta={{ title: 'What is left of the rent after expenses', href: '/en/rental-yield-calculator', action: 'Calculate the net yield',
        body: 'The new charge is an expense for the owner, along with ENFIA, insurance and maintenance. Enter the rent and the year’s expenses to see what you keep after tax.' }} />
  );
}
