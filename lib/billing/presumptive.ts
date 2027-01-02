// ═══════════════════════════════════════════════════════════════════════════
// Η ΤΕΚΜΑΡΤΗ ΕΚΠΤΩΣΗ, ΣΕ ΔΙΚΟ ΤΗΣ ΑΡΧΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΕΙΝΑΙ ΧΩΡΙΣΤΑ (01.10.2026). Οι δημόσιοι υπολογιστές χρειάζονται μόνο το
// 5% και τον κανόνα της τραπεζικής είσπραξης. Τα έπαιρναν από το
// lib/billing/consolidate.ts, που σέρνει μαζί του ολόκληρη τη λογιστική
// κατάσταση (lib/accounting/statement.ts). Η καθαρή απόδοση πέρασε έτσι το
// όριο βάρους κατά 1 KB. Εδώ ζει ΜΟΝΟ ο κανόνας· το consolidate.ts και το
// statement.ts τον επανεξάγουν, οπότε κάθε οθόνη μένει στην ίδια πηγή.
// ═══════════════════════════════════════════════════════════════════════════
import { FIRST_YEAR_BANK_RECEIPT, bankReceiptPenaltyShare, rentalIncomeTax, type TaxBracket } from './greekTax'
import { cents } from '../core/money'

/** Τεκμαρτή έκπτωση φυσικού προσώπου για επισκευές/συντήρηση: 5% (άρθρο 39 §3 ΚΦΕ). */
export const PRESUMPTIVE_DEDUCTION_RATE = 0.05

/** Τεκμαρτή έκπτωση φυσικού προσώπου: 5% (άρθρο 39 §3 ΚΦΕ). Η προϋπόθεση της
 *  τραπεζικής είσπραξης (ν. 5222/2025) ξεκινά την 1.7.2027: δες `bankReceiptMatters`. */
export function presumptiveDeductionRate(rentsPaidViaBank = true): number {
  return rentsPaidViaBank ? PRESUMPTIVE_DEDUCTION_RATE : 0
}

/** Μετράει ο τρόπος είσπραξης σε αυτή τη χρήση; (Κύρωση από 1.7.2027 · ν. 5222/2025.) */
export function bankReceiptMatters(year?: number | null): boolean {
  return year != null && isFinite(year) && year >= FIRST_YEAR_BANK_RECEIPT
}

/**
 * Ο συντελεστής τεκμαρτής έκπτωσης ΤΗΣ ΧΡΗΣΗΣ.
 *
 * Οπου ο τρόπος είσπραξης δεν μετράει ακόμη, η έκπτωση δίνεται ολόκληρη: το να
 * περάσει εκεί ένα «με μετρητά» θα αφαιρούσε έκπτωση που ο νόμος έδινε.
 *
 * ΤΟ 2027 ΕΙΝΑΙ ΜΙΣΗ ΧΡΗΣΗ. Η κύρωση πιάνει μισθώματα που εισπράττονται μετρητά
 * από 1.7.2027 (Α.1187/2026, ΦΕΚ Β΄ 5590/17.09.2026), όχι όλη τη χρονιά. Με
 * ενοίκιο μοιρασμένο ισόποσα, οι μήνες Ιανουάριος ως Ιούνιος κρατούν την
 * έκπτωση: 20.000€ μετρητοίς το 2027 δίνουν φορολογητέο 19.500€, όχι 20.000€.
 * Από το 2028 η κύρωση πιάνει ολόκληρη τη χρήση. Οπου ξέρουμε πώς μοιράζεται
 * το ενοίκιο στους μήνες (νύχτες βραχυχρόνιας, μισθώματα ανά μήνα), τα
 * `monthWeights` δίνουν το ακριβές μερίδιο αντί για το ισόποσο.
 */
export function presumptiveDeductionRateForYear(
  year: number | null | undefined, rentsPaidViaBank = true, monthWeights?: readonly number[],
): number {
  if (rentsPaidViaBank) return PRESUMPTIVE_DEDUCTION_RATE
  return PRESUMPTIVE_DEDUCTION_RATE * (1 - bankReceiptPenaltyShare(year, monthWeights))
}

/**
 * ΤΙ ΚΟΣΤΙΖΟΥΝ ΤΑ ΜΕΤΡΗΤΑ ΣΤΗ ΧΡΗΣΗ, ΣΕ ΕΥΡΩ: ο φόρος με είσπραξη μετρητοίς
 * μείον ο φόρος με είσπραξη μέσω τράπεζας, πάνω στο ίδιο ετήσιο ενοίκιο.
 *
 * ΤΟ ΣΦΑΛΜΑ, ΟΠΩΣ ΗΤΑΝ (20.10.2026). Ο υπολογιστής φόρου ενοικίων αφαιρούσε
 * ΟΛΟΚΛΗΡΗ την έκπτωση για κάθε χρονιά. Ο φόρος της ίδιας κάρτας για το 2027
 * όμως χάνει μόνο το μισό (`presumptiveDeductionRateForYear`, κύρωση από τον
 * Ιούλιο): στα 600€ τον μήνα η κάρτα έγραφε φόρο 1.053€ αντί για 1.026€,
 * δηλαδή 27€ διαφορά· από κάτω όμως έγραφε «κοστίζει 54,00€». Η διαφορά βγαίνει πια
 * από τον ίδιο συντελεστή που βγάζει τον φόρο.
 */
export function cashReceiptTaxCost(gross: number, year: number | null | undefined, brackets: TaxBracket[]): number {
  const taxAt = (viaBank: boolean) => cents(rentalIncomeTax(presumptiveSplit(gross, presumptiveDeductionRateForYear(year, viaBank)).taxable, brackets))
  return cents(taxAt(false) - taxAt(true))
}

/**
 * ΤΑ ΜΕΡΗ ΚΑΝΟΥΝ ΤΟ ΣΥΝΟΛΟ, ΣΤΟ ΛΕΠΤΟ. Ακαθάριστο, έκπτωση και φορολογητέο
 * στρογγυλεύονταν χωριστά: στα 1.000,10€ η έκπτωση γραφόταν 50,01€ και το
 * φορολογητέο 950,10€, άθροισμα 1.000,11€. Η Λογιστική (statement.ts) στρογγυλεύει
 * την έκπτωση και αφαιρεί· οι υπολογιστές κάνουν πλέον το ίδιο, ώστε και ο φόρος να
 * βγαίνει από το ίδιο φορολογητέο παντού.
 */
export function presumptiveSplit(gross: number, rate: number): { gross: number; deduction: number; taxable: number } {
  const g = cents(gross)
  const deduction = cents(g * rate)
  return { gross: g, deduction, taxable: cents(g - deduction) }
}
