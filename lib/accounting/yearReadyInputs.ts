// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΤΟΙΧΕΙΑ ΤΟΥ «ΕΤΟΙΜΗ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ», ΜΙΑ ΦΟΡΑ ΓΙΑ ΔΥΟ ΟΘΟΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο μετρητής (lib/accounting/yearReady.ts) ζει στη Λογιστική ΚΑΙ στην κορυφή
// της αρχικής («Πιο απλό, 3», 30/11/2026). Οι δύο οθόνες φέρνουν τα δεδομένα
// τους με άλλο τρόπο, αλλά τα κάνουν είσοδο του μετρητή με τις ΙΔΙΕΣ
// συναρτήσεις: αλλιώς η αρχική θα έγραφε «3 βήματα» και η Λογιστική «4» για
// την ίδια χρονιά.
// ═══════════════════════════════════════════════════════════════════════════
import { statusesForYear, type LegalForm, type BookKeeping } from './dossier'
import { businessFormOf } from './taxProfile'
import { dossierCompleteness, type CompletenessProperty } from '@/lib/facts/completeness'
import { readStatus, type PropertyStatus } from '@/lib/property/status'
import { yearShare, type TaxStay } from '@/lib/tax/shortTermTax'
import type { ReadyProperty } from './yearReady'

export interface ReadyPropRow {
  id?: string | null
  name?: string | null
  status_detail?: string | null
  rental_mode?: string | null
  atak?: string | null
  ama?: string | null
}

export interface ReadyRentRow {
  property_id: string | null
  period_year: number | null
  period_month: number | null
  paid: boolean | null
}

export type ReadyStayRow = TaxStay & { property_id: string | null }

/**
 * Τα ακίνητα του φακέλου, με τις καταστάσεις της χρήσης: ακίνητο νοικιασμένο
 * τον Μάρτιο κι άδειο σήμερα κρατά και τη μίσθωση (`statusesForYear`).
 */
export function readyDossierProps(
  rows: readonly ReadyPropRow[], rent: readonly ReadyRentRow[], stays: readonly ReadyStayRow[], year: number,
): CompletenessProperty[] {
  return rows.map(p => {
    const status = readStatus(p) as PropertyStatus
    const rentPeriods = rent.filter(r => r.property_id === p.id && r.period_year === year).length
    const stayCount = stays.filter(st => st.property_id === p.id && yearShare(st, year) > 0).length
    return { id: p.id || undefined, name: p.name || 'Ακίνητο', status, yearStatuses: statusesForYear(status, { rentPeriods, stays: stayCount }), atak: p.atak, ama: p.ama }
  })
}

export interface ReadyDossier {
  profile: { form: LegalForm; books: BookKeeping; hasRenovation: boolean; hasLoan: boolean; ownershipChanged: boolean }
  have: readonly string[]
}

/**
 * Τα δικαιολογητικά που μετρά ο μετρητής: μόνο όσα είναι δουλειά του
 * ιδιοκτήτη και σταματούν τη δήλωση. Οσα βγάζει η εφαρμογή (`who: 'app'`)
 * δεν μετρούν, οπότε τα δεδομένα της χρήσης δεν αλλάζουν τη λίστα.
 */
export function readyDocsOf(dossier: ReadyDossier, props: readonly CompletenessProperty[]): { id: string; title: string; done: boolean }[] {
  const { profile } = dossier
  return dossierCompleteness({
    form: profile.form, books: profile.books, properties: props,
    hasRenovation: profile.hasRenovation, hasLoan: profile.hasLoan, ownershipChanged: profile.ownershipChanged,
    ticked: dossier.have, data: { rent: false, stays: false, costs: false },
  }).items.filter(i => i.who === 'owner' && i.blocking).map(i => ({ id: i.id, title: i.title, done: i.done }))
}

/**
 * Η ΑΦΕΤΗΡΙΑ ΤΟΥ ΦΑΚΕΛΟΥ, όταν ο χρήστης δεν τον έχει ανοίξει ποτέ: με αυτήν
 * βγαίνει ο κατάλογος των δικαιολογητικών. Ιδια στη Λογιστική και στην αρχική,
 * αλλιώς οι δύο θα μετρούσαν άλλα βήματα για την ίδια χρονιά.
 */
export function dossierSeedForm(businessMode: boolean, legalForm: LegalForm): LegalForm {
  return businessMode ? (legalForm === 'individual' ? 'sole_trader' : legalForm) : 'individual'
}

/**
 * Επιχειρηματική λογιστική όταν ο χρήστης δεν διάλεξε στη Λογιστική: η εταιρεία
 * τηρεί, ο ατομικός όχι (ίδια προεπιλογή με το `elp` του useAccounting).
 */
export function defaultBusinessMode(professional: boolean, legalForm: LegalForm): boolean {
  return professional && businessFormOf(legalForm) === 'company'
}

/** Τα ακίνητα όπως τα θέλει ο μετρητής: μίσθωση της χρήσης, περίοδοι ενοικίου, ΑΤΑΚ. */
export function readyPropertiesOf(
  props: readonly { id?: string; name: string; status: string; yearStatuses?: readonly string[]; atak?: string | null }[],
  rent: readonly ReadyRentRow[], year: number,
): ReadyProperty[] {
  return props.filter(p => p.id).map(p => ({
    id: p.id as string, name: p.name,
    longTerm: (p.yearStatuses && p.yearStatuses.length ? p.yearStatuses : [p.status]).includes('rent_long'),
    rent: rent.filter(x => x.property_id === p.id && x.period_year === year && x.period_month)
      .map(x => ({ month: x.period_month as number, paid: x.paid === true })),
    atak: p.atak,
  }))
}
