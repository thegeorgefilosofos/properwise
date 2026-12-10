// Τεστ για την εκτίμηση ΕΝΦΙΑ (lib/billing/enfia.ts) — τιμές ΦΕΚ Α΄65/2022.
import { enfiaLastYearAnnual,
  estimateENFIA, estimateENFIAFromFacts, enfiaExtraPropertyTax, zoneKeyFromPricePerSqm,
  ENFIA_ZONE_TAX, enfiaInUse, enfiaAgeCoef, enfiaFloorCoef,
  enfiaAgeKeyFromYears, enfiaAgeKeyFromYearBuilt, enfiaFloorKeyFromValue,
  enfiaTypeBlock, ENFIA_TYPE_BLOCK_NOTE, enfiaIsAuxiliary,
  enfiaReductionPct, enfiaReductionInForce, enfiaReductionPopulation, ENFIA_REDUCTIONS, atticaMainlandFromPostcode,
  enfiaAgeChoices, enfiaOldBuildingYears,
} from './enfia'
import { athensToday } from '@/lib/core/time'
import { readFileSync } from 'node:fs'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }
const near = (a: number, b: number, eps = 0.5) => Math.abs(a - b) <= eps

// ── Βασικός φόρος (ΣΒΦ ζώνη 1501-2500 = 3,70 · 2ος όροφος 1,01 · 10-20 ετών 1,15)
{
  const r = estimateENFIA({ sqm: 100, zone: '1501_2500', floor: 'second', age: '10_20', ownership: 100 })!
  ok('βασικός = τ.μ.×ΣΒΦ×συντελεστές', near(r.basic, 100 * 3.70 * 1.01 * 1.15))
  ok('χωρίς προσαύξηση (καμία αξία)', r.supplementary === 0)
  ok('χωρίς μείωση όταν άγνωστη αξία', r.reductionPct === 0 && near(r.annual, r.subtotal))
}

// ── Αυτόματη μείωση ανά συνολική αξία (άρθρο 7 §2Α) ─────────────────────────
{
  const w = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 90000 })!   // ≤100k → 30%
  ok('αξία ≤100k → μείωση 30%', w.reductionPct === 30 && near(w.annual, w.subtotal * 0.7))
  const w2 = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 500000 })!  // >400k → 0%, =500k χωρίς προσαύξηση
  ok('αξία >400k → καμία αυτόματη μείωση', w2.reductionPct === 0)
  ok('αξία =500k → καμία προσαύξηση', w2.supplementary === 0)
}

// ── Προσαύξηση κύριου φόρου (>500k) ─────────────────────────────────────────
{
  const s = estimateENFIA({ sqm: 120, zone: '1501_2500', totalValue: 700000 })!
  ok('προσαύξηση = κύριος × 10% (κλιμάκιο ≤800k)', near(s.supplementary, s.basic * 0.10))
  ok('>400k → καμία αυτόματη μείωση', s.reductionPct === 0)
}

// ── Ενότητα Γ: πρόσθετος φόρος ανά ακίνητο >400.000€ (κλιμακωτά) ─────────────
{
  // Καθαρή συνάρτηση: αφορολόγητο 400k, μετά κλιμακωτά.
  ok('extra: αξία ≤400k → 0', enfiaExtraPropertyTax(400000) === 0)
  // 400-500k → 100.000×0,20% = 200· 500-600k → 100.000×0,30% = 300 → σύνολο 500.
  ok('extra: 600k → 500€', near(enfiaExtraPropertyTax(600000), 500))
  // Πλήρης κλίμακα ως 1.000.000: 200+300+400+500+600+700 = 2.700.
  ok('extra: 1.000.000 → 2.700€', near(enfiaExtraPropertyTax(1000000), 2700))
  ok('extra: 50% ιδιοκτησία → μισό', near(enfiaExtraPropertyTax(1000000, 50), 1350))

  // Ενσωμάτωση στη μηχανή: εφαρμόζεται μόνο αν συνολική περιουσία >300.000€.
  const g = estimateENFIA({ sqm: 100, zone: 'over_5000', totalValue: 600000, propertyValue: 600000 })!
  ok('estimate: extra 600k ακίνητο → 500€', near(g.extra, 500))
  // Πύλη συνολικής περιουσίας: ≤300k → κανένας πρόσθετος, όσο ακριβό κι αν είναι το ακίνητο.
  const gate = estimateENFIA({ sqm: 100, zone: 'over_5000', totalValue: 250000, propertyValue: 500000 })!
  ok('estimate: συνολική ≤300k → extra 0', gate.extra === 0)
  // Ακίνητο ≤400k → κανένας πρόσθετος, ακόμη κι αν η συνολική περιουσία είναι μεγάλη.
  const low = estimateENFIA({ sqm: 100, zone: 'over_5000', totalValue: 600000, propertyValue: 350000 })!
  ok('estimate: ακίνητο ≤400k → extra 0', low.extra === 0)
  // Ο πρόσθετος μπαίνει στον κύριο φόρο και μετά προσαυξάνεται (>500k).
  ok('estimate: προσαύξηση επί (βασικός+extra)', near(g.supplementary, (g.basic + g.extra) * 0.05))
}

// ── Χειροκίνητες εκπτώσεις (απομονωμένες με αξία >400k → wealthPct 0) ────────
{
  const plain = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 450000 })!
  const red = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 450000, reductions: ['low_income'] })!
  ok('χαμηλό εισόδημα −50%', near(red.annual, plain.annual * 0.5))
  const big = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 450000, reductions: ['insurance', 'large_family'] })!
  ok('κρατά τη μεγαλύτερη (100% → μηδέν)', big.reductionPct === 100 && big.annual === 0)
}

// ── Ασφαλισμένη κατοικία: 20% ως τις 500.000, 10% πάνω από εκεί ────────────
// ΤΟ ΚΑΤΩΦΛΙ ΗΤΑΝ ΓΡΑΜΜΕΝΟ ΜΟΝΟ ΣΤΗ ΣΗΜΕΙΩΣΗ ΤΟΥ ΠΙΝΑΚΑ. Ο υπολογισμός έπαιρνε
// σκέτο 20% για κάθε αξία, δηλαδή η οθόνη έγραφε τον σωστό κανόνα δίπλα σε
// νούμερο που δεν τον τηρούσε. Κάθε ισχυρισμός εδώ έπεφτε πριν τη διόρθωση.
{
  const low = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 450000, propertyValue: 450000, reductions: ['insurance'] })!
  ok('κατοικία 450.000 → 20%', low.reductionPct === 20)

  const high = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 600000, propertyValue: 600000, reductions: ['insurance'] })!
  // Πάνω από 400.000 η αυτόματη μείωση είναι 0, οπότε το ποσοστό είναι σκέτο το χειροκίνητο.
  ok('κατοικία 600.000 → 10%, όχι 20%', high.reductionPct === 10)

  // Στο ΙΔΙΟ το κατώφλι ισχύει ακόμη το μεγάλο ποσοστό: ο κανόνας λέει «≤500.000».
  const edge = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 500000, propertyValue: 500000, reductions: ['insurance'] })!
  ok('ακριβώς 500.000 → 20%', edge.reductionPct === 20)

  // Χωρίς αξία ακινήτου κρίνει η συνολική: εφεδρεία που σφάλλει ΠΡΟΣ ΤΑ ΠΑΝΩ στον φόρο.
  const noProp = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 600000, reductions: ['insurance'] })!
  ok('χωρίς αξία ακινήτου πέφτει στη συνολική', noProp.reductionPct === 10)

  // Οι εκπτώσεις χωρίς κατώφλι δεν αγγίζονται από την αλλαγή.
  const fixed = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 600000, propertyValue: 600000, reductions: ['low_income'] })!
  ok('χαμηλό εισόδημα μένει 50% σε κάθε αξία', fixed.reductionPct === 50)
}

// ── Συνδυασμός αυτόματης + χειροκίνητης μείωσης (πολλαπλασιαστικά) ──────────
{
  const c = estimateENFIA({ sqm: 100, zone: '751_1500', totalValue: 90000, reductions: ['insurance'] })! // 30% & 20%
  ok('30% και 20% → 44% συνολικά', c.reductionPct === 44) // 1-(0.7×0.8)=0.44
}

// ── Ποσοστό ιδιοκτησίας ─────────────────────────────────────────────────────
{
  const full = estimateENFIA({ sqm: 100, zone: '751_1500', ownership: 100 })!
  const half = estimateENFIA({ sqm: 100, zone: '751_1500', ownership: 50 })!
  ok('50% ιδιοκτησία → μισός βασικός', near(half.basic, full.basic / 2))
}

// ── Ασφάλεια εισόδου ────────────────────────────────────────────────────────
{
  ok('χωρίς τ.μ. → null', estimateENFIA({ sqm: 0, zone: '751_1500' }) === null)
  ok('χωρίς ζώνη → null', estimateENFIA({ sqm: 100, zone: '' }) === null)
  ok('άγνωστη ζώνη → null', estimateENFIA({ sqm: 100, zone: 'foo' }) === null)
}

// ── Αντιστοίχιση τιμής ζώνης (9 κλιμάκια ΦΕΚ) ───────────────────────────────
{
  ok('300€/τ.μ. → 0_750', zoneKeyFromPricePerSqm(300) === '0_750')
  ok('1800€/τ.μ. → 1501_2500', zoneKeyFromPricePerSqm(1800) === '1501_2500')
  ok('5000€/τ.μ. → 4501_5000', zoneKeyFromPricePerSqm(5000) === '4501_5000')
  ok('6000€/τ.μ. → over_5000', zoneKeyFromPricePerSqm(6000) === 'over_5000')
  ok('0 → null', zoneKeyFromPricePerSqm(0) === null)
  ok('όλα τα keys υπάρχουν στον πίνακα', ['0_750', '1501_2500', 'over_5000'].every(k => k in ENFIA_ZONE_TAX))
}

// ── Αυτόματη εκτίμηση από στοιχεία ακινήτου ─────────────────────────────────
{
  // αξία 180.000, 90 τ.μ. → 2.000€/τ.μ. → ζώνη 1501_2500
  const r = estimateENFIAFromFacts({ value: 180000, sqm: 90 })!
  ok('auto: παράγει αποτέλεσμα', r !== null && r.annual > 0)
  ok('auto: καμία προσαύξηση (≤500k)', r.supplementary === 0)
  ok('auto: αξία 180k → μείωση 20% (≤250k)', r.reductionPct === 20)
  ok('auto: χωρίς δεδομένα → null', estimateENFIAFromFacts({ value: 0, sqm: 90 }) === null)
  const big = estimateENFIAFromFacts({ value: 700000, sqm: 120 })!
  ok('auto: προσαύξηση όταν αξία >500k', big.supplementary > 0)
}

// ═══ ΟΙΚΟΠΕΔΟ ΔΕΝ ΕΙΝΑΙ ΚΑΤΟΙΚΙΑ· ΒΟΗΘΗΤΙΚΟΣ ΧΩΡΟΣ ΜΕ ΔΙΚΟ ΤΟΥ ΣΥΝΤΕΛΕΣΤΗ ════
// Το σφάλμα: η αυτόματη εκτίμηση εφάρμοζε τον πίνακα των ΚΤΙΣΜΑΤΩΝ σε ό,τι είχε
// αξία και τετραγωνικά. Οικόπεδο 400 τ.μ. αξίας 120.000€ έβγαζε 600,00€ σαν
// κατοικία. Ο νόμος έχει άλλον πίνακα για τα γήπεδα· δεν υπάρχει εδώ, άρα δεν
// βγαίνει νούμερο. Ο βοηθητικός χώρος (αποθήκη, θέση στάθμευσης) έχει δικό του
// συντελεστή 0,10 χωρίς όροφο (ν.4223/2013 άρθρο 4) και υπολογίζεται πλέον:
// δεν φορολογείται σαν κατοικία ΟΥΤΕ μένει χωρίς εκτίμηση.
{
  ok('κλειδί οδηγού: land', enfiaTypeBlock('land') === 'land')
  ok('ελληνική ετικέτα: Οικόπεδο', enfiaTypeBlock('Οικόπεδο') === 'land')
  ok('η επαγγελματική αποθήκη ξεχωρίζει', enfiaTypeBlock('warehouse') === 'warehouse')
  ok('ετικέτα «Επαγγελματική αποθήκη»', enfiaTypeBlock('Επαγγελματική αποθήκη') === 'warehouse')
  ok('οι βοηθητικοί χώροι δεν μπλοκάρουν πια', enfiaTypeBlock('storage') === null && enfiaTypeBlock('parking') === null && enfiaTypeBlock('Αποθήκη πολυκατοικίας') === null)
  ok('βοηθητικός: κλειδιά και ετικέτες', ['storage', 'parking', 'Αποθήκη Κτιρίου', 'Θέση Στάθμευσης', 'Αποθήκη πολυκατοικίας'].every(enfiaIsAuxiliary))
  ok('η επαγγελματική αποθήκη δεν είναι βοηθητικός χώρος', !enfiaIsAuxiliary('warehouse') && !enfiaIsAuxiliary('Επαγγελματική αποθήκη'))
  ok('κατοικία δεν μπλοκάρει', enfiaTypeBlock('Κατοικία') === null && enfiaTypeBlock('apartment') === null)
  ok('γραφείο/κατάστημα δεν μπλοκάρουν', enfiaTypeBlock('office') === null && enfiaTypeBlock('shop') === null)
  ok('άγνωστος τύπος δεν μπλοκάρει', enfiaTypeBlock(null) === null && enfiaTypeBlock('') === null)

  // Αποθήκη 20 τ.μ. αξίας 30.000€: 1.500€/τ.μ. → ΣΒΦ 2,80. Χωρίς έτος, παλαιότητα 1,00.
  // 20 × 2,80 × 1,00 × 0,10 = 5,60€· μείωση 30% (περιουσία ≤100.000€) → 3,92€.
  const st = estimateENFIAFromFacts({ value: 30000, sqm: 20, propType: 'storage', floor: '5' })!
  ok('αποθήκη 20 τ.μ.: φόρος βοηθητικού 5,60€, όχι 56,00€ κατοικίας', st.auxiliary === 5.60 && st.basic === 0)
  ok('αποθήκη 20 τ.μ.: ο όροφος δεν μετρά', st.auxiliary === estimateENFIAFromFacts({ value: 30000, sqm: 20, propType: 'storage' })!.auxiliary)
  ok('αποθήκη 20 τ.μ.: ετήσιο μετά τη μείωση 3,92€', st.annual === 3.92 && st.reductionPct === 30)
  ok('τα ίδια στοιχεία ως διαμέρισμα έβγαζαν 39,20€',
    estimateENFIAFromFacts({ value: 30000, sqm: 20, propType: 'apartment' })?.annual === 39.20)
  ok('οικόπεδο 400 τ.μ. → καμία εκτίμηση',
    estimateENFIAFromFacts({ value: 120000, sqm: 400, propType: 'Οικόπεδο' }) === null)
  ok('τα ίδια στοιχεία ως κατοικία έβγαζαν 600,00€',
    estimateENFIAFromFacts({ value: 120000, sqm: 400, propType: 'Κατοικία' })?.annual === 600.00)
  ok('κείμενο για κάθε λόγο που μένει', ENFIA_TYPE_BLOCK_NOTE.land.includes('Δεν βγαίνει') && ENFIA_TYPE_BLOCK_NOTE.warehouse.includes('Δεν βγαίνει'))
}

// ═══ ΚΥΡΙΟ ΚΤΙΣΜΑ ΜΑΖΙ ΜΕ ΒΟΗΘΗΤΙΚΟ ΧΩΡΟ (το παράδειγμα της εργασίας) ══════════
// 85 τ.μ., ζώνη 1.501 έως 2.500 (3,70), 2ος όροφος (1,01), 21 ετών (1,05):
//   85 × 3,70 × 1,01 × 1,05 = 333,52725 → 333,53€
// + αποθήκη 10 τ.μ.: 10 × 3,70 × 1,05 × 0,10 = 3,885 → 3,89€ (χωρίς όροφο)
// Αξία 85 × 2.000 = 170.000€ → μείωση 20% (ENFIA_WEALTH_REDUCTION, έως 250.000€).
{
  const age = enfiaAgeKeyFromYears(21)!
  ok('21 έτη → συντελεστής 1,05', enfiaAgeCoef(age) === 1.05)
  const main = estimateENFIA({ sqm: 85, zone: '1501_2500', floor: 'second', age, totalValue: 170000, propertyValue: 170000 })!
  ok('κύριο κτίσμα 333,53€', main.basic === 333.53 && main.auxiliary === 0)
  const both = estimateENFIA({ sqm: 85, auxSqm: 10, zone: '1501_2500', floor: 'second', age, totalValue: 170000, propertyValue: 170000 })!
  ok('βοηθητικός 3,89€', both.auxiliary === 3.89)
  ok('ο κύριος φόρος δεν αλλάζει από τον βοηθητικό', both.basic === 333.53)
  ok('μείωση 20% για 170.000€', both.reductionPct === 20)
  // Οι γραμμές στρογγυλεύονται πρώτες, το μισό λεπτό προς τα πάνω (απόφαση
  // ιδιοκτήτη, 02.10.2026): 333,53 + 3,89 = 337,42 · μείωση 20% = 67,484 → 67,48
  // · ετήσιο 269,94. Πριν μετρούσε πάνω στα ακατέργαστα 337,41 και έβγαζε
  // 269,93, ποσό που δεν ξαναβγαίνει από τις γραμμές που τυπώνονται.
  ok('ετήσιο = 337,42 − 67,48 = 269,94€', both.subtotal === 337.42 && both.reductionAmount === 67.48 && both.annual === 269.94)
  ok('ο όροφος δεν αγγίζει τον βοηθητικό', estimateENFIA({ sqm: 85, auxSqm: 10, zone: '1501_2500', floor: 'fifth_plus', age })!.auxiliary === 3.89)
  ok('μόνο βοηθητικός, χωρίς κύριο κτίσμα', estimateENFIA({ sqm: 0, auxSqm: 10, zone: '1501_2500', age })!.auxiliary === 3.89)
  ok('ποσοστό ιδιοκτησίας και στον βοηθητικό', estimateENFIA({ sqm: 85, auxSqm: 10, zone: '1501_2500', age, ownership: 50 })!.auxiliary === 1.94)
}

// ═══ ΕΤΟΣ ΚΑΤΑΣΚΕΥΗΣ ΚΑΙ ΟΡΟΦΟΣ — ΔΙΑΒΑΖΟΝΤΑΙ, ΔΕΝ ΜΑΝΤΕΥΟΝΤΑΙ ═════════════
// Το σφάλμα: η αυτόματη εκτίμηση δεχόταν μόνο αξία και τ.μ. και έπεφτε στις
// προεπιλογές «2ος όροφος» (1,01) και «10-20 ετών» (1,15) — 16,15% πάνω από την
// ουδέτερη βάση, ΠΑΝΤΑ προς την ίδια κατεύθυνση. Τα δύο πεδία ήταν ήδη στη βάση.

// ── Κλιμάκιο παλαιότητας από έτη ────────────────────────────────────────────
{
  ok('0 έτη → y0_4', enfiaAgeKeyFromYears(0) === 'y0_4')
  ok('17 έτη → y15_19', enfiaAgeKeyFromYears(17) === 'y15_19')
  ok('80 έτη → y26_plus', enfiaAgeKeyFromYears(80) === 'y26_plus')
  // Τα σύνορα των κλιμακίων, όπου κρίνεται η διαφορά ενός ολόκληρου συντελεστή.
  ok('σύνορο 4/5', enfiaAgeKeyFromYears(4) === 'y0_4' && enfiaAgeKeyFromYears(5) === 'y5_9')
  ok('σύνορο 9/10', enfiaAgeKeyFromYears(9) === 'y5_9' && enfiaAgeKeyFromYears(10) === 'y10_14')
  ok('σύνορο 14/15', enfiaAgeKeyFromYears(14) === 'y10_14' && enfiaAgeKeyFromYears(15) === 'y15_19')
  ok('σύνορο 19/20', enfiaAgeKeyFromYears(19) === 'y15_19' && enfiaAgeKeyFromYears(20) === 'y20_25')
  ok('σύνορο 25/26', enfiaAgeKeyFromYears(25) === 'y20_25' && enfiaAgeKeyFromYears(26) === 'y26_plus')
}

// ── Κλιμάκιο παλαιότητας από έτος κατασκευής ────────────────────────────────
{
  ok('2009 στο 2026 → 17 ετών → y15_19', enfiaAgeKeyFromYearBuilt(2009, 2026) === 'y15_19')
  ok('2026 στο 2026 → νεόδμητο y0_4', enfiaAgeKeyFromYearBuilt(2026, 2026) === 'y0_4')
  ok('1998 στο 2026 → y26_plus', enfiaAgeKeyFromYearBuilt(1998, 2026) === 'y26_plus')
  ok('δέχεται κείμενο «2009»', enfiaAgeKeyFromYearBuilt('2009', 2026) === 'y15_19')
  ok('χωρίς έτος → null', enfiaAgeKeyFromYearBuilt(null, 2026) === null)
  ok('κενό κείμενο → null', enfiaAgeKeyFromYearBuilt('', 2026) === null)
  ok('παράλογο έτος → null', enfiaAgeKeyFromYearBuilt(1200, 2026) === null)
  // Το «2062» αντί «2006» δεν γίνεται νεόδμητο: θα φόρτωνε τον υψηλότερο συντελεστή (1,25).
  ok('μελλοντικό έτος → null, όχι 1,25', enfiaAgeKeyFromYearBuilt(2062, 2026) === null)
  // Το 1900 ήταν «26 έτη και άνω» (1,00) πριν μπει ο κανόνας των 100 ετών
  // (άρθρο 11 ν.5219/2025)· τώρα είναι «άνω των 100 ετών» με κάθε τρέχον έτος.
  ok('χωρίς έτος υπολογισμού πέφτει στο τρέχον', enfiaAgeKeyFromYearBuilt(1900) === 'over100')
  ok('…ίδιο με το ρητό τρέχον έτος', enfiaAgeKeyFromYearBuilt(1998) === enfiaAgeKeyFromYearBuilt(1998, Number(athensToday().slice(0, 4))))
}

// ═══ ΤΑ ΠΑΛΙΑ ΚΤΙΡΙΑ: 0,8 ΠΡΙΝ ΑΠΟ ΤΟ 1930 ΚΑΙ 0,60 ΑΝΩ ΤΩΝ 100 ΕΤΩΝ ═════════
// Άρθρο 11, Ενότητα Α΄, παρ. 2, περ. β΄ ν.5219/2025 (ΦΕΚ Α΄ 130/18.07.2025),
// αυτολεξεί, με τη λέξη στις αγκύλες σε σημερινή ορθογραφία: «Για τα [κτίρια]
// που ανεγέρθηκαν προ του 1930 εφαρμόζεται συντελεστής παλαιότητας μηδέν
// κόμμα οκτώ (0,8), ενώ για τα [κτίρια] με παλαιότητα άνω των εκατό (100)
// ετών εφαρμόζεται συντελεστής παλαιότητας μηδέν κόμμα εξήντα (0,60).» Η
// μηχανή έδινε 1,00 και στα δύο. Οι αριθμοί
// γράφονται εδώ με τα λόγια του νόμου, όχι με κλήση στη μηχανή. Η σειρά (0,60
// πρώτα όταν ισχύουν και τα δύο) είναι ερμηνεία, γραμμένη στο enfia.ts.
{
  ok('πριν από το 1930: 0,8', enfiaAgeCoef('pre1930') === 0.8)
  ok('άνω των 100 ετών: 0,60', enfiaAgeCoef('over100') === 0.60)

  // ── Τα όρια, ΕΝΦΙΑ 2026 ──
  ok('1925 → άνω των 100 ετών (101 έτη)', enfiaAgeKeyFromYearBuilt(1925, 2026) === 'over100')
  ok('1926 → ακριβώς 100 έτη, ΟΧΙ «άνω των 100»: πριν από το 1930', enfiaAgeKeyFromYearBuilt(1926, 2026) === 'pre1930')
  ok('1927 → πριν από το 1930', enfiaAgeKeyFromYearBuilt(1927, 2026) === 'pre1930')
  ok('1929 → πριν από το 1930', enfiaAgeKeyFromYearBuilt(1929, 2026) === 'pre1930')
  ok('1930 → ο πίνακας, 26 έτη και άνω (1,00)', enfiaAgeKeyFromYearBuilt(1930, 2026) === 'y26_plus')
  // Τα 100/101 έτη χωριστά από το 1930: τον ΕΝΦΙΑ 2031 το κτίριο του 1930 έχει
  // 101 χρόνια χωρίς να είναι «προ του 1930»· του 1931 έχει 100 ακριβώς.
  ok('ΕΝΦΙΑ 2031: 1930 → 101 έτη, άνω των 100', enfiaAgeKeyFromYearBuilt(1930, 2031) === 'over100')
  ok('ΕΝΦΙΑ 2031: 1931 → 100 έτη, ο πίνακας', enfiaAgeKeyFromYearBuilt(1931, 2031) === 'y26_plus')
  // Από έτη και έτος φορολογίας, ίδια απάντηση.
  ok('101 έτη το 2026 → άνω των 100', enfiaAgeKeyFromYears(101, 2026) === 'over100')
  ok('100 έτη το 2026 → πριν από το 1930', enfiaAgeKeyFromYears(100, 2026) === 'pre1930')
  ok('96 έτη το 2026 (1930) → 26 έτη και άνω', enfiaAgeKeyFromYears(96, 2026) === 'y26_plus')
  ok('97 έτη το 2026 (1929) → πριν από το 1930', enfiaAgeKeyFromYears(97, 2026) === 'pre1930')

  // ── Τα ποσά. Η τιμή ζώνης και ο όροφος γράφονται ρητά ──
  // Ο ιδιοκτήτης έγραψε «κτίριο του 1925, 80 τ.μ. → 67,20 αντί για 112,00».
  // Τα 112,00€ βγαίνουν με ισόγειο (ή 1ο) και τιμή ζώνης έως 750€/τ.μ.: κύριος
  // φόρος 80 × 2,00 = 160,00€, μείωση 30% (αξία έως 100.000€) → 112,00€.
  const run = (yearBuilt: number, sqm: number, floor: string, price: number, taxYear = 2026) => {
    const zone = zoneKeyFromPricePerSqm(price)!
    const v = sqm * price
    return estimateENFIA({ sqm, zone, floor, age: enfiaAgeKeyFromYearBuilt(yearBuilt, taxYear) ?? undefined, totalValue: v, propertyValue: v, year: taxYear })!
  }
  const old80 = estimateENFIA({ sqm: 80, zone: '0_750', floor: 'ground', age: 'y26_plus', totalValue: 56_000, propertyValue: 56_000 })!
  ok('πριν: 1925, 80 τ.μ., ισόγειο, ζώνη 700€ → 112,00€', old80.annual === 112)
  const r80 = run(1925, 80, 'ground', 700)
  ok('τώρα: 1925, 80 τ.μ., ισόγειο, ζώνη 700€ → 67,20€', r80.annual === 67.20)
  ok('…κύριος φόρος 80 × 2,00 × 0,60 = 96,00€, μείωση 30% 28,80€', r80.basic === 96 && r80.reductionPct === 30 && r80.reductionAmount === 28.80)
  ok('…και ο λόγος είναι ακριβώς 0,60', Math.round(r80.annual / old80.annual * 1000) / 1000 === 0.6)
  // 90 τ.μ., 2ος όροφος (1,01), ζώνη 751–1.500 (2,80). Με τιμή 1.000€ η αξία
  // 90.000€ μένει στο κλιμάκιο του 30%· με 1.200€ περνά στο 25%. Το «ήταν» των
  // ετικετών είναι ο ίδιος υπολογισμός με παλαιότητα 1,00, πριν από τον κανόνα
  // των παλιών κτιρίων· δεν αφορά το σημείο της τιμής ζώνης πιο κάτω.
  ok('1925, 90 τ.μ., 2ος, ζώνη 1.000€ → 106,90€ (με παλαιότητα 1,00 ήταν 178,16€)', run(1925, 90, 'second', 1000).annual === 106.90)
  ok('1927, 90 τ.μ., 2ος, ζώνη 1.000€ → 142,53€ (με παλαιότητα 1,00 ήταν 178,16€)', run(1927, 90, 'second', 1000).annual === 142.53)
  ok('1925, 90 τ.μ., 2ος, ζώνη 1.200€ → 114,53€ (με παλαιότητα 1,00 ήταν 190,89€)', run(1925, 90, 'second', 1200).annual === 114.53)
  ok('1927, 90 τ.μ., 2ος, ζώνη 1.200€ → 152,71€ (με παλαιότητα 1,00 ήταν 190,89€)', run(1927, 90, 'second', 1200).annual === 152.71)
  // ── ΤΟ ΣΗΜΕΙΟ ΤΗΣ ΤΙΜΗΣ ΖΩΝΗΣ (178,16 ΕΝΑΝΤΙ 190,89) ΕΙΝΑΙ ΑΝΟΙΧΤΟ ──
  // Δεν υλοποιήθηκε: περιμένει απόφαση. Ίδιο διαμέρισμα, 90 τ.μ., 2ος, 26+ ετών,
  // τιμή ζώνης 1.200€: κύριος φόρος 90 × 2,80 × 1,01 × 1,00 = 254,52€ και το
  // ποσό κρίνεται από την αξία που διαλέγει το κλιμάκιο της μείωσης.
  //   · τ.μ. × τιμή ζώνης (ο υπολογιστής σήμερα): 108.000€ → 25% → 190,89€
  //   · φορολογητέα αξία του άρθρου 6 παρ. 8.1 ν.5219/2025: 90 × 1.200 × Σ.
  //     Ορόφου 2ου 1,05 έως 1,15 × Σ. Επιφάνειας 1,00 × Σ. Παλαιότητας 26+ 0,60
  //     = 68.040€ έως 74.520€ → 30% → 178,16€
  // Οι δύο γραμμές από κάτω κλειδώνουν την ΤΡΕΧΟΥΣΑ συμπεριφορά, όχι απάντηση.
  ok('1930, 90 τ.μ., 2ος, ζώνη 1.000€ → 178,16€ (κάτω από το όριο με όποια αξία κι αν κριθεί)', run(1930, 90, 'second', 1000).annual === 178.16)
  ok('1930, 90 τ.μ., 2ος, ζώνη 1.200€ → 190,89€: τρέχουσα συμπεριφορά, εκκρεμεί το σημείο τιμής ζώνης', run(1930, 90, 'second', 1200).annual === 190.89)
  // Ο βοηθητικός χώρος παίρνει τον ίδιο συντελεστή (Ενότητα Α΄ παρ. 3 β΄).
  const aux = estimateENFIA({ sqm: 0, auxSqm: 10, zone: '751_1500', age: 'over100' })!
  ok('βοηθητικός χώρος 10 τ.μ., άνω των 100: 10 × 2,80 × 0,60 × 0,10 = 1,68€', aux.auxiliary === 1.68)

  // ── Η καρτέλα του ακινήτου: από το έτος κατασκευής ──
  const card = (yearBuilt: number | null, value: number, sqm: number, floor: string) =>
    estimateENFIAFromFacts({ value, sqm, yearBuilt, floor, taxYear: 2026 })!
  ok('καρτέλα: 1925, 80 τ.μ., αξία 56.000€, ισόγειο → 67,20€', card(1925, 56_000, 80, 'Ισόγειο').annual === 67.20)
  ok('καρτέλα: 1925, 90 τ.μ., αξία 90.000€, 2ος → 106,90€', card(1925, 90_000, 90, '2ος').annual === 106.90)
  ok('καρτέλα: 1927, 90 τ.μ., αξία 90.000€, 2ος → 142,53€', card(1927, 90_000, 90, '2ος').annual === 142.53)
  // ΑΓΝΩΣΤΟ ΕΤΟΣ → ΟΥΔΕΤΕΡΟ. Χωρίς έτος κατασκευής, ή με έτος που είναι
  // πληκτρολόγηση, ο συντελεστής μένει 1,00: ούτε 0,60 ούτε 1,25.
  const neutral = card(null, 56_000, 80, 'Ισόγειο').annual
  ok('καρτέλα χωρίς έτος → 1,00, ίδιο με τα 112,00€', neutral === 112)
  ok('έτος 1750 (πριν από το 1800) → ουδέτερο, όχι 0,60', enfiaAgeKeyFromYearBuilt(1750, 2026) === null && card(1750, 56_000, 80, 'Ισόγειο').annual === neutral)
  ok('έτος «0» → ουδέτερο', enfiaAgeKeyFromYearBuilt(0, 2026) === null)

  // ── Τα αποθηκευμένα κλειδιά ──
  // Όποιος είχε διαλέξει «26 έτη και άνω» ή παλιό κλειδί μένει στο 1,00: η
  // μηχανή δεν ξέρει το έτος του, οπότε δεν μαντεύει 0,60 ή 0,8.
  for (const k of ['y26_plus', '25_30', 'over_30']) ok(`το αποθηκευμένο «${k}» μένει 1,00`, enfiaAgeCoef(k) === 1.00)
  ok('τα νέα κλειδιά δεν μεταφράζονται σε άλλα', enfiaAgeCoef(' over100 ') === 0.60 && enfiaAgeCoef('pre1930') === 0.8)
}

// ── Κλειδί ορόφου από ό,τι κρατά η καρτέλα ──────────────────────────────────
{
  ok('«Υπόγειο» → basement', enfiaFloorKeyFromValue('Υπόγειο') === 'basement')
  ok('«Ημιυπόγειο» → basement', enfiaFloorKeyFromValue('Ημιυπόγειο') === 'basement')
  ok('«Ισόγειο» → ground', enfiaFloorKeyFromValue('Ισόγειο') === 'ground')
  ok('«Υπερυψωμένο ισόγειο» → ground', enfiaFloorKeyFromValue('Υπερυψωμένο ισόγειο') === 'ground')
  ok('«Ημιώροφος» → ground', enfiaFloorKeyFromValue('Ημιώροφος') === 'ground')
  ok('«1ος» → first', enfiaFloorKeyFromValue('1ος') === 'first')
  ok('«2ος» → second', enfiaFloorKeyFromValue('2ος') === 'second')
  ok('«3ος» → third', enfiaFloorKeyFromValue('3ος') === 'third')
  ok('«7ος και άνω» → fifth_plus', enfiaFloorKeyFromValue('7ος και άνω') === 'fifth_plus')
  ok('σκέτος αριθμός 2 → second', enfiaFloorKeyFromValue(2) === 'second')
  ok('σκέτο 0 → ground', enfiaFloorKeyFromValue(0) === 'ground')
  ok('ήδη κανονικό κλειδί μένει ίδιο', enfiaFloorKeyFromValue('fifth_plus') === 'fifth_plus')
  // Ο νόμος βάζει 4ο ΚΑΙ 5ο στο 1,02· από τον 6ο και πάνω 1,03.
  ok('4ος → 1,02', enfiaFloorCoef(enfiaFloorKeyFromValue('4ος')) === 1.02)
  ok('5ος → 1,02, όχι 1,03', enfiaFloorCoef(enfiaFloorKeyFromValue('5ος')) === 1.02)
  ok('6ος → 1,03', enfiaFloorCoef(enfiaFloorKeyFromValue('6ος')) === 1.03)
  ok('«Δώμα / Ρετιρέ» ασαφές → null', enfiaFloorKeyFromValue('Δώμα / Ρετιρέ') === null)
  ok('κενό ή απόν → null', enfiaFloorKeyFromValue('') === null && enfiaFloorKeyFromValue(null) === null)
  ok('άγνωστο κείμενο → null', enfiaFloorKeyFromValue('κάτι άλλο') === null)
  // Κλειδί αντικειμένου δεν είναι όροφος: αλλιώς ο συντελεστής γινόταν συνάρτηση και ο φόρος NaN.
  ok('«constructor» δεν είναι όροφος', enfiaFloorKeyFromValue('constructor') === null)
  ok('«toString» → συντελεστής 1,00', enfiaFloorCoef('toString') === 1.00)
}

// ── Ουδέτεροι συντελεστές όταν λείπουν τα στοιχεία ──────────────────────────
{
  ok('χωρίς όροφο → 1,00', enfiaFloorCoef(undefined) === 1.00 && enfiaFloorCoef(null) === 1.00)
  ok('χωρίς παλαιότητα → 1,00', enfiaAgeCoef(undefined) === 1.00 && enfiaAgeCoef(null) === 1.00)
  const bare = estimateENFIA({ sqm: 100, zone: '1501_2500' })!
  ok('εκτίμηση χωρίς όροφο/παλαιότητα = τ.μ.×ΣΒΦ σκέτο', near(bare.basic, 100 * 3.70, 0.01))
}

// ── Η εκτίμηση από στοιχεία ακινήτου διαβάζει πλέον έτος και όροφο ──────────
{
  // 90 τ.μ., αξία 180.000€ → 2.000€/τ.μ. → ζώνη 1501_2500 (ΣΒΦ 3,70), μείωση 20%.
  const bare = estimateENFIAFromFacts({ value: 180000, sqm: 90 })!
  ok('χωρίς στοιχεία: κανένας συντελεστής', near(bare.basic, 90 * 3.70, 0.01))
  ok('χωρίς στοιχεία: ετήσιο 266,40€', bare.annual === 266.40)

  const real = estimateENFIAFromFacts({ value: 180000, sqm: 90, yearBuilt: 2009, floor: '2ος', taxYear: 2026 })!
  ok('με στοιχεία: 17 ετών (1,10) × 2ος όροφος (1,01)', near(real.basic, 90 * 3.70 * 1.01 * 1.10, 0.01))

  // Ακίνητο του οποίου οι ΠΡΑΓΜΑΤΙΚΟΙ συντελεστές είναι 1,00 και 1,00.
  const neutral = estimateENFIAFromFacts({ value: 180000, sqm: 90, yearBuilt: 1990, floor: 'Ισόγειο', taxYear: 2026 })!
  ok('ουδέτερο ακίνητο = εκτίμηση χωρίς στοιχεία', near(neutral.annual, bare.annual, 0.01))
  ok('ΧΩΡΙΣ ΣΤΟΙΧΕΙΑ ΔΕΝ ΕΙΝΑΙ ΜΕΓΑΛΥΤΕΡΗ ΑΠΟ ΤΟ ΟΥΔΕΤΕΡΟ', bare.annual <= neutral.annual)

  // Η παλιά προεπιλογή, ρητά: 2ος όροφος + 10-20 ετών, πάντα πάνω από την ουδέτερη.
  const oldDefault = estimateENFIA({
    sqm: 90, zone: '1501_2500', floor: 'second', age: '10_20',
    totalValue: 180000, propertyValue: 180000,
  })!
  ok('η παλιά προεπιλογή ήταν 309,42€ αντί 266,40€', oldDefault.annual === 309.42)
  ok('μεροληψία +16,15% προς τα πάνω', near(oldDefault.annual / bare.annual, 1.1615, 0.0005))

  // Τα στοιχεία δεν σπρώχνουν μόνο προς τα πάνω: το υπόγειο κατεβάζει (0,98).
  const bsm = estimateENFIAFromFacts({ value: 180000, sqm: 90, yearBuilt: 1990, floor: 'Υπόγειο', taxYear: 2026 })!
  ok('υπόγειο → χαμηλότερο από το ουδέτερο', bsm.annual < neutral.annual)
  // Και το νεόδμητο ανεβάζει (1,25) — ο πραγματικός συντελεστής, όχι μαντεψιά.
  const brandNew = estimateENFIAFromFacts({ value: 180000, sqm: 90, yearBuilt: 2024, floor: 'Ισόγειο', taxYear: 2026 })!
  ok('νεόδμητο → υψηλότερο από το ουδέτερο', brandNew.annual > neutral.annual)

  // Άχρηστα στοιχεία δεν φουσκώνουν την εκτίμηση — γυρίζουν στο ουδέτερο.
  const junk = estimateENFIAFromFacts({ value: 180000, sqm: 90, yearBuilt: 0, floor: 'Δώμα / Ρετιρέ', taxYear: 2026 })!
  ok('άκυρα στοιχεία → ουδέτερη εκτίμηση', near(junk.annual, bare.annual, 0.01))
  ok('άκυρα στοιχεία δεν ανεβάζουν', junk.annual <= neutral.annual)
}

// ═══ ΠΟΙΟ ΝΟΥΜΕΡΟ ΙΣΧΥΕΙ — ΤΟ ΔΗΛΩΜΕΝΟ ΝΙΚΑ ΤΗΝ ΕΚΤΙΜΗΣΗ ══════════════════
// Το σφάλμα: οι Υπηρεσίες προτιμούσαν την εκτίμηση και έσβηναν το ποσό που είχε
// αντιγράψει ο ιδιοκτήτης από το εκκαθαριστικό· ο Προϋπολογισμός διάβαζε μόνο το
// χειροκίνητο και έδειχνε 0 όταν είχε χρησιμοποιηθεί ο υπολογιστής.
{
  const est = estimateENFIA({ sqm: 100, zone: '1501_2500', floor: 'second', age: '10_20', ownership: 100 })!
  ok('η εκτίμηση υπάρχει, για να έχει νόημα η σύγκριση', est.annual > 0)

  const declared = enfiaInUse('520', '', est.annual)
  ok('το δηλωμένο νικά την εκτίμηση', declared.annual === 520 && declared.source === 'declared')
  ok('το μηνιαίο βγαίνει από το δηλωμένο', near(declared.monthly, 520 / 12, 0.01))

  const onlyEst = enfiaInUse('', '', est.annual)
  ok('χωρίς δηλωμένο, ισχύει η εκτίμηση', onlyEst.annual === est.annual && onlyEst.source === 'estimate')

  ok('κενά και στα δύο → μηδέν, με πηγή «καμία»',
     enfiaInUse('', '', null).annual === 0 && enfiaInUse('', '', null).source === 'none')
  ok('χωρίς εκτίμηση αλλά με δηλωμένο → δηλωμένο',
     enfiaInUse('300', '', null).source === 'declared')

  // Το μηνιαίο πεδίο είναι εναλλακτική είσοδος, όχι δεύτερος άξονας.
  ok('μόνο μηνιαίο → ανάγεται σε ετήσιο', enfiaInUse('', '40', est.annual).annual === 480)
  ok('το ετήσιο υπερισχύει του μηνιαίου', enfiaInUse('600', '40', est.annual).annual === 600)

  // Τιμές που αφήνει πίσω της μια φόρμα δεν είναι δηλώσεις του χρήστη.
  ok('το μηδέν δεν μετρά ως δήλωση', enfiaInUse('0', '', est.annual).source === 'estimate')
  ok('το κενό κείμενο ούτε', enfiaInUse('   ', '', est.annual).source === 'estimate')
  ok('το αρνητικό ούτε', enfiaInUse('-5', '', est.annual).source === 'estimate')
  ok('τα σκουπίδια ούτε', enfiaInUse('άσχετο', '', est.annual).source === 'estimate')
  // Ελληνικό δεκαδικό κόμμα: «520,50» δεν είναι NaN.
  ok('δέχεται δεκαδικό κόμμα', enfiaInUse('520,50', '', est.annual).annual === 520.5)
  ok('εκτίμηση με μηδέν ετήσιο δεν επιλέγεται',
     enfiaInUse('', '', 0).source === 'none')
}

// ΑΔΥΝΑΤΗ ΠΑΛΑΙΟΤΗΤΑ → ΟΥΔΕΤΕΡΟ, ΟΧΙ ΑΚΡΙΒΟΤΕΡΟ.
// Το -3 περνούσε το `y <= 4` και έπαιρνε το κλιμάκιο «Έως 4 έτη», δηλαδή τον
// ΥΨΗΛΟΤΕΡΟ συντελεστή (1,25): ακίνητο με μελλοντικό έτος κατασκευής χρεωνόταν
// σαν ολοκαίνουργιο. Η αρχή είναι μία — άγνωστο ή αδύνατο σημαίνει 1,00.
ok('αρνητικά έτη → ουδέτερο, όχι νεόδμητο', enfiaAgeKeyFromYears(-3) === null)
ok('μηδέν έτη → νεόδμητο (κανονική περίπτωση)', enfiaAgeKeyFromYears(0) === 'y0_4')

// ═══ ΤΟ ΠΕΡΣΙΝΟ ΠΟΣΟ ═══════════════════════════════════════════════════════
// Ο ΕΝΦΙΑ ενός ακινήτου δεν αλλάζει από χρονιά σε χρονιά παρά μόνο αν αλλάξει
// το ακίνητο ή ο νόμος. Άρα το περσινό εκκαθαριστικό είναι ασύγκριτα
// ακριβέστερο από κάθε μοντελοποίηση και προηγείται της εκτίμησης.
{
  ok('περσινό ετήσιο, όπως δόθηκε', enfiaLastYearAnnual({ annual: '480' }) === 480)
  ok('περσινό από δόσεις', enfiaLastYearAnnual({ instalment: '40', instalments: '12' }) === 480)
  ok('το ετήσιο νικά τις δόσεις', enfiaLastYearAnnual({ annual: '500', instalment: '40', instalments: '12' }) === 500)
  ok('δόση χωρίς πλήθος δεν αρκεί', enfiaLastYearAnnual({ instalment: '40' }) === 0)
  ok('πλήθος χωρίς δόση δεν αρκεί', enfiaLastYearAnnual({ instalments: '12' }) === 0)
  ok('δεκαδικό κόμμα στη δόση', enfiaLastYearAnnual({ instalment: '40,50', instalments: '10' }) === 405)
  ok('κενό δίνει μηδέν', enfiaLastYearAnnual({}) === 0)

  const est = estimateENFIA({ sqm: 100, zone: '1501_2500', floor: 'second', age: 'y10_14' })!
  ok('το περσινό νικά την εκτίμηση', enfiaInUse('', '', est.annual, 480).source === 'lastYear')
  ok('το περσινό δίνει το ποσό του', enfiaInUse('', '', est.annual, 480).annual === 480)
  ok('το φετινό νικά το περσινό', enfiaInUse('520', '', est.annual, 480).source === 'declared')
  ok('χωρίς περσινό, ισχύει η εκτίμηση', enfiaInUse('', '', est.annual, 0).source === 'estimate')
  ok('περσινό μηδέν δεν μετρά', enfiaInUse('', '', est.annual, 0).annual === est.annual)
  ok('μόνο περσινό, χωρίς εκτίμηση', enfiaInUse('', '', null, 480).source === 'lastYear')
  ok('μηνιαία αναγωγή περσινού', enfiaInUse('', '', null, 480).monthly === 40)
}

// ── ΤΟ ΜΕΡΙΔΙΟ ΤΟΥ ΣΥΝΙΔΙΟΚΤΗΤΗ ΠΕΡΝΑ ΑΠΟ ΤΑ ΚΛΙΜΑΚΙΑ ────────────────────
// Ο καλών διαιρούσε το ετήσιο ποσό στο τέλος. Η διαίρεση είναι γραμμική· ο
// ΕΝΦΙΑ δεν είναι: πρόσθετος φόρος στις 400.000€, προσαύξηση στις 500.000€,
// κλιμακωτή μείωση καθώς ανεβαίνει η περιουσία. Ο συνιδιοκτήτης χρεωνόταν
// κλάσμα φόρων που δεν οφείλει καθόλου.
{
  const whole = estimateENFIAFromFacts({ value: 900000, sqm: 200, propType: 'apartment' })!
  const third = estimateENFIAFromFacts({ value: 900000, sqm: 200, propType: 'apartment', ownershipPct: 33.3333 })!
  ok('ολόκληρο: υπάρχει πρόσθετος φόρος και προσαύξηση', whole.extra > 0 && whole.supplementary > 0)
  ok('στο ένα τρίτο δεν οφείλεται πρόσθετος φόρος', third.extra === 0)
  ok('ούτε προσαύξηση', third.supplementary === 0)
  ok('και το ποσό ΔΕΝ είναι το ένα τρίτο του ολόκληρου',
    Math.abs(third.annual - whole.annual / 3) > 900)
  ok('είναι πολύ χαμηλότερο', third.annual < whole.annual / 2)
  // ΧΩΡΙΣ ΠΟΣΟΣΤΟ ΤΙΠΟΤΑ ΔΕΝ ΑΛΛΑΖΕΙ: 100% είναι η προεπιλογή.
  ok('χωρίς ποσοστό, ίδιο με 100%',
    estimateENFIAFromFacts({ value: 180000, sqm: 90, ownershipPct: 100 })!.annual
    === estimateENFIAFromFacts({ value: 180000, sqm: 90 })!.annual)
  // ΟΥΤΕ ΚΑΤΩ ΑΠΟ ΤΑ ΚΑΤΩΦΛΙΑ ΕΙΝΑΙ ΓΡΑΜΜΙΚΟ ΚΑΙ ΕΙΝΑΙ ΣΩΣΤΟ. Ο κύριος
  // φόρος όντως μισός (333,00 → 166,50), αλλά η αυτόματη μείωση ανά συνολική
  // περιουσία ανεβαίνει από 20% σε 30% όταν η περιουσία πέφτει στο μισό. Ο
  // συνιδιοκτήτης πληρώνει ΛΙΓΟΤΕΡΑ από το μισό και αυτό λέει ο νόμος.
  const small = estimateENFIAFromFacts({ value: 180000, sqm: 90 })!
  const half = estimateENFIAFromFacts({ value: 180000, sqm: 90, ownershipPct: 50 })!
  ok('ο κύριος φόρος είναι ακριβώς ο μισός', Math.abs(half.basic - small.basic / 2) < 0.02)
  ok('η μείωση περιουσίας μεγαλώνει', half.reductionPct > small.reductionPct)
  ok('άρα το ετήσιο είναι λιγότερο από το μισό', half.annual < small.annual / 2)
}

// ── ΤΟ ΜΕΤΡΟ ΑΚΟΛΟΥΘΕΙ ΤΗ ΧΡΟΝΙΑ ΤΟΥ ΝΟΜΟΥ ────────────────────────────────
// ΤΟ ΠΡΩΤΟ ΣΦΑΛΜΑ. Ο κατάλογος δεν είχε έννοια χρόνου. Η ΔΙΟΡΘΩΣΗ ΤΟΥ ΕΙΧΕ
// ΔΕΥΤΕΡΟ: έγραψε ότι το μέτρο λήγει το 2026, ενώ από τον ΕΝΦΙΑ 2027 γίνεται
// πλήρης απαλλαγή με τα ίδια όρια (άρθρο 17 παρ. 3 ν.5219/2025). Ο ιδιοκτήτης
// στο χωριό θα έβλεπε το 2027 ολόκληρο φόρο που δεν χρωστά.
{
  const KEY = 'small_settlement_2026'
  const rd = ENFIA_REDUCTIONS.find(r => r.key === KEY)!
  ok('το μέτρο δεν λήγει, αλλάζει ποσοστό', rd.untilYear == null && rd.pctFrom?.year === 2027 && rd.pctFrom.pct === 100)
  ok('και ξεκινά το 2026', rd.sinceYear === 2026)

  ok('το 2026 δίνει 50%', enfiaReductionPct(KEY, 200000, 2026) === 50)
  ok('από το 2027 δίνει 100%', enfiaReductionPct(KEY, 200000, 2027) === 100 && enfiaReductionPct(KEY, 200000, 2030) === 100)
  ok('το 2025 δεν υπήρχε', enfiaReductionPct(KEY, 200000, 2025) === 0)
  ok('και η οθόνη το ξέρει',
    enfiaReductionInForce(KEY, 2026) && enfiaReductionInForce(KEY, 2027) && !enfiaReductionInForce(KEY, 2025))
  ok('το όριο αξίας κρατά και στην απαλλαγή', enfiaReductionPct(KEY, 400001, 2027) === 0)

  // ΤΟ ΑΓΝΩΣΤΟ ΕΤΟΣ ΔΕΝ ΔΙΝΕΙ ΕΚΠΤΩΣΗ ΠΟΥ ΛΗΓΕΙ. Το να δεις φόρο μεγαλύτερο
  // από τον πραγματικό κοστίζει μια ερώτηση· μικρότερο, πρόστιμο.
  ok('χωρίς έτος, το μέτρο με χρονιά έναρξης δεν εφαρμόζεται', enfiaReductionPct(KEY, 200000) === 0)

  // ΚΑΙ ΤΑ ΜΟΝΙΜΑ ΜΕΤΡΑ ΔΕΝ ΠΑΡΑΣΥΡΟΝΤΑΙ. Χωρίς αυτόν τον έλεγχο, ένα «μηδέν
  // παντού όταν λείπει το έτος» θα περνούσε πράσινο και θα ακρίβαινε κάθε
  // εκτίμηση που δεν δηλώνει χρονιά.
  ok('η αναπηρία δεν λήγει και ισχύει χωρίς έτος', enfiaReductionPct('disability', 200000) === 100)
  ok('το ίδιο και με έτος πολύ μπροστά', enfiaReductionPct('disability', 200000, 2031) === 100)

  // ── ΤΟ ΟΡΙΟ ΑΞΙΑΣ ΤΗΡΕΙΤΑΙ ΑΠΟ ΤΗ ΜΗΧΑΝΗ, ΟΧΙ ΜΟΝΟ ΑΠΟ ΤΗ ΣΗΜΕΙΩΣΗ ──────
  // Δεύτερη φορά το ίδιο σφάλμα στον ίδιο πίνακα: το `pctOver` γράφτηκε επειδή
  // το κατώφλι της ασφαλισμένης κατοικίας ζούσε μόνο στη σημείωση. Ακριβώς
  // δίπλα, το «αξία κατοικίας ≤400.000€» έκανε το ίδιο.
  ok('το μέτρο δηλώνει το ανώτατο όριο αξίας', rd.maxHomeValue === 400000)
  ok('κάτω από το όριο δίνεται', enfiaReductionPct(KEY, 399999, 2026) === 50)
  ok('πάνω από το όριο δεν δίνεται καθόλου', enfiaReductionPct(KEY, 400001, 2026) === 0)
  ok('ακριβώς στο όριο δίνεται', enfiaReductionPct(KEY, 400000, 2026) === 50)
  // ΑΓΝΩΣΤΗ ΑΞΙΑ ΔΕΝ ΤΙΜΩΡΕΙΤΑΙ. Τα υπόλοιπα κριτήρια τα βεβαιώνει ο χρήστης
  // τσεκάροντας το κουτί· να του κοπεί η μείωση επειδή δεν συμπλήρωσε πεδίο
  // θα ήταν σιωπηλή τιμωρία για κενό, όχι εφαρμογή του νόμου.
  ok('χωρίς δηλωμένη αξία, το όριο δεν κρίνει', enfiaReductionPct(KEY, 0, 2026) === 50)
  ok('και η οθόνη λέει το ίδιο',
    enfiaReductionInForce(KEY, 2026, 399999) && !enfiaReductionInForce(KEY, 2026, 400001))

  // ΚΑΙ ΤΟ ΤΕΛΙΚΟ ΠΟΣΟ ΑΛΛΑΖΕΙ, ΟΧΙ ΜΟΝΟ ΤΟ ΠΟΣΟΣΤΟ. Χωρίς αυτό, η μηχανή θα
  // μπορούσε να αγνοεί το έτος και οι παραπάνω έλεγχοι να μένουν πράσινοι.
  const base = { sqm: 100, zone: '751_1500', totalValue: 200000, propertyValue: 200000, reductions: [KEY] }
  const y26 = estimateENFIA({ ...base, year: 2026 })!
  const y27 = estimateENFIA({ ...base, year: 2027 })!
  const none27 = estimateENFIA({ ...base, reductions: [], year: 2027 })!
  ok('ο ΕΝΦΙΑ του 2026 είναι μειωμένος', y26.annual > 0 && y26.annual < none27.annual)
  ok('και του 2027 μηδενικός', y27.annual === 0)
}

// ── ΚΑΘΕ ΟΡΙΟ ΠΟΥ ΛΕΕΙ Η ΣΗΜΕΙΩΣΗ ΕΧΕΙ ΚΑΙ ΠΕΔΙΟ ΓΙΑ ΤΗ ΜΗΧΑΝΗ ────────────
// ΓΙΑΤΙ ΔΟΜΙΚΟΣ ΚΑΝΟΝΑΣ ΚΑΙ ΟΧΙ ΑΚΟΜΗ ΕΝΑΣ ΕΛΕΓΧΟΣ ΤΙΜΗΣ. Το σφάλμα «ο κανόνας
// ζει στη σημείωση και η μηχανή δεν τον ξέρει» συνέβη ΔΥΟ φορές στον ίδιο
// πίνακα, με δύο χρόνια απόσταση. Ενας έλεγχος για τη συγκεκριμένη τιμή δεν
// εμποδίζει την τρίτη: εμποδίζει μόνο ο κανόνας ότι κάθε σημείωση που δηλώνει
// ανώτατη αξία κατοικίας οφείλει να έχει δίπλα της το `maxHomeValue`.
{
  const CEILING = /αξία κατοικίας ≤([\d.]+)/
  for (const rd of ENFIA_REDUCTIONS) {
    const m = CEILING.exec(rd.note)
    if (!m) continue
    const stated = Number(m[1].replace(/\./g, ''))
    ok(`η «${rd.key}» τηρεί το όριο που λέει η σημείωσή της`, rd.maxHomeValue === stated)
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΟΣΟΣΤΟ ΙΔΙΟΚΤΗΣΙΑΣ ΕΦΑΡΜΟΖΕΤΑΙ ΜΙΑ ΦΟΡΑ ΚΙ ΜΟΝΟ ΟΠΟΥ ΠΡΕΠΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Οι δύο αξίες που δέχεται η μηχανή ΔΕΝ είναι η ίδια:
//
//   `totalValue`     συνολική περιουσία ΤΟΥ ΦΟΡΟΛΟΓΟΥΜΕΝΟΥ → ΜΕΡΙΔΙΟ
//   `propertyValue`  αντικειμενική αξία ΤΟΥ ΑΚΙΝΗΤΟΥ       → ΟΛΟΚΛΗΡΗ
//
// Ο δημόσιος υπολογιστής περνούσε κι τις δύο ίσες με το μερίδιο. Η
// `enfiaExtraPropertyTax` κόβει η ίδια στο ποσοστό, οπότε το 50% έμπαινε
// δεύτερη φορά — κι μαζί έπεφτε κι το κατώφλι των 400.000€, κάτω από το οποίο
// ο πρόσθετος φόρος δεν υπάρχει καθόλου. Ο έλεγχος από κάτω κλειδώνει κι τη
// διαφορά κι τη σιωπή της: με ιδιοκτησία 100% τα δύο μονοπάτια ταυτίζονται.
// ═══════════════════════════════════════════════════════════════════════════
{
  const base = { sqm: 300, zone: '2501_3000', floor: 'second', age: 'y26_plus' }
  const FULL = 300 * 3000            // 900.000€ η αξία του ακινήτου
  const HALF = FULL / 2              // 450.000€ το μερίδιο του συνιδιοκτήτη

  const doubled = estimateENFIA({ ...base, ownership: 50, totalValue: HALF, propertyValue: HALF })!
  const correct = estimateENFIA({ ...base, ownership: 50, totalValue: HALF, propertyValue: FULL })!

  ok('ο βασικός φόρος δεν επηρεάζεται: το ποσοστό ήταν πάντα σωστό εκεί',
     doubled.basic === correct.basic)
  ok('ο πρόσθετος φόρος της Ενότητας Γ έλειπε σχεδόν ολόκληρος',
     near(doubled.extra, 50) && near(correct.extra, 1000))
  ok('το ετήσιο έβγαινε 950,00€ χαμηλότερο',
     near(correct.annual - doubled.annual, 950))
  ok('κι το λάθος ήταν ΠΑΝΤΑ προς τα κάτω', doubled.annual < correct.annual)

  // ΚΑΜΙΑ ΑΛΛΑΓΗ ΓΙΑ ΟΠΟΙΟΝ ΕΧΕΙ ΟΛΟΚΛΗΡΟ ΤΟ ΑΚΙΝΗΤΟ — δηλαδή για τη
  // συντριπτική πλειοψηφία όσων ανοίγουν τη δημόσια σελίδα.
  // Γράφεται όπως το κάνει η οθόνη: μερίδιο = αξία × ποσοστό. Στο 100% το
  // μερίδιο ΕΙΝΑΙ η αξία, οπότε παλιά κι νέα είσοδος συμπίπτουν.
  const asScreen = (own: number, propertyValue: number) =>
    estimateENFIA({ ...base, ownership: own, totalValue: FULL * own / 100, propertyValue })!.annual
  ok('στο 100% τα δύο μονοπάτια είναι ταυτόσημα',
     asScreen(100, FULL * 100 / 100) === asScreen(100, FULL))
  ok('κι στο 50% διαφέρουν, που είναι όλο το εύρημα',
     asScreen(50, FULL * 50 / 100) !== asScreen(50, FULL))

  // Κάτω από το αφορολόγητο των 400.000€ η Ενότητα Γ δεν παίζει καθόλου, οπότε
  // το σφάλμα ήταν αόρατο: γι' αυτό επιβίωσε σε δημόσια σελίδα.
  const small = { sqm: 85, zone: '751_1500', floor: 'second', age: 'y26_plus' }
  const sFull = 85 * 1400, sHalf = sFull / 2
  ok('σε μικρό διαμέρισμα δεν υπήρχε καμία διαφορά',
     estimateENFIA({ ...small, ownership: 50, totalValue: sHalf, propertyValue: sHalf })!.annual ===
     estimateENFIA({ ...small, ownership: 50, totalValue: sHalf, propertyValue: sFull })!.annual)
}

// ── Ο ΜΙΚΡΟΣ ΟΙΚΙΣΜΟΣ ΔΕΝ ΙΣΧΥΕΙ ΣΤΗΝ ΗΠΕΙΡΩΤΙΚΗ ΑΤΤΙΚΗ ─────────────────────
// Άρθρο 17 παρ. 3 ν.5219/2025 (άρθρο 10 ν.5246/2025): εξαιρούνται οι οικισμοί
// της Περιφέρειας Αττικής, πλην Π.Ε. Νήσων. Η μηχανή έδινε τη μείωση παντού.
{
  const KEY = 'small_settlement_2026'
  ok('ΤΚ Αθήνας: ηπειρωτική Αττική', atticaMainlandFromPostcode('105 58') === true)
  ok('ΤΚ Ανατολικής Αττικής (Μαρκόπουλο): ηπειρωτική', atticaMainlandFromPostcode('19003') === true)
  ok('Σαλαμίνα 189 00: Π.Ε. Νήσων, όχι ηπειρωτική', atticaMainlandFromPostcode('18900') === false)
  ok('Αίγινα 180 10: Π.Ε. Νήσων', atticaMainlandFromPostcode('180 10') === false)
  ok('Κύθηρα 801 00: εκτός', atticaMainlandFromPostcode('80100') === false)
  ok('Θεσσαλονίκη: εκτός Αττικής', atticaMainlandFromPostcode('54624') === false)
  ok('χωρίς ΤΚ: άγνωστο', atticaMainlandFromPostcode('') === null && atticaMainlandFromPostcode(null) === null)
  ok('λειψός ΤΚ: άγνωστο', atticaMainlandFromPostcode('1055') === null)

  ok('ηπειρωτική Αττική: καμία μείωση το 2026', enfiaReductionPct(KEY, 150_000, 2026, true) === 0)
  ok('ηπειρωτική Αττική: καμία απαλλαγή το 2027', enfiaReductionPct(KEY, 150_000, 2027, true) === 0)
  ok('Π.Ε. Νήσων: 50% το 2026', enfiaReductionPct(KEY, 150_000, 2026, false) === 50)
  ok('άγνωστη θέση: μένει η βεβαίωση του ιδιοκτήτη', enfiaReductionPct(KEY, 150_000, 2026, null) === 50)
  ok('η οθόνη δεν αφήνει να τσεκαριστεί στην Αττική', !enfiaReductionInForce(KEY, 2026, 150_000, true))
  ok('…αλλά ναι στη Σαλαμίνα', enfiaReductionInForce(KEY, 2026, 150_000, atticaMainlandFromPostcode('18900')))
  ok('οι άλλες μειώσεις δεν επηρεάζονται', enfiaReductionPct('insurance', 150_000, 2026, true) === 20)

  const base = { sqm: 90, zone: '751_1500', floor: 'second', age: 'y26_plus', totalValue: 150_000, propertyValue: 150_000, reductions: [KEY], year: 2026 }
  const inAttica = estimateENFIA({ ...base, atticaMainland: true })!
  const inIslands = estimateENFIA({ ...base, atticaMainland: false })!
  ok('ίδιο σπίτι: στην ηπειρωτική Αττική πληρώνει περισσότερο', inAttica.annual > inIslands.annual)
  ok('…όσο χωρίς καμία χειροκίνητη μείωση', inAttica.annual === estimateENFIA({ ...base, reductions: [] })!.annual)
}

// ── ΚΑΙ ΤΑ ΕΙΣΟΔΗΜΑΤΙΚΑ ΟΡΙΑ ΚΑΙ ΤΑ ΤΕΤΡΑΓΩΝΙΚΑ ΤΗΣ ΣΗΜΕΙΩΣΗΣ ΕΧΟΥΝ ΠΕΔΙΟ ──────
// Ο ίδιος δομικός κανόνας με το `maxHomeValue`: όποια σημείωση λέει εισοδηματικό
// όριο ή όριο τετραγωνικών οφείλει να έχει δίπλα της το πεδίο με τον ίδιο
// αριθμό. Και οι αριθμοί του νόμου (άρθρο 7 παρ. 1-2 ν.4223/2013, άρθρο 17
// ν.5219/2025) γράφονται εδώ με τα δικά τους λόγια, όχι με κλήση στη μηχανή.
{
  const INCOME = /εισόδημα ≤([\d.]+)€ \(\+([\d.]+)€\/μέλος\)/
  const SQM = /κτίσματα ≤(\d+) τ\.μ\./
  const VALUE = /περιουσία ≤([\d.]+)€ \([^)]*\), ≤([\d.]+)€ \([^)]*\) ή ≤([\d.]+)€/
  const num = (s: string) => Number(s.replace(/\./g, ''))
  for (const rd of ENFIA_REDUCTIONS) {
    const m = INCOME.exec(rd.note)
    if (m) ok(`η «${rd.key}» έχει πεδίο για το εισοδηματικό όριο της σημείωσης`,
      rd.incomeLimit?.base === num(m[1]) && rd.incomeLimit?.perMember === num(m[2]))
    const q = SQM.exec(rd.note)
    if (q) ok(`η «${rd.key}» έχει πεδίο για τα τετραγωνικά της σημείωσης`, rd.maxBuildingSqm === Number(q[1]))
    const v = VALUE.exec(rd.note)
    if (v) ok(`η «${rd.key}» έχει πεδίο για τα όρια αξίας της σημείωσης`,
      rd.valueLimits?.single === num(v[1]) && rd.valueLimits?.couple === num(v[2]) && rd.valueLimits?.family === num(v[3]))
  }
  const low = ENFIA_REDUCTIONS.find(r => r.key === 'low_income')!
  const large = ENFIA_REDUCTIONS.find(r => r.key === 'large_family')!
  ok('50%: εισόδημα έως 9.000€ + 1.000€ ανά μέλος', low.incomeLimit?.base === 9000 && low.incomeLimit?.perMember === 1000)
  ok('100%: εισόδημα έως 12.000€ + 1.000€ ανά μέλος', large.incomeLimit?.base === 12000 && large.incomeLimit?.perMember === 1000)
  ok('και οι δύο: κτίσματα έως 150 τ.μ.', low.maxBuildingSqm === 150 && large.maxBuildingSqm === 150)
  // Όρια αξίας της μείωσης 50% (παρ. 1): τρεις σταθερές βαθμίδες, όχι ποσό ανά τέκνο.
  ok('50%: περιουσία έως 85.000€ για τον άγαμο', low.valueLimits?.single === 85000)
  ok('50%: έως 150.000€ για έγγαμους ή μονογονεϊκή οικογένεια με ένα τέκνο', low.valueLimits?.couple === 150000)
  ok('50%: έως 200.000€ για έγγαμους με τέκνα ή μονογονεϊκή οικογένεια με δύο τέκνα', low.valueLimits?.family === 200000)
  // Η σημείωση συμπληρώθηκε στις 07/10/2026 με τη μεσαία βαθμίδα των 150.000€
  // που έλειπε και με τους τύπους οικογένειας του νόμου.
  ok('σημείωση χαμηλού εισοδήματος', low.note === 'Μείωση 50% με κριτήρια: εισόδημα ≤9.000€ (+1.000€/μέλος), κτίσματα ≤150 τ.μ., περιουσία ≤85.000€ (άγαμος), ≤150.000€ (έγγαμοι χωρίς τέκνα ή μονογονεϊκή οικογένεια με ένα τέκνο) ή ≤200.000€ (έγγαμοι με τέκνα ή μονογονεϊκή οικογένεια με δύο τέκνα)')
  ok('σημείωση τριτέκνων/πολυτέκνων αμετάβλητη', large.note === '100% απαλλαγή με κριτήρια: εισόδημα ≤12.000€ (+1.000€/μέλος), κτίσματα ≤150 τ.μ.')
}

// ── Η ΕΠΙΛΟΓΗ ΛΕΕΙ ΠΟΙΑ ΕΤΗ ΠΙΑΝΕΙ ΚΑΘΕ ΚΑΝΟΝΑΣ ──────────────────────────────
// Ο υπολογιστής και ο πίνακας ΕΝΦΙΑ δείχνουν δίπλα στους δύο κανόνες τα έτη
// ανέγερσης της χρονιάς, ώστε ο ιδιοκτήτης να μη χρειάζεται αφαίρεση.
{
  const at = (y: number) => Object.fromEntries(enfiaAgeChoices(y).map(c => [c.key, c.label]))
  const c26 = at(2026)
  ok('2026: «Άνω των 100 ετών (έως το 1925)»', c26.over100 === 'Άνω των 100 ετών (έως το 1925)')
  ok('2026: «Ανέγερση πριν από το 1930 (1926 έως 1929)»', c26.pre1930 === 'Ανέγερση πριν από το 1930 (1926 έως 1929)')
  ok('2026: το «26 έτη και άνω» μένει όπως είναι', c26.y26_plus === '26 έτη και άνω')
  ok('2029: ένα μόνο έτος, «(1929)»', at(2029).pre1930 === 'Ανέγερση πριν από το 1930 (1929)')
  ok('2030: το «πριν από το 1930» δεν πιάνει κανένα έτος και φεύγει', !('pre1930' in at(2030)) && at(2030).over100 === 'Άνω των 100 ετών (έως το 1929)')
  ok('ίδια σειρά και συντελεστές με τη μηχανή', enfiaAgeChoices(2026).every(c => enfiaAgeCoef(c.key) === c.coef))
  const yrs = enfiaOldBuildingYears(2026)
  ok('τα έτη ανέγερσης συμφωνούν με την κρίση ανά έτος',
     enfiaAgeKeyFromYearBuilt(yrs.over100.to, 2026) === 'over100' && enfiaAgeKeyFromYearBuilt(yrs.over100.to + 1, 2026) === 'pre1930'
     && !!yrs.pre1930 && enfiaAgeKeyFromYearBuilt(yrs.pre1930.to, 2026) === 'pre1930' && enfiaAgeKeyFromYearBuilt(yrs.pre1930.to + 1, 2026) === 'y26_plus')
}

// ── Ο ΜΙΚΡΟΣ ΟΙΚΙΣΜΟΣ: «ΕΩΣ» 1.500 ΚΑΤΟΙΚΟΥΣ ΚΑΙ 1.700 ΣΤΑ ΣΥΝΟΡΑ ─────────────
// ν.5246/2025 άρθρο 10 (ΦΕΚ Α΄ 198/11.11.2025), αυτολεξεί: «σε οικισμούς με
// πληθυσμό έως χίλιους πεντακόσιους (1.500) κατοίκους» και «το όριο … ορίζεται
// σε χίλιους επτακόσιους (1.700) κατοίκους» για τη Δυτική Μακεδονία, την Π.Ε.
// Έβρου και τους δήμους στα σύνορα της Κεντρικής Μακεδονίας, της Ανατολικής
// Μακεδονίας και Θράκης και της Ηπείρου. Η σημείωση έλεγε «κάτω των 1.500»
// (ο οικισμός με 1.500 ακριβώς έμενε έξω) και δεν είχε το 1.700.
{
  const KEY2 = 'small_settlement_2026'
  const rd = ENFIA_REDUCTIONS.find(r => r.key === KEY2)!
  ok('πεδίο πληθυσμού: έως 1.500', rd.population?.base === 1500)
  ok('…και 1.700 στις περιοχές στα σύνορα', rd.population?.border === 1700)
  ok('οι περιοχές του 1.700 με τα ονόματα του νόμου', !!rd.population
    && ['Δυτική Μακεδονία', 'Έβρου', 'Κεντρικής Μακεδονίας', 'Ανατολικής Μακεδονίας και Θράκης', 'Ηπείρου', 'σύνορα']
      .every(w => rd.population!.borderAreas.includes(w)))
  ok('η σημείωση λέει «έως», όχι «κάτω των»', /έως 1\.500 κατοίκους/.test(rd.note) && !/κάτω των/.test(rd.note))
  ok('η σημείωση έχει και το 1.700', rd.note.includes('έως 1.700'))
  // ΑΠΟ ΤΟΝ ΕΝΦΙΑ 2027: 2.000 και 2.200, σε ΠΕΡΙΦΕΡΕΙΑΚΕΣ ΕΝΟΤΗΤΕΣ στα σύνορα.
  // Άρθρο 15 ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026), που τροποποιεί την περ. ια΄
  // παρ. 1 άρθρου 10 ΚΦΠερ (η πλήρης απαλλαγή). Η μείωση του 2026 (άρθρο 17
  // παρ. 3 ΚΦΠερ) δεν αγγίζεται και κρατά το 1.500/1.700.
  const p27 = enfiaReductionPopulation(KEY2, 2027)
  const p26 = enfiaReductionPopulation(KEY2, 2026)
  ok('2027: έως 2.000 κατοίκους', p27?.base === 2000)
  ok('2027: έως 2.200 στα σύνορα', p27?.border === 2200)
  ok('2027: οι περιοχές του 2.200 είναι περιφερειακές ενότητες, όχι δήμοι', !!p27 && p27.borderAreas.includes('περιφερειακές ενότητες') && !p27.borderAreas.includes('δήμους'))
  ok('2026: μένει 1.500/1.700', p26?.base === 1500 && p26?.border === 1700)
  ok('2028: ισχύει ό,τι και το 2027', enfiaReductionPopulation(KEY2, 2028)?.base === 2000)
  ok('το όριο αξίας 400.000€ μένει και το 2027', rd.maxHomeValue === 400_000)
  ok('η σημείωση γράφει και τα δύο ζεύγη ορίων', rd.note.includes('έως 2.000 κατοίκους') && rd.note.includes('έως 2.200'))
  // Κανένα από τα κείμενα που διαβάζουν τον κανόνα δεν τον ξαναγράφει με το χέρι.
  // Η Νόα δεν γράφει πια όρια πληθυσμού (10/12/2026): το ποσό της μείωσης το δίνει το get_enfia.
  for (const f of ['lib/tools/enfiaRelief.ts', 'app/odigos/pos-ypologizetai-o-enfia/page.tsx']) {
    const src = readFileSync(f, 'utf8')
    ok(`${f}: χωρίς «κάτω των 1.500» ή «λιγότερους από 1.500»`, !/(κάτω των|λιγότερους από|λιγότερο από) 1\.500/.test(src))
    ok(`${f}: διαβάζει το πεδίο πληθυσμού`, src.includes('settlementPopulationCriteria('))
  }
}

console.log(`enfia.ts — ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed > 0) { process.exit(1) }
console.log('όλα πέρασαν')
