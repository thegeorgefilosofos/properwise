// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΟΠΟΙΗΜΕΝΟΣ ΦΟΡΟΣ ΕΝΟΙΚΙΩΝ — σε επίπεδο ΦΟΡΟΛΟΓΟΥΜΕΝΟΥ, όχι ανά ακίνητο.
// ---------------------------------------------------------------------------
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ ΑΥΤΟ ΤΟ ΑΡΧΕΙΟ. Η κλίμακα του άρθρου 40 ΚΦΕ (15/25/35/45) είναι
// ΠΡΟΟΔΕΥΤΙΚΗ ΣΤΟ ΣΥΝΟΛΟ των ενοικίων που δηλώνει ο φορολογούμενος στο Ε1 — δεν
// υπάρχει «φόρος ακινήτου». Ο ιδιοκτήτης τριών διαμερισμάτων με 8.000€ έκαστο
// ΔΕΝ πληρώνει τρεις φορές τον φόρο των 8.000€: πληρώνει έναν φόρο στα 24.000€.
// Η ανά-ακίνητο πρόσθεση υποεκτιμά τον φόρο και μάλιστα σιωπηλά, γιατί κάθε
// ακίνητο ξαναρχίζει από το πρώτο κλιμάκιο του 15%.
//
// Η σωστή λογική ζούσε σε ΜΙΑ οθόνη (Λογιστική). Εδώ εξάγεται ώστε να τη
// μοιράζονται ΟΛΕΣ (Επισκόπηση, Αποδόσεις, Σύγκριση, Δάνειο) — χωρίς αντίγραφο:
// τα σύνολα και ο επιμερισμός προέρχονται από το `consolidateIndividual` του
// lib/accounting/statement.ts, που με τη σειρά του καλεί το lib/billing/greekTax.
//
// ΜΙΑ πηγή αλήθειας και για τον κανόνα της τεκμαρτής έκπτωσης 5%: η προϋπόθεση
// της τραπεζικής είσπραξης (ν. 5222/2025, άρθρο 210) ξεκινά την 1.7.2027, όχι
// το 2026. Το ποσοστό και το κείμενο ζουν εδώ, ώστε καμία καρτέλα να μη λέει
// πια «αυτόματη έκπτωση» ούτε λάθος νόμο/ημερομηνία.
// ═══════════════════════════════════════════════════════════════════════════

import { rentalIncomeTax, marginalRate, rentalBracketsForYear, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT, type TaxBracket } from './greekTax'
import { presumptiveDeductionRateForYear } from './presumptive'
import {
  consolidateIndividual, PRESUMPTIVE_DEDUCTION_RATE,
  type StatementInput, type TaxRegime,
} from '@/lib/accounting/statement'
import { centsOr0 } from '../core/money'
import { fpRate, grDateOf } from '@/lib/core/format'

// Ο κανόνας ζει στο lib/billing/presumptive.ts ώστε οι δημόσιοι υπολογιστές να
// τον παίρνουν χωρίς τη λογιστική κατάσταση· εδώ επανεξάγεται για όσους τον
// διάβαζαν από αυτό το αρχείο.
export { presumptiveDeductionRate, bankReceiptMatters, presumptiveDeductionRateForYear, presumptiveSplit } from './presumptive'

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΤΡΟΠΟΣ ΕΙΣΠΡΑΞΗΣ ΜΕΤΡΑΕΙ ΜΟΝΟ ΑΠΟ ΤΗ ΧΡΗΣΗ 2027 ΚΑΙ ΜΕΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Η προϋπόθεση της τραπεζικής είσπραξης θεσπίστηκε με τον ν. 5222/2025 (άρθρο
// 210 → παρ.5 άρθρου 39 ΚΦΕ), ΟΧΙ τον ν. 5246/2025 που ρυθμίζει την κλίμακα. Η
// έναρξη των κυρώσεων μετατέθηκε στην 1.7.2027 (Α.1187/2026, ΦΕΚ Β΄ 5590/
// 17.09.2026). Άρα ως και τη χρήση 2026 η τεκμαρτή έκπτωση 5% δίνεται
// ΑΝΕΞΑΡΤΗΤΑ από το πώς εισπράχθηκε το ενοίκιο.
//
// ΓΙΑΤΙ ΕΙΝΑΙ ΣΥΝΑΡΤΗΣΗ. Η χρήση κρίνει αν η ερώτηση «μέσω τράπεζας;» αλλάζει
// καν τον φόρο. Χωρίς έτος (ή για χρήσεις πριν το 2027) η έκπτωση δίνεται
// ολόκληρη: το να περάσει εκεί ένα «με μετρητά» θα αφαιρούσε έκπτωση που ο
// νόμος ΔΙΝΕΙ ακόμη.
// ═══════════════════════════════════════════════════════════════════════════

/** Ο νόμος της προϋπόθεσης τραπεζικής είσπραξης (ν. 5222/2025, άρθρο 210). Μία γραφή για κάθε κείμενο. */
export const PRESUMPTIVE_LAW = 'ν. 5222/2025';

/** Το κείμενο του κανόνα, ίδιο σε κάθε οθόνη. ΔΕΝ είναι «αυτόματη» έκπτωση. */
export const PRESUMPTIVE_RULE =
  `Τεκμαρτή έκπτωση 5% για επισκευές/συντήρηση, χωρίς παραστατικά. Από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)} (${PRESUMPTIVE_LAW}) θα προϋποθέτει είσπραξη του ενοικίου μέσω τράπεζας· με μετρητά θα χάνεται και ο φόρος θα υπολογίζεται στο 100% του ενοικίου.`

/**
 * Η προμήθεια πλατφόρμας για ΙΔΙΩΤΗ. Η καρτέλα Πελατών και η εισαγωγή κρατήσεων
 * την έλεγαν «δαπάνη που εκπίπτει». Για εισόδημα από ακίνητη περιουσία φυσικού
 * προσώπου καμία δαπάνη δεν εκπίπτει αναλυτικά: ισχύει μόνο η τεκμαρτή έκπτωση
 * του άρθρου 39 ΚΦΕ. Εκπίπτει μόνο σε επιχειρηματική δραστηριότητα.
 */
export const PLATFORM_FEE_NOTE =
  `Δεν μειώνει το δηλωτέο ακαθάριστο. Για ιδιώτη δεν μειώνει ούτε τον φόρο: ισχύει μόνο η τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)}. Εκπίπτει μόνο σε επιχείρηση.`

/** Γιατί ο φόρος δεν είναι «ανά ακίνητο» — το ίδιο λεκτικό σε κάθε οθόνη. */
export const CONSOLIDATION_NOTE =
  'Ο φόρος εισοδήματος από ενοίκια είναι προοδευτικός στο ΣΥΝΟΛΟ των ακινήτων σου (Ε1), όχι ανά ακίνητο. Υπολογίζεται μία φορά στο άθροισμα και επιμερίζεται εδώ κατ’ αναλογία του φορολογητέου κάθε ακινήτου.'

/** Ένα ακίνητο ως πηγή εισοδήματος για την ενοποίηση. */
export interface RentSource {
  id: string
  /** Ετήσιο ΜΕΙΚΤΟ ενοίκιο (δεδουλευμένο) ή μεικτά έσοδα βραχυχρόνιας. */
  annualRent: number
  /** Βραχυχρόνια μίσθωση; (ίδια κλίμακα, διαφορετικά τέλη — δες statement.ts). */
  shortTerm?: boolean
  /** Εισπράττεται μέσω τράπεζας; Default true. */
  rentsPaidViaBank?: boolean
  /**
   * Τα έσοδα βραχυχρόνιας του ακινήτου είναι επιχειρηματικά (άρθρο 39Α ΚΦΕ) και
   * δεν είναι μέσα στο `annualRent`: εκεί μένει μόνο ό,τι φορολογείται με την
   * κλίμακα ενοικίων. Το γράφει μόνο η `taxpayerRentSources`.
   */
  strBusiness?: boolean
  /** Το εισόδημα ανά μήνα (Ιανουάριος πρώτος). Το 2027 η κύρωση των μετρητών πιάνει μόνο
   *  τους μήνες από τον Ιούλιο· χωρίς αυτό μετρά ισόποσα. */
  monthWeights?: readonly number[]
}

export interface ConsolidatedShare {
  id: string
  annualRent: number
  /** Φορολογητέο του ακινήτου (μεικτά μείον τεκμαρτή έκπτωση). */
  taxableIncome: number
  /** Το μερίδιό του από τον ΕΝΑ φόρο του φορολογούμενου. */
  taxShare: number
  /** Τι θα έδειχνε ο ΛΑΘΟΣ ανά-ακίνητο υπολογισμός (μόνο για σύγκριση/επεξήγηση). */
  standaloneTax: number
}

export interface ConsolidatedRentTax {
  /** Πόσα ακίνητα έχουν πραγματικό εισόδημα (μόνο αυτά μπαίνουν στην κλίμακα). */
  count: number
  totalAnnualRent: number
  totalTaxable: number
  /** Ο ΕΝΑΣ προοδευτικός φόρος του φορολογούμενου. */
  totalTax: number
  /** Μέσος συντελεστής επί των μεικτών. */
  effectiveRate: number
  /** Οριακός συντελεστής στο συνολικό φορολογητέο (τι κοστίζει το επόμενο ευρώ). */
  marginalRate: number
  perProperty: ConsolidatedShare[]
  /** Άθροισμα των ανά-ακίνητο φόρων — η μέθοδος που καταργείται. */
  sumOfStandaloneTax: number
  /** Πόσο υποεκτιμούσε η ανά-ακίνητο μέθοδος (≥ 0). */
  understatement: number
}

const regimeOf = (s: RentSource): TaxRegime =>
  s.shortTerm ? 'individual_shortterm' : 'individual_longterm'

/**
 * Ο φόρος του φορολογούμενου από ΟΛΑ τα ακίνητα, με επιμερισμό ανά ακίνητο.
 * Τα ακίνητα χωρίς εισόδημα επιστρέφονται με μηδενικό μερίδιο (δεν αλλοιώνουν
 * την κλίμακα, αλλά ούτε εξαφανίζονται από την οθόνη που τα εμφανίζει).
 */
export function consolidateRentTax(items: RentSource[], givenBrackets?: TaxBracket[], year?: number | null): ConsolidatedRentTax {
  // Η ΚΛΙΜΑΚΑ ΑΚΟΛΟΥΘΕΙ ΤΟ ΕΤΟΣ. Κανένας καλών δεν έδινε κλίμακα, οπότε και τα ενοίκια του
  // 2025 έβγαιναν με του 2026: στα 20.000€ η Νόα έγραφε 3.550€ αντί για 4.250€ και η
  // σύγκριση «από πέρυσι» της Επισκόπησης έπαιρνε μικρότερο φόρο για πέρυσι.
  const brackets = givenBrackets ?? rentalBracketsForYear(year)
  // Ο τρόπος είσπραξης αλλάζει τον φόρο ΜΟΝΟ όταν η κύρωση ισχύει (χρήσεις από
  // το 2027). Ως τότε κάθε ακίνητο κρατά την τεκμαρτή έκπτωση, ό,τι κι αν
  // δήλωσε ο χρήστης για την τράπεζα· δες `presumptiveDeductionRateForYear`.
  const earning = items.filter(i => (Number(i.annualRent) || 0) > 0)
  const empty: ConsolidatedRentTax = {
    count: 0, totalAnnualRent: 0, totalTaxable: 0, totalTax: 0,
    effectiveRate: 0, marginalRate: 0,
    perProperty: items.map(i => ({ id: i.id, annualRent: 0, taxableIncome: 0, taxShare: 0, standaloneTax: 0 })),
    sumOfStandaloneTax: 0, understatement: 0,
  }
  if (!earning.length) return empty

  // ΔΕΝ ξαναγράφουμε την ενοποίηση: τη ζητάμε από τη μηχανή της Λογιστικής.
  const con = consolidateIndividual(earning.map(i => ({
    id: i.id,
    input: {
      regime: regimeOf(i),
      grossIncome: Number(i.annualRent) || 0,
      // Ο συντελεστής της χρήσης, όχι ναι ή όχι: το 2027 η κύρωση πιάνει μόνο
      // τους μήνες από τον Ιούλιο (δες `presumptiveDeductionRateForYear`).
      presumptiveRate: presumptiveDeductionRateForYear(year, i.rentsPaidViaBank !== false, i.monthWeights),
    } satisfies StatementInput,
  })), brackets)

  const byId = new Map(con.perProperty.map(p => [p.id, p]))
  const perProperty: ConsolidatedShare[] = items.map(i => {
    const hit = byId.get(i.id)
    if (!hit) return { id: i.id, annualRent: 0, taxableIncome: 0, taxShare: 0, standaloneTax: 0 }
    return {
      id: i.id,
      annualRent: hit.statement.grossIncome,
      taxableIncome: hit.statement.taxableIncome,
      taxShare: hit.taxShare,
      standaloneTax: centsOr0(rentalIncomeTax(hit.statement.taxableIncome, brackets)),
    }
  })

  const sumOfStandaloneTax = centsOr0(perProperty.reduce((s, p) => s + p.standaloneTax, 0))
  return {
    count: earning.length,
    totalAnnualRent: con.grossIncome,
    totalTaxable: con.taxableIncome,
    totalTax: con.incomeTax,
    effectiveRate: con.effectiveRate,
    marginalRate: marginalRate(con.taxableIncome, brackets),
    perProperty,
    sumOfStandaloneTax,
    understatement: centsOr0(Math.max(0, con.incomeTax - sumOfStandaloneTax)),
  }
}

/** Το μερίδιο φόρου ενός ακινήτου μέσα στο χαρτοφυλάκιο (0 αν δεν έχει εισόδημα). */
export function taxShareOf(result: ConsolidatedRentTax, id: string): number {
  return result.perProperty.find(p => p.id === id)?.taxShare ?? 0
}

/**
 * Σύντομη, ειλικρινής εξήγηση για κάτω από τον αριθμό: πόσα ακίνητα, πόσο το
 * σύνολο, πόσος ο ένας φόρος. Με ένα ακίνητο δεν υπάρχει τίποτα να εξηγηθεί.
 */
export function consolidationSummary(result: ConsolidatedRentTax, fmtEur: (n: number) => string): string | null {
  if (result.count < 2) return null
  return `Υπολογισμένος στο σύνολο ${result.count} ακινήτων (${fmtEur(Math.round(result.totalAnnualRent))} ενοίκια, φόρος ${fmtEur(Math.round(result.totalTax))}) και επιμερισμένος κατ’ αναλογία. Η πρόσθεση ανά ακίνητο θα έδειχνε ${fmtEur(Math.round(result.sumOfStandaloneTax))}, δηλαδή ${fmtEur(Math.round(result.understatement))} λιγότερα.`
}
