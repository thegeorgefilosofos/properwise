// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΑΡΘΡΩΝ ΣΤΟ ΜΕΡΙΔΙΟ ΤΟΥ ΥΠΟΧΡΕΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Σε ακίνητο 50% το ημερολόγιο (Epsilon, Excel, CSV) έγραφε 4.680,50€ ενοίκια και το
// πακέτο του ίδιου έτους 2.340,25€ (30/12/2026). Ίδιος κανόνας με τις «Κινήσεις»
// (lib/accounting/bookEntries.ts): η ρητή δήλωση της δαπάνης πάνω από το ποσοστό.
// ═══════════════════════════════════════════════════════════════════════════
import { ownerShareOf, ownerShareOfAmount } from '@/lib/expenses/sharing';
import { roundHalfUp } from '@/lib/core/money';

export interface SharedExpense { amount: number; paid_by?: string | null; share_percent?: number | null }

/** Ενοίκιο, κράτηση, προμήθεια: ποσά όλου του ακινήτου. */
export const ownPart = (amount: number, pct: number | null | undefined): number => roundHalfUp(ownerShareOfAmount(amount, pct), 2);

/** Δαπάνη: όσα δηλώθηκε ότι πληρώνει ο καθένας, αλλιώς το ποσοστό του ακινήτου. */
export const ownExpense = (e: SharedExpense, pct: number | null | undefined): number =>
  roundHalfUp(ownerShareOf({ amount: e.amount, paid_by: e.paid_by ?? null, share_percent: e.share_percent }, pct), 2);

/** Δόση δανείου: οι τόκοι κρατούν την αναλογία τους μέσα στο μερίδιο. */
export function ownLoanPayment(e: SharedExpense, interest: number, pct: number | null | undefined): { amount: number; interest: number } {
  const amount = ownExpense(e, pct);
  return { amount, interest: e.amount > 0 ? roundHalfUp(interest * amount / e.amount, 2) : 0 };
}
