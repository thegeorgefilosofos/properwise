// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΕΡΓΑΛΕΙΑ ΤΗΣ ΝΟΑΣ: ΚΑΘΕ ΑΡΙΘΜΟΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟΝ ΚΩΔΙΚΑ ΤΗΣ ΟΘΟΝΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Ως 10.12.2026 η Νόα είχε τους συντελεστές μέσα στο prompt και έκανε τις
// πράξεις μόνη της. Τώρα ρωτά: ο ΕΝΦΙΑ έρχεται από την `enfiaYear` (ίδια με την
// Επισκόπηση), ο φόρος ενοικίων από την `propertyRentTax` (ίδια με τη Σύγκριση),
// οι προθεσμίες από το `greekTaxCalendar`, οι νόμοι από το μητρώο ισχύος
// (lib/legal/validity.ts). Κάθε τιμή φεύγει ΗΔΗ μορφοποιημένη από το
// lib/core/format, μαζί με την πηγή της (NoaSource) και, όπου υπάρχει πράξη,
// με τις γραμμές του υπολογισμού (NoaCalcRow) που δείχνει η οθόνη.
//
// ΜΟΝΟ ΤΑ ΔΙΚΑ ΤΟΥ. Κάθε ανάγνωση γίνεται με τον πελάτη Supabase της
// συνεδρίας (RLS) ΚΑΙ με ρητό `user_id`: δύο κλειδαριές. Ενα `property_id`
// άλλου χρήστη δεν βρίσκει τίποτα και η απάντηση είναι «Δεν υπάρχει εγγραφή».
//
// ΤΑ ΣΧΗΜΑΤΑ ΕΙΝΑΙ ΣΤΑΘΕΡΑ ΣΤΟ BYTE. Ο ορισμός των εργαλείων μπαίνει πριν από
// το system στο αίτημα και άρα μέσα στην cache: ένα ψηφίο που αλλάζει ανά
// αίτημα (ημερομηνία, όνομα χρήστη) θα ακύρωνε την cache σε κάθε ερώτηση.
// Γι' αυτό τίποτα εδώ δεν εξαρτάται από τον χρήστη ή την ώρα.
//
// Η ΝΟΑ ΔΕΝ ΓΡΑΦΕΙ. Το `propose_action` δεν εκτελεί τίποτα: γυρίζει υπογεγραμμένη
// πρόταση (lib/assistant/proposal.ts) που ο χρήστης επιβεβαιώνει με ένα πάτημα.
// ═══════════════════════════════════════════════════════════════════════════
import type Anthropic from '@anthropic-ai/sdk';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { NoaSource, NoaCalcRow } from '@/app/dashboard/components/assistant/NoaSources';
import * as properties from '@/lib/data/properties';
import * as settings from '@/lib/data/settings';
import * as tenantStore from '@/lib/data/tenants';
import * as rentStore from '@/lib/data/rent';
import * as stayStore from '@/lib/data/stays';
import * as expenseStore from '@/lib/data/expenses';
import * as billStore from '@/lib/data/bills';
import * as calendar from '@/lib/data/calendar';
import * as billing from '@/lib/data/billing';
import { readEnfiaCounts } from '@/lib/calendar/enfiaTotals';
import { enfiaYear, ENFIA_DEFAULTS, type EnfiaSettings } from '@/lib/facts/enfia';
import { propertyRentTax } from '@/lib/facts/rentTax';
import { STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness';
import { taxpayerScope } from '@/lib/facts/taxpayer';
import { targetMonthlyOf } from '@/lib/facts/taxIncome';
import { greekPropertyTaxObligations, taxProfileOf, CONFIDENCE_LABEL, type PropertyTaxProfile, type TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { REGULATED } from '@/lib/legal/validity';
import { lawFact } from './lawFacts';
import { fe, fn, fpRate, grDate } from '@/lib/core/format';
import { propertyTypeLabel } from '@/lib/property/types';
import { statusLabel } from '@/lib/property/status';
import { MONTHS_GEN } from '@/lib/core/months';
import type { IncomeRent } from '@/lib/income/propertyIncome';
import type { StayAmountLike } from '@/lib/clients/stayAmounts';
import type { OtherPropertyIncome, TaxpayerPropInput } from '@/lib/accounting/taxpayerIncome';
import { NOA_ACTIONS, sign, validateAction, newJti, recordFieldsHash, type NoaActionPayload } from './proposal';
import { markRecord, isMark, type MarkKind } from './markRecords';

/** Η απάντηση όταν ζητείται εγγραφή που δεν υπάρχει (ή δεν είναι του χρήστη). */
export const NO_RECORD = 'Δεν υπάρχει εγγραφή για αυτό.';

// ── ΟΙ ΟΡΙΣΜΟΙ ───────────────────────────────────────────────────────────────
// Αυστηρά σχήματα (`strict: true`): κάθε πεδίο υποχρεωτικό, κανένα επιπλέον. Τα
// προαιρετικά δηλώνονται ως `null`.
const str = (description: string) => ({ type: 'string', description }) as const;
const strOrNull = (description: string) => ({ type: ['string', 'null'], description }) as const;
const PROPERTY_ID = str('Το id του ακινήτου από τη λίστα «ΑΚΙΝΗΤΑ ΓΙΑ ΤΑ ΕΡΓΑΛΕΙΑ», ή «current» για το τρέχον.');
const YEAR = { type: 'integer', description: 'Φορολογικό έτος, π.χ. το τρέχον έτος του «ΣΗΜΕΡΑ».' } as const;

/** Τα αναγνωριστικά του μητρώου ισχύος, σε σταθερή σειρά. */
const LAW_IDS = REGULATED.map(r => r.id);

export const RECORD_KINDS = ['expense', 'bill', 'rent', 'stay', 'reminder', 'tax'] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

export const NOA_TOOLS: readonly Anthropic.Tool[] = Object.freeze([
  {
    name: 'get_property_facts',
    description: 'Τα στοιχεία ενός ακινήτου του χρήστη (τύπος, εμβαδόν, αξίες, έτος κατασκευής, ποσοστό, κατάσταση), όπως τα γράφει η εφαρμογή.',
    strict: true,
    input_schema: { type: 'object', properties: { property_id: PROPERTY_ID }, required: ['property_id'], additionalProperties: false },
  },
  {
    name: 'get_enfia',
    description: 'Ο ΕΝΦΙΑ ενός ακινήτου για ένα έτος, με τις δόσεις και την πηγή του (δηλωμένος, περσινός ή εκτίμηση από το Ε9). Ίδιο ποσό με την Επισκόπηση.',
    strict: true,
    input_schema: { type: 'object', properties: { property_id: PROPERTY_ID, year: YEAR }, required: ['property_id', 'year'], additionalProperties: false },
  },
  {
    name: 'get_rent_tax',
    description: 'Ο φόρος εισοδήματος από ενοίκια του χρήστη για ένα έτος: μεικτά, φορολογητέο, φόρος και μερίδιο ανά ακίνητο. Ίδιος υπολογισμός με τη Σύγκριση και τη Λογιστική.',
    strict: true,
    input_schema: { type: 'object', properties: { year: YEAR }, required: ['year'], additionalProperties: false },
  },
  {
    name: 'list_deadlines',
    description: 'Οι φορολογικές προθεσμίες των ακινήτων του χρήστη σε ένα διάστημα, από το φορολογικό ημερολόγιο της εφαρμογής (ίδιες με το Ημερολόγιο).',
    strict: true,
    input_schema: {
      type: 'object',
      properties: { from: { type: 'string', format: 'date', description: 'Από (ΕΕΕΕ-ΜΜ-ΗΗ).' }, to: { type: 'string', format: 'date', description: 'Έως (ΕΕΕΕ-ΜΜ-ΗΗ).' } },
      required: ['from', 'to'], additionalProperties: false,
    },
  },
  {
    name: 'find_records',
    description: 'Αναζήτηση στις εγγραφές του χρήστη: δαπάνες (expense), λογαριασμοί (bill), δόσεις ενοικίου (rent), διαμονές (stay), υπενθυμίσεις (reminder), φορολογικές προθεσμίες του Ημερολογίου (tax). Επιστρέφει έως οκτώ, με id για το propose_action.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: [...RECORD_KINDS] },
        query: str('Λέξεις ή έτος/μήνας (ΕΕΕΕ ή ΕΕΕΕ-ΜΜ). Κενό για τις πιο πρόσφατες.'),
      },
      required: ['kind', 'query'], additionalProperties: false,
    },
  },
  {
    name: 'cite_law',
    description: 'Τι ισχύει για έναν κανόνα του μητρώου ισχύος της εφαρμογής (προθεσμίες, ποσά, προϋποθέσεις, όπου υπάρχουν), με την επίσημη πηγή και το διάστημα ισχύος του.',
    strict: true,
    input_schema: { type: 'object', properties: { id: { type: 'string', enum: LAW_IDS } }, required: ['id'], additionalProperties: false },
  },
  {
    name: 'propose_action',
    description: 'Προτείνει ενέργεια που ο χρήστης επιβεβαιώνει με ένα πάτημα. ΔΕΝ εκτελεί τίποτα. Για mark_* χρειάζεται record_id από το find_records. Δεν υπάρχει υποβολή στην ΑΑΔΕ, διαγραφή, πληρωμή ή αλλαγή συνδρομής.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: [...NOA_ACTIONS] },
        property_id: strOrNull('Το ακίνητο (ή «current»). Υποχρεωτικό για add_reminder, add_expense, draft_rent_adjustment.'),
        record_id: strOrNull('Το id της εγγραφής από το find_records, για mark_tax_done, mark_stays_declared, mark_rent_paid.'),
        title: strOrNull('Τίτλος υπενθύμισης ή περιγραφή δαπάνης.'),
        date: strOrNull('Ημερομηνία ΕΕΕΕ-ΜΜ-ΗΗ.'),
        amount: { type: ['number', 'null'], description: 'Ποσό δαπάνης όπως το είπε ο χρήστης.' },
        percent: { type: ['number', 'null'], description: 'Ποσοστό αναπροσαρμογής όπως το είπε ο χρήστης ή ο όρος του μισθωτηρίου.' },
      },
      required: ['action', 'property_id', 'record_id', 'title', 'date', 'amount', 'percent'],
      additionalProperties: false,
    },
  },
] as Anthropic.Tool[]);

// ── ΤΟ ΑΠΟΤΕΛΕΣΜΑ ───────────────────────────────────────────────────────────

/** Η κάρτα επιβεβαίωσης όπως τη δείχνει ο πελάτης. */
export interface NoaProposal {
  /** Η υπογεγραμμένη πρόταση· ο πελάτης τη στέλνει πίσω αυτούσια. */
  token: string;
  action: NoaActionPayload['action'];
  /** Μία πρόταση: τι θα γίνει. */
  summary: string;
  /** Τα πεδία, ήδη μορφοποιημένα. */
  fields: { label: string; value: string }[];
}

export interface ToolOutcome {
  /** Το κείμενο που διαβάζει το μοντέλο. Κάθε αριθμός του είναι επιτρεπτός στην απάντηση. */
  text: string;
  source?: NoaSource;
  calc?: NoaCalcRow[];
  proposal?: NoaProposal;
  isError?: boolean;
}

export interface ToolCtx {
  db: SupabaseClient;
  userId: string;
  /** Το τρέχον ακίνητο της οθόνης, αφού ελέγχθηκε ότι είναι του χρήστη. */
  propertyId: string | null;
  today: string;
}

const lines = (rows: { label: string; value: string }[]) => rows.map(r => `${r.label}: ${r.value}`).join('\n');
const fail = (text = NO_RECORD): ToolOutcome => ({ text, isError: true });

type PropRow = {
  id: string; name: string; prop_type: string | null; address: string | null; sqm: number | null;
  value: number | null; obj_value: number | null; year_built: number | null; floor: string | null;
  ownership: number | null; postal_code: string | null; enfia: number | null;
  status: string | null; status_detail: string | null; rental_mode: string | null;
};
const PROP_COLUMNS = 'id,name,prop_type,address,sqm,value,obj_value,year_built,floor,ownership,postal_code,enfia,status,status_detail,rental_mode';

async function ownProperty(ctx: ToolCtx, raw: unknown): Promise<PropRow | null> {
  const id = raw === 'current' || raw == null || raw === '' ? ctx.propertyId : String(raw);
  if (!id) return null;
  return properties.one<PropRow>(ctx.db, id, PROP_COLUMNS, ctx.userId);
}

const yearOk = (y: unknown): y is number => Number.isInteger(y) && (y as number) >= 2015 && (y as number) <= 2100;

// ── ΤΑ ΣΤΟΙΧΕΙΑ ΤΟΥ ΑΚΙΝΗΤΟΥ ────────────────────────────────────────────────

function factFields(p: PropRow): { label: string; value: string }[] {
  const f: { label: string; value: string }[] = [{ label: 'Όνομα', value: p.name }];
  if (p.prop_type) f.push({ label: 'Τύπος', value: propertyTypeLabel(p.prop_type) });
  if (p.address) f.push({ label: 'Διεύθυνση', value: p.address });
  if (Number(p.sqm) > 0) f.push({ label: 'Εμβαδόν', value: `${fn(Number(p.sqm))} τ.μ.` });
  if (Number(p.obj_value) > 0) f.push({ label: 'Αντικειμενική αξία', value: fe(Number(p.obj_value)) });
  if (Number(p.value) > 0) f.push({ label: 'Εμπορική αξία', value: fe(Number(p.value)) });
  if (Number(p.year_built) > 0) f.push({ label: 'Έτος κατασκευής', value: String(p.year_built) });
  if (p.floor != null && p.floor !== '') f.push({ label: 'Όροφος', value: String(p.floor) });
  if (p.ownership != null) f.push({ label: 'Ποσοστό ιδιοκτησίας', value: fpRate(Number(p.ownership)) });
  f.push({ label: 'Κατάσταση', value: statusLabel(p) });
  return f;
}

async function getPropertyFacts(ctx: ToolCtx, input: { property_id: string }): Promise<ToolOutcome> {
  const p = await ownProperty(ctx, input.property_id);
  if (!p) return fail();
  const fields = factFields(p);
  return {
    text: lines(fields),
    source: { id: `property:${p.id}`, kind: 'record', label: `Ακίνητο · ${p.name}`, title: p.name, fields, open: { tab: 'overview', label: 'Άνοιγμα ακινήτου' } },
  };
}

// ── Ο ΕΝΦΙΑ ─────────────────────────────────────────────────────────────────

async function getEnfia(ctx: ToolCtx, input: { property_id: string; year: number }): Promise<ToolOutcome> {
  if (!yearOk(input.year)) return fail('Το έτος δεν είναι έγκυρο.');
  const p = await ownProperty(ctx, input.property_id);
  if (!p) return fail();
  const [stored, all] = await Promise.all([
    settings.section<Partial<EnfiaSettings>>(ctx.db, p.id, 'services', ctx.userId),
    properties.listWithError<{ id: string; client_id: string | null }>(ctx.db, ctx.userId, { columns: 'id,client_id' }),
  ]);
  const counts = all.error ? undefined : (await readEnfiaCounts(ctx.db, ctx.userId, all.rows)).counts.get(p.id);
  const s: EnfiaSettings = { ...ENFIA_DEFAULTS, ...(stored ?? {}) } as EnfiaSettings;
  const e = enfiaYear(s, input.year, {
    stored: p.enfia, value: p.value, objValue: p.obj_value == null ? null : Number(p.obj_value),
    sqm: p.sqm, yearBuilt: p.year_built, floor: p.floor, propType: p.prop_type,
    ownershipPct: p.ownership == null ? null : Number(p.ownership), postalCode: p.postal_code,
    instalmentCounts: counts,
  });
  const fields = factFields(p).filter(f => f.label !== 'Κατάσταση' && f.label !== 'Εμπορική αξία');
  const source: NoaSource = {
    id: `e9:${p.id}`, kind: 'record', label: `Ε9 · ${p.name}`,
    title: `Ε9 · ${p.prop_type ? `${propertyTypeLabel(p.prop_type)}, ` : ''}${p.name}`,
    fields,
    note: e.annual > 0 ? `Από εδώ βγήκε ο ΕΝΦΙΑ ${input.year}: ${fe(e.annual)} (${e.label}).` : undefined,
    open: { tab: 'accounting', label: 'Άνοιγμα στη Λογιστική' },
  };
  if (!(e.annual > 0)) return { text: `ΕΝΦΙΑ ${input.year}: ${NO_RECORD}`, source };
  const first = e.instalments[0], last = e.instalments[e.instalments.length - 1];
  const calc: NoaCalcRow[] = [
    { label: 'Πηγή', value: e.label },
    { label: 'Δόσεις', value: String(e.instalments.length) },
    ...(first ? [{ label: `Πρώτη δόση (${first.label})`, value: fe(first.amount) }] : []),
    ...(last && last !== first ? [{ label: `Τελευταία δόση (${last.label})`, value: fe(last.amount) }] : []),
    { label: `ΕΝΦΙΑ ${input.year}`, value: fe(e.annual), total: true },
  ];
  const text = [
    `ΕΝΦΙΑ ${input.year}: ${fe(e.annual)}`,
    `Πηγή: ${e.label}`,
    `Δόσεις: ${e.instalments.length}${e.datesConfirmed ? '' : ' (οι ενδιάμεσες ημερομηνίες είναι προβολή του περσινού)'}`,
    ...e.instalments.map(i => `${i.no}η δόση ${i.label}: ${fe(i.amount)}`),
  ].join('\n');
  return { text, source, calc };
}

// ── Ο ΦΟΡΟΣ ΕΝΟΙΚΙΩΝ ────────────────────────────────────────────────────────
// Τα ίδια στοιχεία με το usePropertyRentTax της οθόνης, από τον διακομιστή.

type TaxPropRow = TaxpayerPropInput & { name: string; target_rent: number | null };

async function getRentTax(ctx: ToolCtx, input: { year: number }): Promise<ToolOutcome> {
  if (!yearOk(input.year)) return fail('Το έτος δεν είναι έγκυρο.');
  const db = ctx.db, userId = ctx.userId, year = input.year;
  const prof = await billing.profileOutcome<{ profile_type: string | null }>(db, userId, 'profile_type');
  if (prof.error) return fail('Τα στοιχεία δεν διαβάστηκαν τώρα.');
  const pro = prof.data?.profile_type === 'professional';
  const [props, tenants, rents, stays, rc, owners] = await Promise.all([
    properties.listWithError<TaxPropRow>(db, userId, { columns: 'id,name,target_rent,rental_mode,status_detail,client_id,ownership' }),
    tenantStore.currentByProperty<{ property_id: string; monthly_rent: number | null; e_payment: boolean | null }>(db, userId, 'monthly_rent,e_payment'),
    rentStore.ofUserWithError<IncomeRent & { property_id: string }>(db, userId, `property_id,${rentStore.INCOME_COLUMNS}`, { year }),
    stayStore.ofUserWithError<StayAmountLike & { property_id: string }>(db, userId, stayStore.PORTFOLIO_COLUMNS),
    db.from('rent_config').select('property_id,actual_rent,target_rent').eq('user_id', userId),
    pro ? db.from('clients').select('id').eq('user_id', userId).eq('type', 'owner') : Promise.resolve({ data: null, error: null }),
  ]);
  // Μισή ανάγνωση δίνει λάθος μερίδιο στα υπόλοιπα ακίνητα: καλύτερα καμία απάντηση.
  if (props.error || rents.error || stays.error || rc.error || owners.error) return fail('Τα στοιχεία δεν διαβάστηκαν τώρα.');
  if (!props.rows.length) return fail();
  const rcById = new Map(((rc.data || []) as { property_id: string | null; actual_rent: number | null; target_rent: number | null }[])
    .filter(r => !!r.property_id).map(r => [r.property_id as string, r]));
  const income = new Map<string, OtherPropertyIncome>(props.rows.map(p => {
    const t = tenants.get(p.id);
    return [p.id, {
      rents: rents.rows.filter(r => r.property_id === p.id),
      stays: stays.rows.filter(st => st.property_id === p.id),
      leaseMonthly: Number(t?.monthly_rent) || null, leases: t?.leases,
      targetMonthly: targetMonthlyOf(rcById.get(p.id), p.target_rent),
      viaBank: t ? t.e_payment !== false : true,
    }];
  }));
  const ownerIds = owners.data ? new Set((owners.data as { id: string }[]).map(r => r.id)) : null;
  const anchor = props.rows.find(p => p.id === ctx.propertyId) ?? props.rows[0];
  const r = propertyRentTax({
    props: props.rows, propertyId: anchor.id, ownerClientIds: taxpayerScope(pro ? 'professional' : 'individual', ownerIds),
    income, year, today: ctx.today,
  });
  const c = r.consolidated;
  const nameOf = new Map(props.rows.map(p => [p.id, p.name]));
  const shares = c.perProperty.filter(s => s.annualRent > 0);
  // ΤΑ ΒΡΑΧΥΧΡΟΝΙΑ ΤΟΥ ΑΡΘΡΟΥ 39Α ΔΕΝ ΕΧΟΥΝ ΠΟΣΟ ΦΟΡΟΥ: λέγεται ποια είναι και γιατί.
  const strNote = r.strBusinessIds.length
    ? `${r.strBusinessIds.map(id => nameOf.get(id) ?? id).join(', ')}: ${STR_BUSINESS_LABELS.note()}` : '';
  if (!shares.length) return { text: strNote || `Φόρος ενοικίων ${year}: ${NO_RECORD}` };
  const calc: NoaCalcRow[] = [
    { label: 'Μεικτά ενοίκια', value: fe(c.totalAnnualRent) },
    { label: 'Φορολογητέο', value: fe(c.totalTaxable) },
    ...shares.map(s => ({ label: `Μερίδιο · ${nameOf.get(s.id) ?? ''}`.trim(), value: fe(s.taxShare) })),
    { label: `Φόρος ενοικίων ${year}`, value: fe(c.totalTax), total: true },
  ];
  const fields = shares.map(s => ({ label: nameOf.get(s.id) ?? s.id, value: `${fe(s.annualRent)} μεικτά` }));
  return {
    text: [
      `Φόρος ενοικίων ${year}: ${fe(c.totalTax)}`,
      `Μεικτά: ${fe(c.totalAnnualRent)}`, `Φορολογητέο: ${fe(c.totalTaxable)}`,
      ...shares.map(s => `${nameOf.get(s.id) ?? s.id}: μεικτά ${fe(s.annualRent)}, φόρος ${fe(s.taxShare)}`),
      strNote,
      r.income.estimated ? 'Το εισόδημα της χρονιάς είναι εν μέρει εκτίμηση (προβολή ή στόχος).' : '',
    ].filter(Boolean).join('\n'),
    source: { id: `renttax:${year}`, kind: 'record', label: `Ενοίκια ${year}`, title: `Εισόδημα από ενοίκια ${year}`, fields, open: { tab: 'accounting', label: 'Άνοιγμα στη Λογιστική' } },
    calc,
  };
}

// ── ΟΙ ΠΡΟΘΕΣΜΙΕΣ ──────────────────────────────────────────────────────────

const ISO = /^\d{4}-\d{2}-\d{2}$/;

async function listDeadlines(ctx: ToolCtx, input: { from: string; to: string }): Promise<ToolOutcome> {
  if (!ISO.test(input.from) || !ISO.test(input.to) || input.from > input.to) return fail('Το διάστημα δεν είναι έγκυρο.');
  const y0 = Number(input.from.slice(0, 4)), y1 = Number(input.to.slice(0, 4));
  if (y1 - y0 > 2) return fail('Το διάστημα είναι έως τρία έτη.');
  const props = await properties.listWithError<{ id: string; status: string | null; status_detail: string | null; rental_mode: string | null }>(
    ctx.db, ctx.userId, { columns: 'id,status,status_detail,rental_mode' });
  if (props.error) return fail('Τα στοιχεία δεν διαβάστηκαν τώρα.');
  const profiles = new Set<PropertyTaxProfile>(props.rows.length ? props.rows.map(p => taxProfileOf(p)) : ['owner']);
  const seen = new Map<string, TaxObligation>();
  for (let y = y0 - 1; y <= y1; y++) for (const prof of profiles) {
    for (const o of greekPropertyTaxObligations(y, prof)) if (o.date >= input.from && o.date <= input.to) seen.set(o.id, o);
  }
  const obs = [...seen.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 30);
  if (!obs.length) return { text: NO_RECORD };
  const text = obs.map(o => `${grDate(o.date)} · ${o.title} (${CONFIDENCE_LABEL[o.confidence]})`).join('\n');
  return {
    text,
    source: { id: `deadlines:${input.from}:${input.to}`, kind: 'record', label: 'Φορολογικό ημερολόγιο', title: 'Φορολογικές προθεσμίες',
      fields: obs.slice(0, 12).map(o => ({ label: grDate(o.date), value: o.title })), open: { tab: 'calendar', label: 'Άνοιγμα στο Ημερολόγιο' } },
  };
}

// ── ΟΙ ΕΓΓΡΑΦΕΣ ─────────────────────────────────────────────────────────────

const flat = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
interface Found { id: string; date: string; label: string; value: string; tab: string; extra?: string }

function matches(q: string, f: Found): boolean {
  const query = flat(q.trim());
  if (!query) return true;
  if (/^\d{4}(-\d{2})?$/.test(query)) return f.date.startsWith(query);
  return query.split(/\s+/).every(w => flat(`${f.label} ${f.extra ?? ''}`).includes(w));
}

async function findRecords(ctx: ToolCtx, input: { kind: RecordKind; query: string }): Promise<ToolOutcome> {
  const { db, userId } = ctx;
  const since = `${Number(ctx.today.slice(0, 4)) - 2}-01-01`;
  let found: Found[] = [];
  if (input.kind === 'expense') {
    const rows = await expenseStore.ledgerOfUser<{ id: string; date: string; description: string | null; amount: number; category: string | null; paid: boolean | null }>(db, userId, since, 'id,date,description,amount,category,paid');
    found = rows.map(r => ({ id: r.id, date: r.date, label: r.description || r.category || 'Δαπάνη', value: fe(Number(r.amount) || 0), tab: 'finances', extra: r.category ?? '' }));
  } else if (input.kind === 'bill') {
    const rows = await billStore.ofUser<{ id: string; name: string; category: string | null; amount: number | null; paid: boolean | null; due_date: string | null }>(db, userId, 'id,name,category,amount,paid,due_date');
    found = rows.map(r => ({ id: r.id, date: r.due_date ?? '', label: r.name, value: `${fe(Number(r.amount) || 0)}${r.paid ? ' · πληρωμένος' : ' · ανοιχτός'}`, tab: 'finances', extra: r.category ?? '' }));
  } else if (input.kind === 'rent') {
    const rows = await rentStore.ofUser<{ id: string; property_id: string; period_year: number; period_month: number; amount: number | null; paid: boolean | null; due_date: string | null }>(db, userId, 'id,property_id,period_year,period_month,amount,paid,due_date');
    found = rows.map(r => ({
      id: r.id, date: r.due_date ?? `${r.period_year}-${String(r.period_month).padStart(2, '0')}-01`,
      label: `Ενοίκιο ${MONTHS_GEN[(r.period_month || 1) - 1]} ${r.period_year}`,
      value: `${fe(Number(r.amount) || 0)}${r.paid ? ' · εισπράχθηκε' : ' · ανείσπρακτο'}`, tab: 'tenant', extra: r.paid ? 'πληρωμενο' : 'απληρωτο ανεισπρακτο',
    }));
  } else if (input.kind === 'stay') {
    const rows = await stayStore.ofUser<{ id: string; check_in: string; check_out: string | null; total: number | null; channel: string | null; declared_at: string | null }>(db, userId, 'id,check_in,check_out,total,channel,declared_at');
    found = rows.map(r => ({
      id: r.id, date: r.check_in, label: `Διαμονή ${grDate(r.check_in)}${r.check_out ? ` έως ${grDate(r.check_out)}` : ''}`,
      value: `${fe(Number(r.total) || 0)}${r.declared_at ? ' · δηλώθηκε' : ' · αδήλωτη'}`, tab: 'clients', extra: `${r.channel ?? ''} ${r.declared_at ? 'δηλωμενη' : 'αδηλωτη'}`,
    }));
  } else {
    const to = `${Number(ctx.today.slice(0, 4)) + 1}-12-31`;
    const res = await calendar.ofUserInRangeWithError<{ id: string; title: string; event_date: string; category: string; status: string | null }>(db, userId, since, to, 'id,title,event_date,category,status');
    if (res.error) return fail('Τα στοιχεία δεν διαβάστηκαν τώρα.');
    const wantTax = input.kind === 'tax';
    found = res.rows.filter(r => (calendar.canonicalCategory(r.category) === 'tax') === wantTax).map(r => ({
      id: r.id, date: r.event_date, label: r.title, value: `${grDate(r.event_date)} · ${r.status === 'paid' ? 'ολοκληρώθηκε' : 'εκκρεμεί'}`, tab: 'calendar',
    }));
  }
  found = found.filter(f => matches(input.query, f)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  if (!found.length) return { text: NO_RECORD };
  const text = found.map(f => `id=${f.id} · ${f.label} · ${f.value}`).join('\n');
  const first = found[0];
  return {
    text,
    source: { id: `${input.kind}:${first.id}`, kind: 'record', label: first.label, title: first.label,
      fields: found.map(f => ({ label: f.label, value: f.value })), open: { tab: first.tab, label: 'Άνοιγμα' } },
  };
}

// ── ΟΙ ΝΟΜΟΙ ────────────────────────────────────────────────────────────────

function citeLaw(ctx: ToolCtx, input: { id: string }): ToolOutcome {
  const r = REGULATED.find(x => x.id === input.id);
  if (!r) return fail();
  const validity = `${grDate(r.validFrom)} έως ${r.validTo ? grDate(r.validTo) : 'χωρίς λήξη'}`;
  // Και τι λέει ο κανόνας, από τις σταθερές των οδηγών (lib/assistant/lawFacts.ts).
  const fact = lawFact(r.id, ctx.today);
  return {
    text: [r.label, ...(fact ? [`Τι ισχύει: ${fact}`] : []), `Ισχύς: ${validity}`, `Πηγή: ${r.source}`].join('\n'),
    // Το `href` ανοίγει την επίσημη πηγή από την αριθμημένη ετικέτα (lib/assistant/citations.ts).
    source: { id: `law:${r.id}`, kind: 'law', label: r.label, title: r.label, fields: [{ label: 'Ισχύς', value: validity }, { label: 'Πηγή', value: r.source }], href: r.source },
  };
}

// ── Η ΠΡΟΤΑΣΗ ───────────────────────────────────────────────────────────────

const ACTION_WORDS: Record<NoaActionPayload['action'], string> = {
  add_reminder: 'Νέα υπενθύμιση',
  mark_tax_done: 'Η προθεσμία σημειώνεται ολοκληρωμένη',
  mark_stays_declared: 'Η διαμονή σημειώνεται δηλωμένη',
  mark_rent_paid: 'Η δόση σημειώνεται εισπραγμένη',
  add_expense: 'Νέα δαπάνη',
  draft_rent_adjustment: 'Σχέδιο ειδοποίησης αναπροσαρμογής',
};

async function proposeAction(ctx: ToolCtx, input: NoaActionPayload): Promise<ToolOutcome> {
  const mark = isMark(input.action);
  const p: NoaActionPayload = {
    action: input.action,
    // Στα mark_* ο τίτλος και το ακίνητο ΔΕΝ έρχονται από το μοντέλο: τα πεδία
    // της κάρτας βγαίνουν από την ίδια την εγγραφή (markRecords.ts).
    property_id: mark ? null : input.property_id === 'current' || input.property_id == null ? ctx.propertyId : input.property_id,
    record_id: input.record_id ?? null, title: mark ? null : input.title?.trim() || null, date: input.date ?? null,
    amount: mark ? null : input.amount ?? null, percent: mark ? null : input.percent ?? null,
    jti: newJti(), fields_hash: null,
  };
  const bad = validateAction(p);
  if (bad) return fail(`Η πρόταση δεν στάλθηκε: ${bad}.`);
  let fields: { label: string; value: string }[] = [];
  if (mark) {
    // Η εγγραφή πρέπει να είναι του χρήστη· αλλιώς καμία πρόταση.
    const rec = await markRecord(ctx.db, ctx.userId, p.action as MarkKind, p.record_id!);
    if (!rec) return fail();
    if (rec.alreadyDone) return { text: 'Η εγγραφή είναι ήδη σε αυτή την κατάσταση. Δεν χρειάζεται ενέργεια.' };
    fields = rec.fields;
    p.fields_hash = recordFieldsHash(fields);
    if (p.date) fields.push({ label: 'Ημερομηνία είσπραξης', value: grDate(p.date) });
  } else {
    // Το ακίνητο ελέγχεται ΚΑΙ εδώ: δεν προτείνεται ενέργεια σε ξένο ακίνητο.
    if (p.property_id) {
      const prop = await ownProperty(ctx, p.property_id);
      if (!prop) return fail();
      fields.push({ label: 'Ακίνητο', value: prop.name });
    }
    if (p.title) fields.push({ label: p.action === 'add_expense' ? 'Περιγραφή' : 'Τίτλος', value: p.title });
    if (p.date) fields.push({ label: 'Ημερομηνία', value: grDate(p.date) });
    if (p.amount != null) fields.push({ label: 'Ποσό', value: fe(p.amount) });
    if (p.percent != null) fields.push({ label: 'Ποσοστό', value: fpRate(p.percent) });
  }
  const token = sign('proposal', ctx.userId, p);
  if (!token) return fail('Η πρόταση δεν είναι διαθέσιμη αυτή τη στιγμή.');
  const summary = ACTION_WORDS[p.action];
  return {
    text: `Η πρόταση «${summary}» εμφανίζεται στον χρήστη με «Επιβεβαίωση» και «Ακύρωση». ΔΕΝ έχει εκτελεστεί: πες του ότι περιμένει το πάτημά του.\n${lines(fields)}`,
    proposal: { token, action: p.action, summary, fields },
  };
}

// ── Ο ΔΙΑΝΟΜΕΑΣ ─────────────────────────────────────────────────────────────

/** Εκτελεί ένα εργαλείο. Ποτέ δεν πετάει: ένα σφάλμα γίνεται `isError`. */
export async function runTool(name: string, input: unknown, ctx: ToolCtx): Promise<ToolOutcome> {
  const i = (input ?? {}) as Record<string, unknown>;
  try {
    switch (name) {
      case 'get_property_facts': return await getPropertyFacts(ctx, i as { property_id: string });
      case 'get_enfia': return await getEnfia(ctx, i as { property_id: string; year: number });
      case 'get_rent_tax': return await getRentTax(ctx, i as { year: number });
      case 'list_deadlines': return await listDeadlines(ctx, i as { from: string; to: string });
      case 'find_records':
        if (!RECORD_KINDS.includes(i.kind as RecordKind)) return fail('Άγνωστο είδος εγγραφής.');
        return await findRecords(ctx, { kind: i.kind as RecordKind, query: typeof i.query === 'string' ? i.query : '' });
      case 'cite_law': return citeLaw(ctx, i as { id: string });
      case 'propose_action': return await proposeAction(ctx, i as unknown as NoaActionPayload);
      default: return fail('Άγνωστο εργαλείο.');
    }
  } catch {
    return fail('Τα στοιχεία δεν διαβάστηκαν τώρα.');
  }
}

/** Το περιεχόμενο του `tool_result`: αποτέλεσμα αναζήτησης με παραπομπές όταν υπάρχει πηγή. */
export function toolResultContent(o: ToolOutcome): Anthropic.ToolResultBlockParam['content'] {
  if (!o.source || o.isError) return o.text;
  return [{
    type: 'search_result',
    source: `properwise:${o.source.id}`,
    title: o.source.label,
    content: [{ type: 'text', text: o.text }],
    citations: { enabled: true },
  }];
}
