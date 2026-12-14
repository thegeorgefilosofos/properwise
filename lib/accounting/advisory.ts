// ═══════════════════════════════════════════════════════════════════════════
// Συμβουλευτική ακινήτων, καθαρή, με ΑΞΙΑ, βασισμένη στα ΠΡΑΓΜΑΤΙΚΑ δεδομένα.
// Παράγει έναν ΜΙΚΡΟ, επιλεγμένο αριθμό υψηλής αξίας προτάσεων (όχι σούπερμάρκετ
// από κουμπάκια). Κάθε πρόταση είναι επαγγελματική και ΠΑΝΤΑ παραπέμπει σε
// πιστοποιημένο λογιστή / δικηγόρο / συμβολαιογράφο για την επίσημη εξαγωγή
// συμπερασμάτων, δεν υποκαθιστά κανέναν.
//
// Καθαρές συναρτήσεις, χωρίς I/O. Οι κανόνες φορολογίας αλλάζουν· τα ποσά
// επιβεβαιώνονται στην ΑΑΔΕ / λογιστή (κάθε πρόταση το λέει).
// ═══════════════════════════════════════════════════════════════════════════

import { marginalRate, RENTAL_TAX_BRACKETS_2026 } from '@/lib/billing/greekTax'
import { REGULATORY_UPDATES_2026 } from '@/lib/accounting/updates2026'
import { fe, feWhole } from '../core/format';
import { RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_TO, renovationYearReduction } from './renovation39b';

/**
 * Η μείωση 39Β του έτους με τον ΔΙΚΟ ΤΟΥ φόρο, όταν τον ξέρουμε. Με φόρο κάτω
 * από 3.200€ ο ιδιοκτήτης δεν παίρνει 3.200€ τον χρόνο: παίρνει τον φόρο του.
 */
function renoYearLine(incomeTax: number | undefined): string {
  if (incomeTax == null || !Number.isFinite(incomeTax)) return ''
  const r = renovationYearReduction(RENO_39B_PER_YEAR, incomeTax)
  if (r >= RENO_39B_PER_YEAR) return ''
  return r <= 0
    ? ' Με μηδενικό φόρο φέτος, η μείωση του έτους είναι μηδέν.'
    : ` Με φόρο ${fe(incomeTax)} φέτος, η μείωση του έτους είναι το πολύ ${fe(r)}.`
}
import { MYAADE } from '@/lib/tax/aade';
import { athensToday } from '@/lib/core/time';
import { spitiMouOpen, spitiMouClosedSentence } from '@/lib/loans/recommend';
import { ANAK_HREF } from './anakainisi2026';

const upd = (id: string) => REGULATORY_UPDATES_2026.find(u => u.id === id)

export type TaxRegime = 'individual_longterm' | 'individual_shortterm' | 'business'
export type AdvisoryTone = 'opportunity' | 'insight' | 'action' | 'caution'
export type ReferProfessional = 'accountant' | 'lawyer' | 'notary' | 'bank'

export interface AdvisoryInput {
  regime: TaxRegime
  businessForm?: 'sole' | 'company'
  /** Ηλικία, για τη μειωμένη κλίμακα νέων (ν. 5246/2025). */
  age?: number | null
  grossIncome: number
  taxableIncome: number
  /** 'long_term' | 'short_term' | 'self_use' | άλλο. */
  rentalMode?: string | null
  propertyCount: number
  hasLoan: boolean
  loanInterestYear?: number
  /** Η σημερινή μέρα («ΕΕΕΕ-ΜΜ-ΗΗ»), για ό,τι έχει προθεσμία. Λείπει: σήμερα στην Αθήνα. */
  today?: string
  /** Ο φόρος εισοδήματος του έτους, όπως τον υπολογίζει η Λογιστική. Κόβει τη μείωση 39Β. */
  incomeTax?: number
}

export interface AdvisoryItem {
  id: string
  tone: AdvisoryTone
  title: string
  body: string
  /** Σε ποιον πιστοποιημένο επαγγελματία να απευθυνθεί για την επίσημη ανάλυση. */
  refer?: ReferProfessional
  linkLabel?: string
  linkHref?: string
}

const REFER_LABEL: Record<ReferProfessional, string> = {
  accountant: 'Συζήτησέ το με τον λογιστή σου',
  lawyer: 'Ζήτησε νομική γνώμη (δικηγόρος)',
  notary: 'Απευθύνσου σε συμβολαιογράφο',
  bank: 'Συμβουλέψου την τράπεζα ή σύμβουλο δανείων',
}
export const referLabel = (r?: ReferProfessional): string | undefined => (r ? REFER_LABEL[r] : undefined)

// Ο ΜΟΡΦΟΠΟΙΗΤΗΣ ΕΥΡΩ ΔΕΝ ΞΑΝΑΓΡΑΦΕΤΑΙ. Αυτός εδώ στρογγυλοποιούσε στο ακέραιο
// («1.200€» αντί για «1.200,00€»), δηλαδή παραβίαζε τον κανόνα των δύο
// δεκαδικών σε κάθε πρόταση που παρήγαγε. Ο κανονικός ζει στο lib/core/format.ts
// και δεν εξαρτάται από React, ακριβώς ώστε να τον βλέπουν και οι βιβλιοθήκες.
const eur = fe;

// Επίσημες πηγές (σταθερές, δημόσιες), για να ανοίγει ο χρήστης το επίσημο σημείο.
// Επίσημες, επαληθευμένες πηγές (deep links). Ανοίγουν στον browser του χρήστη
// σε νέα καρτέλα. Ελέγχθηκαν ώστε να οδηγούν στην ακριβή σελίδα, όχι σε αρχική.
const SRC = {
  aadeRentals: MYAADE,
  aadeIncome: MYAADE,
  spitiMou: 'https://stegasi.gov.gr/programs/spiti-mou-ii/',
  anakainizo: ANAK_HREF,
  exoikonomo: 'https://www.gov.gr/ipiresies/periousia-kai-phorologia/diakheirise-akinetes-periousias/exoikonomo-2025',
  business: 'https://www.gov.gr/ipiresies/epikheirematike-drasterioteta/enarxe-kai-luse-epikheireses/enarxe-atomikes-epikheireses',
}

/**
 * Παράγει τις προτάσεις συμβουλευτικής, ταξινομημένες κατά προτεραιότητα/αξία.
 * Επιστρέφει το πολύ ~6 (οι πιο σχετικές πρώτες), καθαρά, όχι θόρυβος.
 */
export function buildAdvisory(input: AdvisoryInput, limit = 6): AdvisoryItem[] {
  const items: AdvisoryItem[] = []
  const longterm = input.regime === 'individual_longterm'
  const shortterm = input.regime === 'individual_shortterm'
  const business = input.regime === 'business'
  const age = input.age && input.age > 0 ? input.age : null

  // 1) Μειωμένη κλίμακα νέων (μόνο επιχειρηματική δραστηριότητα, όχι παθητικά ενοίκια).
  if (age != null && age <= 30) {
    if (business) {
      const rate = age <= 25 ? '0% έως 20.000€' : '9% έως 20.000€'
      items.push({
        id: 'youth-business', tone: 'opportunity',
        title: `Μειωμένη κλίμακα νέων, ${age <= 25 ? 'έως 25' : '26–30'} ετών`,
        body: `Ως επιχειρηματίας ${age <= 25 ? 'έως 25' : '26–30'} ετών (ατομική επιχείρηση, άρθρο 15), φορολογείσαι με ${rate} (ν. 5246/2025). Ο υπολογισμός εδώ ήδη το εφαρμόζει, για την οριστική εκκαθάριση χρειάζεται δήλωση με τη σωστή ηλικιακή ένδειξη.`,
        refer: 'accountant', linkLabel: 'Φορολογία εισοδήματος (ΑΑΔΕ)', linkHref: SRC.aadeIncome,
      })
    } else {
      items.push({
        id: 'youth-not-rent', tone: 'insight',
        title: 'Η ελάφρυνση νέων ΔΕΝ αφορά τα ενοίκια',
        body: `Η μειωμένη κλίμακα νέων (0% έως 25, 9% για 26–30) ισχύει για εισόδημα από μισθωτή εργασία και επιχειρηματική δραστηριότητα, ΟΧΙ για παθητικά ενοίκια, που φορολογούνται με τη δική τους κλίμακα ακινήτων (15/25/35/45), ανεξαρτήτως ηλικίας. Αν αξιοποιείς ακίνητα επαγγελματικά (π.χ. μεσιτικό, οργανωμένη βραχυχρόνια με υπηρεσίες), τότε μπαίνεις στην κλίμακα άρθρου 15 και δικαιούσαι την ελάφρυνση.`,
        refer: 'accountant', linkLabel: 'Μισθώσεις ακινήτων (ΑΑΔΕ)', linkHref: SRC.aadeRentals,
      })
    }
  }

  // 2) Απαλλαγή 3ετίας: κλειστό/βραχυχρόνιο → μακροχρόνια μίσθωση (κίνητρο 2024+).
  if (shortterm || input.rentalMode === 'self_use' || input.rentalMode === 'closed') {
    items.push({
      id: 'longterm-exemption', tone: 'opportunity',
      title: 'Απαλλαγή φόρου ενοικίου έως 3 έτη',
      body: `Κατοικίες που ήταν κλειστές ή σε βραχυχρόνια και μετατρέπονται σε μακροχρόνια μίσθωση μπορεί να απαλλάσσονται από φόρο εισοδήματος ενοικίου για έως τρία έτη (κίνητρο στέγασης, με προϋποθέσεις εμβαδού/χρόνου). Αν σε ενδιαφέρει σταθερότερο εισόδημα με χαμηλό ρίσκο, αξίζει να συγκρίνεις το καθαρό έσοδο της βραχυχρόνιας έναντι της απαλλασσόμενης μακροχρόνιας.`,
      refer: 'accountant', linkLabel: 'Μισθώσεις ακινήτων (ΑΑΔΕ)', linkHref: SRC.aadeRentals,
    })
  }

  // 3) Έκπτωση φόρου δαπανών ανακαίνισης/αναβάθμισης (άρθρο 39Β ΚΦΕ).
  // Έλεγε «κατά 40%», τον κανόνα του 2020. Από 1.1.2024 (ν. 5073/2023, ΚΥΑ
  // Α.1153/2025) η μείωση ισούται με τη δαπάνη, έως το όριο, σε πέντε έτη.
  items.push({
    id: 'renovation-credit', tone: 'action',
    title: `Ανακαίνιση και αναβάθμιση, έκπτωση φόρου έως ${feWhole(RENO_39B_CAP)}`,
    body: `Δαπάνες ενεργειακής, λειτουργικής και αισθητικής αναβάθμισης κτιρίων μειώνουν τον φόρο εισοδήματος κατά ποσό ίσο με τη δαπάνη, έως ${feWhole(RENO_39B_CAP)} συνολικά, ισόποσα σε ${RENO_39B_YEARS} έτη (το πολύ ${feWhole(RENO_39B_PER_YEAR)} τον χρόνο, όχι πάνω από τον φόρο του έτους).${renoYearLine(input.incomeTax)} Ισχύει για δαπάνες έως ${RENO_39B_TO}, με ηλεκτρονική πληρωμή και τιμολόγια στο ΑΦΜ του ιδιοκτήτη. Κράτα τιμολόγια και εξοφλήσεις μέσω τράπεζας ή κάρτας· εδώ τα καταχωρείς ως δαπάνες ανά ακίνητο.`,
    refer: 'accountant', linkLabel: 'Φορολογία εισοδήματος (ΑΑΔΕ)', linkHref: SRC.aadeIncome,
  })

  // 4) Πρόγραμμα «Εξοικονομώ» για ενεργειακή αναβάθμιση (επιδότηση).
  if (longterm || shortterm || input.rentalMode === 'self_use') {
    items.push({
      id: 'exoikonomo', tone: 'opportunity',
      title: 'Πρόγραμμα «Εξοικονομώ», επιδότηση αναβάθμισης',
      body: `Για ενεργειακή αναβάθμιση (κουφώματα, μόνωση, θέρμανση, φωτοβολταϊκά) το «Εξοικονομώ» επιδοτεί μέρος της δαπάνης ανάλογα με εισοδηματικά κριτήρια. Ανεβάζει την ενεργειακή κλάση, μειώνει λογαριασμούς και αυξάνει την αξία/ενοίκιο του ακινήτου.`,
      linkLabel: 'Πρόγραμμα Εξοικονομώ (gov.gr)', linkHref: SRC.exoikonomo,
    })
  }

  // 5) Δάνειο: Σπίτι μου ΙΙ / επισκευαστικό, ανάλογα με προφίλ.
  // Η πρόταση έλεγε ότι το «Σπίτι μου ΙΙ» «δίνει άτοκο ή χαμηλότοκο τμήμα
  // δανείου» τέσσερις μήνες αφότου έκλεισε για αιτήσεις. Η κατάσταση βγαίνει
  // πλέον από τις προθεσμίες του προγράμματος, όχι από τη μέρα που γράφτηκε.
  const today = input.today ?? athensToday()
  if (!input.hasLoan && spitiMouOpen(today)) {
    items.push({
      id: 'loan-idea', tone: 'insight',
      title: 'Χρηματοδότηση: «Σπίτι μου ΙΙ» και επισκευαστικά',
      body: `Για αγορά πρώτης κατοικίας (νέοι/νέα ζευγάρια) το «Σπίτι μου ΙΙ» δίνει άτοκο ή χαμηλότοκο τμήμα δανείου με κριτήρια. Για ανακαίνιση υπάρχουν επισκευαστικά δάνεια· το «Ανακαινίζω 2026» αφορά πλέον μόνο όσους έχουν ήδη βεβαίωση επιλεξιμότητας. Στο εργαλείο Δάνεια βλέπεις επιλεξιμότητα και σύγκριση δόσης πριν πας στην τράπεζα.`,
      refer: 'bank', linkLabel: 'Σπίτι μου ΙΙ (gov.gr)', linkHref: SRC.spitiMou,
    })
  } else if (!input.hasLoan) {
    items.push({
      id: 'loan-idea', tone: 'insight',
      title: 'Χρηματοδότηση: σύγκριση τραπεζών και επισκευαστικά',
      body: `Για αγορά πρώτης κατοικίας σύγκρινε τις τράπεζες με βάση το συνολικό κόστος του δανείου, όχι μόνο το επιτόκιο. ${spitiMouClosedSentence(today)} Για ανακαίνιση υπάρχουν επισκευαστικά δάνεια· το «Ανακαινίζω 2026» αφορά πλέον μόνο όσους έχουν ήδη βεβαίωση επιλεξιμότητας. Στο εργαλείο Δάνεια βλέπεις σύγκριση δόσης πριν πας στην τράπεζα.`,
      refer: 'bank',
    })
  } else if ((input.loanInterestYear ?? 0) > 0 && !business) {
    items.push({
      id: 'loan-interest-nondeduct', tone: 'caution',
      title: 'Οι τόκοι δανείου δεν εκπίπτουν για ιδιώτη',
      body: `Για φυσικό πρόσωπο με ενοίκια, οι τόκοι στεγαστικού ΔΕΝ μειώνουν τη φορολογητέα βάση, μειώνουν μόνο το ταμείο. Αν το χαρτοφυλάκιο μεγαλώνει, η επιχειρηματική δομή (όπου τόκοι & αποσβέσεις εκπίπτουν) μπορεί να αλλάξει την εικόνα. Χρειάζεται προσεκτική σύγκριση.`,
      refer: 'accountant', linkLabel: 'Μισθώσεις ακινήτων (ΑΑΔΕ)', linkHref: SRC.aadeRentals,
    })
  }

  // 6) Δομή δραστηριότητας: ατομική vs νομικό πρόσωπο (holding) / μεσιτικό.
  const highActivity = input.propertyCount >= 3 || input.grossIncome >= 30000 || shortterm
  if (highActivity && !business) {
    items.push({
      id: 'structure', tone: 'insight',
      title: 'Δομή αξιοποίησης: ιδιώτης, ατομική ή εταιρεία;',
      body: `Με ${input.propertyCount} ακίνητα και έσοδα ${eur(input.grossIncome)}, αξίζει να εξεταστεί αν συμφέρει να παραμείνεις ιδιώτης (κλίμακα ενοικίων), να ανοίξεις ατομική επιχείρηση (κλίμακα άρθρου 15, έκπτωση εξόδων/αποσβέσεων/τόκων) ή νομικό πρόσωπο / holding (σταθερό 22% + διανομή). Καθένα έχει διαφορετικό φόρο, ασφαλιστικές εισφορές, κόστος και ευθύνη. Δεν υπάρχει «σωστό» χωρίς την πλήρη εικόνα.`,
      refer: 'accountant', linkLabel: 'Έναρξη επιχείρησης (gov.gr)', linkHref: SRC.business,
    })
  } else if (business && input.businessForm === 'sole' && input.taxableIncome >= 40000) {
    items.push({
      id: 'structure-company', tone: 'insight',
      title: 'Ατομική έναντι νομικού προσώπου σε υψηλά κέρδη',
      body: `Με καθαρά κέρδη ${eur(input.taxableIncome)}, η ατομική επιχείρηση μπαίνει στα υψηλά κλιμάκια (έως 44%), ενώ ένα νομικό πρόσωπο (π.χ. ΙΚΕ) φορολογείται με 22%, με κόστος διανομής μερίσματος και λειτουργίας. Πάνω από ένα όριο κερδών η εταιρική μορφή συχνά συμφέρει· η ισορροπία εξαρτάται από το αν αναλαμβάνεις τα κέρδη ή τα επανεπενδύεις.`,
      refer: 'accountant', linkLabel: 'Έναρξη επιχείρησης (gov.gr)', linkHref: SRC.business,
    })
  }

  // 7) Βελτιστοποίηση: συνιδιοκτησία/κατανομή εισοδήματος στα κλιμάκια (φυσικό πρόσωπο).
  const marg = business ? 0 : marginalRate(input.taxableIncome, RENTAL_TAX_BRACKETS_2026)
  if (!business && marg >= 0.35 && input.propertyCount >= 1) {
    items.push({
      id: 'income-split', tone: 'insight',
      title: 'Κατανομή εισοδήματος στα κλιμάκια',
      body: `Το οριακό κλιμάκιο είναι ${Math.round(marg * 100)}%. Επειδή η κλίμακα είναι προοδευτική, η κατανομή της κυριότητας/επικαρπίας σε περισσότερα πρόσωπα (π.χ. σύζυγο) ή η αξιοποίηση ζημιών/απαλλαγών μπορεί να μειώσει τον μέσο συντελεστή, πάντα νόμιμα και με ουσία, όχι εικονικά. Απαιτεί εξέταση της συνολικής οικογενειακής εικόνας.`,
      refer: 'accountant', linkLabel: 'Φορολογία εισοδήματος (ΑΑΔΕ)', linkHref: SRC.aadeIncome,
    })
  }

  // 8) Ασφάλιση ακινήτου, προστασία εισοδήματος/περιουσίας.
  items.push({
    id: 'insurance', tone: 'action',
    title: 'Ασφάλιση ακινήτου και απώλειας ενοικίου',
    body: `Ασφαλιστήριο πυρός/σεισμού και κάλυψη απώλειας ενοικίου προστατεύουν τόσο την περιουσία όσο και τη ροή εσόδων σε ζημιά ή αφερεγγυότητα μισθωτή. Για επαγγελματική δομή, τα ασφάλιστρα ακινήτου εκπίπτουν ως έξοδο.`,
  })

  // 9) Επικαιρότητα 2026: κρίσιμοι νέοι κανόνες ανά καθεστώς (από τη βάση updates2026).
  if (longterm) {
    const u = upd('rent-bank-payment')
    if (u) items.push({ id: u.id, tone: 'caution', title: u.title, body: u.summary, refer: 'accountant', linkLabel: u.sourceLabel, linkHref: u.sourceHref })
  }
  if (shortterm) {
    const u = upd('ama-red-zones')
    if (u) items.push({ id: u.id, tone: 'caution', title: u.title, body: u.summary, refer: 'accountant', linkLabel: u.sourceLabel, linkHref: u.sourceHref })
  }

  // Ταξινόμηση: opportunity/action πρώτα (πρακτική αξία), μετά insight, μετά caution.
  const order: Record<AdvisoryTone, number> = { opportunity: 0, action: 1, insight: 2, caution: 3 }
  items.sort((a, b) => order[a.tone] - order[b.tone])
  return items.slice(0, limit)
}
