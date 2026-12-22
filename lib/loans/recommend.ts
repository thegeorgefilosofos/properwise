// lib/loans/recommend.ts
// Καθαρή λογική (χωρίς React) για: τοκοχρεολύσιο, επιλεξιμότητα «Σπίτι μου ΙΙ»,
// και σύσταση καλύτερου δανείου με βάση τις καταχωρήσεις και τις ανάγκες του χρήστη.
// ΟΛΑ τα αποτελέσματα είναι ΕΝΔΕΙΚΤΙΚΑ, όχι δεσμευτική προσφορά τράπεζας.

import { fe, feWhole, fn } from '@/lib/core/format'
import { fp, fpRate } from '../core/format'
import { programStatus, programDateLabel, parseProgramDate, type ProgramStatus } from './programStatus'
import { roundHalfUp } from '../core/money';

export type RateType = 'fixed' | 'variable' | 'mixed'
export type LoanPurpose =
  | 'purchase' | 'first_home' | 'renovation' | 'energy'
  | 'investment' | 'auction' | 'construction' | 'commercial' | 'land' | 'refinance'

export interface UserLoanNeeds {
  amount: number            // αιτούμενο ποσό δανείου
  propertyValue: number     // αξία ακινήτου (για LTV)
  years: number             // διάρκεια σε έτη
  purpose: LoanPurpose
  ratePreference?: RateType // προτίμηση επιτοκίου (default: fixed)
  // Στοιχεία επιλεξιμότητας «Σπίτι μου ΙΙ» (προαιρετικά)
  age?: number
  income?: number
  maritalStatus?: 'single' | 'married' | 'single_parent'
  children?: number
  firstHome?: boolean
  propertySqm?: number
  propertyYearBuilt?: number
  energyClass?: string      // π.χ. 'A+','A','B' → έκπτωση πράσινου δανείου
}

// Ελάχιστο σχήμα τράπεζας που χρειάζεται ο recommender (συμβατό με BANKS_NORM).
//
// Τα `bank_id`/`bank_name` έφυγαν: ήταν τα ονόματα πεδίων του πίνακα
// `bank_rates` και τα δεχόταν κι εδώ ώστε να περνούν οι ζωντανές γραμμές
// ακατέργαστες. Πλέον κάθε γραμμή περνά πρώτα από τον `normBank`, οπότε η
// γέφυρα ζει σε ΕΝΑ σημείο αντί για δύο — και το `?? bank.bank_id` παρακάτω
// ήταν διακλάδωση που δεν εκτελούνταν ποτέ όταν η γέφυρα δούλευε σωστά.
export interface BankInput {
  id: string
  name: string
  fixed_min: number               // χαμηλότερο σταθερό επιτόκιο (%)
  variable_spread_min: number     // ελάχιστο spread πάνω από Euribor (%)
  max_ltv: number                 // μέγιστο LTV (%)
  max_years: number
  max_amount: number
  min_amount: number
  green_discount?: number         // έκπτωση (%) για ενεργειακά αποδοτικό ακίνητο
  spiti_mou?: boolean             // συμμετέχει στο «Σπίτι μου ΙΙ»
  // Τα εύρη σταθερού ανά διάρκεια σταθερότητας, όπως τα δίνει ο συγκριτικός
  // πίνακας («2.40-3.60»). Προαιρετικά: χωρίς αυτά μένει το `fixed_min`.
  fixed_3yr?: string
  fixed_5yr?: string
  fixed_10yr?: string
  fixed_15yr?: string
  fixed_20yr?: string
}

// ── ΤΟ ΣΤΑΘΕΡΟ ΤΗΣ ΔΙΑΡΚΕΙΑΣ, ΟΧΙ ΤΟ ΣΤΑΘΕΡΟ ΤΗΣ ΒΙΤΡΙΝΑΣ ─────────────────
// Το `fixed_min` είναι το χαμηλότερο σταθερό της τράπεζας, δηλαδή σχεδόν πάντα
// το τριετές ή πενταετές. Ο προτείνων το εφάρμοζε σε δάνειο είκοσι πέντε ετών
// και έβγαζε «θα γλίτωνες 25.000€» απέναντι σε ένα δάνειο που κανείς δεν
// προσφέρει. Τώρα διαλέγεται το εύρος που αντιστοιχεί στη διάρκεια (ή το
// μακρύτερο διαθέσιμο, είκοσι έτη) και κρατιέται το κάτω άκρο του.
export function fixedRateForTerm(bank: BankInput, years: number): number {
  const bands: [number, string | undefined][] = [
    [3, bank.fixed_3yr], [5, bank.fixed_5yr], [10, bank.fixed_10yr], [15, bank.fixed_15yr], [Infinity, bank.fixed_20yr],
  ]
  const band = bands.find(([max]) => years <= max)?.[1]
  const low = band ? parseFloat(String(band).replace(',', '.')) : NaN
  return isFinite(low) && low > 0 ? low : bank.fixed_min
}

export interface SpitiMouResult {
  eligible: boolean
  interestFreeShare: number       // 0.5 για ΟΛΟΥΣ (άτοκο σκέλος από το Ταμείο Ανάκαμψης)
  rateSubsidyShare: number        // επιδότηση επιτοκίου στο τραπεζικό σκέλος (0.5 για τρίτεκνους/πολύτεκνους, αλλιώς 0)
  reasons: string[]               // γιατί ΝΑΙ/ΟΧΙ (ελληνικά)
}

export interface LoanRanking {
  bankId: string
  bankName: string
  rateType: RateType
  nominalRatePct: number          // ονομαστικό επιτόκιο τράπεζας (μετά πράσινης έκπτωσης)
  effectiveRatePct: number        // πραγματικό μέσο επιτόκιο (μετά «Σπίτι μου ΙΙ» αν ισχύει)
  monthlyPayment: number
  totalInterest: number
  totalCost: number               // κεφάλαιο + τόκοι
  ltvPct: number
  spitiMouApplied: boolean
  eligible: boolean               // μπορεί η τράπεζα να δώσει αυτό το ποσό/LTV/διάρκεια;
  blockers: string[]              // λόγοι μη επιλεξιμότητας (ελληνικά)
  why: string                     // μία πρόταση εξήγηση της κατάταξης
}

// ── Όρια «Σπίτι μου ΙΙ» (ενδεικτικά, verified 2026-07-08· επιβεβαίωσε στην πύλη) ──
export const SPITI_MOU = {
  ageMin: 25,
  ageMax: 50,
  maxAmount: 190000,
  maxPropertyValue: 250000,
  maxLtv: 90,
  maxSqm: 150,
  maxYearBuilt: 2007,
  minYears: 3,
  maxYears: 30,
  // Εισοδηματικά όρια της ΚΥΑ 200108 ΕΞ 2025 (ΦΕΚ Β΄ 6214/20.11.2025), που
  // τροποποίησε την ΚΥΑ 189973 ΕΞ 2024 (ΦΕΚ Β΄ 6894/16.12.2024): άγαμος 25.000·
  // έγγαμοι 35.000 +5.000/τέκνο· μονογονεϊκές 39.000 +5.000/τέκνο πέραν του
  // πρώτου· ελάχιστο 10.000 για όλους. Ελέγχθηκε 19/10/2026 με την ανακοίνωση των
  // υπουργείων (19/11/2025) και την Πύλη Στεγαστικής Πολιτικής: SPITI_MOU_LEGAL.
  // Τα 20.000/28.000/31.000 των δημοσιευμάτων είναι τα όρια ΠΡΙΝ από αυτή την
  // τροποποίηση (SPITI_MOU_INCOME_BEFORE_2025_11). Η «Α.1153/2025, ΦΕΚ Β΄
  // 5933/05.11.2025» ΔΕΝ αφορά το πρόγραμμα: τροποποιεί προηγούμενη κοινή απόφαση
  // για τις δαπάνες αναβάθμισης κτιρίων του άρθρου 39Β ΚΦΕ.
  incomeSingle: 25000,
  incomeMarriedBase: 35000,
  incomePerChild: 5000,
  incomeSingleParentBase: 39000,
  incomeMin: 10000,
  // Προθεσμίες: αίτηση/υπαγωγή έως 31/05/2026 (έχει παρέλθει)· σύναψη σύμβασης έως 31/08/2026.
  applicationDeadline: '2026-05-31',
  contractDeadline: '2026-08-31',
}

/**
 * Πώς χρηματοδοτούνταν το δάνειο του «Σπίτι μου ΙΙ». Ήταν γραμμένο ως `0.5` μέσα
 * στην `spitiMouEligibility`, οπότε ο οδηγός θα έπρεπε να το ξαναγράψει με το
 * χέρι. Το διαβάζουν και τα δύο από εδώ.
 */
export const SPITI_MOU_FUNDING = {
  /** Το μέρος του κεφαλαίου χωρίς τόκο (πόροι Ταμείου Ανάκαμψης), για όλους. */
  interestFreeShare: 0.5,
  /** Από πόσα παιδιά ισχύει η επιπλέον μείωση στο επιτόκιο του τραπεζικού μέρους. */
  largeFamilyChildren: 3,
  /** Πόσο μειώνεται το επιτόκιο του τραπεζικού μέρους για τρίτεκνους και πολύτεκνους. */
  largeFamilyRateCut: 0.5,
} as const

/** Η νομική βάση του «Σπίτι μου ΙΙ» και οι επίσημες σελίδες του. Ελέγχθηκαν 19/10/2026. */
export const SPITI_MOU_LEGAL = {
  kya: 'ΚΥΑ 189973 ΕΞ 2024 (ΦΕΚ Β΄ 6894/16.12.2024)',
  incomeAmendment: 'ΚΥΑ 200108 ΕΞ 2025 (ΦΕΚ Β΄ 6214/20.11.2025)',
  sources: {
    portal: 'https://stegasi.gov.gr/programs/spiti-mou-ii/',
    kya: 'https://hdb.gr/wp-content/uploads/2025/01/%CE%9A%CE%A5%CE%91-%CE%A3%CE%A0%CE%99%CE%A4%CE%99-%CE%9C%CE%9F%CE%A5-%CE%99%CE%99-%CE%91%CE%A1%CE%99%CE%98.-189973_16-12-2024-%CE%92-6894.pdf',
    incomeAmendment: 'https://ypen.gov.gr/nea-dievrynsi-ton-eisodimatikon-kritirion-kai-paratasi-gia-tin-ypagogi-sto-spiti-mou-ii/',
    certificate: 'https://www.gov.gr/arxes/oloi-foreis/oikonomikon/bebaiose-epileximotetas-sto-programma-spiti-mou-ii',
  },
  checkedAt: '2026-10-19',
} as const

/**
 * Τα εισοδηματικά όρια του «Σπίτι μου ΙΙ» ΠΡΙΝ από την ΚΥΑ 200108 ΕΞ 2025. Μόνο
 * για ιστορικό («τι άλλαξε»): καμία κρίση επιλεξιμότητας δεν τα διαβάζει. Πηγή:
 * η ανακοίνωση των υπουργείων (SPITI_MOU_LEGAL.sources.incomeAmendment), που
 * γράφει κάθε νέο όριο με το παλιό σε παρένθεση.
 */
export const SPITI_MOU_INCOME_BEFORE_2025_11 = {
  incomeSingle: 20_000,
  incomeMarriedBase: 28_000,
  incomePerChild: 4_000,
  incomeSingleParentBase: 31_000,
} as const

// ═══ «ΣΠΙΤΙ ΜΟΥ» (Ι): ΤΟ ΠΡΩΤΟ ΠΡΟΓΡΑΜΜΑ, ΚΛΕΙΣΤΟ ΑΠΟ ΤΟ 2023 ════════════════
// Μόνο για ιστορικό και σύγκριση (οδηγός «τι ίσχυε, τι αλλάζει»). Καμία
// συνάρτηση επιλεξιμότητας ή δόσης δεν το διαβάζει. Ελέγχθηκε 19/10/2026 από το
// ευρετήριο αναζήτησης· οι σελίδες δεν άνοιγαν από το περιβάλλον ελέγχου.
export const SPITI_MOU_1 = {
  name: 'Σπίτι μου Ι',
  agency: 'ΔΥΠΑ',
  legalBasis: 'άρθρο 3 του νόμου 5006/2022 και ΚΥΑ 189/2023 (ΦΕΚ Β΄ 1180/01.03.2023)',
  ageMin: 25,
  ageMax: 39,
  incomeMin: 10_000,
  incomeSingle: 16_000,
  incomeMarriedBase: 24_000,
  incomePerChild: 3_000,
  maxPropertyValue: 200_000,
  maxSqm: 150,
  /** Το ακίνητο έπρεπε να έχει τουλάχιστον τόσα χρόνια ζωής. */
  minBuildingAgeYears: 15,
  maxAmount: 150_000,
  maxLtv: 90,
  maxYears: 30,
  /** Το μέρος του δανείου από τη ΔΥΠΑ, χωρίς τόκο. Το υπόλοιπο από την τράπεζα. */
  interestFreeShare: 0.75,
  applicationsFrom: '2023-04-03',
  applicationsTo: '2023-09-29',
  sources: {
    /** Ηλικία, εισόδημα, αξία, εμβαδόν, παλαιότητα. */
    portal: 'https://stegasi.gov.gr/programs/spiti-mou-i/',
    /** Ερωτήσεις και απαντήσεις της ΕΑΤ: ποσό έως 150.000, έως 90% της αξίας. */
    qa: 'https://hdb.gr/wp-content/uploads/2024/02/Q-A_-6.2.2024.pdf',
    /** Ανακοίνωση της κυβέρνησης: αιτήσεις από Δευτέρα 03/04/2023. */
    opening: 'https://www.government.gov.gr/spiti-mou-apo-tin-deftera-3-apriliou-etisis-gia-epidotoumena-stegastika-dania-se-neous-ke-nea-zevgaria/',
    /** Ανακοίνωση της ΔΥΠΑ: τα 3/4 από τη ΔΥΠΑ χωρίς τόκο, ολόκληρο χωρίς τόκο για τρίτεκνους και πολύτεκνους. */
    terms: 'https://www.dypa.gov.gr/en/spiti-moy-apo-tin-erkhomeni-deftera-oi-aitiseis-ghia-epidotoumena-steghastika-daneia-se-neoys-kai-nea-zefgharia',
    /** Ανακοίνωση της ΔΥΠΑ: αιτήσεις έως Παρασκευή 29/09/2023. */
    closing: 'https://www.dypa.gov.gr/en/mekhri-tin-paraskefi-oi-aitiseis-ghia-to-spiti-moy-tis-dypa',
    program: 'https://www.dypa.gov.gr/en/proghramma-spiti-moy',
  },
  checkedAt: '2026-10-19',
} as const

// ═══ Η ΚΑΤΑΣΤΑΣΗ ΤΟΥ «ΣΠΙΤΙ ΜΟΥ ΙΙ» ΒΓΑΙΝΕΙ ΑΠΟ ΕΔΩ ΚΑΙ ΜΟΝΟ ΑΠΟ ΕΔΩ ═══════
// ΤΟ ΣΦΑΛΜΑ, ΜΕΤΡΗΜΕΝΟ ΣΤΙΣ 28/09/2026. Τέσσερις μήνες μετά το κλείσιμο των
// αιτήσεων, ο υπολογιστής έκρινε το «Σπίτι μου ΙΙ» επιλέξιμο με τέσσερα
// κριτήρια και καμία ημερομηνία: σε 150.000€ για 25 έτη έγραφε δόση με το μισό
// δάνειο άτοκο και «εκτιμώμενη εξοικονόμηση» δεκάδων χιλιάδων ευρώ. Ο οδηγός,
// ο σύμβουλος, η αγορά και ο βοηθός έλεγαν ακόμη ότι το πρόγραμμα «μειώνει
// δραστικά το κόστος». Κάθε οθόνη κρατούσε τη δική της εκδοχή του
// προγράμματος και καμία δεν ρωτούσε το ημερολόγιο.
//
// Οι δύο προθεσμίες ζουν στο `SPITI_MOU`· η κρίση στο `programStatus`. Κάθε
// οθόνη που αναφέρει όφελος του προγράμματος ρωτά μία από τις τρεις
// συναρτήσεις παρακάτω. Το `scripts/guard-spiti-closed.mjs` το επιβάλλει.

/** Η κατάσταση του προγράμματος τη δεδομένη μέρα («ΕΕΕΕ-ΜΜ-ΗΗ», ώρα Αθήνας). */
export function spitiMouStatus(today: string): ProgramStatus {
  // Μέρα που δεν διαβάζεται κρίνεται ως η πιο πρόσφατη δυνατή: ένα άκυρο
  // όρισμα δεν επιτρέπεται να ξανανοίξει κλειστό πρόγραμμα.
  const day = parseProgramDate(today) ?? new Date(8.64e15)
  return programStatus(
    { applicationDeadline: SPITI_MOU.applicationDeadline, deadline: SPITI_MOU.contractDeadline }, day)
}

/** Δέχεται νέες αιτήσεις σήμερα; Το μόνο ερώτημα που χρειάζεται μια οθόνη για να δείξει όφελος. */
export const spitiMouOpen = (today: string): boolean => spitiMouStatus(today).acceptsApplications

/**
 * Η γραμμή που λένε όλες οι οθόνες όταν το πρόγραμμα δεν δέχεται αιτήσεις.
 * Κενή όσο δέχεται: τότε η οθόνη γράφει ό,τι έγραφε.
 */
export function spitiMouClosedLine(today: string): string {
  const s = spitiMouStatus(today)
  if (s.acceptsApplications) return ''
  const apply = programDateLabel(SPITI_MOU.applicationDeadline)
  const sign = programDateLabel(SPITI_MOU.contractDeadline)
  return s.state === 'applications-closed'
    // «ΚΛΕΙΣΤΟ ΑΠΟ 31/05» ΕΛΕΓΕ ΟΤΙ Η ΤΕΛΕΥΤΑΙΑ ΜΕΡΑ ΗΤΑΝ ΚΛΕΙΣΤΗ (20.10.2026),
    // ενώ ο πίνακας του οδηγού γράφει «Αιτήσεις έως 31/05/2026». Και ο
    // παρατατικός «υπέγραφαν» διαβαζόταν ως συνήθεια, όχι ως προθεσμία.
    ? `Η προθεσμία των αιτήσεων έληξε στις ${apply}. Όσοι έχουν ήδη έγκριση υπογράφουν έως ${sign}.`
    : `Η προθεσμία των αιτήσεων έληξε στις ${apply}. Όσοι είχαν έγκριση μπορούσαν να υπογράψουν έως ${sign}.`
}

/** Η ίδια γραμμή με υποκείμενο, για κείμενο όπου το όνομα δεν γράφεται ήδη από πάνω. */
export function spitiMouClosedSentence(today: string): string {
  const line = spitiMouClosedLine(today)
  return line ? `Στο «Σπίτι μου ΙΙ» ${line.charAt(0).toLowerCase()}${line.slice(1)}` : ''
}

// ═══ «ΣΠΙΤΙ ΜΟΥ ΙΙΙ»: ΜΟΝΟ ΟΣΑ ΕΧΕΙ ΠΕΙ ΕΠΙΣΗΜΑ ΦΟΡΕΑΣ ════════════════════
// Ανακοινώθηκε στην 90ή ΔΕΘ (05/09/2026). Στις 18/10/2026 δεν υπάρχει ΚΥΑ,
// οδηγός, πρόσκληση ούτε πλατφόρμα αιτήσεων. Η κάρτα του καταλόγου έγραφε ακόμη
// «παρουσίαση στη ΔΕΘ» σε μέλλοντα και όρια από φήμες του καλοκαιριού, που τα
// δημοσιεύματα του Οκτωβρίου διαψεύδουν.
//
// Εδώ ζουν ΜΟΝΟ όσα γράφει επίσημη πηγή. Τα όρια δανείου, αξίας και εισοδήματος
// που κυκλοφορούν (δηλώσεις και Τύπος) ΔΕΝ μπαίνουν πριν από επίσημο κείμενο:
// αλλιώς μια οθόνη θα έκρινε επιλεξιμότητα με όρους που δεν υπέγραψε κανείς.
// Ελέγχθηκε στις 18/10/2026 από το ευρετήριο αναζήτησης· οι σελίδες δεν
// άνοιγαν από το περιβάλλον ελέγχου (403), οπότε ξαναδιαβάζονται σε περιηγητή.
export const SPITI_MOU_3 = {
  name: 'Σπίτι μου ΙΙΙ',
  /** Ομιλία του πρωθυπουργού στην 90ή ΔΕΘ. */
  announcedOn: '2026-09-05',
  /** «ύψους 2 δισ. ευρώ» — δελτίο Τύπου της ΕΑΤ για τη ΔΕΘ. */
  budgetEur: 2_000_000_000,
  /** «με την υλοποίησή του να ξεκινά στις αρχές Ιανουαρίου 2027» — ίδιο δελτίο. Ετικέτα, όχι ημερομηνία αιτήσεων. */
  startLabel: 'αρχές Ιανουαρίου 2027',
  /** Ανώτατη ηλικία, από 50 στο ΙΙ: «Αυξάνοντας το ανώτατο όριο ηλικίας από 50 στα 55 έτη» (ανακοίνωση ΕΑΤ, hdb.gr, 10/09/2026). */
  ageMax: 55,
  channel: 'Ελληνική Αναπτυξιακή Τράπεζα',
  /** Η γενική, για «της …»: η πρόταση έγραφε «της Ελληνική Αναπτυξιακή Τράπεζα» (16/12/2026). */
  channelGen: 'Ελληνικής Αναπτυξιακής Τράπεζας',
  sources: {
    announcement: 'https://www.primeminister.gr/2026/09/06/39186',
    pressConference: 'https://www.primeminister.gr/2026/09/07/39190',
    hdb: 'https://hdb.gr/dynamiki-parousia-tis-ellinikis-anaptyxiakis-trapezas-stin-90i-deth-chrimatodotisi-ependyseis-kai-nea-ergaleia-gia-tin-pragmatiki-oikonomia/',
    measures: 'https://www.government.gov.gr/exidikefsi-ton-ikonomikon-metron-pou-anakinose-prothipourgos-stin-90i-deth/',
  },
  /** Ίδιο με το checkedAt της εγγραφής `spiti-mou-3` του lib/legal/validity.ts (το κρατά η δοκιμή της): το αλλάζει ο άνθρωπος που ξαναδιαβάζει τις πηγές. */
  checkedAt: '2026-10-18',
} as const

/**
 * Η μία πρόταση που λένε όλες οι οθόνες για το ΙΙΙ όσο δεν υπάρχει επίσημο κείμενο όρων.
 *
 * ΛΕΕΙ ΚΑΙ ΠΟΤΕ ΤΟ ΕΛΕΓΞΑΜΕ (22/12/2026). Το «Δεν έχει βγει ακόμη ΚΥΑ» χωρίς
 * ημερομηνία διαβαζόταν ως δήλωση για το σήμερα, όποια μέρα κι αν το διάβαζε
 * κανείς: και η Νόα και το εργαλείο MCP το επαναλάμβαναν ως τρέχουσα αλήθεια.
 * Η ημερομηνία βγαίνει από το `SPITI_MOU_3_REPORTED.reviewedAt`, δηλαδή από τον
 * ίδιο έλεγχο που γράφει ο οδηγός.
 */
export function spitiMou3Line(): string {
  const d = programDateLabel(SPITI_MOU_3.announcedOn)
  const checked = programDateLabel(SPITI_MOU_3_REPORTED.reviewedAt)
  return `Ανακοινώθηκε στη ΔΕΘ (${d}). Αναμένεται ΚΥΑ με τους όρους: στον τελευταίο έλεγχο (${checked}) `
    + `δεν είχε δημοσιευτεί και δεν γίνονται αιτήσεις. Κατά την ανακοίνωση της ${SPITI_MOU_3.channelGen}, όχι ακόμη ΦΕΚ, ξεκινά στις ${SPITI_MOU_3.startLabel}.`
}

// ═══ «ΣΠΙΤΙ ΜΟΥ ΙΙΙ»: ΤΙ ΕΧΕΙ ΑΝΑΚΟΙΝΩΘΕΙ, ΧΩΡΙΣ ΝΑ ΕΙΝΑΙ ΟΡΟΣ ══════════════
// Χωριστή σταθερά, ΟΧΙ πεδία του SPITI_MOU_3: καμία συνάρτηση επιλεξιμότητας
// ή δόσης δεν τη διαβάζει και η δοκιμή το κρατά. Όταν βγει ΚΥΑ, φεύγει ολόκληρη
// και τα όρια μπαίνουν στο SPITI_MOU_3 από το ΦΕΚ.
//
// ΜΟΝΟ ΑΠΟ ΕΠΙΣΗΜΗ ΑΝΑΚΟΙΝΩΣΗ (έλεγχος 10/12/2026, απόφαση ιδιοκτήτη). Ως τις
// 10/12/2026 έμεναν εδώ και αριθμοί από το newmoney.gr (εισόδημα άγαμου και
// μονογονεϊκής, χρηματοδότηση έως 90%, κατανομή του προϋπολογισμού, 10 τ.μ. ανά
// παιδί) και ο αριθμός ωφελούμενων από δήλωση που δεν άνοιξε από εδώ: έφυγαν,
// γιατί δεν έχουν ούτε ΦΕΚ ούτε επίσημη ανακοίνωση που να διαβάστηκε. Μένουν
// μόνο όσα λέει ο αναπληρωτής υπουργός στην ανακοίνωση της ΕΑΤ (hdb.gr,
// 10/09/2026): «το μέγιστο ποσό δανείου από 190.000 ευρώ σε 230.000 ευρώ, την
// εμπορική αξία του επιλέξιμου ακινήτου από 250.000 ευρώ σε 300.000 ευρώ, το
// όριο των τετραγωνικών για πολύτεκνες οικογένειες, το εισοδηματικό όριο στις
// 35.000 για κάθε ζευγάρι συν 7.000 ευρώ για κάθε παιδί». Στις 10/12/2026 δεν
// βρέθηκε ΚΥΑ ούτε νεότερη ανακοίνωση στα minfin.gov.gr, hdb.gr και stegasi.gov.gr.
// 17/12/2026: το hdb.gr (δελτία Τύπου, τρέχοντα προγράμματα, τρέχουσες
// προκηρύξεις) δεν έχει σελίδα ΙΙΙ ούτε πρόσκληση προς τράπεζες· το
// stegasi.gov.gr δείχνει μόνο Ι, ΙΙ και «Αναβαθμίζω». Η ανακοίνωση της ΕΑΤ
// ξαναδιαβάστηκε: ίδια όρια. Τα et.gr, minfin.gov.gr και minscfa.gov.gr δεν
// άνοιγαν από το περιβάλλον ελέγχου.
// 22/12/2026 (αίτημα ιδιοκτήτη «έχουμε ΚΥΑ για Σπίτι μου 3»): ΕΡΓΑΛΕΙΟ, όχι
// άνθρωπος. Η αρχική του hdb.gr ανοίγει και δεν έχει σύνδεσμο για ΙΙΙ (μόνο για
// Ι, ΙΙ και «Αναβαθμίζω»)· το stegasi.gov.gr δεν αναφέρει ΙΙΙ. Στην αναζήτηση
// βρέθηκαν μόνο δημοσιεύματα (έναρξη «Δεκέμβριο» ή «αρχές Ιανουαρίου», ηλικία
// έως 55, ακίνητο έως 300.000€, δάνειο έως 230.000€), καμία ΚΥΑ με αριθμό
// ούτε ΦΕΚ Β΄. Το minscfa.gov.gr δεν ανοίγει από το περιβάλλον ελέγχου. Αριθμός
// ΚΥΑ δεν γράφεται πουθενά πριν διαβαστεί το ΦΕΚ.
export const SPITI_MOU_3_REPORTED = {
  /** Η ημερομηνία της ανακοίνωσης. */
  asOf: '2026-09-10',
  /** Ο τελευταίος έλεγχος για ΚΥΑ ή νεότερη ανακοίνωση. */
  reviewedAt: '2026-12-22',
  source: {
    label: 'ανακοίνωση της ΕΑΤ, 10/09/2026',
    url: 'https://hdb.gr/dynamiki-parousia-tis-ellinikis-anaptyxiakis-trapezas-stin-90i-deth-chrimatodotisi-ependyseis-kai-nea-ergaleia-gia-tin-pragmatiki-oikonomia/',
  },
  maxAmount: 230_000,
  maxPropertyValue: 300_000,
  incomeMarriedBase: 35_000,
  incomePerChild: 7_000,
} as const

/** Οι γραμμές του πλαισίου «ανακοίνωση, όχι ακόμη ΦΕΚ». */
export function spitiMou3ReportedLines(): string[] {
  const r = SPITI_MOU_3_REPORTED
  return [
    `Δάνειο έως ${feWhole(r.maxAmount)} για κατοικία εμπορικής αξίας έως ${feWhole(r.maxPropertyValue)}.`,
    `Εισόδημα έως ${feWhole(r.incomeMarriedBase)} για ζευγάρι, συν ${feWhole(r.incomePerChild)} για κάθε παιδί.`,
    'Μεγαλύτερο όριο τετραγωνικών για πολύτεκνες οικογένειες· ο αριθμός δεν έχει ανακοινωθεί.',
  ]
}

/** Η μία πρόταση που λέει από πού έρχονται τα παραπάνω και τι δεν είναι. */
export function spitiMou3ReportedCaveat(): string {
  return `Ανακοίνωση, όχι ακόμη ΦΕΚ (${SPITI_MOU_3_REPORTED.source.label}). `
    + 'Δεν είναι όροι του προγράμματος: θα ισχύσουν μόνο όπως γραφτούν στην ΚΥΑ.'
}

// ═══ «ΣΠΙΤΙ ΜΟΥ ΙΙΙ»: Η ΕΚΔΗΛΩΣΗ ΕΝΔΙΑΦΕΡΟΝΤΟΣ ΣΤΙΣ ΤΡΑΠΕΖΕΣ ═══════════════
// Πριν από την ΚΥΑ, οι τράπεζες δέχονται ήδη μη δεσμευτική εκδήλωση
// ενδιαφέροντος στις σελίδες τους. Εδώ ζουν ΜΟΝΟ οι σελίδες και η πρόταση, ΟΧΙ
// οι αριθμοί τους (ποσοστό χρηματοδότησης, ηλικία, εισόδημα): είναι της
// τράπεζας, όχι ΦΕΚ ή ανακοίνωση της ΕΑΤ.
//
// Η ΔΙΑΤΥΠΩΣΗ (17/12/2026, ανάθεση ιδιοκτήτη). Η πρόταση λέει μόνο όσα γράφουν
// ΚΑΙ οι τρεις σελίδες, όπως φαίνονται στο ευρετήριο αναζήτησης: η φόρμα δεν
// είναι αίτηση δανείου ούτε προέγκριση και ένας εκπρόσωπος της τράπεζας
// επικοινωνεί για τα επόμενα βήματα. Η Πειραιώς γράφει επιπλέον ότι δεν είναι
// δέσμευση της τράπεζας για χρηματοδότηση, η Εθνική ότι δεν δεσμεύει τον
// χρήστη: το «δεν δεσμεύει κανέναν» της 16/12/2026 ένωνε δύο διαφορετικές
// δηλώσεις και έφυγε. Οι σελίδες δεν άνοιγαν από το περιβάλλον ελέγχου (το
// δίκτυο της συνεδρίας μπλοκάρει piraeusbank.gr, eurobank.gr, nbg.gr), οπότε
// ξαναδιαβάζονται σε περιηγητή.
export const SPITI_MOU_3_INTEREST = {
  checkedAt: '2026-12-17',
  banks: [
    { name: 'Τράπεζα Πειραιώς', short: 'Πειραιώς', nameGen: 'Τράπεζας Πειραιώς', nameEn: 'Piraeus Bank', url: 'https://www.piraeusbank.gr/el/idiwtes/proionta-upiresies/stegastika-daneia/campaign-pages-mortgages/ekdilosi-endiaferontos-spiti-mou-3' },
    { name: 'Eurobank', short: 'Eurobank', nameGen: 'Eurobank', nameEn: 'Eurobank', url: 'https://www.eurobank.gr/el/retail/proionta-upiresies/proionta/daneia/stegastika/enimerosi-programma-spiti-mou-3' },
    { name: 'Εθνική Τράπεζα', short: 'Εθνική', nameGen: 'Εθνικής Τράπεζας', nameEn: 'National Bank of Greece', url: 'https://www.nbg.gr/el/idiwtes/daneia/stegastika-daneia/to-spiti-mou-iii-erxetai' },
  ],
} as const

/** «η Α, η Β και η Γ» από τη λίστα των τραπεζών. */
function banksList(): string {
  const names = SPITI_MOU_3_INTEREST.banks.map(b => `η ${b.short}`)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} και ${names[names.length - 1]}` : names[0]
}

/** Η μία πρόταση για την εκδήλωση ενδιαφέροντος, ίδια στον οδηγό και στο πάνελ. */
export function spitiMou3InterestLine(): string {
  const list = banksList()
  return `${list.charAt(0).toUpperCase()}${list.slice(1)} δέχονται ήδη εκδήλωση ενδιαφέροντος στις σελίδες τους. `
    + 'Όπως γράφουν οι ίδιες, δεν είναι αίτηση δανείου ούτε προέγκριση· ένας εκπρόσωπος της τράπεζας επικοινωνεί για τα επόμενα βήματα.'
}

// ═══ «ΣΠΙΤΙ ΜΟΥ ΙΙ»: ΠΩΣ ΕΚΛΕΙΣΕ ═══════════════════════════════════════════
// Κοινή ανακοίνωση των υπουργείων Εθνικής Οικονομίας και Οικονομικών και
// Κοινωνικής Συνοχής και Οικογένειας, στην ΕΑΤ (03/09/2026): «Εγκρίθηκαν
// 15.097 δάνεια», «Υπογράφηκαν 14.114 δανειακές συμβάσεις, ύψους 1,54 δισ.
// ευρώ». Η φάση των συμβάσεων έκλεισε στις 31/08/2026. Ελέγχθηκε 17/12/2026.
export const SPITI_MOU_2_OUTCOME = {
  asOf: '2026-08-31',
  approvals: 15_097,
  contracts: 14_114,
  contractsEur: 1_540_000_000,
  source: {
    label: 'ανακοίνωση των υπουργείων στην ΕΑΤ, 03/09/2026',
    labelEn: 'ministries’ announcement at the HDB, 3 September 2026',
    url: 'https://hdb.gr/epitychis-i-oloklirosi-tou-spiti-mou-ii-pano-apo-14-100-sybolites-mas-vrikan-stegi/',
  },
  checkedAt: '2026-12-17',
} as const

// Τοκοχρεολύσιο: σταθερή μηνιαία δόση (annuity).
/**
 * Η ΜΗΝΙΑΙΑ ΔΟΣΗ ΓΡΑΦΟΤΑΝ ΤΡΕΙΣ ΦΟΡΕΣ, ΜΕ ΤΡΙΑ ΟΝΟΜΑΤΑ.
 *
 *   lib/loans/progress.ts        `monthlyPayment`   με φύλαξη NaN και στρογγυλά
 *                                                   στους μήνες
 *   lib/loans/recommend.ts       `annuityMonthly`   χωρίς φύλαξη
 *   components/TabLoanData.tsx   `calcMonthly`      χωρίς φύλαξη
 *
 * Ιδια πράξη, τρία σημεία που μπορούν να αποκλίνουν· και μία οθόνη που τα
 * δείχνει ΟΛΑ μαζί: ο υπολογιστής με το ένα, η σύσταση με το άλλο. Μένει η πιο
 * αυστηρή, η μόνη που δεν αφήνει NaN να περάσει· το όνομα εδώ γίνεται συνώνυμο
 * ώστε να μη χρειαστεί να αλλάξουν οι δεκάδες κλήσεις.
 */
export { monthlyPayment as annuityMonthly } from './progress'
import { monthlyPayment as annuityMonthly } from './progress'

export function totalInterest(principal: number, annualRatePct: number, years: number): number {
  const m = annuityMonthly(principal, annualRatePct, years)
  return Math.max(0, m * years * 12 - principal)
}

// Τόκοι που πληρώνονται σε ΕΝΑ έτος του δανείου (για την κατάσταση αποτελεσμάτων
// επιχείρησης — οι τόκοι εκπίπτουν, το κεφάλαιο όχι). yearIndex 1 = 1ο έτος.
// Χρησιμοποιεί κανονική τοκοχρεολυτική απόσβεση (declining balance).
export function interestForYear(principal: number, annualRatePct: number, years: number, yearIndex: number): number {
  if (principal <= 0 || years <= 0 || yearIndex < 1 || yearIndex > years) return 0
  const m = annuityMonthly(principal, annualRatePct, years)
  const r = annualRatePct / 100 / 12
  let balance = principal
  let interestSum = 0
  const startMonth = (yearIndex - 1) * 12 + 1
  const endMonth = yearIndex * 12
  for (let month = 1; month <= years * 12 && balance > 0; month++) {
    const interest = r === 0 ? 0 : balance * r
    const principalPaid = Math.min(balance, m - interest)
    if (month >= startMonth && month <= endMonth) interestSum += interest
    balance -= principalPaid
  }
  return roundHalfUp(interestSum, 2)
}

// Το εισοδηματικό όριο «Σπίτι μου ΙΙ» για τη δεδομένη οικογενειακή κατάσταση.
export function spitiMouIncomeLimit(maritalStatus: UserLoanNeeds['maritalStatus'], children = 0): number {
  const c = Math.max(0, children)
  if (maritalStatus === 'married') return SPITI_MOU.incomeMarriedBase + c * SPITI_MOU.incomePerChild
  if (maritalStatus === 'single_parent') return SPITI_MOU.incomeSingleParentBase + Math.max(0, c - 1) * SPITI_MOU.incomePerChild
  return SPITI_MOU.incomeSingle
}

// Επιλεξιμότητα «Σπίτι μου ΙΙ» με βάση τις καταχωρήσεις. Ελέγχει μόνο ό,τι ξέρουμε,
// δεν «κόβει» για στοιχεία που λείπουν (τα σημειώνει ως προς επιβεβαίωση).
/**
 * ΤΟ ΠΡΟΓΡΑΜΜΑ ΕΚΛΕΙΣΕ ΚΑΙ Η ΚΑΤΑΤΑΞΗ ΣΥΝΕΧΙΖΕ ΝΑ ΤΟ ΜΕΤΡΑΕΙ.
 *
 * Η συνάρτηση έλεγχε ηλικία, αξία, εμβαδόν, έτος, διάρκεια, εισόδημα — ποτέ
 * ΗΜΕΡΟΜΗΝΙΑ. Και οι δύο προθεσμίες κάθονταν πενήντα γραμμές πιο πάνω, η μία
 * με σχόλιο «(έχει παρέλθει)» γραμμένο με το χέρι. Αποτέλεσμα: στις 13/08/2026,
 * δέκα εβδομάδες μετά το κλείσιμο των αιτήσεων, η κατάταξη μοίραζε στα δύο το
 * έντοκο κεφάλαιο και τύπωνε «50% άτοκο» σε δάνειο που κανείς δεν μπορεί πια να
 * πάρει. Σε 190.000€ για 30 έτη με 3,5%: δόση 690,48€ αντί για 853,18€ και
 * μια τράπεζα ανέβαινε πρώτη σε κέρδος 58.573€ που δεν υπάρχει.
 *
 * Η μέρα ΔΙΝΕΤΑΙ, δεν διαβάζεται από το ρολόι: ίδια είσοδος, ίδια έξοδος και τα
 * tests δεν αλλάζουν απάντηση στις 31 Αυγούστου. Είναι υποχρεωτική παράμετρος
 * επίτηδες — μια προαιρετική που όταν λείπει επιτρέπει τα πάντα είναι ακριβώς
 * το σχήμα του σφάλματος που διορθώνεται εδώ.
 *
 * @param today Η σημερινή μέρα σε μορφή ΕΕΕΕ-ΜΜ-ΗΗ.
 */
export function spitiMouEligibility(n: UserLoanNeeds, today: string): SpitiMouResult {
  const reasons: string[] = []
  let eligible = true

  const status = spitiMouStatus(today)
  if (!status.acceptsApplications) {
    eligible = false
    reasons.push(
      status.state === 'closed'
        ? 'Ο κύκλος του «Σπίτι μου ΙΙ» έχει κλείσει. Νέος κύκλος ανακοινώνεται από τον φορέα του προγράμματος.'
        : 'Οι αιτήσεις υπαγωγής έκλεισαν. Η προθεσμία σύναψης σύμβασης αφορά μόνο όσους έχουν ήδη έγκριση.',
    )
  }

  if (n.age != null) {
    if (n.age < SPITI_MOU.ageMin || n.age > SPITI_MOU.ageMax) {
      eligible = false
      reasons.push(`Ηλικία ${n.age} εκτός ορίου ${SPITI_MOU.ageMin}-${SPITI_MOU.ageMax}`)
    } else reasons.push(`Ηλικία ${n.age} εντός ορίου`)
  } else reasons.push('Ηλικία: προς επιβεβαίωση (25-50)')

  if (n.firstHome === false) { eligible = false; reasons.push('Απαιτείται πρώτη και κύρια κατοικία') }

  if (n.propertyValue > SPITI_MOU.maxPropertyValue) {
    eligible = false
    reasons.push(`Αξία ${fe(n.propertyValue)} > όριο ${fe(SPITI_MOU.maxPropertyValue)}`)
  }
  if (n.amount > SPITI_MOU.maxAmount) {
    eligible = false
    reasons.push(`Ποσό ${fe(n.amount)} > όριο ${fe(SPITI_MOU.maxAmount)}`)
  }
  if (n.propertySqm != null && n.propertySqm > SPITI_MOU.maxSqm) {
    eligible = false
    reasons.push(`Εμβαδόν ${fn(n.propertySqm)} τ.μ. > όριο ${fn(SPITI_MOU.maxSqm)} τ.μ.`)
  }
  if (n.propertyYearBuilt != null && n.propertyYearBuilt > SPITI_MOU.maxYearBuilt) {
    eligible = false
    reasons.push(`Έτος κατασκευής ${n.propertyYearBuilt} > ${SPITI_MOU.maxYearBuilt}`)
  }
  if (n.years != null && n.years > SPITI_MOU.maxYears) {
    eligible = false
    reasons.push(`Διάρκεια ${n.years} έτη > όριο ${SPITI_MOU.maxYears} έτη`)
  }
  if (n.income != null) {
    const limit = spitiMouIncomeLimit(n.maritalStatus, n.children)
    if (n.income > limit) { eligible = false; reasons.push(`Εισόδημα ${fe(n.income)} > ενδεικτικό όριο ${fe(limit)}`) }
    else if (n.income < SPITI_MOU.incomeMin) { eligible = false; reasons.push(`Εισόδημα ${fe(n.income)} < ελάχιστο ${fe(SPITI_MOU.incomeMin)}`) }
    else reasons.push(`Εισόδημα εντός ορίου (${fe(SPITI_MOU.incomeMin)} ως ${fe(limit)})`)
  } else reasons.push('Εισόδημα: προς επιβεβαίωση')

  // Το άτοκο σκέλος είναι 50% για ΟΛΟΥΣ. Οι τρίτεκνοι/πολύτεκνοι λαμβάνουν επιπλέον
  // επιδότηση 50% στο επιτόκιο του τραπεζικού σκέλους (ΟΧΙ μεγαλύτερο άτοκο κεφάλαιο).
  const interestFreeShare = SPITI_MOU_FUNDING.interestFreeShare
  const rateSubsidyShare = (n.children ?? 0) >= SPITI_MOU_FUNDING.largeFamilyChildren ? SPITI_MOU_FUNDING.largeFamilyRateCut : 0
  return { eligible, interestFreeShare, rateSubsidyShare, reasons }
}

// Πραγματική μηνιαία δόση/τόκοι με «Σπίτι μου ΙΙ»: το άτοκο σκέλος έχει επιτόκιο 0%,
// το έντοκο σκέλος επιτόκιο τράπεζας. Ίδια διάρκεια στα δύο σκέλη.
export function spitiMouPayment(amount: number, bankRatePct: number, years: number, interestFreeShare: number, rateSubsidyShare = 0) {
  const freePart = amount * interestFreeShare
  const bankPart = amount - freePart
  // Τρίτεκνοι/πολύτεκνοι: 50% επιδότηση στο επιτόκιο του τραπεζικού σκέλους.
  const bankRate = bankRatePct * (1 - Math.max(0, Math.min(1, rateSubsidyShare)))
  const monthly = annuityMonthly(freePart, 0, years) + annuityMonthly(bankPart, bankRate, years)
  const interest = totalInterest(bankPart, bankRate, years)
  const blendedRatePct = amount > 0 ? (bankRate * bankPart) / amount : 0
  return { monthly, interest, blendedRatePct }
}

/**
 * Η εκτίμηση «Σπίτι μου ΙΙ» του υπολογιστή, ή `null` όταν δεν υπάρχει όφελος να δειχτεί.
 *
 * Ο υπολογιστής έγραφε μόνος του `LA*0.5` με 0% και `LA*0.5` με το επιτόκιο
 * της τράπεζας, με φίλτρο τέσσερα κριτήρια και ΚΑΜΙΑ ημερομηνία. Τώρα ρωτά
 * την ίδια μηχανή με τη σύσταση: την `spitiMouEligibility`, που ελέγχει και
 * τις δύο προθεσμίες. Όσο το πρόγραμμα δεν δέχεται αιτήσεις, δεν βγαίνει
 * ούτε δόση ούτε επιτόκιο ούτε εξοικονόμηση.
 */
export function spitiMouEstimate(
  i: { amount: number; propertyValue: number; years: number; bankRatePct: number
       firstHome: boolean; newBuild?: boolean; commercial?: boolean },
  today: string,
): { monthly: number; interest: number; blendedRatePct: number } | null {
  if (!i.firstHome || i.newBuild || i.commercial) return null
  const elig = spitiMouEligibility(
    { amount: i.amount, propertyValue: i.propertyValue, years: i.years, purpose: 'first_home', firstHome: true },
    today)
  if (!elig.eligible) return null
  return spitiMouPayment(i.amount, i.bankRatePct, i.years, elig.interestFreeShare, elig.rateSubsidyShare)
}

// Κεντρική σύσταση: κατατάσσει τις τράπεζες κατά ΣΥΝΟΛΙΚΟ κόστος (όχι μόνο επιτόκιο).
export function rankLoans(needs: UserLoanNeeds, banks: BankInput[], euribor3m: number, today: string): LoanRanking[] {
  const pref = needs.ratePreference ?? 'fixed'
  const ltv = needs.propertyValue > 0 ? (needs.amount / needs.propertyValue) * 100 : 0
  const green = !!needs.energyClass && /^a/i.test(needs.energyClass.trim())
  const spiti = spitiMouEligibility(needs, today)

  const rows: LoanRanking[] = banks.map(bank => {
    const blockers: string[] = []
    if (needs.amount > bank.max_amount) blockers.push(`Ποσό > όριο τράπεζας ${fe(bank.max_amount)}`)
    if (needs.amount < bank.min_amount) blockers.push(`Ποσό < ελάχιστο ${fe(bank.min_amount)}`)
    if (ltv > bank.max_ltv) blockers.push(`LTV ${fp(ltv)} > μέγιστο ${fpRate(bank.max_ltv)}`)
    if (needs.years > bank.max_years) blockers.push(`Διάρκεια > ${bank.max_years} έτη`)

    const greenDisc = green ? (bank.green_discount ?? 0) : 0
    const fixed = Math.max(0, fixedRateForTerm(bank, needs.years) - greenDisc)
    const variable = Math.max(0, euribor3m + bank.variable_spread_min - greenDisc)
    const nominal = pref === 'variable' ? variable : pref === 'mixed' ? (fixed + variable) / 2 : fixed
    const rateType: RateType = pref

    const useSpiti = !!bank.spiti_mou && spiti.eligible &&
      needs.purpose === 'first_home'

    let monthlyPayment: number, interest: number, effectiveRatePct: number
    if (useSpiti) {
      const s = spitiMouPayment(needs.amount, nominal, needs.years, spiti.interestFreeShare, spiti.rateSubsidyShare)
      monthlyPayment = s.monthly; interest = s.interest; effectiveRatePct = s.blendedRatePct
    } else {
      monthlyPayment = annuityMonthly(needs.amount, nominal, needs.years)
      interest = totalInterest(needs.amount, nominal, needs.years)
      effectiveRatePct = nominal
    }

    const whyBits: string[] = []
    if (useSpiti) whyBits.push(`«Σπίτι μου ΙΙ» 50% άτοκο${spiti.rateSubsidyShare > 0 ? ' + επιδότηση επιτοκίου 50%' : ''}`)
    if (greenDisc > 0) whyBits.push(`πράσινη έκπτωση −${fpRate(greenDisc)}`)
    whyBits.push(`επιτόκιο ${fp(effectiveRatePct)}`)

    return {
      bankId: bank.id,
      bankName: bank.name,
      rateType,
      nominalRatePct: Number(nominal.toFixed(2)),
      effectiveRatePct: Number(effectiveRatePct.toFixed(2)),
      // ══ Η ΣΤΡΟΓΓΥΛΟΠΟΙΗΣΗ ΕΔΩ ΕΒΓΑΖΕ ΔΥΟ ΔΟΣΕΙΣ ΓΙΑ ΤΟ ΙΔΙΟ ΔΑΝΕΙΟ ═══════
      // Μετρημένο σε 120.000€ / 25 έτη / 2,40%: ο υπολογιστής έγραφε 532,32€
      // και η σύσταση 532,00€, δύο κάρτες πιο κάτω, για την ΙΔΙΑ τράπεζα και το
      // ίδιο επιτόκιο. Η στρογγυλοποίηση είναι δουλειά της μορφοποίησης, που
      // δίνει ήδη δύο δεκαδικά· εδώ ήταν απώλεια ακρίβειας που φαινόταν.
      monthlyPayment,
      totalInterest: interest,
      totalCost: needs.amount + interest,
      ltvPct: Number(ltv.toFixed(1)),
      spitiMouApplied: useSpiti,
      eligible: blockers.length === 0,
      blockers,
      why: whyBits.join(' · '),
    }
  })

  // Επιλέξιμες πρώτα, μετά κατά συνολικό κόστος (φθηνότερο πρώτο).
  return rows.sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1
    return a.totalCost - b.totalCost
  })
}
