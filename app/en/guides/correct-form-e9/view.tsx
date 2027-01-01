import type { Metadata } from 'next';
import Link from 'next/link';
import { nextWorkingDay } from '@/lib/calendar/greekHolidays';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { ENFIA_AUX_COEF, estimateENFIA, taxableValueArt6, zoneKeyFromPricePerSqm, enfiaAgeKeyFromYears } from '@/lib/billing/enfia';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { E9, e9DeadlineFor } from '@/lib/guides/propertyRegister';
import { E9_CORRECTIONS } from '@/lib/guides/e9Corrections';
import { INFO_DECL_FINE, E9_INACCURATE_FINE, ASSESSMENT_LIMITATION_YEARS, REFUND_DAYS, assessmentLimitationEnd } from '@/lib/guides/kfd';
import { SOURCES, kfpPage } from '@/lib/guides/sources';
import { longDateEn, monthNameEn } from '@/lib/i18n/en/dates';
import { countEn, gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { EXT } from '../../../odigos/GuideDoc';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Διόρθωση Ε9» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Τα έτη και ο μήνας λήξης της ρύθμισης από το lib/guides/e9Corrections.ts, τα
// πρόστιμα, η παραγραφή και η επιστροφή από το lib/guides/kfd.ts, η προθεσμία από
// το lib/guides/propertyRegister.ts. Το παράδειγμα των τετραγωνικών είναι το ίδιο
// διαμέρισμα με τον ελληνικό οδηγό και βγαίνει από την `estimateENFIA`.
// Η λήξη της ρύθμισης δεν γράφεται ως ημερομηνία: ο νόμος τη μετρά από την έναρξη
// του Μ.Ι.Δ.Α., που δεν έχει ανακοινωθεί.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/correct-form-e9';
const EL = '/odigos/diorthosi-e9';
const E9_GUIDE = '/en/guides/greek-form-e9';
const PAY_GUIDE = '/en/guides/enfia-payment-instalments-certificate';
const f = fmtFor('en');

const LATE = f.feWhole(INFO_DECL_FINE);
const WRONG = f.feWhole(E9_INACCURATE_FINE);
const YEARS_RANGE = `${E9_CORRECTIONS.fromYear} to ${E9_CORRECTIONS.toYear}`;
const IN_FORCE = longDateEn(E9_CORRECTIONS.inForceFrom);
/** Αν αλλάξει ο μήνας της σταθεράς, το κλειδί δεν ταιριάζει και κοκκινίζει ο έλεγχος τύπων. */
const NTH: Record<typeof E9_CORRECTIONS.monthsAfterRegistryStart, string> = { 4: 'fourth' };
const LAST_MONTH = NTH[E9_CORRECTIONS.monthsAfterRegistryStart];
const UNTIL = `the end of the ${LAST_MONTH} month after MIDA, AADE’s new property register, goes into operation`;

const BY = `${E9.changeBy.day} ${monthNameEn(E9.changeBy.month)}`;
const YEARS = countEn(ASSESSMENT_LIMITATION_YEARS);
const EX_CHANGE = '2026-05-20';
// Η 31/01/2027 είναι Κυριακή: η προθεσμία πάει στην επόμενη εργάσιμη (ΚΦΔ άρθρο 7 παρ. 1).
const EX_DUE = nextWorkingDay(e9DeadlineFor(EX_CHANGE));
const EX_LIMIT = assessmentLimitationEnd(Number(EX_DUE.slice(0, 4)));

// Ιδιο διαμέρισμα με τον ελληνικό οδηγό: δηλωμένο με δέκα τετραγωνικά παραπάνω.
const EX = { declared: 95, real: 85, price: 1_800, years: 30, floor: 'second' } as const;
const EX_ZONE = zoneKeyFromPricePerSqm(EX.price)!;
const EX_AGE = enfiaAgeKeyFromYears(EX.years)!;
const enfiaFor = (sqm: number, auxSqm = 0) => {
  const value = taxableValueArt6({ sqm, auxSqm, pricePerSqm: EX.price, floor: EX.floor, ageYears: EX.years });
  return estimateENFIA({ sqm, auxSqm, zone: EX_ZONE, floor: EX.floor, age: EX_AGE, totalValue: value, propertyValue: value })!;
};
const EX_WRONG = enfiaFor(EX.declared);
const EX_RIGHT = enfiaFor(EX.real);
// Η αποθήκη γραμμένη ως κύριος χώρος, με τα ίδια τετραγωνικά με τον ελληνικό οδηγό.
const AUX = { main: 80, aux: 20 } as const;
const AUX_ALL = AUX.main + AUX.aux;
const AUX_WRONG = enfiaFor(AUX_ALL);
const AUX_RIGHT = enfiaFor(AUX.main, AUX.aux);
const AUX_DIFF = f.fe(AUX_WRONG.annual - AUX_RIGHT.annual);
const AUX_COEF = f.fn(ENFIA_AUX_COEF, 1);

const H1 = 'Correcting form E9: wrong floor area and past years';
const DESC =
  `Correct Greek form E9 for ${YEARS_RANGE} without interest or fines, for a limited time. See how to fix a wrong floor area and what changes in ENFIA.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-e9-correction') });
}

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

const GLANCE: readonly GlanceFact[] = [
  { k: 'How', v: 'an amended E9 return' },
  { k: `Years ${YEARS_RANGE}`, v: 'no interest or fines' },
  { k: 'That rule lasts until', v: `the end of the ${LAST_MONTH} month after MIDA starts` },
  { k: 'Outside that rule', v: `${WRONG} fine` },
];

const FAQ: EnFaq[] = [
  {
    q: 'Can I correct form E9 for past years without a fine?',
    a: `Yes, for the years ${YEARS_RANGE}. You can file the declaration with the correct details without each year’s tax, interest or fines, until ${UNTIL} (Article 17(6) of Law 5219/2025). If the property had never been declared, the tax is still charged. AADE announces the start date.`,
  },
  {
    q: 'What is the fine for correcting form E9?',
    a: `Outside the rule for ${YEARS_RANGE}, the fine is ${WRONG} for an inaccurate E9 (Tax Procedure Code, Article 54(4)) and ${LATE} for a late one (Article 53(1)(d)). A single fine applies to several years with the same changes. There is no fine for a late declaration that concerns a minor (Article 53(13)).`,
  },
  {
    q: 'How many years back can I correct form E9?',
    a: `Under the rule in Article 17(6), from ${E9_CORRECTIONS.fromYear} onwards. Outside it, the Tax Procedure Code allows an amended return until the tax authority’s right to issue a tax assessment expires. As a rule that is ${YEARS} years from the end of the year in which the declaration was due (Articles 23(3)(a) and 37(1)).`,
  },
  {
    q: 'Will I get back the ENFIA I overpaid?',
    a: `When the amended return results in less tax, the amount is refunded within ${REFUND_DAYS}\u00a0days of the new assessment being issued, unless the refund is selected for an audit. It is first set off against other amounts you owe (Tax Procedure Code, Article 42(1) and (2)(b)).`,
  },
  {
    q: 'My storage room is listed on form E9 as main space. How much extra do I pay?',
    a: `For an apartment ${EX.years}\u00a0years old with a zone price of ${f.feWhole(EX.price)} per m², declaring all ${AUX_ALL}\u00a0m² as main space instead of ${AUX.main}\u00a0m² main and ${AUX.aux}\u00a0m² auxiliary makes ENFIA ${f.fe(AUX_WRONG.annual)} instead of ${f.fe(AUX_RIGHT.annual)}: ${AUX_DIFF} extra every year. The law gives auxiliary space a coefficient of ${AUX_COEF} (Article 11 of Law 5219/2025). Before you correct it, check in the building permit and the deed of horizontal ownership that the space is auxiliary.`,
  },
  {
    q: 'I declared a smaller floor area than the actual one. What do I do?',
    a: 'You file an amended return with the actual floor area. The law says that when the actual floor area is larger than the one in the Cadastre, the title deed or the building permit, the actual one is declared (Article 2(5) of Law 5219/2025).',
  },
  {
    q: 'Does correcting form E9 legalize unauthorized construction?',
    a: 'No. The declaration is used only for tax purposes and cannot lead to the prosecution of the person who filed it (Article 2(10) of Law 5219/2025). Legalization under planning rules is a separate procedure.',
  },
  {
    q: 'What is form E9 and when is it first filed?',
    a: 'Form E9 is the declaration of property details to AADE, from which ENFIA is calculated. Our main guide to form E9 explains what it contains, who files it after a deed and what applies to an inheritance.',
  },
];

/** Νόμος και ΦΕΚ μιας πηγής στα αγγλικά, με τους αριθμούς της σταθεράς. */
const citeEn = (cite: string) => `${lawEn(cite)} (${gazetteEn(/\(([^)]*)\)/.exec(cite)?.[1] ?? '')})`;
const cited = (s: { cite: string; url: string }, url = s.url) =>
  <a href={url} {...EXT} hrefLang="el" className="lp-link" style={LINK}>{citeEn(s.cite)}</a>;

const QUICK = `Correct a mistake in form E9 with an amended return on myAADE. For ${YEARS_RANGE} there is no yearly tax, interest or fine until ${UNTIL} `
  + `(Article 17(6), Law 5219/2025), but never-declared property still owes the tax. Otherwise, an inaccurate E9 carries a ${WRONG} fine.`;

const SECTIONS: readonly EnSection[] = [
  {
    id: 'special-rule', over: `1. Years ${E9_CORRECTIONS.fromYear}–${E9_CORRECTIONS.toYear}`, title: 'Which E9 corrections carry no tax, interest or fines?',
    body: <>
      <p className="lg-p">{`For the years ${YEARS_RANGE}, anyone required to file form E9 can file the declaration with the correct details without being charged each year’s tax, the interest and the fines that result from it. The rule was made so that properties are shown correctly in MIDA, the Property Ownership and Management Register that AADE is setting up. It is Article 17(6) of the Property Tax Code, added by Article 51 of `}{cited(SOURCES.law5355)}.</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Until when.</strong>{` Until ${UNTIL}. The law gives no date: AADE announces the start. The Minister of National Economy and Finance can extend the deadline by decision.`}</li>
        <li><strong style={STRONG}>Property that was never declared.</strong>{` If no right in the property had been declared by ${IN_FORCE}, each year’s tax is charged. Interest and fines are not.`}</li>
        <li><strong style={STRONG}>Who is excluded.</strong>{' Credit institutions, credit servicers and, through them, credit purchasers, as well as persons connected with them.'}</li>
        <li><strong style={STRONG}>Procedure.</strong>{' The terms and the procedure are set by a decision of the Governor of AADE.'}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>{`Outside this rule, the general rules in the next sections apply: a ${WRONG} fine for an inaccurate E9, and corrections until the limitation period ends.`}</p>
    </>,
  },
  {
    id: 'when', over: '2. When', title: 'When does form E9 need correcting?',
    body: <>
      <p className="lg-p">Form E9 needs correcting when it does not show the property as it really is. The law says where that is established: in the final entry at the Cadastre office (the state’s register of land and property rights) or, if there is none, in the title deed. When the actual floor area is larger than the one in the Cadastre, the deed or the building permit, or when the use has changed, you declare the actual floor area and the actual use (Article 2(5) of Law 5219/2025).</p>
      <p className="lg-p">The most common mistakes:</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Floor area.</strong> The m² of main or auxiliary spaces do not match the deed or reality.</li>
        <li><strong style={STRONG}>Floor and year of construction.</strong> They change the coefficient used to calculate ENFIA.</li>
        <li><strong style={STRONG}>Type of right and share.</strong> Full or bare ownership, usufruct (the right to use the property and take its income) and your co-ownership share.</li>
        <li><strong style={STRONG}>A property missing or listed by mistake.</strong> One you acquired and did not declare, or one you have transferred that still appears.</li>
        <li><strong style={STRONG}>Incomplete description.</strong> A property whose description has such serious gaps that the tax can’t be calculated is treated as not declared (Article 14(2)).</li>
      </ul>
    </>,
  },
  {
    id: 'how', over: '3. Amended return', title: 'How do you correct form E9 with an amended return?',
    body: <>
      <p className="lg-p">You correct the mistake with an amended return in the E9 application on myAADE, the online portal of AADE, the Greek tax authority. You sign in with your Taxisnet codes. The Tax Procedure Code, which also covers ENFIA, says that anyone who finds an error or omission in a return they filed must file an amended one (Articles 2 and 23(1)).</p>
      <p className="lg-p">How errors are put right, and with which forms and documents, is set by a decision of the Governor of AADE (Articles 2(7) and 14(4) of Law 5219/2025). Before you start, have the deed or the Cadastre entry in front of you and, for floor area or floor level, the building permit or the plans. If the correction covers many years or large amounts, speak to an accountant.</p>
      <p className="lg-p">{`Outside the rule for ${YEARS_RANGE}, an inaccurate E9 carries a ${WRONG} fine and a late one ${LATE}. When the same mistake runs through several years and a declaration is filed for each of them with the same changes, a single fine applies (Tax Procedure Code, Articles 53(1)(d) and 54(4)). There is no fine for a late declaration that concerns a minor (Article 53(13)).`}</p>
    </>,
  },
  {
    id: 'deadline', over: '4. Deadline', title: 'What is the deadline, and how many years back can you go?',
    body: <>
      <p className="lg-p">{`The law separates two cases. A change, such as a purchase, a sale or an inheritance, is declared by ${BY} of the following year, that day included (Article 2(8) of Law 5219/2025). For a mistake in a declaration already filed, the Tax Procedure Code gives no date: the obligation exists from the moment you find it (Article 23(1)).`}</p>
      <p className="lg-p">{`The time limit is the limitation period. You can file an amended return until the tax authority’s right to issue a tax assessment expires. As a rule that is ${YEARS} years from the end of the year in which the declaration was due (Articles 23(3)(a) and 37(1)). In some cases the law extends the period (Article 37(2)). The rule in section 1 reaches further back, to ${E9_CORRECTIONS.fromYear}, for as long as it applies.`}</p>
      <p className="lg-p"><strong style={STRONG}>Example.</strong>{` A change on ${longDateEn(EX_CHANGE)} is declared by ${longDateEn(EX_DUE)}, because ${BY} falls on a Sunday. Under the ${YEARS}-year rule, that declaration can be amended until ${longDateEn(EX_LIMIT)}.`}</p>
    </>,
  },
  {
    id: 'floor-area', over: '5. Floor area', title: 'What happens if the floor area on form E9 is wrong?',
    body: <>
      <p className="lg-p">The main ENFIA tax on a building is proportional to its floor area. Every extra m² you declare is charged every year, and every missing m² leaves tax unpaid.</p>
      <p className="lg-p"><strong style={STRONG}>Example.</strong>{` An apartment of ${EX.real}\u00a0m² on the ${EX.floor} floor, ${EX.years}\u00a0years old, facing one street, with a zone price (the state’s reference price) of ${f.feWhole(EX.price)} per m², is declared on form E9 as ${EX.declared}\u00a0m².`}</p>
      <GuideTable
        min="280px"
        caption="ENFIA before and after correcting the floor area"
        head={['On form E9', 'ENFIA per year']}
        rows={[
          [`Declared: ${EX.declared}\u00a0m²`, f.fe(EX_WRONG.annual)],
          [`Actual: ${EX.real}\u00a0m²`, f.fe(EX_RIGHT.annual)],
          ['Difference every year', f.fe(EX_WRONG.annual - EX_RIGHT.annual)],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}>{`These are estimates for an owner with no other property, with the automatic reduction set by law and no other discount. The reduction grows as the value falls: here it is ${f.fpRate(EX_WRONG.reductionPct)} at ${EX.declared}\u00a0m² and ${f.fpRate(EX_RIGHT.reductionPct)} at ${EX.real}\u00a0m². They come from the same calculation as the `}<Link href="/en/enfia-calculator" className="lp-link" style={LINK}>ENFIA calculator</Link>.</p>
      <p className="lg-p"><strong style={STRONG}>Storage room listed as main space.</strong>{` In the same building, an apartment with ${AUX.main}\u00a0m² of main and ${AUX.aux}\u00a0m² of auxiliary space pays ${f.fe(AUX_RIGHT.annual)} a year. If form E9 lists all ${AUX_ALL}\u00a0m² as main space, it pays ${f.fe(AUX_WRONG.annual)}, which is ${AUX_DIFF} more. The reason is that auxiliary space has a coefficient of ${AUX_COEF} in the main tax (Article 11 of Law 5219/2025).`}</p>
      <p className="lg-p">The building’s papers, meaning the building permit and the deed of horizontal ownership, show which space is main and which is auxiliary. Check them first: if they say main space, changing the column on form E9 is not enough. Tax is refunded only after an amended return and within the limitation period.</p>
      <p className="lg-p">{`If the declared floor area is smaller than the actual one, the correction increases the tax. For ${YEARS_RANGE}, each year’s tax, interest and fines are not charged while the rule in section 1 applies. Outside that rule, an inaccurate declaration carries a ${WRONG} fine (Tax Procedure Code, Article 54(4)).`}</p>
      <p className="lg-p"><strong style={STRONG}>Less floor area than the deed.</strong>{' When a building is in fact smaller than the Cadastre, the deed or the permit says, you declare the smaller floor area only if the Electronic Building Identity proves it. That is the building’s digital file, set up by an engineer. The rule applies to E9 returns and ENFIA from 2027. Earlier declarations are not treated as inaccurate for this reason (Article 128 of Law 5313/2026).'}</p>
    </>,
  },
  {
    id: 'enfia', over: '6. ENFIA', title: 'How does the correction affect ENFIA?',
    body: <>
      <p className="lg-p">ENFIA is assessed from the E9 declarations. For each new year AADE takes the previous year’s details, with any changes declared since (Article 14(2) and (3)(a) of Law 5219/2025). That is why a mistake left uncorrected is repeated in every assessment.</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>If the tax goes down.</strong>{` A new assessment is issued after the amended return. The tax you overpaid is set off against other amounts you owe, and the rest is refunded within ${REFUND_DAYS}\u00a0days of the assessment being issued, unless the refund is selected for an audit (Tax Procedure Code, Article 42(1) and (2)(b)).`}</li>
        <li><strong style={STRONG}>If the tax goes up.</strong>{` The difference is charged in the new assessment. The Tax Procedure Code has a special rule on when interest and fines start to run for a late or inaccurate E9 (Article 61). For ${YEARS_RANGE}, the rule in section 1 applies.`}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The guide <Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>How ENFIA is calculated</Link> shows what each detail on form E9 counts for in the tax. The guide <Link href={PAY_GUIDE} className="lp-link" style={LINK}>ENFIA payment and installments</Link> shows when each installment is due.</p>
    </>,
  },
  {
    id: 'transfer', over: '7. Selling', title: 'Why correct form E9 before a sale or a parental gift?',
    body: <>
      <p className="lg-p">Before the transfer, donation or parental gift tax return is filed, the person transferring the property updates its details in AADE’s property register. The same applies before an inheritance tax return (Article 2(11) of Law 5219/2025).</p>
      <p className="lg-p">The deed also needs an ENFIA certificate. For a sale, the certificate confirms that the property is included in the ENFIA declaration for the previous five years (Tax Procedure Code, Article 60(1)(a)). A mistake in form E9 that comes to light at that point can delay the deed. How the certificate is issued and who finalizes it is explained in the guide <Link href="/en/guides/enfia-certificate-finalization" className="lp-link" style={LINK}>Finalizing the ENFIA certificate</Link>.</p>
    </>,
  },
  {
    id: 'properwise', over: `8. In ${PRODUCT_NAME}`, title: `How do you find a mistake in form E9 with ${PRODUCT_NAME}?`,
    body: <>
      <p className="lg-p">{`Download the certificate of declared property (“Vevaiosi dilotheisas periousiakis katastasis”) from myAADE as a PDF and upload it to ${PRODUCT_NAME}. The PDF is read in your browser and does not leave your device. Each property gets its own record with its ATAK (property ID number), address, floor area and year, so you can compare them with your deed. Anything that can’t be read with certainty is left blank for you to check.`}</p>
      <p className="lg-p"><Link href={withSignupEntry('/en/signup', 'guide')} className="lp-link po-tap" style={LINK}>Sign up and import your E9</Link>. The correction itself is made only in AADE’s application. Nothing is filed on your behalf and you are not asked for your Taxisnet codes.</p>
    </>,
  },
];

const SOURCE_LINES = [
  <>{`E9 corrections for ${YEARS_RANGE} without each year’s tax, interest or fines: Article 17(6) of the Property Tax Code, added by Article 51 of `}{cited(SOURCES.law5355)}{', p. 8926.'}</>,
  <>{'The property as it really is (Article 2(5)), AADE’s decision on putting errors right (paragraph 7), the deadline for a change (paragraph 8), the use of the declaration for tax only (paragraph 10) and updating before a transfer (paragraph 11): Property Tax Code, '}{cited(SOURCES.kfp, kfpPage(3214))}{', pp. 3214–3215. Paragraphs 5 and 8 as written by Article 128 of '}{cited(SOURCES.law5313)}{', pp. 4495–4496.'}</>,
  <>{'Assessing ENFIA from the E9 declarations, and properties with serious gaps in their description (Article 14(2) to (4)): '}{cited(SOURCES.kfp, kfpPage(3237))}{', pp. 3237–3238.'}</>,
  <>{`Coefficient of ${AUX_COEF} for auxiliary space in the main tax (Article 11): `}{cited(SOURCES.kfp, kfpPage(3231))}{', p. 3231.'}</>,
  <>{'Amended return (Article 23), limitation period (Article 37), tax refund (Article 42), fines for a late or inaccurate E9 (Articles 53(1)(d) and 54(4)), ENFIA certificate (Article 60) and when interest and fines are charged (Article 61): Tax Procedure Code, '}{cited(SOURCES.kfd)}{'.'}</>,
  <>{'No fine for a late declaration that concerns a minor: Article 53(13) of the Tax Procedure Code, added by '}{cited(SOURCES.law5301)}{', p. 3035.'}</>,
  'This guide does not describe the screens of the E9 application. The correction procedure is set by a decision of the Governor of AADE (Articles 2(7), 14(4) and 17(6) of Law 5219/2025).',
  `The ENFIA example is an estimate from the ${PRODUCT_NAME} calculation. The amount due is the one on AADE’s assessment.`,
];

export default function Page() {
  return (
    <GuideShellEn share="en-guide-e9-correction" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Amended Greek declaration of property details, form E9 (Articles 2 and 17(6) of Law 5219/2025, Articles 23 and 54 of Law 5104/2024)"
      intro={<p className="lg-p">{`This guide covers only corrections to form E9, the declaration from which Greece’s annual property tax, ENFIA, is calculated: the rule for ${YEARS_RANGE}, when a correction is needed, how it is made, how many years back it can go, what applies to a wrong floor area and what changes in ENFIA. What form E9 is and when it is filed is explained in the guide `}<Link href={E9_GUIDE} className="lp-link" style={LINK}>Form E9: Greece’s property register for tax</Link>.</p>}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      faq={FAQ} faqTitle="What people ask about correcting form E9"
      cta={{ title: 'ENFIA with the right floor area', href: '/en/enfia-calculator', action: 'Calculate ENFIA',
        body: 'Enter the actual floor area, the zone price, the floor and the building age to see how much ENFIA the property should carry before and after the correction.' }} />
  );
}
