// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΛΕΕΙ Ο ΚΑΝΟΝΑΣ, ΔΙΠΛΑ ΣΤΗΝ ΠΗΓΗ ΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΡΟΒΛΗΜΑ (έλεγχος 01/01/2027). Το cite_law έδινε στη Νόα τίτλο, ισχύ και
// σύνδεσμο, όχι το περιεχόμενο. Οι οδηγοί ήξεραν τι γίνεται όταν ο ενοικιαστής
// δεν πληρώνει, πότε επιστρέφεται η εγγύηση, ποιος πληρώνει τα κοινόχρηστα και
// πώς διορθώνεται το Ε9. Η Νόα όχι: στην ίδια ερώτηση έλεγε «μίλα με δικηγόρο».
//
// ΚΑΘΕ ΑΡΙΘΜΟΣ ΑΠΟ ΤΗΝ ΙΔΙΑ ΣΤΑΘΕΡΑ ΜΕ ΤΟΝ ΟΔΗΓΟ (lib/guides/**), που κρατά το
// άρθρο και τη σελίδα του ΦΕΚ. Εδώ δεν γράφεται ψηφίο κανόνα με το χέρι· το ελέγχει το
// lawFacts.test.ts. Το κείμενο φεύγει ως αποτέλεσμα εργαλείου, οπότε ο έλεγχος
// αριθμών (numberGuard) δέχεται τα ποσά του.
//
// ΜΟΝΟ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ: το διαβάζει το lib/assistant/tools.ts.
// ═══════════════════════════════════════════════════════════════════════════
import { LEASE_RETURN, BED_LETTING } from '@/lib/guides/leaseReturn'
import { LEASE_ARREARS } from '@/lib/guides/leaseArrears'
import { CIVIL_LEASE } from '@/lib/guides/leaseCivil'
import { LOCAL_LEVY, TAP_CERTIFICATE_REPEALED, perMilleText } from '@/lib/guides/localLevy'
import { E9 } from '@/lib/guides/propertyRegister'
import { E9_CORRECTIONS } from '@/lib/guides/e9Corrections'
import { INFO_DECL_FINE, E9_INACCURATE_FINE } from '@/lib/guides/kfd'
import {
  REBATE, REBATE_INCOME, REBATE_PROPERTY, REGIONAL_REBATE, REBATE_2026_LATE, lateRebateText,
} from '@/lib/guides/rentRebate'
import {
  INHERITANCE_DEADLINES, RENUNCIATION, NEW_SUCCESSION_LAW_FROM, PARENTAL_A, INHERITANCE_SCALES, TAX_PAYMENT, CATEGORY_MEMBERS,
} from '@/lib/guides/inheritanceGift'
import { DEBT_INSTALMENTS, SERVICER_DOCS_DAYS, SERVICER_PROPOSAL_MONTHS, SERVICER_RULES_FROM } from '@/lib/legal/enforcement/numbers'
import { NON_EU_BUYER_TRANSFER_TAX, TRANSFER_TAX_MAIN_RATE } from '@/lib/accounting/transfer'
import { feWhole, fpRate, grDate } from '@/lib/core/format'
import { monthGen } from '@/lib/core/months'

const days = (n: number) => `${n} ημέρες`
const months = (n: number) => (n === 1 ? 'έναν μήνα' : `${n} μήνες`)
const rate = (r: number) => fpRate(Math.round(r * 10_000) / 100)

type Fact = string | ((today: string) => string)

/** Το περιεχόμενο κάθε κανόνα, με το id του μητρώου ισχύος (lib/legal/validity.ts). */
export const LAW_FACTS: Readonly<Record<string, Fact>> = {
  'lease-return-order':
    `Όταν ο ενοικιαστής δεν πληρώνει: ο ιδιοκτήτης στέλνει έγγραφη όχληση με δικαστικό επιμελητή. Αν περάσουν ${days(LEASE_RETURN.arrearsNoticeDays)} χωρίς πληρωμή, δικηγόρος καταθέτει αίτηση για διαταγή απόδοσης του μισθίου. `
    + `Τη διαταγή την εκδίδει δικηγόρος, για αιτήσεις από ${grDate(LEASE_ARREARS.lawyerIssuesFrom)}, μέσα σε ${days(LEASE_ARREARS.issueDays)} από την ανάθεση. Εκτελείται αφού περάσουν ${days(LEASE_RETURN.arrearsEnforceDays)} από την επίδοσή της. Ο ενοικιαστής μπορεί να ασκήσει ανακοπή μέσα σε ${LEASE_RETURN.objectionWorkingDays} εργάσιμες ημέρες. `
    + `Αμοιβή για την έκδοση: ${feWhole(LEASE_ARREARS.orderFee)}, ή ${feWhole(LEASE_ARREARS.orderWithRentFee)} αν ζητούνται και τα ενοίκια. Η αποβολή από επιμελητή ξεκινά από ${feWhole(LEASE_ARREARS.evictionFee)}. `
    + `Όταν λήγει η μίσθωση και ο ενοικιαστής δεν φεύγει: εξώδικη πρόσκληση τουλάχιστον ${months(LEASE_RETURN.expiryNoticeMonths)} πριν από τη λήξη και εκτέλεση ${months(LEASE_RETURN.expiryEnforceMonths)} μετά την επίδοση. `
    + `Από ${grDate(LEASE_ARREARS.mediationFrom)} οι μισθωτικές αγωγές θέλουν πρώτα εισαγωγική συνεδρία διαμεσολάβησης. Δεν λες ποτέ ότι η έξωση είναι βέβαιη· τη χειρίζεται δικηγόρος.`,

  'civil-lease':
    `Διάρκεια: η μίσθωση κατοικίας ισχύει τουλάχιστον ${CIVIL_LEASE.residentialMinYears} έτη, ακόμη κι αν συμφωνήθηκε λιγότερο. Συντομεύει μόνο με νεότερη συμφωνία σε συμβολαιογραφικό έγγραφο, τουλάχιστον ${months(CIVIL_LEASE.shortenAfterMonths)} μετά τη σύμβαση. `
    + 'Εγγύηση: ο νόμος δεν ορίζει σήμερα ανώτατο ποσό ούτε προθεσμία επιστροφής, ισχύει το μισθωτήριο. Αφαιρούνται ζημιές και απλήρωτα, όχι η συνηθισμένη φθορά (άρθρο 592 ΑΚ). '
    + `Οι αξιώσεις του ιδιοκτήτη για φθορές παραγράφονται ${months(CIVIL_LEASE.landlordDamageClaimMonths)} αφότου παρέλαβε το ακίνητο (άρθρο 602 ΑΚ) και τα ενοίκια σε ${CIVIL_LEASE.rentClaimYears} χρόνια, από το τέλος του έτους (άρθρα 250 και 253 ΑΚ). `
    + `Καταγγελία για καθυστέρηση: προειδοποίηση τουλάχιστον ${months(CIVIL_LEASE.arrearsTerminationMonths)} για μίσθωση ενός έτους και πάνω· δεν ισχύει αν ο ενοικιαστής πληρώσει μέσα σε αυτόν τον χρόνο (άρθρο 597 ΑΚ). `
    + 'Απόδειξη: όποιος πληρώνει ενοίκιο έχει δικαίωμα σε έγγραφη εξοφλητική απόδειξη (άρθρο 424 ΑΚ). Με πληρωμή μέσω τράπεζας, το αποδεικτικό της μεταφοράς δείχνει τα ίδια στοιχεία. '
    + 'Σιωπηρή παράταση: αν ο ενοικιαστής μείνει μετά τη λήξη και ο ιδιοκτήτης το ξέρει χωρίς να εναντιωθεί, η μίσθωση συνεχίζεται για αόριστο χρόνο (άρθρο 611 ΑΚ).',

  'building-charges':
    'Ο νόμος δεν έχει κατάλογο για το τι πληρώνει ο ενοικιαστής: ισχύει το μισθωτήριο. Συνήθως ο ενοικιαστής πληρώνει όσα καταναλώνονται κάθε μήνα (καθαριότητα, κοινόχρηστο ρεύμα, θέρμανση) και ο ιδιοκτήτης επισκευές, έργα και αποθεματικό. '
    + 'Απέναντι στην πολυκατοικία υπόχρεος είναι ο ιδιοκτήτης (άρθρο 5 ν. 3741/1929). Τα χιλιοστά και ο τρόπος κατανομής είναι στον κανονισμό. Κλειστό διαμέρισμα πληρώνει μέρος της θέρμανσης, με συντελεστή της μελέτης θέρμανσης.',

  'bed-letting-fine':
    `Η ενοικίαση μεμονωμένων κρεβατιών έχει πρόστιμο ${feWhole(BED_LETTING.fine)} σε όποιον την κάνει ή τη διευκολύνει και ${feWhole(BED_LETTING.landlordFine)} στον ιδιοκτήτη που το ήξερε και το ανέχθηκε (άρθρο 65 ν. 5369/2026).`,

  'rent-rebate': today => {
    const late = lateRebateText(today)
    const upTo = (a: number, b: number) => `${feWhole(a)} συν ${feWhole(b)}`
    return `Ποσό: ${REBATE.shareText} των ενοικίων του προηγούμενου έτους, έως ${feWhole(REBATE.cap)} συν ${feWhole(REBATE.capPerChild)} για κάθε εξαρτώμενο τέκνο. Για φοιτητική κατοικία έως ${feWhole(REBATE.studentCap)}. Πληρώνεται έως το τέλος ${monthGen(REBATE.paidByMonth - 1)}, χωρίς αίτηση. `
      + `Όριο οικογενειακού εισοδήματος: ${feWhole(REBATE_INCOME.single)} άγαμος, ${upTo(REBATE_INCOME.married, REBATE_INCOME.perChild)} ανά τέκνο έγγαμοι, ${feWhole(REBATE_INCOME.singleParent)} μονογονεϊκή με ένα τέκνο συν ${feWhole(REBATE_INCOME.singleParentPerExtraChild)} για κάθε επόμενο. `
      + `Όριο ακίνητης περιουσίας: ${feWhole(REBATE_PROPERTY.single)} άγαμος, συν ${feWhole(REBATE_PROPERTY.step)} για σύζυγο και τέκνα. `
      + `Εκπαιδευτικοί και υγειονομικοί εκτός Αττικής και Θεσσαλονίκης: ${REGIONAL_REBATE.shareText}, συνολικά έως ${feWhole(REGIONAL_REBATE.totalCap)} συν ${feWhole(REGIONAL_REBATE.totalCapPerChild)} ανά τέκνο. `
      + `Ο ιδιοκτήτης πρέπει να έχει δηλώσει τη μίσθωση έως τις ${REBATE.leaseDeclBy.day} ${monthGen(REBATE.leaseDeclBy.month - 1)} του έτους πληρωμής.`
      + (late ? ` Για την επιστροφή του ${REBATE_2026_LATE.year}: ${late.body}` : '')
  },

  'local-development-levy':
    `Το Τέλος Τοπικής Ανάπτυξης αντικαθιστά το ΤΑΠ και τον φόρο ηλεκτροδοτούμενων χώρων στους λογαριασμούς ρεύματος που εκδίδονται μετά τις ${grDate(LOCAL_LEVY.billsIssuedAfter)}. Το χρωστά ο ιδιοκτήτης. Αν ο λογαριασμός είναι στο όνομα του ενοικιαστή, το πληρώνει εκείνος και το αφαιρεί από το ενοίκιο, εκτός αν η σύμβαση ορίζει κάτι άλλο. `
    + `Υπολογίζεται στην αξία του ακινήτου με συντελεστή που αποφασίζει ο δήμος, από ${perMilleText(LOCAL_LEVY.minPerMille)} έως ${perMilleText(LOCAL_LEVY.maxPerMille)}· πάνω από το ανώτατο μόνο με προϋποθέσεις του νόμου για τα έσοδα του δήμου. Χωρίς απόφαση του δήμου εισπράττεται μόνο το ποσό του ΤΑΠ, το αργότερο έως ${grDate(LOCAL_LEVY.fallbackUntil)}. `
    + `Ακίνητο χωρίς ρεύμα πληρώνει σε ${LOCAL_LEVY.noMeterInstalments} δόσεις τον χρόνο. Αλλαγή στα στοιχεία δηλώνεται στον δήμο μέσα σε ${months(LOCAL_LEVY.changeDeclarationMonths)}. Η βεβαίωση μη οφειλής ΤΑΠ στις μεταβιβάσεις έχει καταργηθεί από ${grDate(TAP_CERTIFICATE_REPEALED)}. Τον συντελεστή κάθε δήμου που έχει αποφασίσει τον δίνει ο υπολογισμός του οδηγού.`,

  'guide-lease-pol1162':
    'Η μίσθωση δηλώνεται στο myAADE έως το τέλος του επόμενου μήνα από την έναρξη, την τροποποίηση ή τη λύση της. Η λύση δηλώνεται υποχρεωτικά: αλλιώς η μίσθωση θεωρείται σε ισχύ. Αν η τελευταία ημέρα είναι αργία ή Σαββατοκύριακο, μετατίθεται στην επόμενη εργάσιμη.',

  'info-declaration-fine':
    `Πρόστιμο ${feWhole(INFO_DECL_FINE)} ανά παράβαση για δήλωση μίσθωσης ή Ε9 που δεν υποβλήθηκε ή υποβλήθηκε εκπρόθεσμα και ${feWhole(E9_INACCURATE_FINE)} για ανακριβές Ε9. Για πολλά έτη με τις ίδιες μεταβολές στο Ε9 το πρόστιμο είναι ένα. Για λογαριασμό ανηλίκου δεν επιβάλλεται πρόστιμο εκπρόθεσμης υποβολής.`,

  'property-register-e9':
    `Το Ε9 δηλώνει τα ακίνητα που έχεις την 1η Ιανουαρίου. Κάθε αγορά, πώληση ή αλλαγή στοιχείων δηλώνεται έως τις ${E9.changeBy.day} ${monthGen(E9.changeBy.month - 1)} του επόμενου έτους. Χωρίς μεταβολή δεν υποβάλλεται νέο. Σε συμβόλαιο η δήλωση υποβάλλεται από τον συμβολαιογράφο μέσα σε ${days(E9.notaryDays)}. Την οριστικοποίηση του πιστοποιητικού ΕΝΦΙΑ την κάνει ο συμβολαιογράφος· ο ιδιοκτήτης εκδίδει μόνο το πιστοποιητικό στο myAADE.`,

  'e9-corrections-2014-2026':
    `Λάθη στο Ε9 για τα έτη ${E9_CORRECTIONS.fromYear} έως ${E9_CORRECTIONS.toYear} διορθώνονται χωρίς τον φόρο, τους τόκους και τα πρόστιμα που προκύπτουν, έως το τέλος του ${E9_CORRECTIONS.monthsAfterRegistryStart}ου μήνα από την έναρξη λειτουργίας του μητρώου Μ.Ι.Δ.Α. Ημερομηνία έναρξης δεν έχει ανακοινωθεί: δεν τη γράφεις και δεν την υπολογίζεις. Για δικαίωμα που δεν είχε δηλωθεί καθόλου έως τις ${grDate(E9_CORRECTIONS.inForceFrom)} οφείλεται ο φόρος, χωρίς τόκους και πρόστιμα.`,

  'inheritance-gift-tax':
    `Κληρονομιά: η δήλωση υποβάλλεται σε ${months(INHERITANCE_DEADLINES.domesticMonths)}, ή σε ${months(INHERITANCE_DEADLINES.abroadMonths)} όταν ο θάνατος ή η κατοικία του κληρονόμου είναι στο εξωτερικό. Αφορολόγητο ${feWhole(INHERITANCE_SCALES.A[0].width)} για τον καθένα στην Α΄ κατηγορία (${CATEGORY_MEMBERS.A}) και ${feWhole(INHERITANCE_SCALES.B[0].width)} στη Β΄ (${CATEGORY_MEMBERS.B}). `
    + `Γονική παροχή ή δωρεά στην Α΄ κατηγορία: φόρος ${rate(PARENTAL_A.rate)} μόνο στο μέρος πάνω από ${feWhole(PARENTAL_A.taxFree)}, που μετρά μία φορά για όλες τις παροχές του ίδιου γονέα στο ίδιο παιδί. Τα χρήματα πρέπει να περάσουν από τράπεζα. `
    + `Ο φόρος πληρώνεται σε ${TAX_PAYMENT.instalments} διμηνιαίες δόσεις, με έκπτωση ${rate(TAX_PAYMENT.lumpSumDiscount)} για εφάπαξ εξόφληση. Υπάρχει και απαλλαγή πρώτης κατοικίας.`,

  'inheritance-renunciation':
    `Η κληρονομιά αποκτάται αυτόματα με τον θάνατο. Η αποποίηση γίνεται σε ${months(RENUNCIATION.months)}, ή σε ${months(RENUNCIATION.abroadMonths)} με κατοικία στο εξωτερικό· αν περάσει η προθεσμία, η κληρονομιά θεωρείται αποδεκτή. Για θανάτους από ${grDate(NEW_SUCCESSION_LAW_FROM)} ο κληρονόμος δεν ευθύνεται με τη δική του περιουσία για τα χρέη, με λίγες εξαιρέσεις (άρθρα 1892 και 1895 ΑΚ). Πριν από αποδοχή, αποποίηση ή πώληση μιλά με δικηγόρο ή συμβολαιογράφο.`,

  'transfer-tax':
    `Ο φόρος μεταβίβασης υπολογίζεται στη μεγαλύτερη από την τιμή και την αντικειμενική αξία και τον πληρώνει ο αγοραστής: ${rate(TRANSFER_TAX_MAIN_RATE)} και πάνω σε αυτόν ο φόρος υπέρ Δήμων. Για οριστικά συμβόλαια από ${grDate(NON_EU_BUYER_TRANSFER_TAX.from)} γίνεται ${rate(NON_EU_BUYER_TRANSFER_TAX.mainRate)} για κατοικία που αγοράζει φορολογικός κάτοικος χώρας εκτός ΕΕ και ΕΟΧ (άρθρο 16 ν. 5355/2026). Υπάρχει απαλλαγή πρώτης κατοικίας με όρια.`,

  'debt-120-doseis':
    `Οφειλές σε ΑΑΔΕ και e-ΕΦΚΑ ρυθμίζονται σε έως ${DEBT_INSTALMENTS.count} δόσεις, με αίτηση έως ${grDate(DEBT_INSTALMENTS.applyBy)} και με προϋποθέσεις του ν. 5354/2026.`,

  'servicer-5354':
    `Από ${grDate(SERVICER_RULES_FROM)} ο servicer δίνει, αν του το ζητήσεις, συμβάσεις, ιστορικό πληρωμών και ανάλυση της οφειλής χωρίς χρέωση μέσα σε ${days(SERVICER_DOCS_DAYS)}. Πρέπει να προτείνει ρύθμιση τουλάχιστον ${months(SERVICER_PROPOSAL_MONTHS)} πριν από τον πρώτο πλειστηριασμό.`,
}

/** Τι λέει ο κανόνας σήμερα, ή `null` όταν η εφαρμογή έχει μόνο την πηγή του. */
export function lawFact(id: string, today: string): string | null {
  const f = LAW_FACTS[id]
  return f === undefined ? null : typeof f === 'string' ? f : f(today)
}
