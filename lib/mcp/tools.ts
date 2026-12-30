// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΔΕΚΑ ΔΗΜΟΣΙΑ ΕΡΓΑΛΕΙΑ ΤΟΥ ΔΙΑΚΟΜΙΣΤΗ MCP, ΧΩΡΙΣ ΤΟ ΠΡΩΤΟΚΟΛΛΟ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο ιδιοκτήτης ρωτά πια τον Claude ή το ChatGPT «πόσος είναι ο
// ΕΝΦΙΑ μου». Ο βοηθός απαντά από μνήμη, με περσινή κλίμακα. Με τον διακομιστή
// MCP (supabase/functions/mcp) απαντά με τον ΙΔΙΟ υπολογισμό που τρέχει στον
// δημόσιο υπολογιστή μας και δίνει σύνδεσμο που ανοίγει το ίδιο αποτέλεσμα στο
// properwise.gr: εκεί ο επισκέπτης γνωρίζει το προϊόν.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ. Κανένα στοιχείο χρήστη, καμία σύνδεση, καμία εγγραφή. Δεν ζητά
// ούτε δέχεται κωδικούς TAXISnet ή τράπεζας: κανένα πεδίο δεν τους χωρά. Μόνο
// ανάγνωση και υπολογισμός.
//
// Ο ΙΔΙΟΣ ΑΡΙΘΜΟΣ. ΕΝΦΙΑ: `enfiaInputs` και `enfiaPublicEstimate`
// (lib/tools/enfiaCarry.ts) και `enfiaLedger`, ό,τι καλεί η σελίδα. Ενοίκια:
// `rentTaxFigures` (lib/tools/rentTax.ts), ό,τι καλεί η σελίδα. Βραχυχρόνια:
// `shortVsLongInput` και `compareShortVsLong` (lib/tools/shortVsLong.ts). Οι αριθμοί
// περνούν ως κείμενο από το ίδιο `parseAmount` με τη φόρμα, οπότε ο σύνδεσμος
// (lib/tools/permalink.ts) ξαναβγάζει στη σελίδα ακριβώς τον αριθμό που είπε ο
// βοηθός. Το lib/mcp/tools.test.ts το ελέγχει.
//
// ΠΗΓΗ ΚΑΙ ΗΜΕΡΟΜΗΝΙΑ ΣΕ ΚΑΘΕ ΑΡΙΘΜΟ. Η επίσημη σελίδα και η ημερομηνία που
// την είδε άνθρωπος έρχονται από το μητρώο ισχύος (lib/legal/validity.ts) μέσα
// από το `taxLimitAsOf`, το ίδιο που γράφει η σελίδα κάτω από το αποτέλεσμα.
// `as_of: null` σημαίνει ότι κάποιος κανόνας δεν έχει ακόμη ανθρώπινο έλεγχο:
// δεν δανείζεται ημερομηνία από τους άλλους.
//
// ΧΩΡΙΣ ΤΟ SDK ΕΔΩ: οι συναρτήσεις δοκιμάζονται μόνες τους και το
// lib/mcp/server.ts τις δένει στο πρωτόκολλο.
// ═══════════════════════════════════════════════════════════════════════════
import { SITE } from '@/lib/core/site';
import { roundHalfUp } from '@/lib/core/money';
import { parseAmount } from '@/lib/core/greek';
import { toolLink, type ToolSpec } from '@/lib/tools/permalink';
import { SPEC as ENFIA_SPEC } from '@/lib/tools/enfiaSpec';
import { enfiaInputs, enfiaPublicEstimate } from '@/lib/tools/enfiaCarry';
import { enfiaLedger } from '@/lib/tools/enfiaLedger';
import { enfiaInstalments } from '@/lib/tools/enfiaSchedule';
import {
  ENFIA_LEGAL_BASIS, RENT_LEGAL_BASIS, SHORT_LEGAL_BASIS, YIELD_LEGAL_BASIS, LOAN_LEGAL_BASIS, POWER_SOURCES, RENO_LEGAL_BASIS,
} from '@/lib/tools/legalBasis';
import { mortgageInputs, mortgagePlan, borrowingCapacity, rateField, RATE_SHOCK, type MortgageFields } from '@/lib/tools/stegastiko';
import { comparePower, powerInput, staleCatalogueNote, type PowerFields, type PowerRow } from '@/lib/tools/revma';
import { propertyYield, yieldInput, type YieldFields } from '@/lib/tools/apodosi';
import { renoFromFields, type RenoFields } from '@/lib/tools/reno';
import { RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_FROM, RENO_39B_TO, RENO_39B_KYA_NOTE } from '@/lib/accounting/renovation39b';
import { TARIFFS_VERIFIED, TARIFFS_LABEL } from '@/lib/energy/catalogue';
import { PRICE_FACTS } from '@/lib/facts/prices';
import {
  SPITI_MOU_3, SPITI_MOU_3_INTEREST, spitiMou3Line,
  spitiMou3InterestLine, spitiMouClosedSentence,
} from '@/lib/loans/recommend';
import {
  SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS, SPITI_MOU_3_OPENING, spitiMou3ProgramStatus, spitiMou3TermLines,
} from '@/lib/loans/spitiMou3';
import { SPEC as LOAN_SPEC } from '@/app/ypologismos-stegastikou-daneiou/spec';
import { SPEC as POWER_SPEC } from '@/app/sygkrisi-timologion-revmatos/spec';
import { SPEC as YIELD_SPEC } from '@/app/kathari-apodosi/spec';
import { SPEC as RENO_SPEC, PATH as RENO_PATH, TAX_KEYS as RENO_TAX_KEYS } from '@/app/ypologismos-ekptosis-anakainisis/spec';
import { rentTaxFigures, RENT_FIRST_YEAR } from '@/lib/tools/rentTax';
import { compareShortVsLong, shortVsLongInput, type ShortVsLongFields } from '@/lib/tools/shortVsLong';
import { SPEC as RENT_SPEC } from '@/app/ypologismos-forou-enoikion/spec';
import { SPEC as SHORT_SPEC } from '@/app/vraxyxronia-i-makroxronia/spec';
import { climateLevyRates } from '@/lib/billing/greekTax';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { regulated } from '@/lib/legal/validity';
import { incomeYearFor, offeredIncomeYears } from '@/lib/core/declarationYear';
import { bankReceiptMatters } from '@/lib/billing/presumptive';
import { taxLimitAsOf, sourceName, type TaxLimitGroup } from '@/lib/facts/taxLimits';
import { deadlinesOfMonth, hasMonthPage, monthKeyOf, monthPath, parseMonthKey, shiftMonth, PROTHESMIES_PATH } from '@/lib/seo/prothesmies';
import { LISTED_GUIDES } from '@/app/odigos/guides';
import { enGuides } from '@/lib/i18n/en/guides';
import { ASSISTANT_DISCLAIMER } from '@/lib/legal/assistantDisclaimer';
import { ASSISTANT_FROM } from '@/lib/analytics/signupEntry';


/** Σύνδεσμος του site με `?from=assistant`, όποιο query κι αν έχει ήδη. */
export function assistantLink(href: string): string {
  const u = new URL(href, SITE);
  u.searchParams.set('from', ASSISTANT_FROM);
  return u.toString();
}

const eur = (n: number) => roundHalfUp(n, 2);
const pct = (frac: number) => roundHalfUp(frac * 100, 2);
/** Αριθμός σε κείμενο φόρμας: δύο δεκαδικά το πολύ, με κόμμα, όπως τα διαβάζει το `parseAmount`. */
const field = (n: number) => String(roundHalfUp(n, 2)).replace('.', ',');
const permalink = (path: string, spec: ToolSpec, values: Record<string, string>) => assistantLink(toolLink(SITE, path, spec, values));

/** Η επίσημη πηγή και η ημερομηνία ανθρώπινου ελέγχου μιας ομάδας κανόνων, από το μητρώο ισχύος. */
function provenance(group: TaxLimitGroup) {
  const a = taxLimitAsOf(group);
  return { source: { name: a.source, url: a.url }, as_of: a.checkedAt };
}

/** Αποτυχία με τη γραμμή «όχι συμβουλή». Κλήση, όχι αντικείμενο: ο τύπος της επιτυχίας μένει καθαρός. */
export type ToolFailure = { error: string; disclaimer: string };
const failure = (error: string): ToolFailure => ({ error, disclaimer: ASSISTANT_DISCLAIMER });

// ── 1. ΕΝΦΙΑ ─────────────────────────────────────────────────────────────

export const ENFIA_PATH = '/ypologismos-enfia';

export interface EnfiaArgs {
  sqm: number;
  zone_price: number;
  floor: string;
  age: string;
  ownership_pct?: number;
  aux_sqm?: number;
  taxable_value?: number;
}

/** Τα πεδία της φόρμας (`?tm=…&zoni=…`) για αυτά τα ορίσματα. */
export function enfiaValues(a: EnfiaArgs): Record<keyof typeof ENFIA_SPEC, string> {
  return {
    tm: field(a.sqm), zoni: field(a.zone_price), orofos: a.floor, palaiotita: a.age,
    pososto: field(a.ownership_pct ?? 100), voith: a.aux_sqm ? field(a.aux_sqm) : '',
    axia: a.taxable_value ? field(a.taxable_value) : '',
  };
}

export function enfiaEstimate(a: EnfiaArgs, today: string) {
  const values = enfiaValues(a);
  const i = enfiaInputs(values);
  const r = i ? enfiaPublicEstimate(i) : null;
  if (!i || !r) return failure('Χρειάζονται τετραγωνικά και τιμή ζώνης πάνω από μηδέν. Needs floor area and zone price above zero.');
  const l = enfiaLedger(r);
  const year = Number(today.slice(0, 4));
  const plan = enfiaInstalments(r.annual, year);
  // Τον Δεκέμβριο οι περισσότερες δόσεις έχουν περάσει: λέμε ΚΑΙ ποια είναι η επόμενη.
  const next = plan.find(p => p.date >= today);
  return {
    annual_eur: r.annual,
    breakdown_eur: {
      main_tax: l.basic, ...(l.auxiliary ? { auxiliary_spaces: l.auxiliary } : {}),
      ...(l.extra ? { additional_tax: l.extra } : {}), ...(l.supplementary ? { surcharge: l.supplementary } : {}),
      reduction: l.reduction,
    },
    reduction_pct: r.reductionPct,
    instalments: plan.length ? {
      tax_year: year, count: plan.length, first_eur: plan[0].amount, first_due: plan[0].date, next_due: next?.date ?? null,
    } : null,
    inputs: { zone_bracket: i.zone, ownership_pct: i.own, estimated_value_eur: eur(i.value) },
    legal_basis: ENFIA_LEGAL_BASIS,
    ...provenance('enfia'),
    url: permalink(ENFIA_PATH, ENFIA_SPEC, values),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 2. ΦΟΡΟΣ ΕΝΟΙΚΙΩΝ ────────────────────────────────────────────────────

export const RENT_PATH = '/ypologismos-forou-enoikion';

export interface RentArgs { monthly_rent: number; months?: number; year?: number; via_bank?: boolean }

/** Οι χρονιές εισοδήματος που δέχεται ο υπολογιστής σήμερα. */
export const rentYears = (today: string) => offeredIncomeYears(today, RENT_FIRST_YEAR);

/** Τα πεδία της φόρμας (`?enoikio=…&etos=…`) για αυτά τα ορίσματα. */
export function rentValues(a: RentArgs, today: string): Record<keyof typeof RENT_SPEC, string> {
  const year = incomeYearFor(a.year ? String(a.year) : '', today, RENT_FIRST_YEAR);
  return { enoikio: field(a.monthly_rent), mines: String(a.months ?? 12), trapeza: a.via_bank === false ? '0' : '1', etos: String(year) };
}

export function rentTaxEstimate(a: RentArgs, today: string) {
  // Χρονιά εκτός επιλογέα: η σελίδα θα την έκοβε σιωπηλά σε άλλη κλίμακα. Εδώ το λέμε.
  const years = rentYears(today);
  if (a.year !== undefined && !years.includes(a.year)) {
    return failure(`Διαθέσιμες χρονιές εισοδήματος / available income years: ${years.join(', ')}.`);
  }
  const v = rentValues(a, today);
  const year = incomeYearFor(v.etos, today, RENT_FIRST_YEAR);
  const viaBank = v.trapeza !== '0';
  // Η ΙΔΙΑ ανάγνωση με τη φόρμα: `amount` του RentTaxCalculator.
  const amount = (s: string) => Math.max(0, parseAmount(s) ?? 0);
  const r = rentTaxFigures(amount(v.enoikio), amount(v.mines), year, viaBank);
  return {
    income_year: year,
    gross_rent_eur: eur(r.gross),
    presumptive_deduction_eur: eur(r.deduction),
    taxable_eur: eur(r.taxable),
    tax_eur: eur(r.tax),
    net_after_tax_eur: eur(r.net),
    net_per_month_eur: eur(r.monthlyNet),
    marginal_rate_pct: pct(r.marginal),
    tax_share_of_rent_pct: pct(r.rentShare),
    ...(bankReceiptMatters(year) ? { via_bank: viaBank, extra_tax_if_cash_eur: eur(r.cashCost) } : {}),
    legal_basis: RENT_LEGAL_BASIS,
    ...provenance('rent'),
    url: permalink(RENT_PATH, RENT_SPEC, v),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 3. ΒΡΑΧΥΧΡΟΝΙΑ ΜΙΣΘΩΣΗ ───────────────────────────────────────────────

export const SHORT_PATH = '/vraxyxronia-i-makroxronia';

export interface ShortArgs {
  nightly_price: number;
  occupancy_pct: number;
  sqm: number;
  property_type?: 'apartment' | 'house';
  monthly_rent?: number;
  platform_fee_pct?: number;
  cleaning_per_night?: number;
  fixed_per_month?: number;
  season?: 'even' | 'high';
}

/**
 * Τα πεδία της φόρμας για αυτά τα ορίσματα. Ό,τι δεν δίνει ο βοηθός παίρνει την
 * προεπιλογή της ΙΔΙΑΣ της σελίδας (spec.ts), ώστε ο σύνδεσμος να δείχνει τον αριθμό.
 */
export function shortValues(a: ShortArgs): ShortVsLongFields {
  const or = (n: number | undefined, d: string) => (n === undefined ? d : field(n));
  return {
    enoikio: or(a.monthly_rent, SHORT_SPEC.enoikio), timi: field(a.nightly_price), plirotita: field(a.occupancy_pct), tm: field(a.sqm),
    typos: a.property_type === 'house' ? 'house' : 'flat', promitheia: or(a.platform_fee_pct, SHORT_SPEC.promitheia),
    kostos: or(a.cleaning_per_night, SHORT_SPEC.kostos), pagia: or(a.fixed_per_month, SHORT_SPEC.pagia),
    sezon: a.season ?? SHORT_SPEC.sezon,
  };
}

/** Πόσες από τις επόμενες προθεσμίες της βραχυχρόνιας δίνει το εργαλείο. */
const SHORT_FILINGS_NEXT = 2;

export function shortTermEstimate(a: ShortArgs, today: string) {
  const v = shortValues(a);
  const i = shortVsLongInput(v);
  const r = compareShortVsLong(i);
  const rates = climateLevyRates(i.sqm, i.isHouse);
  const year = Number(today.slice(0, 4));
  // Η δήλωση στο μητρώο και η απόδοση του τέλους, από το ημερολόγιο υποχρεώσεων της εφαρμογής.
  const filings = [year, year + 1].flatMap(y => greekPropertyTaxObligations(y, 'short_term'))
    .filter(o => (o.kind === 'str-registry' || o.kind === 'str-climate-fee') && o.date >= today)
    .slice(0, SHORT_FILINGS_NEXT);
  const s = r.short;
  return {
    short_term: {
      nights: s.nights,
      guest_total_eur: eur(s.guestTotal),
      climate_levy_eur: eur(s.levy),
      gross_eur: eur(s.gross),
      presumptive_deduction_eur: eur(s.deduction),
      taxable_eur: eur(s.taxable),
      tax_eur: eur(s.tax),
      municipal_tax_eur: eur(s.municipalTax),
      platform_fee_eur: eur(s.platformFee),
      running_costs_eur: eur(s.running),
      net_eur: eur(s.net),
    },
    climate_levy_per_night_eur: { high_season: rates.high, low_season: rates.low },
    ...(a.monthly_rent !== undefined ? {
      long_term: { gross_eur: eur(r.long.gross), tax_eur: eur(r.long.tax), net_eur: eur(r.long.net) },
      short_minus_long_eur: r.difference,
      break_even_occupancy_pct: r.breakEvenPct === null ? null : roundHalfUp(r.breakEvenPct, 2),
      break_even_nights: r.breakEvenNights,
    } : {}),
    assumptions: {
      property_type: i.isHouse ? 'house' : 'apartment', platform_fee_pct: i.platformFeePct,
      cleaning_per_night_eur: i.costPerNight, fixed_per_month_eur: i.fixedPerMonth, season: i.season,
    },
    registry: {
      note: 'Short-term rentals need a registry number (ΑΜΑ) from the AADE Short-Term Rental Registry, shown in every listing; each stay is declared there.',
      official_url: regulated('str-registry').source,
    },
    next_filings: filings.map(o => ({ date: o.date, title: o.title, official_url: o.official_url })),
    legal_basis: SHORT_LEGAL_BASIS,
    ...provenance('short'),
    url: permalink(SHORT_PATH, SHORT_SPEC, v),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 6. «ΣΠΙΤΙ ΜΟΥ ΙΙΙ» ───────────────────────────────────────────────────
// Οι όροι της ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄ 7749/21.12.2026), ο καθένας με το άρθρο
// του, από το lib/loans/spitiMou3.ts. Ως τις 22/12/2026 το εργαλείο έδινε
// `kya_published:false` και όρια «ανακοίνωση, όχι ακόμη ΦΕΚ». Χωριστά η
// κατάσταση των αιτήσεων: η ΚΥΑ ισχύει, η έναρξη δεν έχει ανακοινωθεί.

export const SPITI_MOU_3_GUIDE = '/odigos/spiti-mou-3-ti-allazei';

export function spitiMou3Status(today: string) {
  const v = regulated('spiti-mou-3');
  const K = SPITI_MOU_3_TERMS;
  const s = spitiMou3ProgramStatus(today);
  return {
    program: SPITI_MOU_3.name,
    status: spitiMou3Line(),
    kya: {
      number: SPITI_MOU_3_KYA.number, fek: SPITI_MOU_3_KYA.fek, date: SPITI_MOU_3_KYA.publishedOn,
      url: SPITI_MOU_3_KYA.url, sha256: SPITI_MOU_3_KYA.sha256, read_by_tool_on: SPITI_MOU_3_KYA.toolReadAt,
    },
    official_terms: {
      kya_published: true as const,
      age: { min: K.ageMin.value, max: K.ageMax.value, ref: K.ageMin.ref, note: 'Age reached by 31 December of the application year; for a couple, one of the two.' },
      income: {
        min_eur: K.incomeMin.value, single_eur: K.incomeSingle.value,
        couple_base_eur: K.incomeMarriedBase.value, couple_per_child_eur: K.incomeMarriedPerChild.value,
        single_parent_base_eur: K.incomeSingleParentBase.value, single_parent_per_child_beyond_first_eur: K.incomeSingleParentPerChild.value,
        ref: K.incomeMin.ref,
      },
      max_property_value_eur: K.maxPropertyValue,
      max_loan_eur: K.maxAmount,
      max_ltv_pct: K.maxLtvPct,
      term_years: { min: K.minYears.value, max: K.maxYears.value, ref: K.maxYears.ref },
      max_sqm: K.maxSqm,
      sqm_per_child_above_four: K.sqmBonusPerChild,
      built_by: K.builtBy,
      built_by_disability_67: K.builtByDisability,
      program_share: K.programShare,
      program_rate_pct: K.programRatePct,
      bank_rate_subsidy_share: K.rateSubsidyShare,
      bank_rate_note: 'The bank half carries the bank\'s own rate, capped at the maximum it declared to the HDB; those rates are bank terms, not set by the decision, and are not yet published.',
      lines: spitiMou3TermLines(),
    },
    applications: {
      open: s.acceptsApplications,
      opens_on: SPITI_MOU_3_OPENING.opensOn,
      opens_on_ref: SPITI_MOU_3_OPENING.ref,
      last_checked: SPITI_MOU_3_OPENING.readOn,
      deadline: K.applicationDeadline.value,
      contract_deadline: K.contractDeadline.value,
    },
    banks_taking_interest: spitiMou3InterestLine(),
    banks: SPITI_MOU_3_INTEREST.banks.map(b => ({ name: b.nameEn, url: b.url })),
    ...(spitiMouClosedSentence(today) ? { spiti_mou_2: spitiMouClosedSentence(today) } : {}),
    source: { name: `ΚΥΑ ${SPITI_MOU_3_KYA.number}, ΦΕΚ ${SPITI_MOU_3_KYA.fek}`, url: SPITI_MOU_3_KYA.url },
    as_of: SPITI_MOU_3_KYA.toolReadAt,
    valid_to: v.validTo,
    url: assistantLink(SPITI_MOU_3_GUIDE),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 7. ΤΙΜΟΛΟΓΙΑ ΡΕΥΜΑΤΟΣ ─────────────────────────────────────────────────

export const POWER_PATH = '/sygkrisi-timologion-revmatos';

/** Τα είδη στα αγγλικά του εργαλείου και η λέξη της σελίδας (`POWER_COLOURS`). */
const POWER_KIND = { all: 'ola', blue: 'mple', green: 'prasino', yellow: 'kitrino', fixed_monthly: 'paketo' } as const;
export type PowerKind = keyof typeof POWER_KIND;
export const POWER_KINDS = Object.keys(POWER_KIND) as [PowerKind, ...PowerKind[]];

export interface PowerArgs { kwh: number; period?: 'month' | 'year'; night_pct?: number; e_bill?: boolean; kind?: PowerKind }

/** Πόσα τιμολόγια δίνει το εργαλείο: η κορυφή της σειράς, όχι ο κατάλογος. */
const POWER_TOP = 5;

export function powerValues(a: PowerArgs): PowerFields {
  return {
    kwh: field(a.kwh), periodos: a.period === 'year' ? 'xronos' : 'mina',
    nychta: a.night_pct === undefined ? POWER_SPEC.nychta : field(a.night_pct),
    ebill: a.e_bill === false ? 'oxi' : 'nai', xroma: POWER_KIND[a.kind ?? 'all'],
  };
}

const powerRow = (x: PowerRow) => ({
  rank: x.rank, provider: x.t.providerLabel, tariff: x.t.name, kind: x.t.badge,
  monthly_eur: x.monthly, annual_eur: x.annual, contract_months: x.t.contract_months ?? null,
});

export function electricityTariffCompare(a: PowerArgs, today: string) {
  const v = powerValues(a);
  const r = comparePower(powerInput(v), new Date(`${today}T12:00:00`));
  const stale = staleCatalogueNote();
  return {
    kwh_monthly: roundHalfUp(r.kwhMonthly, 2),
    ranked: r.recommend,
    ...(r.recommend ? { ranking_valid_until: r.rankUntil } : { note: `${stale.lead} ${stale.body}` }),
    cheapest: r.cheapest ? powerRow(r.cheapest) : null,
    tariffs: r.rows.slice(0, POWER_TOP).map(powerRow),
    tariffs_compared: r.rows.length,
    prices_month: TARIFFS_LABEL,
    legal_basis: POWER_SOURCES,
    source: { name: PRICE_FACTS.electricity.source, url: PRICE_FACTS.electricity.url },
    as_of: TARIFFS_VERIFIED,
    url: permalink(POWER_PATH, POWER_SPEC, v),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 8. ΣΤΕΓΑΣΤΙΚΟ ΔΑΝΕΙΟ ──────────────────────────────────────────────────
// Το επιτόκιο το δίνει ο χρήστης (η προσφορά της τράπεζάς του): η τιμή αγοράς
// της σελίδας ζει στη βάση και ο διακομιστής δεν διαβάζει βάση. Χωρίς
// επιτόκιο, σφάλμα· ποτέ μαντεψιά.

export const LOAN_PATH = '/ypologismos-stegastikou-daneiou';

export interface MortgageArgs {
  loan_amount: number; years: number; rate_type: 'fixed' | 'floating';
  rate_pct?: number; euribor_pct?: number; spread_pct?: number;
  monthly_income?: number; existing_monthly_debt?: number; first_home?: boolean;
}

export function mortgageValues(a: MortgageArgs): MortgageFields {
  const rate = (n: number | undefined) => (n === undefined ? '' : rateField(n));
  return {
    poso: field(a.loan_amount), eti: field(a.years), typos: a.rate_type === 'floating' ? 'kymainomeno' : 'stathero',
    epitokio: a.rate_type === 'fixed' ? rate(a.rate_pct) : '',
    euribor: a.rate_type === 'floating' ? rate(a.euribor_pct) : '', perithorio: a.rate_type === 'floating' ? rate(a.spread_pct) : '',
    eisodima: a.monthly_income === undefined ? LOAN_SPEC.eisodima : field(a.monthly_income),
    doseis: a.existing_monthly_debt === undefined ? LOAN_SPEC.doseis : field(a.existing_monthly_debt),
    proti: a.first_home === false ? 'oxi' : 'nai',
  };
}

export function mortgageEstimate(a: MortgageArgs) {
  const v = mortgageValues(a);
  const i = mortgageInputs(v);
  if (i.rate === null) {
    return failure(a.rate_type === 'fixed'
      ? 'Χρειάζεται το επιτόκιο της προσφοράς. Needs rate_pct for a fixed rate.'
      : 'Χρειάζονται Euribor και περιθώριο. Needs euribor_pct and spread_pct for a floating rate.');
  }
  const plan = mortgagePlan(i.loan, i.rate, i.years);
  const cap = a.monthly_income === undefined ? null : borrowingCapacity({
    incomeMonthly: i.income, firstTimeBuyer: i.firstTime, existingMonthlyDebt: i.debts,
    desiredAmount: i.loan, ratePct: i.rate, years: i.years,
  });
  // Ίδια με την κάρτα της σελίδας: το βάρος είναι η δόση συν τις υπάρχουσες δόσεις.
  const burden = plan.monthly + i.debts;
  return {
    loan_eur: eur(i.loan),
    years: i.years,
    rate_pct: roundHalfUp(i.rate, 3),
    rate_type: i.kind,
    monthly_payment_eur: eur(plan.monthly),
    total_interest_eur: eur(plan.totalInterest),
    total_paid_eur: eur(plan.totalPaid),
    first_year: { interest_eur: eur(plan.firstYear.interest), principal_eur: eur(plan.firstYear.principal) },
    ...(i.kind === 'floating' ? { if_rate_up_1pt_monthly_eur: eur(mortgagePlan(i.loan, i.rate + RATE_SHOCK, i.years).monthly) } : {}),
    ...(cap ? {
      affordability: {
        max_monthly_eur: eur(cap.maxMonthly), max_loan_eur: eur(cap.maxLoan),
        limit_pct_of_income: pct(cap.limitPct),
        payments_share_of_income_pct: i.income > 0 ? roundHalfUp((burden / i.income) * 100, 2) : null,
        fits_limit: burden - cap.maxMonthly <= 0,
      },
    } : {}),
    rate_source: 'Το επιτόκιο το έδωσε ο χρήστης. The rate was supplied by the user.',
    legal_basis: LOAN_LEGAL_BASIS,
    source: { name: 'Τράπεζα της Ελλάδος (όριο δόσης προς εισόδημα)', url: undefined },
    // Όπως η σελίδα (`checked={null}`): το επιτόκιο δεν είναι δικός μας αριθμός.
    as_of: null,
    url: permalink(LOAN_PATH, LOAN_SPEC, v),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 9. ΜΕΙΩΣΗ ΦΟΡΟΥ ΓΙΑ ΑΝΑΚΑΙΝΙΣΗ (άρθρο 39Β ΚΦΕ) ─────────────────────────

export interface RenoArgs { services_eur: number; materials_eur: number; yearly_income_tax_eur?: number[] }

export function renoValues(a: RenoArgs): RenoFields {
  const taxes = a.yearly_income_tax_eur ?? [];
  const out = { ypiresies: field(a.services_eur), ylika: field(a.materials_eur), pososto: RENO_SPEC.pososto } as RenoFields;
  RENO_TAX_KEYS.forEach((k, n) => { out[k] = taxes[n] === undefined ? RENO_SPEC[k] : field(taxes[n]); });
  return out;
}

export function renovationTaxCredit(a: RenoArgs) {
  const v = renoValues(a);
  const { r, anyTax } = renoFromFields(v);
  const reg = regulated('renovation-39b');
  return {
    materials_counted_eur: r.materialsCounted,
    eligible_eur: r.eligible,
    total_reduction_eur: r.total,
    per_year_eur: r.perYear,
    years: RENO_39B_YEARS,
    yearly_shares_eur: r.shares,
    ...(anyTax ? { by_year_eur: r.byYear, applied_eur: r.applied } : {}),
    cap_eur: RENO_39B_CAP,
    spending_window: { from: RENO_39B_FROM, to: RENO_39B_TO, note: RENO_39B_KYA_NOTE },
    legal_basis: RENO_LEGAL_BASIS,
    source: { name: sourceName(reg.source), url: reg.source },
    as_of: reg.checkedAt,
    url: permalink(RENO_PATH, RENO_SPEC, v),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 10. ΚΑΘΑΡΗ ΑΠΟΔΟΣΗ ΑΚΙΝΗΤΟΥ ──────────────────────────────────────────

export const YIELD_PATH = '/kathari-apodosi';

export interface YieldArgs {
  property_value: number; monthly_rent: number; months?: number;
  enfia_eur?: number; expenses_eur?: number; other_rental_income_eur?: number;
}

export function yieldValues(a: YieldArgs): YieldFields {
  const or = (n: number | undefined, d: string) => (n === undefined ? d : field(n));
  return {
    axia: field(a.property_value), enoikio: field(a.monthly_rent), mines: or(a.months, YIELD_SPEC.mines),
    enfia: or(a.enfia_eur, YIELD_SPEC.enfia), dapanes: or(a.expenses_eur, YIELD_SPEC.dapanes), alla: or(a.other_rental_income_eur, YIELD_SPEC.alla),
  };
}

export function rentalYieldEstimate(a: YieldArgs, today: string) {
  const v = yieldValues(a);
  // Η χρονιά της σελίδας: το τρέχον έτος (app/kathari-apodosi/page.tsx).
  const year = Number(today.slice(0, 4));
  const r = propertyYield(yieldInput(v, year));
  const p = (x: number | null) => (x === null ? null : pct(x));
  return {
    tax_year: year,
    gross_rent_eur: eur(r.gross),
    presumptive_deduction_eur: eur(r.deduction),
    taxable_eur: eur(r.taxable),
    tax_eur: eur(r.tax),
    enfia_eur: eur(r.enfia),
    expenses_eur: eur(r.expenses),
    net_eur: eur(r.net),
    net_per_month_eur: eur(r.netMonthly),
    gross_yield_pct: p(r.grossYield),
    net_yield_pct: p(r.netYield),
    marginal_rate_pct: pct(r.marginal),
    payback_years: r.paybackYears === null ? null : roundHalfUp(r.paybackYears, 1),
    legal_basis: YIELD_LEGAL_BASIS,
    ...provenance('yield'),
    url: permalink(YIELD_PATH, YIELD_SPEC, v),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 4. ΠΡΟΘΕΣΜΙΕΣ ────────────────────────────────────────────────────────

/** Οι μήνες που δέχεται το εργαλείο: από πέρσι ως του χρόνου. */
export function deadlineMonthOk(month: string, today: string): boolean {
  const p = parseMonthKey(month);
  const y = Number(today.slice(0, 4));
  return p !== null && p.year >= y - 1 && p.year <= y + 1;
}

const DEADLINES_NEXT = 6;

export function taxDeadlines(month: string | undefined, today: string) {
  const keys = month ? [month] : [0, 1, 2].map(k => shiftMonth(monthKeyOf(today), k));
  let rows = keys.flatMap(deadlinesOfMonth);
  if (!month) rows = rows.filter(d => d.obligation.date >= today).slice(0, DEADLINES_NEXT);
  return {
    ...(month ? { month } : { from: today }),
    deadlines: rows.map(d => ({
      date: d.obligation.date,
      title: d.obligation.title,
      applies_to: d.audience,
      confidence: d.obligation.confidence,
      official_url: d.obligation.official_url,
    })),
    // Σελίδα έχουν μόνο οι μήνες του παραθύρου (hasMonthPage)· για τους άλλους ο
    // κόμβος, όχι σύνδεσμος σε 404.
    url: assistantLink(month && hasMonthPage(month, today) ? monthPath(month) : PROTHESMIES_PATH),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}

// ── 5. ΟΔΗΓΟΙ ────────────────────────────────────────────────────────────

/** Πεζά, χωρίς τόνους, ελληνικά σε λατινικά: «ΕΝΦΙΑ» και «enfia» γίνονται το ίδιο. */
const GREEKLISH: Record<string, string> = {
  α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x',
  ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'x', ψ: 'ps', ω: 'o',
};
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[α-ω]/g, c => GREEKLISH[c] ?? c);
/** Οι λέξεις του κειμένου, κομμένες στο θέμα τους: «ενοικίων» και «ενοίκιο» συναντιούνται. */
const stems = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3).map(w => w.slice(0, 5));

const GUIDE_INDEX = (() => {
  const en = new Map(enGuides().map(g => [g.el, g]));
  return LISTED_GUIDES.map(g => {
    const e = en.get(g.href);
    return {
      g, en: e,
      title: new Set([...stems(g.title), ...stems(g.kicker), ...(e ? stems(e.title) : [])]),
      body: new Set([...stems(g.desc), ...(e ? stems(e.desc) : [])]),
    };
  });
})();

const SUMMARY_MAX = 200;
const oneLine = (s: string) => (s.length <= SUMMARY_MAX ? s : `${s.slice(0, s.lastIndexOf(' ', SUMMARY_MAX))}…`);

export function findGuide(query: string, lang: 'el' | 'en' = 'el') {
  const q = [...new Set(stems(query))];
  const hits = GUIDE_INDEX
    .map((x, i) => ({ x, i, score: q.reduce((s, w) => s + (x.title.has(w) ? 3 : 0) + (x.body.has(w) ? 1 : 0), 0) }))
    .filter(h => h.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, 3);
  return {
    guides: hits.map(({ x }) => {
      const en = lang === 'en' && x.en;
      return en
        ? { title: en.title, summary: oneLine(en.desc), url: assistantLink(en.href) }
        : { title: x.g.title, summary: oneLine(x.g.desc), url: assistantLink(x.g.href) };
    }),
    all_guides: assistantLink(lang === 'en' ? '/en/guides' : '/odigos'),
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}
