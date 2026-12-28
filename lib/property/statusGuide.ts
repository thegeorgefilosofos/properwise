// ═══════════════════════════════════════════════════════════════════════════
// «ΤΙ ΙΣΧΥΕΙ ΓΙΑ ΣΕΝΑ»: ΛΙΓΑ ΣΗΜΕΙΑ ΑΝΑ ΚΑΤΑΣΤΑΣΗ, ΤΟ ΚΑΘΕΝΑ ΜΕ ΠΗΓΗ
// ─────────────────────────────────────────────────────────────────────────
// Το σχέδιο (lib/property/plan.ts) λέει ΤΙ ΣΕΙΡΑ να ακολουθήσεις. Εδώ μένουν
// τα τρία έως πέντε πράγματα που ισχύουν ήδη για αυτό το ακίνητο, σήμερα: ένα
// ποσό, μια προθεσμία, ένα κίνητρο. Το καθένα με την επόμενη ενέργεια, τη
// νομική του πηγή και την ημερομηνία που ελέγχθηκε η πηγή.
//
// ΚΑΜΙΑ ΔΕΥΤΕΡΗ ΑΡΙΘΜΗΤΙΚΗ. Ο ΕΝΦΙΑ βγαίνει από το `enfiaYear`, το ποσοστό της
// ασφαλισμένης κατοικίας από το `enfiaReductionPct`, οι όροι της τριετούς
// απαλλαγής από το `VACANT_TERMS`, οι δόσεις από το `DEBT_INSTALMENTS`, η
// προθεσμία της δήλωσης από το φορολογικό ημερολόγιο, τα όρια ισχύος από το
// μητρώο ισχύος. Εδώ γράφονται μόνο λέξεις και η επιλογή του τι δείχνεται.
//
// ΚΑΘΑΡΗ ΣΥΝΑΡΤΗΣΗ. Η ημέρα δίνεται ως όρισμα: τα tests είναι ντετερμινιστικά.
// ═══════════════════════════════════════════════════════════════════════════
import { enfiaYear, type EnfiaSettings, type EnfiaFacts } from '@/lib/facts/enfia';
import { enfiaReductionPct, enfiaReductionInForce, enfiaTypeBlock, enfiaIsAuxiliary } from '@/lib/billing/enfia';
import { regulated, type Regulated } from '@/lib/legal/validity';
import { VACANT_TERMS } from '@/lib/accounting/updates2026';
import { DEBT_INSTALMENTS } from '@/lib/legal/enforcement/numbers';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_FROM, RENO_39B_TO, RENO_39B_LAW, RENO_39B_EXTENSION } from '@/lib/accounting/renovation39b';
import { CAPITAL_GAINS_RATE } from '@/lib/accounting/transfer';
import { UNCOLLECTED_RENT_RULE } from '@/lib/accounting/dossier';
import { E2_USE } from '@/lib/billing/e2';
import { E2_POWER_SUPPLY_DIGITS } from '@/lib/property/powerSupply';
import { fe, feWhole, fpRate, grDate } from '@/lib/core/format';
import { guideFact } from './guideFacts';
import type { PropertyStatus } from './status';
import type { DisputeKind } from './plan';

export type GuideId =
  | 'enfia' | 'e2-vacant' | 'vacant-exemption' | 'enfia-insurance'
  | 'uncollected-rent' | 'evidence' | 'debt-instalments'
  | 'reno-39b' | 'capital-gains';

/** Η πηγή ενός σημείου, όπως τη γράφει η οθόνη. */
export interface GuideSource {
  /** Η διάταξη ή η απόφαση, όπως παραπέμπεται. */
  law: string;
  /** Η επίσημη σελίδα ή το ΦΕΚ. */
  href: string;
  /** Πότε ελέγχθηκε η πηγή (ISO)· `null` όταν δεν την έχει ανοίξει ακόμη κανείς. */
  asOf: string | null;
  /** Ποιος την έλεγξε. `null` μαζί με `asOf: null`: «προς επιβεβαίωση». */
  by: 'human' | 'tool' | null;
}

export type GuideVars = Record<string, string | number | boolean | null>;

export interface GuideItem {
  id: GuideId;
  title: string;
  /** Η ΜΙΑ επόμενη ενέργεια, σε προστακτική ή σε μία φράση. */
  next: string;
  /** Η εξήγηση, πίσω από το άνοιγμα. */
  detail: string;
  /** Το ποσό του σημείου, από τη μηχανή· `null` όταν δεν υπάρχει. */
  amount: number | null;
  /** Τα δεδομένα από τα οποία γράφεται το κείμενο στις δύο γλώσσες. */
  vars: GuideVars;
  source: GuideSource;
}

export interface GuideInput {
  status: PropertyStatus;
  /** Η ημέρα (ISO, ώρα Αθήνας). */
  today: string;
  disputeKind?: DisputeKind;
  /** Ό,τι χρειάζεται η μηχανή του ΕΝΦΙΑ· `null` όταν δεν φόρτωσε ακόμη. */
  enfia?: { settings: EnfiaSettings; facts: EnfiaFacts } | null;
  sqm?: number | null;
  propType?: string | null;
}

const sourceOf = (r: Regulated, law: string): GuideSource => ({
  law,
  href: r.source,
  asOf: r.checkedAt ?? r.toolReadAt ?? null,
  by: r.checkedAt ? 'human' : r.toolReadAt ? 'tool' : null,
});

const pos = (v: unknown): number => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const NOT_A_HOME = new Set(['office', 'shop']);
/** Οι εκπτώσεις και τα κίνητρα κατοικίας δεν αφορούν κατάστημα, γραφείο, γη ή βοηθητικό χώρο. */
const isHomeOrUnknown = (propType: string | null | undefined): boolean => {
  const t = String(propType ?? '').toLowerCase();
  return !(enfiaTypeBlock(t) || enfiaIsAuxiliary(t) || NOT_A_HOME.has(t));
};

// ── Τα κείμενα στα ελληνικά. Τα αγγλικά: lib/i18n/en/app/plan.ts (`guide`). ──

export type GuideText = Pick<GuideItem, 'title' | 'next' | 'detail'>;

const BASIS_GR: Record<string, string> = {
  declared: 'Από το ποσό που έγραψες.',
  lastYear: 'Από το περσινό εκκαθαριστικό.',
  estimate: 'Εκτίμηση από τα στοιχεία του ακινήτου.',
};

export const GUIDE_TEXT_GR: Record<GuideId, (v: GuideVars) => GuideText> = {
  enfia: v => ({
    title: v.amount != null ? `ΕΝΦΙΑ ${v.year}: ${fe(Number(v.amount))}` : 'Ο ΕΝΦΙΑ οφείλεται κανονικά',
    next: v.amount != null ? 'Πλήρωσε τις δόσεις όπως έρχονται.' : 'Γράψε το ποσό του εκκαθαριστικού στο ακίνητο.',
    detail: `Ο φόρος βαραίνει την ιδιοκτησία, όχι τη χρήση: τρέχει και όταν το ακίνητο δεν αποδίδει. ${BASIS_GR[String(v.basis)] ?? ''}`.trim(),
  }),
  'e2-vacant': v => ({
    title: `Στο Ε2 γράφεται «${v.word}»`,
    next: `Δώσε στον λογιστή τα ${v.digits} πρώτα ψηφία του αριθμού παροχής ρεύματος.`,
    detail: 'Το κενό ακίνητο δηλώνεται κανονικά. Ο αριθμός παροχής γράφεται ακόμη κι αν το ρεύμα είναι κομμένο.',
  }),
  'vacant-exemption': v => ({
    title: `Ενοίκιο αφορολόγητο για ${v.months} μήνες`,
    next: `Μακροχρόνια μίσθωση ${v.minYears} ετών, υπογεγραμμένη ως ${grDate(String(v.until))}.`,
    detail: [
      v.fits === true ? `Τα ${v.sqm} τ.μ. είναι μέσα στο όριο των ${v.maxSqm} τ.μ.`
        : v.fits === false ? `Πάνω από ${v.maxSqm} τ.μ. ισχύει μόνο αν ο ενοικιαστής έχει τουλάχιστον ${v.children} εξαρτώμενα τέκνα.`
        : `Όριο ${v.maxSqm} τ.μ., με ${v.childSqm} τ.μ. επιπλέον για κάθε τέκνο του ενοικιαστή πέρα από το ${v.childrenBefore}ο.`,
      `Θέλει το ακίνητο να δηλωνόταν κενό τα ${v.vacantYears} προηγούμενα έτη ή μόνο σε βραχυχρόνια μίσθωση το προηγούμενο.`,
    ].join(' '),
  }),
  'enfia-insurance': v => ({
    title: `Ασφαλισμένη κατοικία: ${v.upTo ? 'έως ' : ''}${fpRate(Number(v.pct))} λιγότερος ΕΝΦΙΑ`,
    next: 'Κάνε την αίτηση στο myPROPERTY. Γίνεται κάθε χρόνο.',
    detail: 'Θέλει κάλυψη για σεισμό, πυρκαγιά και πλημμύρα. Διάβασε και τον όρο του συμβολαίου για ακίνητο που μένει ακατοίκητο.',
  }),
  'uncollected-rent': v => ({
    title: 'Ανείσπρακτα: εκτός φόρου μόνο με δικαστική ενέργεια',
    next: `Διαταγή που έχει εκδοθεί ή αγωγή που έχει επιδοθεί ως ${grDate(String(v.by))}.`,
    detail: `${UNCOLLECTED_RENT_RULE} Στο Ε2 μπαίνουν στη δική τους στήλη.${v.announced ? ' Η ημερομηνία είναι η αναμενόμενη του φορολογικού ημερολογίου.' : ''}`,
  }),
  evidence: () => ({
    title: 'Τα στοιχεία στον Φάκελο',
    next: 'Ανέβασε μισθωτήριο, δήλωση μίσθωσης και κινήσεις λογαριασμού.',
    detail: 'Δικηγόρος και λογιστής θα ζητήσουν απόδειξη της μίσθωσης και του ποσού. Κράτα κάθε όχληση με την ημερομηνία παραλαβής της.',
  }),
  'debt-instalments': v => ({
    title: `Οφειλές σε ΑΑΔΕ και e-ΕΦΚΑ: έως ${v.count} δόσεις`,
    next: `Κάνε την αίτηση ως ${grDate(String(v.applyBy))}.`,
    detail: 'Αφορά οφειλές προς το Δημόσιο, όχι προς τράπεζα ή servicer.',
  }),
  'reno-39b': v => ({
    title: `Μείωση φόρου έως ${feWhole(Number(v.cap))} για την ανακαίνιση`,
    next: 'Πλήρωνε ηλεκτρονικά με παραστατικά στο ΑΦΜ σου.',
    detail: `Μοιράζεται ισόποσα σε ${v.years} έτη, έως ${feWhole(Number(v.perYear))} τον χρόνο, για δαπάνες από ${v.from} έως ${v.to}.`,
  }),
  'capital-gains': v => ({
    title: `Χωρίς φόρο υπεραξίας ως ${grDate(String(v.until))}`,
    next: `Με συμβόλαιο ως τότε δεν πληρώνεις ${fpRate(Number(v.rate))} στο κέρδος.`,
    detail: 'Η αναστολή παρατείνεται με νόμο κάθε φορά. Για μεταβίβαση αργότερα ρώτα τον λογιστή πριν συμφωνήσεις τιμή.',
  }),
};

function item(id: GuideId, vars: GuideVars, source: GuideSource, amount: number | null = null): GuideItem {
  return { id, ...GUIDE_TEXT_GR[id](vars), amount, vars, source };
}

// ── Τα σημεία ─────────────────────────────────────────────────────────────

function enfiaItem(i: GuideInput, year: number): GuideItem {
  const y = i.enfia ? enfiaYear(i.enfia.settings, year, i.enfia.facts) : null;
  const amount = y && y.annual > 0 ? y.annual : null;
  const basis = amount == null ? null : y?.inUse.source ?? null;
  return item('enfia', { year, amount, basis },
    sourceOf(regulated('enfia-coefficients'), 'ΕΝΦΙΑ, Κώδικας Φορολογίας Περιουσίας (ν. 5219/2025)'), amount);
}

function e2VacantItem(): GuideItem {
  return item('e2-vacant', { word: E2_USE.vacant, digits: E2_POWER_SUPPLY_DIGITS },
    sourceOf(guideFact('guide-e2-vacant'), 'Οδηγίες 2 και 8 του εντύπου Ε2 (Φ-01.002/Έκδοση 2026)'));
}

function vacantExemptionItem(i: GuideInput): GuideItem | null {
  const r = regulated('vacant-rental-exemption');
  if (!r.validTo || i.today > r.validTo || !isHomeOrUnknown(i.propType)) return null;
  const t = VACANT_TERMS;
  const sqm = pos(i.sqm);
  const fits = sqm ? sqm <= t.maxSqm : null;
  const children = sqm && sqm > t.maxSqm ? t.childrenBefore + Math.ceil((sqm - t.maxSqm) / t.childSqm) : null;
  return item('vacant-exemption', {
    months: t.months, minYears: t.minLeaseYears, until: r.validTo, sqm: sqm || null, fits, children,
    maxSqm: t.maxSqm, childSqm: t.childSqm, childrenBefore: t.childrenBefore, vacantYears: t.vacantYears,
  }, sourceOf(r, 'Παρ. 91 άρθρου 72 ΚΦΕ, άρθρο 13 παρ. 2 ν. 5355/2026 (ΦΕΚ Α΄ 188/2026)'));
}

function insuranceItem(i: GuideInput, year: number): GuideItem | null {
  if (!isHomeOrUnknown(i.propType) || !enfiaReductionInForce('insurance', year)) return null;
  if (i.enfia?.settings.enfiaReductions?.includes('insurance')) return null;
  const f = i.enfia?.facts;
  const value = pos(i.enfia?.settings.enfiaPropVal) || pos(f?.objValue) || pos(f?.value);
  const pct = enfiaReductionPct('insurance', value, year);
  if (!pct) return null;
  return item('enfia-insurance', { pct, upTo: !value },
    sourceOf(guideFact('guide-enfia-insurance'), 'Απόφαση ΑΑΔΕ Α.1005/2026'));
}

/** Η προθεσμία της δήλωσης που θα περιέχει τα φετινά ανείσπρακτα. */
function incomeReturnDeadline(today: string): { date: string; announced: boolean } | null {
  const y = Number(today.slice(0, 4));
  for (const year of [y, y + 1]) {
    const o = greekPropertyTaxObligations(year, 'owner').find(x => x.kind === 'income-decl');
    if (o && o.date >= today) return { date: o.date, announced: o.confidence !== 'statutory' };
  }
  return null;
}

function uncollectedItem(i: GuideInput): GuideItem | null {
  const d = incomeReturnDeadline(i.today);
  if (!d) return null;
  return item('uncollected-rent', { by: d.date, announced: d.announced },
    sourceOf(guideFact('guide-uncollected-39-4'), 'Άρθρο 39 παρ. 4 ΚΦΕ (ν. 4172/2013), άρθρο 11 ν. 4346/2015'));
}

function evidenceItem(): GuideItem {
  return item('evidence', {},
    sourceOf(regulated('lease-declaration'), 'Δήλωση Πληροφοριακών Στοιχείων Μίσθωσης (ΑΑΔΕ)'));
}

function debtItem(i: GuideInput): GuideItem | null {
  if (i.today > DEBT_INSTALMENTS.applyBy) return null;
  return item('debt-instalments', { count: DEBT_INSTALMENTS.count, applyBy: DEBT_INSTALMENTS.applyBy },
    sourceOf(regulated('debt-120-doseis'), 'Άρθρο 35 ν. 5354/2026 (ΦΕΚ Α΄ 184/2026)'));
}

function renoItem(i: GuideInput): GuideItem | null {
  const r = regulated('renovation-39b');
  if (r.validTo && i.today > r.validTo) return null;
  return item('reno-39b', {
    cap: RENO_39B_CAP, years: RENO_39B_YEARS, perYear: RENO_39B_PER_YEAR, from: RENO_39B_FROM, to: RENO_39B_TO,
  }, sourceOf(r, `${RENO_39B_LAW}. Παράταση: ${RENO_39B_EXTENSION}`));
}

function capitalGainsItem(i: GuideInput): GuideItem | null {
  const r = regulated('capital-gains-suspension');
  if (!r.validTo || i.today > r.validTo) return null;
  return item('capital-gains', { until: r.validTo, rate: CAPITAL_GAINS_RATE * 100 },
    sourceOf(r, 'Παρ. 33 άρθρου 72 ΚΦΕ, άρθρο 13 παρ. 1 ν. 5355/2026 (ΦΕΚ Α΄ 188/2026)'));
}

/**
 * Τα σημεία για αυτό το ακίνητο, σήμερα. Κενή λίστα για τις μισθώσεις και την
 * ιδιοχρησία: εκεί απαντούν οι δικές τους καρτέλες.
 */
export function statusGuide(i: GuideInput): GuideItem[] {
  const year = Number(i.today.slice(0, 4));
  const out: (GuideItem | null)[] = [];
  if (i.status === 'vacant') {
    out.push(enfiaItem(i, year), e2VacantItem(), vacantExemptionItem(i), insuranceItem(i, year));
  } else if (i.status === 'disputed') {
    const kind: DisputeKind = i.disputeKind ?? 'unknown';
    if (kind === 'unpaid_rent' || kind === 'unknown') out.push(uncollectedItem(i), evidenceItem());
    if (kind === 'debt') out.push(debtItem(i));
    // Στην κληρονομιά που δεν έκλεισε, ποιος οφείλει τον ΕΝΦΙΑ κρίνεται από την
    // αποδοχή ή την αποποίηση: ένα ποσό εδώ θα έλεγε κάτι που δεν ξέρουμε.
    if (kind !== 'inheritance') out.push(enfiaItem(i, year));
  } else if (i.status === 'renovation') {
    out.push(enfiaItem(i, year), renoItem(i));
  } else if (i.status === 'for_sale') {
    out.push(enfiaItem(i, year), capitalGainsItem(i));
  }
  return out.filter((x): x is GuideItem => x !== null);
}
