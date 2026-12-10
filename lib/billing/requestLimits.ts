import { PLAN_ORDER, type PlanId } from './plans';
import { dailyLimitsByRank } from './aiLimits';

/**
 * Το ημερήσιο φράγμα ΟΛΩΝ των αιτημάτων ενός χρήστη στο /api/anthropic,
 * ερωτήσεις και σαρώσεις μαζί. Ζούσε σε `Map` στη μνήμη της διαδρομής ως
 * ένα νούμερο για όλους, το μεγαλύτερο ημερήσιο των πακέτων (150)· από
 * 10.12.2026 το κρατά η βάση (`take_ai_request_slot`, `req_day` ανά βαθμό
 * στη `ai_plan_limits()`), κοινό για όλα τα στιγμιότυπα.
 *
 * ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ (10.12.2026): 400 την ημέρα στα επαγγελματικά πακέτα
 * («Επαγγελματίας», «Επαγγελματίας+»), που κάνουν μαζικές εισαγωγές
 * εγγράφων (μία φωτογραφία μπορεί να θέλει έως τρεις κλήσεις). Τα υπόλοιπα
 * μένουν στο 150. Το πραγματικό όριο κόστους ανά πακέτο το επιβάλλουν οι
 * `take_ai_unit` / `take_scan_unit`· αυτό εδώ πιάνει μόνο την κατάχρηση.
 */
const BASE_REQUESTS_PER_DAY = Math.max(...dailyLimitsByRank());
const PRO_REQUESTS_PER_DAY = 400;
export const REQUESTS_PER_DAY: Record<PlanId, number> = PLAN_ORDER.reduce((acc, id) => {
  acc[id] = id === 'agency' || id === 'office' ? PRO_REQUESTS_PER_DAY : BASE_REQUESTS_PER_DAY;
  return acc;
}, {} as Record<PlanId, number>);
