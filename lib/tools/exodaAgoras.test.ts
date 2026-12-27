// npx tsx lib/tools/exodaAgoras.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΕΞΟΔΑ ΑΓΟΡΑΣ: ΣΕΝΑΡΙΑ ΥΠΟΛΟΓΙΣΜΕΝΑ ΣΤΟ ΧΕΡΙ
// ─────────────────────────────────────────────────────────────────────────
// Τα αναμενόμενα γράφονται ως ευρώ, υπολογισμένα με το χέρι από τον νόμο:
//   φόρος μεταβίβασης 3% και 3% αυτού υπέρ Δήμων = 3,09% (άρθρο 27 ν.5219/2025)
//   επί της μεγαλύτερης από τίμημα και αντικειμενική (άρθρο 25 παρ. 1)
//   απαλλαγή πρώτης κατοικίας 200.000€ / 250.000€ / +25.000€ ανά τέκνο (άρθρο 41)
//   ΦΠΑ νεόδμητου 24% στο τίμημα (άρθρα 24 και 26 ν.5144/2024)
//   τέλη Κτηματολογίου: όπως τα γράφει ο χρήστης (το 5‰ δεν επαληθεύτηκε στο ΦΕΚ)
// Αν αλλάξει κάποιος συντελεστής στο transfer.ts, αυτά κοκκινίζουν επίτηδες:
// η αλλαγή θέλει πηγή· η πηγή γράφεται και εδώ.
// ═══════════════════════════════════════════════════════════════════════════
import { purchaseCosts, type PurchaseResult } from './exodaAgoras'
import { transferTaxOn, firstHomeExemption, transferCosts } from '@/lib/accounting/transfer'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }
const line = (r: PurchaseResult, k: string) => r.lines.find(l => l.key === k)?.amount

// ═══ Α. ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΤΗΣ ΣΕΛΙΔΑΣ: 200.000€, ΔΑΝΕΙΟ 150.000€ ═══════════════
{
  const r = purchaseCosts({ price: 200000, kind: 'resale', loan: 150000 })
  ok('Α. φόρος μεταβίβασης 6.180€', line(r, 'transferTax') === 6180)
  // ΦΕΚ Β΄ 64/2026 άρθρο 3: 200.000 × 6‰ + 3 + 20 = 1.223€· χωρίς Κτηματολόγιο 5‰ = 1.023€.
  ok('Α. τέλη Κτηματολογίου 1.223€', line(r, 'cadastre') === 1223)
  ok('Α. υποθηκοφυλακείο: 1.023€', line(purchaseCosts({ price: 200000, kind: 'resale', cadastreOperates: false }), 'cadastre') === 1023)
  // ΦΕΚ Β΄ 13/2012, 2170/2015: 20 + 960 + 560 = 1.540€, με ΦΠΑ 24% 1.909,60€.
  ok('Α. συμβολαιογράφος 1.909,60€ με ΦΠΑ', line(r, 'notary') === 1909.6)
  ok('Α. σύνολο 9.312,60€', r.total === 9312.6)
  ok('Α. ίδια συμμετοχή 50.000€', r.downPayment === 50000)
  ok('Α. μετρητά εκτός δανείου 59.312,60€', r.cashNeeded === 59312.6)
  ok('Α. ποσοστό 4,66%', Math.abs(r.costShare - 0.046563) < 1e-9)
  ok('Α. κανένας ΦΠΑ νεόδμητου', line(r, 'vat') === undefined)
  ok('Α. μεσίτης και δικηγόρος λέγονται ως «δεν περιλαμβάνονται»', r.missing.join() === 'agent,lawyer')
}

// ═══ Β. Η ΑΝΤΙΚΕΙΜΕΝΙΚΗ ΠΑΝΩ ΑΠΟ ΤΟ ΤΙΜΗΜΑ ═══════════════════════════════════
{
  const r = purchaseCosts({ price: 200000, objective: 250000, kind: 'resale' })
  ok('Β. φόρος στη μεγαλύτερη αξία: 7.725€', line(r, 'transferTax') === 7725)
  ok('Β. η βάση είναι 250.000€', r.taxBase === 250000)
  // Αντικειμενική κάτω από το τίμημα: μετρά το τίμημα.
  const low = purchaseCosts({ price: 200000, objective: 150000, kind: 'resale' })
  ok('Β. αντικειμενική χαμηλότερα: φόρος στο τίμημα', line(low, 'transferTax') === 6180)
}

// ═══ Γ. ΠΡΩΤΗ ΚΑΤΟΙΚΙΑ: ΦΟΡΟΣ ΜΟΝΟ ΠΑΝΩ ΑΠΟ ΤΟ ΟΡΙΟ ═════════════════════════
{
  const single = purchaseCosts({ price: 220000, kind: 'resale', firstHome: true })
  ok('Γ. άγαμος 220.000€: φόρος στις 20.000€ πάνω από το όριο, 618€', line(single, 'transferTax') === 618)
  ok('Γ. η απαλλαγή που φαίνεται είναι 200.000€', single.exemption === 200000)
  const family = purchaseCosts({ price: 300000, kind: 'resale', firstHome: true, married: true, children: 2 })
  ok('Γ. έγγαμος με 2 τέκνα: όριο 300.000€, φόρος 0', line(family, 'transferTax') === 0 && family.exemption === 300000)
  const three = purchaseCosts({ price: 340000, kind: 'resale', firstHome: true, married: true, children: 3 })
  ok('Γ. τρίτο τέκνο +30.000€: όριο 330.000€, φόρος 309€', line(three, 'transferTax') === 309)
  // Η ίδια αριθμητική με το Δάνειο και τη Λογιστική, όχι αντίγραφο.
  ok('Γ. ίδιο ποσό με transferTaxOn του transfer.ts',
    line(single, 'transferTax') === transferTaxOn(220000, firstHomeExemption({ married: false })))
  const notFirst = purchaseCosts({ price: 220000, kind: 'resale', firstHome: false, married: true })
  ok('Γ. χωρίς πρώτη κατοικία η οικογενειακή κατάσταση δεν μετρά', line(notFirst, 'transferTax') === 6798)
}

// ═══ Δ. ΝΕΟΔΜΗΤΟ: ΑΝΑΣΤΟΛΗ Ή ΦΠΑ ════════════════════════════════════════════
{
  const susp = purchaseCosts({ price: 200000, kind: 'newSuspended' })
  ok('Δ. σε αναστολή: φόρος μεταβίβασης όπως στο μεταχειρισμένο', line(susp, 'transferTax') === 6180 && line(susp, 'vat') === undefined)
  const vat = purchaseCosts({ price: 200000, objective: 250000, kind: 'newVat', firstHome: true })
  ok('Δ. με ΦΠΑ: 24% στο τίμημα, 48.000€ (όχι στην αντικειμενική)', line(vat, 'vat') === 48000)
  ok('Δ. με ΦΠΑ: κανένας φόρος μεταβίβασης', line(vat, 'transferTax') === undefined && !vat.transferTaxApplies)
  ok('Δ. με ΦΠΑ: η απαλλαγή πρώτης κατοικίας δεν εφαρμόζεται', vat.exemption === 0)
  // Τα τέλη και η αμοιβή στη μεγαλύτερη αξία: 250.000 × 6‰ + 23 = 1.523€· (20 + 960 + 910) × 1,24 = 2.343,60€.
  ok('Δ. με ΦΠΑ: ΦΠΑ, τέλη και συμβολαιογράφος', vat.total === 48000 + 1523 + 2343.6)
}

// ═══ Ε. ΟΣΑ ΣΥΜΦΩΝΕΙ Ο ΑΓΟΡΑΣΤΗΣ, ΜΕ ΦΠΑ 24% ═════════════════════════════════
{
  const r = purchaseCosts({
    price: 200000, kind: 'resale', cadastre: 1000, agentPct: 2, notaryNet: 1500, lawyerNet: 1000, other: 500, loan: 150000,
  })
  ok('Ε. Κτηματολόγιο όπως γράφτηκε, χωρίς ΦΠΑ', line(r, 'cadastre') === 1000)
  ok('Ε. μεσίτης 2% = 4.000€ συν ΦΠΑ = 4.960€', line(r, 'agent') === 4960)
  ok('Ε. συμβολαιογράφος 1.500€ συν ΦΠΑ = 1.860€', line(r, 'notary') === 1860)
  ok('Ε. δικηγόρος 1.000€ συν ΦΠΑ = 1.240€', line(r, 'lawyer') === 1240)
  ok('Ε. λοιπά όπως γράφτηκαν, χωρίς ΦΠΑ από πάνω', line(r, 'other') === 500)
  ok('Ε. σύνολο 15.740€', r.total === 15740)
  ok('Ε. τίποτα δεν λείπει', r.missing.length === 0)
  ok('Ε. μετρητά 65.740€', r.cashNeeded === 65740)
  ok('Ε. ο μεσίτης κρατά το καθαρό του', r.lines.find(l => l.key === 'agent')?.net === 4000)
  // «2,5» ως ποσοστό, όχι ως 0,025.
  const dec = purchaseCosts({ price: 200000, kind: 'resale', agentPct: 2.5 })
  ok('Ε. μεσίτης 2,5%: 5.000€ συν ΦΠΑ = 6.200€', line(dec, 'agent') === 6200)
}

// ═══ ΣΤ. ΔΑΝΕΙΟ ΚΑΙ ΑΚΡΑΙΕΣ ΤΙΜΕΣ ═══════════════════════════════════════════
{
  const over = purchaseCosts({ price: 100000, kind: 'resale', loan: 120000 })
  ok('ΣΤ. δάνειο πάνω από το τίμημα: μετρά έως το τίμημα', over.loan === 100000 && over.downPayment === 0)
  ok('ΣΤ. τότε τα μετρητά είναι μόνο τα έξοδα', over.cashNeeded === over.total)
  const none = purchaseCosts({ price: 100000, kind: 'resale' })
  ok('ΣΤ. χωρίς δάνειο: μετρητά = τίμημα + έξοδα', none.cashNeeded === 100000 + none.total)
  const bad = purchaseCosts({ price: NaN, objective: -5, kind: 'resale', agentPct: -2, notaryNet: NaN, children: -3, firstHome: true })
  ok('ΣΤ. σκουπίδια: μηδέν παντού, όχι NaN', bad.total === 0 && bad.cashNeeded === 0 && bad.costShare === 0)
  ok('ΣΤ. αρνητικά τέκνα: το βασικό όριο', bad.exemption === 200000)
}

// ═══ Ζ. ΑΓΟΡΑΣΤΗΣ ΦΟΡΟΛΟΓΙΚΟΣ ΚΑΤΟΙΚΟΣ ΕΚΤΟΣ ΕΕ/ΕΟΧ ═══════════════════════════
// Αρθρο 16 ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026), νέα παρ. 1Α άρθρου 27 ΚΦΠερ:
// «ο φόρος μεταβίβασης υπολογίζεται σε δεκαπέντε τοις εκατό (15%) επί της
// φορολογητέας αξίας της κατοικίας», εκτός από «δικαιούχους απαλλαγής του
// άρθρου 42». Ισχύς: «οριστικά συμβόλαια που καταρτίζονται από την 1η.7.2027
// και μετά» (άρθρο 53 παρ. 8). Συν 3% του φόρου υπέρ Δήμων (παρ. 5, ανάγνωση
// της εφαρμογής, όπως στο transfer.ts). Στο χέρι:
//   300.000 × 15% = 45.000· × 1,03 = 46.350€
//   αντικειμενική 320.000: 320.000 × 15% × 1,03 = 49.440€
//   πριν από 1.7.2027: 300.000 × 3,09% = 9.270€
{
  const NON_EU = { price: 300000, kind: 'resale' as const, buyerTaxResidence: 'non_eu' as const }
  ok('Ζ. εκτός ΕΕ/ΕΟΧ, συμβόλαιο 1.7.2027: 46.350€', line(purchaseCosts({ ...NON_EU, contractDate: '2027-07-01' }), 'transferTax') === 46350)
  ok('Ζ. εκτός ΕΕ/ΕΟΧ, συμβόλαιο 30.6.2027: 9.270€', line(purchaseCosts({ ...NON_EU, contractDate: '2027-06-30' }), 'transferTax') === 9270)
  ok('Ζ. εκτός ΕΕ/ΕΟΧ χωρίς ημερομηνία: αγορά που έρχεται, 46.350€', line(purchaseCosts(NON_EU), 'transferTax') === 46350)
  ok('Ζ. ΕΕ/ΕΟΧ μετά την 1.7.2027: 9.270€', line(purchaseCosts({ ...NON_EU, buyerTaxResidence: 'eu', contractDate: '2028-01-01' }), 'transferTax') === 9270)
  ok('Ζ. δικαιούχος άρθρου 42: 9.270€', line(purchaseCosts({ ...NON_EU, contractDate: '2027-07-01', art42Beneficiary: true }), 'transferTax') === 9270)
  ok('Ζ. επί της μεγαλύτερης αξίας: 49.440€', line(purchaseCosts({ ...NON_EU, objective: 320000 }), 'transferTax') === 49440)
  // Πρώτη κατοικία: μόνο οι δικαιούχοι του άρθρου 42, άρα 3,09% μετά το όριο.
  // Αγαμος, 300.000: (300.000 − 200.000) × 3,09% = 3.090€.
  ok('Ζ. πρώτη κατοικία: 3.090€', line(purchaseCosts({ ...NON_EU, firstHome: true }), 'transferTax') === 3090)
  ok('Ζ. το αποτέλεσμα λέει ότι μπήκε ο 15%', purchaseCosts(NON_EU).nonEuRate === true)
  ok('Ζ. και ότι δεν μπήκε πριν από 1.7.2027', purchaseCosts({ ...NON_EU, contractDate: '2027-06-30' }).nonEuRate === false)
  ok('Ζ. νεόδμητο με ΦΠΑ: κανένας φόρος μεταβίβασης', line(purchaseCosts({ ...NON_EU, kind: 'newVat' }), 'transferTax') === undefined)
  // ΙΔΙΟ ΠΟΣΟ ΜΕ ΤΟΝ ΠΙΝΑΚΑ ΕΛΕΓΧΟΥ ΣΤΟ ΛΕΠΤΟ. Η Λογιστική καλεί την
  // `transferCosts`· ο δημόσιος υπολογιστής την `purchaseCosts`. Για κάθε
  // συνδυασμό ο φόρος μεταβίβασης είναι ο ίδιος.
  const cases: Array<{ price: number; objective?: number; res: 'eu' | 'non_eu'; date?: string; art42?: boolean; first?: boolean; married?: boolean; children?: number }> = [
    { price: 300000, res: 'non_eu', date: '2027-07-01' },
    { price: 300000, res: 'non_eu', date: '2027-06-30' },
    { price: 123456.78, res: 'non_eu' },
    { price: 250000, objective: 287654.32, res: 'non_eu', date: '2029-03-15' },
    { price: 410000, res: 'non_eu', date: '2027-12-01', art42: true },
    { price: 260000, res: 'non_eu', first: true, married: true, children: 3 },
    { price: 199999.99, res: 'eu', date: '2027-07-01' },
    { price: 800000, res: 'eu' },
  ]
  for (const c of cases) {
    const mine = line(purchaseCosts({ price: c.price, objective: c.objective, kind: 'resale', buyerTaxResidence: c.res, contractDate: c.date,
      art42Beneficiary: c.art42, firstHome: c.first, married: c.married, children: c.children }), 'transferTax')
    const dash = transferCosts({ side: 'buy', price: c.price, objectiveValue: c.objective, buyerTaxResidence: c.res, contractDate: c.date,
      art42Beneficiary: c.art42, firstHome: c.first, married: c.married, children: c.children }).lines.find(l => l.key === 'transferTax')?.amount
    ok(`Ζ. ίδιο με τον πίνακα ελέγχου: ${JSON.stringify(c)} (${mine} / ${dash})`, mine !== undefined && mine === dash)
  }
}

console.log(failed === 0 ? `✓ exodaAgoras: ${passed} έλεγχοι πέρασαν` : `✗ exodaAgoras: ${failed} απέτυχαν από ${passed + failed}`)
if (failed > 0) process.exit(1)
