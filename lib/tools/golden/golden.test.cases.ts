// ═══════════════════════════════════════════════════════════════════════════
// ΛΥΜΕΝΑ ΠΑΡΑΔΕΙΓΜΑΤΑ ΓΙΑ ΚΑΘΕ ΔΗΜΟΣΙΟ ΥΠΟΛΟΓΙΣΤΗ, ΥΠΟΛΟΓΙΣΜΕΝΑ ΣΤΟ ΧΕΡΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΙΝΑΙ. Για κάθε υπολογιστή, παραδείγματα με τα πεδία της διεύθυνσης
// (όπως τα ανοίγει ο σύνδεσμος της σελίδας) και τα ποσά που ΠΡΕΠΕΙ να βγουν.
// Τα ποσά δεν βγήκαν από τη μηχανή: βγήκαν από τον νόμο, με τις πράξεις
// γραμμένες στο `hand`. Ο συντελεστής κάθε πράξης γράφεται ξανά στο
// `golden.test.ts` από την πηγή του, όχι με εισαγωγή από τη μηχανή.
//
// ΠΟΙΟΣ ΤΑ ΔΙΑΒΑΖΕΙ.
//   · lib/tools/golden/golden.test.ts: μηχανή == παράδειγμα, για κάθε case.
//   · scripts/e2e-golden-tools.mjs: ό,τι γράφει η ΟΘΟΝΗ (ελληνικά και
//     αγγλικά) == παράδειγμα. Μαζί: οθόνη == μηχανή == νόμος.
//
// ΠΩΣ ΜΠΑΙΝΕΙ ΝΕΟ ΠΑΡΑΔΕΙΓΜΑ. Οι πράξεις στο `hand`, το ποσό στο `hero` και
// στο `expect`, η πηγή στο `source`. Αν η μηχανή διαφωνεί, ΔΕΝ αλλάζει το
// παράδειγμα για να πρασινίσει: ή η πράξη είναι λάθος (και το δείχνει το
// `hand`) ή η μηχανή.
//
// Τα ποσά είναι σε ευρώ, στο λεπτό, όπως τα γράφει η οθόνη. Ποσοστά σε
// μονάδες με δύο δεκαδικά (4,80% γράφεται 4.8).
//
// ΓΙΑΤΙ ΤΟ ΟΝΟΜΑ ΕΧΕΙ «.test.». Είναι δεδομένα δοκιμής: οι συντελεστές και τα
// ποσά γράφονται εδώ ΜΕ ΤΟ ΧΕΡΙ επίτηδες, ανεξάρτητα από τη μηχανή, όπως σε
// κάθε *.test.ts. Οι φύλακες του κειμένου οθόνης (βέλη, ποσοστά, κλίμακα) δεν
// αφορούν αυτό το αρχείο· δεν φτάνει ποτέ σε σελίδα.
// ═══════════════════════════════════════════════════════════════════════════

export type GoldenTool =
  | 'rent' | 'enfia' | 'svl' | 'yield' | 'purchase' | 'mortgage' | 'adjust' | 'reno' | 'e2'

export interface GoldenCase {
  id: string
  tool: GoldenTool
  /** Τα πεδία της διεύθυνσης, πέρα από τις προεπιλογές της σελίδας. */
  query: Readonly<Record<string, string>>
  /** Οι πράξεις, όπως γίνονται με κομπιουτεράκι. */
  hand: string
  /** Η διάταξη ή η απόφαση που δίνει κάθε συντελεστή. */
  source: string
  /** Τα μεγάλα νούμερα της κάρτας, με τη σειρά που φαίνονται (`.po-tool-hero .po-fig`). */
  hero: readonly number[]
  /** Ό,τι άλλο πρέπει να βγάζει η μηχανή, με το όνομα του πεδίου της. */
  expect: Readonly<Record<string, number | null>>
  /** Η σελίδα που ξεκινά από άλλη κάρτα (στεγαστικό: δεύτερη κάρτα, το ταβάνι). */
  heroBlock?: number
  /**
   * Ως πότε η ΣΕΛΙΔΑ δέχεται αυτά τα πεδία (ISO). Ο φόρος ενοικίων δίνει μόνο την
   * περσινή και την τρέχουσα χρονιά: το `etos=2025` παύει να ανοίγει το 2027.
   * Μετά από αυτή την ημέρα το παράδειγμα μένει στη μηχανή και η οθόνη δεν το ελέγχει.
   */
  screenUntil?: string
}

/** Η σελίδα κάθε υπολογιστή, ελληνικά και αγγλικά. */
export const GOLDEN_PATHS: Readonly<Record<GoldenTool, { el: string; en: string | null }>> = {
  rent: { el: '/ypologismos-forou-enoikion', en: '/en/rental-income-tax-calculator' },
  enfia: { el: '/ypologismos-enfia', en: '/en/enfia-calculator' },
  svl: { el: '/vraxyxronia-i-makroxronia', en: '/en/short-term-vs-long-term-rental' },
  yield: { el: '/kathari-apodosi', en: '/en/rental-yield-calculator' },
  purchase: { el: '/exoda-agoras-akinitou', en: '/en/property-purchase-costs' },
  mortgage: { el: '/ypologismos-stegastikou-daneiou', en: '/en/mortgage-calculator' },
  adjust: { el: '/anaprosarmogi-enoikiou', en: '/en/rent-increase-calculator' },
  reno: { el: '/ypologismos-ekptosis-anakainisis', en: '/en/renovation-tax-credit-calculator' },
  e2: { el: '/symplirosi-e2', en: null },
}

const RENT_SRC = 'Κλίμακα 2026: άρθρο 8 ν. 5246/2025 (όρια 12.000/24.000/36.000, συντελεστές 15/25/35/45). '
  + 'Κλίμακα 2025: άρθρο 40 ΚΦΕ πριν από τον ν. 5246/2025 (όρια 12.000/35.000, συντελεστές 15/35/45). '
  + 'Τεκμαρτή έκπτωση 5%: άρθρο 39 παρ. 3 περ. α ΚΦΕ. Μετρητά: άρθρο 210 ν. 5222/2025, έναρξη 1.7.2027 (Α.1187/2026).'
const ENFIA_SRC = 'Άρθρο 4 ν. 4223/2013 όπως αντικαταστάθηκε με τα άρθρα 43 έως 46 ν. 4916/2022 (ΦΕΚ Α΄ 65/2022) '
  + 'και άρθρο 11 ν. 5219/2025 (ΚΦΠερ): ΣΒΦ ανά τιμή ζώνης, όροφος, παλαιότητα, βοηθητικοί 0,10, μείωση 30/25/20/15/10% '
  + 'ανά περιουσία, πρόσθετος φόρος Ενότητας Γ, προσαύξηση πάνω από 500.000€. Μισό λεπτό προς τα πάνω (απόφαση ιδιοκτήτη 02.10.2026).'
const SVL_SRC = 'Κλίμακα 2026 (ν. 5246/2025) και 5% (άρθρο 39 ΚΦΕ) και στις δύο μισθώσεις. Τέλος ανθεκτικότητας '
  + 'ν. 5162/2024: 8€/2€ ανά νύχτα (διαμέρισμα), 15€/4€ (μονοκατοικία πάνω από 80 τ.μ.), υψηλή περίοδος Απρίλιος έως Οκτώβριος.'
const YIELD_SRC = 'Κλίμακα ν. 5246/2025 (2026) ή άρθρου 40 ΚΦΕ (2025) στο ΣΥΝΟΛΟ των ενοικίων, 5% άρθρου 39 ΚΦΕ· '
  + 'ο φόρος του ακινήτου είναι η διαφορά φόρου με και χωρίς αυτό.'
const BUY_SRC = 'Άρθρο 27 παρ. 1 και 5 ν. 5219/2025 (3% και 3% υπέρ δήμων επί του φόρου: 3,09%)· βάση η μεγαλύτερη από τίμημα '
  + 'και αντικειμενική (άρθρο 25)· απαλλαγή πρώτης κατοικίας 200.000/250.000 +25.000 για καθένα από τα δύο πρώτα παιδιά, '
  + '+30.000 από το τρίτο (άρθρα 40 έως 44)· εκτός ΕΕ/ΕΟΧ 15% από 1.7.2027 (άρθρο 16 ν. 5355/2026, παρ. 1Α άρθρου 27)· '
  + 'ΦΠΑ νεόδμητου 24% και ΦΠΑ υπηρεσιών 24% (Κώδικας ΦΠΑ).'
const MORT_SRC = 'Τοκοχρεολυτική δόση P·r/(1−(1+r)^−n), r = επιτόκιο/12, n = μήνες· δείκτης δόσης προς εισόδημα 50% '
  + 'για πρώτο δανεισμό, 40% για τους άλλους (Τράπεζα της Ελλάδος, ΠΕΕ 227/1/08.03.2024).'
const ADJ_SRC = 'Ο όρος της σύμβασης, αλυσιδωτά ανά έτος, στο λεπτό· ΔΤΚ ΕΛΣΤΑΤ (δωδεκάμηνη μεταβολή του μήνα) ή 75% της, '
  + 'στο δέκατο· πλαφόν 3% στις υφιστάμενες επαγγελματικές του 2026 (άρθρο 59 ν. 5255/2025) και του 2027 '
  + '(άρθρο 140 παρ. 1 ν. 5371/2026, ΦΕΚ Α΄ 221/23.12.2026, σελ. 9934: 3% επί του μισθώματος του 2026).'
const RENO_SRC = 'Άρθρο 39Β ΚΦΕ όπως αντικαταστάθηκε με τον ν. 5073/2023 και ΚΥΑ Α.1153/2025: μείωση ίση με τη δαπάνη, '
  + 'έως 16.000€, σε πέντε ίσα έτη, υλικά έως 1/3 των υπηρεσιών, όχι πάνω από τον φόρο κάθε έτους.'
const E2_SRC = 'Έντυπο Ε2 Φ-01.002/Έκδοση 2026 και Ε1 πίνακας 4Δ2: ακαθάριστο = μίσθωμα × μήνες × ποσοστό συνιδιοκτησίας· '
  + 'κατοικία 103/104, κατάστημα 105/106.'

export const GOLDEN_CASES: readonly GoldenCase[] = [
  // ═══ ΦΟΡΟΣ ΕΝΟΙΚΙΩΝ ═════════════════════════════════════════════════════
  { id: 'rent-600x12-2026', tool: 'rent', query: { enoikio: '600', mines: '12', etos: '2026' }, source: RENT_SRC, screenUntil: '2027-12-31',
    hand: '600 × 12 = 7.200 · × 95% = 6.840 · × 15% = 1.026,00 · καθαρά 7.200 − 1.026 = 6.174,00',
    hero: [1026, 6174], expect: { gross: 7200, taxable: 6840, tax: 1026, net: 6174, monthlyNet: 514.5, marginal: 0.15 } },
  { id: 'rent-1000x12-under-bracket', tool: 'rent', query: { enoikio: '1000', mines: '12', etos: '2026' }, source: RENT_SRC, screenUntil: '2027-12-31',
    hand: '12.000 × 95% = 11.400 (κάτω από το όριο 12.000) · × 15% = 1.710,00 · καθαρά 10.290,00',
    hero: [1710, 10290], expect: { gross: 12000, taxable: 11400, tax: 1710, net: 10290, marginal: 0.15 } },
  { id: 'rent-1100x12-crosses-25', tool: 'rent', query: { enoikio: '1100', mines: '12', etos: '2026' }, source: RENT_SRC, screenUntil: '2027-12-31',
    hand: '13.200 × 95% = 12.540 · 12.000 × 15% = 1.800 + 540 × 25% = 135 → 1.935,00 · καθαρά 11.265,00',
    hero: [1935, 11265], expect: { taxable: 12540, tax: 1935, net: 11265, marginal: 0.25 } },
  { id: 'rent-2000x12-2025-old-scale', tool: 'rent', query: { enoikio: '2000', mines: '12', etos: '2025' }, source: RENT_SRC, screenUntil: '2026-12-31',
    hand: '24.000 × 95% = 22.800 · 1.800 + 10.800 × 35% = 3.780 → 5.580,00 (κλίμακα 2025, χωρίς 25%)',
    hero: [5580, 18420], expect: { taxable: 22800, tax: 5580, net: 18420, marginal: 0.35 } },
  { id: 'rent-2000x12-2026-new-scale', tool: 'rent', query: { enoikio: '2000', mines: '12', etos: '2026' }, source: RENT_SRC, screenUntil: '2027-12-31',
    hand: '22.800 · 1.800 + 10.800 × 25% = 2.700 → 4.500,00 · 1.080€ λιγότερα από το 2025',
    hero: [4500, 19500], expect: { tax: 4500, net: 19500, marginal: 0.25 } },
  { id: 'rent-4000x12-top-bracket', tool: 'rent', query: { enoikio: '4000', mines: '12', etos: '2026' }, source: RENT_SRC, screenUntil: '2027-12-31',
    hand: '48.000 × 95% = 45.600 · 1.800 + 3.000 + 4.200 + 9.600 × 45% = 4.320 → 13.320,00',
    hero: [13320, 34680], expect: { taxable: 45600, tax: 13320, net: 34680, marginal: 0.45 } },
  { id: 'rent-750x7-half-cent', tool: 'rent', query: { enoikio: '750', mines: '7', etos: '2026' }, source: RENT_SRC, screenUntil: '2027-12-31',
    hand: '750 × 7 = 5.250 · × 95% = 4.987,50 · × 15% = 748,125 → 748,13 · καθαρά 5.250,00 − 748,13 = 4.501,87 (η ανάλυση κλείνει στο λεπτό)',
    hero: [748.13, 4501.87], expect: { gross: 5250, taxable: 4987.5, tax: 748.13, net: 4501.87 } },
  { id: 'rent-zero', tool: 'rent', query: { enoikio: '0', mines: '12', etos: '2026' }, source: RENT_SRC, screenUntil: '2027-12-31',
    hand: 'μηδέν ενοίκιο → μηδέν φόρος, μηδέν καθαρά', hero: [0, 0], expect: { gross: 0, tax: 0, net: 0 } },
  { id: 'rent-15-months-clamped', tool: 'rent', query: { enoikio: '600', mines: '15', etos: '2026' }, source: RENT_SRC, screenUntil: '2027-12-31',
    hand: 'οι μήνες κόβονται στους 12 → ίδιο με 600 × 12: 1.026,00', hero: [1026, 6174], expect: { months: 12, tax: 1026 } },

  // ═══ ΕΝΦΙΑ ══════════════════════════════════════════════════════════════
  // Κύριος φόρος: άρθρο 11 Ενότητα Α΄ (και ο συντελεστής πρόσοψης 1,01 για μία πρόσοψη).
  // Αξία που κρίνει μείωση, πρόσθετο φόρο και προσαύξηση: άρθρο 6 παρ. 8.1, δηλαδή
  // τ.μ. × τιμή ζώνης × όροφος × επιφάνεια × παλαιότητα (27/12/2026).
  { id: 'enfia-default-85sqm', tool: 'enfia', query: { tm: '85', zoni: '1400', orofos: 'second', palaiotita: 'y26_plus' }, source: ENFIA_SRC,
    hand: '85 × 2,80 (ζώνη 751–1.500) × 1,01 (2ος) × 1,00 (26+) × 1,01 (μία πρόσοψη) = 242,78 · αξία 119.000 × 1,05 × 0,60 = 74.970 → μείωση 30% = 72,83 · 169,95',
    hero: [169.95], expect: { basic: 242.78, reductionAmount: 72.83, annual: 169.95 } },
  { id: 'enfia-1925-over100', tool: 'enfia', query: { tm: '80', zoni: '700', orofos: 'ground', palaiotita: 'over100' }, source: ENFIA_SRC,
    hand: '80 × 2,00 (έως 750) × 1,00 (ισόγειο) × 0,60 (άνω των 100 ετών) × 1,01 = 96,96 · αξία 56.000 × 0,90 × 0,60 = 30.240 → 30% = 29,09 · 67,87',
    hero: [67.87], expect: { basic: 96.96, annual: 67.87 } },
  { id: 'enfia-pre1930', tool: 'enfia', query: { tm: '80', zoni: '700', orofos: 'ground', palaiotita: 'pre1930' }, source: ENFIA_SRC,
    hand: '80 × 2,00 × 1,00 × 0,8 (προ του 1930) × 1,01 = 129,28 · 30% = 38,78 · 90,50',
    hero: [90.5], expect: { basic: 129.28, annual: 90.5 } },
  { id: 'enfia-new-6th-floor', tool: 'enfia', query: { tm: '100', zoni: '2800', orofos: 'fifth_plus', palaiotita: 'y0_4' }, source: ENFIA_SRC,
    hand: '100 × 4,50 (2.501–3.000) × 1,03 (6ος+) × 1,25 (έως 4 έτη) × 1,01 = 585,17 · αξία 280.000 × 1,25 × 0,90 = 315.000 → 10% = 58,52 · 526,65',
    hero: [526.65], expect: { basic: 585.17, reductionAmount: 58.52, annual: 526.65 } },
  { id: 'enfia-zone-750-edge', tool: 'enfia', query: { tm: '100', zoni: '750', orofos: 'basement', palaiotita: 'y15_19' }, source: ENFIA_SRC,
    hand: '100 × 2,00 (750 ανήκει στο «έως 750») × 0,98 (υπόγειο) × 1,10 (15–19) × 1,01 = 217,76 · 30% = 65,33 · 152,43',
    hero: [152.43], expect: { basic: 217.76, annual: 152.43 } },
  { id: 'enfia-zone-751-edge', tool: 'enfia', query: { tm: '100', zoni: '751', orofos: 'basement', palaiotita: 'y15_19' }, source: ENFIA_SRC,
    hand: '100 × 2,80 × 0,98 × 1,10 × 1,01 = 304,86 · αξία 75.100 × 0,60 × 0,70 = 31.542 → 30% = 91,46 · 213,40',
    hero: [213.4], expect: { basic: 304.86, annual: 213.4 } },
  { id: 'enfia-100k-edge', tool: 'enfia', query: { tm: '100', zoni: '1851', orofos: 'ground', palaiotita: 'y26_plus' }, source: ENFIA_SRC,
    hand: '100 × 3,70 × 1,01 = 373,70 · αξία 185.100 × 0,90 × 0,60 = 99.954 → 30% = 112,11 · 261,59',
    hero: [261.59], expect: { annual: 261.59 } },
  { id: 'enfia-over-100k-edge', tool: 'enfia', query: { tm: '100', zoni: '1852', orofos: 'ground', palaiotita: 'y26_plus' }, source: ENFIA_SRC,
    hand: '373,70 · αξία 185.200 × 0,90 × 0,60 = 100.008 → 25% = 93,43 · 280,27',
    hero: [280.27], expect: { annual: 280.27 } },
  { id: 'enfia-statement-value', tool: 'enfia', query: { tm: '100', zoni: '1852', orofos: 'ground', palaiotita: 'y26_plus', axia: '100000' }, source: ENFIA_SRC,
    hand: '373,70 · αξία από το εκκαθαριστικό ακριβώς 100.000 → 30% (έως και 100.000) = 112,11 · 261,59',
    hero: [261.59], expect: { annual: 261.59 } },
  { id: 'enfia-aux-10sqm', tool: 'enfia', query: { tm: '85', zoni: '1400', orofos: 'second', palaiotita: 'y26_plus', voith: '10' }, source: ENFIA_SRC,
    hand: 'κτίσμα 242,78 · αποθήκη 10 × 2,80 × 1,00 × 0,10 = 2,80 (χωρίς όροφο και πρόσοψη) · αξία (85 + 10 × 20%) × 1.400 × 1,05 × 0,60 = 76.734 → 245,58 × 30% = 73,67 · 171,91',
    hero: [171.91], expect: { auxiliary: 2.8, annual: 171.91 } },
  { id: 'enfia-900k-surcharge', tool: 'enfia', query: { tm: '300', zoni: '3000', orofos: 'second', palaiotita: 'y0_4' }, source: ENFIA_SRC,
    hand: '300 × 4,50 × 1,01 × 1,25 × 1,01 = 1.721,42 · αξία 900.000 × 1,05 × 1,10 × 0,90 = 935.550 · Γ: 2.000 + 35.550 × 0,7% = 2.248,85 · κύριος 3.970,27 · προσαύξηση 15% (έως 1.000.000) = 595,54 · καμία μείωση πάνω από 400.000 · 4.565,81',
    hero: [4565.81], expect: { basic: 1721.42, extra: 2248.85, supplementary: 595.54, annual: 4565.81 } },
  { id: 'enfia-900k-half-owner', tool: 'enfia', query: { tm: '300', zoni: '3000', orofos: 'second', palaiotita: 'y0_4', pososto: '50' }, source: ENFIA_SRC,
    hand: '50%: 860,71 · Γ στην ΟΛΟΚΛΗΡΗ αξία 935.550 = 2.248,85 × 50% = 1.124,43 · μερίδιο 467.775: χωρίς προσαύξηση, χωρίς μείωση · 1.985,14',
    hero: [1985.14], expect: { basic: 860.71, extra: 1124.43, supplementary: 0, annual: 1985.14 } },
  { id: 'enfia-old-300sqm', tool: 'enfia', query: { tm: '300', zoni: '3000', orofos: 'second', palaiotita: 'y26_plus' }, source: ENFIA_SRC,
    hand: '300 × 4,50 × 1,01 × 1,01 = 1.377,14 · αξία 900.000 × 1,05 × 1,10 × 0,60 = 623.700 · Γ: 200 + 300 + 23.700 × 0,4% = 594,80 · προσαύξηση 5% του 1.971,94 = 98,60 · 2.070,54',
    hero: [2070.54], expect: { basic: 1377.14, extra: 594.8, supplementary: 98.6, annual: 2070.54 } },

  // ═══ ΒΡΑΧΥΧΡΟΝΙΑ Ή ΜΑΚΡΟΧΡΟΝΙΑ ══════════════════════════════════════════
  { id: 'svl-default', tool: 'svl', query: {}, source: SVL_SRC,
    hand: 'μακρο: 700 × 12 = 8.400 · 7.980 × 15% = 1.197 · 7.203,00. βραχυ: 60% × 365 = 219 νύχτες × 80 = 17.520 · '
      + '16.644 → 1.800 + 4.644 × 25% = 2.961 · προμήθεια 15% = 2.628 · 219 × 12 + 12 × 90 = 3.708 · 8.223,00 · διαφορά 1.020,00',
    hero: [1020], expect: { longNet: 7203, shortNet: 8223, nights: 219, levy: 1204.5, breakEvenNights: 192 } },
  { id: 'svl-summer', tool: 'svl', query: { sezon: 'high' }, source: SVL_SRC,
    hand: '219 νύχτες: 214 στην υψηλή × 8 = 1.712 + 5 στη χαμηλή × 2 = 10 → τέλος 1.722,00 (τα καθαρά δεν αλλάζουν)',
    hero: [1020], expect: { levy: 1722, shortNet: 8223 } },
  { id: 'svl-house-120', tool: 'svl', query: { typos: 'house', tm: '120' }, source: SVL_SRC,
    hand: '18,25 νύχτες τον μήνα: 7 × 18,25 × 15 = 1.916,25 + 5 × 18,25 × 4 = 365 → 2.281,25',
    hero: [1020], expect: { levy: 2281.25 } },
  { id: 'svl-full', tool: 'svl', query: { plirotita: '100' }, source: SVL_SRC,
    hand: '365 × 80 = 29.200 · 27.740 → 1.800 + 3.000 + 3.740 × 35% = 6.109 · 4.380 · 365 × 12 + 1.080 = 5.460 · 13.251,00 · διαφορά 6.048,00',
    hero: [6048], expect: { shortNet: 13251, nights: 365 } },
  { id: 'svl-empty', tool: 'svl', query: { plirotita: '0' }, source: SVL_SRC,
    hand: 'καμία νύχτα: μένουν τα πάγια 12 × 90 = 1.080 → −1.080,00 · υπέρ μακροχρόνιας 7.203 + 1.080 = 8.283,00',
    hero: [8283], expect: { shortNet: -1080 } },
  { id: 'svl-never', tool: 'svl', query: { timi: '20' }, source: SVL_SRC,
    hand: '219 × 20 = 4.380 · 4.161 × 15% = 624,15 · 657 · 3.708 → −609,15 · και με 100% (−295,25) δεν φτάνει τα 7.203: κατώφλι κανένα',
    hero: [7812.15], expect: { shortNet: -609.15, breakEvenNights: null } },
  { id: 'svl-70pct-whole-nights', tool: 'svl', query: { enoikio: '1500', timi: '150', plirotita: '70' }, source: SVL_SRC,
    hand: '70% × 365 = 255,5 → 256 ολόκληρες νύχτες × 150 = 38.400 · 36.480 → 1.800 + 3.000 + 4.200 + 480 × 45% = 216 → 9.216 · '
      + 'προμήθεια 5.760 · 256 × 12 + 1.080 = 4.152 · 19.272,00 · μακρο 18.000 → 17.100 → 3.075 → 14.925 · διαφορά 4.347,00',
    hero: [4347], expect: { nights: 256, shortGross: 38400, shortNet: 19272, longNet: 14925 } },

  // ═══ ΚΑΘΑΡΗ ΑΠΟΔΟΣΗ ═════════════════════════════════════════════════════
  { id: 'yield-basic', tool: 'yield', query: { axia: '150000', enoikio: '600', enfia: '180,28', dapanes: '500' }, source: YIELD_SRC,
    hand: '7.200 − 1.026 − 180,28 − 500 = 5.493,72 · 5.493,72 / 150.000 = 3,66% · μεικτή 7.200 / 150.000 = 4,80%',
    hero: [3.66, 4.8], expect: { net: 5493.72, tax: 1026 } },
  { id: 'yield-other-rents', tool: 'yield', query: { axia: '200000', enoikio: '700', alla: '20000' }, source: YIELD_SRC,
    hand: 'άλλα 20.000 → 19.000 · με αυτό 26.980: 1.800 + 3.000 + 2.980 × 35% = 5.843 · χωρίς: 1.800 + 7.000 × 25% = 3.550 · '
      + 'φόρος 2.293 · 8.400 − 2.293 = 6.107 → 3,05% · μεικτή 4,20%',
    hero: [3.05, 4.2], expect: { tax: 2293, net: 6107 } },
  { id: 'yield-half-year', tool: 'yield', query: { axia: '150000', enoikio: '1000', mines: '6', enfia: '300' }, source: YIELD_SRC,
    hand: '6.000 · 5.700 × 15% = 855 · 6.000 − 855 − 300 = 4.845 → 3,23% · μεικτή 4,00%',
    hero: [3.23, 4], expect: { tax: 855, net: 4845, netMonthly: 807.5 } },
  { id: 'yield-empty', tool: 'yield', query: { axia: '150000', enoikio: '0', enfia: '180,28', dapanes: '500' }, source: YIELD_SRC,
    hand: 'χωρίς ενοίκιο: −180,28 − 500 = −680,28 → −0,45% · μεικτή 0,00% · καμία απόσβεση',
    hero: [-0.45, 0], expect: { net: -680.28, paybackYears: null } },
  { id: 'yield-half-cent', tool: 'yield', query: { axia: '100000', enoikio: '113', mines: '6', enfia: '275,5', dapanes: '500' }, source: YIELD_SRC,
    hand: '113 × 6 = 678 · 644,10 × 15% = 96,615 → 96,62 · 678 − 96,62 − 275,50 − 500 = −194,12 → −0,19% (η ανάλυση κλείνει στο λεπτό)',
    hero: [-0.19, 0.68], expect: { tax: 96.62, net: -194.12 } },
  { id: 'yield-2025', tool: 'yield', query: { axia: '200000', enoikio: '700', alla: '20000' }, source: YIELD_SRC,
    hand: 'το ίδιο με το «yield-other-rents» στην κλίμακα 2025: 7.043 − 4.250 = 2.793 (μόνο στη μηχανή· η σελίδα δείχνει το τρέχον έτος)',
    hero: [], expect: { tax2025: 2793 } },

  // ═══ ΕΞΟΔΑ ΑΓΟΡΑΣ ═══════════════════════════════════════════════════════
  { id: 'buy-resale-200k', tool: 'purchase', query: { timi: '200000', daneio: '0' }, source: BUY_SRC,
    hand: '200.000 × 3,09% = 6.180,00 + Κτηματολόγιο 200.000 × 6‰ + 23 = 1.223,00 + συμβολαιογράφος (20 + 960 + 560) × 1,24 = 1.909,60 = 9.312,60 · 4,66%', hero: [9312.6, 4.66, 209312.6], expect: { total: 9312.6 } },
  { id: 'buy-objective-higher', tool: 'purchase', query: { timi: '200000', antikeimeniki: '220000', daneio: '0' }, source: BUY_SRC,
    hand: 'βάση η μεγαλύτερη: 220.000 × 3,09% = 6.798,00 + 1.343,00 + 1.680 × 1,24 = 2.083,20 = 10.224,20 · 5,11%', hero: [10224.2, 5.11, 210224.2], expect: { total: 10224.2 } },
  { id: 'buy-first-home-single', tool: 'purchase', query: { timi: '220000', proti: 'nai', daneio: '0' }, source: BUY_SRC,
    hand: '(220.000 − 200.000) × 3,09% = 618,00 + 1.343,00 + 2.083,20 = 4.044,20 · 1,84%', hero: [4044.2, 1.84, 224044.2], expect: { total: 4044.2, exemption: 200000 } },
  { id: 'buy-first-home-family', tool: 'purchase', query: { timi: '300000', proti: 'nai', gamos: 'nai', paidia: '3', daneio: '0' }, source: BUY_SRC,
    hand: 'απαλλαγή 250.000 + 25.000 + 25.000 + 30.000 = 330.000 > 300.000 → φόρος 0,00 + 1.823,00 + 2.240 × 1,24 = 2.777,60 = 4.600,60', hero: [4600.6, 1.53, 304600.6], expect: { total: 4600.6, exemption: 330000 } },
  { id: 'buy-new-vat', tool: 'purchase', query: { timi: '300000', neodmito: 'nai', anastoli: 'oxi', daneio: '0' }, source: BUY_SRC,
    hand: 'νεόδμητο χωρίς αναστολή: 300.000 × 24% = 72.000,00 αντί για φόρο μεταβίβασης + 1.823,00 + 2.777,60 = 76.600,60', hero: [76600.6, 25.53, 376600.6], expect: { total: 76600.6 } },
  { id: 'buy-non-eu-from-2027-07', tool: 'purchase', query: { timi: '400000', katoikia: 'ektos', symvolaio: 'apo', daneio: '0' }, source: BUY_SRC,
    hand: '15% × 1,03 = 15,45% · 400.000 × 15,45% = 61.800,00 + Κτηματολόγιο 2.423,00 + συμβολαιογράφος (20 + 960 + 1.820 + 130) × 1,24 = 3.633,20 = 67.856,20', hero: [67856.2, 16.96, 467856.2], expect: { total: 67856.2 } },
  { id: 'buy-non-eu-before', tool: 'purchase', query: { timi: '400000', katoikia: 'ektos', symvolaio: 'prin', daneio: '0' }, source: BUY_SRC,
    hand: 'συμβόλαιο ως 30.6.2027: 3,09% → 12.360,00 + 2.423,00 + 3.633,20 = 18.416,20', hero: [18416.2, 4.6, 418416.2], expect: { total: 18416.2 } },
  { id: 'buy-non-eu-art42', tool: 'purchase', query: { timi: '400000', katoikia: 'ektos', symvolaio: 'apo', art42: 'nai', daneio: '0' }, source: BUY_SRC,
    hand: 'δικαιούχος άρθρου 42: δεν ισχύει ο 15% → 12.360,00 + 2.423,00 + 3.633,20 = 18.416,20', hero: [18416.2, 4.6, 418416.2], expect: { total: 18416.2 } },
  { id: 'buy-old-registry', tool: 'purchase', query: { timi: '200000', ktim: 'oxi', daneio: '0' }, source: BUY_SRC,
    hand: 'υποθηκοφυλακείο: 200.000 × 5‰ + 23 = 1.023,00 · 6.180 + 1.023 + 1.909,60 = 9.112,60', hero: [9112.6, 4.56, 209112.6], expect: { total: 9112.6 } },
  { id: 'buy-all-lines', tool: 'purchase', query: { mesitis: '2', symvolaiografos: '1000', dikigoros: '500', ktimatologio: '1000', alla: '300' }, source: BUY_SRC,
    hand: '6.180 + μεσίτης 4.000 × 1,24 = 4.960 + συμβολαιογράφος 1.240 + δικηγόρος 620 + Κτηματολόγιο 1.000 + λοιπά 300 = 14.300,00 · '
      + '7,15% · ίδια συμμετοχή 200.000 − 150.000 = 50.000 → μετρητά 64.300,00',
    hero: [14300, 7.15, 64300], expect: { total: 14300, cashNeeded: 64300 } },

  // ═══ ΣΤΕΓΑΣΤΙΚΟ (μηχανή μόνο· η σελίδα είναι άλλης ομάδας) ══════════════
  { id: 'mort-150k-3.5-25', tool: 'mortgage', query: { poso: '150000', eti: '25', epitokio: '3,5' }, source: MORT_SRC,
    hand: 'r = 0,035 / 12 · n = 300 · (1 + r)^300 = 2,39596… · δόση 750,94', hero: [750.94], expect: { monthly: 750.94 } },
  { id: 'mort-200k-4-30', tool: 'mortgage', query: { poso: '200000', eti: '30', epitokio: '4' }, source: MORT_SRC,
    hand: 'r = 0,04 / 12 · n = 360 · δόση 954,83 · τόκοι 954,8306 × 360 − 200.000 = 143.739,01', hero: [954.83], expect: { monthly: 954.83, totalInterest: 143739.01 } },
  { id: 'mort-zero-rate', tool: 'mortgage', query: { poso: '120000', eti: '20', epitokio: '0' }, source: MORT_SRC,
    hand: 'χωρίς τόκο: 120.000 / 240 = 500,00', hero: [500], expect: { monthly: 500, totalInterest: 0 } },
  { id: 'mort-one-month', tool: 'mortgage', query: {}, source: MORT_SRC,
    hand: '100.000 σε έναν μήνα με 6%: 100.000 × 1,005 = 100.500,00 (μόνο μηχανή)', hero: [], expect: { oneMonth: 100500 } },
  { id: 'mort-capacity-first', tool: 'mortgage', query: {}, source: MORT_SRC,
    hand: '2.000 × 50% = 1.000 τον μήνα · 4%, 30 έτη: 1.000 × (1 − 1,00333…^−360) / 0,00333… = 209.461 (μόνο μηχανή)',
    hero: [], expect: { maxMonthly: 1000, maxLoan: 209461 } },
  { id: 'mort-capacity-other', tool: 'mortgage', query: {}, source: MORT_SRC,
    hand: '2.000 × 40% − 200 = 600 → 125.677 · δόση για 150.000 = 716 → 45,8% του εισοδήματος, εκτός ορίου (μόνο μηχανή)',
    hero: [], expect: { maxMonthly: 600, maxLoan: 125677, requestedMonthly: 716 } },
  { id: 'mort-spiti-mou-3', tool: 'mortgage', query: {}, source: 'ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄ 7749/21.12.2026), άρθρα 3 και 4: δάνειο έως 90% της αξίας και έως 230.000, αξία έως 300.000· '
      + 'εισόδημα 25.000 άγαμος, 35.000 + 7.000 ανά παιδί ζευγάρι, 39.000 + 7.000 ανά παιδί πέρα από το πρώτο μονογονεϊκή· 150 τ.μ. + 10 ανά παιδί πάνω από 4',
    hand: '200.000 × 90% = 180.000 · 300.000 × 90% = 270.000 → 230.000 · 300.001 → 0 · 255.555 × 90% = 229.999,5 → 229.999 · '
      + 'ζευγάρι 2 παιδιά 49.000 · μονογονεϊκή 3 παιδιά 53.000 · 6 παιδιά 170 τ.μ. (μόνο μηχανή)',
    hero: [], expect: { loan200k: 180000, loan300k: 230000, loanOver: 0, loanFloor: 229999, incomeMarried2: 49000, incomeSingleParent3: 53000, sqm6: 170 } },

  // ═══ ΑΝΑΠΡΟΣΑΡΜΟΓΗ ══════════════════════════════════════════════════════
  { id: 'adj-3pct-residential', tool: 'adjust', query: { enoikio: '600', pososto: '3', apo: '2026-07', eti: '3' }, source: ADJ_SRC,
    hand: '600 × 1,03 = 618,00 · × 1,03 = 636,54 · × 1,03 = 655,6362 → 655,64', hero: [618, 18], expect: { first: 618, final: 655.64 } },
  { id: 'adj-commercial-cap', tool: 'adjust', query: { enoikio: '1500', misthosi: 'epaggelmatiki', pososto: '5', apo: '2026-03', eti: '3' }, source: ADJ_SRC,
    hand: 'υφιστάμενη, 2026: όρος 5% κόβεται στο 3% → 1.545,00 · 2027: κόβεται ξανά στο 3% → 1.545 × 1,03 = 1.591,35 · 2028 χωρίς όριο: 1.591,35 × 1,05 = 1.670,9175 → 1.670,92',
    hero: [1545, 45], expect: { first: 1545, final: 1670.92 } },
  { id: 'adj-commercial-new', tool: 'adjust', query: { enoikio: '1500', misthosi: 'epaggelmatiki', yfistameni: 'oxi', pososto: '5', apo: '2026-03', eti: '3' }, source: ADJ_SRC,
    // Ο κανόνας του 2026 ένα έτος μετά: η μίσθωση του 2026 είναι υφιστάμενη το 2027.
    hand: 'νέα μίσθωση του 2026: χωρίς όριο το 2026 → 1.575,00 · 2027, πια υφιστάμενη, όριο 3%: 1.575 × 1,03 = 1.622,25 · 2028 χωρίς όριο: 1.622,25 × 1,05 = 1.703,3625 → 1.703,36', hero: [1575, 75], expect: { first: 1575, final: 1703.36 } },
  // Οι γραμμές με ΔΤΚ κοιτούν μόνο μήνες που η ΕΛΣΤΑΤ έχει ήδη ανακοινώσει (ο
  // δείκτης τους δεν αλλάζει)· η υπόθεση για μήνα χωρίς δείκτη ελέγχεται σε έτος
  // που δεν θα ανακοινωθεί σύντομα, ώστε η επόμενη ανακοίνωση να μην αλλάξει το παράδειγμα.
  { id: 'adj-cpi-july-2026', tool: 'adjust', query: { enoikio: '800', vasi: 'dtk', dtk: '2', apo: '2026-07', eti: '1' }, source: ADJ_SRC,
    hand: 'ΔΤΚ Ιουλίου 2026 (ΕΛΣΤΑΤ) 4,4% → 800 × 1,044 = 835,20', hero: [835.2, 35.2], expect: { first: 835.2, final: 835.2 } },
  { id: 'adj-cpi-75', tool: 'adjust', query: { enoikio: '800', vasi: 'dtk', dtk: '2', meros: '75', apo: '2026-07', eti: '1' }, source: ADJ_SRC,
    hand: '75% × 4,4 = 3,3 → 800 × 1,033 = 826,40', hero: [826.4, 26.4], expect: { first: 826.4 } },
  { id: 'adj-cpi-75-half-tenth', tool: 'adjust', query: { enoikio: '1000', vasi: 'dtk', dtk: '2', meros: '75', apo: '2026-01', eti: '1' }, source: ADJ_SRC,
    hand: 'ΔΤΚ Ιανουαρίου 2026 2,6% × 75% = 1,95 → 2,0 (μισό δέκατο προς τα πάνω) → 1.020,00', hero: [1020, 20], expect: { first: 1020 } },
  { id: 'adj-cpi-assumed-chain', tool: 'adjust', query: { enoikio: '1000', vasi: 'dtk', dtk: '3,8', meros: '75', apo: '2099-12', eti: '2' }, source: ADJ_SRC,
    hand: 'μήνας χωρίς δείκτη: υπόθεση 3,8% × 75% = 2,85 → 2,9 → 1.029,00 · 1.058,841 → 1.058,84 (μόνο μηχανή)',
    hero: [], expect: { first: 1029, final: 1058.84 } },

  // ═══ ΕΚΠΤΩΣΗ ΑΝΑΚΑΙΝΙΣΗΣ ════════════════════════════════════════════════
  { id: 'reno-default', tool: 'reno', query: { ypiresies: '9000', ylika: '5000' }, source: RENO_SRC,
    hand: 'υλικά έως 9.000 / 3 = 3.000 · επιλέξιμη 12.000 · μείωση 12.000 · 2.400 τον χρόνο', hero: [12000, 2400, 12000], expect: { total: 12000, perYear: 2400 } },
  { id: 'reno-cap', tool: 'reno', query: { ypiresies: '20000', ylika: '1000' }, source: RENO_SRC,
    hand: '21.000 → ανώτατο 16.000 · 3.200 τον χρόνο', hero: [16000, 3200, 16000], expect: { total: 16000, perYear: 3200 } },
  { id: 'reno-cent-remainder', tool: 'reno', query: { ypiresies: '10000,01', ylika: '0' }, source: RENO_SRC,
    hand: '10.000,01 / 5 = 2.000,002 → 2.000,00 × 4 και το πέμπτο 2.000,01 · σύνολο 10.000,01', hero: [10000.01, 2000, 10000.01], expect: { total: 10000.01, last: 2000.01 } },
  { id: 'reno-year-taxes', tool: 'reno', query: { ypiresies: '20000', ylika: '1000', foros1: '1500', foros2: '3200', foros3: '0', foros4: '5000', foros5: '2000' }, source: RENO_SRC,
    hand: '3.200 το έτος, κομμένο στον φόρο: 1.500 + 3.200 + 0 + 3.200 + 2.000 = 9.900,00', hero: [9900, 3200, 16000], expect: { applied: 9900 } },
  { id: 'reno-materials-only', tool: 'reno', query: { ypiresies: '0', ylika: '5000' }, source: RENO_SRC,
    hand: 'χωρίς υπηρεσίες τα υλικά δεν μετρούν (1/3 του μηδενός) → 0,00· η κάρτα δεν δείχνει ποσό, ζητά τις υπηρεσίες', hero: [], expect: { total: 0 } },
  { id: 'reno-small', tool: 'reno', query: { ypiresies: '3000', ylika: '1000' }, source: RENO_SRC,
    hand: 'υλικά 1.000 = 3.000 / 3 → όλα μετρούν · 4.000 · 800 τον χρόνο', hero: [4000, 800, 4000], expect: { total: 4000, perYear: 800 } },

  // ═══ Ε2 ═════════════════════════════════════════════════════════════════
  { id: 'e2-full-year', tool: 'e2', query: { etos: '2025', enoikio: '600' }, source: E2_SRC,
    hand: '600 × 12 = 7.200,00 · κωδικός 103/104', hero: [7200, 12], expect: { gross: 7200, months: 12, code: 103 } },
  { id: 'e2-from-april', tool: 'e2', query: { etos: '2025', enoikio: '600', apo: '4' }, source: E2_SRC,
    hand: 'Απρίλιος έως Δεκέμβριος = 9 μήνες × 600 = 5.400,00', hero: [5400, 9], expect: { gross: 5400, months: 9 } },
  { id: 'e2-half-owner', tool: 'e2', query: { etos: '2025', enoikio: '600', pososto: '50' }, source: E2_SRC,
    hand: '7.200 × 50% = 3.600,00', hero: [3600, 12], expect: { gross: 3600, months: 12 } },
  { id: 'e2-mar-oct', tool: 'e2', query: { etos: '2025', enoikio: '600', apo: '3', eos: '10' }, source: E2_SRC,
    hand: 'Μάρτιος έως Οκτώβριος = 8 μήνες × 600 = 4.800,00', hero: [4800, 8], expect: { gross: 4800, months: 8 } },
  { id: 'e2-own-use', tool: 'e2', query: { etos: '2025', xrisi: 'own_use' }, source: E2_SRC,
    hand: 'ιδιοχρησιμοποίηση: ακαθάριστο 0, μήνες 0', hero: [0, 0], expect: { gross: 0, months: 0 } },
  { id: 'e2-shop', tool: 'e2', query: { etos: '2025', typos: 'shop', misthosi: 'commercial', enoikio: '1200' }, source: E2_SRC,
    hand: '1.200 × 12 = 14.400,00 · κωδικός 105/106', hero: [14400, 12], expect: { gross: 14400, months: 12, code: 105 } },
]
