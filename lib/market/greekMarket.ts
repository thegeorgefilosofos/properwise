// ═══════════════════════════════════════════════════════════════════════════
// ΔΕΔΟΜΕΝΑ ΑΓΟΡΑΣ ΑΚΙΝΗΤΩΝ ΕΛΛΑΔΑΣ — πραγματικά, με πηγές (Ιούλιος 2026).
// ---------------------------------------------------------------------------
// Πηγές: Τράπεζα Ελλάδος (δείκτες τιμών κατοικιών), ΕΛΣΤΑΤ (ΔΤΚ/ενοίκια),
// Πηγές: Global Property Guide, εκθέσεις Spitogatos, AirDNA/AirROI/Airbtics
// (βραχυχρόνια), Eurostat, Trading Economics, ATHEX, World Gold Council.
//
// ΣΗΜΕΙΩΣΗ ΑΚΡΙΒΕΙΑΣ: οι ΑΠΟΔΟΣΕΙΣ (%) είναι διασταυρωμένες από πολλές πηγές και
// αξιόπιστες. Οι τιμές € ανά τετραγωνικό είναι ΕΝΔΕΙΚΤΙΚΑ ΕΥΡΗ αγοράς (μεγάλη διακύμανση εντός
// κάθε περιοχής) — για ακριβή εκτίμηση χρησιμοποίησε αντικειμενικές αξίες/εκτιμητή.
// ΠΑΡΕΛΘΟΥΣΕΣ ΑΠΟΔΟΣΕΙΣ ΔΕΝ ΕΓΓΥΩΝΤΑΙ ΜΕΛΛΟΝΤΙΚΕΣ.
// ═══════════════════════════════════════════════════════════════════════════

import { MYAADE } from '../tax/aade'
import { fe, fn, fp, fpRate, grDate, grDateOf } from '../core/format'
import { FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '../billing/greekTax'
import { PRESUMPTIVE_DEDUCTION_RATE } from '../billing/presumptive'
import { ENFIA_REDUCTIONS } from '../billing/enfia'
import { RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_FROM, RENO_39B_TO } from '../accounting/renovation39b'
import { ANAK_CAP, ANAK_CAP_TEXT, ANAK_OTHER_TEXT, ANAK_RATES_TEXT, ANAK_SCOPE_TEXT, ANAK_OBLIGATION_TEXT, ANAK_STATUS_TEXT, ANAK_HREF, ANAK_CLOSED_ON } from '../accounting/anakainisi2026'
import { athensToday } from '../core/time'

// ΟΙ ΠΗΓΕΣ ΟΝΟΜΑΖΟΝΤΑΝ ΔΥΟ ΦΟΡΕΣ, ΤΗ ΜΙΑ ΑΚΡΙΒΩΣ ΠΑΝΩ ΑΠΟ ΤΗΝ ΑΛΛΗ: μέσα σε
// αυτή την παρένθεση και αμέσως από κάτω ως σύνδεσμοι. Η επανάληψη δεν ήταν
// μόνο περιττή — μακραίνοντας τις ετικέτες των συνδέσμων τούς έσπρωχνε σε
// δεύτερη γραμμή. Τα ονόματα ζουν πλέον ΜΟΝΟ στους συνδέσμους, όπου και
// πατιούνται· η δήλωση λέει αυτό που της αναλογεί, δηλαδή τι ΔΕΝ είναι.
export const MARKET_DISCLAIMER =
  'Ενδεικτικά στοιχεία αγοράς από δημόσιες πηγές. Οι τιμές διαφέρουν ανά ακίνητο και θέση. Παρελθούσες αποδόσεις δεν εγγυώνται μελλοντικές. Δεν αποτελεί επενδυτική συμβουλή.'

export const MARKET_DATA_ASOF = 'Ιούλιος 2026'

// ── Η ΑΝΑΣΤΟΛΗ ΝΕΩΝ ΑΜΑ ΣΤΗ ΘΕΣΣΑΛΟΝΙΚΗ: ΜΙΑ ΠΗΓΗ ΓΙΑ ΕΦΑΡΜΟΓΗ ΚΑΙ ΟΔΗΓΟΥΣ ──────
// ΠΗΓΗ: άρθρο 111 παρ. 2Β ν. 4446/2016, όπως προστέθηκε με το άρθρο 5 παρ. 2
// ν. 5313/2026 (ΦΕΚ Α΄ 102/25.06.2026)· κοινοποίηση με την εγκύκλιο ΑΑΔΕ
// Ο.3029/2026. Η ίδια διάταξη προσθέτει την παρ. 2Γ (διαγραφή σε μεταβίβαση εν
// ζωή στις ζώνες της αναστολής). Επαληθεύτηκε 06/10/2026.
//
// ΤΟ ΕΥΡΟΣ ΑΥΤΟΥΣΙΟ ΑΠΟ ΤΟΥΣ ΟΔΗΓΟΥΣ: Α΄ Δημοτική Κοινότητα Θεσσαλονίκης, από
// 01/07/2026. Οι οδηγοί (vraxyxronia-ama-prodiagrafes-2026,
// airbnb-takk-2026) γράφουν το μέτρο από αυτή τη σταθερά και το
// lib/market/redZones.test.ts ελέγχει ότι το updates2026.ts λέει το ίδιο.
//
// Η ΛΗΞΗ ΚΑΙ ΤΩΝ ΔΥΟ ΖΩΝΩΝ ΕΙΝΑΙ ΠΛΕΟΝ 31/12/2027 (26/12/2026). ΚΥΑ 216515 ΕΞ
// 2026, ΦΕΚ Β΄ 7842/23.12.2026, άρθρο μόνο (σελ. 84632): «Από την 1η Ιανουαρίου
// 2025 έως την 31η Δεκεμβρίου 2027 δεν επιτρέπεται η εγγραφή για πρώτη φορά στο
// Μητρώο Ακινήτων Βραχυχρόνιας Διαμονής για ακίνητα που βρίσκονται στο 1ο, 2ο
// και 3ο Δημοτικό Διαμέρισμα του Δήμου Αθηναίων και από την 1η Ιουλίου 2026 έως
// την 31η Δεκεμβρίου 2027 δεν επιτρέπεται η εγγραφή για πρώτη φορά […] για
// ακίνητα που βρίσκονται στην Α’ Δημοτική Κοινότητα του Δήμου Θεσσαλονίκης.»
// Ισχύς από τη δημοσίευση. Διαβάστηκε 26.12.2026 ΑΠΟ ΕΡΓΑΛΕΙΟ (pdftotext) στο
// PDF του api.et.gr. Ήταν 31/12/2026 και στις δύο σταθερές.
const STR_FREEZE_EXTENSION = { extension: 'ΚΥΑ 216515 ΕΞ 2026', fek: 'ΦΕΚ Β΄ 7842/23.12.2026', to: '2027-12-31' } as const
const THESS_LAW = 'ν. 5313/2026'
const THESS_ARTICLE = '5 παρ. 2'
export const THESS_STR_FREEZE = {
  /** Η περιοχή, στην αιτιατική: «στην …». */
  area: 'Α΄ Δημοτική Κοινότητα Θεσσαλονίκης',
  /** Η ίδια, στη γενική: «πάγωμα …». */
  areaGen: 'Α΄ Δημοτικής Κοινότητας Θεσσαλονίκης',
  from: '2026-07-01',
  to: STR_FREEZE_EXTENSION.to,
  provision: 'άρθρο 111 παρ. 2Β ν. 4446/2016',
  /** Το άρθρο του ν. 5313/2026 που πρόσθεσε τις παρ. 2Β και 2Γ, χωρίς τη λέξη «άρθρο». */
  article: THESS_ARTICLE,
  law: THESS_LAW,
  addedBy: `άρθρο ${THESS_ARTICLE} ${THESS_LAW}`,
  fek: 'ΦΕΚ Α΄ 102/25.06.2026',
  /** Η ΚΥΑ που παρέτεινε τη λήξη και το ΦΕΚ της. */
  extension: STR_FREEZE_EXTENSION.extension,
  extensionFek: STR_FREEZE_EXTENSION.fek,
  circular: 'Ο.3029/2026',
} as const

// ── Η ΑΝΑΣΤΟΛΗ ΝΕΩΝ ΑΜΑ ΣΤΟ ΚΕΝΤΡΟ ΤΗΣ ΑΘΗΝΑΣ: Η ΙΔΙΑ ΣΤΑΘΕΡΑ ΓΙΑ ΤΗ ΔΕΥΤΕΡΗ ΖΩΝΗ ──
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (20/10/2026). Η λήξη γραφόταν «31/12/2026» με το χέρι τρεις
// φορές στον οδηγό Airbnb (μαζί με την ερώτηση του JSON-LD) και εδώ, στη
// σημείωση του κέντρου, ενώ η Θεσσαλονίκη είχε ήδη σταθερά. Αν δοθεί παράταση,
// κάθε σημείο θα έλεγε άλλο. ΠΗΓΗ, όπως την έχουν ήδη οι οδηγοί και το
// lib/legal/validity.ts (`str-freeze`): άρθρο 111 παρ. 2Α ν. 4446/2016, όπως
// προστέθηκε με το άρθρο 29 παρ. 1 ν. 5162/2024· παράταση ως 31.12.2026 με την
// ΚΥΑ 225563 ΕΞ 2025 (ΦΕΚ Β΄ 7200/31.12.2025) και ως 31.12.2027 με την ΚΥΑ
// 216515 ΕΞ 2026 (`STR_FREEZE_EXTENSION`, πιο πάνω). Ο οδηγός ΑΜΑ τη διαβάζει
// ήδη (δημοσιεύτηκε 27/10/2026).
export const ATHENS_STR_FREEZE = {
  /** Η περιοχή, όπως τη γράφουν οι οδηγοί: «στο …». */
  area: '1ο, 2ο και 3ο δημοτικό διαμέρισμα της Αθήνας',
  to: STR_FREEZE_EXTENSION.to,
  provision: 'άρθρο 111 παρ. 2Α ν. 4446/2016',
  addedBy: 'άρθρο 29 παρ. 1 ν. 5162/2024',
  extension: STR_FREEZE_EXTENSION.extension,
  fek: STR_FREEZE_EXTENSION.fek,
} as const

/** Η προειδοποίηση των δεδομένων αγοράς, από την ίδια σταθερά με τους οδηγούς. */
const THESS_FREEZE_NOTE =
  `Στην ${THESS_STR_FREEZE.area} δεν γράφεται ακίνητο για πρώτη φορά στο Μητρώο Βραχυχρόνιας από ${grDate(THESS_STR_FREEZE.from)} έως ${grDate(THESS_STR_FREEZE.to)} (${THESS_STR_FREEZE.law}, παράταση με την ${THESS_STR_FREEZE.extension}). Έλεγξε σε ποια ανήκει το ακίνητο.`

// ── Απόδοση/τιμές ανά περιοχή (μακροχρόνια μίσθωση, μεικτή απόδοση) ──────────
export type RegionTag = 'metro' | 'airport' | 'port' | 'island' | 'city' | 'suburb' | 'center' | 'tourist'
export interface RegionYield {
  key: string
  label: string
  region: string              // γεωγραφικό διαμέρισμα / περιφέρεια
  pricePerSqm: [number, number] // ενδεικτικό εύρος € ανά τετραγωνικό (αγορά)
  rentPerSqm: [number, number]  // ενδεικτικό εύρος € ανά τετραγωνικό τον μήνα
  grossYield: number          // τυπική μεικτή απόδοση % (μακροχρόνια)
  tags: RegionTag[]
  note: string
  typicalPerSqm?: number      // τυπική € ανά τετραγωνικό για εκτίμηση αξίας σε ασύμμετρες ζώνες (αλλιώς μέσος εύρους)
}

// Οι μεικτές αποδόσεις είναι διασταυρωμένες (Global Property Guide / Investropa /
// AirROI 2025-2026). Τα € ανά τετραγωνικό ενδεικτικά εύρη αγοράς (Spitogatos-τύπου).
// Οι αποδόσεις είναι ΜΑΚΡΟΧΡΟΝΙΑΣ μίσθωσης (μεικτές). Η βραχυχρόνια είναι χωριστά
// (SHORT_TERM) — στα νησιά η βραχυχρόνια είναι πολύ υψηλότερη από τη μακροχρόνια.
export const REGIONS: RegionYield[] = [
  // Οργανωμένα ανά περιφέρεια (συνεχόμενα) — η λίστα εμφανίζεται ομαδοποιημένη στο πεδίο επιλογής.
  // ── Αττική (Global Property Guide: Αθήνα 5,4% μέσος) ──
  { key: 'ath_center', label: 'Κέντρο Αθήνας', region: 'Αττική', pricePerSqm: [2100, 3800], rentPerSqm: [10, 16], grossYield: 5.0, tags: ['center', 'metro', 'city'], note: 'Κυψέλη 5,4% έως 7,3% · Εξάρχεια περίπου 4,9% · Παγκράτι περίπου 4,3% · Κουκάκι 3% έως 4,4%.' },
  { key: 'ath_kolonaki', label: 'Κολωνάκι (προνομιακή ζώνη)', region: 'Αττική', pricePerSqm: [4500, 8900], rentPerSqm: [15, 22], grossYield: 3.7, tags: ['center', 'metro', 'city'], typicalPerSqm: 5400, note: 'Προνομιακό κέντρο (περίπου 5.400€ ανά τετραγωνικό): υψηλές αξίες, χαμηλή % απόδοση αλλά ισχυρή διατήρηση αξίας και ζήτηση Golden Visa.' },
  { key: 'ath_south', label: 'Νότια προάστια', region: 'Αττική', pricePerSqm: [3700, 7600], rentPerSqm: [13, 21], grossYield: 3.6, tags: ['suburb', 'metro'], note: 'Γλυφάδα 3,8% · Βούλα 3,3% · Ελληνικό 3,5%: το ακριβότερο της Ελλάδας (Βουλιαγμένη περίπου 7.586€ ανά τετραγωνικό). Χαμηλή % απόδοση, κορυφαία ανατίμηση (The Ellinikon).' },
  { key: 'ath_north', label: 'Βόρεια προάστια', region: 'Αττική', pricePerSqm: [2800, 5000], rentPerSqm: [11, 17], grossYield: 4.0, tags: ['suburb', 'metro'], note: 'Κηφισιά, Μαρούσι, Χαλάνδρι: οικογενειακή ζήτηση, μετρό Γρ. 3. Ζώνη Μετρό Γρ. 4 (Γαλάτσι/Ζωγράφου) με ισχυρή άνοδο.' },
  { key: 'ath_west', label: 'Δυτικά προάστια', region: 'Αττική', pricePerSqm: [1400, 2450], rentPerSqm: [9, 11], grossYield: 5.8, tags: ['suburb', 'metro', 'city'], note: 'Περιστέρι, Αιγάλεω (Παν. Δυτ. Αττικής), Ίλιον: προσιτές τιμές, υψηλή % απόδοση 5,4% έως 6,5%· ταχεία άνοδος 2025 (Περιστέρι +22%).' },
  { key: 'piraeus', label: 'Πειραιάς', region: 'Αττική', pricePerSqm: [1700, 2900], rentPerSqm: [9, 12], grossYield: 5.0, tags: ['port', 'metro', 'city'], note: 'Μεγαλύτερο λιμάνι + μετρό (Γρ. 3, 2022): +83,8% τιμές από το 2019 ως το 2024, η κορυφή της Αττικής. Απόδοση 4,8% έως 7,5%, ισχυρό ξένο ενδιαφέρον.' },
  { key: 'east_attica', label: 'Ανατολική Αττική', region: 'Αττική', pricePerSqm: [1800, 3200], rentPerSqm: [8, 12], grossYield: 4.8, tags: ['airport', 'suburb'], note: 'Παλλήνη, Ραφήνα, Αρτέμιδα: κοντά στο αεροδρόμιο (Ελ. Βενιζέλος, Γρ. 3), αναπτυσσόμενη ζήτηση.' },
  // ── Κεντρική Μακεδονία ──
  { key: 'thess_center', label: 'Κέντρο Θεσσαλονίκης', region: 'Κεντρική Μακεδονία', pricePerSqm: [2000, 3000], rentPerSqm: [9, 11], grossYield: 4.4, tags: ['center', 'city', 'port'], note: `Λαδάδικα, Άνω Πόλη: μεγάλη φοιτητική ζήτηση (ΑΠΘ), μετρό 2024. ${THESS_FREEZE_NOTE}` },
  { key: 'thess_kalamaria', label: 'Καλαμαριά / Ανατολικά Θεσσαλονίκης', region: 'Κεντρική Μακεδονία', pricePerSqm: [2500, 4700], rentPerSqm: [8, 10], grossYield: 3.3, tags: ['suburb', 'city'], note: 'Καλαμαριά (ακριβότερη), Πανόραμα, Πυλαία: premium προαστιακή ζώνη· επέκταση μετρό περίπου 2026. Χαμηλή % απόδοση, υψηλές αξίες.' },
  { key: 'katerini', label: 'Κατερίνη / Πιερία', region: 'Κεντρική Μακεδονία', pricePerSqm: [1000, 1500], rentPerSqm: [5, 6], grossYield: 5.3, tags: ['city', 'tourist'], note: 'Κοντά στον Όλυμπο και την Παραλία Κατερίνης: παραθεριστική ζήτηση, εγγύτητα στη Θεσσαλονίκη.' },
  { key: 'halkidiki', label: 'Χαλκιδική', region: 'Κεντρική Μακεδονία', pricePerSqm: [1600, 2600], rentPerSqm: [7, 10], grossYield: 4.9, tags: ['tourist', 'suburb'], note: 'Κορυφαίος παραθεριστικός προορισμός Βορείου Ελλάδας (Κασσάνδρα/Σιθωνία), εγγύτητα Θεσσαλονίκης, ισχυρή βραχυχρόνια. Χαμηλότερη μακροχρόνια % απόδοση.' },
  { key: 'edessa', label: 'Έδεσσα / Γιαννιτσά', region: 'Κεντρική Μακεδονία', pricePerSqm: [800, 1200], rentPerSqm: [4, 6], grossYield: 6.0, tags: ['city', 'tourist'], note: 'Πρωτεύουσα Πέλλας, καταρράκτες/τουρισμός. Χαμηλές τιμές, σταθερή τοπική ζήτηση.' },
  { key: 'veroia', label: 'Βέροια / Ημαθία', region: 'Κεντρική Μακεδονία', pricePerSqm: [800, 1200], rentPerSqm: [4, 6], grossYield: 6.0, tags: ['city'], note: 'Ιστορική πόλη, χαμηλές τιμές, σταθερή τοπική ζήτηση.' },
  // ── Δυτική Μακεδονία ──
  { key: 'kozani', label: 'Κοζάνη', region: 'Δυτική Μακεδονία', pricePerSqm: [900, 1300], rentPerSqm: [5, 6], grossYield: 6.0, tags: ['city'], note: 'Πανεπιστήμιο Δυτικής Μακεδονίας. Μετάβαση από τη λιγνιτική οικονομία· προσοχή στη ζήτηση μεσοπρόθεσμα.' },
  { key: 'kastoria', label: 'Καστοριά', region: 'Δυτική Μακεδονία', pricePerSqm: [800, 1200], rentPerSqm: [4, 5], grossYield: 5.4, tags: ['city', 'tourist'], note: 'Λίμνη, γουνοποιία, τουρισμός. Μικρή αγορά με εποχική ζήτηση.' },
  { key: 'florina', label: 'Φλώρινα', region: 'Δυτική Μακεδονία', pricePerSqm: [800, 1200], rentPerSqm: [4, 6], grossYield: 6.0, tags: ['city', 'tourist'], note: 'Πανεπιστημιακό τμήμα + Πρέσπες/χιονοδρομικά. Χαμηλό κόστος, φοιτητική και εποχική ζήτηση.' },
  { key: 'grevena', label: 'Γρεβενά', region: 'Δυτική Μακεδονία', pricePerSqm: [700, 1100], rentPerSqm: [4, 5], grossYield: 6.0, tags: ['city'], note: 'Ορεινή πρωτεύουσα νομού (Βασιλίτσα). Πολύ προσιτές τιμές, τοπική ζήτηση.' },
  // ── Ανατολική Μακεδονία & Θράκη ──
  { key: 'kavala', label: 'Καβάλα', region: 'Ανατολική Μακεδονία και Θράκη', pricePerSqm: [900, 1400], rentPerSqm: [5, 7], grossYield: 6.2, tags: ['city', 'port'], note: 'Λιμάνι, αμφιθεατρική πόλη, πύλη προς Θάσο. Καλή απόδοση, χαμηλό κόστος εισόδου.' },
  { key: 'serres', label: 'Σέρρες', region: 'Ανατολική Μακεδονία και Θράκη', pricePerSqm: [700, 1100], rentPerSqm: [4, 6], grossYield: 6.5, tags: ['city'], note: 'Πανεπιστημιακό τμήμα, πολύ προσιτές τιμές, από τις υψηλότερες αποδόσεις της χώρας.' },
  { key: 'drama', label: 'Δράμα', region: 'Ανατολική Μακεδονία και Θράκη', pricePerSqm: [800, 1200], rentPerSqm: [4, 6], grossYield: 6.0, tags: ['city'], note: 'Μικρή, σταθερή αγορά. Χαμηλές τιμές, τοπική ζήτηση.' },
  { key: 'xanthi', label: 'Ξάνθη', region: 'Ανατολική Μακεδονία και Θράκη', pricePerSqm: [800, 1200], rentPerSqm: [5, 6], grossYield: 6.5, tags: ['city'], note: 'Δημοκρίτειο Πανεπιστήμιο: ισχυρή φοιτητική ζήτηση, υψηλή απόδοση, χαμηλό κόστος.' },
  { key: 'komotini', label: 'Κομοτηνή', region: 'Ανατολική Μακεδονία και Θράκη', pricePerSqm: [750, 1150], rentPerSqm: [5, 6], grossYield: 6.8, tags: ['city'], note: 'Έδρα Δημοκρίτειου Πανεπιστημίου, μεγάλος φοιτητικός πληθυσμός. Από τις κορυφαίες αποδόσεις.' },
  { key: 'alexandroupoli', label: 'Αλεξανδρούπολη', region: 'Ανατολική Μακεδονία και Θράκη', pricePerSqm: [1100, 1600], rentPerSqm: [5, 7], grossYield: 5.3, tags: ['city', 'port', 'airport'], note: 'Λιμάνι, αεροδρόμιο, γεωπολιτική/ενεργειακή σημασία (FSRU). Ανερχόμενη ζήτηση.' },
  // ── Θεσσαλία ──
  { key: 'larissa', label: 'Λάρισα', region: 'Θεσσαλία', pricePerSqm: [1170, 1335], rentPerSqm: [8, 9], grossYield: 7.0, tags: ['city'], note: 'Από τις υψηλότερες αποδόσεις Ελλάδας: πολύ χαμηλές τιμές (περίπου 1.333€ ανά τετραγωνικό), ενοίκια που ανεβαίνουν ταχύτερα, φοιτητές/νοσοκομείο.' },
  { key: 'volos', label: 'Βόλος', region: 'Θεσσαλία', pricePerSqm: [1430, 1710], rentPerSqm: [7, 8], grossYield: 5.4, tags: ['city', 'port'], note: 'Παν. Θεσσαλίας + λιμάνι + πύλη Πηλίου/Σποράδων. Απόδοση συμπιέζεται (τιμές +18% ενώ ενοίκια σταθερά).' },
  { key: 'trikala', label: 'Τρίκαλα', region: 'Θεσσαλία', pricePerSqm: [900, 1300], rentPerSqm: [5, 6], grossYield: 6.0, tags: ['city'], note: 'Από τις πιο βιώσιμες πόλεις της χώρας. Χαμηλές τιμές, σταθερή ζήτηση κατοικίας.' },
  { key: 'karditsa', label: 'Καρδίτσα', region: 'Θεσσαλία', pricePerSqm: [800, 1200], rentPerSqm: [4, 6], grossYield: 6.0, tags: ['city'], note: 'Πεδινή θεσσαλική πόλη, πολύ προσιτές τιμές, υψηλή % απόδοση με χαμηλό κόστος εισόδου.' },
  { key: 'sporades', label: 'Σκιάθος / Σκόπελος (Σποράδες)', region: 'Θεσσαλία', pricePerSqm: [1800, 3000], rentPerSqm: [8, 12], grossYield: 5.0, tags: ['island', 'tourist', 'airport'], note: 'Σποράδες με αεροδρόμιο (Σκιάθος): ισχυρός τουρισμός πακέτων, έντονη εποχικότητα. Πρόσβαση από Βόλο/Άγιο Κωνσταντίνο.' },
  // ── Ήπειρος ──
  { key: 'ioannina', label: 'Ιωάννινα', region: 'Ήπειρος', pricePerSqm: [1700, 1880], rentPerSqm: [8, 9], grossYield: 5.5, tags: ['city'], note: 'Πανεπιστήμιο + Πανεπιστημιακό Νοσοκομείο: ισχυρή, σταθερή φοιτητική ζήτηση. Ανερχόμενος τουρισμός (Ζαγόρι/Βίκος).' },
  { key: 'preveza', label: 'Πρέβεζα / Άρτα', region: 'Ήπειρος', pricePerSqm: [1200, 1800], rentPerSqm: [6, 8], grossYield: 5.5, tags: ['city', 'port', 'airport', 'tourist'], note: 'Αεροδρόμιο Ακτίου, Αμβρακικός, ακτές. Τουριστική και τοπική ζήτηση.' },
  { key: 'igoumenitsa', label: 'Ηγουμενίτσα / Θεσπρωτία', region: 'Ήπειρος', pricePerSqm: [1100, 1600], rentPerSqm: [5, 7], grossYield: 5.3, tags: ['city', 'port'], note: 'Δυτική πύλη προς Ιταλία (λιμάνι), Εγνατία Οδός. Πρόσβαση σε Σύβοτα/Πάργα, ανερχόμενη ζήτηση.' },
  // ── Στερεά Ελλάδα ──
  { key: 'lamia', label: 'Λαμία', region: 'Στερεά Ελλάδα', pricePerSqm: [1000, 1450], rentPerSqm: [5, 7], grossYield: 5.9, tags: ['city'], note: 'Κόμβος στον άξονα Αθήνα–Θεσσαλονίκη + Πανεπιστήμιο Θεσσαλίας. Σταθερή ζήτηση, καλή απόδοση.' },
  { key: 'chalkida', label: 'Χαλκίδα / Εύβοια', region: 'Στερεά Ελλάδα', pricePerSqm: [1300, 1900], rentPerSqm: [6, 8], grossYield: 5.3, tags: ['city', 'port'], note: 'Μία ώρα από την Αθήνα: ζήτηση από μετακινούμενους και παραθεριστές. Παραλιακό μέτωπο.' },
  { key: 'livadeia', label: 'Λιβαδειά / Θήβα', region: 'Στερεά Ελλάδα', pricePerSqm: [900, 1300], rentPerSqm: [5, 6], grossYield: 6.0, tags: ['city'], note: 'Πρωτεύουσα Βοιωτίας, βιομηχανική ζώνη Οινοφύτων/Θήβας, εγγύτητα στην Αθήνα. Χαμηλό κόστος εισόδου.' },
  { key: 'karpenisi', label: 'Καρπενήσι / Ευρυτανία', region: 'Στερεά Ελλάδα', pricePerSqm: [1100, 1600], rentPerSqm: [5, 7], grossYield: 5.3, tags: ['city', 'tourist'], note: 'Χειμερινός ορεινός τουρισμός (Βελούχι). Έντονη εποχική ζήτηση, μικρή αγορά.' },
  // ── Δυτική Ελλάδα ──
  { key: 'patras', label: 'Πάτρα', region: 'Δυτική Ελλάδα', pricePerSqm: [1300, 1700], rentPerSqm: [8, 9], grossYield: 5.9, tags: ['city', 'port'], note: 'Πανεπιστήμιο Πατρών + λιμάνι Αδριατικής: μεγάλη φοιτητική ζήτηση, περίπου 1.646€ ανά τετραγωνικό, απόδοση 5% έως 7%.' },
  { key: 'pyrgos', label: 'Πύργος / Ηλεία', region: 'Δυτική Ελλάδα', pricePerSqm: [800, 1200], rentPerSqm: [4, 6], grossYield: 6.0, tags: ['city'], note: 'Κοντά στην Αρχαία Ολυμπία και τις ακτές Κυλλήνης. Χαμηλό κόστος εισόδου, υψηλή απόδοση.' },
  { key: 'agrinio', label: 'Αγρίνιο / Μεσολόγγι', region: 'Δυτική Ελλάδα', pricePerSqm: [800, 1200], rentPerSqm: [4, 6], grossYield: 6.0, tags: ['city'], note: 'Μεγαλύτερη πόλη Αιτωλοακαρνανίας. Χαμηλές τιμές, σταθερή ζήτηση.' },
  // ── Πελοπόννησος ──
  { key: 'kalamata', label: 'Καλαμάτα', region: 'Πελοπόννησος', pricePerSqm: [1300, 1900], rentPerSqm: [6, 8], grossYield: 5.3, tags: ['city', 'port', 'airport', 'tourist'], note: 'Λιμάνι + αεροδρόμιο + Πανεπιστήμιο Πελοποννήσου. Παραλιακή ανάπτυξη, ισχυρή εποχική ζήτηση, σταθερή φοιτητική βάση.' },
  { key: 'tripoli', label: 'Τρίπολη / Αρκαδία', region: 'Πελοπόννησος', pricePerSqm: [900, 1300], rentPerSqm: [5, 6], grossYield: 6.0, tags: ['city'], note: 'Διοικητικό κέντρο Αρκαδίας + Πανεπιστήμιο. Χαμηλές τιμές, σταθερή ζήτηση, καλή απόδοση.' },
  { key: 'corinth', label: 'Κόρινθος', region: 'Πελοπόννησος', pricePerSqm: [1100, 1600], rentPerSqm: [5, 7], grossYield: 5.3, tags: ['city', 'port'], note: 'Προαστιακός σιδηρόδρομος προς Αθήνα: ζήτηση από μετακινούμενους. Λιμάνι, βιομηχανική ζώνη.' },
  { key: 'nafplio', label: 'Ναύπλιο / Άργος', region: 'Πελοπόννησος', pricePerSqm: [1600, 2600], rentPerSqm: [7, 10], grossYield: 4.8, tags: ['tourist', 'port'], note: 'Κορυφαίος προορισμός σαββατοκύριακου. Υψηλές αξίες στην Παλιά Πόλη, ισχυρή βραχυχρόνια, χαμηλότερη % απόδοση.' },
  { key: 'sparti', label: 'Σπάρτη / Λακωνία', region: 'Πελοπόννησος', pricePerSqm: [900, 1300], rentPerSqm: [5, 6], grossYield: 6.0, tags: ['city'], note: 'Διοικητικό κέντρο Λακωνίας, εγγύτητα σε Μυστρά/Ταΰγετο. Χαμηλές τιμές, σταθερή τοπική ζήτηση.' },
  // ── Ιόνια Νησιά ──
  { key: 'corfu', label: 'Κέρκυρα', region: 'Ιόνια Νησιά', pricePerSqm: [2000, 3500], rentPerSqm: [9, 14], grossYield: 4.6, tags: ['island', 'tourist', 'airport'], note: 'Δημοφιλής τουριστικός προορισμός, διεθνές αεροδρόμιο, ισχυρή βραχυχρόνια.' },
  { key: 'zakynthos', label: 'Ζάκυνθος', region: 'Ιόνια Νησιά', pricePerSqm: [1600, 2600], rentPerSqm: [7, 11], grossYield: 5.0, tags: ['island', 'tourist', 'airport'], note: 'Δημοφιλής προορισμός πακέτων, ισχυρή βραχυχρόνια. Έντονη εποχικότητα.' },
  { key: 'kefalonia', label: 'Κεφαλονιά / Λευκάδα', region: 'Ιόνια Νησιά', pricePerSqm: [1600, 2600], rentPerSqm: [7, 10], grossYield: 4.8, tags: ['island', 'tourist', 'airport'], note: 'Υψηλής ποιότητας τουρισμός, ισχυρή βραχυχρόνια, υψηλότερες αξίες, άρα χαμηλότερη % μακροχρόνια.' },
  // ── Βόρειο Αιγαίο ──
  { key: 'lesvos', label: 'Λέσβος (Μυτιλήνη)', region: 'Βόρειο Αιγαίο', pricePerSqm: [1100, 1700], rentPerSqm: [5, 7], grossYield: 5.0, tags: ['island', 'city', 'port', 'airport'], note: 'Πανεπιστήμιο Αιγαίου + αεροδρόμιο/λιμάνι. Φοιτητική και τοπική ζήτηση, ανερχόμενος τουρισμός.' },
  { key: 'chios', label: 'Χίος', region: 'Βόρειο Αιγαίο', pricePerSqm: [1200, 1800], rentPerSqm: [5, 7], grossYield: 4.8, tags: ['island', 'port', 'airport'], note: 'Ναυτιλιακή παράδοση, σταθερή τοπική οικονομία. Μέτρια % απόδοση.' },
  { key: 'samos', label: 'Σάμος / Ικαρία', region: 'Βόρειο Αιγαίο', pricePerSqm: [1200, 1900], rentPerSqm: [6, 8], grossYield: 5.3, tags: ['island', 'tourist', 'airport'], note: 'Τουρισμός φύσης, αεροδρόμιο. Καλή εποχική βραχυχρόνια.' },
  { key: 'limnos', label: 'Λήμνος', region: 'Βόρειο Αιγαίο', pricePerSqm: [1100, 1700], rentPerSqm: [5, 7], grossYield: 5.1, tags: ['island', 'tourist', 'airport'], note: 'Ήσυχο νησί, αεροδρόμιο, ανερχόμενος τουρισμός. Μικρή αγορά, σταθερή τοπική ζήτηση.' },
  // ── Νότιο Αιγαίο (Κυκλάδες & Δωδεκάνησα· μακροχρόνια χαμηλή, βραχυχρόνια πολύ υψηλή) ──
  { key: 'mykonos', label: 'Μύκονος', region: 'Νότιο Αιγαίο', pricePerSqm: [5500, 12000], rentPerSqm: [17, 26], grossYield: 2.9, tags: ['island', 'tourist'], typicalPerSqm: 7574, note: 'Κορυφαία εμπορική αξία (περίπου 7.574€ ανά τετραγωνικό)· η μακροχρόνια % πολύ χαμηλή, αλλά έσοδα βραχυχρόνιας από 40 έως 70 χιλιάδες ευρώ τον χρόνο με ακραία εποχικότητα.' },
  { key: 'santorini', label: 'Σαντορίνη (Θήρα)', region: 'Νότιο Αιγαίο', pricePerSqm: [4200, 7500], rentPerSqm: [15, 22], grossYield: 3.8, tags: ['island', 'tourist'], typicalPerSqm: 4810, note: 'Παγκοσμίως αναγνωρίσιμη καλντέρα (περίπου 4.810€ ανά τετραγωνικό)· υψηλές αξίες, ισχυρή βραχυχρόνια, χαμηλή μακροχρόνια απόδοση.' },
  { key: 'paros_naxos', label: 'Πάρος / Νάξος', region: 'Νότιο Αιγαίο', pricePerSqm: [3500, 5000], rentPerSqm: [9, 14], grossYield: 3.0, tags: ['island', 'tourist'], note: 'Boutique νησιά, ταχεία ανατίμηση (Πάρος +108% από 2018). Μακροχρόνια απόδοση χαμηλή· βραχυχρόνια 6% έως 8% με υψηλή πληρότητα.' },
  { key: 'syros', label: 'Σύρος / Τήνος', region: 'Νότιο Αιγαίο', pricePerSqm: [2200, 3600], rentPerSqm: [9, 13], grossYield: 4.5, tags: ['island', 'tourist', 'port'], note: 'Πρωτεύουσα Κυκλάδων (Ερμούπολη): διοικητικό κέντρο + τουρισμός όλο τον χρόνο. Υψηλές αξίες.' },
  { key: 'milos_ios', label: 'Μήλος / Ίος', region: 'Νότιο Αιγαίο', pricePerSqm: [2600, 4200], rentPerSqm: [10, 14], grossYield: 4.2, tags: ['island', 'tourist'], note: 'Ανερχόμενες Κυκλάδες (Μήλος: παραλίες): ισχυρή βραχυχρόνια, ταχεία ανατίμηση. Υψηλές αξίες, άρα χαμηλότερη μακροχρόνια.' },
  { key: 'andros', label: 'Άνδρος / Κέα', region: 'Νότιο Αιγαίο', pricePerSqm: [1900, 3000], rentPerSqm: [8, 11], grossYield: 4.7, tags: ['island', 'tourist'], note: 'Κοντινές Κυκλάδες στην Αττική (Ραφήνα/Λαύριο): προορισμοί σαββατοκύριακου, ηπιότερη εποχικότητα.' },
  { key: 'rhodes', label: 'Ρόδος', region: 'Νότιο Αιγαίο', pricePerSqm: [1800, 3200], rentPerSqm: [9, 12], grossYield: 5.0, tags: ['island', 'tourist', 'airport'], note: 'Δωδεκάνησα: υψηλότερη απόδοση από Κυκλάδες (περίπου 5%), χαμηλότερες τιμές, ισχυρή σεζόν από Ιούνιο ως Σεπτέμβριο, διεθνές αεροδρόμιο.' },
  { key: 'kos', label: 'Κως', region: 'Νότιο Αιγαίο', pricePerSqm: [1800, 3000], rentPerSqm: [8, 12], grossYield: 5.0, tags: ['island', 'tourist', 'airport'], note: 'Νησί πακέτων Δωδεκανήσου, μεγάλη σεζόν, διεθνές αεροδρόμιο. Ισχυρή βραχυχρόνια.' },
  { key: 'karpathos', label: 'Κάρπαθος / Κάλυμνος', region: 'Νότιο Αιγαίο', pricePerSqm: [1500, 2400], rentPerSqm: [7, 10], grossYield: 5.2, tags: ['island', 'tourist', 'airport'], note: 'Δωδεκάνησα εκτός μαζικού τουρισμού (Κάρπαθος: windsurf· Κάλυμνος: αναρρίχηση). Χαμηλότερες τιμές, καλή απόδοση.' },
  // ── Κρήτη ──
  { key: 'heraklion', label: 'Ηράκλειο', region: 'Κρήτη', pricePerSqm: [1550, 2100], rentPerSqm: [8, 10], grossYield: 5.7, tags: ['island', 'city', 'airport', 'port'], note: 'Πανεπιστήμιο Κρήτης, αεροδρόμιο+λιμάνι: από τις κορυφαίες αποδόσεις (5,2% έως 6,4%), χαμηλές τιμές + σταθερά ενοίκια.' },
  { key: 'chania', label: 'Χανιά', region: 'Κρήτη', pricePerSqm: [2400, 3200], rentPerSqm: [8, 11], grossYield: 3.9, tags: ['island', 'tourist', 'airport'], note: 'Από τις ακριβότερες περιοχές: χαμηλότερη ΜΑΚΡΟΧΡΟΝΙΑ απόδοση, αλλά βραχυχρόνια/τουριστικά 8% έως 11% (Παλιά Πόλη).' },
  { key: 'rethymno', label: 'Ρέθυμνο', region: 'Κρήτη', pricePerSqm: [1600, 2400], rentPerSqm: [7, 9], grossYield: 4.8, tags: ['island', 'tourist', 'city'], note: 'Πανεπιστήμιο Κρήτης + ισχυρός τουρισμός. Υψηλότερες αξίες, μέτρια μακροχρόνια, δυνατή βραχυχρόνια.' },
  { key: 'agios_nikolaos', label: 'Άγιος Νικόλαος / Λασίθι', region: 'Κρήτη', pricePerSqm: [1700, 2600], rentPerSqm: [7, 10], grossYield: 4.7, tags: ['island', 'tourist'], note: 'Premium τουρισμός Ανατολικής Κρήτης (Ελούντα). Υψηλές αξίες, ισχυρή βραχυχρόνια.' },
]

/** Επίδραση εγγύτητας σε υποδομές στην αξία/ζήτηση (ενδεικτικά, ποιοτικά). */
export const PROXIMITY_EFFECTS = [
  { key: 'metro', label: 'Κοντά σε στάση Μετρό', impact: '+8% έως +15% στην αξία και ταχύτερη μίσθωση· ισχυρότερο σε Αθήνα/Πειραιά.', positive: true },
  { key: 'airport', label: 'Κοντά σε αεροδρόμιο', impact: 'Θετικό για βραχυχρόνια/εργαζόμενους· η υπερβολική εγγύτητα (θόρυβος) μπορεί να μειώνει την αξία κατοικίας.', positive: true },
  { key: 'port', label: 'Κοντά σε λιμάνι', impact: 'Ζήτηση από εργαζόμενους/επαγγελματική χρήση· ανάπλαση (για παράδειγμα Πειραιάς) ανεβάζει αξίες.', positive: true },
  { key: 'sea', label: 'Θέα / πρόσβαση στη θάλασσα', impact: 'Σημαντικό premium αξίας και ενοικίου, ιδίως νότια προάστια και νησιά.', positive: true },
]

// ── Ιστορική διαδρομή τιμών & ενοικίων (δείκτης, 2007 = 100, ονομαστικά) ─────
// Πηγή: Τράπεζα Ελλάδος (δείκτης τιμών κατοικιών) + ΕΛΣΤΑΤ (ενοίκια). Επαληθευμένα
// σημεία-άγκυρες: κορυφή Q3/2008, πυθμένας Q3/2017 (−42% σωρευτικά), ανάκαμψη
// +70% ως 2024, υπέρβαση της κορυφής 2008 εντός 2025.
export interface IndexPoint { year: number; price: number; rent: number }
export const HISTORY_INDEX: IndexPoint[] = [
  { year: 2007, price: 100.0, rent: 100.0 },
  { year: 2008, price: 101.7, rent: 100.5 }, // κορυφή τιμών
  { year: 2009, price: 97.9, rent: 99.0 },
  { year: 2010, price: 93.3, rent: 96.0 },
  { year: 2011, price: 88.2, rent: 92.0 },
  { year: 2012, price: 77.9, rent: 87.0 },
  { year: 2013, price: 69.5, rent: 83.0 },
  { year: 2014, price: 64.3, rent: 80.0 },
  { year: 2015, price: 61.1, rent: 78.5 },
  { year: 2016, price: 59.5, rent: 78.0 },
  { year: 2017, price: 58.9, rent: 78.0 }, // πυθμένας τιμών
  { year: 2018, price: 60.0, rent: 79.0 },
  { year: 2019, price: 64.3, rent: 80.0 },
  { year: 2020, price: 67.1, rent: 80.5 },
  { year: 2021, price: 72.2, rent: 82.0 },
  { year: 2022, price: 80.8, rent: 85.0 },
  { year: 2023, price: 92.0, rent: 90.0 },
  { year: 2024, price: 100.0, rent: 96.0 },
  { year: 2025, price: 108.1, rent: 105.0 }, // υπέρβαση κορυφής 2008
  { year: 2026, price: 114.6, rent: 113.0 }, // προσωρινό (Q1 +5,7%)
]
// ΔΥΟ ΣΗΜΕΙΩΣΕΙΣ, ΓΙΑΤΙ ΔΕΝ ΤΑΙΡΙΑΖΟΥΝ ΚΑΙ ΟΙ ΔΥΟ ΣΕ ΚΑΘΕ ΠΑΡΑΘΥΡΟ. Ηταν μία
// και μιλούσε για την κορυφή του 2008 και τον πυθμένα του 2017· κάτω από ένα
// γράφημα δεκαετίας, που ξεκινά το 2016, η κορυφή δεν φαίνεται πουθενά. Το
// `long` λέγεται μόνο όταν το παράθυρο τη φτάνει· το `recent` ισχύει πάντα.
export const HISTORY_ANCHORS = {
  peakYear: 2008, troughYear: 2017,
  peakToTroughPct: -42, troughToNowPct: 95,
  long: 'Από την κορυφή του 2008 στον πυθμένα του 2017: −42% (ονομαστικά, −48% πραγματικά). Ανάκαμψη από τον πυθμένα περίπου 95% ως το 2026.',
  recent: 'Οι πρόσφατες ανατιμήσεις αποκλιμακώνονται (από +13,9% το 2023 σε +5,7% το πρώτο τρίμηνο του 2026).',
}

/**
 * Μέση ετήσια ονομαστική μεταβολή τιμών κατοικίας (CAGR) ΜΕΤΡΗΜΕΝΗ πάνω στον
 * δείκτη της Τράπεζας της Ελλάδος (HISTORY_INDEX) για τα τελευταία `years` έτη —
 * ή για όσα υπάρχουν στοιχεία, αν ζητηθούν περισσότερα.
 *
 * ΓΙΑΤΙ. Η προεπιλογή «ανατίμηση 3%» ήταν επινοημένη και καθόριζε μόνη της το
 * συμπέρασμα κάθε πολυετούς σύγκρισης (με 3% το ακίνητο πλησιάζει τον S&P 500,
 * με 1% όχι). Οι εναλλακτικές (BENCHMARKS) εμφανίζονται με τις ΠΡΑΓΜΑΤΙΚΕΣ τους
 * αποδόσεις 10ετίας/20ετίας· το ακίνητο πρέπει να μετράται με την ίδια μέθοδο
 * και στον ίδιο ορίζοντα, αλλιώς η σύγκριση δεν είναι σύγκριση.
 *
 * Προσοχή στην ανάγνωση: η 10ετία ξεκινά κοντά στον πυθμένα του 2017, οπότε
 * δείχνει ισχυρή ανάκαμψη· η μακρά περίοδος από το 2007 περιλαμβάνει την κρίση
 * και είναι σχεδόν επίπεδη. Και οι δύο είναι μετρημένες, καμία δεν είναι πρόβλεψη.
 */
export function historyPriceCagr(years: number): { pct: number; fromYear: number; toYear: number; years: number } {
  const last = HISTORY_INDEX[HISTORY_INDEX.length - 1]
  const first = HISTORY_INDEX[0]
  const wanted = HISTORY_INDEX.find(p => p.year === last.year - Math.max(1, Math.round(years)))
  const from = wanted ?? first
  const span = last.year - from.year
  const pct = span > 0 && from.price > 0 ? (Math.pow(last.price / from.price, 1 / span) - 1) * 100 : 0
  return { pct: Math.round(pct * 10) / 10, fromYear: from.year, toYear: last.year, years: span }
}

// ── Εναλλακτικές επενδύσεις (benchmarks) — ΠΡΑΓΜΑΤΙΚΕΣ ιστορικές αποδόσεις ────
// Μέση ετήσια απόδοση (CAGR) τελευταίας 10ετίας & 20ετίας, ορίζοντας τέλος 2025,
// total return σε ευρώ όπου έχει νόημα. ΕΙΛΙΚΡΙΝΗ στοιχεία (όχι εξομαλυμένες
// «στρογγυλές» υποθέσεις): η 20ετία αποτυπώνει και την κρίση.
// Πηγές: S&P 500 macrotrends/slickcharts (USD TR) + ισοτιμία EUR/USD ΕΚΤ· Euronext
// Athens (Γενικός Δείκτης)· World Gold Council/goldprice· ESM/PIIE (PSI 2012)·
// Τράπεζα Ελλάδος (καταθέσεις)· Global Property Guide/ΤτΕ (κατοικία)· World Bank (πληθωρισμός).
export interface Benchmark { key: string; label: string; ret10: number; ret20: number; note: string; taxFree?: boolean }
export const BENCHMARKS: Benchmark[] = [
  { key: 'deposit', label: 'Προθεσμιακή κατάθεση', ret10: 0.5, ret20: 1.9, note: 'Μέσο επιτόκιο προθεσμιακής. Η τελευταία 10ετία σχεδόν μηδενική (περίπου 0,5%), κάτω από τον πληθωρισμό· αρνητική πραγματική απόδοση.' },
  { key: 'bond', label: 'Ελληνικό 10ετές ομόλογο', ret10: 6.0, ret20: 1.0, note: 'Ισχυρή 10ετία από τη συμπίεση των αποδόσεων· η 20ετία σχεδόν μηδενική λόγω του PSI 2012 (ονομαστικό κούρεμα 53,5%).' },
  { key: 'gold', label: 'Χρυσός', ret10: 14.5, ret20: 11.4, note: 'Χρυσός σε ευρώ. Ισχυρές και οι δύο περίοδοι, με έντονη όμως μεταβλητότητα και χωρίς εισόδημα.' },
  { key: 'athex', label: 'Χρηματιστήριο Αθηνών', ret10: 17.0, ret20: 0.5, note: 'Γενικός Δείκτης με επανεπένδυση μερισμάτων. Εκρηκτική 10ετία μετά την κρίση, αλλά 20ετία σχεδόν μηδενική: ο δείκτης τιμών παραμένει κάτω από το 2005.' },
  { key: 'sp500', label: 'S&P 500 (σε ευρώ, κεφαλαιοποιητικό)', ret10: 13.5, ret20: 11.0, taxFree: true, note: 'Παγκόσμιος δείκτης ΗΠΑ σε ευρώ (VUAA/SXR8). Κεφαλαιοποιητικό, άρα χωρίς φόρο μερίσματος· η υπεραξία εισηγμένων τίτλων για φυσικά πρόσωπα δεν φορολογείται σήμερα (τέλος πώλησης 0,2%). Κίνδυνος αγοράς και συναλλάγματος (ευρώ/δολαρίου).' },
  { key: 'inflation', label: 'Πληθωρισμός (αναφορά)', ret10: 2.1, ret20: 1.9, note: 'Μέσος πληθωρισμός περίπου 2%/έτος, με ακραία διασπορά (αποπληθωρισμός από το 2013 ως το 2015, +9,7% το 2022). Αφαιρείται για πραγματική απόδοση.' },
]
export const BENCHMARKS_ASOF = 'Δεκέμβριος 2025'
/** Το τελευταίο έτος που μετρούν οι αποδόσεις των εναλλακτικών (τέλος έτους,
 *  ίδιο με το `BENCHMARKS_ASOF`). Η 10ετία είναι τα έτη από το
 *  `BENCHMARKS_TO_YEAR - 9` ως το `BENCHMARKS_TO_YEAR`, η 20ετία αντίστοιχα. */
export const BENCHMARKS_TO_YEAR = 2025
/** Τα έτη που καλύπτει η μέση ετήσια απόδοση `years` ετών, για την ετικέτα. */
export const benchmarkPeriod = (years: number) => ({ fromYear: BENCHMARKS_TO_YEAR - years + 1, toYear: BENCHMARKS_TO_YEAR })
// ΟΙ ΠΗΓΕΣ ΤΩΝ ΕΝΑΛΛΑΚΤΙΚΩΝ ΣΤΗΝ ΟΘΟΝΗ, ΟΧΙ ΜΟΝΟ ΣΕ ΣΧΟΛΙΟ. Οι αποδόσεις
// τύπωναν «17,00% τον χρόνο» για το Χρηματιστήριο χωρίς να λέει πουθενά η
// οθόνη από πού: οι πηγές ζούσαν μόνο στο σχόλιο πάνω από τον πίνακα και η
// κάρτα πηγών της Απόδοσης έδειχνε μόνο τις πηγές της κατοικίας. Ιδιες
// πηγές με το σχόλιο, με τη ρίζα του ιστότοπου καθεμιάς.
export const BENCHMARK_SOURCES: { label: string; href: string }[] = [
  { label: 'Euronext Athens', href: 'https://www.athexgroup.gr' },
  { label: 'World Gold Council', href: 'https://www.gold.org' },
  { label: 'Macrotrends (S&P 500)', href: 'https://www.macrotrends.net' },
  { label: 'ΕΚΤ', href: 'https://www.ecb.europa.eu' },
  { label: 'ESM', href: 'https://www.esm.europa.eu' },
  { label: 'Τράπεζα της Ελλάδος', href: 'https://www.bankofgreece.gr' },
]

// ── Βραχυχρόνια μίσθωση ανά περιοχή (πληρότητα, ADR, μεικτή απόδοση) ─────────
// Πηγές: AirDNA / AirROI / Airbtics 2025-2026. Δεδομένα θορυβώδη (±20% ανά πηγή).
// ΣΗΜΑΝΤΙΚΟ: η καθαρή απόδοση βραχυχρόνιας είναι πολύ χαμηλότερη — λειτουργικά κόστη
// (καθαρισμοί, διαχείριση 15% έως 25%, ΤΑΚΚ, κενές νύχτες) «τρώνε» 40% έως 60% των μεικτών.
// Το `adr` είναι η ΠΡΑΓΜΑΤΙΚΗ ΜΕΣΗ τιμή ανά μισθωμένη νύχτα (annualRevenue / (365×πληρότητα)),
// όχι η τιμή αιχμής — ώστε νύχτες×ADR να αναπαράγει το πραγματικό ετήσιο έσοδο και να μη
// φουσκώνει η μεικτή απόδοση.
export interface ShortTermStat {
  key: string; label: string; occupancy: number; adr: number; annualRevenue: number
  grossYield: number; longTermYield: number; redZone?: boolean; note: string
}
// Η ΘΕΣΣΑΛΟΝΙΚΗ ΕΙΝΑΙ ΚΟΚΚΙΝΗ ΖΩΝΗ, ΜΕ ΤΗΝ ΠΡΑΞΗ ΠΟΥ ΤΗΝ ΟΡΙΖΕΙ (07/10/2026). Ως
// τότε εδώ έλεγε ότι το «δεν δίνεται νέος ΑΜΑ από 1/7/2026» δεν είχε πηγή και
// καλούσε τον αναγνώστη να ελέγξει, ενώ οι οδηγοί και το updates2026.ts το έγραφαν
// ως νόμο. Η πηγή βρέθηκε: `THESS_STR_FREEZE`, στην αρχή του αρχείου. Η σημαία `redZone` αφορά
// ΜΟΝΟ την Α΄ Δημοτική Κοινότητα· το προφίλ `thess` το δανείζονται και άλλες πόλεις
// (ST_ALIAS στο app/dashboard/components/roi/model.ts), οπότε όποιος τη διαβάσει κρίνει με το ακριβές κλειδί.
export const SHORT_TERM: ShortTermStat[] = [
  { key: 'ath_center', label: 'Κέντρο Αθήνας', occupancy: 58, adr: 76, annualRevenue: 16000, grossYield: 8, longTermYield: 5.0, redZone: true, note: `Στο ${ATHENS_STR_FREEZE.area} δεν γράφεται ακίνητο για πρώτη φορά στο Μητρώο Βραχυχρόνιας ως ${grDate(ATHENS_STR_FREEZE.to)}. Έλεγξε σε ποιο ανήκει το ακίνητο.` },
  { key: 'ath_riviera', label: 'Αθηναϊκή Ριβιέρα', occupancy: 55, adr: 70, annualRevenue: 14000, grossYield: 6, longTermYield: 3.8, note: 'Εκτός κόκκινης ζώνης· επιτρέπονται νέα μητρώα ακινήτων· βασικός διαφοροποιητής έναντι του κέντρου.' },
  { key: 'thess', label: 'Θεσσαλονίκη', occupancy: 62, adr: 62, annualRevenue: 14000, grossYield: 7, longTermYield: 4.4, redZone: true, note: THESS_FREEZE_NOTE },
  { key: 'mykonos_santorini', label: 'Μύκονος / Σαντορίνη', occupancy: 62, adr: 221, annualRevenue: 50000, grossYield: 5, longTermYield: 3.5, note: 'Τεράστια έσοδα, με μέση τιμή Αυγούστου πάνω από 360,00€ τη νύχτα, αλλά πολύ υψηλή τιμή αγοράς, άρα η % απόδοση μέτρια. Ακραία εποχικότητα, πέντε με έξι μήνες.' },
  { key: 'paros_naxos', label: 'Πάρος / Νάξος', occupancy: 75, adr: 117, annualRevenue: 32000, grossYield: 7, longTermYield: 3.0, note: 'Υψηλή πληρότητα και ταχεία άνοδος ADR στη βραχυχρόνια· η μακροχρόνια απόδοση χαμηλή λόγω τιμών.' },
  { key: 'crete', label: 'Κρήτη (Χανιά/Ηράκλειο)', occupancy: 74, adr: 85, annualRevenue: 23000, grossYield: 6.5, longTermYield: 4.5, note: 'Μεγάλη σεζόν, υψηλότερο RevPAR πανελλαδικά· Ηράκλειο κορυφή μακροχρόνιας απόδοσης (περίπου 5,7%).' },
  { key: 'rhodes', label: 'Ρόδος', occupancy: 72, adr: 126, annualRevenue: 33000, grossYield: 6.5, longTermYield: 5.0, note: 'Νησί πακέτων, ισχυρή σεζόν από Ιούνιο ως Σεπτέμβριο.' },
]

// Εποχικότητα (ενδεικτικά, 12 μήνες, 0=Ιαν): νησιά = καλοκαιρινή καμπύλη· πόλη = δίδυμες
// κορυφές άνοιξη/φθινόπωρο. Τιμές = σχετική ζήτηση (100 = μέγιστο).
export const SEASONALITY_ISLAND = [10, 12, 20, 45, 70, 90, 100, 100, 80, 50, 18, 10]
export const SEASONALITY_CITY = [45, 48, 65, 80, 85, 70, 60, 55, 85, 90, 55, 50]

// ── Πηγές (για εμφάνιση/διαφάνεια) ──────────────────────────────────────────
// ΤΟ ΟΝΟΜΑ ΤΗΣ ΠΗΓΗΣ, ΟΧΙ Η ΠΕΡΙΓΡΑΦΗ ΤΗΣ. Οι ετικέτες κουβαλούσαν και το τι
// δημοσιεύει η καθεμιά («· Δείκτες τιμών ακινήτων», «— Greece rental yields»),
// δηλαδή 148 χαρακτήρες σε μια σειρά συνδέσμων υποσημείωσης — που έσπαγε σε δύο
// γραμμές. Οποιος πατά τον σύνδεσμο το βλέπει· όποιος δεν τον πατά δεν το
// χρειάζεται. Μένει η απόδοση, που είναι και ο λόγος που υπάρχουν εδώ.
export const MARKET_SOURCES: { label: string; href: string }[] = [
  { label: 'Τράπεζα της Ελλάδος', href: 'https://www.bankofgreece.gr/en/statistics/real-estate-market' },
  { label: 'ΕΛΣΤΑΤ', href: 'https://www.statistics.gr/en/statistics/-/publication/DKT87/-' },
  { label: 'Global Property Guide', href: 'https://www.globalpropertyguide.com/europe/greece/rental-yields' },
  { label: 'AirDNA', href: 'https://www.airroi.com/airbnb-data/greece' },
]

// ── Βοηθητικά ───────────────────────────────────────────────────────────────
export const regionByKey = (key: string) => REGIONS.find(r => r.key === key)
export const midPricePerSqm = (r: RegionYield) => Math.round((r.pricePerSqm[0] + r.pricePerSqm[1]) / 2)

// Ενδεικτικός συντελεστής αξίας ανά τύπο ακινήτου (η αξία € ανά τετραγωνικό διαφέρει λιγότερο από
// το ADR ανά τύπο — μικρές αποκλίσεις). Καθαρά ενδεικτικός.
const VALUE_TYPE_MULT: Record<string, number> = {
  studio: 0.95, apartment: 1, maisonette: 1.06, house: 1.03, villa: 1.25, other: 1,
}
/**
 * ΕΝΔΕΙΚΤΙΚΗ αυτόματη εκτίμηση αξίας ακινήτου (AVM): μέσο € ανά τετραγωνικό ζώνης × τετραγωνικά ×
 * συντελεστή τύπου, στρογγυλοποιημένη στην πλησιέστερη χιλιάδα. Δεν υποκαθιστά
 * αντικειμενική αξία/εκτιμητή. Επιστρέφει 0 αν λείπει ζώνη ή τετραγωνικά.
 */
export function estimatePropertyValue(regionKey: string, sqm?: number | null, propType?: string | null): number {
  const r = regionByKey(regionKey)
  if (!r || !sqm || sqm <= 0) return 0
  const mult = VALUE_TYPE_MULT[(propType || 'apartment').toLowerCase()] ?? 1
  // Σε ασύμμετρες ζώνες (για παράδειγμα προνομιακό κέντρο, νησιά) ο απλός μέσος του εύρους υπερεκτιμά·
  // χρησιμοποιούμε την τυπική € ανά τετραγωνικό όταν έχει οριστεί, αλλιώς τον μέσο του εύρους.
  const perSqm = r.typicalPerSqm ?? midPricePerSqm(r)
  const raw = perSqm * sqm * mult
  return Math.round(raw / 1000) * 1000
}

/** Αξιολόγηση μιας απόδοσης σε σχέση με την ελληνική αγορά (μακροχρόνια). */
export function yieldVerdict(grossYieldPct: number): { label: string; tone: 'good' | 'ok' | 'low' } {
  if (grossYieldPct >= 5.5) return { label: 'Πάνω από τον μέσο όρο αγοράς', tone: 'good' }
  if (grossYieldPct >= 3.8) return { label: 'Κοντά στον μέσο όρο αγοράς', tone: 'ok' }
  return { label: 'Κάτω από τον μέσο όρο· έμφαση στην ανατίμηση', tone: 'low' }
}

/** Τυπική ελληνική μεικτή απόδοση αναφοράς (μακροχρόνια, Global Property Guide Q4 2025). */
export const GREECE_AVG_GROSS_YIELD = 4.4
/** Μέση απόδοση Αθήνας (υψηλότερη από τον εθνικό μέσο). */
export const ATHENS_AVG_GROSS_YIELD = 5.4

// ── Μοχλοί μεγιστοποίησης απόδοσης (με πηγές, ν.θέσπιση) ────────────────────
// ══ Ο ΜΟΧΛΟΣ ΕΧΕΙ ΠΟΣΟ ΚΑΙ ΤΟ ΠΟΣΟ ΘΕΛΕΙ ΔΙΚΟ ΤΟΥ ΠΕΔΙΟ ═══════════════════
//
// ΤΙ ΕΒΛΕΠΕ Ο ΧΡΗΣΤΗΣ. Εξι κάρτες, η μία κάτω από την άλλη, με μπλε τίτλο και
// από κάτω μία έντονη πρόταση σε πλήρες πλάτος. Το νούμερο που κρίνει αν αξίζει
// να ασχοληθείς («έως 8.100,00€», «20% λιγότερος ΕΝΦΙΑ») καθόταν στη μέση ή
// στο τέλος της πρότασης, σε διαφορετική θέση σε κάθε κάρτα. Για να απαντήσει
// «ποιο από τα έξι μου αποδίδει περισσότερα» έπρεπε να διαβάσει έξι παραγράφους
// ως το τέλος.
//
// ΤΟ `gain` ΔΕΝ ΠΡΟΣΘΕΤΕΙ ΙΣΧΥΡΙΣΜΟ. Είναι το ΙΔΙΟ μέγεθος που έλεγε ήδη η
// πρόταση, βγαλμένο από μέσα της: η πρόταση δεν το ξαναλέει. Ενα νούμερο, μία
// φορά, στην ίδια θέση σε κάθε κάρτα, ώστε η στήλη να διαβάζεται κάθετα.
export interface YieldLever {
  key: string; title: string
  /** Το μέγεθος που κρίνει την απόφαση, σε δύο ως τέσσερις λέξεις. */
  gain: string
  impact: string; detail: string; risk: string
  audience: 'all' | 'pro'; href?: string
  /** Τελευταία ημέρα που ο μοχλός ανοίγει σε νέο κόσμο (ISO). Μετά δεν δείχνεται. */
  closedOn?: string
}
// Ο μοχλός της τραπεζικής είσπραξης: από πότε μετράει ο τρόπος είσπραξης και
// πόσο του ενοικίου φορολογείται με την έκπτωση.
const BANK_FROM = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)
const BANK_DEDUCTION = fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)
const BANK_KEPT = fpRate((1 - PRESUMPTIVE_DEDUCTION_RATE) * 100)
// ΤΑ ΝΟΥΜΕΡΑ ΤΗΣ ΑΣΦΑΛΙΣΜΕΝΗΣ ΚΑΤΟΙΚΙΑΣ ΗΤΑΝ ΓΡΑΜΜΕΝΑ ΜΕ ΤΟ ΧΕΡΙ (12/10/2026):
// «20%», «500.000,00€» και «10%», δίπλα στον πίνακα που υπολογίζει τη μείωση.
// Βγαίνουν πλέον από το ENFIA_REDUCTIONS (lib/billing/enfia.ts) και το
// lib/market/greekMarket.test.ts κοκκινίζει αν κείμενο και σταθερά διαφωνήσουν.
const ENFIA_INS = ENFIA_REDUCTIONS.find(r => r.key === 'insurance')!
const ENFIA_INS_OVER = ENFIA_INS.pctOver!

/** Οι μοχλοί που ανοίγουν ακόμη σε νέο κόσμο: ό,τι έκλεισε δεν προτείνεται. */
export function liveLevers(today: string = athensToday()): YieldLever[] {
  return YIELD_LEVERS.filter(l => !l.closedOn || l.closedOn >= today)
}

// ── ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΤΗΣ ΜΟΧΛΕΥΣΗΣ, ΑΠΟ ΤΙΣ ΠΑΡΑΔΟΧΕΣ ΤΟΥ ───────────────────────
// Ηταν γραμμένο με το χέρι («5,00% σε 9,70%», «δανεισμός 70,00% με επιτόκιο
// 3,00%»): τρεις παραδοχές και ένα αποτέλεσμα που κανείς δεν υπολόγιζε. Τώρα
// το αποτέλεσμα βγαίνει από τον τύπο που γράφει το `detail` του ίδιου μοχλού:
// απόδοση ιδίων = απόδοση + (δάνειο / ίδια) × (απόδοση − επιτόκιο).
const LEVERAGE_EXAMPLE = { yieldPct: 5, ltvPct: 70, ratePct: 3 } as const
const leveredYield = ({ yieldPct, ltvPct, ratePct }: typeof LEVERAGE_EXAMPLE) =>
  yieldPct + (ltvPct / (100 - ltvPct)) * (yieldPct - ratePct)

// ── ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΤΟΥ ΠΛΕΙΣΤΗΡΙΑΣΜΟΥ, ΑΠΟ ΤΙΣ ΠΑΡΑΔΟΧΕΣ ΤΟΥ ─────────────────────
// Ηταν γραμμένο με το χέρι: «5,00% σε 6,70%», «έως 35% κάτω», εγγύηση 30%,
// τέλος 50,00€, κατώφλια 80% και 65%, «ένας στους επτά». Για κανένα από αυτά
// δεν υπάρχει πηγή στο αποθετήριο (ούτε στο lib/legal/enforcement, που
// μοντελοποιεί τις προθεσμίες και όχι τις τιμές), οπότε το κείμενο τα λέει
// πλέον ποιοτικά. Μένει ένα αριθμητικό παράδειγμα, που είναι πράξη και όχι
// ισχυρισμός: η ίδια μίσθωση σε τιμή κατά `discountPct` χαμηλότερη.
const AUCTION_EXAMPLE = { grossYieldPct: 5, discountPct: 25 } as const
const auctionYield = ({ grossYieldPct, discountPct }: typeof AUCTION_EXAMPLE) =>
  grossYieldPct / (1 - discountPct / 100)

export const YIELD_LEVERS: YieldLever[] = [
  {
    key: 'auction', title: 'Αγορά κάτω από την αγορά (ηλεκτρονικός πλειστηριασμός)',
    gain: `${fp(AUCTION_EXAMPLE.grossYieldPct)} σε ${fp(auctionYield(AUCTION_EXAMPLE))}`,
    impact: `Με την ίδια μίσθωση, τιμή κατά ${fpRate(AUCTION_EXAMPLE.discountPct)} κάτω από την εκτιμηθείσα ανεβάζει τη μεικτή απόδοση κατά ${fn(auctionYield(AUCTION_EXAMPLE) - AUCTION_EXAMPLE.grossYieldPct, 2)} ποσοστιαίες μονάδες.`,
    detail: 'Στο eauction.gr, μέσω συμβολαιογράφου, με εγγύηση και τέλος συστήματος. Μετά από άγονους πλειστηριασμούς η τιμή πρώτης προσφοράς μειώνεται και οι περισσότεροι δεν βρίσκουν αγοραστή: η προσφορά υπερβαίνει τη ζήτηση. Η μείωση όμως είναι νομικό κατώφλι, όχι εγγυημένη έκπτωση· την τελική τιμή την ορίζει ο ανταγωνισμός των προσφορών και η ακρίβεια της εκτίμησης.',
    risk: 'Αγοράζεις χωρίς εσωτερική επίσκεψη και ενδέχεται να είναι κατοικούμενο, οπότε η έξωση παίρνει χρόνο. Πιθανά κρυφά βάρη και οφειλές κοινοχρήστων. Ο νομικός έλεγχος τίτλου είναι υποχρεωτικός.',
    audience: 'pro', href: 'https://www.eauction.gr/Home/HowTo',
  },
  {
    key: 'leverage', title: 'Θετική μόχλευση (δανεισμός για αγορά)',
    gain: `${fp(LEVERAGE_EXAMPLE.yieldPct)} σε ${fp(leveredYield(LEVERAGE_EXAMPLE))}`,
    impact: `Όταν η καθαρή απόδοση ξεπερνά το κόστος του δανείου, η απόδοση των ιδίων κεφαλαίων ανεβαίνει. Το παράδειγμα: δανεισμός ${fp(LEVERAGE_EXAMPLE.ltvPct)} με επιτόκιο ${fp(LEVERAGE_EXAMPLE.ratePct)}.`,
    detail: 'Απόδοση ιδίων κεφαλαίων ίσον απόδοση συν, επί τον λόγο δανείου προς ίδια κεφάλαια, τη διαφορά απόδοσης και επιτοκίου. Γι\' αυτό μετρά το επιτόκιο που δίνει η τράπεζα: σύγκρινε τα τιμολόγια πριν δεσμευτείς.',
    risk: 'Η μόχλευση κόβει και προς τις δύο κατευθύνσεις: μια κενή περίοδος ή μια άνοδος επιτοκίου γυρίζουν την απόδοση αρνητική. Δοκίμασε την αντοχή του σχεδίου σε έναν ή δύο μήνες κενό, με το επιτόκιο δύο μονάδες ψηλότερα.',
    // Η πηγή ήταν η σελίδα του «Σπίτι μου ΙΙ» και το κείμενο έλεγε ότι το
    // πρόγραμμα «δίνει το μισό δάνειο άτοκο», τέσσερις μήνες αφότου έκλεισε για
    // αιτήσεις (31/05/2026). Ένας μοχλός αγοράς δεν ξέρει ποια μέρα είναι· η
    // πηγή του γίνεται τα επιτόκια δανείων της Τράπεζας της Ελλάδος.
    audience: 'pro', href: 'https://www.bankofgreece.gr/el/statistiki/nomismatiki-kai-trapeziki-statistiki/epitokia-katatheseon-kai-daneion',
  },
  {
    key: 'renovation_credit', title: 'Έκπτωση φόρου ανακαίνισης',
    // ΕΔΩ ΕΜΕΝΕ Ο ΚΑΝΟΝΑΣ ΤΟΥ 2020: «40% της δαπάνης, μέγιστο 6.400,00€». Από
    // 1.1.2024 το άρθρο 39Β δίνει μείωση ίση με τη δαπάνη, έως 16.000€ σε πέντε
    // έτη. Τα ποσά και οι πηγές ζουν στο lib/accounting/renovation39b.ts.
    gain: `έως ${fe(RENO_39B_CAP)} συνολικά`,
    impact: `Μείωση φόρου ίση με την επιλέξιμη δαπάνη, έως ${fe(RENO_39B_CAP)} συνολικά, ισόποσα σε ${RENO_39B_YEARS} έτη: το πολύ ${fe(RENO_39B_PER_YEAR)} τον χρόνο. Επιδοτεί την αναβάθμιση που δικαιολογεί υψηλότερο ενοίκιο.`,
    detail: `Άρθρο 39Β του Κώδικα Φορολογίας Εισοδήματος, για δαπάνες από ${RENO_39B_FROM} έως ${RENO_39B_TO}: η πληρωμή γίνεται ηλεκτρονικά, τα τιμολόγια εκδίδονται στο ΑΦΜ του ιδιοκτήτη και τα υλικά μετρούν έως το ένα τρίτο της αξίας των υπηρεσιών. Σε κανένα έτος η μείωση δεν ξεπερνά τον φόρο του.`,
    risk: `Τα κριτήρια είναι αυστηρά: ημερομηνίες, ηλεκτρονική πληρωμή, αναλογία υλικών προς εργασία. Το χρονικό παράθυρο κλείνει στις ${RENO_39B_TO}.`,
    audience: 'all', href: 'https://www.forin.gr/articles/article/87571/',
  },
  {
    // Έγραφε «60%, έως 8.100,00€» για το παλιό «Ανακαινίζω–Νοικιάζω». Τα
    // στοιχεία του κύκλου 2026: lib/accounting/anakainisi2026.ts.
    key: 'anakainizo', title: 'Ανακαινίζω 2026, επιδότηση ανακαίνισης παλιών κατοικιών',
    // Τα 36.000€ είναι το όριο της ΙΔΙΑΣ της επιχορήγησης (όχι του προϋπολογισμού)·
    // η πρόταση από κάτω δεν το ξαναλέει. Η κατάσταση του κύκλου στέκεται
    // ορατή, όχι μόνο στη σημείωση, με τις δύο ημερομηνίες της βεβαίωσης.
    gain: `έως ${fe(ANAK_CAP)}`,
    impact: `Επιχορήγηση ${ANAK_RATES_TEXT}. ${ANAK_STATUS_TEXT}.`,
    detail: `Καλύπτει ${ANAK_SCOPE_TEXT}. Η επιχορήγηση φτάνει ${ANAK_CAP_TEXT}, ${ANAK_OTHER_TEXT}.`,
    risk: `${ANAK_OBLIGATION_TEXT}. Τα εισοδηματικά όρια ορίζουν την κατηγορία και άρα το ποσοστό.`,
    audience: 'all', href: ANAK_HREF,
    // Μοχλός είναι ό,τι μπορείς να κάνεις σήμερα. Μετά τις 30/09/2026 δεν
    // βγαίνει νέα βεβαίωση, οπότε η κάρτα «έως 36.000€» φεύγει μόνη της.
    closedOn: ANAK_CLOSED_ON,
  },
  {
    // Η ΑΙΤΗΣΗ ΔΕΝ ΓΙΝΕΤΑΙ ΣΚΕΤΑ «ΣΤΟ myAADE» (12/10/2026): γίνεται στην εφαρμογή
    // myPROPERTY της ΑΑΔΕ (Α.1005/2026· Συχνές ερωτήσεις ΑΑΔΕ 14/01/2026,
    // https://www.aade.gr/sites/default/files/2026-01/FAQs_asfalismenwn_katoik2026.pdf).
    // Γράφεται όπως στον οδηγό ΕΝΦΙΑ, όχι ως διαδρομή μενού με «·»: τέτοια
    // διαδρομή θέλει εγγραφή στο AADE_DESTINATIONS από τις Συχνές ερωτήσεις.
    //
    // ΕΛΕΓΕ «ΤΟΥΛΑΧΙΣΤΟΝ ΤΡΕΙΣ ΜΗΝΕΣ» ΔΙΠΛΑ ΣΕ ΟΛΟΚΛΗΡΟ ΤΟ ΠΟΣΟΣΤΟ (12/10/2026):
    // δηλαδή ότι τρεις μήνες δίνουν όλη τη μείωση, χωρίς να λέει ποιο έτος
    // μετρά. Η ίδια πηγή λέει ότι μετρά η ασφάλιση του προηγούμενου έτους και
    // ότι για λιγότερο από ολόκληρο το έτος η μείωση δίνεται αναλογικά. Γι' αυτό
    // και το «έως» στο gain. Οι
    // προϋποθέσεις μένουν σε λέξεις, γιατί ο πίνακας του ΕΝΦΙΑ δεν έχει
    // σταθερές για διάρκεια, κεφάλαιο ή προθεσμία.
    key: 'enfia_insurance', title: 'Έκπτωση ΕΝΦΙΑ με ασφάλιση',
    gain: `έως ${fpRate(ENFIA_INS.pct)} λιγότερος ΕΝΦΙΑ`,
    impact: `Για ακίνητα αξίας έως ${fe(ENFIA_INS_OVER.above)}· για μεγαλύτερη αξία η μείωση είναι ${fpRate(ENFIA_INS_OVER.pct)}. Χρειάζεται ένα φθηνό ασφαλιστήριο τριών κινδύνων.`,
    detail: 'Χρειάζεται κάλυψη σεισμού, πυρκαγιάς και πλημμύρας για τουλάχιστον τρεις μήνες του προηγούμενου έτους· για λιγότερο από ολόκληρο το έτος η μείωση δίνεται αναλογικά. Θέλει κεφάλαιο τουλάχιστον όσο η αξία ανακατασκευής και ασφαλιστική εγγεγραμμένη στο μητρώο της Τράπεζας της Ελλάδος. Η αίτηση γίνεται στο myPROPERTY της ΑΑΔΕ, με προθεσμία γύρω στα μέσα Φεβρουαρίου.',
    risk: 'Απαιτεί πλήρη κάλυψη και των τριών κινδύνων και εμπρόθεσμη δήλωση. Αλλιώς η μείωση χάνεται για ολόκληρη τη χρονιά.',
    audience: 'all', href: MYAADE,
  },
  {
    // ΕΓΡΑΦΕ «Από την 1η Απριλίου 2026 … με μετρητά η έκπτωση του 5% χάνεται»
    // και «Αυξάνει αμέσως την καθαρή απόδοση», με ημερομηνία και ποσοστά
    // γραμμένα με το χέρι. Η έναρξη μετατέθηκε δύο φορές και ισχύει από
    // 1.7.2027 (απόφαση ΑΑΔΕ Α.1187/2026, ΦΕΚ Β΄ 5590/17.09.2026): ο ιδιοκτήτης
    // που εισέπραττε μετρητά το 2026 διάβαζε ότι ήδη φορολογείται στο 100%.
    // Ημερομηνία και ποσοστά έρχονται από τις σταθερές που υπολογίζουν τον φόρο
    // (lib/billing/greekTax.ts, lib/billing/presumptive.ts).
    key: 'bank_rent', title: 'Είσπραξη ενοικίων μέσω τράπεζας',
    gain: `φόρος στο ${BANK_KEPT}`,
    impact: `Από ${BANK_FROM} η τεκμαρτή έκπτωση ${BANK_DEDUCTION} δίνεται μόνο σε ενοίκιο που εισπράττεται μέσω τράπεζας· με μετρητά χάνεται. Ως τότε δίνεται όπως κι αν εισπράττεις.`,
    detail: `Αφορά τα μισθώματα κατοικίας (ν. 5222/2025, άρθρο 210). Η έναρξη ορίστηκε στην ${BANK_FROM} με την απόφαση ΑΑΔΕ Α.1187/2026 (ΦΕΚ Β΄ 5590/17.09.2026). Το ενοίκιο πρέπει να φτάνει με τραπεζικό ή ηλεκτρονικό μέσο: κατάθεση, IRIS ή έμβασμα.`,
    risk: 'Απλή συμμόρφωση: ζήτα από τον ενοικιαστή κατάθεση ή πληρωμή μέσω IRIS.',
    audience: 'all',
  },
]

// ΤΑ ΣΤΟΙΧΕΙΑ ΠΛΕΙΣΤΗΡΙΑΣΜΟΥ ΕΦΥΓΑΝ ΑΠΟ ΕΔΩ.
// Ήταν `AUCTION_FACTS`, γραμμένα «για την ενότητα pro» — ενότητα που δεν
// γράφτηκε ποτέ: καμία οθόνη, κανένα prompt και κανένα test δεν τα διάβασε.
// Πλατφόρμα, ποσοστά εγγύησης, κατώφλια μείωσης και ποσοστό ολοκλήρωσης είναι
// ΝΟΜΙΚΑ ΣΤΟΙΧΕΙΑ ΠΟΥ ΑΛΛΑΖΟΥΝ: αφημένα εξαγόμενα και ασυντήρητα, ο επόμενος
// που θα τα βρει θα τα δείξει σε χρήστη νομίζοντας ότι είναι ενημερωμένα.
