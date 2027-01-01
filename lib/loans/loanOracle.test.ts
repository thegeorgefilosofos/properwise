// npx tsx lib/loans/loanOracle.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΔΟΣΗ, ΤΟΚΟΙ ΚΑΙ ΥΠΟΛΟΙΠΟ: Ο ΚΡΙΤΗΣ ΠΛΗΡΩΝΕΙ ΤΟ ΔΑΝΕΙΟ ΜΗΝΑ ΜΗΝΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο ορισμός του τοκοχρεολυτικού, όχι ο τύπος: σταθερή δόση, τόκος στο υπόλοιπο, μηδέν
// στο τέλος. Η δόση του κριτή βρίσκεται με διχοτόμηση πάνω σε αυτόν τον ορισμό.
// ═══════════════════════════════════════════════════════════════════════════
import { monthlyPayment, loanProgress, loanCalendarYear, monthsBetween, addMonths, loanMonths } from './progress'
import { totalInterest, interestForYear } from './recommend'
import { mortgagePlan } from '../tools/stegastiko'

let pass = 0, fail = 0
const ok = (name: string, c: boolean) => { if (c) pass++; else if (fail++ < 25) console.log('  ✗ ' + name) }
const near = (a: number, b: number, tol = 0.005) => Math.abs(a - b) <= tol

const endBalance = (a: number, r: number, n: number, pay: number) => { let b = a; for (let i = 0; i < n; i++) b += b * r - pay; return b }
function oraclePay(a: number, r: number, n: number): number {
  let lo = 0, hi = a * (1 + r) + 1
  for (let k = 0; k < 90; k++) { const mid = (lo + hi) / 2; if (endBalance(a, r, n, mid) > 0) lo = mid; else hi = mid }
  return hi
}

for (const amount of [0.01, 1, 1000, 90000, 190000, 1_500_000]) for (const rate of [0, 0.01, 1, 2.85, 4.1, 7, 20]) for (const years of [0.01, 1 / 12, 0.5, 1, 1.5, 3, 10.25, 30, 40]) {
  const n = Math.max(1, Math.round(years * 12)), r = rate / 1200, key = `${amount}€, ${rate}%, ${years} έτη`
  const pay = oraclePay(amount, r, n), got = monthlyPayment(amount, rate, years)
  const tol = Math.max(0.005, amount * 1e-7)
  ok(`δόση ${key}: ${got} αντί ${pay}`, near(got, pay, tol))
  ok(`τόκοι ${key}`, near(totalInterest(amount, rate, years), pay * n - amount, tol * n))
  const plan = mortgagePlan(amount, rate, years)
  ok(`πλάνο ${key}`, plan.months === n && plan.schedule.length === Math.ceil(n / 12) && near(plan.schedule[plan.schedule.length - 1].balance, 0, tol)
    && near(plan.schedule.reduce((s, y) => s + y.principal, 0), amount, tol) && near(plan.schedule.reduce((s, y) => s + y.interest, 0), plan.totalInterest, tol * n))
  // Κάθε έτος του δανείου και το μισό τελευταίο: το άθροισμα είναι όλοι οι τόκοι.
  let sum = 0
  for (let y = 1; y <= Math.ceil(n / 12); y++) sum += interestForYear(amount, rate, years, y)
  ok(`τόκοι ανά έτος ${key}: ${sum}`, near(sum, pay * n - amount, tol * n + 0.005 * Math.ceil(n / 12)))
  ok(`κανένας τόκος μετά τη λήξη ${key}`, interestForYear(amount, rate, years, Math.ceil(n / 12) + 1) === 0)
  // Ημερολογιακά έτη: όλες οι δόσεις μία φορά, με έναρξη στο τέλος μήνα και σε δίσεκτο.
  for (const start of ['2024-02-29', '2026-01-31', '2026-12-15']) {
    let pays = 0, interest = 0, principal = 0
    for (let y = 2024; y <= 2068; y++) { const c = loanCalendarYear({ amount, annualRatePct: rate, years, startDate: start }, y); pays += c.payments; interest += c.interest; principal += c.principal }
    ok(`ημερολογιακά έτη ${key} από ${start}`, pays === n && near(principal, amount, tol) && near(interest, pay * n - amount, tol * n))
    for (const k of [0, 1, Math.floor(n / 2), n - 1, n, n + 5]) {
      const day = addMonths(start, k)!, p = loanProgress({ amount, annualRatePct: rate, years, startDate: start, today: day })!
      const paid = Math.min(k, n)
      ok(`πρόοδος ${key} από ${start}, δόση ${k}`, p.paidMonths === paid && near(p.balance, Math.max(0, endBalance(amount, r, paid, pay)), tol * n)
        && near(p.principalPaid + p.balance, amount, tol) && p.remainingMonths === n - paid
        && Object.values(p).every(v => typeof v !== 'number' || (Number.isFinite(v) && v >= 0)))
    }
  }
}

// ═══ Η ΗΜΕΡΑ ΤΗΣ ΔΟΣΗΣ, ΑΠΟ ΚΑΘΕ ΗΜΕΡΑ ΕΝΑΡΞΗΣ ════════════════════════════
// Δάνειο από 31/01: η δόση του Φεβρουαρίου είναι στις 28 (29 σε δίσεκτο), όχι τον Μάρτιο.
for (let t = Date.UTC(2023, 11, 1); t <= Date.UTC(2025, 0, 31); t += 86400000) {
  const start = new Date(t).toISOString().slice(0, 10)
  for (let k = 0; k <= 26; k++) {
    const due = addMonths(start, k)!, before = new Date(Date.parse(due) - 86400000).toISOString().slice(0, 10)
    ok(`${start} συν ${k} μήνες`, monthsBetween(start, due) === k && (k === 0 || monthsBetween(start, before) === k - 1))
  }
}
ok('31/01 → 28/02 είναι ένας μήνας', monthsBetween('2026-01-31', '2026-02-28') === 1 && monthsBetween('2026-01-31', '2026-02-27') === 0)

for (const bad of [0, -1, NaN, Infinity]) {
  ok(`ποσό ${bad}`, monthlyPayment(bad, 3, 20) === 0 && loanProgress({ amount: bad, annualRatePct: 3, years: 20, startDate: '2026-01-01', today: '2026-02-01' }) === null)
  ok(`διάρκεια ${bad}`, monthlyPayment(1000, 3, bad) === 0 && loanMonths(bad) === 0 && mortgagePlan(1000, 3, bad).totalPaid === 0)
}

console.log(`loanOracle: ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail > 0) process.exit(1)
