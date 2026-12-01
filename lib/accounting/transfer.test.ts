// Τεστ για το κόστος αγοράς/πώλησης ακινήτου (lib/accounting/transfer.ts).
import { transferCosts, transferTaxOn, firstHomeExemption, TRANSFER_TAX_RATE, TRANSFER_TAX_MAIN_RATE, MUNICIPAL_SURCHARGE_RATE, CADASTRE_RATE, CADASTRE_FIXED, NEW_BUILD_VAT_SUSPENDED_UNTIL } from './transfer'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }
const near = (a: number, b: number, eps = 0.5) => Math.abs(a - b) <= eps

// ── Αγορά: φόρος μεταβίβασης 3,09% + λοιπά ──────────────────────────────────
{
  const r = transferCosts({ side: 'buy', price: 200000 })
  const tax = r.lines.find(l => l.key === 'transferTax')!
  ok('buy: transfer tax 3,09%', near(tax.amount, 200000 * TRANSFER_TAX_RATE))
  ok('buy: has notary', r.lines.some(l => l.key === 'notary'))
  ok('buy: has cadastre', near(r.lines.find(l => l.key === 'cadastre')!.amount, 200000 * CADASTRE_RATE + CADASTRE_FIXED))
  ok('buy: cashOut = price + costs', near(r.cashOut!, 200000 + r.totalCosts))
  ok('buy: costPct reasonable (4–8%)', r.costPct > 0.04 && r.costPct < 0.08)
  ok('buy: no agent line by default', !r.lines.some(l => l.key === 'agent'))
}

// ── Αγορά: φόρος στη ΜΕΓΑΛΥΤΕΡΗ αξία (αντικειμενική > τίμημα) ────────────────
{
  const r = transferCosts({ side: 'buy', price: 150000, objectiveValue: 180000 })
  ok('buy: tax on higher objective value', near(r.lines.find(l => l.key === 'transferTax')!.amount, 180000 * TRANSFER_TAX_RATE))
}

// ── Αγορά: απαλλαγή πρώτης κατοικίας μειώνει τον φόρο ───────────────────────
{
  const plain = transferCosts({ side: 'buy', price: 220000 })
  const fh = transferCosts({ side: 'buy', price: 220000, firstHome: true, married: true })
  const plainTax = plain.lines.find(l => l.key === 'transferTax')!.amount
  const fhTax = fh.lines.find(l => l.key === 'transferTax')!.amount
  ok('first-home reduces transfer tax', fhTax < plainTax)
  ok('first-home taxes only excess over exemption', near(fhTax, (220000 - 250000 > 0 ? 220000 - 250000 : 0) * TRANSFER_TAX_RATE))
  // πλήρης απαλλαγή όταν αξία < όριο
  const full = transferCosts({ side: 'buy', price: 180000, firstHome: true, married: true })
  ok('first-home full exemption below threshold', full.lines.find(l => l.key === 'transferTax')!.amount === 0)
}

// ── Αγορά: νεόδμητο με ΦΠΑ όταν ΔΕΝ ισχύει η αναστολή ───────────────────────
{
  const suspended = transferCosts({ side: 'buy', price: 200000, newBuild: true, vatSuspended: true })
  ok('new-build with VAT suspended → transfer tax', suspended.lines.some(l => l.key === 'transferTax'))
  const vat = transferCosts({ side: 'buy', price: 200000, newBuild: true, vatSuspended: false })
  ok('new-build without suspension → 24% VAT', near(vat.lines.find(l => l.key === 'vat')!.amount, 200000 * 0.24))
  ok('VAT path has no transfer tax', !vat.lines.some(l => l.key === 'transferTax'))

  // ΤΟ ΜΟΝΟΠΑΤΙ ΠΟΥ ΤΡΕΧΕΙ ΣΤΗΝ ΠΡΑΞΗ ΗΤΑΝ ΤΟ ΜΟΝΟ ΑΝΕΛΕΓΚΤΟ. Καμία οθόνη δεν
  // περνά `vatSuspended`: όλες αφήνουν την προεπιλογή. Οι δύο έλεγχοι από πάνω
  // δοκίμαζαν `true` και `false`, δηλαδή ό,τι δεν στέλνει κανείς. Οταν ο
  // υπολογιστής δανείου χρέωνε ΦΠΑ 24% στα νεόδμητα, εδώ δεν έπεσε τίποτα.
  const dflt = transferCosts({ side: 'buy', price: 200000, newBuild: true })
  ok('νεόδμητο χωρίς όρισμα: ισχύει η αναστολή, άρα ΦΜΑ', dflt.lines.some(l => l.key === 'transferTax'))
  ok('νεόδμητο χωρίς όρισμα: κανένας ΦΠΑ', !dflt.lines.some(l => l.key === 'vat'))
  ok('και ο ΦΜΑ είναι 3,09%', near(dflt.lines.find(l => l.key === 'transferTax')!.amount, 200000 * TRANSFER_TAX_RATE))
  ok('ο συντελεστής είναι όντως 3,09%', TRANSFER_TAX_RATE === 0.0309)
}

// ── Πώληση: μεσιτικά + ΠΕΑ + υπεραξία σε αναστολή, καθαρό έσοδο ─────────────
{
  const r = transferCosts({ side: 'sell', price: 250000, useAgent: true, acquisitionCost: 200000 })
  ok('sell: agent line present', r.lines.some(l => l.key === 'agent'))
  ok('sell: capital gains suspended = 0', r.lines.find(l => l.key === 'capitalGains')!.amount === 0)
  ok('sell: netProceeds = price − costs', near(r.netProceeds!, 250000 - r.totalCosts))
  ok('sell: has ΠΕΑ', r.lines.some(l => l.key === 'pea'))
}

// ── Πώληση: όταν ο φόρος υπεραξίας είναι ενεργός, 15% επί της υπεραξίας ──────
{
  const r = transferCosts({ side: 'sell', price: 300000, acquisitionCost: 200000, capitalGainsActive: true })
  ok('sell: active capital gains = 15% of gain', near(r.lines.find(l => l.key === 'capitalGains')!.amount, (300000 - 200000) * 0.15))
  // καμία υπεραξία αν πουλάς φθηνότερα από το κόστος κτήσης
  const loss = transferCosts({ side: 'sell', price: 180000, acquisitionCost: 200000, capitalGainsActive: true })
  ok('sell: no gain, no tax', loss.lines.find(l => l.key === 'capitalGains')!.amount === 0)
}

// ── Ασφάλεια εισόδου ────────────────────────────────────────────────────────
{
  const r = transferCosts({ side: 'buy', price: NaN as never })
  ok('NaN price → 0 costs safe', r.price === 0 && r.totalCosts >= 0)
}

// ── Η απαλλαγή αφαιρεί ποσό, δεν είναι κατώφλι «όλα ή τίποτα» ──────────────
// Η καρτέλα Δάνειο χρέωνε όλη την τιμή μόλις περνούσε το όριο: 6.798€ αντί για
// 618€ στα 220.000€ για άγαμο. Ο κανόνας ζει πλέον μόνο εδώ.
{
  const single = firstHomeExemption({ married: false, children: 0 })
  ok('exemption: άγαμος 200.000€', single === 200000)
  ok('exemption: έγγαμος με 3 τέκνα 330.000€', firstHomeExemption({ married: true, children: 3 }) === 330000)
  ok('transferTaxOn: 220.000€ με απαλλαγή 200.000€ → 618€', transferTaxOn(220000, single) === 618)
  ok('transferTaxOn: κάτω από το όριο → 0', transferTaxOn(180000, single) === 0)
  ok('transferTaxOn: χωρίς απαλλαγή → 3,09% όλης της αξίας', transferTaxOn(220000) === 6798)
  const fh = transferCosts({ side: 'buy', price: 220000, firstHome: true })
  ok('transferCosts και transferTaxOn συμφωνούν', fh.lines.find(l => l.key === 'transferTax')!.amount === transferTaxOn(220000, single))
}

// ── ΦΠΑ νεόδμητου στο ΤΙΜΗΜΑ (Κώδικας ΦΠΑ, άρθρο 24 περ. ε΄) ─────────────────
// Ο παλιός κώδικας τον έβαζε στη μεγαλύτερη από τίμημα και αντικειμενική:
// 60.000€ αντί για 48.000€ εδώ.
{
  const r = transferCosts({ side: 'buy', price: 200000, objectiveValue: 250000, newBuild: true, vatSuspended: false })
  ok('ΦΠΑ νεόδμητου στο τίμημα, όχι στην αντικειμενική: 48.000€', r.lines.find(l => l.key === 'vat')!.amount === 48000)
  const fma = transferCosts({ side: 'buy', price: 200000, objectiveValue: 250000, newBuild: true })
  ok('σε αναστολή ο ΦΜΑ μένει στη μεγαλύτερη αξία', fma.lines.find(l => l.key === 'transferTax')!.amount === 7725)
}

// ── Τα δύο κομμάτια του 3,09% (άρθρο 27 παρ. 1 και 5 ν.5219/2025) ─────────────
// Η οθόνη των εξόδων αγοράς λέει «3% συν 3% του φόρου υπέρ Δήμων». Αν αλλάξει
// το ένα κομμάτι και όχι το σύνολο, ο υπολογισμός και το κείμενο διαφωνούν.
{
  ok('κύριος φόρος 3%', TRANSFER_TAX_MAIN_RATE === 0.03)
  ok('πρόσθετος υπέρ Δήμων 3% του φόρου', MUNICIPAL_SURCHARGE_RATE === 0.03)
  ok('3% × (1 + 3%) = 3,09%', Math.abs(TRANSFER_TAX_MAIN_RATE * (1 + MUNICIPAL_SURCHARGE_RATE) - TRANSFER_TAX_RATE) < 1e-12)
}

// ── Η αναστολή ΦΠΑ στα νεόδμητα ως 31.12.2027 (ν. 5355/2026, άρθρο 17) ─────
// Η οθόνη τη διαβάζει από το μητρώο ισχύος· ο ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026)
// άλλαξε στο άρθρο 70 Κώδικα ΦΠΑ το «31η.12.2026» σε «31η.12.2027».
ok('αναστολή ΦΠΑ νεόδμητων έως 31/12/2027', NEW_BUILD_VAT_SUSPENDED_UNTIL === '31/12/2027')

console.log(`transfer.ts — ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed > 0) { process.exit(1) }
console.log('όλα πέρασαν')
