// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ πηγή αλήθειας για την «Κατάσταση Αποτελεσμάτων» ακινήτου/χαρτοφυλακίου.
// Καθαρές συναρτήσεις (χωρίς I/O, χωρίς DOM). Ποσά σε EUR (αριθμοί), στρογγυλά
// σε λεπτά. Επαναχρησιμοποιεί ΤΗ φορολογική πηγή αλήθειας (lib/billing/greekTax)
// ώστε ο φόρος/καθαρό να ΜΗ διαφέρει από καρτέλα σε καρτέλα (καταργεί το «flat
// 15%» και τους πολλαπλούς ορισμούς του «καθαρού» στο app).
//
// Φορολογική μεταχείριση (φυσικά πρόσωπα, ν. 4172/2013 άρθρο 39 & 40):
//   • ΜΑΚΡΟΧΡΟΝΙΑ κατοικίας: φορολογείται το μεικτό ενοίκιο, με ΤΕΚΜΑΡΤΗ έκπτωση
//     5% για δαπάνες επισκευής/συντήρησης (χωρίς παραστατικά). Οι λοιπές δαπάνες
//     ΔΕΝ εκπίπτουν για ιδιώτη. Τόκοι δανείου & ΕΝΦΙΑ ΔΕΝ εκπίπτουν.
//   • ΒΡΑΧΥΧΡΟΝΙΑ (φυσικό πρόσωπο, χωρίς παροχή υπηρεσιών): εισόδημα ακινήτων,
//     ίδια κλίμακα· επιπλέον ΤΑΚΚ (ανά διανυκτέρευση) & τέλος παρεπιδημούντων.
//   • ΕΠΑΓΓΕΛΜΑΤΙΑΣ/ΕΠΙΧΕΙΡΗΣΗ (ΕΛΠ): εκπίπτουν αναλυτικά έξοδα, ΑΠΟΣΒΕΣΕΙΣ και
//     ΤΟΚΟΙ δανείου· φόρος επί του καθαρού κέρδους (συντ. παραμετρικός).
// Οι κανόνες αλλάζουν· τα ποσά επιβεβαιώνονται στην ΑΑΔΕ/λογιστή (το UI το λέει).
// ═══════════════════════════════════════════════════════════════════════════

import {
  rentalIncomeTax, advanceTaxRate, CORPORATE_TAX_RATE_2026,
  DIVIDEND_WITHHOLDING_RATE, type TaxBracket,
} from '@/lib/billing/greekTax'
import { fp } from '@/lib/core/format'
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive'
import { roundHalfUp, allocateCents } from '../core/money';
import { netAfterTax } from './net'
import { soleBrackets } from './businessScale'
import { NET_LABELS } from '../facts/labels'
import { STR_BUSINESS_LABELS } from '../facts/strBusiness'

const cents = (n: number): number => roundHalfUp((Number.isFinite(n) ? n : 0), 2)
const pos = (n: number): number => Math.max(0, cents(n))

export type TaxRegime = 'individual_longterm' | 'individual_shortterm' | 'business'

/** Τεκμαρτή έκπτωση φυσικού προσώπου για επισκευές/συντήρηση (5%). Μία πηγή: lib/billing/presumptive.ts. */
export { PRESUMPTIVE_DEDUCTION_RATE }

export interface StatementInput {
  regime: TaxRegime
  /**
   * Το φορολογικό έτος του εισοδήματος. Το διαβάζει η προκαταβολή φόρου της
   * ατομικής (55% έως το 2026, 50% από το 2027, άρθρο 12 ν. 5355/2026). Χωρίς
   * αυτό, οι κανόνες του 2026.
   */
  taxYear?: number
  /** Μεικτά έσοδα περιόδου (εισπραγμένο ενοίκιο ή μεικτά βραχυχρόνιας). */
  grossIncome: number
  /** Εκπιπτόμενα λειτουργικά έξοδα — ΜΟΝΟ για επαγγελματία (ΕΛΠ). */
  itemizedExpenses?: number
  /** Ετήσιες αποσβέσεις — ΜΟΝΟ για επαγγελματία. */
  depreciation?: number
  /** Εκπιπτόμενοι τόκοι δανείου — ΜΟΝΟ για επαγγελματία. */
  loanInterest?: number
  /** Ετήσια απόσβεση κτιρίου (4%) — ΜΟΝΟ για επιχείρηση· η γη δεν αποσβένεται. */
  buildingDepreciation?: number
  /** Ασφαλιστικές εισφορές ΕΦΚΑ — εκπίπτουν & είναι ταμειακή εκροή (ατομική). */
  ekfaContributions?: number
  /** Νομική μορφή επιχείρησης: 'sole' = ατομική (προοδευτική κλίμακα 9–44%),
   *  'company' = νομικό πρόσωπο (σταθερό 22%). Default 'sole'. */
  businessForm?: 'sole' | 'company'
  /** Πρώτη τριετία νέας δραστηριότητας: μειωμένο 1ο κλιμάκιο (4,5%) & μειωμένη
   *  προκαταβολή (−50%) — άρθρα 29/69. */
  firstThreeYears?: boolean
  /** Ποσοστό διανομής κερδών νομικού προσώπου (0–1) — προσθέτει 5% φόρο μερισμάτων. */
  companyDistribution?: number
  /** Τεκμαρτό ελάχιστο καθαρό εισόδημα ελεύθερου επαγγελματία (ν. 5073/2023):
   *  αν το πραγματικό καθαρό είναι χαμηλότερο, φορολογείται το ελάχιστο (ατομική). */
  presumptiveMinIncome?: number
  /** Ηλικία φορολογουμένου — ενεργοποιεί τη μειωμένη κλίμακα νέων (ν. 5246/2025)
   *  ΜΟΝΟ για ατομική επιχείρηση (άρθρο 15). Δεν αφορά παθητικά ενοίκια. */
  taxpayerAge?: number
  /** Εξαρτώμενα τέκνα: μειωμένοι συντελεστές στα τρία πρώτα κλιμάκια και μηδέν
   *  στα δύο πρώτα με 3 τέκνα (από το 2027· 4 ως το 2026). Αρθρο 15 παρ. 1
   *  περ. β΄ έως δ΄ ΚΦΕ, όπως τη διατύπωσε το άρθρο 4 ν. 5355/2026. ΜΟΝΟ για
   *  ατομική επιχείρηση· τα ενοίκια του άρθρου 40 έχουν δική τους κλίμακα. */
  dependentChildren?: number
  /** Χειροκίνητος συντελεστής νομικού προσώπου (default 22%). */
  businessTaxRate?: number
  /** Προαιρετική προσαρμογή κλίμακας (δοκιμές/μελλοντικά έτη). */
  brackets?: TaxBracket[]
  /** Ποσοστό τεκμαρτής έκπτωσης (default 5% για φυσικά πρόσωπα, 0 για επιχείρηση). */
  presumptiveRate?: number
  /** Εισπράχθηκαν τα ενοίκια με τραπεζικό/ηλεκτρονικό μέσο; Από 1.7.2027 (ν. 5222/2025)
   *  αν ΟΧΙ (μετρητά), χάνεται η τεκμαρτή έκπτωση 5% → φορολογείται το 100%. Το φράγμα
   *  ανά χρήση το κάνει ο καλών (bankReceiptMatters). Default true. */
  rentsPaidViaBank?: boolean

  // ── Ταμειακές εκροές που ΔΕΝ επηρεάζουν τη φορολογική βάση φυσικού προσώπου ──
  /** ΕΝΦΙΑ (φόρος ακίνητης περιουσίας) — εκροή, όχι έκπτωση για ιδιώτη. */
  enfia?: number
  /** Από πού ήρθε το ποσό του ΕΝΦΙΑ. Η γραμμή το λέει, γιατί περσινό ποσό και
   *  εκτίμηση δεν είναι το φετινό εκκαθαριστικό. Χωρίς τιμή: σκέτο «ΕΝΦΙΑ». */
  enfiaBasis?: EnfiaBasis
  /** ΤΑΚΚ (τέλος ανθεκτικότητας) — βραχυχρόνια. */
  climateLevy?: number
  /** Τέλος παρεπιδημούντων — βραχυχρόνια. */
  municipalTax?: number
  /** Λοιπές πραγματικές ταμειακές δαπάνες (καθαρισμοί, προμήθειες, μη εκπιπτόμενα). */
  otherCashExpenses?: number
  /** Δόσεις δανείου (κεφάλαιο) — χρηματοοικονομική εκροή. */
  loanPrincipal?: number
  /** Ανείσπρακτα έσοδα: φορολογούνται (δεδουλευμένο) αλλά ΔΕΝ μπήκαν στο ταμείο. */
  uncollectedIncome?: number
  /** Ό,τι από τα μεικτά ΔΕΝ μπήκε στο ταμείο: τα ανείσπρακτα ΣΥΝ οι δόσεις που
   *  δεν έχουν λήξει ακόμη (lib/rent/due.ts). Το ταμείο αφαιρεί αυτό· η απαλλαγή
   *  του άρθρου 39 §4 μένει στο `uncollectedIncome`. Χωρίς τιμή: τα ανείσπρακτα. */
  uncashedIncome?: number
  /** Τα ανείσπρακτα διεκδικήθηκαν νομικά πριν την προθεσμία δήλωσης (άρθρο 39 §4):
   *  τότε ΔΕΝ φορολογούνται μέχρι να εισπραχθούν (κωδ. 125–126 Ε1). */
  legallyClaimedUncollected?: boolean
  /** Ρητός φόρος εισοδήματος (π.χ. μερίδιο του προοδευτικού φόρου χαρτοφυλακίου,
   *  Ε1). Αν δοθεί, υπερισχύει του εσωτερικού υπολογισμού. */
  overrideIncomeTax?: number
  /**
   * Βραχυχρόνια που είναι επιχειρηματικό εισόδημα (άρθρο 39Α ΚΦΕ) σε φυσικό
   * πρόσωπο χωρίς βιβλία εδώ: ο φόρος της δεν υπολογίζεται. Φεύγουν οι γραμμές
   * της κλίμακας ενοικίων και κάθε καθαρό γράφει «πριν από τον φόρο
   * εισοδήματος». Το `overrideIncomeTax` είναι τότε ο φόρος των μακροχρόνιων
   * ενοικίων του ακινήτου, αν υπήρξαν.
   */
  strBusiness?: boolean
}

/** Η πηγή του ποσού ΕΝΦΙΑ, με τη σειρά αξιοπιστίας του `enfiaInUse`. */
export type EnfiaBasis = 'declared' | 'lastYear' | 'estimate'

const ENFIA_LINE_LABEL: Record<EnfiaBasis, string> = {
  declared: 'ΕΝΦΙΑ',
  lastYear: 'ΕΝΦΙΑ (περσινό ποσό)',
  estimate: 'ΕΝΦΙΑ (εκτίμηση)',
}

export type LineKind = 'income' | 'deduction' | 'subtotal' | 'tax' | 'result' | 'memo'

export interface StatementLine {
  key: string
  label: string
  amount: number
  kind: LineKind
  /** true = αφαιρετικό στην εμφάνιση (δείχνεται με −). */
  negative?: boolean
}

export interface IncomeStatement {
  regime: TaxRegime
  grossIncome: number
  presumptiveDeduction: number
  deductibleExpenses: number
  depreciation: number
  interest: number
  taxableIncome: number
  incomeTax: number
  /** Προκαταβολή φόρου έναντι επόμενου έτους (επιχείρηση· πιστώνεται του χρόνου). */
  advanceTax: number
  /** Φόρος μερισμάτων 5% στη διανομή κερδών νομικού προσώπου. */
  dividendTax: number
  /** Πραγματικός (μέσος) συντελεστής φόρου εισοδήματος. */
  effectiveRate: number
  /** Ο φόρος της βραχυχρόνιας λείπει (`StatementInput.strBusiness`): η οθόνη το λέει, δεν δείχνει 0. */
  strBusiness?: boolean
  /** Λοιποί φόροι/τέλη ακινήτου (ΕΝΦΙΑ + ΤΑΚΚ + παρεπιδημούντων) — εκτός φόρου εισ. */
  propertyTaxes: number
  /** Λογιστικό καθαρό αποτέλεσμα μετά φόρου εισοδήματος (πριν φόρους ακινήτου/δάνειο). */
  netProfit: number
  /** Ό,τι μένει μετά από φόρους, τέλη και δαπάνες, ΠΡΙΝ από τις δόσεις δανείου. */
  netBeforeLoan: number
  /** Πραγματικό ταμειακό υπόλοιπο μετά από ΟΛΑ (φόροι, τέλη, δάνειο, δαπάνες). */
  netCash: number
  lines: StatementLine[]
}

// ── Κατάσταση Αποτελεσμάτων ────────────────────────────────────────────────
export function incomeStatement(input: StatementInput): IncomeStatement {
  const regime = input.regime
  const gross = pos(input.grossIncome)
  const business = regime === 'business'
  const strBusiness = !business && !!input.strBusiness
  // Τεκμαρτή έκπτωση 5% για φυσικό πρόσωπο (άρθρο 39 §4 ΚΦΕ): ισχύει στη μακροχρόνια
  // ΚΑΙ στη βραχυχρόνια χωρίς υπηρεσίες (εισόδημα ακίνητης περιουσίας) — ίδια βάση με
  // το lib/tax/shortTermTax. Δεν ισχύει για επιχείρηση (ΕΛΠ).
  // Η προϋπόθεση τραπεζικής είσπραξης (ν. 5222/2025, κύρωση από 1.7.2027) φράζεται
  // κατά χρήση στους καλούντες (bankReceiptMatters)· εδώ ο συντελεστής ακολουθεί
  // το `rentsPaidViaBank` που ήδη έχει περάσει από εκείνο το φράγμα.
  const rentsPaidViaBank = input.rentsPaidViaBank !== false
  const baseRate = input.presumptiveRate ?? (business ? 0 : PRESUMPTIVE_DEDUCTION_RATE)
  const presumptiveRate = rentsPaidViaBank ? baseRate : 0

  const itemized = business ? pos(input.itemizedExpenses ?? 0) : 0
  const inventoryDepr = business ? pos(input.depreciation ?? 0) : 0
  const buildingDepr = business ? pos(input.buildingDepreciation ?? 0) : 0
  const depreciation = cents(inventoryDepr + buildingDepr)
  const interest = business ? pos(input.loanInterest ?? 0) : 0
  const company = business && input.businessForm === 'company'
  // ΕΦΚΑ: εκπίπτει από το εισόδημα ΑΤΟΜΙΚΗΣ επιχείρησης (όχι νομικού προσώπου).
  const ekfa = business && !company ? pos(input.ekfaContributions ?? 0) : 0
  const uncollectedPre = pos(input.uncollectedIncome ?? 0)
  // Νομικά διεκδικημένα ανείσπρακτα: εξαιρούνται από το φορολογητέο εισόδημα (άρθρο 39 §4).
  const uncollectedReliefBase = input.legallyClaimedUncollected ? uncollectedPre : 0
  // Το εισόδημα που φορολογείται (φυσικό πρόσωπο) είναι τα μεικτά μείον τα διεκδικημένα
  // ανείσπρακτα· η τεκμαρτή 5% έκπτωση υπολογίζεται πάνω σε αυτό.
  const taxableGross = business ? gross : pos(gross - uncollectedReliefBase)
  const presumptive = business || strBusiness ? 0 : cents(taxableGross * presumptiveRate)

  // Πραγματική επιχειρηματική βάση (καθαρό κέρδος): μεικτά μείον όλες τις εκπτώσεις.
  // Χρησιμοποιείται για το ΛΟΓΙΣΤΙΚΟ καθαρό αποτέλεσμα, ώστε να ΜΗΝ επηρεάζεται από
  // το τεκμαρτό ελάχιστο (που είναι φορολογική παραδοχή, όχι πραγματικό κέρδος).
  const businessBase = business ? pos(gross - itemized - depreciation - interest - ekfa) : 0

  // Φορολογική βάση
  let taxable: number
  if (business) {
    taxable = businessBase
    // Τεκμαρτό ελάχιστο καθαρό εισόδημα ελεύθερου επαγγελματία (ατομική).
    if (!company && input.presumptiveMinIncome != null) taxable = Math.max(taxable, pos(input.presumptiveMinIncome))
  } else if (strBusiness) {
    taxable = 0
  } else {
    taxable = pos(taxableGross - presumptive)
  }

  // Φόρος εισοδήματος. Αν δοθεί ρητός φόρος (π.χ. μερίδιο προοδευτικού φόρου
  // χαρτοφυλακίου/Ε1), υπερισχύει. Ο μέσος συντελεστής ΠΑΝΤΑ επί των μεικτών,
  // ώστε να είναι συγκρίσιμος μεταξύ καθεστώτων.
  let incomeTax: number
  if (input.overrideIncomeTax != null) incomeTax = pos(input.overrideIncomeTax)
  else if (business) {
    // Ατομική επιχείρηση → κλίμακα άρθρου 15 (μειωμένη για νέους έως 30, νέους
    // επαγγελματίες πρώτης τριετίας και ανά εξαρτώμενα τέκνα)· νομικό πρόσωπο → σταθερό 22%.
    incomeTax = company
      ? cents(taxable * Math.max(0, input.businessTaxRate ?? CORPORATE_TAX_RATE_2026))
      : cents(rentalIncomeTax(taxable, soleBrackets({ taxYear: input.taxYear, age: input.taxpayerAge, firstThreeYears: input.firstThreeYears, dependentChildren: input.dependentChildren, gross })))
  }
  else incomeTax = cents(rentalIncomeTax(taxable, input.brackets))
  const effRate = gross > 0 ? incomeTax / gross : 0

  // Προκαταβολή φόρου (επιχείρηση) — έναντι επόμενου έτους, πιστώνεται του χρόνου.
  const advanceTax = business && input.overrideIncomeTax == null
    ? cents(incomeTax * advanceTaxRate(company ? 'company' : 'sole', input.firstThreeYears, input.taxYear))
    : 0
  // Φόρος μερισμάτων 5% στη διανομή κερδών νομικού προσώπου.
  const distribution = company ? Math.min(1, Math.max(0, input.companyDistribution ?? 0)) : 0
  const dividendTax = company ? cents(Math.max(0, taxable - incomeTax) * distribution * DIVIDEND_WITHHOLDING_RATE) : 0

  const enfia = pos(input.enfia ?? 0)
  const climateLevy = pos(input.climateLevy ?? 0)
  const municipalTax = pos(input.municipalTax ?? 0)
  const propertyTaxes = cents(enfia + climateLevy + municipalTax)
  const otherCash = pos(input.otherCashExpenses ?? 0)
  const loanPrincipal = pos(input.loanPrincipal ?? 0)
  const uncollected = uncollectedPre
  // ΤΟ ΤΑΜΕΙΟ ΔΕΝ ΜΕΤΡΑ ΟΤΙ ΔΕΝ ΜΠΗΚΕ (αξιολόγηση #745). Με τα ανείσπρακτα κομμένα
  // στις δόσεις που έχουν λήξει, ο Δεκέμβριος έμενε μέσα στα μεικτά και στο
  // «Ταμειακό υπόλοιπο» σαν εισπραγμένος: 714,85€ αντί για 264,85€ στον πάγκο.
  const notYetDue = Math.max(0, cents(pos(input.uncashedIncome ?? uncollected) - uncollected))

  // Καθαρό αποτέλεσμα: για επιχείρηση = έσοδα − δαπάνες − φόρος (− φόρος μερισμάτων στη
  // διανομή)· για φυσικό πρόσωπο = μεικτά − φόρος (η τεκμαρτή έκπτωση είναι
  // φορολογική παραδοχή, ΟΧΙ πραγματική δαπάνη).
  // Η ΖΗΜΙΑ ΔΕΝ ΕΙΝΑΙ ΜΗΔΕΝ. Η φορολογική βάση σταματά στο μηδέν, το αποτέλεσμα όχι: με
  // έσοδα 5.000€ και έξοδα 9.000€ η γραμμή έγραφε 0,00€ αντί για −4.000,00€.
  const netProfit = business ? cents(gross - itemized - depreciation - interest - ekfa - incomeTax - dividendTax) : cents(gross - incomeTax)

  // Ταμείο: αφαιρούμε ΕΦΚΑ, φόρο μερισμάτων και τα ανείσπρακτα (φορολογούνται/
  // διανέμονται αλλά δεν μπήκαν στο ταμείο). Οι αποσβέσεις ΔΕΝ είναι ταμειακή εκροή.
  const netCash = cents(
    gross - incomeTax - dividendTax - propertyTaxes - otherCash - loanPrincipal - interest - itemized - ekfa - uncollected - notYetDue,
  )
  // ΤΟ ΤΑΜΕΙΟ ΠΡΙΝ ΑΠΟ ΤΙΣ ΔΟΣΕΙΣ ΤΟΥ ΔΑΝΕΙΟΥ. Το δάνειο είναι τρόπος
  // χρηματοδότησης, όχι έξοδο του ακινήτου· ο ιδιοκτήτης θέλει να δει τι
  // αποδίδει το ίδιο το ακίνητο. Είναι το «Μένει σε εσένα» της Τιμολόγησης
  // ΜΕΙΟΝ τον ΕΝΦΙΑ, που εκείνη δεν αφαιρεί (και το λέει στη σημείωσή της).
  // Η ίδια συνάρτηση με την κορυφή της Επισκόπησης (lib/accounting/net.ts).
  const netBeforeLoan = netAfterTax({
    income: gross - uncollected - notYetDue,
    expenses: otherCash + interest + itemized + ekfa,
    incomeTax: incomeTax + dividendTax,
    propertyTaxes,
  })

  // Γραμμές εμφάνισης (τυπική δομή κατάστασης αποτελεσμάτων)
  const lines: StatementLine[] = [
    { key: 'gross', label: 'Μεικτά έσοδα', amount: gross, kind: 'income' },
  ]
  if (business) {
    if (itemized > 0) lines.push({ key: 'expenses', label: 'Εκπιπτόμενα έξοδα', amount: itemized, kind: 'deduction', negative: true })
    if (ekfa > 0) lines.push({ key: 'ekfa', label: 'Εισφορές ΕΦΚΑ', amount: ekfa, kind: 'deduction', negative: true })
    if (inventoryDepr > 0) lines.push({ key: 'depreciation', label: 'Αποσβέσεις εξοπλισμού', amount: inventoryDepr, kind: 'deduction', negative: true })
    if (buildingDepr > 0) lines.push({ key: 'buildingDepreciation', label: 'Αποσβέσεις κτιρίου (4%)', amount: buildingDepr, kind: 'deduction', negative: true })
    if (interest > 0) lines.push({ key: 'interest', label: 'Τόκοι δανείου', amount: interest, kind: 'deduction', negative: true })
  } else if (presumptive > 0) {
    lines.push({ key: 'presumptive', label: `Τεκμαρτή έκπτωση ${fp(presumptiveRate * 100)}`, amount: presumptive, kind: 'deduction', negative: true })
  }
  if (!strBusiness) {
    lines.push({ key: 'taxable', label: 'Φορολογητέο εισόδημα', amount: taxable, kind: 'subtotal' })
    lines.push({ key: 'incomeTax', label: 'Φόρος εισοδήματος', amount: incomeTax, kind: 'tax', negative: true })
  } else if (incomeTax > 0) {
    lines.push({ key: 'longTax', label: STR_BUSINESS_LABELS.longTax, amount: incomeTax, kind: 'tax', negative: true })
  }
  if (dividendTax > 0) lines.push({ key: 'dividendTax', label: 'Φόρος μερισμάτων (5% στη διανομή)', amount: dividendTax, kind: 'tax', negative: true })
  // ΤΟ «ΚΑΘΑΡΟ» ΤΟΥ ΦΥΣΙΚΟΥ ΠΡΟΣΩΠΟΥ ΗΤΑΝ ΚΑΘΑΡΟ ΜΟΝΟ ΑΠΟ ΤΟΝ ΦΟΡΟ. Η γραμμή
  // έλεγε «Καθαρό αποτέλεσμα (μετά φόρου)» και από κάτω της ακολουθούσαν ΕΝΦΙΑ,
  // ΤΑΚΚ και δαπάνες: ο ιδιοκτήτης διάβαζε ως καθαρό ένα ποσό που δεν του
  // έμενε. Για την επιχείρηση το αποτέλεσμα είναι όντως μετά τις δαπάνες (τις
  // έχει ήδη αφαιρέσει η βάση), οπότε εκεί ο όρος μένει.
  if (!strBusiness) lines.push({ key: 'netProfit', label: business ? 'Καθαρό αποτέλεσμα (μετά φόρου)' : 'Έσοδα μετά τον φόρο εισοδήματος', amount: netProfit, kind: business ? 'result' : 'subtotal' })
  if (propertyTaxes > 0) {
    if (enfia > 0) lines.push({ key: 'enfia', label: ENFIA_LINE_LABEL[input.enfiaBasis ?? 'declared'], amount: enfia, kind: 'tax', negative: true })
    // Το όνομα λέει ΓΙΑΤΙ είναι κόστος: το τέλος το πληρώνει ο επισκέπτης και
    // βαραίνει τον ιδιοκτήτη μόνο όσο δεν εισπράχθηκε από αυτόν. Κατά λέξη η
    // γραμμή της Τιμολόγησης (lib/tax/shortTermCashflow.ts), ώστε οι δύο οθόνες
    // να ονομάζουν το ίδιο ποσό με τον ίδιο τρόπο.
    if (climateLevy > 0) lines.push({ key: 'climate', label: 'Τέλος ανθεκτικότητας που δεν εισπράχθηκε', amount: climateLevy, kind: 'tax', negative: true })
    if (municipalTax > 0) lines.push({ key: 'municipal', label: 'Τέλος παρεπιδημούντων', amount: municipalTax, kind: 'tax', negative: true })
  }
  if (business && loanPrincipal > 0) lines.push({ key: 'principal', label: 'Χρεολύσιο δανείου (κεφάλαιο)', amount: loanPrincipal, kind: 'deduction', negative: true })
  if (otherCash > 0) lines.push({ key: 'otherCash', label: 'Λοιπές ταμειακές δαπάνες', amount: otherCash, kind: 'deduction', negative: true })
  if (uncollected > 0) lines.push({ key: 'uncollected', label: input.legallyClaimedUncollected ? 'Ανείσπρακτα ενοίκια (διεκδικημένα, αφορολόγητα)' : 'Ανείσπρακτα ενοίκια', amount: uncollected, kind: 'deduction', negative: true })
  if (notYetDue > 0) lines.push({ key: 'notYetDue', label: 'Αναμένονται έως 31/12', amount: notYetDue, kind: 'deduction', negative: true })
  // Χωρίς δάνειο το «πριν από δάνειο» ΕΙΝΑΙ το ταμειακό υπόλοιπο: δεύτερη γραμμή
  // με το ίδιο ποσό δεν λέει τίποτα.
  if (!business && loanPrincipal > 0) {
    lines.push({ key: 'netBeforeLoan', label: strBusiness ? STR_BUSINESS_LABELS.net : NET_LABELS.el.afterTax, amount: netBeforeLoan, kind: 'result' })
    lines.push({ key: 'principal', label: 'Δόσεις δανείου', amount: loanPrincipal, kind: 'deduction', negative: true })
  }
  lines.push({ key: 'netCash', label: strBusiness ? STR_BUSINESS_LABELS.netCash : 'Ταμειακό υπόλοιπο', amount: netCash, kind: 'result' })

  return {
    regime, grossIncome: gross, presumptiveDeduction: presumptive, deductibleExpenses: itemized,
    depreciation, interest, taxableIncome: taxable, incomeTax, advanceTax, dividendTax, effectiveRate: effRate,
    propertyTaxes, netProfit, netBeforeLoan, netCash, lines, ...(strBusiness ? { strBusiness } : null),
  }
}

// ── Πρόβλεψη φόρου (πόσα να βάλεις στην άκρη) ───────────────────────────────
export interface TaxProvision {
  annualTaxTotal: number   // φόρος εισοδήματος + φόρος μερισμάτων + φόροι/τέλη ακινήτου
  monthly: number          // ισόποσα στους 12 μήνες
  incomeTaxMonthly: number // φόρος εισοδήματος + μερισμάτων, ένα δωδέκατο (χωρίς ΕΝΦΙΑ/τέλη)
  incomeTax: number
  propertyTaxes: number
  advanceTax: number       // προκαταβολή έναντι επόμενου έτους (χωριστά· πιστώνεται)
  firstYearTotal: number   // annualTaxTotal + προκαταβολή = ταμειακή ανάγκη 1ου έτους
}

export function taxProvision(st: IncomeStatement): TaxProvision {
  const annual = cents(st.incomeTax + st.dividendTax + st.propertyTaxes)
  // ΟΙ ΦΟΡΟΙ ΑΚΙΝΗΤΟΥ ΜΕΝΟΥΝ ΕΞΩ ΑΠΟ ΤΟ ΜΗΝΙΑΙΟ ΤΟΥ ΕΙΣΟΔΗΜΑΤΟΣ. Ο ΕΝΦΙΑ
  // πληρώνεται ήδη σε δόσεις από Μάρτιο ως Φεβρουάριο (greekTaxCalendar).
  // ΠΑΝΤΑ ΣΤΟΥΣ 12 ΜΗΝΕΣ: στο υπόλοιπο του έτους ο Δεκέμβριος έγραφε όλο τον
  // φόρο ως μηνιαίο ποσό, ενώ πληρώνεται μετά τη δήλωση του επόμενου έτους.
  return {
    annualTaxTotal: annual,
    monthly: cents(annual / 12),
    incomeTaxMonthly: cents((st.incomeTax + st.dividendTax) / 12),
    incomeTax: st.incomeTax,
    propertyTaxes: st.propertyTaxes,
    advanceTax: st.advanceTax,
    firstYearTotal: cents(annual + st.advanceTax),
  }
}

// ── Ενοποίηση χαρτοφυλακίου (φόρος στο ΑΘΡΟΙΣΜΑ, όπως στο Ε1) ────────────────
// Ο φόρος εισοδήματος φυσικού προσώπου είναι προοδευτικός στο ΣΥΝΟΛΟ των ενοικίων,
// όχι ανά ακίνητο. Γι' αυτό η ενοποίηση αθροίζει πρώτα τις βάσεις και ΜΕΤΑ φορολογεί.
export interface PortfolioStatement {
  grossIncome: number
  taxableIncome: number
  incomeTax: number
  effectiveRate: number
  propertyTaxes: number
  netProfit: number
  netCash: number
  perProperty: { id: string; statement: IncomeStatement; taxShare: number }[]
}

export function consolidateIndividual(
  items: { id: string; input: StatementInput }[],
  brackets?: TaxBracket[],
): PortfolioStatement {
  // Χωριστές καταστάσεις (για ανάλυση), αλλά φόρος στο συνολικό φορολογητέο.
  const statements = items.map(it => ({ id: it.id, statement: incomeStatement({ ...it.input, brackets }) }))
  const totalGross = cents(statements.reduce((s, x) => s + x.statement.grossIncome, 0))
  const totalTaxable = cents(statements.reduce((s, x) => s + x.statement.taxableIncome, 0))
  const totalIncomeTax = cents(rentalIncomeTax(totalTaxable, brackets))
  const totalPropertyTaxes = cents(statements.reduce((s, x) => s + x.statement.propertyTaxes, 0))
  // Μέσος συντελεστής επί των ΜΕΙΚΤΩΝ (ίδιος ορισμός με το incomeStatement).
  const effRate = totalGross > 0 ? totalIncomeTax / totalGross : 0

  // Επιμερισμός του συνολικού φόρου ανά ακίνητο κατ' αναλογία φορολογητέου.
  const shares = allocateCents(totalIncomeTax, statements.map(x => x.statement.taxableIncome))
  const perProperty = statements.map((x, i) => ({
    id: x.id,
    statement: x.statement,
    taxShare: shares[i],
  }))

  // ΙΔΙΟΣ ΟΡΙΣΜΟΣ ΜΕ ΤΟ ΑΝΑ ΑΚΙΝΗΤΟ. Εδώ γραφόταν `φορολογητέο − φόρος`, ενώ το
  // `incomeStatement` για φυσικό πρόσωπο ορίζει ρητά `μεικτά − φόρος`, γιατί η
  // τεκμαρτή έκπτωση 5% είναι φορολογική παραδοχή, ΟΧΙ πραγματική δαπάνη: δεν
  // βγήκαν λεφτά από την τσέπη κανενός. Σε τρία ακίνητα των 8.000€, οι δύο
  // τύποι διέφεραν κατά 1.200€ — ακριβώς το πέντε τοις εκατό.
  const netProfit = cents(totalGross - totalIncomeTax)
  const netCash = cents(
    statements.reduce((s, x) => s + (x.statement.netCash + x.statement.incomeTax), 0) - totalIncomeTax,
  )

  return {
    grossIncome: totalGross, taxableIncome: totalTaxable, incomeTax: totalIncomeTax,
    effectiveRate: effRate, propertyTaxes: totalPropertyTaxes, netProfit, netCash, perProperty,
  }
}
