// ═══════════════════════════════════════════════════════════════════════════
// ΜΕΡΙΚΗ ΕΙΣΠΡΑΞΗ ΕΝΟΙΚΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Το παράθυρο «Είσπραξη» έστελνε τη μερική πληρωμή στην καρτέλα «Ενοικιαστές».
// Τώρα το ποσό αλλάζει στη θέση του, με το «Μερική». Η δόση γράφεται όπως ήδη
// τη γράφει η καρτέλα των Ενοικιαστών (ποσό = ό,τι ήρθε, πληρωμένη) και το
// οφειλόμενο μένει γραμμένο στη σημείωση της δόσης, ώστε να μη χαθεί.
// ═══════════════════════════════════════════════════════════════════════════
import { parseAmount } from '@/lib/core/greek';
import { fe } from '@/lib/core/format';
import { roundHalfUp } from '@/lib/core/money';

export type PartialRent =
  | { ok: true; amount: number; remaining: number; note: string }
  | { ok: false; reason: 'empty' | 'invalid' | 'full' | 'over' };

/** Η μερική είσπραξη από το πεδίο, ή γιατί δεν είναι μερική. */
export function partialRent(due: number, raw: string): PartialRent {
  if (!raw.trim()) return { ok: false, reason: 'empty' };
  const n = parseAmount(raw);
  if (n === null || !(n > 0)) return { ok: false, reason: 'invalid' };
  const amount = roundHalfUp(n, 2);
  const full = roundHalfUp(due, 2);
  if (amount === full) return { ok: false, reason: 'full' };
  if (amount > full) return { ok: false, reason: 'over' };
  const remaining = roundHalfUp(full - amount, 2);
  return { ok: true, amount, remaining, note: `Μερική πληρωμή ${fe(amount)} από ${fe(full)}· υπόλοιπο ${fe(remaining)}` };
}
