import { Fragment } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { athensParts } from '@/lib/core/time';
import { fmtFor } from '@/lib/core/format';
import {
  ENFIA_ZONE_TAX, ENFIA_FLOOR_COEF, ENFIA_WEALTH_REDUCTION, ENFIA_REDUCTIONS, ENFIA_AGE_BANDS,
  ENFIA_SURCHARGE_THRESHOLD, ENFIA_SURCHARGE_BRACKETS, ENFIA_EXTRA_TAX_FREE, ENFIA_EXTRA_BRACKETS,
  estimateENFIA, zoneKeyFromPricePerSqm, enfiaAgeKeyFromYears, enfiaAgeCoef, taxableValueArt6, art6Coefs,
  ENFIA_FACADE_COEF, ENFIA_DEFAULT_FACADES, ENFIA_INSURED_PER_SQM, ENFIA_EXTRA_WEALTH_THRESHOLD,
  enfiaExtraPropertyTax, ENFIA_PRE_YEAR, ENFIA_CENTURY_YEARS, enfiaOldBuildingYears,
} from '@/lib/billing/enfia';
import { enfiaAgeChoicesEn, ENFIA_FLOOR_EN } from '@/lib/i18n/en/tools/enfia';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { EnfiaExamplesEn } from './Examples';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import { LAW_5219_PDF, LAW_5246_PDF } from '../../../odigos/fek';
import { E9_FIX } from '../../../odigos/enfiaText';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;

// Ο οδηγός «Πώς υπολογίζεται ο ΕΝΦΙΑ» στα αγγλικά. Οι πίνακες και το
// παράδειγμα από το lib/billing/enfia.ts (`estimateENFIA`), με το ίδιο ακίνητο
// με τον ελληνικό οδηγό.
const PATH = '/en/guides/how-enfia-is-calculated';
const EL = '/odigos/pos-ypologizetai-o-enfia';
const f = fmtFor('en');
const pct = (n: number) => f.fpRate(n);
const rate = (r: number) => f.fpRate(r * 100);
const reduction = (key: string) => ENFIA_REDUCTIONS.find(r => r.key === key)!;
const INSURANCE = reduction('insurance'), INS_OVER = INSURANCE.pctOver!;
const SMALL = reduction('small_settlement_2026');
const LOW_INCOME = reduction('low_income'), LARGE_FAMILY = reduction('large_family');
const ZONE_TAXES = Object.values(ENFIA_ZONE_TAX);

const H1 = 'How ENFIA, Greece’s annual property tax, is calculated';
const DESC =
  'ENFIA is floor area times the zone rate, adjusted for floor and building age, less the reductions. See the exemptions and a worked example in euros.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: `${H1} (${athensParts().year})`, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-enfia') });
}

const zoneRange = (key: string) => {
  const [a, b] = key.split('_');
  if (a === 'over') return `Over ${f.feWhole(Number(b))}`;
  if (a === '0') return `Up to ${f.feWhole(Number(b))}`;
  return `${f.fn(Number(a))} – ${f.feWhole(Number(b))}`;
};
const ZONE = Object.entries(ENFIA_ZONE_TAX).map(([k, tax]) => [zoneRange(k), f.feRate(tax)] as const);
const FLOOR_BANDS: [string, keyof typeof ENFIA_FLOOR_COEF][] = [
  ['Basement', 'basement'], ['Ground and 1st floor', 'ground'], ['2nd and 3rd floor', 'second'],
  ['4th and 5th floor', 'fourth'], ['6th floor and up', 'fifth_plus'],
  ['Detached house, instead of a floor', 'house'],
];
const FLOOR = FLOOR_BANDS.map(([label, key]) => [label, f.fn(ENFIA_FLOOR_COEF[key], 2)] as const);
const WEALTH = ENFIA_WEALTH_REDUCTION.map((w, i) => [
  w.limit === Infinity ? `Over ${f.feWhole(ENFIA_WEALTH_REDUCTION[i - 1].limit)}` : `Up to ${f.feWhole(w.limit)}`, pct(w.pct),
] as const);
const WEALTH_LAST = ENFIA_WEALTH_REDUCTION.filter(w => w.pct > 0).at(-1)!;

// Το ίδιο διαμέρισμα με το παράδειγμα του ελληνικού οδηγού.
const EX = { sqm: 90, price: 2_000, years: 12, floor: 'third' } as const;
const EX_ZONE = zoneKeyFromPricePerSqm(EX.price)!;
const EX_AGE = enfiaAgeKeyFromYears(EX.years)!;
const EX_VALUE = taxableValueArt6({ sqm: EX.sqm, pricePerSqm: EX.price, floor: EX.floor, ageYears: EX.years });
/** One frontage, as every estimate in the app assumes. */
const FACADE = f.fn(ENFIA_FACADE_COEF[ENFIA_DEFAULT_FACADES], 2);

// Τα δύο επόμενα παραδείγματα του ελληνικού οδηγού, με την ίδια μηχανή (27/12/2026).
const MORE_EX = [
  { title: 'Example 2: an older apartment on the ground floor', band: 'Ground and 1st floor', sqm: 70, price: 1_200, years: 30, floor: 'ground' },
  { title: 'Example 3: a newer apartment on a high floor', band: '6th floor and up', sqm: 110, price: 3_200, years: 3, floor: 'fifth_plus' },
].map(ex => {
  const zone = zoneKeyFromPricePerSqm(ex.price)!, age = enfiaAgeKeyFromYears(ex.years)!;
  const value = taxableValueArt6({ sqm: ex.sqm, pricePerSqm: ex.price, floor: ex.floor, ageYears: ex.years });
  const res = estimateENFIA({ sqm: ex.sqm, zone, floor: ex.floor, age, totalValue: value, propertyValue: value })!;
  const rows: [string, string][] = [
    ['Base zone tax', `${f.feRate(ENFIA_ZONE_TAX[zone])}/m²`], ['Age coefficient', f.fn(enfiaAgeCoef(age), 2)],
    ['Floor coefficient', f.fn(ENFIA_FLOOR_COEF[ex.floor], 2)], ['Frontage coefficient (one)', FACADE],
    ['Main tax', f.fe(res.basic)], ['Taxable value (estimate)', f.fe(value)],
    [res.reductionPct > 0 ? `Automatic reduction ${pct(res.reductionPct)}` : 'Automatic reduction', f.fe(res.reductionAmount)],
    ...(res.extra > 0 ? [['Additional tax', f.fe(res.extra)] as [string, string]] : []),
    ['ENFIA per year', f.fe(res.annual)],
  ];
  const bracket = ENFIA_WEALTH_REDUCTION.find(w => value <= w.limit)!;
  const text = `Zone price ${f.feWhole(ex.price)}/m² (band ${zoneRange(zone)}), ${ex.years} years old, floor band “${ex.band}”. The main tax is `
    + `${ex.sqm} × ${f.fn(ENFIA_ZONE_TAX[zone], 2)} × ${f.fn(enfiaAgeCoef(age), 2)} × ${f.fn(ENFIA_FLOOR_COEF[ex.floor], 2)} × ${FACADE} = ${f.fe(res.basic)}. `
    + (res.reductionPct > 0
      ? `With a taxable value of ${f.feWhole(value)} and no other property, the automatic reduction is ${pct(res.reductionPct)} (band up to ${f.feWhole(bracket.limit)}).`
      : `With a taxable value of ${f.feWhole(value)}, there is no automatic reduction.${res.extra > 0 ? ` The value is above ${f.feWhole(ENFIA_EXTRA_TAX_FREE)}, so an additional tax of ${f.fe(res.extra)} is due as well.` : ''}`);
  return { ...ex, rows, text };
});
const PRE = ENFIA_AGE_BANDS.find(b => b.key === 'pre1930')!;
const OVER = ENFIA_AGE_BANDS.find(b => b.key === 'over100')!;
/** Ακίνητο για τον πρόσθετο φόρο, ίδιο με τον ελληνικό οδηγό. */
const EXTRA_EXAMPLE = 450_000;
const GLANCE: readonly GlanceFact[] = [
  { k: 'Zone tax', v: `${f.feRate(Math.min(...ZONE_TAXES))} to ${f.feRate(Math.max(...ZONE_TAXES))}/m²` },
  { k: 'Automatic reduction', v: `up to ${pct(ENFIA_WEALTH_REDUCTION[0].pct)}` },
  { k: 'Surcharge', v: `above ${f.feWhole(ENFIA_SURCHARGE_THRESHOLD)}` },
];
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;
const codeAt = (page: number, label: string) => <a href={`${LAW_5219_PDF}#page=${page}`} {...EXT}>{label}</a>;
const EX_A6 = art6Coefs({ sqm: EX.sqm, floor: EX.floor, ageYears: EX.years });
const EX_RES = estimateENFIA({ sqm: EX.sqm, zone: EX_ZONE, floor: EX.floor, age: EX_AGE, totalValue: EX_VALUE, propertyValue: EX_VALUE })!;

// «WHAT IS ENFIA» ΩΣ ΕΡΩΤΗΣΗ ΚΑΙ ΩΣ ΕΝΟΤΗΤΑ (27/12/2026): ο ορισμός υπήρχε μόνο στην
// εισαγωγή, χωρίς επικεφαλίδα, ενώ είναι από τα καθαρότερα αγγλικά ερωτήματα. Οι ίδιες προτάσεις.
const WHAT_IS = 'ENFIA (the Unified Property Ownership Tax) is a tax on ownership: you pay it every year because you own the property, whether you let it or it stands empty. AADE, Greece’s tax authority, calculates it from the property register (form E9).';

/** The year the small-settlement exemption and the insurance rule change: after it the question is dropped. */
const CHANGE_YEAR = SMALL.pctFrom!.year;
const faqFor = (year: number): EnFaq[] => [
  { q: 'What is ENFIA tax in Greece?', a: WHAT_IS },
  ...(year <= CHANGE_YEAR ? [{
    q: `What changes in ENFIA ${CHANGE_YEAR}?`,
    a: `The coefficients stay the same. A main home worth up to ${f.feWhole(SMALL.maxHomeValue!)} in a settlement of up to ${f.fn(SMALL.populationFrom!.population.base)} residents (${f.fn(SMALL.populationFrom!.population.border)} in listed border areas) is fully exempt (Article 15 of Law 5355/2026, Government Gazette A 188/2026). You must be tax-resident in Greece. In Attica, it applies only in the Islands regional unit. For the insured-home reduction, the policy must cover ${f.feWhole(ENFIA_INSURED_PER_SQM.after)} per m².`,
  }] : []),
  {
    q: `I sold or bought a home. Who pays ENFIA ${year}?`,
    a: `Whoever owned the property on 1 January ${year}, for the whole year. If you sell it later in ${year}, that year’s tax stays with you. If the deed was signed in ${year - 1}, the buyer pays, even if it was registered later (Article 8(4) of Law 5219/2025).`,
  },
  {
    q: 'Does ENFIA depend on income?',
    a: 'No, not in the calculation itself. ENFIA is a tax on ownership: it comes from the property’s features (zone price, floor area, age, floor) and the total value of the real estate, not income. Income matters only for some reductions and exemptions. You pay it even if the property is empty.',
  },
  {
    q: 'What is the zone price?',
    a: `The objective value per m² set for the area in AADE’s tables of objective values. It places the property in a band with a base tax per m² from ${f.feRate(Math.min(...ZONE_TAXES))} to ${f.feRate(Math.max(...ZONE_TAXES))}. You find it on the deed, on form E9 (the property register at AADE) or on the map of objective values.`,
  },
  {
    q: 'Is ENFIA lower for an insured home?',
    a: `Yes, if the home was insured against earthquake, fire and flood for at least three months of the previous year. For a full year, the reduction is ${pct(INSURANCE.pct)} (home value up to ${f.feWhole(INS_OVER.above)}) or ${pct(INS_OVER.pct)} (above). For fewer months, it is given in proportion. It needs a new application on AADE’s myPROPERTY every year, by that year’s deadline. The policy must cover the full rebuilding cost: ${f.feWhole(ENFIA_INSURED_PER_SQM.before)} per m² up to ENFIA ${ENFIA_INSURED_PER_SQM.throughYear}, ${f.feWhole(ENFIA_INSURED_PER_SQM.after)} per m² from ENFIA ${ENFIA_INSURED_PER_SQM.throughYear + 1}.`,
  },
  {
    q: 'In how many installments is ENFIA paid?',
    a: `All at once, or in up to ${ENFIA_INSTALMENTS} monthly installments, the last one by the end of February of the following year. Each installment must be at least ${f.feWhole(ENFIA_MIN_INSTALMENT)}, so a small amount has fewer of them. Each one is due on the last working day of its month. The assessment shows the exact dates.`,
  },
  {
    q: 'Is there an exemption for large families or disability?',
    a: `Yes, a ${pct(LARGE_FAMILY.pct)} exemption for families with three or more children and for disability of 80% or more, with limits on income and property: income up to ${f.feWhole(LARGE_FAMILY.incomeLimit!.base)} (more for each member), buildings up to ${LARGE_FAMILY.maxBuildingSqm} m² and the whole family tax-resident in Greece. AADE checks the conditions.`,
  },
  {
    q: 'Is ENFIA deducted from rental income tax?',
    a: 'No. It is a separate tax and is not deducted from rental income.',
  },
];

const H3 = { fontSize: 18, fontWeight: 600, margin: '28px 0 8px', letterSpacing: '-0.01em' } as const;

// The answer first (22/12/2026), 40 to 60 words, from the same tables and worked example.
const QUICK = `ENFIA on a building is its floor area times the zone’s base tax (${f.feRate(Math.min(...ZONE_TAXES))} to ${f.feRate(Math.max(...ZONE_TAXES))} `
  + `per m²), times the age, floor and frontage coefficients and your ownership share (Article 11, Law 5219/2025). An automatic `
  + `reduction of up to ${pct(ENFIA_WEALTH_REDUCTION[0].pct)} follows. A ${EX.sqm} m² apartment with a taxable value of ${f.feWhole(EX_VALUE)} pays ${f.fe(EX_RES.annual)} a year.`;

export default function Page() {
  const { year } = athensParts();
  const old = enfiaOldBuildingYears(year);
  const ages = enfiaAgeChoicesEn(year);
  const AGE = ENFIA_AGE_BANDS.flatMap(b => {
    const label = ages.find(a => a.key === b.key)?.label;
    return label ? [[label, f.fn(b.coef, 2)] as const] : [];
  });
  const sections = [
    {
      id: 'what-is-enfia', over: '1. Definition', title: 'What is ENFIA?',
      body: <>
        <p className="lg-p">{WHAT_IS}</p>
        <p className="lg-p">To pay it, see <Link href="/en/guides/enfia-payment-instalments-certificate" className="lp-link" style={LINK}>ENFIA payment and installments</Link>; if you live abroad, see <Link href="/en/guides/owning-property-in-greece-from-abroad" className="lp-link" style={LINK}>Owning property in Greece from abroad</Link>.</p>
      </>,
    },
    {
      id: 'main-tax', over: '2. The formula', title: 'How is the main ENFIA tax worked out?',
      body: <>
        <p className="lg-p">The main tax on each building is a product:</p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 12 }}>
          <strong style={{ color: 'var(--text-primary)' }}>Floor area × base zone tax × age coefficient × floor coefficient × frontage coefficient</strong>
        </div>
        <p className="lg-p" style={{ marginTop: 16 }}>The base zone tax comes from the zone price (objective value per m²) of the area. Legal basis: Article 11 of the Property Tax Code (Law 5219/2025).</p>
        <GuideTable caption="Base tax per m²" head={['Zone price', '€ per m²']} min="280px" rows={ZONE} />
        <p className="lg-p gd-lead">The age coefficient counts from the year of the most recent building permit (without a permit, from the year of construction):</p>
        <GuideTable caption="Building age coefficient" head={['Age', 'Coefficient']} min="260px" rows={AGE} />
        <p className="lg-p" style={{ marginTop: 16 }}>{`The last two rows are for old buildings. Those built before ${ENFIA_PRE_YEAR} have a coefficient of ${f.fn(PRE.coef, 2)} and those over ${ENFIA_CENTURY_YEARS} years old ${f.fn(OVER.coef, 2)}. For ENFIA ${year}, ${f.fn(OVER.coef, 2)} applies when the most recent permit (or, without a permit, the construction) dates from ${old.over100.to} or earlier. The other buildings from before ${ENFIA_PRE_YEAR} get ${f.fn(PRE.coef, 2)}, counted from the year they were built, even if a later permit exists. The law does not say which rule wins when both apply. We use ${f.fn(OVER.coef, 2)}, because otherwise the ${ENFIA_CENTURY_YEARS}-year rule would not apply to any building before ENFIA ${ENFIA_PRE_YEAR + ENFIA_CENTURY_YEARS + 1}.`}</p>
        <p className="lg-p gd-lead">And the floor coefficient:</p>
        <GuideTable caption="Floor coefficient" head={['Floor', 'Coefficient']} min="260px" rows={FLOOR} />
        <p className="lg-p" style={{ marginTop: 16 }}>{`The frontage coefficient counts how many sides of the building face a street: ${f.fn(ENFIA_FACADE_COEF[0], 2)} with none, ${f.fn(ENFIA_FACADE_COEF[1], 2)} with one and ${f.fn(ENFIA_FACADE_COEF[2], 2)} with two or more. Storage rooms and parking spaces count at one tenth, with no floor or frontage coefficient. For a detached house the floor coefficient does not apply; its own takes its place.`}</p>
      </>,
    },
    {
      id: 'example', over: '3. Examples', title: 'How much is ENFIA? Five worked examples',
      body: <>
        <h3 style={H3}>{`Example 1: an apartment of ${EX.sqm}\u00a0m² on the ${ENFIA_FLOOR_EN[EX.floor]}`}</h3>
        <p className="lg-p">{`An apartment of ${EX.sqm} m² in an area with a zone price of ${f.feWhole(EX.price)}/m² (base tax ${f.feRate(ENFIA_ZONE_TAX[EX_ZONE])}/m²), ${EX.years} years old (coefficient ${f.fn(enfiaAgeCoef(EX_AGE), 2)}), on the ${ENFIA_FLOOR_EN[EX.floor].toLowerCase()} (coefficient ${f.fn(ENFIA_FLOOR_COEF[EX.floor], 2)}), with one frontage (${FACADE}).`}</p>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>Main tax:</strong>{` ${EX.sqm} × ${f.fn(ENFIA_ZONE_TAX[EX_ZONE], 2)} × ${f.fn(enfiaAgeCoef(EX_AGE), 2)} × ${f.fn(ENFIA_FLOOR_COEF[EX.floor], 2)} × ${FACADE} = ${f.fe(EX_RES.basic)}.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Automatic reduction:</strong>{` this depends on the taxable value, the value AADE uses to work out the tax. It comes from the floor area and the zone price, adjusted for the floor (${f.fn(EX_A6.floor, 2)}) and the age of the building (${f.fn(EX_A6.age, 2)}): ${EX.sqm} × ${f.fn(EX.price)} × ${f.fn(EX_A6.floor, 2)} × ${f.fn(EX_A6.age, 2)} = ${f.feWhole(EX_VALUE)}. With no other property, this is also the owner’s total value, so the automatic reduction is ${pct(EX_RES.reductionPct)}, or ${f.fe(EX_RES.reductionAmount)}.`}</li>
        </ul>
        <div className="gd-result">
          <span className="gd-result-k">Final ENFIA</span>
          <span className="gd-result-v">{`${f.fe(EX_RES.annual)} a year`}</span>
        </div>
        {MORE_EX.map(ex => (
          <Fragment key={ex.title}>
            <h3 style={H3}>{`${ex.title}, ${ex.sqm}\u00a0m²`}</h3>
            <p className="lg-p">{ex.text}</p>
            <GuideTable caption={ex.title} head={['Step', 'Result']} min="260px" rows={ex.rows} />
          </Fragment>
        ))}
        <EnfiaExamplesEn year={year} first={MORE_EX.length + 2} />
      </>,
    },
    {
      id: 'reduction', over: '4. Automatic reduction', title: 'How much is the automatic reduction?',
      body: <>
        <p className="lg-p">{`Every individual whose real estate is worth up to ${f.feWhole(WEALTH_LAST.limit)} in total gets an automatic reduction of the main tax, from ${pct(ENFIA_WEALTH_REDUCTION[0].pct)} down to ${pct(WEALTH_LAST.pct)}, depending on the band of total value. No application is needed: AADE applies it when it issues the assessment.`}</p>
        <GuideTable caption="Automatic reduction of the main tax" head={['Total real estate value', 'Reduction']} min="280px" rows={WEALTH} />
      </>,
    },
    {
      id: 'exemptions', over: '5. Exemptions', title: 'Who gets an exemption or reduction?',
      body: <>
        <ul className="lg-ul">
          <li><strong style={{ color: 'var(--text-primary)' }}>Insured home (earthquake, fire, flood):</strong>{` ${pct(INSURANCE.pct)} for a home worth up to ${f.feWhole(INS_OVER.above)} or ${pct(INS_OVER.pct)} above that, when it was insured for the whole previous year. For 3 to 11 months, it is given in proportion. It needs a new application every year on AADE’s myPROPERTY. For ENFIA ${ENFIA_INSURED_PER_SQM.throughYear + 1}, what counts is the policy you had in ${ENFIA_INSURED_PER_SQM.throughYear}: a 100 m² home had to be insured for at least ${f.feWhole(100 * ENFIA_INSURED_PER_SQM.after)}. A policy that starts during ${ENFIA_INSURED_PER_SQM.throughYear + 1} counts for ENFIA ${ENFIA_INSURED_PER_SQM.throughYear + 2}. The ${f.feWhole(100 * ENFIA_INSURED_PER_SQM.before)} that was enough up to ENFIA ${ENFIA_INSURED_PER_SQM.throughYear} no longer is.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Low income:</strong>{` ${pct(LOW_INCOME.pct)} off the whole family’s ENFIA, not only the main home. All of these must hold: family income up to ${f.feWhole(LOW_INCOME.incomeLimit!.base)} (plus ${f.feWhole(LOW_INCOME.incomeLimit!.perMember)} for a spouse and for each dependent), buildings up to ${LOW_INCOME.maxBuildingSqm} m², total real estate up to ${f.feWhole(LOW_INCOME.valueLimits!.single)}, ${f.feWhole(LOW_INCOME.valueLimits!.couple)} or ${f.feWhole(LOW_INCOME.valueLimits!.family)} depending on the family, and everyone tax-resident in Greece.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Main home in a small settlement:</strong>{` ${pct(SMALL.pct)} off for ENFIA ${SMALL.sinceYear}, in settlements of up to ${f.fn(SMALL.population!.base)} residents (${f.fn(SMALL.population!.border)} in listed border areas). From ENFIA ${SMALL.pctFrom!.year}, full exemption in settlements of up to ${f.fn(SMALL.populationFrom!.population.base)} residents (${f.fn(SMALL.populationFrom!.population.border)} in listed border areas). In both cases the home may be worth up to ${f.feWhole(SMALL.maxHomeValue!)}. The Attica region is left out, except the Islands regional unit. Only the home you have declared as your main home counts, and only if you are tax-resident in Greece.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Families with three or more children, disability of 80% or more:</strong>{` full exemption (${pct(LARGE_FAMILY.pct)}) with family income up to ${f.feWhole(LARGE_FAMILY.incomeLimit!.base)} (plus ${f.feWhole(LARGE_FAMILY.incomeLimit!.perMember)} per member), buildings up to ${LARGE_FAMILY.maxBuildingSqm} m² and tax residence in Greece.`}</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Disaster damage, small islands, unfinished buildings:</strong>{' you pay nothing or less if an earthquake, flood or fire left the home officially unfit for use, if it is your main home on a small border island, or if it is an empty, unfinished building that never had electricity. The law names the areas and islands (Articles 10 and 11).'}</li>
        </ul>
        <p className="lg-p">The reductions for low income, children and disability are worked out from what you have declared to AADE. If the assessment does not show one you are entitled to, ask for it with a request on myAADE or through your accountant.</p>
        <p className="lg-p"><strong style={{ color: 'var(--text-primary)' }}>Is your E9 wrong?</strong>{` ${E9_FIX.en} ${E9_FIX.municipalityEn} `}<Link href="/en/guides/correct-form-e9" className="lp-link" style={LINK}>How to correct form E9</Link>.</p>
      </>,
    },
    {
      id: 'large', over: '6. Large holdings', title: 'When do the surcharge and the additional tax apply?',
      body: <>
        <p className="lg-p">{`For total real estate worth more than ${f.feWhole(ENFIA_SURCHARGE_THRESHOLD)}, the main tax is increased progressively, from ${pct(ENFIA_SURCHARGE_BRACKETS[0].pct)} to ${pct(ENFIA_SURCHARGE_BRACKETS.at(-1)!.pct)}.`}</p>
        <p className="lg-p">{`In addition, any property worth more than ${f.feWhole(ENFIA_EXTRA_TAX_FREE)} pays an additional tax on the part of its value above ${f.feWhole(ENFIA_EXTRA_TAX_FREE)}, progressively from ${rate(ENFIA_EXTRA_BRACKETS[0].rate)} to ${rate(ENFIA_EXTRA_BRACKETS.at(-1)!.rate)}, as long as the owner’s total real estate is worth more than ${f.feWhole(ENFIA_EXTRA_WEALTH_THRESHOLD)}. A property worth ${f.feWhole(EXTRA_EXAMPLE)} pays ${f.feWhole(EXTRA_EXAMPLE - ENFIA_EXTRA_TAX_FREE)} × ${rate(ENFIA_EXTRA_BRACKETS[0].rate)} = ${f.fe(enfiaExtraPropertyTax(EXTRA_EXAMPLE))}.`}</p>
      </>,
    },
  ];
  return (
    <GuideShellEn share="en-guide-enfia" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC} about="ENFIA, the Greek unified property tax, and how it is calculated"
      intro={<>
        <p className="lg-p">This guide shows the formula, the coefficients and five worked examples in euros, for an apartment with one frontage. ENFIA is worked out from what you have declared on <Link href="/en/guides/greek-form-e9" className="lp-link" style={LINK}>form E9</Link>. The exact amount is on the assessment AADE issues each year.</p>
      </>}
      sections={sections}
      sources={[
        <>{'ENFIA is governed by the Property Tax Code ('}<a href={LAW_5219_PDF} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={LINK}>Law 5219/2025, Government Gazette A 130/18.07.2025</a>{').'}</>,
        <>{`Main tax, age, floor and frontage coefficients, buildings from before ${ENFIA_PRE_YEAR} (${f.fn(PRE.coef, 2)}) and over ${ENFIA_CENTURY_YEARS} years old (${f.fn(OVER.coef, 2)}): `}{codeAt(20, 'Article 11, Section A')}.</>,
        <>{'Taxable value, which decides the reduction, the surcharge and the additional tax: '}{codeAt(7, 'Article 6(8)')}.</>,
        <>{`Additional tax on properties worth more than ${f.feWhole(ENFIA_EXTRA_TAX_FREE)} and surcharge on large holdings: `}{codeAt(25, 'Article 11, Sections C and E')}.</>,
        <>{'Installments: '}{codeAt(28, 'Article 15(1)')}.</>,
        'Zone prices: tables of objective values, Ministerial Decision 57732/2021 (Government Gazette B 2375/07.06.2021).',
        <>{'Automatic reduction and reductions for low income, children and disability: '}{codeAt(26, 'Article 13')}.</>,
        <>{'Exemptions, disaster damage and insured home: '}{codeAt(17, 'Article 10')}{'. Insurance terms: AADE Decisions A.1014/2024 (Government Gazette B 743/2024) and '}<a href="https://api.et.gr/apiFEK/2/2026/86/pdf#page=2" {...EXT}>A.1005/2026 (Government Gazette B 86/14.01.2026)</a>.</>,
        <>{'Small settlements: Article 10 of '}<a href={LAW_5246_PDF} {...EXT}>Law 5246/2025 (Government Gazette A 198/11.11.2025)</a>{', as amended by Article 15 of Law 5355/2026 (Government Gazette A 188/13.11.2026) · AADE Decision A.1063/2026 (Government Gazette B 1526/17.03.2026).'}</>,
        E9_FIX.sourceEn,
      ]}
      faq={faqFor(year)} faqTitle="What people ask about ENFIA"
      cta={{ title: 'ENFIA on a specific property', href: '/en/enfia-calculator', action: 'Calculate ENFIA',
        body: <>Enter floor area, zone price, age and floor. The calculation runs on the device. For the full picture as a share of the property’s value, see the <Link href="/en/rental-yield-calculator" className="lp-link" style={LINK}>net yield calculator</Link>.</> }} />
  );
}
