// ═══════════════════════════════════════════════════════════════════════════
// Ο ΦΟΡΟΣ ΤΩΝ ΕΝΟΙΚΙΩΝ ΤΟΥ ΔΗΜΟΣΙΟΥ ΥΠΟΛΟΓΙΣΤΗ, ΕΞΩ ΑΠΟ ΤΗ ΣΕΛΙΔΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο υπολογισμός ζούσε μέσα στο `useMemo` του
// app/ypologismos-forou-enoikion/RentTaxCalculator.tsx. Τον χρειάζεται πια και
// ο διακομιστής MCP (lib/mcp/tools.ts): ο αριθμός που δίνει ένας βοηθός AI
// πρέπει να είναι ΑΚΡΙΒΩΣ αυτός που δείχνει η σελίδα για τα ίδια στοιχεία.
// Δύο αντίγραφα θα διαφωνούσαν στην πρώτη αλλαγή του νόμου. Οι εξηγήσεις κάθε
// γραμμής μένουν εδώ, όπως ήταν στη σελίδα.
// ═══════════════════════════════════════════════════════════════════════════
import { rentalIncomeTax, marginalRate, rentalBracketsForYear, FIRST_YEAR_NEW_BRACKETS } from '@/lib/billing/greekTax';
import { presumptiveDeductionRateForYear, presumptiveSplit, cashReceiptTaxCost } from '@/lib/billing/presumptive';
import { roundHalfUp } from '@/lib/core/money';

/**
 * Η πρώτη χρονιά εισοδήματος που προσφέρει ο υπολογιστής: η τελευταία με την
 * παλιά κλίμακα (lib/core/declarationYear.ts κλειδώνει το `etos` μέσα σε αυτές).
 */
export const RENT_FIRST_YEAR = FIRST_YEAR_NEW_BRACKETS - 1;

/** Οι μήνες μίας χρονιάς: περισσότεροι κόβονται εδώ. */
export const RENT_MAX_MONTHS = 12;

/** Ο,τι δείχνει ο υπολογιστής για ένα μηνιαίο ενοίκιο, μήνες, χρονιά και τρόπο είσπραξης. */
export function rentTaxFigures(monthly: number, months: number, year: number, viaBank: boolean) {
  const m = Math.max(0, monthly);
  const n = Math.min(RENT_MAX_MONTHS, Math.max(0, Math.round(months)));
  const brackets = rentalBracketsForYear(year);
  // Τεκμαρτή έκπτωση: ο νόμος τη δίνει χωρίς αποδείξεις, οπότε είναι το
  // ρεαλιστικό ελάχιστο για κάθε ιδιοκτήτη — και ο φόρος υπολογίζεται πάνω σε
  // αυτό, όχι στο μεικτό. Από 1.7.2027 προϋποθέτει τραπεζική είσπραξη
  // (ν. 5222/2025)· τότε ο συντελεστής μηδενίζει όταν ο χρήστης πει «μετρητά».
  const rate = presumptiveDeductionRateForYear(year, viaBank);
  const { gross, deduction, taxable } = presumptiveSplit(m * n, rate);
  // ΣΤΟ ΛΕΠΤΟ, ΠΡΙΝ ΑΠΟ ΤΗΝ ΑΦΑΙΡΕΣΗ (έλεγχος υπολογιστών, 23/12/2026). Ο φόρος
  // έμενε ακατέργαστος: 750€ × 7 μήνες έδιναν 748,125 και η ανάλυση έγραφε
  // 5.250,00 − 748,13 = 4.501,88, ένα λεπτό που ο αναγνώστης δεν ξαναβγάζει.
  // Στρογγυλεύεται μία φορά, μισό λεπτό προς τα πάνω, όπως κάθε ποσό φόρου που
  // γράφεται σε εκκαθαριστικό· τα καθαρά είναι η αφαίρεση των δύο ποσών της
  // οθόνης (lib/tools/golden/golden.test.ts, «η ανάλυση κλείνει στο λεπτό»).
  const tax = roundHalfUp(rentalIncomeTax(taxable, brackets), 2);
  return {
    gross, taxable, tax, months: n,
    deduction,
    net: roundHalfUp(gross - tax, 2),
    marginal: marginalRate(taxable, brackets),
    // ΤΟ ΠΟΣΟΣΤΟ ΜΕΤΡΙΕΤΑΙ ΣΤΟ ΕΝΟΙΚΙΟ, ΟΧΙ ΣΤΟ ΦΟΡΟΛΟΓΗΤΕΟ. Ο «πραγματικός
    // συντελεστής» ήταν φόρος διά φορολογητέο (15,00% στα 7.200€) και καθόταν
    // δίπλα στο ετήσιο ενοίκιο: ο αναγνώστης τον διάβαζε ως το μερίδιο του
    // ενοικίου που πάει στον φόρο, που είναι 1.026 / 7.200 = 14,25%.
    rentShare: gross > 0 ? tax / gross : 0,
    monthlyNet: n > 0 ? (gross - tax) / n : 0,
    // ΤΙ ΚΟΣΤΙΖΟΥΝ ΤΑ ΜΕΤΡΗΤΑ, ΣΕ ΕΥΡΩ. Η διαφορά των δύο φόρων, όχι το 5%
    // του ενοικίου: η έκπτωση μειώνει τη ΒΑΣΗ, οπότε το κόστος εξαρτάται από
    // το κλιμάκιο. Στα 7.200€ είναι 54,00€ (15%), στα 48.000€ είναι 108,00€
    // (45%) — ένα ποσοστό στη θέση αυτού του αριθμού θα ήταν λάθος. Το 2027
    // η κύρωση πιάνει μόνο το δεύτερο εξάμηνο, άρα 27,00€ στα 7.200€: ο ίδιος
    // συντελεστής με τον φόρο της κάρτας (lib/billing/presumptive.ts).
    cashCost: cashReceiptTaxCost(gross, year, brackets),
  };
}
