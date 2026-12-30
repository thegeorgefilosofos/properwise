// ═══════════════════════════════════════════════════════════════════════════
// Η ΤΙΜΗ ΓΙΑ Ν ΑΚΙΝΗΤΑ — βάση συν χρέωση για κάθε επιπλέον (απόφαση A4)
// ─────────────────────────────────────────────────────────────────────────
// Καθαρή συνάρτηση, χωρίς import πέρα από το PLANS: την καλούν η οθόνη χρέωσης,
// το ταμείο και οι δοκιμές. Κανένα ποσό δεν γράφεται εδώ· όλα βγαίνουν από το
// PLANS (`priceMonthly`, `includedProperties`, `extraPropertyMonthly`).
//
// Η ΕΤΗΣΙΑ ΕΙΝΑΙ 10 × ΜΗΝΙΑΙΑ για κάθε πλήθος: δύο μήνες λιγότερο. Για το
// «Ιδιοκτήτης με Νόα» (`solo`) ισχύει η δική του, παλαιότερη ετήσια τιμή.
// ═══════════════════════════════════════════════════════════════════════════
import { PLANS, SOLD_PAID_PLANS, type PlanId, type BillingCycle } from './plans';
import { roundHalfUp } from '../core/money';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΙΑΚΟΠΤΗΣ ΤΗΣ ΧΡΕΩΣΗΣ ΑΝΑ ΕΠΙΠΛΕΟΝ ΑΚΙΝΗΤΟ
// ─────────────────────────────────────────────────────────────────────────
// 14/12/2026 (απόφαση ιδιοκτήτη): το ταμείο χρέωνε μόνο τη βάση, οι σελίδες
// έλεγαν ποσό «για κάθε επιπλέον» και ο υπολογιστής του /paketa έστελνε σε
// ακριβότερο πακέτο λόγω χρέωσης που δεν γινόταν. Κανόνας από τότε: ΚΑΜΙΑ ΤΙΜΗ
// ΣΤΗ ΣΕΛΙΔΑ ΠΟΥ ΔΕΝ ΧΡΕΩΝΕΤΑΙ. Ο κανόνας μένει· άλλαξε το τι χρεώνεται.
//
// 17/12/2026: ο Creem έχει μετρητή «Ακίνητα» (`properties_snapshot`,
// `max(properties)`) και κάθε προϊόν τιμή χρήσης πάνω του, με δωρεάν όσα
// περιλαμβάνει το πακέτο και χρέωση στην ανανέωση. Η εφαρμογή στέλνει το
// πλήθος (lib/billing/usage.ts, usageReport.ts). ΕΝΑΣ διακόπτης ανοίγει ΚΑΙ
// την αποστολή ΚΑΙ τις τιμές ανά ακίνητο, ώστε να μη γίνει ποτέ το ένα χωρίς
// το άλλο: η μεταβλητή `CREEM_USAGE_LIVE` (κενή = κλειστός).
//
// ΔΙΑΒΑΖΕΤΑΙ ΚΑΤΑ ΤΟ ΧΤΙΣΙΜΟ. Το next.config.ts (`env`) την αντικαθιστά στον
// κώδικα του διακομιστή ΚΑΙ του περιηγητή, οπότε σε μία ανάπτυξη όλες οι
// επιφάνειες και η αποστολή λένε το ίδιο. Αλλαγή της στη Vercel θέλει νέα
// ανάπτυξη (docs/ops/creem-vercel-odigos.md, «Χρέωση ανά ακίνητο»).
//
// ΕΝΑ ΣΗΜΕΙΟ. Οροι, αρχική, /paketa, /en/pricing, Ρυθμίσεις και η Νόα διαβάζουν
// αυτή τη σταθερά· κανείς δεν κρίνει μόνος του.
// ═══════════════════════════════════════════════════════════════════════════

/** Η μεταβλητή του διακόπτη. */
export const USAGE_LIVE_ENV = 'CREEM_USAGE_LIVE';

/** «1», «true», «yes», «on» ανοίγουν· οτιδήποτε άλλο (και το κενό) κλείνει. */
export const usageLiveFrom = (v: string | undefined): boolean => /^(1|true|yes|on)$/i.test((v || '').trim());

// ΓΡΑΜΜΕΝΟ ΚΥΡΙΟΛΕΚΤΙΚΑ `process.env.CREEM_USAGE_LIVE`: μόνο έτσι το βρίσκει η
// αντικατάσταση του χτισίματος. Με `process.env[USAGE_LIVE_ENV]` ο περιηγητής
// θα έβλεπε πάντα κλειστό διακόπτη ενώ ο διακομιστής ανοιχτό.
export const PER_PROPERTY_BILLING_LIVE = usageLiveFrom(process.env.CREEM_USAGE_LIVE);

/**
 * Η ΓΡΑΜΜΗ ΚΑΤΩ ΑΠΟ ΤΙΣ ΤΙΜΕΣ (/paketa, /en/pricing, κάρτα πακέτου των Ρυθμίσεων).
 * Μία απόφαση, τρεις αναγνώστες (αξιολόγηση persona, 14/12/2026):
 *   · ταμείο κλειστό: η ειδοποίηση του τιμοκαταλόγου, όχι γραμμή χρέωσης δίπλα
 *     σε «καμία χρέωση»·
 *   · ταμείο ανοιχτό: το `perProperty` (πότε χρεώνονται τα επιπλέον ακίνητα)
 *     μόνο όταν λέγεται τιμή ανά ακίνητο· αλλιώς τίποτα.
 * Οι λέξεις έρχονται από το lib/legal/billingWords.ts· εδώ μόνο η επιλογή.
 */
export const chargeNoteFor = (
  w: { live: boolean; pricingNotice: { title: string } | null; firstCharge: string },
  perProperty: string,
): string | null => (w.live ? (PER_PROPERTY_BILLING_LIVE ? perProperty : null) : (w.pricingNotice?.title ?? w.firstCharge));

/** Οι μήνες που πληρώνεις στην ετήσια χρέωση (οι άλλοι δύο είναι δώρο). */
export const ANNUAL_PAID_MONTHS = 10;

/** Τα πακέτα που πουλιούνται με ετήσια ΑΚΡΙΒΩΣ ANNUAL_PAID_MONTHS × μηνιαία (όχι το «solo»). */
export const ANNUAL_EXACT_PLANS: readonly PlanId[] = SOLD_PAID_PLANS.filter(id =>
  Math.round(PLANS[id].priceAnnual * 100) === Math.round(PLANS[id].priceMonthly * ANNUAL_PAID_MONTHS * 100));

/** Τα επιπλέον ακίνητα πάνω από όσα περιλαμβάνει η βάση. */
export function extraPropertiesOf(id: PlanId, count: number): number {
  return Math.max(0, count - PLANS[id].includedProperties);
}

/**
 * Η τιμή του πακέτου για `count` ακίνητα, σε ευρώ, για τον κύκλο που ζητήθηκε.
 * `null` όταν το πλήθος δεν είναι θετικός ακέραιος ή ξεπερνά το όριο του πακέτου:
 * τότε δεν υπάρχει τιμή (όχι τιμή μηδέν).
 *
 * @param perProperty αν μετρά η χρέωση ανά επιπλέον ακίνητο. Προεπιλογή ο
 *   διακόπτης· κλειστός, η τιμή είναι η βάση για κάθε πλήθος ως το όριο.
 */
export function priceForProperties(
  id: PlanId, count: number, cycle: BillingCycle, perProperty: boolean = PER_PROPERTY_BILLING_LIVE,
): number | null {
  if (!Number.isInteger(count) || count < 1) return null;
  const plan = PLANS[id];
  if (count > plan.propertyCap) return null;
  const extras = perProperty ? extraPropertiesOf(id, count) : 0;
  // Χωρίς επιπλέον ακίνητα η τιμή είναι αυτή του PLANS και η ετήσια επίσης:
  // το «solo» έχει δική του, παλαιότερη ετήσια τιμή.
  if (extras === 0) return cycle === 'monthly' ? plan.priceMonthly : plan.priceAnnual;
  const monthly = roundHalfUp(plan.priceMonthly + extras * plan.extraPropertyMonthly, 2);
  return cycle === 'monthly' ? monthly : roundHalfUp(monthly * ANNUAL_PAID_MONTHS, 2);
}

/**
 * Η ΤΙΜΗ ΠΟΥ ΔΕΙΧΝΕΙ ΜΙΑ ΟΘΟΝΗ ΣΤΟΝ ΧΡΗΣΤΗ: για τα ακίνητα που έχει, στον κύκλο
 * που κοιτά. Ενας υπολογισμός για τη σύγκριση πακέτων και την κάρτα χρέωσης,
 * ώστε οι δύο να μη διαφωνούν ούτε στο λεπτό.
 *
 * `perMonth` είναι ο μήνας (στην ετήσια, το ετήσιο σύνολο διά δώδεκα)·
 * `annual` το ετήσιο σύνολο, μόνο στην ετήσια. `count` είναι το πλήθος για το
 * οποίο ισχύει η τιμή, ή `null` όταν η τιμή είναι η βάση χωρίς πλήθος.
 *
 * `null` όταν τα ακίνητα δεν χωρούν στο πακέτο: η οθόνη λέει τότε το όριο,
 * όχι μια τιμή που δεν ισχύει. Χωρίς πλήθος ή με κλειστό διακόπτη, η βάση.
 */
export function shownPrice(
  id: PlanId, cycle: BillingCycle, count: number | null | undefined,
  perProperty: boolean = PER_PROPERTY_BILLING_LIVE,
): { perMonth: number; annual: number | null; count: number | null } | null {
  const n = perProperty && typeof count === 'number' && Number.isInteger(count) && count > 0 ? count : null;
  const total = priceForProperties(id, n ?? 1, cycle, perProperty);
  if (total === null) return null;
  if (cycle === 'monthly') return { perMonth: total, annual: null, count: n };
  return { perMonth: roundHalfUp(total / 12, 2), annual: total, count: n };
}

/**
 * Πόσο προσθέτει στην ανανέωση κάθε ακίνητο πάνω από όσα περιλαμβάνει το πακέτο, ή
 * `null` όταν δεν προσθέτει τίποτα: κλειστός διακόπτης, συνδρομή που δεν θα
 * ανανεωθεί (ίδιες καταστάσεις με το `REPORTED_STATUSES` του usage.ts), πλήθος μέσα
 * στα περιλαμβανόμενα ή σε θέσεις δώρου. Η οθόνη λέει τότε τίποτα.
 */
export function extraPropertyCharge(
  a: { plan: PlanId; status: string | null | undefined; cycle: BillingCycle; count: number; freeSlots: number },
  perProperty: boolean = PER_PROPERTY_BILLING_LIVE,
): number | null {
  if (!perProperty || !['active', 'past_due'].includes((a.status || '').trim())) return null;
  if (extraPropertiesOf(a.plan, a.count - a.freeSlots) === 0) return null;
  const from = PLANS[a.plan].includedProperties;
  const more = priceForProperties(a.plan, from + 1, a.cycle, true);
  const base = priceForProperties(a.plan, from, a.cycle, true);
  return more === null || base === null || more <= base ? null : roundHalfUp(more - base, 2);
}
