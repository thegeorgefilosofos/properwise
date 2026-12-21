// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΠΕΝΤΕ ΔΗΜΟΣΙΑ ΕΡΓΑΛΕΙΑ ΤΟΥ ΔΙΑΚΟΜΙΣΤΗ MCP, ΧΩΡΙΣ ΤΟ ΠΡΩΤΟΚΟΛΛΟ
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
import { ENFIA_LEGAL_BASIS, RENT_LEGAL_BASIS, SHORT_LEGAL_BASIS } from '@/lib/tools/legalBasis';
import { rentTaxFigures, RENT_FIRST_YEAR } from '@/lib/tools/rentTax';
import { compareShortVsLong, shortVsLongInput, type ShortVsLongFields } from '@/lib/tools/shortVsLong';
import { SPEC as RENT_SPEC } from '@/app/ypologismos-forou-enoikion/spec';
import { SPEC as SHORT_SPEC } from '@/app/vraxyxronia-i-makroxronia/spec';
import { climateLevyRates } from '@/lib/billing/greekTax';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { regulated } from '@/lib/legal/validity';
import { incomeYearFor, offeredIncomeYears } from '@/lib/core/declarationYear';
import { bankReceiptMatters } from '@/lib/billing/presumptive';
import { taxLimitAsOf, type TaxLimitGroup } from '@/lib/facts/taxLimits';
import { deadlinesOfMonth, monthKeyOf, monthPath, parseMonthKey, shiftMonth, PROTHESMIES_PATH } from '@/lib/seo/prothesmies';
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
}

/** Τα πεδία της φόρμας (`?tm=…&zoni=…`) για αυτά τα ορίσματα. */
export function enfiaValues(a: EnfiaArgs): Record<keyof typeof ENFIA_SPEC, string> {
  return {
    tm: field(a.sqm), zoni: field(a.zone_price), orofos: a.floor, palaiotita: a.age,
    pososto: field(a.ownership_pct ?? 100), voith: a.aux_sqm ? field(a.aux_sqm) : '',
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
    url: assistantLink(month ? monthPath(month) : PROTHESMIES_PATH),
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
