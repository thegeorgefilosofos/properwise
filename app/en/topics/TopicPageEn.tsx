// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΟΜΒΟΣ ΘΕΜΑΤΟΣ ΣΤΑ ΑΓΓΛΙΚΑ: /en/topics/<θέμα>
// ─────────────────────────────────────────────────────────────────────────
// Η ίδια σελίδα με το app/thema/HubPage.tsx: ίδια σειρά, ίδια κομμάτια
// (app/thema/parts.tsx), ίδιες ερωτήσεις. Μέλη, κανόνες και ημερομηνία από τον
// ελληνικό κατάλογο (app/thema/hubs.ts), αριθμοί από τις ίδιες σταθερές και
// συναρτήσεις. Εδώ μόνο οι λέξεις. Μέλος χωρίς αγγλική σελίδα σταματά το χτίσιμο.
//
// ΟΙ ΟΡΑΤΕΣ ΕΡΩΤΗΣΕΙΣ ΕΙΝΑΙ ΚΑΙ ΤΟΥ ΣΧΗΜΑΤΟΣ (`FAQPage`), όπως στα ελληνικά.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { ReactNode } from 'react';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import {
  RENTAL_TAX_BRACKETS_2026, rentalIncomeTax, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT,
  CLIMATE_LEVY_FROM_2025, STR_INDIVIDUAL_MAX_PROPERTIES,
} from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { taxLimitAsOf, type TaxLimitGroup } from '@/lib/facts/taxLimits';
import { ENFIA_WEALTH_REDUCTION } from '@/lib/billing/enfia';
import { greekPropertyTaxObligations, lastWorkingDayOfMonth } from '@/lib/tax/greekTaxCalendar';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import { CLIMATE_LEVY_AREA_SQM } from '@/lib/billing/climateLevyCategories';
import { ATHENS_STR_FREEZE as ATHENS } from '@/lib/market/greekMarket';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import { PROTHESMIES_PATH, upcomingMonths } from '@/lib/seo/prothesmies';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { organizationNode, ORG_REF, WEBSITE_ID } from '@/lib/seo/organization';
import { REBATE } from '@/lib/guides/rentRebate';
import { CIVIL_LEASE } from '@/lib/guides/leaseCivil';
import { LEASE_RETURN, BED_LETTING } from '@/lib/guides/leaseReturn';
import { VACANT_TERMS } from '@/lib/accounting/updates2026';
import { RENT_INDEX, RENT_INDEX_LATEST } from '@/lib/market/cpi';
import { enPathFor } from '@/lib/i18n/paths';
import { longDateEn, monthNameEn, monthYearEn } from '@/lib/i18n/en/dates';
import { countEn } from '@/lib/i18n/en/guides/cite';
import { enGuides } from '@/lib/i18n/en/guides';
import { STR_FINE_SHORT_EN, STR_FREEZE_SOLD_EN, STR_FREEZE_WHERE_EN, STR_ZONE_FINE_EN } from '@/lib/i18n/en/guides/strRules';
import { enTools } from '@/lib/i18n/en/tools';
import { topicEn } from '@/lib/i18n/en/topics';
import { rulesMetaEn } from '@/lib/i18n/en/rules';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../../PublicChrome';
import { HubLink } from '../../HubParts';
import { GuideNext, GuideQuickAnswer } from '../../odigos/GuideParts';
import { LateRebateNote } from '../../odigos/epistrofi-enoikiou/LateRebateNote';
import { RuleList } from '../../thema/RuleList';
import { Crumbs, Section, Byline, TwoCol, FactCard, LinkBox, CardGrid, FaqGrid, Fold, type CardItem, type Fact, type FaqItem } from '../../thema/parts';
import { ruleRows } from '../../thema/rules';
import { hubUpdated } from '../../thema/hubDates';
import { hubPath, HUBS, METHOD_PATH, TENANTS_SLUG, hubBySlug, type TopicHub } from '../../thema/hubs';
import { Month } from '../tax-deadlines/shell';
import { HubTable } from '../../thema/HubTable';
import { enfiaFlat, FLAT } from '../../ypologismos-enfia/seo';

const f = fmtFor('en');
const HOME = ['/en', 'Home', 'Breadcrumb'] as const;

/** Η αγγλική διαδρομή μιας σελίδας· χωρίς ζεύγος σταματά το χτίσιμο. */
const en = (el: string): string => {
  const p = enPathFor(el);
  if (!p) throw new Error(`${el}: no English page (lib/i18n/paths.ts)`);
  return p;
};
const METHOD = en(METHOD_PATH);
const METHOD_NAME = 'How we calculate';

// ── ΟΙ ΑΡΙΘΜΟΙ ΤΩΝ ΚΕΙΜΕΝΩΝ, ΑΠΟ ΤΗ ΜΗΧΑΝΗ (ίδιοι με το HubPage.tsx) ─────────────────
const DEDUCTION = f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const BANK_FROM = `1 ${monthNameEn(FIRST_MONTH_BANK_RECEIPT)} ${FIRST_YEAR_BANK_RECEIPT}`;
const BRACKETS = RENTAL_TAX_BRACKETS_2026;

/** «15% up to €12,000, 25% up to €24,000, … and 45% above €36,000». */
const RENT_SCALE = (() => {
  const parts = BRACKETS.map(b => (b.to === Infinity ? `${f.fpRate(b.rate * 100)} above ${f.feWhole(b.from)}` : `${f.fpRate(b.rate * 100)} up to ${f.feWhole(b.to)}`));
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
})();
const RENT_MONTHLY = 650;
const RENT_EX = (() => {
  const gross = RENT_MONTHLY * 12;
  const taxable = gross * (1 - PRESUMPTIVE_DEDUCTION_RATE);
  return { gross, taxable, tax: rentalIncomeTax(taxable, BRACKETS), firstOnly: taxable <= BRACKETS[0].to };
})();

const ENFIA_YEAR = 2026;
const WEALTH_MAX = f.fpRate(ENFIA_WEALTH_REDUCTION[0].pct);
const WEALTH_LAST = ENFIA_WEALTH_REDUCTION.filter(r => r.pct > 0).at(-1)!;
const ENDS = (() => {
  const obl = greekPropertyTaxObligations(ENFIA_YEAR, 'owner');
  const first = obl.find(o => o.kind === 'enfia-first')!, last = obl.find(o => o.kind === 'enfia-last')!;
  return { first: first.date, last: last.date, issued: first.confidence === 'statutory' && last.confidence === 'statutory' };
})();
const ENFIA_RULE = `up to ${ENFIA_INSTALMENTS} monthly installments, the last one no later than ${monthNameEn(Number(ENDS.last.slice(5, 7)))} of the following year. `
  + `Each installment must be at least ${f.feWhole(ENFIA_MIN_INSTALMENT)}, so a small amount means fewer installments.`;
/** Όπως το `enfiaInstalmentDates`: πριν από την έκδοση ο κανόνας, μετά οι ημερομηνίες. */
const ENFIA_DATES = ENDS.issued
  ? `The assessment notice states the exact dates. For ${ENFIA_YEAR} they run from ${longDateEn(ENDS.first)} to ${longDateEn(ENDS.last)}.`
  : `The dates for ${ENFIA_YEAR} have not been announced yet. If the notices are issued by 15 March, the first installment is due on ${longDateEn(ENDS.first)}. `
    + `If they are issued later, it is due on ${longDateEn(lastWorkingDayOfMonth(ENFIA_YEAR, 3))} and there are up to ${ENFIA_INSTALMENTS - 1} installments. The last one is due on ${longDateEn(ENDS.last)} in either case.`;

const eur = (n: number) => (Number.isInteger(n) ? f.feWhole(n) : f.fe(n));
const LEVY = CLIMATE_LEVY_FROM_2025;
const LEVY_MIN = Math.min(LEVY.small.low, LEVY.large.low);
const LEVY_MAX = Math.max(LEVY.small.high, LEVY.large.high);
const SQM = CLIMATE_LEVY_AREA_SQM;
const STR_MAX = `up to ${countEn(STR_INDIVIDUAL_MAX_PROPERTIES)} properties`;
const STR_BUSINESS = `${countEn(STR_INDIVIDUAL_MAX_PROPERTIES + 1)} or more`;

/** 1/12 → «one twelfth», από το ίδιο το μερίδιο. */
const REBATE_SHARE = (() => { const n = Math.round(REBATE.share * 12); return `${countEn(n)} ${n === 1 ? 'twelfth' : 'twelfths'}`; })();
const REBATE_CAP = f.feWhole(REBATE.cap);
const REBATE_PER_CHILD = f.feWhole(REBATE.capPerChild);
const REBATE_PAID = monthNameEn(REBATE.paidByMonth);
const REBATE_DECL_BY = `${REBATE.leaseDeclBy.day} ${monthNameEn(REBATE.leaseDeclBy.month)}`;
const CPI_NOW = f.fpRate(RENT_INDEX[RENT_INDEX_LATEST]);
const CPI_MONTH = monthYearEn(RENT_INDEX_LATEST);

const TAP_LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const P_STYLE = { fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, maxWidth: 720, textWrap: 'pretty' } as const;
const METHOD_LINE = <>The <HubLink href={METHOD}>methodology page</HubLink> says where each number comes from.</>;

// ── ΤΟ ΚΕΙΜΕΝΟ ΚΑΘΕ ΚΟΜΒΟΥ (ίδια πεδία με το `HubCopy`) ────────────────────────────
interface TopicBody {
  answer: string; lede: ReactNode; facts: Fact[]; scale?: Fact[]; factsNote?: string; faq: FaqItem[];
  deadlines?: true; limits: TaxLimitGroup; extra?: { id: string; over: string; title: string; body: ReactNode };
}

const COPY: Record<string, TopicBody> = {
  'forologia-enoikion': {
    answer: `Rent is taxed separately from salary, on its own brackets: ${RENT_SCALE}. A standard deduction of ${DEDUCTION} comes off first. `
      + `For a home, it requires the rent to be paid through a bank from ${BANK_FROM}. Rent of ${f.feWhole(RENT_MONTHLY)} a month means tax of ${f.fe(RENT_EX.tax)} a year.`,
    lede: <>
      This page brings together the rule, the bank condition, form E2, the tax credit for renovation and the cap on commercial rent
      increases. Each guide explains with examples in euros and each calculator gives the amount for your own figures. {METHOD_LINE}
    </>,
    limits: 'rent',
    scale: BRACKETS.map(b => ({ k: b.to === Infinity ? `above ${f.feWhole(b.from)}` : `up to ${f.feWhole(b.to)}`, v: f.fpRate(b.rate * 100) })),
    facts: [
      { k: 'Standard deduction', v: DEDUCTION },
      { k: 'Bank payment required from', v: BANK_FROM },
      { k: `Tax on ${f.feWhole(RENT_MONTHLY)} a month`, v: f.fe(RENT_EX.tax) },
    ],
    faq: [
      {
        q: 'What tax rates apply to rent in Greece in 2026?',
        a: `Rent has its own brackets, separate from salaries and pensions: ${RENT_SCALE}. They apply to taxable income, which is the gross rent after the ${DEDUCTION} standard deduction.`,
        link: { href: en('/odigos/forologia-enoikion-2026'), label: 'The rental income tax guide' },
      },
      {
        q: 'What changes if the rent is paid in cash?',
        a: `For a home, from ${BANK_FROM} the ${DEDUCTION} standard deduction applies only when the rent goes into the landlord’s bank account. With cash, the whole gross rent is taxed and the tenant loses state support for the rent.`,
        link: { href: en('/odigos/enoikio-meso-trapezas'), label: 'The guide to paying rent through a bank' },
      },
      {
        q: 'Which form is rent declared on?',
        a: 'On form E2, with one line for each property. It is filed together with form E1, the income tax return. The totals of form E2 carry over to codes on form E1.',
        link: { href: en('/symplirosi-e2'), label: 'What goes in each column of form E2' },
      },
      {
        q: 'When is rent not taxed?',
        a: `When you let a home of up to ${VACANT_TERMS.maxSqm} m² long-term and it had been vacant for ${countEn(VACANT_TERMS.vacantYears)} years or let short-term. The exemption lasts ${VACANT_TERMS.months} months and has other conditions too.`,
        link: { href: `${en('/odigos/forologia-enoikion-2026')}#exemption`, label: 'All the conditions of the exemption' },
      },
      {
        q: 'My tenant is not paying. What do I do?',
        a: `Have a written demand for payment served by a court bailiff. If ${LEASE_RETURN.arrearsNoticeDays} days pass without payment, your lawyer applies for an eviction order. `
          + `It is enforced at the earliest ${LEASE_RETURN.arrearsEnforceDays} days after it is served (Articles 637 and 640 of the Code of Civil Procedure). `
          + 'For the unpaid rent not to be taxed, the order must have been issued by the deadline for the tax return.',
        link: { href: en('/odigos/o-enoikiastis-den-plironei'), label: 'What to do, step by step' },
      },
      {
        q: 'The lease has ended and the tenant is not leaving. What do I do?',
        a: `You apply for an eviction order. A formal notice is needed at least ${countEn(LEASE_RETURN.expiryNoticeMonths)} months before the lease ends. If the lease already runs for an indefinite term, `
          + `the notice comes ${countEn(LEASE_RETURN.expiryNoticeMonths)} months before the application. The order is enforced at the earliest ${countEn(LEASE_RETURN.expiryEnforceMonths)} months after it is served (Articles 637 and 640 of the Code of Civil Procedure).`,
      },
      {
        q: `How much tax do I pay on rent of ${f.feWhole(RENT_MONTHLY)} a month?`,
        a: `The gross rent is ${f.fe(RENT_EX.gross)} a year. After the ${DEDUCTION} standard deduction, taxable income is ${f.fe(RENT_EX.taxable)} and the tax is ${f.fe(RENT_EX.tax)}`
          + (RENT_EX.firstOnly ? `, all of it at ${f.fpRate(BRACKETS[0].rate * 100)}.` : '.'),
        link: { href: en('/ypologismos-forou-enoikion'), label: 'Calculate the tax on your rent' },
      },
    ],
  },
  enfia: {
    answer: 'ENFIA is Greece’s annual tax on owning property. It is owed for as long as the property is yours, whether it is let or empty. '
      + 'The main tax comes from the floor area, the base tax of the zone and the coefficients for age and floor. '
      + `It is reduced automatically by up to ${WEALTH_MAX}, depending on the total value of your property. `
      + `You pay it in one go or in up to ${ENFIA_INSTALMENTS} monthly installments of at least ${f.feWhole(ENFIA_MIN_INSTALMENT)} each.`,
    lede: <>
      This page brings together the ENFIA formula, its installments and certificate, and the owner’s deadlines through the year. {ENFIA_DATES}{' '}
      All the dates, month by month, are on the <HubLink href={en(PROTHESMIES_PATH)}>tax deadlines</HubLink> page. {METHOD_LINE}
    </>,
    deadlines: true,
    limits: 'enfia',
    facts: [
      { k: 'Installments', v: `up to ${ENFIA_INSTALMENTS}` },
      { k: 'Smallest installment', v: f.feWhole(ENFIA_MIN_INSTALMENT) },
      { k: `First installment ${ENFIA_YEAR}`, v: f.date(ENDS.first) },
      { k: 'Last installment', v: f.date(ENDS.last) },
      { k: 'Reduction of the main tax', v: `up to ${WEALTH_MAX}` },
      { k: 'For property worth up to', v: f.feWhole(WEALTH_LAST.limit) },
    ],
    factsNote: ENDS.issued ? undefined : 'Expected dates. The assessment notice states the exact ones.',
    faq: [
      {
        q: 'How is ENFIA calculated?',
        a: `For each building: floor area × base tax of the zone × age coefficient × floor coefficient. The main tax is then reduced automatically by up to ${WEALTH_MAX}, when the total value of your property is no more than `
          + `${f.feWhole(WEALTH_LAST.limit)}. Any exemptions that apply are taken off as well.`,
        link: { href: en('/odigos/pos-ypologizetai-o-enfia'), label: 'The guide to how ENFIA is calculated' },
      },
      {
        q: 'How much is ENFIA on an 80 m² apartment?',
        a: `About ${f.fe(enfiaFlat(80, 1_200, ENFIA_YEAR))} for ${ENFIA_YEAR}, with a zone price of ${f.feWhole(1_200)} per m², on the second floor, ${FLAT.years} years old and with no other property. `
          + `With a zone price of ${f.feWhole(3_000)} the same apartment pays ${f.fe(enfiaFlat(80, 3_000, ENFIA_YEAR))}.`,
        link: { href: en('/ypologismos-enfia'), label: 'Work it out for your property' },
      },
      {
        q: `In how many installments is ENFIA ${ENFIA_YEAR} paid?`,
        a: `In one go or in ${ENFIA_RULE} ${ENFIA_DATES}`,
        link: { href: en('/odigos/enfia-2026-pliromi-doseis-pistopoiitiko'), label: 'The guide to payment, installments and the certificate' },
      },
      {
        q: 'How do I get an ENFIA certificate?',
        a: `Online and at no cost from ${AADE_DESTINATIONS.enfia.portal}, with the ATAK, the number of the property on form E9. You do not need to have paid overdue ENFIA to get it for a sale. For a parental gift or a donation, no ENFIA may be overdue on the property you give (Article 60(1) of Law 5104/2024).`,
        link: { href: en('/odigos/enfia-2026-pliromi-doseis-pistopoiitiko'), label: 'The steps on myAADE' },
      },
      {
        q: 'What other deadlines does an owner have?',
        a: 'Form E9 for every change in what you own, the income tax return with form E2, the declaration of each lease to AADE, the tax authority, and the monthly returns of a short-term rental. '
          + 'The tax calendar lists them with the date, who has to act and the official source.',
        link: { href: en('/odigos/forologikes-prothesmies-idioktiton'), label: 'The property tax calendar for owners' },
      },
    ],
  },
  'vraxyxronia-misthosi': {
    answer: 'A short-term rental in Greece needs an AMA, a number from the registry kept by AADE, the tax authority. It must appear in every listing. '
      + `The guest pays a resilience fee per night, from ${eur(LEVY_MIN)} to ${eur(LEVY_MAX)} depending on the season and the property. `
      + `The income is taxed on the rental brackets with ${STR_MAX} and no services. With ${STR_BUSINESS} it becomes business income.`,
    lede: <>
      This page brings together the registration and the areas where it is frozen, the requirements for the property, the resilience
      fee with its two seasons and income tax. To choose between short-term and long-term, the calculator puts them side by side with
      real amounts. {METHOD_LINE}
    </>,
    limits: 'short',
    facts: [
      { k: 'Rental brackets with', v: STR_MAX },
      { k: 'Standard deduction', v: DEDUCTION },
      { k: 'First registration, central Athens', v: `not until ${f.date(ATHENS.to)}` },
    ],
    scale: [
      { k: `Fee per night, apartment or detached house up to ${SQM} m²`, v: `${eur(LEVY.small.low)} or ${eur(LEVY.small.high)}` },
      { k: `Fee per night, detached house over ${SQM} m²`, v: `${eur(LEVY.large.low)} or ${eur(LEVY.large.high)}` },
    ],
    faq: [
      {
        q: 'Do I need an AMA to rent on Airbnb?',
        a: `Yes. Every short-term rental is registered with AADE and its number (AMA) appears in every listing. ${STR_FREEZE_WHERE_EN} ${STR_FREEZE_SOLD_EN}`,
        link: { href: en('/odigos/vraxyxronia-ama-prodiagrafes-2026'), label: 'The guide to the AMA and the requirements' },
      },
      {
        q: 'What is the fine for a short-term rental without an AMA?',
        a: `The fine is ${STR_FINE_SHORT_EN}. In the zones of the freeze it is higher: ${STR_ZONE_FINE_EN}`,
        link: { href: en('/odigos/vraxyxronia-ama-prodiagrafes-2026'), label: 'All the fines for short-term rentals' },
      },
      {
        q: 'How is short-term rental income taxed?',
        a: `With no services and ${STR_MAX}, on the rental brackets (${RENT_SCALE}) after the ${DEDUCTION} standard deduction. With ${STR_BUSINESS} properties it is business income. The resilience fee is not income tax and is counted separately.`,
        link: { href: en('/odigos/airbnb-takk-2026'), label: 'How Airbnb income is taxed' },
      },
      {
        q: 'Short-term or long-term: which leaves you more?',
        a: 'It depends on occupancy, the price per night, the platform fee and cleaning costs. The calculator puts the two side by side, with tax and the resilience fee, using real amounts.',
        link: { href: en('/vraxyxronia-i-makroxronia'), label: 'Compare short-term and long-term rental' },
      },
    ],
  },
  [TENANTS_SLUG]: {
    answer: 'Rent for a home goes up as the lease says, by a fixed rate or by the consumer price index (CPI) of ELSTAT, the statistics office. '
      + `For an increase in ${CPI_MONTH} the index is ${CPI_NOW}. There is no general cap for homes. `
      + `The rent rebate is ${REBATE_SHARE} of the year’s rent on a main home, up to ${REBATE_CAP} plus ${REBATE_PER_CHILD} per child. It is paid without an application by the end of ${REBATE_PAID}.`,
    lede: <>
      This page brings together what PROPERWISE has for anyone who rents a home: the rent increase calculator, the comparison of
      electricity tariffs and the guides to the handover report, the rent receipt, the rent rebate, rent through a bank and the Local
      Development Charge. Everything works without signing up. {METHOD_LINE}
    </>,
    limits: 'rent',
    facts: [
      { k: `CPI for an increase in ${CPI_MONTH}`, v: CPI_NOW },
      { k: 'Rent rebate up to', v: REBATE_CAP },
      { k: 'Extra per child', v: REBATE_PER_CHILD },
      { k: 'Rebate paid', v: `by the end of ${REBATE_PAID}` },
    ],
    extra: {
      id: 'tenant-page', over: 'With a link from your landlord', title: 'What you see on the tenant portal',
      body: <>
        <p style={P_STYLE}>
          A PROPERWISE account is for owners and accounting firms today. As a tenant you do not need one. When your landlord uses the
          app, they send you a link and the portal opens with the code they give you.
        </p>
        <ul className="th-list">
          <li>What you owe each month and its status, with a way to say that you paid.</li>
          <li>The payment details: the name on the account and the IBAN, ready to copy.</li>
          <li>The lease details: the rent, the start, the end and the deposit.</li>
          <li>Repair requests with a description and photos, and how each one is going.</li>
          <li>Your payment history and the documents your landlord has shared.</li>
        </ul>
        <p style={P_STYLE}>
          If your landlord does not use PROPERWISE, the calculators and guides on this page work just the same, without signing up.
        </p>
      </>,
    },
    faq: [
      {
        q: 'How much can the rent for a home go up?',
        a: `As much as the lease says: a fixed rate or the CPI of ELSTAT, which is ${CPI_NOW} for an increase in ${CPI_MONTH}. There is no general cap for homes. The calculator shows the new rent for each year of the lease.`,
        link: { href: en('/anaprosarmogi-enoikiou'), label: 'Calculate the rent increase' },
      },
      {
        q: 'Do I have to apply for the rent rebate?',
        a: 'No. It is worked out without an application from the tenant’s income tax return and paid into the account declared to AADE, the tax authority. '
          + `It is ${REBATE_SHARE} of the year’s rent on a main home, up to ${REBATE_CAP} plus ${REBATE_PER_CHILD} per child.`,
        link: { href: en('/odigos/epistrofi-enoikiou'), label: 'The rent rebate guide' },
      },
      {
        q: 'What happens if the landlord did not declare the lease?',
        a: `As a rule, no rebate is paid. The lease declaration must have been filed, even if late, by ${REBATE_DECL_BY} of the year of payment, and its number must be on the tenant’s income tax return.`,
        link: { href: en('/odigos/epistrofi-enoikiou'), label: 'What the rebate needs from the lease declaration' },
      },
      {
        q: 'Do I lose the rebate if I pay the rent in cash?',
        a: `From ${BANK_FROM}, yes. A tenant who does not pay into the landlord’s bank account loses all state support for that lease (Article 210(3) of Law 5222/2025).`,
        link: { href: en('/odigos/enoikio-meso-trapezas'), label: 'The guide to paying rent through a bank' },
      },
      {
        q: 'How long does a residential lease last?',
        a: `At least ${countEn(CIVIL_LEASE.residentialMinYears)} years, even if the lease says less or sets no term. A shorter term can only be agreed in a notarial deed, at least ${countEn(CIVIL_LEASE.shortenAfterMonths)} months after the lease starts (Article 2 of Law 1703/1987).`,
      },
      {
        q: 'I am late with the rent. Can I be evicted?',
        a: 'The landlord can start the process. For a lease of one year or more, termination needs at least one month’s notice. If you pay the rent and the costs of the notice within that time, the termination has no effect (Article 597 of the Civil Code). '
          + `The landlord can also apply for an eviction order, ${LEASE_RETURN.arrearsNoticeDays} days after a demand served by a court bailiff. If you pay within those days, no order is issued, unless you are repeatedly late (Article 637 of the Code of Civil Procedure).`,
      },
      {
        q: 'My lease has ended. When do I have to leave?',
        a: `To apply for an eviction order, the landlord must send you a formal notice at least ${countEn(LEASE_RETURN.expiryNoticeMonths)} months before the lease ends. The order is enforced at the earliest ${countEn(LEASE_RETURN.expiryEnforceMonths)} months after it is served. `
          + `You have ${LEASE_RETURN.objectionWorkingDays} working days to file an objection (Articles 637 and 640 of the Code of Civil Procedure). Talk to a lawyer as soon as you receive the notice.`,
      },
      {
        q: 'What happens to the home if the tenant dies?',
        a: 'If it was the family home, the lease continues with the spouse or civil partner. A couple with neither a marriage nor a civil partnership needs the landlord’s consent, unless they have children together (Article 612 of the Civil Code).',
      },
      {
        q: 'Is it legal to rent out single beds?',
        a: 'No, when the people staying change often and the home works like a dormitory. The penalty is imprisonment and a fine of '
          + `${f.feWhole(BED_LETTING.fine)}. A landlord who knew about it and tolerated it pays ${f.feWhole(BED_LETTING.landlordFine)}. A landlord who exploits or facilitates it pays ${f.feWhole(BED_LETTING.fine)} (Article 65 of Law 5369/2026).`,
      },
      {
        q: 'What do I sign when I take over the home?',
        a: 'The handover report. It records the condition of the home, the meters and the keys. Write down every defect you see. At the end you return the home as you received it and you are not liable for wear from the agreed use (Articles 592 and 599 of the Civil Code).',
        link: { href: en('/odigos/protokollo-paradosis-paralavis-misthiou'), label: 'Handover report, with a template' },
      },
      {
        q: 'Am I entitled to a receipt for the rent I pay?',
        a: 'Yes. Anyone who pays has the right to ask for a written receipt (Article 424 of the Civil Code). When you pay through a bank, the proof of transfer shows the date, the amount, who paid and who was paid.',
        link: { href: en('/odigos/apodeixi-enoikiou'), label: 'Rent receipts: what they state and a template' },
      },
      {
        q: 'Can I open an account as a tenant?',
        a: 'Accounts are for owners and accounting firms today. A tenant does not need one: the tenant portal opens with the link the landlord sends. The calculators on this page work without signing up.',
        link: { href: en('/sygkrisi-timologion-revmatos'), label: 'Compare electricity tariffs' },
      },
    ],
  },
};

/** Το κείμενο ενός κόμβου. Κόμβος του καταλόγου χωρίς αγγλικό κείμενο σπάει το χτίσιμο. */
export function topicCopy(slug: string): TopicBody {
  const c = COPY[slug];
  if (!c) throw new Error(`/thema/${slug}: topic without English copy (app/en/topics/TopicPageEn.tsx)`);
  return c;
}

/** Οι κάρτες του κόμβου: τα ίδια μέλη με την ελληνική σελίδα, με τις αγγλικές τους σελίδες. */
function cards(h: TopicHub): { guides: CardItem[]; tools: CardItem[] } {
  const guides = enGuides(), tools = enTools();
  return {
    guides: h.guides.map(el => {
      const g = guides.find(x => x.el === el);
      if (!g) throw new Error(`/thema/${h.slug}: ${el} has no English guide`);
      return { href: g.href, title: g.title, desc: g.desc, kind: 'guide' as const, cta: 'Read the guide' };
    }),
    tools: h.tools.map(el => {
      const t = tools.find(x => x.href === enPathFor(el));
      if (!t) throw new Error(`/thema/${h.slug}: ${el} has no English calculator`);
      return { href: t.href, title: t.label, desc: t.desc, kind: 'tool' as const, cta: 'Open the calculator' };
    }),
  };
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Το δομημένο σχήμα, ίδιο με το `hubJsonLd`. */
export function topicJsonLd(h: TopicHub) {
  const t = topicEn(h.slug), url = siteUrl(t.href), c = cards(h);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'CollectionPage', '@id': `${url}#page`, url, name: t.title, description: t.desc, inLanguage: 'en',
        dateModified: hubUpdated(h), publisher: ORG_REF, author: ORG_REF, isPartOf: { '@id': WEBSITE_ID }, breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: [...c.guides, ...c.tools].map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: siteUrl(it.href), name: it.title })),
        },
      },
      { '@id': `${url}#breadcrumb`, ...breadcrumbJsonLd([{ name: 'Guides', path: '/en/guides' }, { name: t.label, path: t.href }], HOME_CRUMB_EN) },
      {
        '@type': 'FAQPage', inLanguage: 'en',
        mainEntity: topicCopy(h.slug).faq.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })),
      },
    ],
  };
}

export function TopicPageEn({ slug }: { slug: string }) {
  const hub = hubBySlug(slug);
  if (!hub) throw new Error(`/thema/${slug}: not a topic of the catalog`);
  const t = topicEn(slug);
  const c = topicCopy(slug);
  const { guides, tools } = cards(hub);
  const rules = ruleRows(hub.rules);
  const month = c.deadlines ? upcomingMonths(athensToday())[0] : undefined;

  const aside = <>
    <FactCard title="At a glance" scale={c.scale} facts={c.facts} note={c.factsNote} />
    <LinkBox title="Continue with" links={[
      ...HUBS.filter(h => h.slug !== slug).map(h => { const o = topicEn(h.slug); return { href: o.href, label: o.label }; }),
      { href: METHOD, label: METHOD_NAME },
    ]} />
  </>;

  const legal = (
    <Section id="legal-basis" over="Legal basis" title="Where the rules come from">
      <div className="th-folds">
        <Fold title="The rules and their sources" meta={rulesMetaEn(rules)}>
          <RuleList label={`Legal basis: ${t.label}`} rows={rules} locale="en" />
        </Fold>
      </div>
      <p style={{ margin: `${T.sp.md}px 0 0`, fontSize: 13, lineHeight: 1.6, color: 'var(--text-tertiary)', textWrap: 'pretty' }}>
        {'The amounts are indicative. They do not replace the AADE assessment notice or an accountant. '}
        <Link href={METHOD} className="lp-link po-tap-inline" style={TAP_LINK}>{METHOD_NAME}</Link>
      </p>
    </Section>
  );
  const faq = <FaqGrid id="faq" over="FAQ" title={t.label} faq={c.faq} />;

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={topicJsonLd(hub)} />
      <PublicHeader locale="en" current="odigos" />

      <main data-nohy="" style={{ ...WRAP, padding: `clamp(24px,3.4vw,40px) ${WRAP_PAD} clamp(40px,5vw,56px)` }}>
        <Crumbs home={HOME} trail={[{ href: '/en/guides', label: 'Guides' }]} current={t.label} />
        <TwoCol asideLabel={`Summary: ${t.label}`} aside={aside} main={<>
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
            lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
            {t.title}
          </h1>
          <Byline locale="en" updated={hubUpdated(hub)} checked={taxLimitAsOf(c.limits).checkedAt} anchor={{ href: '#legal-basis', label: 'Legal basis' }} />
          <GuideQuickAnswer label="Short answer">{c.answer}</GuideQuickAnswer>
          {slug !== TENANTS_SLUG && <GuideNext guide={{ href: hubPath(hub) }} locale="en" />}
          {slug === TENANTS_SLUG && <LateRebateNote today={athensToday()} lang="en" compact />}
          <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' }}>{c.lede}</p>
        </>} />

        <Section id="guides" over={`${plural(guides.length, 'guide')} · ${plural(tools.length, 'calculator')}`} title="Guides and calculators">
          <CardGrid items={[...guides, ...tools]} />
        </Section>

        <HubTable slug={slug} locale="en" />

        {c.extra && (
          <Section id={c.extra.id} over={c.extra.over} title={c.extra.title}>
            <div style={{ display: 'grid', gap: T.sp.md }}>{c.extra.body}</div>
          </Section>
        )}

        {month ? (
          <div className="th-split">
            <div>{legal}{faq}</div>
            <Section id="deadlines" over="Deadlines" title="What is due next?">
              <Month month={month} today={athensToday()} heading="h3" linkTitle flush />
              <p style={{ margin: `${T.sp.sm}px 0 0`, fontSize: 15 }}>
                <Link href={en(PROTHESMIES_PATH)} className="lp-link po-tap" style={TAP_LINK}>All deadlines, month by month</Link>
              </p>
            </Section>
          </div>
        ) : <div className="th-split">{legal}{faq}</div>}
        {slug === TENANTS_SLUG && <div style={{ marginTop: T.sp.xxl }}><GuideNext guide={{ href: hubPath(hub) }} locale="en" /></div>}
      </main>

      <PublicFooter locale="en" entry="guide" />
    </div>
  );
}
