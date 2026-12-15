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
// Ο ΔΙΑΚΟΠΤΗΣ ΤΗΣ ΧΡΕΩΣΗΣ ΑΝΑ ΕΠΙΠΛΕΟΝ ΑΚΙΝΗΤΟ (απόφαση ιδιοκτήτη 14/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το ταμείο χρεώνει μόνο τη βάση κάθε πακέτου. Οι σελίδες έλεγαν όμως ποσό «για κάθε
// επιπλέον» και ο υπολογιστής του /paketa έστελνε σε ακριβότερο
// πακέτο λόγω χρέωσης που δεν γίνεται. Ο ιδιοκτήτης αποφάσισε: όσο η χρέωση
// ανά ακίνητο δεν τρέχει, δεν λέγεται. Οι επιφάνειες δείχνουν βασική τιμή και
// όριο ακινήτων (`propertyCap`).
//
// ΕΝΑ ΣΗΜΕΙΟ. Οροι, αρχική, /paketa, /en/pricing, Ρυθμίσεις και η Νόα διαβάζουν
// αυτή τη σταθερά· κανείς δεν κρίνει μόνος του. Ο μηχανισμός (τα πεδία του
// PLANS και η `priceForProperties` με `perProperty = true`) μένει ακέραιος για
// τη μέρα που ο έμπορος θα χρεώνει ανά μονάδα. Τότε γυρίζει σε `true` και οι
// σελίδες ξαναλένε το ποσό ανά επιπλέον, μαζί με το `BASE_ONLY_CHARGE` του
// lib/legal/billingWords.ts όσο το ταμείο δεν το χρεώνει ακόμη.
// ═══════════════════════════════════════════════════════════════════════════
export const PER_PROPERTY_BILLING_LIVE = false;

/**
 * Η ΓΡΑΜΜΗ ΚΑΤΩ ΑΠΟ ΤΙΣ ΤΙΜΕΣ (/paketa, /en/pricing, κάρτα πακέτου των Ρυθμίσεων).
 * Μία απόφαση, τρεις αναγνώστες (αξιολόγηση persona, 14/12/2026):
 *   · ταμείο κλειστό: η ειδοποίηση του τιμοκαταλόγου, όχι «χρεώνεται μόνο η βάση»
 *     δίπλα σε «καμία χρέωση»·
 *   · ταμείο ανοιχτό: το `baseOnly` μόνο όταν λέγεται τιμή ανά ακίνητο.
 * Οι λέξεις έρχονται από το lib/legal/billingWords.ts· εδώ μόνο η επιλογή.
 */
export const chargeNoteFor = (
  w: { live: boolean; pricingNotice: { title: string } | null; firstCharge: string },
  baseOnly: string,
): string | null => (w.live ? (PER_PROPERTY_BILLING_LIVE ? baseOnly : null) : (w.pricingNotice?.title ?? w.firstCharge));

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
