// ═══════════════════════════════════════════════════════════════════════════
// Η ΤΙΜΗ ΓΙΑ Ν ΑΚΙΝΗΤΑ — βάση συν χρέωση για κάθε επιπλέον (απόφαση A4)
// ─────────────────────────────────────────────────────────────────────────
// Καθαρή συνάρτηση, χωρίς import πέρα από το PLANS: την καλούν η οθόνη χρέωσης,
// το ταμείο και οι δοκιμές. Κανένα ποσό δεν γράφεται εδώ· όλα βγαίνουν από το
// PLANS (`priceMonthly`, `includedProperties`, `extraPropertyMonthly`).
//
// Η ΕΤΗΣΙΑ ΕΙΝΑΙ 10 × ΜΗΝΙΑΙΑ για κάθε πλήθος: δύο μήνες δωρεάν. Για το
// «Ιδιοκτήτης με Νόα» (`solo`) ισχύει η δική του, παλαιότερη ετήσια τιμή.
// ═══════════════════════════════════════════════════════════════════════════
import { PLANS, type PlanId, type BillingCycle } from './plans';
import { roundHalfUp } from '../core/money';

/** Οι μήνες που πληρώνεις στην ετήσια χρέωση (οι άλλοι δύο είναι δώρο). */
export const ANNUAL_PAID_MONTHS = 10;

/** Τα επιπλέον ακίνητα πάνω από όσα περιλαμβάνει η βάση. */
export function extraPropertiesOf(id: PlanId, count: number): number {
  return Math.max(0, count - PLANS[id].includedProperties);
}

/**
 * Η τιμή του πακέτου για `count` ακίνητα, σε ευρώ, για τον κύκλο που ζητήθηκε.
 * `null` όταν το πλήθος δεν είναι θετικός ακέραιος ή ξεπερνά το όριο του πακέτου:
 * τότε δεν υπάρχει τιμή (όχι τιμή μηδέν).
 */
export function priceForProperties(id: PlanId, count: number, cycle: BillingCycle): number | null {
  if (!Number.isInteger(count) || count < 1) return null;
  const plan = PLANS[id];
  if (count > plan.propertyCap) return null;
  const monthly = roundHalfUp(plan.priceMonthly + extraPropertiesOf(id, count) * plan.extraPropertyMonthly, 2);
  if (cycle === 'monthly') return monthly;
  // Το «solo» και το «free» δεν έχουν επιπλέον ακίνητα: η ετήσια τιμή τους ζει στο PLANS.
  if (plan.extraPropertyMonthly === 0 && plan.priceMonthly * ANNUAL_PAID_MONTHS !== plan.priceAnnual) return plan.priceAnnual;
  return roundHalfUp(monthly * ANNUAL_PAID_MONTHS, 2);
}
