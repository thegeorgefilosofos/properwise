// npx tsx lib/accounting/rentTaxOracle.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΦΟΡΟΣ ΕΝΟΙΚΙΩΝ ΣΕ ΚΑΘΕ ΣΥΝΔΥΑΣΜΟ ΚΑΙ ΣΕ ΚΑΘΕ ΟΘΟΝΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο κριτής είναι ΔΙΚΟΣ ΤΟΥ: ακέραια λεπτά, χωρίς καμία σταθερά από τον κώδικα.
//   Κλίμακα ως το 2025: 15% έως 12.000, 35% έως 35.000, 45% πάνω (άρθρο 40 §4 ΚΦΕ).
//   Κλίμακα από το 2026: 15 / 25 / 35 / 45% στα 12.000, 24.000, 36.000 (ν. 5246/2025,
//   ΦΕΚ Α΄ 198/11.11.2025).
//   Τεκμαρτή έκπτωση 5% (άρθρο 39 §3 ΚΦΕ). Με μετρητά χάνεται για μισθώματα από
//   1.7.2027 (ν. 5222/2025 άρθρο 210, Α.1187/2026, ΦΕΚ Β΄ 5590/17.09.2026).
//   Η κλίμακα είναι ανά πρόσωπο, στο μερίδιό του από όλα τα ακίνητα.
// ═══════════════════════════════════════════════════════════════════════════
import { rentTaxFigures } from '../tools/rentTax'
import { propertyYield } from '../tools/apodosi'
import { longTermSide } from '../tools/shortVsLong'
import { cashRentLoss } from '../tools/cashRent'
import { consolidateRentTax } from '../billing/consolidate'
import { incomeStatement } from './statement'
import { rentalBracketsForYear } from '../billing/greekTax'
import { propertyRentTax } from '../facts/rentTax'
import { indicativeTax, propertyLines, type PortalProperty } from '../../app/accountant/statement'
import type { TaxpayerPropInput } from './taxpayerIncome'
import { writeStatus } from '../property/status'
import type { TaxIncomeRow } from '../facts/taxIncome'

let pass = 0, fail = 0
const ok = (name: string, c: boolean) => { if (c) pass++; else if (fail++ < 25) console.log('  ✗ ' + name) }

// ── Ο κριτής, σε ακέραια λεπτά ──
const half = (num: number, den: number) => Math.floor((2 * num + den) / (2 * den))
const L: Record<'old' | 'new', [number, number][]> = {
  old: [[1_200_000, 15], [3_500_000, 35], [Infinity, 45]],
  new: [[1_200_000, 15], [2_400_000, 25], [3_600_000, 35], [Infinity, 45]],
}
function oracleTax(taxableC: number, year: number): number {
  let hundredths = 0, prev = 0
  for (const [top, rate] of year <= 2025 ? L.old : L.new) {
    hundredths += Math.max(0, Math.min(taxableC, top) - prev) * rate
    prev = top
    if (taxableC <= top) break
  }
  return half(hundredths, 100)
}
/** Έκπτωση σε λεπτά. cashH2: τι μέρος του ποσού πέφτει από τον Ιούλιο (αριθμητής, παρονομαστής). */
function oracleTaxable(grossC: number, year: number, bank: boolean, cashH2: [number, number] = [1, 2]): number {
  let num = 5, den = 100
  if (!bank && year >= 2028) num = 0
  if (!bank && year === 2027) { num = 5 * (cashH2[1] - cashH2[0]); den = 100 * cashH2[1] }
  return grossC - half(grossC * num, den)
}
const c = (n: number) => Math.round(n * 100)
const clean = (o: object) => Object.values(o).every(v => typeof v !== 'number' || (Number.isFinite(v) && v >= 0))

const YEARS = [2025, 2026, 2027, 2028]
// Τα όρια των κλιμακίων ±0,01, σε μεικτά (÷ 0,95) και σε φορολογητέο, μηδέν, ένα λεπτό, πολύ μεγάλα.
const EDGES = [0, 1, 2, 9, 10, 11, 100010, 999999999]
for (const k of [1_200_000, 2_400_000, 3_500_000, 3_600_000]) for (const g of [k, Math.round(k / 0.95)]) EDGES.push(g - 1, g, g + 1)
let seed = 20270101
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const MONTHLY = [...EDGES, ...Array.from({ length: 700 }, () => Math.floor(rnd() * 900_000))]

// ═══ 1. Ο ΥΠΟΛΟΓΙΣΤΗΣ, Η ΑΠΟΔΟΣΗ, Η ΣΥΓΚΡΙΣΗ, Η ΛΟΓΙΣΤΙΚΗ: ΕΝΑΣ ΑΡΙΘΜΟΣ ═══
for (const year of YEARS) for (const bank of [true, false]) for (const months of [0, 1, 5, 11, 12]) for (const mC of MONTHLY) {
  const m = mC / 100, gC = mC * months, key = `${m} × ${months}, ${year}, ${bank ? 'τράπεζα' : 'μετρητά'}`
  const txC = oracleTaxable(gC, year, bank), tC = oracleTax(txC, year)
  const r = rentTaxFigures(m, months, year, bank)
  ok(`υπολογιστής ${key}`, c(r.tax) === tC && c(r.taxable) === txC && c(r.gross) === gC)
  ok(`μέρη = σύνολο ${key}`, c(r.taxable) + c(r.deduction) === c(r.gross) && c(r.net) + c(r.tax) === c(r.gross))
  ok(`χωρίς NaN ή αρνητικά ${key}`, clean(r))
  const con = consolidateRentTax([{ id: 'a', annualRent: gC / 100, rentsPaidViaBank: bank }], undefined, year)
  ok(`εφαρμογή ${key}: ${con.totalTax} αντί ${tC / 100}`, c(con.totalTax) === tC)
}
for (const mC of MONTHLY) for (const year of YEARS) {
  const m = mC / 100, want = oracleTax(oracleTaxable(mC * 12, year, true), year)
  const y = propertyYield({ value: 0, monthlyRent: m, monthsRented: 12, enfia: 0, expenses: 0, otherRentalIncome: 0, year, viaBank: true })
  ok(`απόδοση ${m} ${year}`, c(y.tax) === want && c(y.taxable) + c(y.deduction) === c(y.gross))
  const st = incomeStatement({ regime: 'individual_longterm', grossIncome: mC * 12 / 100, brackets: rentalBracketsForYear(year) })
  ok(`κατάσταση ${m} ${year}`, c(st.incomeTax) === want)
  if (year >= 2026) {
    const l = longTermSide(m)
    ok(`σύγκριση ${m}`, c(l.tax) === want && c(l.taxable) + c(l.deduction) === c(l.gross))
  }
  // Δεύτερο ακίνητο: ο φόρος πάνω στον φόρο των άλλων ενοικίων του ίδιου προσώπου.
  const otherC = MONTHLY[(mC + year) % MONTHLY.length]
  const y2 = propertyYield({ value: 1, monthlyRent: m, monthsRented: 12, enfia: 0, expenses: 0, otherRentalIncome: otherC / 100, year, viaBank: true })
  const exact = (x: number) => { let t = 0, p = 0; for (const [top, q] of year <= 2025 ? L.old : L.new) { t += Math.max(0, Math.min(x, top) - p) * q; p = top } return t }
  const a = oracleTaxable(mC * 12, year, true), b = oracleTaxable(otherC, year, true)
  ok(`απόδοση με άλλα ${m} + ${otherC / 100} ${year}`, c(y2.tax) === half(exact(a + b) - exact(b), 100))
}
// Ο φόρος δεν πέφτει όταν ανεβαίνει το ενοίκιο και δεν πηδά στα όρια.
for (const year of YEARS) for (const k of [12000, 24000, 35000, 36000]) for (let d = -300; d < 300; d++) {
  const at = (x: number) => c(consolidateRentTax([{ id: 'a', annualRent: x / 0.95 }], undefined, year).totalTax)
  const s = at(k + (d + 1) / 100) - at(k + d / 100)
  ok(`χωρίς σκαλοπάτι ${k} ${year}`, s >= 0 && s <= 2)
}
// Το κόστος του μετρητού είναι η διαφορά των δύο φόρων που δείχνουν οι οθόνες.
for (const mC of MONTHLY) {
  const m = mC / 100
  const want = oracleTax(oracleTaxable(mC * 12, 2028, false), 2028) - oracleTax(oracleTaxable(mC * 12, 2028, true), 2028)
  ok(`ενοίκιο στο χέρι ${m}`, c(cashRentLoss({ monthly: m, rebate: false }).owner) === want)
  ok(`cashCost ${m}`, c(rentTaxFigures(m, 12, 2028, true).cashCost) === want)
}

// ═══ 2. ΠΟΛΛΑ ΑΚΙΝΗΤΑ: ΜΙΑ ΚΛΙΜΑΚΑ ΑΝΑ ΠΡΟΣΩΠΟ, ΜΕΡΙΔΙΑ ΠΟΥ ΚΑΝΟΥΝ ΤΟ ΣΥΝΟΛΟ ═══
for (let i = 0; i < 6000; i++) {
  const year = YEARS[i % 4], n = 1 + Math.floor(rnd() * 6)
  const items = Array.from({ length: n }, (_, k) => ({ id: `p${k}`, annualRent: Math.floor(rnd() * 2_500_000) / 100, rentsPaidViaBank: rnd() > 0.4 }))
  const r = consolidateRentTax(items, undefined, year)
  const txC = items.reduce((s, x) => s + oracleTaxable(c(x.annualRent), year, x.rentsPaidViaBank), 0)
  ok(`χαρτοφυλάκιο #${i}`, c(r.totalTax) === oracleTax(txC, year) && c(r.totalTaxable) === txC)
  ok(`μερίδια = σύνολο, στο λεπτό #${i}`, r.perProperty.reduce((s, p) => s + c(p.taxShare), 0) === c(r.totalTax))
}

// ═══ 3. ΤΟ 2027 ΜΕ ΜΕΤΡΗΤΑ: ΜΕΤΡΟΥΝ ΟΙ ΜΗΝΕΣ ΤΗΣ ΜΙΣΘΩΣΗΣ ═════════════════
// Επισκόπηση, Σύγκριση και Νόα περνούν από την `propertyRentTax`.
const pad = (n: number) => String(n).padStart(2, '0')
for (const year of YEARS) for (let from = 1; from <= 12; from++) for (let to = from; to <= 12; to++) for (const own of [100, 50, 33.33]) for (const bank of [true, false]) {
  const rent = 1234.56
  const props: TaxpayerPropInput[] = [{ id: 'a', ...writeStatus('rent_long'), ownership: own } as TaxpayerPropInput]
  const row: TaxIncomeRow = {
    leaseMonthly: rent, viaBank: bank,
    leases: [{ monthly: rent, start: `${year}-${pad(from)}-01`, end: `${year}-${pad(to)}-${new Date(Date.UTC(year, to, 0)).getUTCDate()}` }],
  }
  const n = to - from + 1, h2 = Math.max(0, to - Math.max(from, 7) + 1)
  const shareC = half(Math.round(n * 123456 * own * 100), 10000)
  const want = oracleTax(oracleTaxable(shareC, year, bank, [h2, n]), year)
  const got = propertyRentTax({ props, propertyId: 'a', ownerClientIds: null, income: new Map([['a', row]]), year, today: `${year}-06-15` })
  ok(`μίσθωση ${from} έως ${to}/${year} στο ${own}%, ${bank ? 'τράπεζα' : 'μετρητά'}: ${got.consolidated.totalTax} αντί ${want / 100}`, c(got.consolidated.totalTax) === want)
}

// ═══ 4. Ο ΣΥΝΔΕΣΜΟΣ ΤΟΥ ΛΟΓΙΣΤΗ ΓΡΑΦΕΙ ΤΟΝ ΙΔΙΟ ΦΟΡΟ ═══════════════════════
for (let i = 0; i < 3000; i++) {
  const year = YEARS[i % 2], n = 1 + Math.floor(rnd() * 4)
  const own = [100, 50, 25][i % 3]
  const amounts = Array.from({ length: n }, () => Math.floor(rnd() * 2_000_000) / 100)
  const props = amounts.map((a, k) => ({
    name: `p${k}`, atak: null, address: null, prop_type: null, ownership: own, rent_due: a, rent_collected: a,
    rent_months: 12, rent_monthly: a / 12, expenses: [], stays: [],
  })) as PortalProperty[]
  const t = indicativeTax(propertyLines(props, year), year)
  const txC = amounts.reduce((s, a) => s + oracleTaxable(half(c(a) * own, 100), year, true), 0)
  ok(`λογιστής #${i}: ${t.tax} αντί ${oracleTax(txC, year) / 100}`, c(t.tax) === oracleTax(txC, year))
}

console.log(`rentTaxOracle: ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail > 0) process.exit(1)
