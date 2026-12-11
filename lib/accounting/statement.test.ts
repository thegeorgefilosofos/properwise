// Τεστ για την κανονική «Κατάσταση Αποτελεσμάτων» (lib/accounting/statement.ts).
import {
  incomeStatement, taxProvision, consolidateIndividual, PRESUMPTIVE_DEDUCTION_RATE,
} from './statement'
import { rentalIncomeTax, RENTAL_TAX_BRACKETS_2026 } from '@/lib/billing/greekTax'
import { shortTermYearSummary } from '@/lib/tax/shortTermTax'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }
const near = (a: number, b: number, eps = 0.02) => Math.abs(a - b) <= eps

// ── Μακροχρόνια φυσικού προσώπου: 5% τεκμαρτή, φόρος σε κλίμακα ──────────────
{
  const st = incomeStatement({ regime: 'individual_longterm', grossIncome: 10000 })
  const taxable = 10000 * (1 - PRESUMPTIVE_DEDUCTION_RATE) // 9500
  ok('longterm presumptive 5%', near(st.presumptiveDeduction, 500))
  ok('longterm taxable = 95%', near(st.taxableIncome, taxable))
  ok('longterm tax = brackets(9500)', near(st.incomeTax, rentalIncomeTax(taxable)))
  ok('longterm tax = 1425 (15%)', near(st.incomeTax, 1425))
  ok('longterm netProfit = gross - tax (no presumptive fiction)', near(st.netProfit, 10000 - 1425))
  ok('longterm effRate = tax/gross', near(st.effectiveRate, st.incomeTax / 10000))
  ok('longterm has taxable line', st.lines.some(l => l.key === 'taxable'))
}

// ── Gate 5%: ενοίκια με μετρητά (όχι τραπεζική πληρωμή) → χάνεται η έκπτωση ────
{
  const bank = incomeStatement({ regime: 'individual_longterm', grossIncome: 10000, rentsPaidViaBank: true })
  const cash = incomeStatement({ regime: 'individual_longterm', grossIncome: 10000, rentsPaidViaBank: false })
  ok('μετρητά → καμία τεκμαρτή έκπτωση', cash.presumptiveDeduction === 0)
  ok('μετρητά → φορολογητέο = 100% (10000)', near(cash.taxableIncome, 10000))
  ok('μετρητά → φόρος = κλίμακα(10000) (1500)', near(cash.incomeTax, 1500))
  ok('μετρητά > τραπεζικά σε φόρο', cash.incomeTax > bank.incomeTax)
  const def = incomeStatement({ regime: 'individual_longterm', grossIncome: 10000 })
  ok('default (χωρίς flag) = τραπεζικά', near(def.incomeTax, bank.incomeTax))
}

// ── Μακροχρόνια πάνω από κλιμάκιο: προοδευτικό ──────────────────────────────
{
  const gross = 30000
  const taxable = gross * 0.95 // 28500
  const st = incomeStatement({ regime: 'individual_longterm', grossIncome: gross })
  // Η ΒΑΣΗ ΕΛΕΓΧΕΤΑΙ, ΔΕΝ ΥΠΟΝΟΕΙΤΑΙ. Το 28.500 ήταν γραμμένο ως σχόλιο και
  // υπολογισμένο σε μεταβλητή που κανείς δεν διάβαζε: αν η τεκμαρτή έκπτωση
  // άλλαζε, ο φόρος θα άλλαζε και το τεστ θα κοκκίνιζε λέγοντας «6375», χωρίς
  // να πει ΠΟΥ έσπασε. Τώρα σπάει στη βάση, εκεί που είναι η αιτία.
  ok('longterm taxable base = gross − τεκμαρτή έκπτωση', near(st.taxableIncome, taxable))
  // 12000*.15 + 12000*.25 + 4500*.35 = 1800+3000+1575 = 6375
  ok('longterm progressive 28500 → 6375', near(st.incomeTax, 6375))
  ok('longterm marginal reflected (eff between 15% and 35%)', st.effectiveRate > 0.15 && st.effectiveRate < 0.35)
}

// ── ΕΝΦΙΑ & δάνειο ΔΕΝ μειώνουν τη φορολογική βάση ιδιώτη, μειώνουν το ταμείο ──
{
  const a = incomeStatement({ regime: 'individual_longterm', grossIncome: 12000 })
  const b = incomeStatement({ regime: 'individual_longterm', grossIncome: 12000, enfia: 400, loanPrincipal: 2000, loanInterest: 1500, otherCashExpenses: 300 })
  ok('enfia/loan do not change tax', near(a.incomeTax, b.incomeTax))
  ok('enfia/loan do not change taxable', near(a.taxableIncome, b.taxableIncome))
  ok('propertyTaxes = enfia', near(b.propertyTaxes, 400))
  ok('netCash reduced by enfia+principal+other (interest ignored for individual)', near(b.netCash, 12000 - b.incomeTax - 400 - 2000 - 300))
  ok('individual interest not double-counted', b.netCash === a.netCash - 400 - 2000 - 300)
}

// ── Βραχυχρόνια: τεκμαρτή έκπτωση 5% (φόρος στο 95%) + ΤΑΚΚ + παρεπιδημούντων ──
{
  const st = incomeStatement({ regime: 'individual_shortterm', grossIncome: 8000, climateLevy: 240, municipalTax: 0, otherCashExpenses: 900 })
  ok('shortterm presumptive 5% (matches shortTermYearSummary)', near(st.presumptiveDeduction, 400))
  ok('shortterm taxable = 95%', near(st.taxableIncome, 7600))
  ok('shortterm tax = brackets(7600)', near(st.incomeTax, rentalIncomeTax(7600)))
  ok('shortterm property taxes = levy', near(st.propertyTaxes, 240))
  ok('shortterm netCash includes levy+other', near(st.netCash, 8000 - st.incomeTax - 240 - 900))
}

// ── Επαγγελματίας: αναλυτικά έξοδα + αποσβέσεις + τόκοι εκπίπτουν ────────────
{
  const base = { regime: 'business' as const, grossIncome: 40000, itemizedExpenses: 8000, depreciation: 3000, loanInterest: 2000 }
  const taxable = 40000 - 8000 - 3000 - 2000 // 27000
  // Νομικό πρόσωπο → σταθερό 22%
  const co = incomeStatement({ ...base, businessForm: 'company' })
  ok('business taxable = gross - all deductions', near(co.taxableIncome, taxable))
  ok('company tax = 22% flat', near(co.incomeTax, taxable * 0.22))
  ok('business no presumptive', co.presumptiveDeduction === 0)
  ok('company netProfit = taxable - tax', near(co.netProfit, taxable - taxable * 0.22))
  ok('business lines include depreciation', co.lines.some(l => l.key === 'depreciation'))
  ok('business lines include interest', co.lines.some(l => l.key === 'interest'))
  // Ατομική επιχείρηση (default) → κλίμακα άρθρου 15 (ν.5246/2025): 9/20/26/34/39/44
  const sole = incomeStatement({ ...base })
  const soleTax = 10000*0.09 + 10000*0.20 + 7000*0.26 // 27000 → 900+2000+1820 = 4720
  ok('sole prop tax = article-15 scale 2026', near(sole.incomeTax, soleTax))
  ok('sole differs from company (not the same anymore)', Math.abs(sole.incomeTax - co.incomeTax) > 1)
  ok('sole low income cheaper than company', incomeStatement({ regime:'business', grossIncome:8000 }).incomeTax < incomeStatement({ regime:'business', grossIncome:8000, businessForm:'company' }).incomeTax)
}

// ── Νέοι επαγγελματίες: μειωμένη κλίμακα άρθρου 15 (ν.5246/2025) ─────────────
{
  // Ατομική επιχείρηση, καθαρό κέρδος 18.000.
  const base = { regime: 'business' as const, grossIncome: 18000 }
  const adult = incomeStatement({ ...base })                       // 10000*.09 + 8000*.20 = 900+1600 = 2500
  const y25   = incomeStatement({ ...base, taxpayerAge: 24 })      // 0% έως 20.000 → 0
  const y28   = incomeStatement({ ...base, taxpayerAge: 28 })      // 9% έως 20.000 → 18000*.09 = 1620
  ok('adult sole 18k = 2500', near(adult.incomeTax, 2500))
  ok('age ≤25 pays 0 up to 20k', y25.incomeTax === 0)
  ok('age 26–30 pays 9% up to 20k', near(y28.incomeTax, 1620))
  ok('youth cheaper than adult', y25.incomeTax < adult.incomeTax && y28.incomeTax < adult.incomeTax)
  // Πάνω από 20.000 η μειωμένη ζώνη σταματά — το επιπλέον φορολογείται κανονικά.
  const y25big = incomeStatement({ regime:'business', grossIncome:30000, taxpayerAge:24 }) // 0 έως 20k + 10000*.26 = 2600
  ok('age ≤25 above 20k taxed normally', near(y25big.incomeTax, 2600))
  // Η ηλικία ΔΕΝ επηρεάζει τα παθητικά ενοίκια (άρθρο 40) — μόνο την επιχ. δραστηριότητα.
  const rentYoung = incomeStatement({ regime:'individual_longterm', grossIncome:18000, taxpayerAge:24 })
  const rentAdult = incomeStatement({ regime:'individual_longterm', grossIncome:18000 })
  ok('youth relief does NOT apply to passive rent', near(rentYoung.incomeTax, rentAdult.incomeTax) && rentYoung.incomeTax > 0)
}

// ── Καμία αρνητική φορολογική βάση ──────────────────────────────────────────
{
  const st = incomeStatement({ regime: 'business', grossIncome: 5000, itemizedExpenses: 9000 })
  ok('taxable never negative', st.taxableIncome === 0)
  ok('tax never negative', st.incomeTax === 0)
}

// ── Πρόβλεψη φόρου ──────────────────────────────────────────────────────────
{
  const st = incomeStatement({ regime: 'individual_longterm', grossIncome: 24000, enfia: 600 })
  const p = taxProvision(st, 1)
  ok('provision annual = tax + property taxes', near(p.annualTaxTotal, st.incomeTax + 600))
  ok('provision monthly = annual/12', near(p.monthly, p.annualTaxTotal / 12))
  const p7 = taxProvision(st, 7)
  ok('provision per remaining month higher mid-year', p7.perRemainingMonth > p.perRemainingMonth)
  ok('provision remaining months from July = 6', near(p7.perRemainingMonth, st.incomeTax / 6))
  ok('provision per remaining month leaves ENFIA out', near(p.perRemainingMonth, st.incomeTax / 12))
}

// ── Ενοποίηση: φόρος στο ΑΘΡΟΙΣΜΑ, όχι ανά ακίνητο ──────────────────────────
{
  // Δύο ακίνητα από 8.000 → μαζί 16.000 → βάση 15.200 → φόρος προοδευτικός.
  const items = [
    { id: 'A', input: { regime: 'individual_longterm' as const, grossIncome: 8000 } },
    { id: 'B', input: { regime: 'individual_longterm' as const, grossIncome: 8000 } },
  ]
  const port = consolidateIndividual(items)
  const totalTaxable = 16000 * 0.95 // 15200
  const combinedTax = rentalIncomeTax(totalTaxable) // 12000*.15 + 3200*.25 = 1800+800 = 2600
  ok('consolidated taxable = sum', near(port.taxableIncome, totalTaxable))
  ok('consolidated tax on total (2600)', near(port.incomeTax, combinedTax))
  // Αν φορολογούσαμε ανά ακίνητο (7600 έκαστο) → 2×1140 = 2280 < 2600. Η ενοποίηση είναι σωστότερη.
  const perPropertyIfSeparate = 2 * rentalIncomeTax(7600)
  ok('consolidated ≥ per-property (progressive)', port.incomeTax >= perPropertyIfSeparate - 0.01)
  ok('tax shares sum to total', near(port.perProperty.reduce((s, p) => s + p.taxShare, 0), port.incomeTax))
  ok('two properties in breakdown', port.perProperty.length === 2)
}

// ── overrideIncomeTax (μερίδιο προοδευτικού φόρου χαρτοφυλακίου) ─────────────
{
  const st = incomeStatement({ regime: 'individual_longterm', grossIncome: 8000, overrideIncomeTax: 900 })
  ok('override tax used verbatim', near(st.incomeTax, 900))
  ok('override netProfit = gross - overrideTax', near(st.netProfit, 8000 - 900))
  ok('override effRate = 900/8000', near(st.effectiveRate, 900 / 8000))
  const neg = incomeStatement({ regime: 'individual_longterm', grossIncome: 8000, overrideIncomeTax: -5 })
  ok('override negative clamped to 0', neg.incomeTax === 0)
}

// ── uncollectedIncome: φορολογείται αλλά μειώνει το ταμείο ───────────────────
{
  const a = incomeStatement({ regime: 'individual_longterm', grossIncome: 12000 })
  const b = incomeStatement({ regime: 'individual_longterm', grossIncome: 12000, uncollectedIncome: 3000 })
  ok('uncollected does not change tax', near(a.incomeTax, b.incomeTax))
  ok('uncollected reduces netCash by exactly its amount', near(b.netCash, a.netCash - 3000))
  ok('uncollected shows as a line', b.lines.some(l => l.key === 'uncollected'))
}

// ── ΤΟ ΤΑΜΕΙΟ ΑΦΑΙΡΕΙ ΟΤΙ ΔΕΝ ΜΠΗΚΕ ΣΤΟ ΤΑΜΕΙΟ, ΚΑΙ ΤΟ ΑΝΑΜΕΝΟΜΕΝΟ (αξιολόγηση #745) ──
// Τα μεικτά είναι όλο το έτος. Η δόση του Δεκεμβρίου δεν έχει λήξει, άρα δεν
// είναι «ανείσπρακτη» για την απαλλαγή· ούτε όμως μπήκε στο ταμείο. Στον πάγκο
// (24/11/2026) το «Ταμειακό υπόλοιπο» έγραφε 714,85€ αντί για 264,85€.
{
  const base = { regime: 'individual_longterm' as const, grossIncome: 12000 }
  const a = incomeStatement(base)
  const b = incomeStatement({ ...base, uncollectedIncome: 1350, uncashedIncome: 1800 })
  ok('το ταμείο αφαιρεί ανείσπρακτα ΚΑΙ αναμενόμενα', near(b.netCash, a.netCash - 1800))
  ok('γραμμή «Ανείσπρακτα» με τα οφειλόμενα', b.lines.find(l => l.key === 'uncollected')?.amount === 1350)
  ok('γραμμή αναμενόμενων με τη διαφορά, αφαιρετική', (() => { const l = b.lines.find(x => x.key === 'notYetDue'); return l?.amount === 450 && l.negative === true })())
  const keys = b.lines.map(l => l.key)
  ok('τα αναμενόμενα πριν από το αποτέλεσμα', keys.indexOf('notYetDue') >= 0 && keys.indexOf('notYetDue') < keys.indexOf('netCash'))
  const c = incomeStatement({ ...base, uncollectedIncome: 1350, uncashedIncome: 1800, legallyClaimedUncollected: true })
  const d = incomeStatement({ ...base, uncollectedIncome: 1350, legallyClaimedUncollected: true })
  ok('η απαλλαγή μένει στα οφειλόμενα, όχι στα αναμενόμενα', near(c.taxableIncome, d.taxableIncome))
}

// ── ΕΦΚΑ ατομικής: εκπίπτει από τη βάση ΚΑΙ μειώνει το ταμείο ────────────────
{
  const a = incomeStatement({ regime: 'business', grossIncome: 30000, itemizedExpenses: 5000 })
  const b = incomeStatement({ regime: 'business', grossIncome: 30000, itemizedExpenses: 5000, ekfaContributions: 4000 })
  ok('ΕΦΚΑ reduces taxable', near(b.taxableIncome, a.taxableIncome - 4000))
  ok('ΕΦΚΑ reduces tax', b.incomeTax < a.incomeTax)
  ok('ΕΦΚΑ reduces cash', near(b.netCash, a.netCash + (a.incomeTax - b.incomeTax) - 4000))
  ok('ΕΦΚΑ shows as line', b.lines.some(l => l.key === 'ekfa'))
  // Νομικό πρόσωπο: το ΕΦΚΑ input δεν αφαιρείται (μισθοδοσία, όχι εισφορές φορέα).
  const co = incomeStatement({ regime: 'business', businessForm: 'company', grossIncome: 30000, itemizedExpenses: 5000, ekfaContributions: 4000 })
  const coNo = incomeStatement({ regime: 'business', businessForm: 'company', grossIncome: 30000, itemizedExpenses: 5000 })
  ok('company ignores ΕΦΚΑ input in base', near(co.taxableIncome, coNo.taxableIncome))
}

// ── Προκαταβολή φόρου: 55% ατομική, 80% νομικό, 50% μείωση πρώτης τριετίας ────
{
  const sole = incomeStatement({ regime: 'business', grossIncome: 30000 })
  ok('sole advance = 55% of tax', near(sole.advanceTax, sole.incomeTax * 0.55))
  const co = incomeStatement({ regime: 'business', businessForm: 'company', grossIncome: 30000 })
  ok('company advance = 80% of tax', near(co.advanceTax, co.incomeTax * 0.80))
  const soleNew = incomeStatement({ regime: 'business', grossIncome: 30000, firstThreeYears: true })
  ok('first-3-years advance halved (27.5%)', near(soleNew.advanceTax, soleNew.incomeTax * 0.275))
  const ind = incomeStatement({ regime: 'individual_longterm', grossIncome: 30000 })
  ok('individual has no advance tax', ind.advanceTax === 0)
  const prov = taxProvision(sole, 1)
  ok('provision exposes advance tax', near(prov.advanceTax, sole.advanceTax))
  ok('firstYearTotal = annual + advance', near(prov.firstYearTotal, prov.annualTaxTotal + prov.advanceTax))
}

// ── Προκαταβολή ατομικής 50% από το φορολογικό έτος 2027 ──────────────────────
// Άρθρο 12 ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026): στην παρ. 1 άρθρου 69 ΚΦΕ «οι
// λέξεις «πενήντα πέντε τοις εκατό (55%)» αντικαθίστανται από τις λέξεις «πενήντα
// τοις εκατό (50%)»». Άρθρο 53 παρ. 6: ισχύει «για την προκαταβολή φόρου που
// βεβαιώνεται με την πράξη διοικητικού προσδιορισμού φόρου εισοδήματος του
// φορολογικού έτους 2027 και επόμενων». Τα νομικά πρόσωπα (80%) δεν αλλάζουν.
{
  const s26 = incomeStatement({ regime: 'business', grossIncome: 30000, taxYear: 2026 })
  const s27 = incomeStatement({ regime: 'business', grossIncome: 30000, taxYear: 2027 })
  const s28 = incomeStatement({ regime: 'business', grossIncome: 30000, taxYear: 2028 })
  ok('φορολογικό έτος 2026: 55%', near(s26.advanceTax, s26.incomeTax * 0.55))
  ok('φορολογικό έτος 2027: 50%', near(s27.advanceTax, s27.incomeTax * 0.50))
  ok('φορολογικό έτος 2028: 50%', near(s28.advanceTax, s28.incomeTax * 0.50))
  const n27 = incomeStatement({ regime: 'business', grossIncome: 30000, taxYear: 2027, firstThreeYears: true })
  ok('2027, πρώτη τριετία: μισό του 50%', near(n27.advanceTax, n27.incomeTax * 0.25))
  const c27 = incomeStatement({ regime: 'business', businessForm: 'company', grossIncome: 30000, taxYear: 2027 })
  ok('2027, νομικό πρόσωπο: μένει 80%', near(c27.advanceTax, c27.incomeTax * 0.80))
}

// ── Απόσβεση κτιρίου (4%) εκπίπτει για επιχείρηση ────────────────────────────
{
  const a = incomeStatement({ regime: 'business', grossIncome: 20000 })
  const b = incomeStatement({ regime: 'business', grossIncome: 20000, buildingDepreciation: 4800 })
  ok('building depreciation reduces taxable', near(b.taxableIncome, a.taxableIncome - 4800))
  ok('building depreciation is a line', b.lines.some(l => l.key === 'buildingDepreciation'))
  ok('depreciation NOT a cash outflow', near(b.netCash, a.netCash + (a.incomeTax - b.incomeTax)))
}

// ── Τεκμαρτό ελάχιστο καθαρό εισόδημα (ατομική) ──────────────────────────────
{
  // Πραγματικό καθαρό 5.000 < ελάχιστο 10.920 → φορολογείται το ελάχιστο.
  const low = incomeStatement({ regime: 'business', grossIncome: 12000, itemizedExpenses: 7000, presumptiveMinIncome: 10920 })
  ok('taxed on presumptive minimum when net is lower', near(low.taxableIncome, 10920))
  // Πραγματικό καθαρό 20.000 > ελάχιστο → φορολογείται το πραγματικό.
  const high = incomeStatement({ regime: 'business', grossIncome: 25000, itemizedExpenses: 5000, presumptiveMinIncome: 10920 })
  ok('taxed on actual when above minimum', near(high.taxableIncome, 20000))
  // Δεν αφορά νομικό πρόσωπο.
  const co = incomeStatement({ regime: 'business', businessForm: 'company', grossIncome: 12000, itemizedExpenses: 7000, presumptiveMinIncome: 10920 })
  ok('minimum presumptive not applied to company', near(co.taxableIncome, 5000))
  // Το ΛΟΓΙΣΤΙΚΟ καθαρό βασίζεται στο ΠΡΑΓΜΑΤΙΚΟ κέρδος, όχι στο τεκμαρτό όριο.
  ok('netProfit uses real base (5000 - tax), not the 10920 floor', near(low.netProfit, 5000 - low.incomeTax))
}

// ── Φόρος μερισμάτων 5% στη διανομή νομικού προσώπου ─────────────────────────
{
  const retained = incomeStatement({ regime: 'business', businessForm: 'company', grossIncome: 40000, itemizedExpenses: 10000 })
  const distributed = incomeStatement({ regime: 'business', businessForm: 'company', grossIncome: 40000, itemizedExpenses: 10000, companyDistribution: 1 })
  const afterCorp = distributed.taxableIncome - distributed.incomeTax
  ok('dividend tax = 5% of distributed profit', near(distributed.dividendTax, afterCorp * 0.05))
  ok('retained profit has no dividend tax', retained.dividendTax === 0)
  ok('dividend reduces netProfit', distributed.netProfit < retained.netProfit)
  ok('dividend shows as line', distributed.lines.some(l => l.key === 'dividendTax'))
}

// ── Νέος επαγγελματίας (πρώτη τριετία): 1ο κλιμάκιο 4,5% ─────────────────────
{
  // Ηλικία >30 ώστε να μην υπερισχύσει η ελάφρυνση νέων.
  const normal = incomeStatement({ regime: 'business', grossIncome: 8000, taxpayerAge: 40 })
  const newPro = incomeStatement({ regime: 'business', grossIncome: 8000, taxpayerAge: 40, firstThreeYears: true })
  ok('new professional first bracket 4.5%', near(newPro.incomeTax, 8000 * 0.045))
  ok('new professional cheaper than normal', newPro.incomeTax < normal.incomeTax)
  // Νέος έως 25: η ηλικιακή ελάφρυνση (0%) υπερισχύει της τριετίας.
  const young = incomeStatement({ regime: 'business', grossIncome: 8000, taxpayerAge: 24, firstThreeYears: true })
  ok('youth relief wins over new-professional', young.incomeTax === 0)
}

// ── Νομικά διεκδικημένα ανείσπρακτα: δεν φορολογούνται (άρθρο 39 §4) ──────────
{
  const taxed = incomeStatement({ regime: 'individual_longterm', grossIncome: 12000, uncollectedIncome: 4000 })
  const relieved = incomeStatement({ regime: 'individual_longterm', grossIncome: 12000, uncollectedIncome: 4000, legallyClaimedUncollected: true })
  ok('legally-claimed uncollected removed from taxable', relieved.taxableIncome < taxed.taxableIncome)
  ok('relieved taxable = (gross - uncollected) less presumptive', near(relieved.taxableIncome, (12000 - 4000) * 0.95))
  ok('relieved pays less tax', relieved.incomeTax < taxed.incomeTax)
  ok('relief reflected in line label', relieved.lines.some(l => l.key === 'uncollected' && /αφορολόγητα/.test(l.label)))
}

// ── Στρογγυλοποίηση/ασφάλεια εισόδου ────────────────────────────────────────
{
  const st = incomeStatement({ regime: 'individual_longterm', grossIncome: NaN as never })
  ok('NaN gross → 0', st.grossIncome === 0 && st.incomeTax === 0)
  const st2 = incomeStatement({ regime: 'individual_longterm', grossIncome: -500 })
  ok('negative gross → 0', st2.grossIncome === 0)
}

// ═══ ΤΟ ΤΕΛΟΣ ΑΝΘΕΚΤΙΚΟΤΗΤΑΣ ΑΦΑΙΡΕΙΤΑΙ ΑΚΡΙΒΩΣ ΜΙΑ ΦΟΡΑ ═══════════════════
// Η Λογιστική περνούσε το ΣΥΝΟΛΙΚΟ οφειλόμενο ΤΑΚΚ ως έξοδο, ενώ το
// grossIncome που της δίνει η shortTermYearSummary έχει ΗΔΗ αφαιρέσει το
// εισπραγμένο τέλος. Αποτέλεσμα: το ταμειακό υπόλοιπο έβγαινε μικρότερο κατά
// ολόκληρο το ΤΑΚΚ και το ίδιο λάθος νούμερο πήγαινε στο «πόσα να βάλεις στην
// άκρη για φόρο» και στο Excel του λογιστή.
//
// Ο κανόνας που κλειδώνει εδώ: αυτό που περνά στο climateLevy είναι το
// ΑΚΑΛΥΠΤΟ τέλος (levyShortfall), όχι το οφειλόμενο.
{
  // 20 νύχτες Αυγούστου, διαμέρισμα ≤80 τ.μ. → ΤΑΚΚ 20 × 8 = 160€.
  // Ο επισκέπτης πλήρωσε 2.160€, από τα οποία 160€ είναι τέλος.
  const stays = [{ check_in: '2026-08-01', check_out: '2026-08-21', nights: 20, total: 2000,
                   amount_basis: 'gross', gross_guest_paid: 2160, climate_levy: 160, platform_fee: 0 }]
  const sum = shortTermYearSummary(stays, 2026)
  ok('ακαθάριστο = 2.160 − 160 = 2.000', sum.grossRevenue === 2000)
  ok('ΤΑΚΚ οφειλόμενο 160, εισπραγμένο 160', sum.levy === 160 && sum.collectedLevy === 160)
  ok('άρα ακάλυπτο = 0', sum.levyShortfall === 0)

  // ΣΩΣΤΟ: περνάμε το ακάλυπτο (0). Το ταμείο συμφωνεί με τη φορολογική σύνοψη.
  const right = incomeStatement({ regime: 'individual_shortterm', grossIncome: sum.grossRevenue,
                                  climateLevy: sum.levyShortfall, municipalTax: sum.municipalTax })
  ok('ταμείο = καθαρά της shortTermYearSummary', near(right.netCash, sum.net))

  // ΛΑΘΟΣ: περνάμε το οφειλόμενο (160). Το ταμείο πέφτει κατά ολόκληρο το ΤΑΚΚ.
  const wrong = incomeStatement({ regime: 'individual_shortterm', grossIncome: sum.grossRevenue,
                                  climateLevy: sum.levy, municipalTax: sum.municipalTax })
  ok('η παλιά συμπεριφορά έχανε ακριβώς 160€', near(right.netCash - wrong.netCash, 160))
  ok('και δεν συμφωνούσε με τη φορολογική σύνοψη', !near(wrong.netCash, sum.net))
}

// Και η αντίθετη περίπτωση: τέλος που ΔΕΝ εισπράχθηκε βαραίνει πραγματικά.
{
  const stays = [{ check_in: '2026-08-01', check_out: '2026-08-21', nights: 20, total: 2160,
                   amount_basis: 'gross', gross_guest_paid: 2160, climate_levy: 0, platform_fee: 0 }]
  const sum = shortTermYearSummary(stays, 2026)
  ok('χωρίς είσπραξη → ακάλυπτο 160', sum.levyShortfall === 160)
  const st = incomeStatement({ regime: 'individual_shortterm', grossIncome: sum.grossRevenue,
                              climateLevy: sum.levyShortfall, municipalTax: sum.municipalTax })
  ok('το ακάλυπτο τέλος φεύγει από το ταμείο', near(st.netCash, sum.net))
}

// ── ΤΟ ΚΑΘΑΡΟ ΤΟΥ ΧΑΡΤΟΦΥΛΑΚΙΟΥ ΕΧΕΙ ΤΟΝ ΙΔΙΟ ΟΡΙΣΜΟ ΜΕ ΤΟ ΑΝΑ ΑΚΙΝΗΤΟ ──────
// Το ενοποιημένο έγραφε «φορολογητέο − φόρος», το ανά ακίνητο «μεικτά − φόρος».
// Η διαφορά είναι ακριβώς η τεκμαρτή έκπτωση 5%, που είναι φορολογική παραδοχή
// και όχι δαπάνη: κανείς δεν πλήρωσε αυτά τα λεφτά. Κανένα τεστ δεν το κάλυπτε,
// και το νούμερο θα εμφανιζόταν τη στιγμή που κάποιος θα το έβαζε σε οθόνη.
{
  const items = [1, 2, 3].map(i => ({
    id: `p${i}`,
    input: { regime: 'individual_longterm' as const, grossIncome: 8000 },
  }));
  const con = consolidateIndividual(items, RENTAL_TAX_BRACKETS_2026);
  ok('το ενοποιημένο καθαρό είναι μεικτά μείον φόρος',
     Math.abs(con.netProfit - (con.grossIncome - con.incomeTax)) < 0.01);
  // Και συμφωνεί με τον ορισμό του incomeStatement για το ίδιο σύνολο.
  const single = incomeStatement({ regime: 'individual_longterm', grossIncome: 24000 });
  ok('ίδιος ορισμός με το ανά ακίνητο',
     Math.abs((con.grossIncome - con.incomeTax) - (single.grossIncome - single.incomeTax)) < 0.01);
}

// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΥΝΘΕΣΗ ΠΟΥ ΕΣΠΑΣΕ: ΕΝΟΠΟΙΗΣΗ ΧΑΡΤΟΦΥΛΑΚΙΟΥ + ΑΠΑΛΛΑΓΗ ΑΝΕΙΣΠΡΑΚΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// ΚΑΜΙΑ ΑΠΟ ΤΙΣ ΔΥΟ ΣΥΝΑΡΤΗΣΕΙΣ ΔΕΝ ΕΙΧΕ ΣΦΑΛΜΑ. Το σφάλμα ήταν ΑΝΑΜΕΣΑ ΤΟΥΣ.
// Για φυσικό πρόσωπο ο φόρος είναι προοδευτικός στο ΣΥΝΟΛΟ του Ε1, οπότε η
// καρτέλα Λογιστική δεν εμπιστεύεται τον φόρο του ενός ακινήτου: τον
// αντικαθιστά με το μερίδιό του από τον συγκεντρωτικό, μέσω `overrideIncomeTax`.
// Η ενοποίηση όμως χτιζόταν από τα ΔΕΔΟΥΛΕΥΜΕΝΑ ενοίκια, χωρίς να ξέρει ότι ο
// χρήστης δήλωσε τα ανείσπρακτα ως νομικά διεκδικημένα. Αποτέλεσμα: το
// ΦΟΡΟΛΟΓΗΤΕΟ της κάρτας έπεφτε, ο ΦΟΡΟΣ όχι.
//
// Το ορατό ίχνος ήταν ένα αδύνατο ποσοστό. Σε δεδουλευμένα 20.000€ με 12.000€
// διεκδικημένα ανείσπρακτα, η κάρτα έγραφε φόρο 3.550€ πάνω σε φορολογητέο
// 7.600€: 46,7%, εκεί που ο ανώτατος συντελεστής της κλίμακας είναι 45%.
// Ο σωστός φόρος είναι 1.140€. Διαφορά 2.410€, μία χρονιά, ένα ακίνητο.
// Ο έλεγχος από κάτω είναι ακριβώς αυτός ο κανόνας, γραμμένος μία φορά.
// ═══════════════════════════════════════════════════════════════════════════
{
  const BR = RENTAL_TAX_BRACKETS_2026
  const ACCRUED = 20000, UNCOLLECTED = 12000
  const card = (override: number) => incomeStatement({
    regime: 'individual_longterm', grossIncome: ACCRUED,
    uncollectedIncome: UNCOLLECTED, legallyClaimedUncollected: true,
    overrideIncomeTax: override, brackets: BR,
  })
  const shareOf = (portfolioGross: number) =>
    consolidateIndividual([{ id: 'p1', input: { regime: 'individual_longterm', grossIncome: portfolioGross } }], BR)
      .perProperty[0].taxShare

  // ΟΠΩΣ ΗΤΑΝ: η ενοποίηση έβλεπε ολόκληρα τα δεδουλευμένα.
  const wrong = card(shareOf(ACCRUED))
  // ΟΠΩΣ ΕΙΝΑΙ: βλέπει τα δεδουλευμένα ΜΕΙΟΝ τα διεκδικημένα, ίδια βάση με την κάρτα.
  const right = card(shareOf(ACCRUED - UNCOLLECTED))

  const top = BR[BR.length - 1].rate
  ok('πριν: φόρος 3.550€ πάνω σε φορολογητέο 7.600€',
     near(wrong.incomeTax, 3550) && near(wrong.taxableIncome, 7600))
  ok('πριν: ποσοστό αδύνατο για την κλίμακα',
     wrong.incomeTax > wrong.taxableIncome * top)
  ok('η διαφορά είναι 2.410€ φόρου που δεν οφειλόταν', near(wrong.incomeTax - right.incomeTax, 2410))
  ok('τώρα: ο φόρος είναι ακριβώς η κλίμακα πάνω στο φορολογητέο που δείχνει η κάρτα',
     near(right.incomeTax, rentalIncomeTax(right.taxableIncome, BR)))
  ok('τώρα: κάτω από τον ανώτατο συντελεστή', right.incomeTax <= right.taxableIncome * top)
  ok('η απαλλαγή γλιτώνει πράγματι φόρο', right.incomeTax < wrong.incomeTax)
  // Το φορολογητέο δεν άλλαξε: η διόρθωση αφορά ΜΟΝΟ τον φόρο.
  ok('το φορολογητέο μένει (20.000 − 12.000) × 0,95', near(right.taxableIncome, (ACCRUED - UNCOLLECTED) * 0.95))
}


// ── ΤΕΚΝΑ ΣΤΗΝ ΑΤΟΜΙΚΗ ΕΠΙΧΕΙΡΗΣΗ (άρθρο 15 παρ. 1 ΚΦΕ, άρθρο 4 ν. 5355/2026) ─
// Καθαρό κέρδος 30.000€. Με τρία τέκνα το 2027 τα δύο πρώτα κλιμάκια είναι
// μηδέν και το τρίτο 20%: φόρος 2.000€, προκαταβολή 50% = 1.000€. Το 2026 με
// τρία τέκνα: 900 + 900 + 2.000 = 3.800€, προκαταβολή 55% = 2.090€.
{
  const s27 = incomeStatement({ regime: 'business', grossIncome: 30000, taxYear: 2027, dependentChildren: 3 })
  ok('ατομική 2027, 3 τέκνα: φόρος 2.000', near(s27.incomeTax, 2000))
  ok('ατομική 2027, 3 τέκνα: προκαταβολή 1.000', near(s27.advanceTax, 1000))
  const s26 = incomeStatement({ regime: 'business', grossIncome: 30000, taxYear: 2026, dependentChildren: 3 })
  ok('ατομική 2026, 3 τέκνα: φόρος 3.800', near(s26.incomeTax, 3800))
  ok('ατομική 2026, 3 τέκνα: προκαταβολή 2.090', near(s26.advanceTax, 2090))
  const none = incomeStatement({ regime: 'business', grossIncome: 30000, taxYear: 2027 })
  ok('ατομική χωρίς τέκνα: 5.500 όπως πριν', near(none.incomeTax, 5500))
  // Νομικό πρόσωπο: τα τέκνα δεν αφορούν τον 22%.
  const co = incomeStatement({ regime: 'business', businessForm: 'company', grossIncome: 30000, taxYear: 2027, dependentChildren: 3 })
  ok('νομικό πρόσωπο: τα τέκνα δεν αλλάζουν τον 22%', near(co.incomeTax, 6600))
  // Παθητικά ενοίκια (άρθρο 40): δική τους κλίμακα, τα τέκνα δεν μετρούν.
  const lt = incomeStatement({ regime: 'individual_longterm', grossIncome: 10000, dependentChildren: 3, taxYear: 2027 })
  ok('ενοίκια: τα τέκνα δεν αλλάζουν την κλίμακα του άρθρου 40', near(lt.incomeTax, 1425))
}

console.log(`statement.ts — ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed > 0) { process.exit(1) }
console.log('όλα πέρασαν')
