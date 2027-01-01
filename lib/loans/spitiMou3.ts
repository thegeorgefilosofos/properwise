// ═══════════════════════════════════════════════════════════════════════════
// «ΣΠΙΤΙ ΜΟΥ ΙΙΙ»: ΟΙ ΟΡΟΙ ΤΗΣ ΚΥΑ, ΕΝΑΣ ΑΝΑ ΕΝΑΝ, ΜΕ ΤΟ ΑΡΘΡΟ ΤΟΥΣ
// ─────────────────────────────────────────────────────────────────────────
// Η ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄ 7749/21.12.2026) ορίζει τα κριτήρια. Ως τις
// 22/12/2026 ο κώδικας κρατούσε μόνο ό,τι είχε ανακοινώσει η ΕΑΤ στις
// 10/09/2026 (δάνειο, αξία, εισόδημα ζευγαριού) σε χωριστή σταθερά «ανακοίνωση,
// όχι ακόμη ΦΕΚ» και κάθε οθόνη έγραφε «Αναμένεται ΚΥΑ». Η σταθερά έφυγε· τα όρια
// ζουν εδώ και μόνο εδώ: ο οδηγός, ο υπολογιστής, το MCP και η Νόα τα διαβάζουν.
//
// Η ΠΗΓΗ. Το PDF του Εθνικού Τυπογραφείου (api.et.gr), 18 σελίδες, sha256 στο
// `SPITI_MOU_3_KYA`. Διαβάστηκε ΑΠΟ ΕΡΓΑΛΕΙΟ (pdftotext) στις 22/12/2026. Κάθε
// όρος κρατά την παραπομπή του στο `ref`· όποιος αλλάζει αριθμό αλλάζει και
// την παραπομπή, από το κείμενο της ΚΥΑ.
//
// ΤΙ ΔΕΝ ΕΙΝΑΙ ΕΔΩ, ΕΠΙΤΗΔΕΣ:
//   · ημερομηνία έναρξης των αιτήσεων: η ΚΥΑ (άρθρο 6 παρ. 2) λέει ότι
//     ανακοινώνεται στις σελίδες των τραπεζών και της ΕΑΤ. Στις 22/12/2026 η ΕΑΤ
//     δημοσίευσε την πρόσκληση προς τις τράπεζες (`SPITI_MOU_3_CALL`)· έναρξη
//     αιτήσεων πολιτών δεν είχε ανακοινωθεί ούτε στις 01/01/2027.
//   · το επιτόκιο της τράπεζας: κάθε τράπεζα δηλώνει ανώτατο επιτόκιο στην
//     πρόσκληση της ΕΑΤ και η ΕΑΤ το δημοσιεύει (άρθρο 4 παρ. 1.11). Είναι όρος
//     της τράπεζας και όχι της ΚΥΑ· δεν υπάρχει ακόμη, γι' αυτό δεν βγαίνει δόση.
//   · το δελτίο της ΕΑΤ για «2 δισ.» αφορά τα δάνεια συνολικά· η ΚΥΑ ορίζει τα
//     κεφάλαια του προγράμματος (το μισό κάθε δανείου), `budgetEur` πιο κάτω.
// ═══════════════════════════════════════════════════════════════════════════
import { programStatus, parseProgramDate, programDateLabel, type ProgramStatus } from './programStatus'
import { feWhole, fn, fpRate } from '@/lib/core/format'
import { athensToday } from '@/lib/core/time'

/** Η ΚΥΑ, όπως δημοσιεύτηκε. */
export const SPITI_MOU_3_KYA = {
  number: '214590 ΕΞ 2026',
  fek: 'Β΄ 7749/21.12.2026',
  label: 'ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄ 7749/21.12.2026)',
  title: 'Κριτήρια αξιολόγησης της επιλεξιμότητας για το πρόγραμμα στεγαστικών δανείων προς φυσικά πρόσωπα',
  /** Η μέρα της δημοσίευσης· από αυτήν ισχύει (άρθρο 15). */
  publishedOn: '2026-12-21',
  url: 'https://api.et.gr/apiFEK/2/2026/7749/pdf',
  /** sha256 του PDF που διαβάστηκε. */
  sha256: 'b6fc6d805611a5b17a9836b7eb3e0b39ca7a8c2c597d895c5e40d931d63f981c',
  /** Ανάγνωση εργαλείου, όχι ανθρώπου. Τον ανθρώπινο έλεγχο τον γράφει το lib/legal/validity.ts. */
  toolReadAt: '2026-12-22',
} as const

/**
 * Η ΚΥΑ της βεβαίωσης επιλεξιμότητας στο gov.gr (άρθρο 5 παρ. 1 περ. ζ΄ της ΚΥΑ των
 * όρων): ποιος την εκδίδει, με ποιους κωδικούς (άρθρα 4 και 6) και ότι η εφαρμογή
 * λειτουργεί όσο γίνονται υπαγωγές (άρθρο 8 παρ. 1).
 */
export const SPITI_MOU_3_CERTIFICATE = {
  number: '219815 ΕΞ 2026',
  fek: 'Β΄ 7924/30.12.2026',
  label: 'ΚΥΑ 219815 ΕΞ 2026 (ΦΕΚ Β΄ 7924/30.12.2026)',
  publishedOn: '2026-12-30',
  url: 'https://api.et.gr/apiFEK/2/2026/7924/pdf',
  /** sha256 του PDF που διαβάστηκε. */
  sha256: 'cc424993b82f05f631319e413c1436aac0d66259da40f5d07a4312eee34583b3',
  /** Ανάγνωση εργαλείου, όχι ανθρώπου. */
  toolReadAt: '2027-01-01',
} as const

type Term<T> = { readonly value: T; readonly ref: string }
const t = <T>(value: T, ref: string): Term<T> => ({ value, ref })

const A3 = 'άρθρο 3 παρ. 3'
const A3a = 'άρθρο 3 παρ. 3 περ. α΄'
const A5st = 'άρθρο 5 παρ. 1 περ. στ΄'

/** Οι όροι της ΚΥΑ. Κάθε τιμή με την παραπομπή της. */
export const SPITI_MOU_3_TERMS = {
  ageMin: t(25, A3),
  ageMax: t(55, A3),
  incomeMin: t(10_000, A3a),
  incomeSingle: t(25_000, A3a),
  incomeMarriedBase: t(35_000, A3a),
  incomeMarriedPerChild: t(7_000, A3a),
  incomeSingleParentBase: t(39_000, A3a),
  /** Για κάθε παιδί πέρα από το πρώτο. */
  incomeSingleParentPerChild: t(7_000, A3a),
  suitableHomeBaseSqm: t(50, A5st),
  suitableHomeDisabilityBaseSqm: t(70, A5st),
  suitableHomeSpouseSqm: t(20, A5st),
  /** Για καθένα από τα δύο πρώτα παιδιά. */
  suitableHomeFirstChildrenSqm: t(25, A5st),
  suitableHomeFirstChildrenCount: t(2, A5st),
  /** Για το τρίτο και κάθε επόμενο. */
  suitableHomeNextChildSqm: t(30, A5st),
  maxPropertyValue: t(300_000, 'άρθρο 4 παρ. 1.1'),
  maxLtvPct: t(90, 'άρθρο 4 παρ. 1.2'),
  maxAmount: t(230_000, 'άρθρο 4 παρ. 1.2'),
  minYears: t(3, 'άρθρο 4 παρ. 1.5'),
  maxYears: t(30, 'άρθρο 4 παρ. 1.5'),
  /** Το μέρος του δανείου από τα κεφάλαια του προγράμματος. Το υπόλοιπο από την τράπεζα. */
  programShare: t(0.5, 'άρθρο 4 παρ. 1.6'),
  /** Επιτόκιο στο μέρος του προγράμματος. */
  programRatePct: t(0, 'άρθρο 4 παρ. 1.11'),
  /** Επιδότηση των τόκων του μέρους της τράπεζας, για τις ομάδες του `rateSubsidyChildren`. */
  rateSubsidyShare: t(0.5, 'άρθρο 4 παρ. 1.12'),
  /** Τρίτεκνοι και πολύτεκνοι. */
  rateSubsidyChildren: t(3, 'άρθρο 4 παρ. 1.12'),
  /** Με τόσα παιδιά, στους δήμους Ορεστιάδας, Σουφλίου και Διδυμοτείχου. */
  rateSubsidyEvrosChildren: t(2, 'άρθρο 4 παρ. 1.12'),
  maxSqm: t(150, 'άρθρο 4 παρ. 2.3'),
  /** Πάνω από τόσα παιδιά, το εμβαδόν ανεβαίνει… */
  sqmBonusAboveChildren: t(4, 'άρθρο 4 παρ. 2.3'),
  /** …κατά τόσα τ.μ. για κάθε παιδί πάνω από αυτά. */
  sqmBonusPerChild: t(10, 'άρθρο 4 παρ. 2.3'),
  builtBy: t('2009-12-31', 'άρθρο 4 παρ. 2.4'),
  builtByDisability: t('2022-12-31', 'άρθρο 4 παρ. 2.4'),
  disabilityPct: t(67, 'άρθρο 4 παρ. 2.4'),
  /** Με οικοδομική άδεια, η παλαιότητα μετρά τόσα χρόνια μετά την έκδοση ή την τελευταία αναθεώρηση. */
  permitLagYears: t(2, 'άρθρο 5 παρ. 1 περ. ι΄'),
  /** Χωρίς μίσθωση τόσα χρόνια από την υπογραφή της σύμβασης δανείου. */
  noLettingYears: t(7, 'άρθρο 4 παρ. 6'),
  applicationDeadline: t('2027-10-31', 'άρθρο 6 παρ. 2'),
  contractDeadline: t('2028-03-31', 'άρθρο 6 παρ. 3'),
  /** Μήνες ισχύος της υπαγωγής, μέσα στους οποίους υπογράφονται συμβόλαιο και σύμβαση. */
  approvalValidMonths: t(5, 'άρθρο 6 παρ. 9'),
  /** Μήνας για την προέγκριση· χωρίς απάντηση, αίτηση σε άλλη τράπεζα. */
  preapprovalMonths: t(1, 'άρθρο 6 παρ. 6'),
  /** Τα κεφάλαια του προγράμματος, το μισό κάθε δανείου. */
  budgetEur: t(1_000_000_000, 'άρθρο 2 παρ. 3'),
  /** Μήνες που ισχύει τουλάχιστον η προέγκριση. */
  preapprovalValidMonths: t(2, 'άρθρο 6 παρ. 6'),
  /** Ημέρες καθυστέρησης δόσης, μετά τις οποίες η τράπεζα καταγγέλλει το δάνειο. */
  defaultDays: t(90, 'άρθρο 8 παρ. 2'),
} as const

/**
 * Η έναρξη των αιτήσεων. Δεν τη γράφει η ΚΥΑ: την ανακοινώνουν η ΕΑΤ και οι
 * τράπεζες (άρθρο 6 παρ. 2). Μπαίνει εδώ μόνο από ανακοίνωση στο hdb.gr.
 */
export const SPITI_MOU_3_OPENING = {
  opensOn: null as string | null,
  ref: 'άρθρο 6 παρ. 2',
  where: 'https://hdb.gr/',
  /** Ημέρα που διαβάστηκε το hdb.gr χωρίς ανακοίνωση έναρξης. */
  readOn: '2027-01-01',
}

/**
 * Η ανοικτή πρόσκληση της ΕΑΤ προς τις τράπεζες (άρθρο 4 παρ. 3 της ΚΥΑ), ΑΔΑ
 * 93ΩΓ46ΝΚΨΖ-9ΥΦ: «με καταληκτική προθεσμία υποβολής πρότασης εκδήλωσης
 * ενδιαφέροντος την 18η Ιανουαρίου 2027». Από το ίδιο κείμενο (Παράρτημα, «Αμοιβή
 * Διαχείρισης»): «Ο Τελικός Αποδέκτης δεν επιβαρύνεται επιπλέον για τα έξοδα φακέλου».
 */
export const SPITI_MOU_3_CALL = {
  publishedOn: '2026-12-22',
  banksBy: '2027-01-18',
  url: 'https://hdb.gr/prosklisi-ekdilosis-endiaferontos-pros-chrimatopistotikous-organismous-gia-tin-symmetochi-tous-sto-programma-spiti-mou-iii/',
  /** Η σελίδα του προγράμματος στην ΕΑΤ. */
  programUrl: 'https://hdb.gr/spiti-mou-iii/',
} as const

const K = SPITI_MOU_3_TERMS
const date = programDateLabel

export type Household = 'single' | 'married' | 'single_parent'

/** Ανώτατο εισόδημα (ετήσιο φορολογητέο, οικογενειακό για ζευγάρι). */
export function spitiMou3IncomeLimit(household: Household, children = 0): number {
  const c = Math.max(0, Math.floor(children))
  if (household === 'married') return K.incomeMarriedBase.value + c * K.incomeMarriedPerChild.value
  if (household === 'single_parent') return K.incomeSingleParentBase.value + Math.max(0, c - 1) * K.incomeSingleParentPerChild.value
  return K.incomeSingle.value
}

/** Ανώτατο εμβαδόν κύριων χώρων του ακινήτου που αγοράζεται. */
export function spitiMou3MaxSqm(children = 0): number {
  const extra = Math.max(0, Math.floor(children) - K.sqmBonusAboveChildren.value)
  return K.maxSqm.value + extra * K.sqmBonusPerChild.value
}

/**
 * Ως πόσα τ.μ. κύριων χώρων μπορεί να έχει ήδη κανείς χωρίς να θεωρείται ότι
 * έχει κατάλληλη κατοικία. Ίσο με το όριο περνά («μικρότερο ή ίσο»).
 */
export function spitiMou3SuitableHomeSqm(p: { married: boolean; children: number; disability67?: boolean }): number {
  const c = Math.max(0, Math.floor(p.children))
  const first = Math.min(c, K.suitableHomeFirstChildrenCount.value)
  return (p.disability67 ? K.suitableHomeDisabilityBaseSqm.value : K.suitableHomeBaseSqm.value)
    + (p.married ? K.suitableHomeSpouseSqm.value : 0)
    + first * K.suitableHomeFirstChildrenSqm.value
    + (c - first) * K.suitableHomeNextChildSqm.value
}

/** Ανώτατο δάνειο για αξία συμβολαίου· 0 όταν η αξία είναι εκτός ορίου. */
export function spitiMou3MaxLoan(propertyValue: number): number {
  if (!(propertyValue > 0) || propertyValue > K.maxPropertyValue.value) return 0
  return Math.min(K.maxAmount.value, Math.floor(propertyValue * K.maxLtvPct.value / 100))
}

/** Δικαιούται επιδότηση των τόκων του μέρους της τράπεζας; */
function spitiMou3RateSubsidy(p: { household?: Household; children?: number; disabled?: boolean; evros?: boolean }): boolean {
  const c = p.children ?? 0
  return c >= K.rateSubsidyChildren.value || p.household === 'single_parent' || !!p.disabled
    || (!!p.evros && c >= K.rateSubsidyEvrosChildren.value)
}

/**
 * Η κατάσταση του προγράμματος τη δεδομένη μέρα. Όσο η ΕΑΤ δεν έχει ανακοινώσει
 * έναρξη, δεν δέχεται αιτήσεις, όσο κι αν απέχει η λήξη.
 */
export function spitiMou3ProgramStatus(today: string): ProgramStatus {
  const day = parseProgramDate(today) ?? new Date(8.64e15)
  const s = programStatus({ applicationDeadline: K.applicationDeadline.value, deadline: K.contractDeadline.value }, day)
  const opens = parseProgramDate(SPITI_MOU_3_OPENING.opensOn)
  if (s.acceptsApplications && (!opens || day.getTime() < opens.getTime())) {
    return { state: 'upcoming', badge: 'Επερχόμενο', acceptsApplications: false, daysLeft: null,
      note: 'Η ΚΥΑ δημοσιεύτηκε. Η έναρξη των αιτήσεων ανακοινώνεται από την ΕΑΤ και τις τράπεζες.' }
  }
  return s
}

// ── Ο ΕΛΕΓΧΟΣ ΚΡΙΤΗΡΙΩΝ ─────────────────────────────────────────────────────
export interface SpitiMou3Input {
  /** Η ηλικία που συμπληρώνει έως 31/12 του έτους της αίτησης. */
  age?: number
  /** Του συζύγου ή του μέρους του συμφώνου· για ζευγάρι αρκεί ο ένας. */
  partnerAge?: number
  household?: Household
  children?: number
  /** Ετήσιο φορολογητέο εισόδημα του τελευταίου φορολογικού έτους· οικογενειακό για ζευγάρι. */
  income?: number
  /** Αξία στο συμβόλαιο αγοράς. */
  propertyValue?: number
  amount?: number
  /** Κύριοι χώροι του ακινήτου που αγοράζεται. */
  sqm?: number
  /** Έτος κατασκευής (με άδεια: δύο χρόνια μετά την έκδοση ή την τελευταία αναθεώρηση). */
  builtYear?: number
  /**
   * Μέσος όρος φορολογητέου εισοδήματος της τελευταίας τριετίας. Μετρά μόνο όταν
   * το τελευταίο έτος ξεπερνά το ανώτατο όριο (άρθρο 3 παρ. 3 περ. α΄).
   */
  incomeAvg3?: number
  /** Ο ΙΔΙΟΣ με αναπηρία 67% και άνω: παλαιότητα ως το 2022 και βάση κατοικίας 70 τ.μ. */
  disability67?: boolean
  /** Εξαρτώμενο παιδί με αναπηρία 67% και άνω: μόνο παλαιότητα ως το 2022 (άρθρο 4 παρ. 2.4). */
  childDisability67?: boolean
  /** Κύριοι χώροι κατοικιών που έχει ήδη (πλήρης κυριότητα ή επικαρπία)· 0 αν καμία. */
  ownedHomeSqm?: number
  years?: number
  /** Αγορά πρώτης κατοικίας. */
  firstHome?: boolean
  /** ΑμεΑ (για την επιδότηση τόκων, χωρίς όριο ποσοστού). */
  disabled?: boolean
  /** Αγορά στους δήμους Ορεστιάδας, Σουφλίου ή Διδυμοτείχου. */
  evros?: boolean
}

export type CheckState = 'pass' | 'fail' | 'unknown'
export interface SpitiMou3CheckRow {
  id: string; label: string; state: CheckState; detail: string; ref: string
  /** Τι λείπει, όταν το «Θέλει επιβεβαίωση» δεν αρκεί μόνο του. */
  note?: string
}
export interface SpitiMou3Result {
  /** true μόνο όταν όλα περνούν· false με ένα «όχι»· null όταν λείπουν στοιχεία. */
  criteriaMet: boolean | null
  checks: SpitiMou3CheckRow[]
  /** Δέχεται αιτήσεις σήμερα; Χωριστό από τα κριτήρια. */
  acceptsApplications: boolean
  /** Δικαιούται επιδότηση των τόκων του μέρους της τράπεζας (άρθρο 4 παρ. 1.12); */
  rateSubsidy: boolean
}

const has = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0
const pending = 'Προς επιβεβαίωση'

/** Τα κριτήρια της ΚΥΑ με τα στοιχεία που υπάρχουν. Ό,τι λείπει μένει «προς επιβεβαίωση». */
export function spitiMou3Check(i: SpitiMou3Input, today = athensToday()): SpitiMou3Result {
  const household = i.household ?? 'single'
  const children = Math.max(0, i.children ?? 0)
  const rows: SpitiMou3CheckRow[] = []
  const row = (id: string, label: string, ref: string, state: CheckState, detail: string, note?: string) =>
    rows.push({ id, label, ref, state, detail, ...(note ? { note } : {}) })

  // Ηλικία.
  {
    const inRange = (a: number) => a >= K.ageMin.value && a <= K.ageMax.value
    const ages = [i.age, household === 'married' ? i.partnerAge : undefined].filter(has)
    const label = `Ηλικία ${K.ageMin.value} έως ${K.ageMax.value} ετών${household === 'married' ? ', ο ένας από τους δύο' : ''}`
    row('age', label, K.ageMin.ref, !ages.length ? 'unknown' : ages.some(inRange) ? 'pass' : 'fail',
      ages.length ? `${ages.map(a => fn(a)).join(' και ')} ετών` : pending)
  }
  // Εισόδημα. ΠΑΝΩ ΑΠΟ ΤΟ ΟΡΙΟ ΔΕΝ ΣΗΜΑΙΝΕΙ «ΟΧΙ» (27/12/2026): η ΚΥΑ μετρά τότε τον
  // μέσο όρο των τριών τελευταίων ετών (σελ. 83851). Άγαμος με 27.000€ έβγαινε
  // «Δεν καλύπτεται». Για το κατώτατο ο μέσος όρος δεν μετρά (ίδια σελίδα).
  {
    const limit = spitiMou3IncomeLimit(household, children)
    const over = has(i.income) && i.income > limit
    const state: CheckState = !has(i.income) ? 'unknown' : i.income < K.incomeMin.value ? 'fail'
      : !over ? 'pass' : !has(i.incomeAvg3) ? 'unknown' : i.incomeAvg3 <= limit ? 'pass' : 'fail'
    row('income', `Εισόδημα ${feWhole(K.incomeMin.value)} έως ${feWhole(limit)}`, K.incomeMin.ref, state,
      !has(i.income) ? pending
        : over && has(i.incomeAvg3) ? `${feWhole(i.incomeAvg3)} μέσος όρος τριετίας`
        : `${feWhole(i.income)} τον χρόνο`,
      state === 'unknown' && over
        ? `Το τελευταίο έτος είναι πάνω από το όριο, οπότε μετρά ο μέσος όρος των τριών τελευταίων ετών. Αν είναι έως ${feWhole(limit)}, το κριτήριο καλύπτεται.`
        : undefined)
  }
  // Χωρίς κατάλληλη κατοικία.
  {
    const lim = spitiMou3SuitableHomeSqm({ married: household === 'married', children, disability67: i.disability67 })
    const state: CheckState = i.firstHome === false ? 'fail' : !has(i.ownedHomeSqm) ? 'unknown' : i.ownedHomeSqm <= lim ? 'pass' : 'fail'
    row('home', `Πρώτη κατοικία, χωρίς κατάλληλη (κατοικίες έως ${fn(lim)} τ.μ.)`, A5st, state,
      i.firstHome === false ? 'Δεν είναι πρώτη κατοικία' : has(i.ownedHomeSqm) ? (i.ownedHomeSqm === 0 ? 'Καμία κατοικία' : `${fn(i.ownedHomeSqm)} τ.μ.`) : pending)
  }
  // Αξία.
  row('value', `Αξία ακινήτου έως ${feWhole(K.maxPropertyValue.value)}`, K.maxPropertyValue.ref,
    !has(i.propertyValue) || i.propertyValue === 0 ? 'unknown' : i.propertyValue <= K.maxPropertyValue.value ? 'pass' : 'fail',
    has(i.propertyValue) && i.propertyValue > 0 ? feWhole(i.propertyValue) : pending)
  // Ποσό.
  {
    const max = has(i.propertyValue) ? spitiMou3MaxLoan(i.propertyValue) : K.maxAmount.value
    const label = `Δάνειο έως ${fpRate(K.maxLtvPct.value)} της αξίας, το πολύ ${feWhole(K.maxAmount.value)}`
    row('amount', label, K.maxAmount.ref,
      !has(i.amount) || i.amount === 0 ? 'unknown' : max > 0 && i.amount <= max ? 'pass' : 'fail',
      has(i.amount) && i.amount > 0 ? `${feWhole(i.amount)}${max > 0 ? `, όριο ${feWhole(max)}` : ''}` : pending)
  }
  // Εμβαδόν.
  {
    const max = spitiMou3MaxSqm(children)
    row('sqm', `Εμβαδόν κύριων χώρων έως ${fn(max)} τ.μ.`, K.maxSqm.ref,
      !has(i.sqm) || i.sqm === 0 ? 'unknown' : i.sqm <= max ? 'pass' : 'fail',
      has(i.sqm) && i.sqm > 0 ? `${fn(i.sqm)} τ.μ.` : pending)
  }
  // Παλαιότητα.
  {
    const by = i.disability67 || i.childDisability67 ? K.builtByDisability : K.builtBy
    const year = Number(by.value.slice(0, 4))
    row('built', `Κατασκευή έως ${date(by.value)}`, by.ref,
      !has(i.builtYear) || i.builtYear === 0 ? 'unknown' : i.builtYear <= year ? 'pass' : 'fail',
      has(i.builtYear) && i.builtYear > 0 ? `Έτος ${i.builtYear}` : pending)
  }
  // Διάρκεια.
  row('years', `Διάρκεια ${fn(K.minYears.value)} έως ${fn(K.maxYears.value)} έτη`, K.maxYears.ref,
    !has(i.years) || i.years === 0 ? 'unknown' : i.years >= K.minYears.value && i.years <= K.maxYears.value ? 'pass' : 'fail',
    has(i.years) && i.years > 0 ? `${fn(i.years)} έτη` : pending)

  const criteriaMet = rows.some(r => r.state === 'fail') ? false : rows.every(r => r.state === 'pass') ? true : null
  return { criteriaMet, checks: rows, acceptsApplications: spitiMou3ProgramStatus(today).acceptsApplications,
    rateSubsidy: spitiMou3RateSubsidy({ household, children, disabled: i.disabled, evros: i.evros }) }
}

// ── ΤΑ ΚΕΙΜΕΝΑ ──────────────────────────────────────────────────────────────

/**
 * Η μία πρόταση για την κατάσταση, ίδια στον οδηγό, στον υπολογιστή, στη Νόα
 * και στο MCP: η ΚΥΑ, η έναρξη που δεν έχει ανακοινωθεί με την ημέρα του
 * ελέγχου και η λήξη της υπαγωγής όπως τη γράφει η ΚΥΑ. Σύντομη επίτηδες:
 * περνά αυτούσια στο FAQ του υπολογιστή, που έχει όριο λέξεων.
 */
export function spitiMou3Line(): string {
  return `Οι όροι ορίστηκαν με την ${SPITI_MOU_3_KYA.label}. Την ημέρα που ανοίγουν οι αιτήσεις την ανακοινώνουν η ΕΑΤ `
    + `και οι τράπεζες· έως τις ${date(SPITI_MOU_3_OPENING.readOn)} δεν είχε ανακοινωθεί. `
    + `Η υπαγωγή γίνεται έως ${date(K.applicationDeadline.value)}.`
}

export type TermLine = { label: string; text: string; ref: string }

/** Οι όροι της ΚΥΑ σε γραμμές, με τη σειρά που τους ψάχνει ο αναγνώστης. */
export function spitiMou3TermLines(): TermLine[] {
  const nextChild = K.suitableHomeFirstChildrenCount.value + 1
  return [
    { label: 'Ηλικία', ref: K.ageMin.ref,
      text: `${fn(K.ageMin.value)} έως ${fn(K.ageMax.value)} ετών, συμπληρωμένα έως 31/12 του έτους της αίτησης. Για ζευγάρι αρκεί ο ένας.` },
    { label: 'Εισόδημα, άγαμος', ref: K.incomeSingle.ref,
      text: `${feWhole(K.incomeMin.value)} έως ${feWhole(K.incomeSingle.value)}.` },
    { label: 'Εισόδημα, ζευγάρι', ref: K.incomeMarriedBase.ref,
      text: `${feWhole(K.incomeMin.value)} έως ${feWhole(K.incomeMarriedBase.value)}, συν ${feWhole(K.incomeMarriedPerChild.value)} για κάθε παιδί.` },
    { label: 'Εισόδημα, μονογονεϊκή οικογένεια', ref: K.incomeSingleParentBase.ref,
      text: `${feWhole(K.incomeMin.value)} έως ${feWhole(K.incomeSingleParentBase.value)}, συν ${feWhole(K.incomeSingleParentPerChild.value)} για κάθε παιδί πέρα από το πρώτο.` },
    { label: 'Ποιο εισόδημα', ref: K.incomeMin.ref,
      text: 'Το φορολογητέο του τελευταίου φορολογικού έτους, οικογενειακό για ζευγάρι. Αν ξεπερνά το ανώτατο όριο, μετρά ο μέσος όρος της τελευταίας τριετίας· για το κατώτατο όχι.' },
    { label: 'Κατοικία που έχει ήδη', ref: K.suitableHomeBaseSqm.ref,
      text: `Δεν πρέπει να έχεις ήδη κατάλληλη κατοικία, δηλαδή πάνω από ${fn(K.suitableHomeBaseSqm.value)} τ.μ. κύριων χώρων, συν ${fn(K.suitableHomeSpouseSqm.value)} για σύζυγο, `
        + `${fn(K.suitableHomeFirstChildrenSqm.value)} για καθένα από τα δύο πρώτα παιδιά και ${fn(K.suitableHomeNextChildSqm.value)} από το ${nextChild === 3 ? 'τρίτο' : `${nextChild}ο`}. `
        + `Αν έχεις ο ίδιος αναπηρία ${fpRate(K.disabilityPct.value)} και άνω, η βάση είναι ${fn(K.suitableHomeDisabilityBaseSqm.value)} τ.μ. `
        + 'Μετρούν μόνο σπίτια σε πλήρη κυριότητα ή επικαρπία, όχι σε ψιλή κυριότητα. Μετρά και το παιδί που περιμένεις.' },
    { label: 'Αξία ακινήτου', ref: K.maxPropertyValue.ref,
      text: `Έως ${feWhole(K.maxPropertyValue.value)}, όπως γράφεται στο συμβόλαιο αγοράς.` },
    { label: 'Ποσό δανείου', ref: K.maxAmount.ref,
      text: `Έως ${fpRate(K.maxLtvPct.value)} της αξίας, το πολύ ${feWhole(K.maxAmount.value)}. Το υπόλοιπο από ίδια κεφάλαια.` },
    { label: 'Διάρκεια', ref: K.maxYears.ref,
      text: `${fn(K.minYears.value)} έως ${fn(K.maxYears.value)} έτη, χωρίς περίοδο χάριτος: η αποπληρωμή του κεφαλαίου αρχίζει αμέσως. Πρόωρη εξόφληση χωρίς ποινή.` },
    { label: 'Χρηματοδότηση', ref: `${K.programShare.ref}, ${K.programRatePct.ref.replace('άρθρο 4 ', '')}`,
      text: `${fpRate(K.programShare.value * 100)} από κεφάλαια του προγράμματος με επιτόκιο ${fpRate(K.programRatePct.value)}. `
        + `Το άλλο ${fpRate((1 - K.programShare.value) * 100)} από την τράπεζα, με επιτόκιο έως το ανώτατο που δηλώνει η ίδια και δημοσιεύει η ΕΑΤ.` },
    { label: 'Επιδότηση τόκων', ref: K.rateSubsidyShare.ref,
      text: `Για τρίτεκνους, πολύτεκνους, μονογονείς και ΑμεΑ, ${fpRate(K.rateSubsidyShare.value * 100)} των τόκων του μέρους της τράπεζας `
        + `σε όλη τη διάρκεια. Και για όσους έχουν ${fn(K.rateSubsidyEvrosChildren.value)} παιδιά και αγοράζουν στους δήμους Ορεστιάδας, Σουφλίου ή Διδυμοτείχου. `
        + 'Όποιος αποκτήσει τρίτο παιδί μετά το δάνειο, την παίρνει αφού καταθέσει τα δικαιολογητικά.' },
    { label: 'Εισφορά δανείων', ref: 'άρθρο 4 παρ. 1.3',
      text: 'Δεν πληρώνεις την εισφορά του ν. 128/1975, που επιβαρύνει τα συνηθισμένα δάνεια. '
        + 'Δεν εφαρμόζεται ούτε ο ν. 4438/2016 για την ενημέρωση όσων παίρνουν στεγαστικό: ζήτησε γραπτώς όλους τους όρους πριν υπογράψεις.' },
    { label: 'Εξασφάλιση και έξοδα', ref: 'άρθρο 4 παρ. 1.8, άρθρο 7 παρ. 4',
      text: 'Εξασφάλιση για την τράπεζα είναι το σπίτι που αγοράζεις, χωρίς εγγυητή. Τον νομικό και τον τεχνικό έλεγχο και τα έξοδα της προσημείωσης τα πληρώνεις εσύ.' },
    { label: 'Εμβαδόν', ref: K.maxSqm.ref,
      text: `Έως ${fn(K.maxSqm.value)} τ.μ. κύριων χώρων, χωρίς αποθήκες και θέσεις στάθμευσης. Με περισσότερα από ${fn(K.sqmBonusAboveChildren.value)} παιδιά, `
        + `${fn(K.sqmBonusPerChild.value)} τ.μ. ακόμη για κάθε παιδί πέρα από το ${K.sqmBonusAboveChildren.value === 4 ? 'τέταρτο' : `${K.sqmBonusAboveChildren.value}ο`}.` },
    { label: 'Παλαιότητα κτιρίου', ref: `${K.builtBy.ref}, ${K.permitLagYears.ref}`,
      text: `Κατασκευή έως ${date(K.builtBy.value)}. Με οικοδομική άδεια, η παλαιότητα μετρά ${fn(K.permitLagYears.value)} χρόνια μετά την έκδοση ή την τελευταία αναθεώρηση. `
        + `Για ΑμεΑ με ${fpRate(K.disabilityPct.value)} και άνω ή με παιδί με τέτοια αναπηρία, έως ${date(K.builtByDisability.value)}.` },
    { label: 'Πωλητής', ref: 'άρθρο 4 παρ. 2.1',
      text: 'Όχι συγγενής α΄ ή β΄ βαθμού, σύζυγος ή μέρος συμφώνου συμβίωσης.' },
    { label: 'Μετά την αγορά', ref: 'άρθρο 4 παρ. 5, παρ. 6',
      text: `Δεν το νοικιάζεις για ${fn(K.noLettingYears.value)} χρόνια από τη σύμβαση δανείου· αλλιώς το δάνειο καταγγέλλεται και επιστρέφεις με τόκο όσους τόκους επιδοτήθηκαν. `
        + 'Εξαίρεση γίνεται αν αποδείξεις ότι δεν μπορείς να μείνεις εκεί, π.χ. λόγω εργασίας σε άλλη περιφερειακή ενότητα ή μόνιμης μετακίνησης στο εξωτερικό. Το πουλάς μόνο αφού εξοφλήσεις.' },
    { label: 'Αν καθυστερήσεις δόση', ref: K.defaultDays.ref,
      text: `Μετά από ${fn(K.defaultDays.value)} ημέρες η τράπεζα καταγγέλλει το δάνειο και ζητά όλο το ποσό.` },
    { label: 'Ποιοι εξαιρούνται', ref: 'άρθρο 4 παρ. 1.10',
      text: 'Όσοι χρηματοδοτήθηκαν για πρώτη κατοικία από το «Σπίτι μου» της ΕΑΤ ή από άλλο πρόγραμμα του Ταμείου Ανάκαμψης ή της ΕΕ.' },
    { label: 'Αίτηση', ref: 'άρθρο 6 παρ. 1',
      text: `Σε μία μόνο τράπεζα. Σε άλλη μόνο αν απορριφθεί ή αν δεν απαντήσει σε ${fn(K.preapprovalMonths.value)} μήνα.` },
    { label: 'Σειρά', ref: 'άρθρο 6 παρ. 9, παρ. 10',
      text: `Αυστηρά με την ημέρα και την ώρα που φτάνει η αίτηση υπαγωγής στην ΕΑΤ, ώσπου να τελειώσει το ${fn(K.budgetEur.value / 1e9)} δισ. ευρώ του προγράμματος. `
        + 'Μετά, οι αιτήσεις μπαίνουν σε λίστα και προχωρούν όταν ελευθερώνονται χρήματα.' },
    { label: 'Προθεσμίες', ref: `${K.applicationDeadline.ref}, ${K.contractDeadline.ref.replace('άρθρο 6 ', '')}, ${K.approvalValidMonths.ref.replace('άρθρο 6 ', '')}`,
      text: `Υπαγωγή (η έγκριση ένταξης στο πρόγραμμα) έως ${date(K.applicationDeadline.value)}, με δυνατότητα παράτασης. Σύμβαση δανείου έως ${date(K.contractDeadline.value)}. `
        + `Η υπαγωγή ισχύει ${fn(K.approvalValidMonths.value)} μήνες, με έναν ακόμη αν έχει υπογραφεί το συμβόλαιο αγοράς. Η προέγκριση της τράπεζας κρατά τουλάχιστον ${fn(K.preapprovalValidMonths.value)} μήνες.` },
  ]
}
