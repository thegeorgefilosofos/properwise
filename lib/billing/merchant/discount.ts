// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΚΠΤΩΣΗ ΤΟΥ ΦΙΛΟΥ: ΔΕΥΤΕΡΗ ΠΟΡΤΑ ΤΗΣ ΘΥΡΑΣ, ΧΩΡΙΣ ΟΝΟΜΑ ΠΑΡΟΧΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Όπως το index, διαλέγει υλοποίηση από το lib/legal/merchant.ts. Ζει χωριστά
// γιατί την έκπτωση τη χρειάζεται μόνο το ταμείο, ενώ το index μπαίνει σε κάθε
// συνάρτηση που διαβάζει το billingWords: μέσα στη θύρα βάραινε κάθε ανάπτυξη
// (μετρημένο με το scripts/server-weight.mjs).
// ═══════════════════════════════════════════════════════════════════════════
import { merchantId, type MerchantId } from '@/lib/legal/merchant';
import { createFriendDiscount as creem } from './creemDiscount';
import type { BillingEnv, DiscountRequest, DiscountResult } from './port';

const DISCOUNTS: Record<MerchantId, (req: DiscountRequest, env: BillingEnv) => Promise<DiscountResult>> = { creem };

/** Ένας κωδικός μιας χρήσης για την πρώτη πληρωμή, στον έμπορο αυτής της εγκατάστασης. */
export function oneTimeDiscount(req: DiscountRequest, env: BillingEnv = process.env): Promise<DiscountResult> {
  return DISCOUNTS[merchantId(env)](req, env);
}
