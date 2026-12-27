// ═══════════════════════════════════════════════════════════════════════════
// ΕΞΟΔΑ ΑΓΟΡΑΣ ΑΚΙΝΗΤΟΥ: Ο ΦΟΡΟΣ, ΤΑ ΤΕΛΗ ΚΑΙ ΟΣΑ ΣΥΜΦΩΝΕΙΣ ΕΣΥ
// ─────────────────────────────────────────────────────────────────────────
// Η μηχανή του δημόσιου υπολογιστή /exoda-agoras-akinitou. Καθαρή συνάρτηση,
// χωρίς React: την ελέγχει το exodaAgoras.test.ts χωρίς περιηγητή.
//
// ΔΥΟ ΕΙΔΗ ΓΡΑΜΜΗΣ· Η ΔΙΑΦΟΡΑ ΤΟΥΣ ΦΑΙΝΕΤΑΙ:
//
//   · ΑΠΟ ΤΟΝ ΝΟΜΟ. Φόρος μεταβίβασης, ΦΠΑ νεόδμητου, τέλη Κτηματολογίου, κλίμακα
//     συμβολαιογράφου, ΦΠΑ των υπηρεσιών. Οι συντελεστές ΔΕΝ γράφονται εδώ: έρχονται
//     από το lib/accounting/transfer.ts, το ίδιο αρχείο που χρησιμοποιούν το Δάνειο και
//     η Λογιστική. Κάθε γραμμή κουβαλά το κλειδί της πηγής της (`source`).
//
//   · ΑΠΟ ΤΟΝ ΧΡΗΣΤΗ. Μεσιτική αμοιβή, δικηγόρος, λοιπά: ελεύθερη συμφωνία, χωρίς
//     τιμή στον νόμο. Ξεκινούν από μηδέν και όσα μένουν μηδέν λέγονται ρητά («δεν
//     περιλαμβάνεται»), ώστε το σύνολο να μη διαβαστεί ως πλήρες όταν δεν είναι.
//
// ΚΤΗΜΑΤΟΛΟΓΙΟ ΚΑΙ ΣΥΜΒΟΛΑΙΟΓΡΑΦΟΣ ΥΠΟΛΟΓΙΖΟΝΤΑΙ (27/12/2026). Ως τότε έμεναν μηδέν
// γιατί το ΦΕΚ «δεν άνοιξε από κανέναν δρόμο»: διαβάστηκαν το ΦΕΚ Β΄ 64/2026 (τέλη) και
// τα ΦΕΚ Β΄ 13/2012 και 2170/2015 (αμοιβές). Ποσό γραμμένο από τον χρήστη υπερισχύει:
// είναι η προσφορά του.
//
// ΔΥΟ ΒΑΣΕΙΣ, ΟΧΙ ΜΙΑ. Ο φόρος μεταβίβασης επιβάλλεται στη μεγαλύτερη από
// τίμημα και αντικειμενική (άρθρο 25 παρ. 1 ν. 5219/2025). Ο ΦΠΑ του νεόδμητου
// στο τίμημα (Κώδικας ΦΠΑ, ΦΕΚ Α΄ 162/2024, άρθρο 24 περ. ε΄: «ως φορολογητέα αξία λαμβάνεται το
// τίμημα»).
// ═══════════════════════════════════════════════════════════════════════════
import { centsOr0 } from '@/lib/core/money'
import {
  transferTaxOn, firstHomeExemption, transferTaxRateFor, cadastreFee, notaryFee, TRANSFER_TAX_RATE, NEW_BUILD_VAT_RATE, SERVICES_VAT_RATE,
  type BuyerTaxResidence,
} from '@/lib/accounting/transfer'

/**
 * Η ημέρα που ελέγχθηκαν οι πηγές της σελίδας στο κείμενο των ΦΕΚ. Είναι η
 * «Τελευταία ενημέρωση» της σελίδας και του χάρτη (app/pageUpdated.ts).
 */
export const PURCHASE_SOURCES_CHECKED = '2026-12-27'

/** Τι αγοράζεται, όπως το ξεχωρίζει ο νόμος για τον φόρο. */
export type BuyKind =
  /** Μεταχειρισμένο ή από ιδιώτη: φόρος μεταβίβασης. */
  | 'resale'
  /** Νεόδμητο από κατασκευαστή σε αναστολή ΦΠΑ: φόρος μεταβίβασης. */
  | 'newSuspended'
  /** Νεόδμητο από κατασκευαστή χωρίς αναστολή: ΦΠΑ αντί για φόρο μεταβίβασης. */
  | 'newVat'

/** Από πού βγαίνει μια γραμμή. Η οθόνη το γράφει με λέξεις και σύνδεσμο. */
export type SourceKey = 'transferTax' | 'nonEuTransferTax' | 'newBuildVat' | 'servicesVat' | 'cadastre' | 'notaryScale' | 'user'

export interface PurchaseInput {
  /** Το τίμημα του συμβολαίου. */
  price: number
  /** Η αντικειμενική αξία· 0 ή κενό σημαίνει «ίδια με το τίμημα». */
  objective?: number
  kind: BuyKind
  /** Αγορά πρώτης κατοικίας με απαλλαγή (άρθρα 40 έως 44 ν. 5219/2025). */
  firstHome?: boolean
  married?: boolean
  children?: number
  /** Μεσιτική αμοιβή, ποσοστό του τιμήματος χωρίς ΦΠΑ (π.χ. 2 για 2%). */
  agentPct?: number
  /** Αμοιβή συμβολαιογράφου χωρίς ΦΠΑ, όπως στην προσφορά του. Κενό: η κλίμακα του ΦΕΚ. */
  notaryNet?: number
  /** Αμοιβή δικηγόρου χωρίς ΦΠΑ, όπως συμφωνήθηκε. */
  lawyerNet?: number
  /** Τέλη Κτηματολογίου όπως τα δίνει η υπηρεσία. Κενό: τα τέλη του ΦΕΚ. */
  cadastre?: number
  /** Λειτουργεί Κτηματολόγιο στην περιοχή (6‰) ή ακόμη υποθηκοφυλακείο (5‰); Default ναι. */
  cadastreOperates?: boolean
  /** Λοιπά έξοδα όπως τα πληρώνεις (πιστοποιητικά, μηχανικός, εκτίμηση). */
  other?: number
  /** Το ποσό του δανείου, για τα μετρητά που μένουν εκτός δανείου. */
  loan?: number
  // ── ΑΓΟΡΑΣΤΗΣ ΕΚΤΟΣ ΕΕ/ΕΟΧ (άρθρο 27 παρ. 1Α ΚΦΠερ, άρθρο 16 ν. 5355/2026) ──
  // Ιδια σημασία με τα πεδία της `transferCosts`, που καλεί η Λογιστική: ο
  // συντελεστής βγαίνει από την ίδια `transferTaxRateFor`, οπότε ο πίνακας
  // ελέγχου και η δημόσια σελίδα δεν μπορούν να πουν άλλο ποσό.
  /** Φορολογική κατοικία του αγοραστή. Default 'eu'. */
  buyerTaxResidence?: BuyerTaxResidence
  /** Ημερομηνία οριστικού συμβολαίου (ISO). Χωρίς αυτήν, αγορά που έρχεται. */
  contractDate?: string
  /** Δικαιούχος του άρθρου 42 ΚΦΠερ: ο 15% δεν ισχύει. */
  art42Beneficiary?: boolean
}

export interface PurchaseLine {
  key: 'transferTax' | 'vat' | 'cadastre' | 'agent' | 'notary' | 'lawyer' | 'other'
  amount: number
  source: SourceKey
  /** Το ποσό πριν από τον ΦΠΑ, για τις υπηρεσίες. */
  net?: number
}

export interface PurchaseResult {
  price: number
  /** Η βάση του φόρου μεταβίβασης. */
  taxBase: number
  /** Ο φόρος μεταβίβασης εφαρμόζεται (όχι ο ΦΠΑ). */
  transferTaxApplies: boolean
  /** Το ποσό της αξίας που απαλλάσσεται· 0 χωρίς απαλλαγή ή με ΦΠΑ. */
  exemption: number
  /** Ο συνολικός συντελεστής του φόρου μεταβίβασης, με τον 3% υπέρ Δήμων. */
  transferTaxRate: number
  /** Μπήκε ο 15% της παρ. 1Α άρθρου 27 ΚΦΠερ (αγοραστής εκτός ΕΕ/ΕΟΧ). */
  nonEuRate: boolean
  lines: PurchaseLine[]
  /** Οι γραμμές του χρήστη που έμειναν μηδέν: δεν περιλαμβάνονται στο σύνολο. */
  missing: Array<'agent' | 'lawyer'>
  /** Λειτουργεί Κτηματολόγιο: κρίνει το ποσοστό των τελών. */
  cadastreOperates: boolean
  total: number
  /** Τα έξοδα ως ποσοστό του τιμήματος (0 έως 1). */
  costShare: number
  /** Το δάνειο που μετρά, έως το τίμημα. */
  loan: number
  /** Ίδια συμμετοχή στο τίμημα: τίμημα μείον δάνειο. */
  downPayment: number
  /** Ό,τι πρέπει να υπάρχει σε μετρητά: ίδια συμμετοχή και όλα τα έξοδα. */
  cashNeeded: number
}

/** Μη αρνητικό, πεπερασμένο ποσό. Ό,τι δεν διαβάζεται είναι μηδέν. */
const pos = (n: number | undefined): number => Math.max(0, centsOr0(n ?? 0))

/** Με ΦΠΑ υπηρεσιών (Κώδικας ΦΠΑ, άρθρο 26 παρ. 1). */
const withVat = (net: number): number => centsOr0(net * (1 + SERVICES_VAT_RATE))

/** Τα έξοδα της αγοράς γραμμή γραμμή και τα μετρητά εκτός δανείου. */
export function purchaseCosts(input: PurchaseInput): PurchaseResult {
  const price = pos(input.price)
  const objective = pos(input.objective)
  const taxBase = Math.max(price, objective)
  const transferTaxApplies = input.kind !== 'newVat'
  const lines: PurchaseLine[] = []

  let exemption = 0
  const transferTaxRate = transferTaxRateFor({
    buyerTaxResidence: input.buyerTaxResidence, contractDate: input.contractDate,
    art42Beneficiary: input.art42Beneficiary, firstHome: input.firstHome,
  })
  const nonEuRate = transferTaxApplies && transferTaxRate !== TRANSFER_TAX_RATE
  if (transferTaxApplies) {
    exemption = input.firstHome
      ? firstHomeExemption({ married: !!input.married, children: Math.max(0, Math.floor(input.children ?? 0)) })
      : 0
    lines.push({ key: 'transferTax', amount: transferTaxOn(taxBase, exemption, transferTaxRate), source: nonEuRate ? 'nonEuTransferTax' : 'transferTax' })
  } else {
    lines.push({ key: 'vat', amount: centsOr0(price * NEW_BUILD_VAT_RATE), source: 'newBuildVat' })
  }
  const missing: PurchaseResult['missing'] = []
  const cadastreOperates = input.cadastreOperates !== false
  const cadastre = pos(input.cadastre)
  if (cadastre > 0) lines.push({ key: 'cadastre', amount: cadastre, source: 'user' })
  else if (taxBase > 0) lines.push({ key: 'cadastre', amount: cadastreFee(taxBase, { operates: cadastreOperates }), source: 'cadastre' })

  const agentNet = centsOr0(price * (pos(input.agentPct) / 100))
  const notaryNet = pos(input.notaryNet)
  const lawyerNet = pos(input.lawyerNet)
  if (agentNet > 0) lines.push({ key: 'agent', amount: withVat(agentNet), net: agentNet, source: 'servicesVat' })
  else missing.push('agent')
  if (notaryNet > 0) lines.push({ key: 'notary', amount: withVat(notaryNet), net: notaryNet, source: 'servicesVat' })
  else if (taxBase > 0) lines.push({ key: 'notary', amount: withVat(notaryFee(taxBase)), net: notaryFee(taxBase), source: 'notaryScale' })
  if (lawyerNet > 0) lines.push({ key: 'lawyer', amount: withVat(lawyerNet), net: lawyerNet, source: 'servicesVat' })
  else missing.push('lawyer')
  const other = pos(input.other)
  if (other > 0) lines.push({ key: 'other', amount: other, source: 'user' })

  const total = centsOr0(lines.reduce((s, l) => s + l.amount, 0))
  const loan = Math.min(pos(input.loan), price)
  const downPayment = centsOr0(price - loan)
  return {
    price, taxBase, transferTaxApplies, exemption, transferTaxRate: transferTaxApplies ? transferTaxRate : 0, nonEuRate, lines, missing, cadastreOperates, total,
    costShare: price > 0 ? total / price : 0,
    loan, downPayment, cashNeeded: centsOr0(downPayment + total),
  }
}
