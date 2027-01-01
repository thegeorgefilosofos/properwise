// ═══════════════════════════════════════════════════════════════════════════
// ΕΠΙΚΑΙΡΟΤΗΤΑ ΑΚΙΝΗΤΩΝ 2026 — δομημένη, με πηγές, βάση γνώσης των ΝΕΩΝ/ΙΣΧΥΟΝΤΩΝ
// κανόνων που δεν καλύπτονταν αλλού. Καθαρά δεδομένα (χωρίς I/O), δοκιμάσιμα.
// Χρησιμοποιούνται από τη Συμβουλευτική (advisory) και τον AI βοηθό (persona).
// ΟΛΑ είναι ΕΝΗΜΕΡΩΤΙΚΑ — για επίσημα συμπεράσματα παραπέμπουμε σε επαγγελματία.
// ═══════════════════════════════════════════════════════════════════════════

import type { Who } from './dossier'
import { MYAADE, GOV_SHORT_TERM } from '@/lib/tax/aade';
import { feWhole, fpRate, grDate, grDateOf } from '@/lib/core/format';
import { COMMERCIAL_RENT_CAP_2026 as RENT_CAP, COMMERCIAL_RENT_CAP_2027 as RENT_CAP_NEXT, COMMERCIAL_RENT_CAP_2027_ACT as RENT_CAP_NEXT_ACT, rentCapNewLease } from '@/lib/documents/rentCap';
import { ATHENS_STR_FREEZE as ATHENS, THESS_STR_FREEZE as THESS } from '@/lib/market/greekMarket';
import { DSTI_LIMIT } from '@/lib/loans/dstiLimit';
import { SALE_LEASE_BACK_STATUS, SALE_LEASE_BACK_HREF } from './saleLeaseBack';
import { DEBT_INSTALMENTS, SERVICER_DOCS_DAYS, SERVICER_PROPOSAL_MONTHS, SERVICER_RULES_FROM } from '@/lib/legal/enforcement/numbers';
import { FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { STR_SPECS_TEXT, STR_SPECS_LAW, STR_SPECS_FEK, STR_SPECS_FROM } from './strSpecs';
import { ANAK_NAME, ANAK_KYA, ANAK_KYA_AMEND, ANAK_KYA_AMEND2, ANAK_RATES_TEXT, ANAK_CAP_TEXT, ANAK_OTHER_TEXT, ANAK_SCOPE_TEXT, ANAK_OBLIGATION_TEXT, ANAK_STATUS_TEXT, ANAK_HREF, ANAK_CLOSED_ON } from './anakainisi2026';
import { athensToday } from '@/lib/core/time';
import {
  RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_FROM, RENO_39B_TO, RENO_39B_LAW, RENO_39B_KYA_NOTE,
} from './renovation39b';


// Η έναρξη της τραπεζικής είσπραξης και η τεκμαρτή έκπτωση, από τις σταθερές που υπολογίζουν.
const BANK_FROM = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)
const DEDUCTION = fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)
const TAXED_SHARE = fpRate((1 - PRESUMPTIVE_DEDUCTION_RATE) * 100)

// ΟΙ ΑΡΙΘΜΟΙ ΚΑΙ ΟΙ ΗΜΕΡΟΜΗΝΙΕΣ ΠΟΥ ΕΧΟΥΝ ΗΔΗ ΣΤΑΘΕΡΑ ΔΕΝ ΓΡΑΦΟΝΤΑΙ ΕΔΩ ΜΕ ΤΟ ΧΕΡΙ
// (έλεγχος δημόσιων στοιχείων 10/11/2026). Με την πρώτη παράταση θα άλλαζε η
// σταθερά και το κείμενο θα έμενε πίσω. Οι τιμές που φαίνονται δεν αλλάζουν.
const CAP_FROM = grDate(RENT_CAP_NEXT.from), CAP_TO = grDate(RENT_CAP_NEXT.to)
const CAP_YEAR = Number(RENT_CAP_NEXT.from.slice(0, 4))
// Το παράθυρο της τριετούς απαλλαγής, όπως η εγγραφή `vacant-rental-exemption` του
// μητρώου ισχύος, που δείχνει σε αυτό το αρχείο. Δεν διαβάζεται από το μητρώο, για να
// μη φτάνει όλο στον browser· η δοκιμή updates2026.facts κρατά τα δύο ίδια.
// Το τέλος του παραθύρου: υποπερ. αα΄ της παρ. 91 του άρθρου 72 ΚΦΕ, όπως την
// άλλαξε το άρθρο 13 παρ. 2 ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026), «31ης
// Δεκεμβρίου 2026» → «31ης Δεκεμβρίου 2027». Από εδώ το παίρνει και η Νόα.
export const VACANT = { validFrom: '2024-09-08', validTo: '2027-12-31' } as const
export const VACANT_WINDOW = `${grDate(VACANT.validFrom)}–${grDate(VACANT.validTo)}`
// Οι όροι της ίδιας παρ. 91, όπως διαμορφώθηκε με το άρθρο 13 παρ. 2 ν. 5355/2026
// (ΦΕΚ Α΄ 188/13.11.2026, σελ. 8905-8906): «τριάντα έξι (36) πρώτους μήνες»,
// «έως εκατόν είκοσι (120) τετραγωνικά μέτρα (τ.μ.), προσαυξανόμενο κατά είκοσι
// (20) τ.μ. για κάθε εξαρτώμενο τέκνο … άνω των δύο (2), του μισθωτή», μίσθωση
// «διάρκειας τουλάχιστον τριών (3) ετών».
export const VACANT_TERMS = { months: 36, maxSqm: 120, childSqm: 20, childrenBefore: 2, minLeaseYears: 3, vacantYears: 3 } as const
const pct = (r: number) => fpRate(r * 100)

// Οι δύο ζώνες αναστολής ΑΜΑ λήγουν όποτε λέει η σταθερά της καθεμιάς· η εγγραφή ισχύει ως την πιο αργή.
const STR_FREEZE_TO = ATHENS.to > THESS.to ? ATHENS.to : THESS.to

/** «2024–2026» από δύο ISO ημερομηνίες· χωρίς λήξη, «από 2024». */
export function yearSpan(from: string, to: string | null | undefined): string {
  const a = from.slice(0, 4)
  return to ? `${a}–${to.slice(0, 4)}` : `από ${a}`
}

export type UpdateArea =
  | 'rental_income' | 'short_term' | 'transfer' | 'loans_programs'
  | 'servicers_funds' | 'golden_visa' | 'agents' | 'enfia'

/** Σε ποιο προφίλ χρήστη έχει νόημα (για φιλτράρισμα από τη Συμβουλευτική). */
export type UpdateAudience = 'long_term' | 'short_term' | 'buyer' | 'borrower' | 'business' | 'all'

export interface RegulatoryUpdate {
  id: string
  area: UpdateArea
  audiences: UpdateAudience[]
  title: string
  /** Ουσιαστικό, ακριβές, σύντομο. Νούμερα ΕΝΔΕΙΚΤΙΚΑ όπου το λέει. */
  summary: string
  /** Ημερομηνία/έτος ισχύος. */
  effective: string
  /** Νομική βάση/πηγή σε ελεύθερο κείμενο. */
  legalBasis: string
  sourceLabel?: string
  sourceHref?: string
  severity: 'info' | 'action' | 'warning'
  /**
   * Η τελευταία ημέρα που ο κανόνας αφορά νέο κόσμο (ISO). Από την επόμενη
   * φεύγει από τα «νέα», τις εκκρεμότητες και τη λίστα των επίκαιρων. Μένει
   * μόνο ως ιστορικό με την ετικέτα του `pastLabel`. Μόνο από σταθερά.
   */
  closedOn?: string
  /** «Έκλεισε» για πρόγραμμα που σταμάτησε να δέχεται αιτήσεις· αλλιώς «Έληξε». */
  closedWord?: 'Έληξε' | 'Έκλεισε'
}

// Επίσημα deep links (επαληθευμένα, ανοίγουν σε νέα καρτέλα).
const SRC = {
  aadeRentals: MYAADE,
  shortTerm: GOV_SHORT_TERM,
  anakainizo: ANAK_HREF,
  spitiMou: 'https://stegasi.gov.gr/programs/spiti-mou-ii/',
  tte: 'https://www.bankofgreece.gr/kyria-themata/epopteia/makroprolithiki-politiki',
  goldenVisa: 'https://www.gov.gr/ipiresies/polites-kai-kathemerinoteta/polites-allon-kraton/adeia-diamones-ependute-golden-visa',
}

export const REGULATORY_UPDATES_2026: RegulatoryUpdate[] = [
  {
    id: 'rent-bank-payment',
    area: 'rental_income', audiences: ['long_term'],
    title: `Υποχρεωτική πληρωμή ενοικίων κατοικίας μέσω τράπεζας (από ${BANK_FROM})`,
    summary: `Ο ν. 5222/2025 (άρθρο 210) ζητά το ενοίκιο κατοικίας να μπαίνει σε τραπεζικό λογαριασμό του ιδιοκτήτη, δηλωμένο στην ΑΑΔΕ. Αλλιώς ο ιδιοκτήτης χάνει την τεκμαρτή έκπτωση ${DEDUCTION} και φορολογείται στο 100% του ενοικίου αντί για το ${TAXED_SHARE}. Ο ενοικιαστής χάνει κάθε κρατική ενίσχυση για αυτή τη μίσθωση. Η έναρξη μετατέθηκε στην ${BANK_FROM} (απόφαση ΑΑΔΕ Α.1187/2026, ΦΕΚ Β΄5590/17.09.2026): για τα εισοδήματα 2025 και 2026 η έκπτωση δίνεται ανεξάρτητα από τον τρόπο είσπραξης. Ετοιμάσου να ζητάς κατάθεση/IRIS και κράτα αποδεικτικά.`,
    effective: grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT), legalBasis: 'ν. 5222/2025 άρθρο 210 · Α.1187/2026',
    sourceLabel: 'Μισθώσεις ακινήτων (ΑΑΔΕ)', sourceHref: SRC.aadeRentals, severity: 'warning',
  },
  {
    id: 'commercial-rent-cap-3pct',
    area: 'rental_income', audiences: ['long_term', 'buyer', 'business'],
    title: `Πλαφόν ${fpRate(RENT_CAP_NEXT.pct)} στις εμπορικές/επαγγελματικές μισθώσεις (${CAP_YEAR})`,
    summary: `Στις υφιστάμενες εμπορικές-επαγγελματικές μισθώσεις (ΠΔ 34/1995), από ${CAP_FROM} έως ${CAP_TO} η αναπροσαρμογή του μισθώματος δεν επιτρέπεται να ξεπεράσει το ${fpRate(RENT_CAP_NEXT.pct)} επί του μισθώματος του ${CAP_YEAR - 1}, ακόμη κι αν οι αγοραίες τιμές ανέβηκαν περισσότερο. Το όριο δεν ισχύει στην κατοικία. ${rentCapNewLease(CAP_YEAR)} Εξαιρούνται εκμισθωτές που είναι ΑΕΕΑΠ, εταιρείες που ανήκουν κατά πλειοψηφία σε Οργανισμούς Εναλλακτικών Επενδύσεων (ΟΕΕ), επιχειρήσεις εμπορικού κέντρου επιφάνειας τουλάχιστον 15.000 τ.μ. και εταιρείες που ανήκουν κατά 100% στο Δημόσιο, με τις θυγατρικές τους. Το ${RENT_CAP.from.slice(0, 4)} ίσχυε το ίδιο ποσοστό, επί του μισθώματος του ${Number(RENT_CAP.from.slice(0, 4)) - 1}.`,
    effective: `${CAP_FROM}–${CAP_TO}`, legalBasis: `${RENT_CAP_NEXT_ACT.article} (${RENT_CAP_NEXT_ACT.fek}) · άρθρο 96 ν. 5007/2022`,
    sourceLabel: 'Μισθώσεις ακινήτων (ΑΑΔΕ)', sourceHref: SRC.aadeRentals, severity: 'warning',
    closedOn: RENT_CAP_NEXT.to,
  },
  {
    id: 'longterm-exemption-conditions',
    area: 'rental_income', audiences: ['long_term', 'short_term'],
    title: '3ετής απαλλαγή ενοικίου: προϋποθέσεις',
    summary: `Το ενοίκιο δεν φορολογείται για τους ${VACANT_TERMS.months} πρώτους μήνες μετά τον μήνα σύναψης της μίσθωσης, εφόσον: η κατοικία είναι έως ${VACANT_TERMS.maxSqm} τ.μ., με προσαύξηση ${VACANT_TERMS.childSqm} τ.μ. για κάθε εξαρτώμενο τέκνο του μισθωτή πέρα από το ${VACANT_TERMS.childrenBefore}ο· η μίσθωση διαρκεί τουλάχιστον ${VACANT_TERMS.minLeaseYears} έτη και συνάπτεται στο παράθυρο ${VACANT_WINDOW}· η κατοικία δηλωνόταν κενή τα ${VACANT_TERMS.vacantYears} προηγούμενα φορολογικά έτη ή διατέθηκε αποκλειστικά για βραχυχρόνια μίσθωση το αμέσως προηγούμενο φορολογικό έτος. Αν το σπίτι μείνει κενό μέσα στην τριετία, η απαλλαγή σταματά από τη χρονιά που άδειασε και τα προηγούμενα έτη δεν θίγονται. Αν διατεθεί για βραχυχρόνια μίσθωση, χάνεται από το πρώτο έτος της μίσθωσης, άρα και για όσα έτη πέρασαν. Για την ΑΑΔΕ αρκεί και μόνη η εγγραφή στο Μητρώο Ακινήτων Βραχυχρόνιας Διαμονής.`,
    effective: yearSpan(VACANT.validFrom, VACANT.validTo), legalBasis: 'παρ. 91 άρθρου 72 ΚΦΕ · ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026) άρθρο 13 παρ. 2 · Α.1062/2026 (ΦΕΚ Β΄ 1280/09.03.2026)',
    sourceLabel: 'Μισθώσεις ακινήτων (ΑΑΔΕ)', sourceHref: SRC.aadeRentals, severity: 'info',
  },
  {
    id: 'ama-red-zones',
    area: 'short_term', audiences: ['short_term', 'buyer'],
    // Η ΝΟΜΙΚΗ ΒΑΣΗ ΗΤΑΝ «πλαίσιο βραχυχρόνιας μίσθωσης», δηλαδή καμία, για τον
    // ισχυρότερο νομικό ισχυρισμό της σελίδας «Βραχυχρόνια ή μακροχρόνια». Και
    // η περίληψη έλεγε ότι το μέτρο ισχύει «και στη Θεσσαλονίκη από 1/3/2026»
    // χωρίς καμία πηγή: βγήκε, ώσπου να βρεθεί η πράξη που το ορίζει. Βρέθηκε
    // (07/10/2026), με άλλη ημερομηνία: άρθρο 111 παρ. 2Β ν. 4446/2016, όπως
    // προστέθηκε με το άρθρο 5 παρ. 2 ν. 5313/2026 (ΦΕΚ Α΄ 102/25.06.2026), για
    // την Α΄ Δημοτική Κοινότητα από 01/07/2026 έως 31/12/2026. Η λήξη και των δύο
    // ζωνών έγινε 31/12/2027 με την ΚΥΑ 216515 ΕΞ 2026 (ΦΕΚ Β΄ 7842/23.12.2026).
    title: 'Βραχυχρόνια: «κόκκινες ζώνες» ΑΜΑ και μη μεταβίβαση',
    summary: `Νέες εγγραφές στο Μητρώο Ακινήτων Βραχυχρόνιας Διαμονής αναστέλλονται στο κέντρο της Αθήνας (1ο, 2ο και 3ο Δημοτικό Διαμέρισμα) έως ${grDate(ATHENS.to)} και στην ${THESS.area} από ${grDate(THESS.from)} έως ${grDate(THESS.to)}. Στις ζώνες της αναστολής, ακίνητο που πωλείται ή δωρίζεται (μεταβίβαση εν ζωή) διαγράφεται από το Μητρώο και δεν ξαναγράφεται όσο διαρκεί ο περιορισμός (παρ. 2Γ άρθρου 111 ν. 4446/2016)· η κληρονομική διαδοχή δεν εμπίπτει σε αυτή τη διαγραφή. Η λήξη και των δύο ορίστηκε με την ${ATHENS.extension} (${ATHENS.fek}). Έλεγξε τη ζώνη πριν επενδύσεις.`,
    // Η ημερομηνία αφορά την αναστολή νέων ΑΜΑ. Η διαγραφή μετά από μεταβίβαση εν ζωή (παρ. 2Γ,
    // άρθρο 5 παρ. 2 ν. 5313/2026, ΦΕΚ Α΄ 102/25.06.2026, σελ. 4414) ισχύει μόνο στις ζώνες
    // και «για το χρονικό διάστημα που ισχύει κατά περίπτωση ο περιορισμός».
    // Διαβάζεται μετά από «ισχύς» (ShortVsLongCalculator) και «Ισχύς:» (εκκρεμότητες, εργαλεία).
    effective: `έως ${grDate(STR_FREEZE_TO)} για την αναστολή νέων ΑΜΑ`, legalBasis: `ν. 5162/2024 και ν. 5313/2026 (άρθρο 111 παρ. 2Α, 2Β και 2Γ ν. 4446/2016) · ${ATHENS.extension} (${ATHENS.fek})`,
    sourceLabel: 'Βραχυχρόνια μίσθωση (gov.gr)', sourceHref: SRC.shortTerm, severity: 'warning',
  },
  {
    id: 'str-technical-specs',
    area: 'short_term', audiences: ['short_term'],
    title: 'Βραχυχρόνια: προδιαγραφές καταλληλότητας και πρόστιμα',
    // Ο κατάλογος έρχεται από το lib/accounting/strSpecs.ts, το ίδιο με το
    // πρότυπο εκκρεμοτήτων: εδώ έλειπαν οι χώροι κύριας χρήσης.
    summary: `Από ${STR_SPECS_FROM} τα ακίνητα βραχυχρόνιας πρέπει να πληρούν προδιαγραφές: ${STR_SPECS_TEXT}. Μη εγγραφή/μη ανάρτηση ΑΜΑ επισύρει πρόστιμο 50% των ακαθάριστων εσόδων της χρονιάς, τουλάχιστον 5.000€ (διπλάσιο σε υποτροπή εντός έτους), ενώ το πρόστιμο για παράβαση των προδιαγραφών ξεκινά από 5.000€.`,
    effective: STR_SPECS_FROM, legalBasis: `${STR_SPECS_LAW} (${STR_SPECS_FEK}), προδιαγραφές και πρόστιμό τους · άρθρο 111 παρ. 5 ν. 4446/2016, πρόστιμο ΑΜΑ`,
    sourceLabel: 'Βραχυχρόνια μίσθωση (gov.gr)', sourceHref: SRC.shortTerm, severity: 'action',
  },
  {
    id: 'renovation-39b',
    area: 'rental_income', audiences: ['long_term', 'short_term', 'buyer'],
    // ΕΔΩ ΖΟΥΣΕ Ο ΚΑΝΟΝΑΣ ΤΟΥ 2020 ΚΑΙ ΜΙΛΟΥΣΕ ΜΕ ΤΗ ΦΩΝΗ ΤΗΣ ΝΟΑΣ. Η εγγραφή
    // λεγόταν `renovation-40-limits` και έλεγε «40% της δαπάνης, μέγιστο 6.400€»:
    // ο κανόνας του αρχικού άρθρου 39Β, για δαπάνες 2020 έως 2022. Από 1.1.2024
    // ισχύει το άρθρο 39Β όπως αντικαταστάθηκε με τον ν. 5073/2023: η μείωση
    // ισούται με τη δαπάνη, έως 16.000€ για όλα τα έτη, σε πέντε ισόποσες δόσεις.
    // Το παράθυρο έως 31.12.2026 το δίνει η ΚΥΑ Α.1153/2025 (ΦΕΚ Β΄ 5933/
    // 05.11.2025). Τα ποσά έρχονται από το lib/accounting/renovation39b.ts.
    title: `Έκπτωση φόρου ανακαίνισης: έως ${feWhole(RENO_39B_CAP)} σε ${RENO_39B_YEARS} έτη`,
    summary: `Το ${RENO_39B_LAW}, μειώνει τον φόρο κατά ποσό ίσο με την επιλέξιμη δαπάνη ενεργειακής, λειτουργικής ή αισθητικής αναβάθμισης κτιρίου, έως ${feWhole(RENO_39B_CAP)} συνολικά για όλα τα έτη. Η μείωση μοιράζεται ισόποσα σε ${RENO_39B_YEARS} έτη, δηλαδή το πολύ ${feWhole(RENO_39B_PER_YEAR)} τον χρόνο· σε κανένα έτος δεν ξεπερνά τον φόρο του. Ισχύει για δαπάνες από ${RENO_39B_FROM} έως ${RENO_39B_TO}. ${RENO_39B_KYA_NOTE} Απαιτείται ηλεκτρονική πληρωμή, παραστατικά στο ΑΦΜ του ιδιοκτήτη και πάροχος με φορολογική κατοικία ή μόνιμη εγκατάσταση στην Ελλάδα. Τα υλικά μετρούν έως το 1/3 της αξίας των υπηρεσιών και η ίδια δαπάνη δεν εκπίπτει και ως επιχειρηματική.`,
    effective: `${RENO_39B_FROM} έως ${RENO_39B_TO}`, legalBasis: 'άρθρο 39Β ν. 4172/2013 (ν. 5073/2023) · άρθρο 18 ν. 5355/2026 · ΚΥΑ Α.1197/2024 και Α.1153/2025',
    sourceLabel: 'Μισθώσεις ακινήτων (ΑΑΔΕ)', sourceHref: SRC.aadeRentals, severity: 'info',
  },
  {
    id: 'anakainizo-2026',
    area: 'loans_programs', audiences: ['long_term', 'buyer'],
    // Τα ποσοστά, τα όρια και οι ημερομηνίες: lib/accounting/anakainisi2026.ts.
    title: `Ανακαινίζω 2026: η δράση ${ANAK_NAME}`,
    summary: `Επιχορήγηση ανακαίνισης ${ANAK_RATES_TEXT}. Η επιχορήγηση φτάνει ${ANAK_CAP_TEXT}, ${ANAK_OTHER_TEXT}. Καλύπτει ${ANAK_SCOPE_TEXT}. ${ANAK_OBLIGATION_TEXT}. ${ANAK_STATUS_TEXT}.`,
    effective: '2026', legalBasis: `${ANAK_KYA} · ${ANAK_KYA_AMEND} · ${ANAK_KYA_AMEND2}`,
    sourceLabel: 'Ανακαίνιση Κατοικίας (ΤΕΕ)', sourceHref: SRC.anakainizo, severity: 'info',
    // Η βεβαίωση επιλεξιμότητας έκλεισε 30/09/2026: για νέο κόσμο δεν είναι πια
    // επικαιρότητα. Όποιος έχει βεβαίωση το βρίσκει στο ιστορικό της κάρτας.
    closedOn: ANAK_CLOSED_ON, closedWord: 'Έκλεισε',
  },
  {
    id: 'dsti-ltv-limits',
    area: 'loans_programs', audiences: ['borrower', 'buyer'],
    title: 'Δεσμευτικά όρια δανεισμού Τράπεζας Ελλάδος',
    summary: `Από 01/01/2025 ισχύουν μακροπροληπτικά όρια: δείκτης δόσης προς εισόδημα (DSTI) έως ${pct(DSTI_LIMIT.firstTimeBuyer)} για όσους δεν έχουν πάρει ποτέ στεγαστικό και ${pct(DSTI_LIMIT.other)} για όσους έχουν· δείκτης δανείου προς αξία (LTV) έως 90% και 80% αντίστοιχα (με περιορισμένη ανοχή υπέρβασης ανά τρίμηνο). Αντικαθιστούν την παλιά «εμπειρική» πρακτική 35–40%.`,
    effective: '01/01/2025', legalBasis: 'ΠΕΕ 227/1/08.03.2024 της Τράπεζας της Ελλάδος (ΦΕΚ Β΄ 1716/15.03.2024)',
    sourceLabel: 'Μακροπροληπτική πολιτική (ΤτΕ)', sourceHref: SRC.tte, severity: 'info',
  },
  {
    id: 'servicers-5072',
    area: 'servicers_funds', audiences: ['borrower', 'all'],
    // «νέο πλαίσιο» για νόμο του 2023, στη λίστα του 2026 (έλεγχος 06/12/2026).
    title: 'Servicers και funds: το πλαίσιο του ν. 5072/2023',
    summary: 'Ο ν. 5072/2023 (ενσωμάτωση Οδηγίας ΕΕ 2021/2167) καθιέρωσε νέο πλαίσιο «διαχειριστών & αγοραστών πιστώσεων» με ενισχυμένη προστασία δανειοληπτών: υποχρεώσεις διαφάνειας/ενημέρωσης, Κώδικας Δεοντολογίας, δικαίωμα καταγγελίας στην ΤτΕ και προθεσμίες πριν τον πλειστηριασμό. Αν οφειλή σου πέρασε σε servicer, μπορείς συχνά να διαπραγματευτείς ρύθμιση και να ζητήσεις απόδειξη νομιμοποίησης της αλυσίδας μεταβίβασης.',
    effective: '2023+ (ισχύον 2026)', legalBasis: 'ν. 5072/2023 (αντικατέστησε τον ν. 4354/2015)',
    severity: 'info',
  },
  {
    // ν. 5354/2026 (ΦΕΚ Α' 184/09.11.2026). Αριθμοί από το lib/legal/enforcement/numbers.ts,
    // επαληθευμένοι σε δύο πηγές (ΦΕΚ και taxheaven): κανόνες sv-37a, sv-182,
    // ds-120-aade και ds-120-efka του lib/legal/enforcement/rules.ts.
    id: 'servicers-5354-2026',
    area: 'servicers_funds', audiences: ['borrower', 'all'],
    title: `Servicers και ${DEBT_INSTALMENTS.count} δόσεις: ν. 5354/2026`,
    summary: `Από ${grDate(SERVICER_RULES_FROM)} ο servicer, αν του το ζητήσεις, πρέπει να σου δώσει χωρίς χρέωση τις συμβάσεις, το ιστορικό καταβολών, τον τρόπο υπολογισμού του επιτοκίου και αναλυτική κατάσταση της οφειλής μέσα σε ${SERVICER_DOCS_DAYS}\u00a0ημέρες· αλλιώς η απαίτηση δεν παράγει τόκους ώσπου να δοθούν τα στοιχεία (άρθρο 37Α ν. 5072/2023). Η γραπτή πρόταση ρύθμισης οφείλεται τουλάχιστον ${SERVICER_PROPOSAL_MONTHS}\u00a0μήνες πριν από πλειστηριασμό που επισπεύδεται για πρώτη φορά, όχι πριν από κάθε πλειστηριασμό (άρθρο 182 ν. 5193/2025). Η ρύθμιση των ${DEBT_INSTALMENTS.was} δόσεων σε ΑΑΔΕ και e-ΕΦΚΑ έγινε έως ${DEBT_INSTALMENTS.count} δόσεις, με αιτήσεις έως ${grDate(DEBT_INSTALMENTS.applyBy)} και τους όρους του νόμου. Αφορά νομικά θέματα, παρέπεμψε σε δικηγόρο.`,
    effective: grDate(SERVICER_RULES_FROM), legalBasis: "ν. 5354/2026 (ΦΕΚ Α' 184/09.11.2026) άρθρα 13, 17, 35 και 36",
    sourceLabel: 'ΦΕΚ του ν. 5354/2026 (kodiko.gr)', sourceHref: 'https://www.kodiko.gr/nomothesia/document/1363462/nomos-5354-2026',
    severity: 'action',
  },
  {
    id: 'sale-lease-back',
    area: 'servicers_funds', audiences: ['borrower'],
    // ΤΟ ΚΕΙΜΕΝΟ ΛΕΕΙ ΜΟΝΟ Ο,ΤΙ ΛΕΕΙ Η ΠΗΓΗ (έλεγχος 10/11/2026). Έγραφε «Έναρξη
    // λειτουργίας φθινόπωρο 2026» σαν γεγονός, με «~12 έτη» και «~15.000
    // νοικοκυριά» που δεν βρέθηκαν σε επίσημο κείμενο. Η ανακοίνωση του ΥΠΕΘΟΟ
    // για τον οριστικό ανάδοχο (έλεγχος 07/12/2026) εκτιμά λειτουργία τους πρώτους
    // μήνες του 2027, μετά από Ελεγκτικό Συνέδριο και κύρωση από τη Βουλή, χωρίς
    // ημερομηνία: αυτό λέμε, μαζί με την πηγή. Η ίδια πρόταση
    // (SALE_LEASE_BACK_STATUS) πάει στον οδηγό οφειλών και στη Νόα.
    title: 'Φορέας Απόκτησης και Επαναμίσθωσης (sale & lease-back)',
    summary: `Για ευάλωτους οφειλέτες που κινδυνεύουν να χάσουν την κύρια κατοικία: ο Φορέας αποκτά το ακίνητο και το επαναμισθώνει στον οφειλέτη, με δικαίωμα επαναγοράς. ${SALE_LEASE_BACK_STATUS} Αφορά νομικά και κοινωνικά θέματα, παρέπεμψε σε δικηγόρο.`,
    effective: 'αναμένεται τους πρώτους μήνες του 2027, κατά το ΥΠΕΘΟΟ, χωρίς επίσημη ημερομηνία', legalBasis: 'πλαίσιο προστασίας ευάλωτων οφειλετών (ΥΠΕΘΟΟ)',
    sourceLabel: 'ΥΠΕΘΟΟ: οριστικός ανάδοχος του Φορέα', sourceHref: SALE_LEASE_BACK_HREF,
    severity: 'info',
  },
  {
    id: 'golden-visa-kya-2025',
    area: 'golden_visa', audiences: ['buyer', 'business'],
    title: 'Golden Visa: εφαρμοστική ΚΥΑ 2025 και όροι',
    // ΧΩΡΙΣ ΑΡΙΘΜΟΥΣ (22/12/2026). Τα όρια αξίας, το εμβαδόν και το πρόστιμο
    // ήταν γραμμένα με το χέρι από το ΦΕΚ Α΄ 49/2024. Το άρθρο 100 άλλαξε και
    // μετά, κατά την κωδικοποίηση που αναρτά το Υπουργείο· το ισχύον
    // κείμενο δεν διαβάστηκε από πρωτογενή πηγή: η κάρτα παραπέμπει στο gov.gr.
    summary: 'Η ΚΥΑ 214926/2025 (ΦΕΚ Β\'6014/11.11.2025) καθόρισε δικαιολογητικά και διαδικασία για την άδεια διαμονής επενδυτή. Τα όρια αξίας ανά περιοχή, το ελάχιστο εμβαδόν και οι περιορισμοί μίσθωσης ορίζονται στο άρθρο 100 του Κώδικα Μετανάστευσης και έχουν αλλάξει από το 2024: τα ισχύοντα είναι στην επίσημη σελίδα και τα επιβεβαιώνει δικηγόρος πριν από την αγορά.',
    effective: '2025+ (ισχύον 2026)', legalBasis: 'ν. 5100/2024 και ΚΥΑ 214926/2025',
    sourceLabel: 'Άδεια επενδυτή (gov.gr)', sourceHref: SRC.goldenVisa, severity: 'info',
  },
  {
    id: 'agents-aml',
    area: 'agents', audiences: ['business'],
    title: 'Μεσίτες: υποχρεώσεις κατά ξεπλύματος και έγγραφη σύμβαση',
    summary: 'Οι μεσίτες είναι υπόχρεα πρόσωπα κατά ξεπλύματος χρήματος (ν. 4557/2018) για συναλλαγές ≥10.000€: δέουσα επιμέλεια πελάτη, αναφορά ύποπτων συναλλαγών, με πρόστιμα έως 1 εκατ. €. Η αμοιβή οφείλεται μόνο με έγγραφη σύμβαση μεσιτείας (άρθρο 200 ν. 4072/2012) και αιτιώδη συνάφεια. ΔΕΝ απαιτείται υποχρεωτική ασφάλιση επαγγελματικής ευθύνης.',
    effective: 'ισχύον 2026', legalBasis: 'ν. 4072/2012 και ν. 4557/2018',
    severity: 'info',
  },
  {
    id: 'exodikastikos-5313-2026',
    area: 'servicers_funds', audiences: ['borrower'],
    title: 'Εξωδικαστικός: νέα προστασία κύριας κατοικίας (ν. 5313/2026)',
    summary: 'Από 21/09/2026, στην αίτηση εξωδικαστικού (gov.gr) ο οφειλέτης μπορεί να ζητήσει ρύθμιση με διαχωρισμό της κύριας κατοικίας από τα λοιπά ακίνητα: η βάση υπολογισμού (κούρεμα και δόσεις έως 35 έτη) λαμβάνει υπόψη μόνο την αξία της κύριας κατοικίας, με αντιστάθμισμα την εκούσια ρευστοποίηση των λοιπών ακινήτων. Για ευάλωτους ή επιλέξιμους οι πιστωτές υποχρεούνται να υποβάλουν αυτή την αντιπρόταση, την οποία ο οφειλέτης μπορεί να απορρίψει. Με υπογραφή σύμβασης και τήρηση των δόσεων απαγορεύεται ο πλειστηριασμός στην κύρια κατοικία από τους ρυθμιζόμενους πιστωτές και η σύμβαση έχει ισχύ εκτελεστού τίτλου. ΔΕΝ είναι αυτόματη ούτε γενική αναστολή πλειστηριασμών: η προστασία χάνεται αν δεν τηρηθεί η ρύθμιση. Το ελάχιστο όριο οφειλής μειώθηκε από 10.000 σε 5.000 ευρώ. Αφορά νομικά και κοινωνικά θέματα, παρέπεμψε σε δικηγόρο.',
    effective: '21/09/2026', legalBasis: 'ν. 5313/2026 άρ. 13-14 (έναρξη ισχύος άρ. 137 §4)',
    sourceLabel: 'ΥΠΟΙΚ: εξωδικαστικός μηχανισμός', sourceHref: 'https://minfin.gov.gr/se-pliri-leitourgia-o-neos-exodikastikos-michanismos-gia-tin-prostasia-tis-kyrias-katoikias/',
    severity: 'action',
  },
]

// ═══ ΟΣΑ ΕΛΗΞΑΝ ΔΕΝ ΕΙΝΑΙ ΕΠΙΚΑΙΡΟΤΗΤΑ (06/12/2026) ═══════════════════════
// Το «Ανακαινίζω 2026» έκλεισε 30/09/2026 και δύο μήνες μετά φαινόταν ακόμη
// στα «N νέα» της αρχικής και στους «επίκαιρους κανόνες» της Λογιστικής. Η
// λήξη ζει στην εγγραφή (`closedOn`) και το φίλτρο βγαίνει από το ημερολόγιο.
// Δοκιμή: updates2026.expiry.test.ts.

/** Έληξε ο κανόνας; Η ίδια η ημέρα του `closedOn` μετρά ακόμη. */
export function isPastUpdate(u: RegulatoryUpdate, today: string = athensToday()): boolean {
  return !!u.closedOn && u.closedOn < today
}
/** Οι κανόνες που ισχύουν ακόμη για νέο κόσμο. */
export function liveUpdates(today: string = athensToday()): RegulatoryUpdate[] {
  return REGULATORY_UPDATES_2026.filter(u => !isPastUpdate(u, today))
}
/** Όσα έληξαν: μόνο ως ιστορικό, ποτέ ως «νέο» ή εκκρεμότητα. */
export function pastUpdates(today: string = athensToday()): RegulatoryUpdate[] {
  return REGULATORY_UPDATES_2026.filter(u => isPastUpdate(u, today))
}
/** «Έληξε 31/12/2026», «Έκλεισε 30/09/2026». Κενό για κανόνα χωρίς λήξη. */
export function pastLabel(u: RegulatoryUpdate): string {
  return u.closedOn ? `${u.closedWord ?? 'Έληξε'} ${grDate(u.closedOn)}` : ''
}

/** Οι επίκαιροι κανόνες που έχουν νόημα για ένα συγκεκριμένο προφίλ χρήστη. */
export function updatesForAudience(audience: UpdateAudience, today: string = athensToday()): RegulatoryUpdate[] {
  return liveUpdates(today).filter(u => u.audiences.includes(audience) || u.audiences.includes('all'))
}

// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΗΝ ΕΝΗΜΕΡΩΣΗ ΣΤΗΝ ΕΝΕΡΓΕΙΑ
//
// ΤΟ ΠΡΟΒΛΗΜΑ: οι παραπάνω κανόνες διαβάζονταν μόνο ως κείμενο. Ο πιο ακριβός
// από αυτούς (`rent-bank-payment`) κοστίζει στον ιδιοκτήτη το 5% του ενοικίου
// ΚΑΘΕ ΧΡΟΝΟ αν δεν κάνει μία συγκεκριμένη κίνηση και η κίνηση αυτή δεν
// γινόταν ποτέ εκκρεμότητα. Μια περίληψη νόμου δεν είναι ενέργεια: «τα ενοίκια
// πληρώνονται μέσω τράπεζας» δεν λέει στον χρήστη ΤΙ ΝΑ ΚΑΝΕΙ ΣΗΜΕΡΑ.
//
// ΓΙΑΤΙ ΞΕΧΩΡΙΣΤΟΣ ΠΙΝΑΚΑΣ ΚΑΙ ΟΧΙ ΠΕΔΙΟ ΣΤΟΝ ΚΑΝΟΝΑ: η περίληψη, η νομική βάση
// και η πηγή περιγράφουν τον ΝΟΜΟ και δεν αλλάζουν. Η ενέργεια περιγράφει το
// ΠΡΟΪΟΝ (τι κουμπί πατά ο χρήστης) και αλλάζει μαζί του. Χωριστά, ο νόμος δεν
// ξαναγράφεται όταν αλλάζει η οθόνη.
//
// ΓΙΑΤΙ ΜΟΝΟ ΟΣΑ ΕΧΟΥΝ severity 'action' | 'warning': το 'info' είναι γνώση, όχι
// υποχρέωση. Αν κάθε ενημέρωση γινόταν εκκρεμότητα, η λίστα του χρήστη θα
// γέμιζε με δέκα πράγματα που δεν έχει να κάνει τίποτα γι' αυτά — και θα
// σταματούσε να την κοιτάει. Ό,τι δεν έχει καταχώρηση εδώ ΔΕΝ γίνεται εργασία.
// ═══════════════════════════════════════════════════════════════════════════

/** Η κίνηση που ζητά ένας κανόνας, στη γλώσσα του χρήστη και ποιος την κάνει. */
export interface UpdateAction {
  /** Προστακτική, μία πρόταση, χωρίς ορολογία. Γίνεται τίτλος εκκρεμότητας. */
  action: string
  /** Ίδιο λεξιλόγιο με τον φάκελο του λογιστή (lib/accounting/dossier.ts). */
  who: Who
  /** Τι χάνει ή τι ρισκάρει αν δεν γίνει. Ό,τι λέει ήδη η περίληψη, σε μία φράση. */
  cost: string
}

export const UPDATE_ACTIONS: Readonly<Record<string, UpdateAction>> = {
  'rent-bank-payment': {
    action: 'Ζήτα από τον ενοικιαστή να καταθέτει το ενοίκιο σε λογαριασμό ή με IRIS',
    who: 'owner',
    cost: 'Με μετρητά χάνεται η τεκμαρτή έκπτωση 5% και φορολογείσαι στο 100% του ενοικίου.',
  },
  'commercial-rent-cap-3pct': {
    action: 'Έλεγξε ότι η αναπροσαρμογή της εμπορικής μίσθωσης δεν ξεπερνά το 3%',
    who: 'owner',
    cost: `Ισχύει μόνο σε υφιστάμενες εμπορικές μισθώσεις, έως ${grDate(RENT_CAP_NEXT.to)}, όχι στην κατοικία.`,
  },
  'ama-red-zones': {
    action: 'Έλεγξε τη ζώνη ΑΜΑ πριν νέα εγγραφή ή μεταβίβαση του ακινήτου',
    who: 'owner',
    cost: 'Σε απαγορευμένη ζώνη ο νέος ιδιοκτήτης δεν δικαιούται εγγραφή και ο ΑΜΑ δεν μεταβιβάζεται.',
  },
  'str-technical-specs': {
    action: 'Συγκέντρωσε τα δικαιολογητικά καταλληλότητας βραχυχρόνιας',
    who: 'owner',
    // Γίνεται η σημείωση της εργασίας που φτιάχνει το obligationTasks.ts. Ελεγε
    // πέντε στοιχεία, χωρίς κλιματισμό, ρελέ διαρροής, οδηγό τηλεφώνων και
    // χώρους κύριας χρήσης: όποιος τα μάζευε και τσέκαρε την εργασία έμενε
    // εκτεθειμένος. Ο κατάλογος έρχεται από το lib/accounting/strSpecs.ts.
    cost: `${STR_SPECS_TEXT.charAt(0).toLocaleUpperCase('el')}${STR_SPECS_TEXT.slice(1)}. Πρόστιμα από 5.000€.`,
  },
}

/** Ένας κανόνας μαζί με τη ζητούμενη κίνηση. */
export interface ActionableUpdate {
  update: RegulatoryUpdate
  action: UpdateAction
}

/**
 * Οι κανόνες που ζητούν ΚΙΝΗΣΗ από αυτόν τον χρήστη.
 *
 * Δύο φίλτρα και τα δύο σκόπιμα: (α) το προφίλ, ώστε ο ιδιοκτήτης κενού
 * ακινήτου να μη βλέπει υποχρεώσεις βραχυχρόνιας, (β) η ύπαρξη καταγραμμένης
 * ενέργειας, ώστε καμία ενημέρωση να μη γίνεται εκκρεμότητα «επειδή υπάρχει».
 */
export function actionableUpdatesFor(audience: UpdateAudience, today: string = athensToday()): ActionableUpdate[] {
  return updatesForAudience(audience, today)
    .filter(u => (u.severity === 'action' || u.severity === 'warning') && !!UPDATE_ACTIONS[u.id])
    .map(u => ({ update: u, action: UPDATE_ACTIONS[u.id] }))
}

/** Οι κανόνες μιας θεματικής περιοχής. */
export function updatesByArea(area: UpdateArea): RegulatoryUpdate[] {
  return REGULATORY_UPDATES_2026.filter(u => u.area === area)
}
