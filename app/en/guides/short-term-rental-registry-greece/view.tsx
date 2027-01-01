import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { GOV_SHORT_TERM } from '@/lib/tax/aade';
import { THESS_STR_FREEZE as THESS, ATHENS_STR_FREEZE as ATHENS } from '@/lib/market/greekMarket';
import { STR_SPECS_FEK, STR_SPECS_FROM } from '@/lib/accounting/strSpecs';
import { gazetteEn, lawEn, kyaEn, articleEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import {
  ATHENS_AREA_EN as ATHENS_AREA, STR_DECLARATION_LATE_EN, STR_DECLARATION_MISSING_EN, STR_FINE_SHORT_EN, STR_FREEZE_KEPT_EN, STR_FREEZE_SOLD_EN,
  STR_ZONE_FINE_EN, THESS_AREA_EN as THESS_AREA,
} from '@/lib/i18n/en/guides/strRules';
import { STR_FINE, STR_ZONE_FINE } from '@/lib/legal/strRules';
import { GuideShellEn, type EnFaq } from '../GuideShellEn';
import { AnswerGrid } from '../../../AnswerTable';

// Ο οδηγός «Βραχυχρόνια 2026: ΑΜΑ και προδιαγραφές» στα αγγλικά. Ημερομηνίες,
// ζώνες και παραπομπές από τις ίδιες σταθερές με τον ελληνικό
// (lib/market/greekMarket.ts, lib/accounting/strSpecs.ts).
const PATH = '/en/guides/short-term-rental-registry-greece';
const EL = '/odigos/vraxyxronia-ama-prodiagrafes-2026';
const TAX_GUIDE = '/en/guides/airbnb-tax-greece-2026';
const f = fmtFor('en');

// Τα πρόστιμα της εγγραφής και της δήλωσης από το lib/legal/strRules.ts. Το
// πρόστιμο των προδιαγραφών (άρθρο 3 παρ. 5 ν. 5170/2025) δεν έχει σταθερά στο lib.
const SPECS_FINE = 5_000;
const FINE = f.feWhole(SPECS_FINE);

/** «01/10/2025» (όπως το δίνει το strSpecs) → «1 Oct 2025». */
const fromGreekDate = (d: string) => { const [dd, mm, yyyy] = d.split('/'); return f.date(`${yyyy}-${mm}-${dd}`); };
const SPECS_FROM = fromGreekDate(STR_SPECS_FROM);
const ATHENS_TO = f.date(ATHENS.to);
const THESS_FROM = f.date(THESS.from);
const THESS_TO = f.date(THESS.to);
const THESS_BASIS = `as added by ${articleEn(THESS.article)} of ${lawEn(THESS.law)} (${gazetteEn(THESS.fek)})`;

const H1 = 'Greek short-term rental registry (AMA) and safety rules, 2027';
const DESC = 'Greek short-term rentals in 2027: the freeze on new AMA numbers in central Athens, why the AMA doesn’t transfer, safety requirements and fines.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: 'AMA number in Greece: short-term rental registry and rules', description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-str-registry') });
}

const FAQ: EnFaq[] = [
  { q: 'Does short-term letting continue after buying an apartment with an AMA in central Athens?', a: `Not with the seller’s AMA. In ${ATHENS_AREA}, where new registrations are frozen until ${ATHENS_TO}, a sale removes the property from the registry, and the new owner can’t register it again while the freeze lasts.` },
  { q: 'Does the same apply to a gift or an inheritance?', a: 'To a gift, yes: it is a lifetime transfer, like a sale. In the freeze zones the property is removed from the registry and the recipient can’t register it again while the restriction lasts. Inheritance is not covered by that removal. For a specific case, an accountant or notary has the answer.' },
  { q: 'Is having an AMA enough, or must it appear in the listing?', a: `It must appear in every listing, on Airbnb, Booking or any other platform. Not showing the AMA is penalized like not registering: a fine of ${STR_FINE_SHORT_EN}, doubled for a new violation within a year of the fine being imposed.` },
  { q: 'What is the fine for short-term letting in central Athens without an AMA?', a: `In a freeze zone the fine is higher: ${STR_ZONE_FINE_EN}` },
  { q: 'What is the fine for a missing safety requirement?', a: `${FINE}. If a new inspection within a year of the fine being served finds another violation, the fine doubles; for each further identical violation it quadruples.` },
  { q: 'What is filed every month?', a: 'You file the Short-Term Stay Declaration for the previous month’s departures by the 20th. You also pay over to AADE the climate crisis resilience fee you collected, by the end of the following month.' },
];

const P = { color: 'var(--text-primary)' } as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const taxGuide = <Link href={TAX_GUIDE} className="lp-link" style={LINK}>Airbnb tax in Greece</Link>;

// The answer first (22/12/2026), 40 to 60 words, dates from the same constants as the Greek guide.
const QUICK = 'Every Greek short-term rental needs an AADE registry number (AMA), shown in each listing. '
  + `In ${ATHENS_AREA} first-time registration is frozen until ${ATHENS_TO}. An AMA cannot pass to a buyer. `
  + `Since ${SPECS_FROM}, every property must meet the requirements of Law 5170/2025 or face a ${FINE} fine.`;

export default function Page() {
  const sections = [
    {
      id: 'registry', over: '1. The registry', title: 'What is the AMA number and how do you get one?',
      body: <>
        <p className="lg-p">Every property let short-term is registered in AADE’s Short-Term Rental Property Registry and receives a property registry number (AMA). The property’s manager registers it, separately for each property, online on myAADE (AADE’s portal).</p>
        <p className="lg-p">If all the apartments in a building are let short-term, the building counts as tourist accommodation: it needs a Special Operating License (the Ministry of Tourism permit) or a notification. Whoever already has that license does not get an AMA and shows the license number in the listing instead.</p>
        <p className="lg-p">Registering is not enough. The AMA must appear prominently in every listing of the property, on Airbnb, Booking or any other platform, and in any other advertising. The current obligations are collected on the <a href={GOV_SHORT_TERM} target="_blank" rel="noopener noreferrer" className="lp-link" style={LINK}>short-term rental page on gov.gr</a>.</p>
      </>,
    },
    {
      id: 'freeze', over: '2. Athens and Thessaloniki', title: 'Where are new registrations frozen?',
      body: <>
        <p className="lg-p">{`In ${ATHENS_AREA}, a property that was never in the registry cannot be registered until ${ATHENS_TO}. What counts is whether it was registered before 2025. The measure was introduced by Law 5162/2024 and extended by ${kyaEn(ATHENS.extension)}.`}</p>
        <p className="lg-p">{`In ${THESS_AREA} a similar freeze applies: from ${THESS_FROM} to ${THESS_TO} no property can be registered there for the first time. The measure was introduced by ${lawEn(THESS.law)} and extended by ${kyaEn(THESS.extension)} (${gazetteEn(THESS.extensionFek)}).`}</p>
        <p className="lg-p">{`${STR_FREEZE_KEPT_EN} ${STR_FREEZE_SOLD_EN}`}</p>
        <p className="lg-p">Before a new registration or a purchase, check which municipal district the property belongs to. The freeze covers new registrations; what happens to a property that already has an AMA when it changes owner is explained in the next section.</p>
      </>,
    },
    {
      id: 'transfer', over: '3. Before you buy', title: 'Does the AMA pass to a buyer?',
      body: <>
        <p className="lg-p">The AMA does not pass to a new owner with the property. The registration is made by the property’s manager, so a new owner who wants to keep letting short-term needs a registration of their own. In the freeze zones the law goes further: on a sale or a gift, that is, a lifetime transfer, the property is removed from the registry and a new registration is not allowed while the restriction lasts. Inheritance is not covered by that removal.</p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`For buyers: if you buy in central Athens or in ${THESS_AREA} counting on short-term rental income, the seller’s AMA doesn’t pass to you and you can’t register again while the freeze lasts (${ATHENS.to === THESS.to ? `in both cities until ${ATHENS_TO}` : `in Athens until ${ATHENS_TO}, in Thessaloniki until ${THESS_TO}`}). “Has an AMA” in a sale listing gives you no right to short-term letting. Check the zone before you commit.`}</div>
      </>,
    },
    {
      id: 'requirements', over: '4. Suitability', title: 'What safety rules must the property meet?',
      body: <>
        <p className="lg-p">Every short-term rental must meet suitability requirements. It must have:</p>
        <ul className="lg-ul">
          <li>Main living spaces with natural light, ventilation and air conditioning.</li>
          <li>Civil liability insurance.</li>
          <li>An electrician’s certificate and a residual-current device (RCD).</li>
          <li>Fire safety: extinguishers, smoke detectors and exit signs.</li>
          <li>A pest-control and disinfestation certificate.</li>
          <li>A first-aid kit and a guide with emergency phone numbers.</li>
        </ul>
        <p className="lg-p">{`All of the above apply from ${SPECS_FROM}, under Article 3 of Law 5170/2025 (cases a to d). Details are set out in Ministry of Tourism circular 19567/25.09.2025. Compliance is inspected on site by Ministry of Tourism staff, who notify the manager at least ten days ahead.`}</p>
      </>,
    },
    {
      id: 'fines', over: '5. Penalties', title: 'What are the fines?',
      body: <>
        <AnswerGrid text caption="Fines for short-term rentals" head={['Violation', 'Fine', 'New violation']} rows={[
          ['Not registered, or no AMA in the listing', STR_FINE_SHORT_EN, 'Double, within a year of the fine being imposed'],
          ['Short-term letting in a freeze zone, with no right to register', `${f.fpRate(STR_ZONE_FINE.share * 100)} of the short-term rental income, at least ${f.feWhole(STR_ZONE_FINE.min)}`,
            `All the rent collected since the previous inspection, at least ${f.feWhole(STR_ZONE_FINE.repeatMin)}, in the same year`],
          ['Requirements not met, or inspection refused', FINE, 'Double within a year of the fine being served, then four times for each further identical violation'],
        ]} />
        <p className="lg-p">{`A Short-Term Stay Declaration that is missing or has wrong amounts carries ${STR_DECLARATION_MISSING_EN}. A late one costs ${STR_DECLARATION_LATE_EN}.`}</p>
        <p className="lg-p">{`For registration and the AMA you have ${STR_FINE.complyDays} days to comply, from the day the violation is found. In a freeze zone the fine applies whether the booking is made on a platform or not.`}</p>
      </>,
    },
    {
      id: 'monthly', over: '6. Every month', title: 'What do you file every month?',
      body: <>
        <ul className="lg-ul">
          <li><strong style={P}>Short-Term Stay Declaration on myAADE:</strong> you file it for each month’s departures, by the 20th of the following month.</li>
          <li><strong style={P}>Climate crisis resilience fee:</strong> what you collected from guests is paid over to AADE every month, by the end of the following month.</li>
        </ul>
        <p className="lg-p">Confirm the exact date of each deadline on myAADE. The per-night fee amounts and income tax are covered in the guide {taxGuide}.</p>
      </>,
    },
  ];
  return (
    <GuideShellEn share="en-guide-str-registry" quick={QUICK} el={EL} path={PATH} h1={H1} description={DESC} about="Greek short-term rental registry (AMA), suitability requirements and fines"
      intro={<>
        <p className="lg-p">{`Before the taxes on short-term letting come the rules: whether the property can be registered with AADE, the Greek tax authority, what it must have to count as suitable, and what you file every month. Two rules also matter to anyone thinking of buying: the freeze on new registrations in central Athens (and, from ${THESS_FROM}, in ${THESS_AREA}) and, from ${SPECS_FROM}, the suitability requirements for every property.`}</p>
        <p className="lg-p">This guide explains the rules and the fines, with sources. The climate crisis resilience fee, the municipal visitor fee and income tax are covered in the guide {taxGuide}.</p>
      </>}
      sections={sections}
      sources={[
        `Freeze on new registrations in the 1st, 2nd and 3rd municipal districts of Athens: Article 111(2A) of Law 4446/2016 as added by Article 29(1) of Law 5162/2024 · extended until ${ATHENS_TO} by ${kyaEn(ATHENS.extension)} (${gazetteEn(ATHENS.fek)}).`,
        `Freeze on new registrations in ${THESS_AREA} from ${THESS_FROM} to ${THESS_TO}: Article 111(2B) of Law 4446/2016 ${THESS_BASIS} · extended until ${THESS_TO} by ${kyaEn(THESS.extension)} (${gazetteEn(THESS.extensionFek)}).`,
        `Removal from the registry on a transfer between living persons (for value or as a gift) in the freeze zones: Article 111(2C) of Law 4446/2016 ${THESS_BASIS}.`,
        'Registration per property and display of the AMA on every platform and advertising medium: Article 111(2) and (3) of Law 4446/2016 · Decision POL.1187/2017 (Government Gazette B 4232/04.12.2017), as in force.',
        'Fines for registration, the AMA in the listing and the Short-Term Stay Declaration: Article 111(5) of Law 4446/2016, as replaced by Law 5073/2023 (Government Gazette A 204/11.12.2023).',
        `Fines in the freeze zones: Article 111(2A) and (2B) of Law 4446/2016 (${lawEn(THESS.law)}, ${gazetteEn(THESS.fek)}).`,
        'New number on inheritance or change of manager: AADE circular E.2049/2025.',
        `Suitability requirements: Article 3 of Law 5170/2025 (${gazetteEn(STR_SPECS_FEK)}), cases a to d, from ${SPECS_FROM} · implementing details: Ministry of Tourism circular 19567/25.09.2025.`,
        `Fines for breaching the requirements: Article 3 of Law 5170/2025, paragraphs 5 and 6 · ${FINE}, doubled for a new violation within one year, quadrupled for each further one · on-site inspection by Ministry of Tourism staff (para. 2).`,
        'Short-Term Stay Declaration: by the 20th of the month after departure (AADE FAQ, 23.09.2025) · payment of the climate crisis resilience fee: by the last day of the following month (Article 44(4) of Law 5177/2025, Government Gazette A 21/14.02.2025; formerly Article 53 of Law 4389/2016, codified and repealed by Article 63 of Law 5177/2025).',
      ]}
      faq={FAQ} faqTitle="What people ask before they let or buy"
      cta={{ title: 'Short-term or long-term?', href: '/en/short-term-vs-long-term-rental', action: 'Compare short-term and long-term',
        body: 'The comparison shows from what occupancy short-term letting pays off, with the climate fee and other fees in the calculation. In the freeze zones it only makes sense for a property that already has an AMA and isn’t transferred between living persons.' }} />
  );
}
