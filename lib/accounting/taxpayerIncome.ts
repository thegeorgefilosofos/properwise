// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΕΣΟΔΑ ΠΟΥ ΜΠΑΙΝΟΥΝ ΣΤΟΝ ΦΟΡΟ ΕΝΟΣ ΦΟΡΟΛΟΓΟΥΜΕΝΟΥ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ. Η Επισκόπηση και οι Αποδόσεις έβγαζαν τον φόρο του ακινήτου ως
// μερίδιο του φόρου ΟΛΟΥ του λογαριασμού, με τα άλλα ακίνητα στο «μηνιαίο ×
// 12» του μισθωτηρίου ή του στόχου και χωρίς `client_id`. Δύο λάθη:
//
//   · Ο επαγγελματίας με δύο ιδιοκτήτες των 12.000€ έβλεπε έναν με 24.000€:
//     το δεύτερο δωδεκάρι ανέβαινε κλιμάκιο. Η Λογιστική το ήξερε ήδη
//     (lib/accounting/taxpayer.ts)· οι δύο οθόνες όχι.
//   · Ακίνητο με διαμονές και χωρίς στόχο μετρούσε μηδέν· ακίνητο με
//     καταγεγραμμένες δόσεις μετρούσε τον στόχο, όχι αυτό που εισπράχθηκε.
//
// Εδώ: τα ακίνητα του ΙΔΙΟΥ φορολογούμενου (sameTaxpayer), καθένα με τα έσοδα
// του κοινού υπολογισμού (propertyIncome). Το τρέχον ακίνητο δίνεται απ' έξω,
// ώστε η οθόνη να φορολογεί τον αριθμό που δείχνει.
// ═══════════════════════════════════════════════════════════════════════════
import { sameTaxpayer, shortTermCountOf, taxpayerOf, ACCOUNT_HOLDER, type TaxpayerProperty } from './taxpayer'
import { isStrBusinessIncome } from '../billing/greekTax'
import { rentIncomeOf } from '../rent/split'
import { roundHalfUp } from '../core/money'
import { readStatus, writeStatus, type PropertyStatus, type StatusRow } from '../property/status'
import { taxIncomeOf, taxIncomeMonths, type TaxIncomeRow } from '../facts/taxIncome'
import { ownerShareOfAmount } from '../expenses/sharing'
import type { RentSource } from '../billing/consolidate'

export interface TaxpayerPropInput extends TaxpayerProperty, StatusRow {
  id: string
  /** Ποσοστό συνιδιοκτησίας (στήλη `ownership`)· χωρίς τιμή, 100. */
  ownership?: string | number | null
}

// ΣΥΝΙΔΙΟΚΤΗΣΙΑ. Ο φόρος βγαίνει στο μερίδιο του φορολογούμενου: ο
// ιδιοκτήτης του 50% ενός ακινήτου 24.000€ δηλώνει 12.000€. Η
// Λογιστική και το Ε2 το εφάρμοζαν ήδη· εδώ μετρούσε όλο το ποσό, για το
// τρέχον ακίνητο και για τα άλλα, οπότε η κλίμακα ανέβαινε κλιμάκια που ο
// χρήστης δεν θα δει ποτέ στο εκκαθαριστικό του.
/** Το ποσοστό του φορολογούμενου στο ακίνητο, 0–100. Ίδια ανάγνωση με τη Λογιστική. */
export function ownershipPctOf(p: Pick<TaxpayerPropInput, 'ownership'> | undefined): number {
  const v = Number(p?.ownership)
  return Number.isFinite(v) && v > 0 ? Math.min(100, v) : 100
}

/**
 * Από τον φόρο του μεριδίου στον φόρο όλου του ακινήτου, για οθόνες που δείχνουν
 * όλο το ακίνητο (ενοίκιο, απόδοση). Υπόθεση: οι συνιδιοκτήτες φορολογούνται με
 * τον ίδιο μέσο συντελεστή. Με 100% επιστρέφει τον ίδιο αριθμό.
 */
export function wholePropertyTax(shareTax: number, ownershipPct: number): number {
  return ownershipPct > 0 && ownershipPct < 100 ? shareTax * 100 / ownershipPct : shareTax
}

/**
 * Τα έσοδα ενός ακινήτου για τον φόρο. Η βάση βγαίνει ΜΟΝΟ από την
 * `annualIncomeForTax` (lib/facts/taxIncome.ts): μίσθωμα × 12 με μίσθωση,
 * διαμονές ή δόσεις σε ετήσιο ρυθμό, στόχος ως εκτίμηση. Έως 19/10/2026 εδώ
 * μετρούσαν οι δόσεις σε ετήσιο ρυθμό, ενώ η Επισκόπηση φορολογούσε το
 * τρέχον ακίνητο στο μίσθωμα × 12: δύο βάσεις μέσα στον ίδιο φόρο.
 */
export type OtherPropertyIncome = TaxIncomeRow

export interface TaxpayerSourcesInput {
  props: readonly TaxpayerPropInput[]
  /** Το ακίνητο της οθόνης, με τον αριθμό που δείχνει η ίδια. */
  current: RentSource
  /** Η οθόνη δοκιμάζει άλλο είδος μίσθωσης για το τρέχον (Αποδόσεις): μετρά αυτό, όχι η δηλωμένη κατάσταση. */
  scenario?: boolean
  /** Οι καρτέλες «Ιδιοκτήτης» του Πελατολογίου· `null` για ιδιώτη. */
  ownerClientIds: ReadonlySet<string> | null
  income: ReadonlyMap<string, OtherPropertyIncome>
  year: number
  today: string
  /**
   * Φυσικό πρόσωπο ο κάτοχος του λογαριασμού (`isIndividualTaxpayer`)· χωρίς
   * τιμή, ναι. Για ακίνητο ιδιοκτήτη-πελάτη δεν μετρά: ο φορολογούμενος είναι ο πελάτης.
   */
  individual?: boolean
}

/**
 * ΤΟ ΜΕΡΟΣ ΠΟΥ ΜΕΝΕΙ ΣΤΗΝ ΚΛΙΜΑΚΑ ΕΝΟΙΚΙΩΝ, ΟΤΑΝ Η ΒΡΑΧΥΧΡΟΝΙΑ ΕΙΝΑΙ ΕΠΙΧΕΙΡΗΜΑΤΙΚΗ.
 *
 * Το άρθρο 39Α ΚΦΕ μιλά για «το εισόδημα που αποκτούν από βραχυχρόνια μίσθωση».
 * Τα μισθώματα μιας μακροχρόνιας μίσθωσης του ίδιου ακινήτου μέσα στη χρονιά
 * μένουν εισόδημα από ακίνητη περιουσία. Δηλωμένο βραχυχρόνιο: οι δόσεις που
 * έχουν καταχωρηθεί για το έτος, πληρωμένες ή όχι (δεδουλευμένα, όπως στη
 * Λογιστική). Κάθε άλλη κατάσταση: η κοινή βάση, χωρίς τις διαμονές.
 */
export function longTermPartOf(status: PropertyStatus, row: TaxIncomeRow | undefined, year: number, today: string): number {
  if (status !== 'rent_short') return taxIncomeOf(status, { ...row, stays: [] }, year, today).annual
  return roundHalfUp((row?.rents ?? []).filter(r => (r.period_year ?? year) === year).reduce((s, r) => s + rentIncomeOf(r), 0), 2)
}

/** Είναι επιχειρηματικό το εισόδημα βραχυχρόνιας του φορολογούμενου του `propertyId`; */
export function strBusinessFor(i: Pick<TaxpayerSourcesInput, 'props' | 'ownerClientIds' | 'year' | 'individual'> & { propertyId: string }): boolean {
  const cur = i.props.find(p => p.id === i.propertyId)
  const holder = !i.ownerClientIds || !cur || taxpayerOf(cur, i.ownerClientIds) === ACCOUNT_HOLDER
  return isStrBusinessIncome({
    year: i.year, shortTermCount: shortTermCountOf(i.props, i.propertyId, i.ownerClientIds),
    individual: holder ? i.individual : undefined,
  })
}

/**
 * Οι πηγές ενοικίου του φορολογούμενου του τρέχοντος ακινήτου, για τον
 * `consolidateRentTax`. Όταν η βραχυχρόνια είναι επιχειρηματικό εισόδημα, τα
 * βραχυχρόνια σημαίνονται `strBusiness` και στην κλίμακα μπαίνει μόνο το
 * μακροχρόνιο μέρος τους (`longTermPartOf`), συνήθως μηδέν.
 */
export function taxpayerRentSources(i: TaxpayerSourcesInput): RentSource[] {
  const cur = i.props.find(p => p.id === i.current.id)
  // Το σενάριο των Αποδόσεων αλλάζει το είδος μίσθωσης του τρέχοντος, άρα και το πλήθος.
  const curShort = !!i.current.shortTerm
  const props = i.scenario ? i.props.map(p => p === cur ? { ...p, ...writeStatus(curShort ? 'rent_short' : 'rent_long') } : p) : i.props
  const business = strBusinessFor({ ...i, props, propertyId: i.current.id })
  const sourceOf = (id: string, status: PropertyStatus, annual: number, shortTerm: boolean, pct: number, viaBank: boolean): RentSource => {
    const strBusiness = business && shortTerm
    // Μόνο όπου αλλάζει τον φόρο: μετρητά και όχι για σενάριο άλλης μίσθωσης.
    const months = viaBank || (i.scenario && id === i.current.id) ? undefined : taxIncomeMonths(status, i.income.get(id), i.year, i.today)
    return {
      id, shortTerm, rentsPaidViaBank: viaBank, ...(months ? { monthWeights: months } : null),
      annualRent: ownerShareOfAmount(strBusiness ? (i.scenario && id === i.current.id ? 0 : longTermPartOf(status, i.income.get(id), i.year, i.today)) : annual, pct),
      ...(strBusiness ? { strBusiness } : null),
    }
  }
  const others = sameTaxpayer(i.props, i.current.id, i.ownerClientIds).filter(p => p.id !== i.current.id).map(p => {
    const o = i.income.get(p.id), status = readStatus(p)
    const inc = taxIncomeOf(status, o, i.year, i.today)
    return sourceOf(p.id, status, inc.annual, status === 'rent_short' || inc.basis === 'stays', ownershipPctOf(p), o?.viaBank ?? true)
  })
  return [sourceOf(i.current.id, readStatus(cur), i.current.annualRent, curShort, ownershipPctOf(cur), i.current.rentsPaidViaBank ?? true), ...others]
}
