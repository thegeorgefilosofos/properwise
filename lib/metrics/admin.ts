// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΜΕΤΡΗΣΕΙΣ ΤΟΥ ΔΙΑΧΕΙΡΙΣΤΗ, ΟΠΩΣ ΤΙΣ ΔΙΝΕΙ Η `metrics_admin`
// ─────────────────────────────────────────────────────────────────────────
// Η συνάρτηση της βάσης (20261221120000) δίνει ένα JSON με πλήθη. Εδώ:
//   · ελέγχεται (μόνο ημερομηνίες, λέξεις του καταλόγου, μη αρνητικοί ακέραιοι·
//     ό,τι άλλο δεν περνά στην οθόνη)·
//   · γίνεται γραμμές για την οθόνη και για το CSV, ώστε η οθόνη να μην
//     αθροίζει τίποτα μόνη της.
// Οι στιγμές, οι εβδομάδες και το χωνί της αξίας ελέγχονται από τους ίδιους
// αναλυτές με την αναφορά (weekly.ts, valueFunnel.ts): ένας ορισμός, δύο οθόνες.
// ═══════════════════════════════════════════════════════════════════════════
import { fn } from '../core/format';
import { csvCell } from '../core/csv';
import { SIGNUP_STEPS, SIGNUP_SOURCES, type SignupStep, type SignupSource } from '../analytics/signupFunnel';
import { SIGNUP_ENTRIES, type SignupEntry } from '../analytics/signupEntry';
import { SIGNUP_PAGES, type SignupPage } from '../analytics/signupPage';
import { PLANS, type PlanId } from '../billing/plans';
import { parseSnapshot, parseWeeklyRows, COLUMNS as WEEKLY_COLUMNS, type Snapshot, type WeeklyRow } from './weekly';
import { parseValueFunnelRows, VALUE_STEPS, type ValueFunnelRow } from './valueFunnel';
import { stepRate } from './funnel';

export type StepCounts = Record<SignupStep, number>;

export interface BillingWeek { week_start: string; checkout_started: number; trial_started: number; subscription_started: number }
export interface ReferralWeek { week_start: string; invited: number; activated: number; paid: number }

export interface AdminMetrics {
  generatedOn: string;
  weeks: number;
  snapshot: Snapshot | null;
  /** Από την πιο πρόσφατη εβδομάδα προς την παλαιότερη, όπως τα δίνει η βάση. */
  weekly: WeeklyRow[];
  valueFunnel: ValueFunnelRow[];
  signup: {
    weekly: { week_start: string; counts: StepCounts }[];
    bySource: Record<SignupSource, StepCounts>;
    byEntry: Record<SignupEntry, StepCounts>;
    /** Η ομάδα της πρώτης σελίδας της επίσκεψης (20261222170000). */
    byPage: Record<SignupPage, StepCounts>;
  };
  billing: {
    byPlan: { plan: string; n: number }[];
    paid: number; onTrial: number; comp: number; hold: number; testers: number; trialEver: number;
    weekly: BillingWeek[];
  };
  referral: { weekly: ReferralWeek[] };
}

const STEPS = Object.values(SIGNUP_STEPS) as SignupStep[];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const count = (v: unknown): number => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : 0;
};
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});
const arr = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') as Record<string, unknown>[] : []);
const zero = (): StepCounts => Object.fromEntries(STEPS.map(s => [s, 0])) as StepCounts;
const isStep = (s: unknown): s is SignupStep => typeof s === 'string' && (STEPS as string[]).includes(s);

function table<K extends string>(keys: readonly K[], rows: Record<string, unknown>[], field: string): Record<K, StepCounts> {
  const out = Object.fromEntries(keys.map(k => [k, zero()])) as Record<K, StepCounts>;
  for (const r of rows) {
    const k = r[field];
    if (typeof k !== 'string' || !(keys as readonly string[]).includes(k) || !isStep(r.step)) continue;
    out[k as K][r.step] += count(r.n);
  }
  return out;
}

/** Το JSON της `metrics_admin`, ελεγμένο. null όταν δεν μοιάζει καθόλου με απάντηση. */
export function parseAdminMetrics(raw: unknown): AdminMetrics | null {
  const o = obj(raw);
  if (!('snapshot' in o) || !('signup' in o)) return null;
  const signup = obj(o.signup), billing = obj(o.billing), referral = obj(o.referral);

  const byWeek = new Map<string, StepCounts>();
  for (const r of arr(signup.weekly)) {
    const w = String(r.week_start);
    if (!ISO.test(w) || !isStep(r.step)) continue;
    const c = byWeek.get(w) ?? zero();
    c[r.step] += count(r.n);
    byWeek.set(w, c);
  }

  return {
    generatedOn: ISO.test(String(o.generated_on)) ? String(o.generated_on) : '',
    weeks: count(o.weeks),
    snapshot: parseSnapshot(o.snapshot),
    weekly: parseWeeklyRows(o.weekly),
    valueFunnel: parseValueFunnelRows(o.value_funnel),
    signup: {
      weekly: [...byWeek].sort((a, b) => b[0].localeCompare(a[0])).map(([week_start, counts]) => ({ week_start, counts })),
      bySource: table(SIGNUP_SOURCES, arr(signup.by_source), 'source'),
      byEntry: table(SIGNUP_ENTRIES, arr(signup.by_entry), 'entry'),
      byPage: table(SIGNUP_PAGES, arr(signup.by_page), 'page'),
    },
    billing: {
      byPlan: arr(billing.by_plan)
        .filter(r => typeof r.plan === 'string' && /^[a-z_]{1,24}$/.test(r.plan))
        .map(r => ({ plan: String(r.plan), n: count(r.n) })),
      paid: count(billing.paid), onTrial: count(billing.on_trial), comp: count(billing.comp),
      hold: count(billing.hold), testers: count(billing.testers), trialEver: count(billing.trial_ever),
      weekly: arr(billing.weekly).filter(r => ISO.test(String(r.week_start))).map(r => ({
        week_start: String(r.week_start),
        checkout_started: count(r.checkout_started), trial_started: count(r.trial_started), subscription_started: count(r.subscription_started),
      })),
    },
    referral: {
      weekly: arr(referral.weekly).filter(r => ISO.test(String(r.week_start))).map(r => ({
        week_start: String(r.week_start), invited: count(r.invited), activated: count(r.activated), paid: count(r.paid),
      })),
    },
  };
}

// ── ΟΝΟΜΑΤΑ ────────────────────────────────────────────────────────────────
export const SOURCE_LABEL: Record<SignupSource, string> = {
  instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', tiktok: 'TikTok', youtube: 'YouTube',
  x: 'X', google: 'Google', search: 'Άλλη μηχανή αναζήτησης', ai: 'ChatGPT, Claude και άλλα μοντέλα', internal: 'Από τον ιστότοπο', direct: 'Απευθείας', other: 'Άλλη πηγή',
};
export const ENTRY_LABEL: Record<SignupEntry, string> = {
  home: 'Αρχική', guide: 'Οδηγός', calculator: 'Υπολογιστής', pricing: 'Πακέτα', other: 'Άλλη σελίδα',
};
export const PAGE_LABEL: Record<SignupPage, string> = {
  home: 'Αρχική', owner: 'Ιδιοκτήτες: υπολογιστές και πακέτα', accountant: 'Λογιστές', tenant: 'Ενοικιαστές',
  guide: 'Οδηγοί', en: 'Αγγλικά', other: 'Άλλη ή άγνωστη',
};
export const planLabel = (plan: string): string => (Object.hasOwn(PLANS, plan) ? PLANS[plan as PlanId].name : plan);

/** «12/10», η Δευτέρα της εβδομάδας, για τον άξονα και τους πίνακες. */
export const weekShort = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * Ποσοστό για στήλη αριθμών: κενό όταν η βάση του είναι μηδέν. Η παύλα του
 * `stepRate` είναι για το κείμενο της αναφοράς· σε στήλη τρυπά τη γραμμή.
 */
export const share = (n: number, of: number): string => (of ? stepRate(n, of) : '');

// ── ΤΟ ΧΩΝΙ ΤΗΣ ΣΕΛΙΔΑΣ ΕΓΓΡΑΦΗΣ ───────────────────────────────────────────
/** Όλες οι πηγές μαζί: ένα χωνί για όλο το διάστημα. */
export function stepTotals(m: AdminMetrics): StepCounts {
  const t = zero();
  for (const s of SIGNUP_SOURCES) for (const k of STEPS) t[k] += m.signup.bySource[s][k];
  return t;
}

export interface FunnelLine { key: SignupStep; label: string; n: number; rate: string; of: string }

/**
 * Τα βήματα με τη σειρά που τα περνά ο επισκέπτης, με ποσοστό από το βήμα από
 * το οποίο μετρά το καθένα. Το Google και η φόρμα είναι δύο δρόμοι από την ίδια
 * σελίδα· το «Στάλθηκε» μετρά από τη φόρμα. Η εντός εφαρμογής οδηγία και το
 * «Άνοιγμα στον Chrome» είναι ο τρίτος δρόμος, για όσους ήρθαν από Instagram
 * ή Facebook.
 */
export function signupFunnelLines(t: StepCounts): FunnelLine[] {
  const line = (key: SignupStep, label: string, from: SignupStep | null, of: string): FunnelLine =>
    ({ key, label, n: t[key], rate: from ? share(t[key], t[from]) : '', of });
  return [
    line('view', 'Άνοιξαν τη σελίδα', null, ''),
    line('google', 'Συνέχεια με Google', 'view', 'των ανοιγμάτων'),
    line('submit', 'Έστειλαν τη φόρμα', 'view', 'των ανοιγμάτων'),
    line('sent', 'Στάλθηκε email επιβεβαίωσης', 'submit', 'των φορμών'),
    // Ο σύνδεσμος του email (από 21/12/2026): στο ίδιο πρόγραμμα, σε άλλο
    // (Instagram → Safari, χωρίς συνεδρία) και η συνέχεια από την καρτέλα της εγγραφής.
    line('confirmed', 'Άνοιξαν τον σύνδεσμο στο ίδιο πρόγραμμα', 'sent', 'των email'),
    line('elsewhere', 'Άνοιξαν τον σύνδεσμο σε άλλο πρόγραμμα', 'sent', 'των email'),
    line('continued', 'Συνέχισαν από την καρτέλα της εγγραφής', 'sent', 'των email'),
    line('app_note', 'Είδαν την οδηγία εφαρμογής', 'view', 'των ανοιγμάτων'),
    line('chrome', 'Άνοιξαν στον Chrome', 'app_note', 'όσων είδαν την οδηγία'),
    line('invalid', 'Η φόρμα τους σταμάτησε', 'view', 'των ανοιγμάτων'),
    line('error', 'Η βάση απέρριψε', 'submit', 'των φορμών'),
  ];
}

export interface BreakdownLine { key: string; label: string; view: number; google: number; sent: number; reached: string }

/**
 * Πηγή ή είσοδος ανά γραμμή, μόνο όσες έχουν κάτι, με τις περισσότερες
 * επισκέψεις πρώτες. «Έφτασαν» = Google ή email επιβεβαίωσης, ως ποσοστό των
 * ανοιγμάτων.
 */
export function breakdownLines<K extends string>(rows: Record<K, StepCounts>, order: readonly K[], labels: Record<K, string>): BreakdownLine[] {
  return order
    .map(k => ({ key: k, label: labels[k], view: rows[k].view, google: rows[k].google, sent: rows[k].sent, reached: share(rows[k].google + rows[k].sent, rows[k].view) }))
    .filter(r => r.view + r.google + r.sent > 0)
    .sort((a, b) => b.view - a.view || b.sent - a.sent);
}

export interface ValueLine { key: string; label: string; n: number; rate: string }

/** Το χωνί της αξίας για όλο το διάστημα: κάθε σκαλί με ποσοστό από το σκαλί του. */
export function valueFunnelLines(rows: readonly ValueFunnelRow[]): ValueLine[] {
  const t = Object.fromEntries(VALUE_STEPS.map(st => [st.key, rows.reduce((a, r) => a + r[st.key], 0)])) as Record<string, number>;
  return VALUE_STEPS.map(st => ({ key: st.key, label: st.label, n: t[st.key], rate: st.from ? share(t[st.key], t[st.from]) : '' }));
}

/**
 * Οι εβδομάδες με κίνηση και μία γραμμή «Σύνολο» στο τέλος, για τους πίνακες
 * του ταμείου και των προσκλήσεων. Κενό όταν καμία εβδομάδα δεν έχει κίνηση.
 */
export function activeWeeks<T extends { week_start: string }, K extends keyof T & string>(rows: readonly T[], keys: readonly K[]): { label: string; values: number[] }[] {
  const live = rows.filter(r => keys.some(k => Number(r[k]) > 0));
  if (live.length === 0) return [];
  return [
    ...live.map(r => ({ label: weekShort(r.week_start), values: keys.map(k => Number(r[k])) })),
    { label: 'Σύνολο', values: keys.map(k => live.reduce((a, r) => a + Number(r[k]), 0)) },
  ];
}

/** Το άθροισμα ενός πεδίου στις πρώτες `n` εβδομάδες (οι πιο πρόσφατες). */
export function recentSum<T extends { week_start: string }>(rows: readonly T[], n: number, pick: (r: T) => number): number {
  return rows.slice(0, n).reduce((s, r) => s + pick(r), 0);
}

// ── ΤΟ CSV ────────────────────────────────────────────────────────────────
/** Ένα αρχείο, ενότητα κάτω από ενότητα, με `;` όπως το θέλει το ελληνικό Excel. */
export function adminMetricsCsv(m: AdminMetrics): string {
  const out: string[] = [];
  const row = (...cells: unknown[]) => out.push(cells.map(c => csvCell(c)).join(';'));
  const blank = () => out.push('');

  row('Μετρήσεις PROPERWISE', m.generatedOn, `${m.weeks} εβδομάδες`, 'χωρίς τους διαχειριστές');
  blank();
  if (m.snapshot) {
    row('Σήμερα', 'Χρήστες', 'Ενεργοποιημένοι', 'Ενεργοί 7 ημερών', 'Ενεργοί 30 ημερών', 'Πληρώνουν τώρα');
    row('', m.snapshot.users, m.snapshot.activated, m.snapshot.active_7d, m.snapshot.active_30d, m.snapshot.paying_now);
    blank();
  }
  row(...WEEKLY_COLUMNS);
  for (const w of m.weekly) {
    row(w.week_start, w.signups, w.activated, `${w.d1_active}/${w.d1_eligible}`, `${w.d7_active}/${w.d7_eligible}`,
      `${w.d30_active}/${w.d30_eligible}`, w.active_users, w.scans, w.new_paying);
  }
  blank();
  row('Χωνί σελίδας εγγραφής', 'Πλήθος', 'Ποσοστό', 'Από');
  for (const l of signupFunnelLines(stepTotals(m))) row(l.label, l.n, l.rate, l.of);
  blank();
  row('Πηγή', 'Ανοίγματα', 'Google', 'Επιβεβαίωση', 'Έφτασαν');
  for (const l of breakdownLines(m.signup.bySource, SIGNUP_SOURCES, SOURCE_LABEL)) row(l.label, l.view, l.google, l.sent, l.reached);
  blank();
  row('Είσοδος', 'Ανοίγματα', 'Google', 'Επιβεβαίωση', 'Έφτασαν');
  for (const l of breakdownLines(m.signup.byEntry, SIGNUP_ENTRIES, ENTRY_LABEL)) row(l.label, l.view, l.google, l.sent, l.reached);
  blank();
  row('Πρώτη σελίδα', 'Ανοίγματα', 'Google', 'Επιβεβαίωση', 'Έφτασαν');
  for (const l of breakdownLines(m.signup.byPage, SIGNUP_PAGES, PAGE_LABEL)) row(l.label, l.view, l.google, l.sent, l.reached);
  blank();
  row('Σκαλί', 'Πλήθος', 'Ποσοστό');
  for (const v of valueFunnelLines(m.valueFunnel)) row(v.label, v.n, v.rate);
  row('Εβδομάδα', ...VALUE_STEPS.map(s => s.label));
  for (const v of m.valueFunnel) row(v.week_start, ...VALUE_STEPS.map(s => v[s.key]));
  blank();
  row('Πακέτο', 'Λογαριασμοί');
  for (const p of m.billing.byPlan) row(planLabel(p.plan), p.n);
  row('Πληρώνουν', m.billing.paid);
  row('Σε δοκιμή', m.billing.onTrial);
  row('Δωρεάν μήνες', m.billing.comp);
  row('Σε αναμονή', m.billing.hold);
  row('Δοκιμαστές', m.billing.testers);
  blank();
  row('Εβδομάδα', 'Άνοιξαν το ταμείο', 'Ξεκίνησαν δοκιμή', 'Ξεκίνησαν συνδρομή');
  for (const b of m.billing.weekly) row(b.week_start, b.checkout_started, b.trial_started, b.subscription_started);
  blank();
  row('Εβδομάδα', 'Εγγραφές με πρόσκληση', 'Ενεργοποιήθηκαν', 'Πληρώνουν');
  for (const r of m.referral.weekly) row(r.week_start, r.invited, r.activated, r.paid);
  return out.join('\r\n') + '\r\n';
}

/** «8 από 140», για τη γραμμή κάτω από έναν αριθμό. */
export const ofTotal = (n: number, total: number): string => `${fn(n)} από ${fn(total)}`;
