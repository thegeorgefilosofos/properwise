// npx tsx lib/accounting/businessScale.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΑΤΟΜΙΚΗ ΕΠΙΧΕΙΡΗΣΗ: ΕΤΟΣ × ΗΛΙΚΙΑ × ΤΕΚΝΑ × ΠΡΩΤΗ ΤΡΙΕΤΙΑ × ΑΚΑΘΑΡΙΣΤΑ × ΚΕΡΔΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο κριτής γράφει τους συντελεστές από τον νόμο, όχι από τον κώδικα:
//   2025: 9 / 22 / 28 / 36 / 44% ανά 10.000 (άρθρο 15 §1 ΚΦΕ πριν από τον ν. 5246/2025).
//   2026: 9 / 20 / 26 / 34 / 39 / 44% στα 10, 20, 30, 40, 60 χιλιάδες, με τέκνα και
//   νέους κατά τον ν. 5246/2025 (ΦΕΚ Α΄ 198) και τον ν. 5355/2026 (ΦΕΚ Α΄ 188).
//   Πρώτη τριετία: μισός πρώτος συντελεστής μόνο έως 10.000€ ακαθάριστα (άρθρο 29 §2).
//   Ελάχιστο εισόδημα: κανένα στα τρία πρώτα έτη (άρθρο 28Γ, ν. 5073/2023 ΦΕΚ Α΄ 204).
// ═══════════════════════════════════════════════════════════════════════════
import { incomeStatement } from './statement'
import { soleBrackets, soleMinIncome, newProfessionalRateApplies } from './businessScale'

let pass = 0, fail = 0
const ok = (name: string, c: boolean) => { if (c) pass++; else if (fail++ < 25) console.log('  ✗ ' + name) }
const half = (n: number, d: number) => Math.floor((2 * n + d) / (2 * d))

/** Οι συντελεστές σε χιλιοστά, με τα άνω όρια σε λεπτά. */
function oracleRates(year: number, age: number, kids: number, first3: boolean, grossC: number): [number, number][] {
  const reduced = first3 && grossC <= 1_000_000
  if (year <= 2025) return [[1e6, reduced ? 45 : 90], [2e6, 220], [3e6, 280], [4e6, 360], [Infinity, 440]]
  const r = [90, 200, 260, 340, 390, 440]
  const secondByKids = [200, 180, 160, 90][kids] ?? 0
  r[1] = secondByKids
  r[2] = [260, 240, 220, 200, 180][kids] ?? 180 - 20 * (kids - 4)
  if (kids >= (year >= 2027 ? 3 : 4)) { r[0] = 0; r[1] = 0 }
  if (age <= 25) { r[0] = 0; r[1] = 0 }
  else if (age <= 30) { r[1] = Math.min(r[1], 90) }
  else if (reduced) r[0] = Math.min(r[0], 45)
  return [[1e6, r[0]], [2e6, r[1]], [3e6, r[2]], [4e6, r[3]], [6e6, r[4]], [Infinity, r[5]]]
}
function oracleTax(cts: number, rates: [number, number][]): number {
  let t = 0, prev = 0
  for (const [top, r] of rates) { t += Math.max(0, Math.min(cts, top) - prev) * r; prev = top; if (cts <= top) break }
  return half(t, 1000)
}

const PROFITS = [0, 1, 999_999, 1_000_000, 1_000_001, 1_234_567, 1_500_000, 2_000_000, 2_000_001, 3_000_000, 4_000_001, 6_000_000, 6_000_001, 25_000_000]
for (const year of [2024, 2025, 2026, 2027]) for (const age of [22, 25, 26, 30, 31, 45]) for (const kids of [0, 1, 2, 3, 4, 5, 6])
  for (const first3 of [false, true]) for (const p of PROFITS) for (const extraC of [0, 1, 500_000]) {
    const grossC = p + extraC
    const s = incomeStatement({
      regime: 'business', businessForm: 'sole', taxYear: year, taxpayerAge: age, dependentChildren: kids,
      firstThreeYears: first3, grossIncome: grossC / 100, itemizedExpenses: extraC / 100,
    })
    const want = oracleTax(p, oracleRates(year, age, kids, first3, grossC))
    const key = `${year}, ${age} ετών, ${kids} τέκνα, τριετία ${first3}, ακαθάριστα ${grossC / 100}, κέρδος ${p / 100}`
    ok(`${key}: ${s.incomeTax} αντί ${want / 100}`, Math.round(s.incomeTax * 100) === want)
    // Προκαταβολή: 55%, από το 2027 50% (ν. 5355/2026 άρθρο 12), μισή στην πρώτη τριετία (άρθρο 69 §3).
    const adv = half(want * (year >= 2027 ? 50 : 55) * (first3 ? 1 : 2), 200)
    ok(`προκαταβολή ${key}`, Math.round(s.advanceTax * 100) === adv)
  }

// Τα παραδείγματα των τριών διορθώσεων, με αριθμούς που διαβάζει άνθρωπος.
const sole = (o: Partial<Parameters<typeof incomeStatement>[0]>) => incomeStatement({ regime: 'business', businessForm: 'sole', grossIncome: 0, ...o })
ok('τριετία με 15.000€: 1.900€, όχι 1.450€', sole({ grossIncome: 15000, firstThreeYears: true, taxYear: 2026 }).incomeTax === 1900)
ok('τριετία με 10.000€: 450€', sole({ grossIncome: 10000, firstThreeYears: true, taxYear: 2026 }).incomeTax === 450)
ok('το όριο είναι στα ακαθάριστα, όχι στο κέρδος', sole({ grossIncome: 14000, itemizedExpenses: 6000, firstThreeYears: true, taxYear: 2026 }).incomeTax === 720)
ok('χρήση 2025, 20.000€: 3.100€, όχι 2.900€', sole({ grossIncome: 20000, taxYear: 2025 }).incomeTax === 3100)
ok('το όριο ισχύει ως και το τελευταίο λεπτό', newProfessionalRateApplies(true, 10000) && !newProfessionalRateApplies(true, 10000.01) && !newProfessionalRateApplies(false, 1))
ok('πρώτη τριετία: κανένα ελάχιστο εισόδημα', soleMinIncome(12880, 'first3') === undefined && soleMinIncome(12880, 'later') === 12880)
ok('τέταρτο έτος: μείον δύο τρίτα', soleMinIncome(12880, 'fourth') === 4293)
ok('πέμπτο έτος: μείον ένα τρίτο', soleMinIncome(12880, 'fifth') === 8587)
ok('η κλίμακα της οθόνης είναι του φόρου', soleBrackets({ taxYear: 2025, gross: 20000 }).length === 5 && soleBrackets({ taxYear: 2026, gross: 20000 }).length === 6)

// Το ελάχιστο ανεβάζει το φορολογητέο, ποτέ δεν το κατεβάζει.
for (const g of [1, 5000, 12879.99, 12880, 30000]) {
  const s = sole({ grossIncome: g, taxYear: 2026, presumptiveMinIncome: 12880 })
  ok(`ελάχιστο @${g}`, s.taxableIncome === Math.max(g, 12880))
}

// Η ΖΗΜΙΑ ΓΡΑΦΕΤΑΙ ΩΣ ΖΗΜΙΑ: έσοδα 5.000€ και έξοδα 9.000€ έδιναν αποτέλεσμα 0,00€.
for (const form of ['sole', 'company'] as const) for (const g of [0, 5000, 9000, 9000.01]) for (const e of [0, 4000, 9000]) for (const d of [0, 700.5]) for (const i of [0, 333.33]) {
  const s = incomeStatement({ regime: 'business', businessForm: form, grossIncome: g, itemizedExpenses: e, depreciation: d, loanInterest: i, companyDistribution: 1, taxYear: 2026 })
  ok(`αποτέλεσμα ${form} ${g} − ${e} − ${d} − ${i}`, Math.abs(s.netProfit - (g - e - d - i - s.incomeTax - s.dividendTax)) < 0.005)
  ok(`καμία φορολογία στη ζημία ${form} ${g}`, g - e - d - i > 0 || s.incomeTax === 0)
}

console.log(`businessScale: ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail > 0) process.exit(1)
