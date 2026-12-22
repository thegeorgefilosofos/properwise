// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΛΟΓΙΑ ΓΙΑ ΤΑ ΟΡΙΑ ΣΑΡΩΣΗΣ ΚΑΙ ΡΥΘΜΟΥ, ΧΩΡΙΣ ΚΩΔΙΚΑ ΧΡΕΩΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Μέρος του lib/legal/billingWords.ts, που τα επανεξάγει. Χωριστό αρχείο γιατί
// το billingWords διαβάζει τον έμπορο και το περιβάλλον (CREEM_*): όταν το
// εισήγαγε component πελάτη για μία φράση («100 scans a month»), τα ονόματα των
// μυστικών έφταναν στο πακέτο του περιηγητή και το
// scripts/check-bundle-secrets.mjs κοκκίνιζε (#730). Εδώ μόνο σταθερές του
// κώδικα: κανένα `process.env`, κανένας έμπορος.
// ═══════════════════════════════════════════════════════════════════════════
import { PLANS, PLAN_ORDER, type PlanId } from '@/lib/billing/plans';
import { SCAN_LIMITS, MAX_PER_MINUTE } from '@/lib/billing/aiLimits';
import { REQUESTS_PER_DAY } from '@/lib/billing/requestLimits';
import { PLAN_NAMES_EN } from '@/lib/i18n/en/planNames';

const planEn = (id: PlanId): string => PLAN_NAMES_EN[id];

// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΛΟΓΙΑ ΓΙΑ ΤΟ ΟΡΙΟ ΤΩΝ ΣΑΡΩΣΕΩΝ (10.12.2026)
// ─────────────────────────────────────────────────────────────────────────
// Ως τώρα οι συνδρομές σάρωναν «χωρίς μηνιαίο όριο» και έτσι το έλεγαν οι
// Οροι, η Πολιτική απορρήτου, η αρχική και το μήνυμα άρνησης. Από τη στιγμή
// που η βάση κόβει στο SCAN_LIMITS κάθε πακέτου, κάθε τέτοια φράση είναι
// ψέμα. Οι φράσεις γράφονται εδώ, με τους αριθμούς από τον κώδικα
// (lib/billing/aiLimits.ts → SCAN_LIMITS, ίδιοι με τη `ai_plan_limits()`).
// ═══════════════════════════════════════════════════════════════════════════
const PAID_PLANS = PLAN_ORDER.filter(id => id !== 'free');
const andList = (xs: string[], and: string): string =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${and} ${xs[xs.length - 1]}`;

/**
 * Το φράγμα ρυθμού του /api/anthropic (take_ai_request_slot): ανά λεπτό και
 * ανά ημέρα, ερωτήσεις και σαρώσεις μαζί. Τα νούμερα από τον κώδικα, ίδια με
 * τα `req_minute` / `req_day` της βάσης (aiLimitsSql.test.ts).
 */
export const REQUEST_RATE_WORDS = {
  minute: `Πολλές αιτήσεις μαζί (έως ${MAX_PER_MINUTE} το λεπτό). Δοκίμασε ξανά σε ένα λεπτό.`,
  /** Το ημερήσιο είναι ανά πακέτο (REQUESTS_PER_DAY)· άγνωστο πακέτο → του δωρεάν. */
  day: (plan: PlanId | string | null | undefined): string => {
    const id: PlanId = (PLAN_ORDER as readonly string[]).includes(String(plan)) ? (plan as PlanId) : 'free';
    return `Έφτασες τις ${REQUESTS_PER_DAY[id]} αιτήσεις AI για σήμερα. Δοκίμασε ξανά αύριο.`;
  },
} as const;


/** «100 σαρώσεις τον μήνα». */
export const scanAllowance = (n: number): string => `${n} σαρώσεις τον μήνα`;
/** “100 scans a month”. */
export const scanAllowanceEn = (n: number): string => `${n} scans a month`;

/** Το μηνιαίο όριο σάρωσης κάθε συνδρομής, σε μία φράση. */
export const PAID_SCAN_LIMITS =
  `${andList(PAID_PLANS.map(id => `«${PLANS[id].name}» ${SCAN_LIMITS[id]}`), 'και')} σαρώσεις τον μήνα`;
export const PAID_SCAN_LIMITS_EN =
  `${andList(PAID_PLANS.map(id => `“${planEn(id)}” ${SCAN_LIMITS[id]}`), 'and')} scans a month`;


/** Η πρόταση των Ορων για τη σάρωση στις συνδρομές. */
export const PAID_SCAN_TERMS =
  `στις συνδρομές η σάρωση έχει μηνιαίο όριο ανάλογο της συνδρομής (${PAID_SCAN_LIMITS}), μαζί με ένα όριο ανά λεπτό κατά της αυτοματοποιημένης κατάχρησης`;
export const PAID_SCAN_TERMS_EN =
  `on subscriptions, scanning has a monthly limit in line with the subscription (${PAID_SCAN_LIMITS_EN}), together with a per-minute limit against automated abuse`;

/** Η φράση της Πολιτικής απορρήτου για τη σάρωση στις πληρωμένες συνδρομές. */
export const PAID_SCAN_PRIVACY = `με μηνιαίο όριο στις πληρωμένες συνδρομές (${PAID_SCAN_LIMITS})`;
export const PAID_SCAN_PRIVACY_EN = `with a monthly limit on paid subscriptions (${PAID_SCAN_LIMITS_EN})`;

/**
 * Μήνυμα όταν τελειώσουν οι σαρώσεις του μήνα. Το όριο το λέει η βάση
 * (`month_limit`)· όταν είναι μικρότερο από του πακέτου, ο λογαριασμός είναι
 * σε δοκιμή ή δοκιμαστής. Πρόταση αγοράς μόνο με ανοιχτό ταμείο (`canBuy`) και
 * ποτέ στο μεγαλύτερο πακέτο, που δεν έχει πού να ανέβει.
 */
export function scansExhaustedMessage(plan: PlanId | string | null | undefined, canBuy = false, limit?: number): string {
  const id: PlanId = (PLAN_ORDER as readonly string[]).includes(String(plan)) ? (plan as PlanId) : 'free';
  const own = SCAN_LIMITS[id];
  const n = typeof limit === 'number' ? limit : own;
  const base = `Χρησιμοποίησες και τις ${n} σαρώσεις του μήνα. Ανανεώνονται την 1η του επόμενου μήνα.`;
  if (n < own) return canBuy ? `${base} Με συνδρομή «${PLANS[id].name}» έχεις ${scanAllowance(own)}.` : base;
  const next = PLAN_ORDER[PLAN_ORDER.indexOf(id) + 1];
  if (!next) return `${base} Αν χρειάζεσαι περισσότερες, γράψε μας· το ρυθμίζουμε.`;
  return canBuy ? `${base} Με το πακέτο «${PLANS[next].name}» έχεις ${scanAllowance(SCAN_LIMITS[next])}.` : base;
}
