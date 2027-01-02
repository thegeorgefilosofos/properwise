// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΛΙΜΑΚΑ ΤΗΣ ΑΤΟΜΙΚΗΣ ΕΠΙΧΕΙΡΗΣΗΣ ΓΙΑ ΤΗ ΧΡΗΣΗ ΚΑΙ ΤΑ ΑΚΑΘΑΡΙΣΤΑ ΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΔΙΟΡΘΩΝΕΙ (01/01/2027, έλεγχος με ανεξάρτητο υπολογισμό από τον νόμο):
//   1. Ο μισός συντελεστής του πρώτου κλιμακίου στην πρώτη τριετία δίνεται
//      «εφόσον το ετήσιο ακαθάριστο εισόδημα από επιχειρηματική δραστηριότητα δεν
//      υπερβαίνει τις δέκα χιλιάδες (10.000) ευρώ» (άρθρο 29 §2 ΚΦΕ, ν. 4172/2013,
//      ΦΕΚ Α΄ 167/23.07.2013). Δινόταν σε κάθε τζίρο: 15.000€ έβγαιναν 450€ κάτω.
//   2. Χρήση πριν από το 2026 φορολογείται με την κλίμακα του 2025. Το
//      `art15Brackets` δίνει πάντα του 2026: 20.000€ κέρδη του 2025 έβγαιναν
//      2.900€ αντί για 3.100€. Οι συντελεστές νέων και τέκνων του ν. 5246/2025
//      αρχίζουν από το φορολογικό έτος 2026 και δεν μπαίνουν πίσω.
//   3. Το ελάχιστο καθαρό εισόδημα (άρθρο 28Α) δεν εφαρμόζεται στα τρία πρώτα έτη
//      (άρθρο 28Γ ΚΦΕ, ν. 5073/2023, ΦΕΚ Α΄ 204/11.12.2023). Μπαίνανε τα μισά.
//   4. Ίδια παράγραφος: στο τέταρτο έτος το ελάχιστο «μειώνεται κατά δύο τρίτα (2/3)»
//      και στο πέμπτο «κατά ένα τρίτο (1/3)». Ως τις 02/01/2027 έμπαινε ολόκληρο:
//      στο τέταρτο έτος 12.880€ αντί για 4.293€.
// ═══════════════════════════════════════════════════════════════════════════
import {
  art15Brackets, BUSINESS_INCOME_BRACKETS_2025, NEW_PROFESSIONAL_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS,
  type Art15Profile, type TaxBracket,
} from '@/lib/billing/greekTax'

/** Ως ποιο ετήσιο ακαθάριστο ισχύει ο μισός συντελεστής της πρώτης τριετίας (άρθρο 29 §2 ΚΦΕ). */
export const NEW_PROFESSIONAL_GROSS_CAP = 10000

/** Δικαιούται τον μισό συντελεστή του πρώτου κλιμακίου; Το όριο είναι στα ΑΚΑΘΑΡΙΣΤΑ, όχι στα κέρδη. */
export const newProfessionalRateApplies = (firstThreeYears: boolean | undefined, gross: number): boolean =>
  !!firstThreeYears && gross <= NEW_PROFESSIONAL_GROSS_CAP

/** Η κλίμακα που χρεώνει η ατομική, από το προφίλ, τη χρήση και τα ακαθάριστα. */
export function soleBrackets(p: Omit<Art15Profile, 'farmerAgriculturalProfit'> & { gross: number }): TaxBracket[] {
  const reduced = newProfessionalRateApplies(p.firstThreeYears, p.gross)
  if (p.taxYear != null && p.taxYear < FIRST_YEAR_NEW_BRACKETS) {
    return BUSINESS_INCOME_BRACKETS_2025.map((b, i) => i === 0 && reduced ? { ...b, rate: NEW_PROFESSIONAL_BRACKETS_2026[0].rate } : b)
  }
  return art15Brackets({ taxYear: p.taxYear, age: p.age, firstThreeYears: reduced, dependentChildren: p.dependentChildren })
}

/** Ποιο έτος δραστηριότητας διανύει η ατομική, από την πρώτη έναρξη. */
export type SoleYears = 'first3' | 'fourth' | 'fifth' | 'later'
export const SOLE_YEARS: readonly SoleYears[] = ['first3', 'fourth', 'fifth', 'later']
export const SOLE_YEARS_LABEL: Record<SoleYears, string> = { first3: '1ο έως 3ο έτος', fourth: '4ο έτος', fifth: '5ο έτος', later: '6ο έτος και μετά' }

/** Τι μένει από το ελάχιστο κάθε έτος (άρθρο 28Γ παρ. 1 ΚΦΕ). */
const MIN_INCOME_SHARE: Record<SoleYears, number> = { first3: 0, fourth: 1 / 3, fifth: 2 / 3, later: 1 }

/** Το ελάχιστο καθαρό εισόδημα της ατομικής, ή `undefined` όταν δεν εφαρμόζεται. */
export const soleMinIncome = (amount: number, years: SoleYears): number | undefined =>
  years === 'first3' ? undefined : Math.round(amount * MIN_INCOME_SHARE[years])
