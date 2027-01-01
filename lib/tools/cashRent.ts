// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΟΙΚΙΟ ΣΤΟ ΧΕΡΙ: ΤΙ ΧΑΝΕΤΑΙ ΤΟΝ ΧΡΟΝΟ ΚΑΙ ΑΠΟ ΤΟΥΣ ΔΥΟ (01/01/2027)
// ─────────────────────────────────────────────────────────────────────────
// Ο υπολογιστής φόρου ενοικίων λέει μόνο το κόστος του ιδιοκτήτη. Το άρθρο 210
// ν. 5222/2025 έχει δύο πλευρές: παρ. 2 (ο ιδιοκτήτης χάνει την τεκμαρτή έκπτωση)
// και παρ. 3 (ο ενοικιαστής αποκλείεται από τις ενισχύσεις για τη μίσθωση, άρα και
// από την επιστροφή ενοικίου). Εδώ αθροίζονται, με τις ΙΔΙΕΣ συναρτήσεις που
// βγάζουν το κάθε ποσό αλλού. Κανένας συντελεστής δεν γράφεται σε αυτό το αρχείο.
//
// ΟΛΟΚΛΗΡΟΣ ΧΡΟΝΟΣ. Το 2027 είναι μισό (έναρξη 01/07/2027)· ο υπολογισμός γίνεται
// για το πρώτο πλήρες έτος με την κύρωση σε ισχύ.
// ═══════════════════════════════════════════════════════════════════════════
import { FIRST_YEAR_BANK_RECEIPT, rentalBracketsForYear } from '../billing/greekTax';
import { cashReceiptTaxCost } from '../billing/presumptive';
import { rebateAmount } from '../guides/rentRebate';

/** Το πρώτο έτος όπου η κύρωση πιάνει και τους δώδεκα μήνες. */
export const CASH_RENT_YEAR = FIRST_YEAR_BANK_RECEIPT + 1;

export interface CashRentLoss { tenant: number; owner: number; total: number }

/** Τι χάνουν ενοικιαστής και ιδιοκτήτης αν το ενοίκιο πληρώνεται στο χέρι όλο τον χρόνο. */
export function cashRentLoss({ monthly, rebate }: { monthly: number; rebate: boolean }): CashRentLoss {
  const gross = Math.max(0, monthly || 0) * 12;
  const cents = (n: number) => Math.round(n * 100) / 100;
  const owner = cents(cashReceiptTaxCost(gross, CASH_RENT_YEAR, rentalBracketsForYear(CASH_RENT_YEAR)));
  const tenant = rebate ? rebateAmount({ annualRent: gross, children: 0 }) : 0;
  return { tenant, owner, total: cents(tenant + owner) };
}
