// ═══════════════════════════════════════════════════════════════════════════
// ΧΡΥΣΑ ΠΑΡΑΔΕΙΓΜΑΤΑ: ΝΟΜΟΣ == ΜΗΧΑΝΗ, ΓΙΑ ΚΑΘΕ ΔΗΜΟΣΙΟ ΥΠΟΛΟΓΙΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Δύο ανεξάρτητοι δρόμοι προς το ίδιο ποσό:
//
//   1. ΤΟ ΜΑΝΤΕΙΟ ΤΟΥ ΑΡΧΕΙΟΥ. Οι συντελεστές γράφονται ΕΔΩ, από την πηγή
//      τους (`LAW` πιο κάτω), όχι με εισαγωγή από lib/billing ή lib/tax. Αν
//      κάποιος αλλάξει έναν συντελεστή στη μηχανή χωρίς ΦΕΚ, το μαντείο
//      διαφωνεί. Αν αλλάξει ο νόμος, αλλάζουν και τα δύο, με την πηγή.
//   2. ΤΟ ΠΟΣΟ ΤΟΥ ΧΕΡΙΟΥ. Κάθε παράδειγμα του golden.test.cases.ts γράφει τις πράξεις
//      του και το αποτέλεσμα στο λεπτό.
//
// Η μηχανή καλείται ΑΠΟ ΤΑ ΠΕΔΙΑ ΤΗΣ ΔΙΕΥΘΥΝΣΗΣ, με τις ίδιες αναγνώσεις που
// κάνει η σελίδα (`shortVsLongInput`, `enfiaInputs`, `purchaseInputOf`, …):
// ένα λάθος στην ανάγνωση πεδίου πιάνεται εδώ, όχι μόνο ένα λάθος στον τύπο.
// Ότι η ΟΘΟΝΗ γράφει το ίδιο το ελέγχει το scripts/e2e-golden-tools.mjs.
// ═══════════════════════════════════════════════════════════════════════════
import { GOLDEN_CASES, GOLDEN_PATHS, type GoldenCase, type GoldenTool } from './golden.test.cases'
import { rentTaxFigures } from '../rentTax'
import { propertyYield, yieldInput } from '../apodosi'
import { enfiaInputs, enfiaPublicEstimate } from '../enfiaCarry'
import { compareShortVsLong, shortVsLongInput, headlineGap } from '../shortVsLong'
import { purchaseCosts } from '../exodaAgoras'
import { mortgagePlan, mortgageInputs, borrowingCapacity } from '../stegastiko'
import { adjustPlan } from '../anaprosarmogi'
import { renoFromFields } from '../reno'
import { e2Guide } from '../e2Odigos'
import { comparePower } from '../revma'
import { spitiMou3MaxLoan, spitiMou3IncomeLimit, spitiMou3MaxSqm } from '@/lib/loans/spitiMou3'
import { SPEC as SVL_SPEC } from '@/app/vraxyxronia-i-makroxronia/spec'
import { SPEC as YIELD_SPEC } from '@/app/kathari-apodosi/spec'
import { SPEC as BUY_SPEC, purchaseInputOf } from '@/app/exoda-agoras-akinitou/spec'
import { SPEC as ENFIA_SPEC } from '@/lib/tools/enfiaSpec'
import { SPEC as MORT_SPEC } from '@/app/ypologismos-stegastikou-daneiou/spec'
import { SPEC as RENO_SPEC } from '@/app/ypologismos-ekptosis-anakainisis/spec'
import { SPEC as E2_SPEC } from '@/app/symplirosi-e2/spec'
import { parseAmount } from '@/lib/core/greek'

let passed = 0, failed = 0
function ok(name: string, cond: boolean, extra = '') { if (cond) passed++; else { failed++; console.log('  ✗ ' + name + (extra ? `  (${extra})` : '')) } }
/** Στο λεπτό: η οθόνη γράφει λεπτά, άρα εκεί κρίνεται η ισότητα. */
const cent = (n: number) => Math.round(n * 100 + (n >= 0 ? 1e-9 : -1e-9)) / 100
const same = (a: number | null | undefined, b: number | null) =>
  b === null ? a === null || a === undefined : a !== null && a !== undefined && Math.abs(cent(a) - cent(b)) < 0.001
const amount = (s: string) => Math.max(0, parseAmount(s) ?? 0)

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΝΟΜΟΣ, ΓΡΑΜΜΕΝΟΣ ΞΑΝΑ ΑΠΟ ΤΙΣ ΠΗΓΕΣ ΤΟΥ. Καμία εισαγωγή από τη μηχανή.
// ═══════════════════════════════════════════════════════════════════════════
const LAW = {
  /** Άρθρο 8 ν. 5246/2025: εισοδήματα από 1.1.2026. [όριο, συντελεστής] */
  rent2026: [[12_000, 0.15], [24_000, 0.25], [36_000, 0.35], [Infinity, 0.45]] as const,
  /** Άρθρο 40 ΚΦΕ πριν από τον ν. 5246/2025. */
  rent2025: [[12_000, 0.15], [35_000, 0.35], [Infinity, 0.45]] as const,
  /** Άρθρο 39 παρ. 3 περ. α ΚΦΕ. */
  presumptive: 0.05,
  /** ΣΒΦ, άρθρο 43 ν. 4916/2022: [άνω όριο τιμής ζώνης, €/τ.μ.]. */
  enfiaZone: [[750, 2.0], [1500, 2.8], [2500, 3.7], [3000, 4.5], [3500, 7.6], [4000, 9.2], [4500, 11.1], [5000, 13.4], [Infinity, 16.2]] as const,
  enfiaFloor: { basement: 0.98, ground: 1.0, first: 1.0, second: 1.01, third: 1.01, fourth: 1.02, fifth: 1.02, fifth_plus: 1.03 } as Record<string, number>,
  // Άρθρο 11 Ενότητα Α΄ παρ. 2 περ. στ΄: μία πρόσοψη.
  enfiaFacade: 1.01,
  // Άρθρο 6 παρ. 8.1.2 α΄, 8.1.3, 8.1.4 και 8.1.6 ν. 5219/2025: η αξία που κρίνει τα κλιμάκια.
  valueFloor: { basement: 0.6, ground: 0.9, first: 1.0, second: 1.05, third: 1.1, fourth: 1.15, fifth: 1.2, fifth_plus: 1.25 } as Record<string, number>,
  valueArea: [[25, 1.05], [100, 1], [200, 1.05], [300, 1.1], [500, 1.2], [Infinity, 1.3]] as const,
  valueAge: { y0_4: 0.9, y5_9: 0.8, y10_14: 0.75, y15_19: 0.7, y20_25: 0.65, y26_plus: 0.6, pre1930: 0.6, over100: 0.6 } as Record<string, number>,
  valueAux: 0.20,
  enfiaAge: { y0_4: 1.25, y5_9: 1.2, y10_14: 1.15, y15_19: 1.1, y20_25: 1.05, y26_plus: 1.0, pre1930: 0.8, over100: 0.6 } as Record<string, number>,
  enfiaAux: 0.10,
  /** Μείωση ανά συνολική αξία: [έως, %]. */
  enfiaReduction: [[100_000, 30], [150_000, 25], [250_000, 20], [300_000, 15], [400_000, 10], [Infinity, 0]] as const,
  /** Ενότητα Γ: αφορολόγητο 400.000 ανά ακίνητο, όταν η περιουσία ξεπερνά τις 300.000. */
  enfiaExtra: [[500_000, 0.002], [600_000, 0.003], [700_000, 0.004], [800_000, 0.005], [900_000, 0.006], [1_000_000, 0.007], [2_000_000, 0.009], [Infinity, 0.01]] as const,
  /** Προσαύξηση κύριου φόρου πάνω από 500.000: [έως, %]. */
  enfiaSurcharge: [[650_000, 5], [800_000, 10], [1_000_000, 15], [Infinity, 20]] as const,
  /** ν. 5162/2024: [υψηλή, χαμηλή] ανά νύχτα· υψηλή Απρίλιος έως Οκτώβριος. */
  levyFlat: [8, 2] as const, levyHouse: [15, 4] as const,
  /** Άρθρο 27 παρ. 1 και 5 ν. 5219/2025. */
  transfer: 0.03, municipal: 0.03, nonEu: 0.15, vat: 0.24,
  /** ΤτΕ ΠΕΕ 227/1/08.03.2024. */
  dstiFirst: 0.5, dstiOther: 0.4,
  /** ΕΤΜΕΑΡ 2026 (ΡΑΑΕΥ, ν. 4001/2011) και ΦΠΑ ρεύματος 6% (Παράρτημα ΙΙΙ ν. 2859/2000). */
  etmear: 0.017, powerVat: 0.06,
}

/** Προοδευτικός φόρος: κάθε κλιμάκιο φορολογεί το πλάτος του. */
function scale(income: number, b: readonly (readonly [number, number])[]): number {
  let tax = 0, from = 0
  for (const [to, rate] of b) { if (income > from) tax += (Math.min(income, to) - from) * rate; from = to }
  return tax
}
const half = (n: number) => cent(n) // μισό λεπτό προς τα πάνω

function oracleRent(monthly: number, months: number, year: number) {
  const gross = monthly * Math.min(12, months)
  const taxable = gross * (1 - LAW.presumptive)
  const tax = half(scale(taxable, year >= 2026 ? LAW.rent2026 : LAW.rent2025))
  return { gross, taxable, tax, net: gross - tax }
}

function oracleEnfia(sqm: number, zonePrice: number, floor: string, age: string, ownPct: number, auxSqm: number, stated: number) {
  const zone = LAW.enfiaZone.find(([to]) => zonePrice <= to)![1]
  const own = ownPct / 100
  const value = stated || half(zonePrice * (sqm + auxSqm * LAW.valueAux) * LAW.valueFloor[floor] * LAW.valueArea.find(([to]) => sqm <= to)![1] * LAW.valueAge[age])
  const share = value * own
  const basic = half(sqm * zone * LAW.enfiaFloor[floor] * LAW.enfiaAge[age] * LAW.enfiaFacade * own)
  const aux = half(auxSqm * zone * LAW.enfiaAge[age] * LAW.enfiaAux * own)
  let extra = 0
  if (share > 300_000 && value > 400_000) {
    let from = 400_000
    for (const [to, r] of LAW.enfiaExtra) { if (value > from) extra += (Math.min(value, to) - from) * r; from = to }
    extra = half(extra * own)
  }
  const main = basic + aux + extra
  const sPct = share > 500_000 ? LAW.enfiaSurcharge.find(([to]) => share <= to)![1] : 0
  const supplementary = half(main * sPct / 100)
  const rPct = share > 0 ? LAW.enfiaReduction.find(([to]) => share <= to)![1] : 0
  const subtotal = cent(main + supplementary)
  const reductionAmount = half(subtotal * rPct / 100)
  return { basic, auxiliary: aux, extra, supplementary, reductionAmount, annual: cent(subtotal - reductionAmount) }
}

function oracleSvl(f: Record<string, string>) {
  const rent = amount(f.enoikio), price = amount(f.timi), occ = Math.min(100, amount(f.plirotita))
  const longGross = rent * 12
  const longNet = longGross - half(scale(longGross * (1 - LAW.presumptive), LAW.rent2026))
  const nights = Math.round(occ * 365 / 100 + 1e-9)
  const shortGross = nights * price
  const [hi, lo] = f.typos === 'house' && amount(f.tm) > 80 ? LAW.levyHouse : LAW.levyFlat
  // 7 μήνες υψηλής, 5 χαμηλής. Ισομερώς: νύχτες / 12 ανά μήνα. Καλοκαίρι: γεμίζουν πρώτα οι 214 νύχτες της υψηλής.
  const inHigh = f.sezon === 'high' ? Math.min(nights, 214) : nights * 7 / 12
  const levy = inHigh * hi + (nights - inHigh) * lo
  const tax = half(scale(shortGross * (1 - LAW.presumptive), LAW.rent2026))
  const fee = half(shortGross * amount(f.promitheia) / 100)
  const running = half(nights * amount(f.kostos) + 12 * amount(f.pagia))
  return { longNet, shortGross, shortNet: cent(shortGross - tax - fee - running), nights, levy: cent(levy) }
}

function oracleYield(f: Record<string, string>, year: number) {
  const months = Math.min(12, Math.round(amount(f.mines)))
  const gross = amount(f.enoikio) * months
  const b = year >= 2026 ? LAW.rent2026 : LAW.rent2025
  const other = amount(f.alla) * (1 - LAW.presumptive)
  const tax = half(scale(other + gross * (1 - LAW.presumptive), b) - scale(other, b))
  return { tax, net: cent(gross - tax - amount(f.enfia) - amount(f.dapanes)), value: amount(f.axia), gross }
}

function oracleBuy(f: Record<string, string>) {
  const price = amount(f.timi), base = Math.max(price, amount(f.antikeimeniki))
  const nonEu = f.katoikia === 'ektos' && f.symvolaio !== 'prin' && f.art42 !== 'nai' && f.proti !== 'nai'
  const rate = (nonEu ? LAW.nonEu : LAW.transfer) * (1 + LAW.municipal)
  const kids = Math.floor(amount(f.paidia))
  const exemption = f.proti === 'nai' ? (f.gamos === 'nai' ? 250_000 : 200_000) + Math.min(kids, 2) * 25_000 + Math.max(0, kids - 2) * 30_000 : 0
  const isVat = f.neodmito === 'nai' && f.anastoli === 'oxi'
  const tax = isVat ? half(price * LAW.vat) : half(Math.max(0, base - exemption) * rate)
  // ΦΕΚ Β΄ 13/2012 και 2170/2015: 20€ και κλιμάκια· ΦΕΚ Β΄ 64/2026 άρθρο 3: 5‰ ή 6‰, 3€ και 20€.
  const upTo = (a: number, b: number) => Math.max(0, Math.min(base, b) - a)
  const scaleNotary = 20 + upTo(0, 120_000) * 0.008 + upTo(120_000, 380_000) * 0.007 + upTo(380_000, 2_000_000) * 0.0065
  const registry = amount(f.ktimatologio) || half(base * (f.ktim === 'oxi' ? 0.005 : 0.006) + 23)
  const services = [price * amount(f.mesitis) / 100, amount(f.symvolaiografos) || scaleNotary, amount(f.dikigoros)].reduce((s, n) => s + half(half(n) * (1 + LAW.vat)), 0)
  const total = cent(tax + services + registry + amount(f.alla))
  const cash = cent(price - Math.min(price, amount(f.daneio)) + total)
  return { total, share: price > 0 ? total / price * 100 : 0, cash, exemption: isVat ? 0 : exemption }
}

function oracleAnnuity(p: number, ratePct: number, months: number) {
  if (ratePct === 0) return p / months
  const r = ratePct / 100 / 12
  return p * r / (1 - Math.pow(1 + r, -months))
}

// ═══════════════════════════════════════════════════════════════════════════
// Η ΜΗΧΑΝΗ, ΑΠΟ ΤΑ ΠΕΔΙΑ ΤΗΣ ΔΙΕΥΘΥΝΣΗΣ
// ═══════════════════════════════════════════════════════════════════════════
const fields = <S extends Record<string, string>>(spec: S, q: Readonly<Record<string, string>>) => ({ ...spec, ...q }) as Record<keyof S, string>

/** Τα ποσά της μηχανής για ένα παράδειγμα: τα μεγάλα νούμερα και τα πεδία του `expect`. */
function engine(c: GoldenCase): { hero: number[]; got: Record<string, number | null> } {
  const q = c.query
  switch (c.tool) {
    case 'rent': {
      const r = rentTaxFigures(amount(q.enoikio), amount(q.mines), Number(q.etos), q.trapeza !== '0')
      const o = oracleRent(amount(q.enoikio), amount(q.mines), Number(q.etos))
      ok(`${c.id}: μαντείο φόρου == μηχανή`, same(r.tax, o.tax), `${r.tax} ≠ ${o.tax}`)
      ok(`${c.id}: μαντείο καθαρών == μηχανή`, same(r.net, o.net), `${r.net} ≠ ${o.net}`)
      return { hero: [r.tax, r.net], got: { ...r } }
    }
    case 'enfia': {
      const v = fields(ENFIA_SPEC, q)
      const r = enfiaPublicEstimate(enfiaInputs(v)!)!
      const o = oracleEnfia(amount(v.tm), amount(v.zoni), v.orofos, v.palaiotita, amount(v.pososto) || 100, amount(v.voith), amount(v.axia))
      for (const k of ['basic', 'auxiliary', 'extra', 'supplementary', 'reductionAmount', 'annual'] as const)
        ok(`${c.id}: μαντείο ΕΝΦΙΑ ${k} == μηχανή`, same(r[k], o[k]), `${r[k]} ≠ ${o[k]}`)
      return { hero: [r.annual], got: { ...r } }
    }
    case 'svl': {
      const v = fields(SVL_SPEC, q)
      const r = compareShortVsLong(shortVsLongInput(v))
      const o = oracleSvl(v)
      ok(`${c.id}: μαντείο καθαρών βραχυχρόνιας == μηχανή`, same(r.short.net, o.shortNet), `${r.short.net} ≠ ${o.shortNet}`)
      ok(`${c.id}: μαντείο τέλους == μηχανή`, same(r.short.levy, o.levy), `${r.short.levy} ≠ ${o.levy}`)
      ok(`${c.id}: μαντείο καθαρών μακροχρόνιας == μηχανή`, same(r.long.net, o.longNet))
      // ΟΙ ΝΥΧΤΕΣ ΕΙΝΑΙ ΑΚΕΡΑΙΕΣ ΚΑΙ ΤΟ ΑΚΑΘΑΡΙΣΤΟ ΕΙΝΑΙ ΝΥΧΤΕΣ × ΤΙΜΗ: ο
      // αναγνώστης που πολλαπλασιάζει τα δύο νούμερα της οθόνης βγάζει το τρίτο.
      ok(`${c.id}: ακέραιες νύχτες`, Number.isInteger(r.short.nights))
      ok(`${c.id}: ακαθάριστο = νύχτες × τιμή`, same(r.short.gross, r.short.nights * amount(v.timi)), `${r.short.gross} ≠ ${r.short.nights} × ${v.timi}`)
      return {
        hero: [Math.abs(headlineGap(r.long.net, r.short.net))],
        got: { longNet: r.long.net, shortNet: r.short.net, shortGross: r.short.gross, nights: r.short.nights, levy: r.short.levy, breakEvenNights: r.breakEvenNights },
      }
    }
    case 'yield': {
      const v = fields(YIELD_SPEC, q)
      if ('tax2025' in c.expect) {
        const r = propertyYield(yieldInput(v, 2025))
        ok(`${c.id}: μαντείο 2025 == μηχανή`, same(r.tax, oracleYield(v, 2025).tax))
        return { hero: [], got: { tax2025: r.tax } }
      }
      const r = propertyYield(yieldInput(v, 2026))
      const o = oracleYield(v, 2026)
      ok(`${c.id}: μαντείο φόρου == μηχανή`, same(r.tax, o.tax), `${r.tax} ≠ ${o.tax}`)
      ok(`${c.id}: μαντείο καθαρών == μηχανή`, same(r.net, o.net), `${r.net} ≠ ${o.net}`)
      return { hero: [(r.netYield ?? 0) * 100, (r.grossYield ?? 0) * 100], got: { ...r } }
    }
    case 'purchase': {
      const v = fields(BUY_SPEC, q)
      const r = purchaseCosts(purchaseInputOf(v))
      const o = oracleBuy(v)
      ok(`${c.id}: μαντείο συνόλου == μηχανή`, same(r.total, o.total), `${r.total} ≠ ${o.total}`)
      ok(`${c.id}: μαντείο μετρητών == μηχανή`, same(r.cashNeeded, o.cash), `${r.cashNeeded} ≠ ${o.cash}`)
      ok(`${c.id}: η ανάλυση αθροίζει στο σύνολο`, same(r.lines.reduce((s, l) => s + l.amount, 0), r.total))
      return { hero: [r.total, r.costShare * 100, r.cashNeeded], got: { total: r.total, cashNeeded: r.cashNeeded, exemption: r.exemption } }
    }
    case 'mortgage': {
      if (c.id === 'mort-one-month') return { hero: [], got: { oneMonth: mortgagePlan(100_000, 6, 1 / 12).monthly } }
      if (c.id.startsWith('mort-capacity')) {
        const first = c.id.endsWith('first')
        const r = borrowingCapacity({ incomeMonthly: 2000, firstTimeBuyer: first, existingMonthlyDebt: first ? 0 : 200, desiredAmount: 150_000, ratePct: 4, years: 30 })
        const pay = 2000 * (first ? LAW.dstiFirst : LAW.dstiOther) - (first ? 0 : 200)
        ok(`${c.id}: μαντείο ταβανιού == μηχανή`, Math.round(pay / oracleAnnuity(1, 4, 360)) === r.maxLoan)
        return { hero: [], got: { maxMonthly: r.maxMonthly, maxLoan: r.maxLoan, requestedMonthly: r.requestedMonthly } }
      }
      if (c.id === 'mort-spiti-mou-3') return { hero: [], got: {
        loan200k: spitiMou3MaxLoan(200_000), loan300k: spitiMou3MaxLoan(300_000), loanOver: spitiMou3MaxLoan(300_001),
        loanFloor: spitiMou3MaxLoan(255_555), incomeMarried2: spitiMou3IncomeLimit('married', 2),
        incomeSingleParent3: spitiMou3IncomeLimit('single_parent', 3), sqm6: spitiMou3MaxSqm(6),
      } }
      const i = mortgageInputs(fields(MORT_SPEC, q))
      const p = mortgagePlan(i.loan, i.rate ?? 0, i.years)
      ok(`${c.id}: μαντείο δόσης == μηχανή`, same(p.monthly, oracleAnnuity(i.loan, i.rate ?? 0, i.years * 12)))
      return { hero: [p.monthly], got: { monthly: p.monthly, totalInterest: p.totalInterest } }
    }
    case 'adjust': {
      const v = { enoikio: '800', misthosi: 'katoikia', yfistameni: 'nai', vasi: 'pososto', pososto: '3', dtk: '', meros: 'olo', apo: '', eti: '3', ...q }
      const cpi = v.vasi === 'dtk'
      const plan = adjustPlan({
        rent: amount(v.enoikio), lease: v.misthosi === 'epaggelmatiki' ? 'commercial' : 'residential', basis: cpi ? 'cpi' : 'percent',
        pct: amount(cpi ? v.dtk : v.pososto), share75: v.meros === '75', startYm: v.apo, years: amount(v.eti), existingLease: v.yfistameni !== 'oxi',
      })
      return { hero: c.hero.length ? [plan.rows[0].to, plan.rows[0].increase] : [], got: { first: plan.rows[0].to, final: plan.final } }
    }
    case 'reno': {
      const v = fields(RENO_SPEC, q)
      const { r, anyTax, services } = renoFromFields(v)
      return {
        // Χωρίς υπηρεσίες η κάρτα δεν δείχνει ποσό: ζητά το ποσό των υπηρεσιών.
        hero: services > 0 ? [anyTax ? r.applied ?? 0 : r.total, r.perYear, Math.min(r.eligible, 16_000)] : [],
        got: { total: r.total, perYear: r.perYear, applied: r.applied ?? null, last: r.shares[4] },
      }
    }
    case 'e2': {
      const v = fields(E2_SPEC, q)
      const year = Number(v.etos), a = Number(v.apo) || 1, b = Number(v.eos) || 12
      const last = new Date(Date.UTC(year, b, 0)).getUTCDate()
      const g = e2Guide({
        year, propType: v.typos, use: v.xrisi as 'lease', leaseCategory: v.misthosi === 'commercial' ? 'commercial' : 'residential',
        monthly: amount(v.enoikio), from: `${year}-${String(a).padStart(2, '0')}-01`, to: `${year}-${String(b).padStart(2, '0')}-${last}`,
        ownershipPct: Math.min(100, amount(v.pososto) || 100),
      })
      const months = v.xrisi === 'lease' ? b - a + 1 : 0
      ok(`${c.id}: μαντείο ακαθάριστου == μηχανή`, same(g.gross, amount(v.enoikio) * months * (Math.min(100, amount(v.pososto) || 100) / 100)))
      return { hero: [g.gross, g.months], got: { gross: g.gross, months: g.months, code: g.e1.lines[0] ? Number(g.e1.lines[0].code) : null } }
    }
  }
}

// ═══ ΚΑΘΕ ΠΑΡΑΔΕΙΓΜΑ ═══════════════════════════════════════════════════════
const perTool = new Map<GoldenTool, number>()
for (const c of GOLDEN_CASES) {
  perTool.set(c.tool, (perTool.get(c.tool) ?? 0) + 1)
  ok(`${c.id}: γράφει πηγή και πράξεις`, c.source.length > 20 && c.hand.length > 10)
  const { hero, got } = engine(c)
  ok(`${c.id}: ίδιο πλήθος μεγάλων νούμερων`, hero.length === c.hero.length, `${hero.length} ≠ ${c.hero.length}`)
  c.hero.forEach((h, i) => ok(`${c.id}: μεγάλο νούμερο ${i + 1} = ${h}`, same(hero[i], h), `μηχανή ${hero[i]}`))
  for (const [k, want] of Object.entries(c.expect))
    ok(`${c.id}: ${k} = ${want}`, k === 'marginal' ? got[k] === want : same(got[k], want), `μηχανή ${got[k]}`)
}

// Τουλάχιστον έξι ανά υπολογιστή και κάθε υπολογιστής με σελίδα.
for (const t of Object.keys(GOLDEN_PATHS) as GoldenTool[])
  ok(`${t}: τουλάχιστον έξι παραδείγματα`, (perTool.get(t) ?? 0) >= 6, String(perTool.get(t) ?? 0))
ok('μοναδικά ονόματα παραδειγμάτων', new Set(GOLDEN_CASES.map(c => c.id)).size === GOLDEN_CASES.length)

// ═══ Η ΑΝΑΛΥΣΗ ΚΛΕΙΝΕΙ ΣΤΟ ΛΕΠΤΟ, ΣΕ ΚΑΘΕ ΠΟΣΟ ═════════════════════════════
// Τα ποσά της ανάλυσης είναι στο λεπτό και το τελικό είναι η αφαίρεσή τους.
// Με φόρο ακατέργαστο (748,125) η οθόνη έγραφε 5.250,00 − 748,13 = 4.501,88:
// ένα λεπτό που ο αναγνώστης δεν μπορεί να ξαναβγάλει.
{
  let rentBad = 0, yieldBad = 0, svlBad = 0
  for (let m = 100; m <= 3000; m += 7.5) for (let n = 1; n <= 12; n++) {
    const r = rentTaxFigures(m, n, 2026, true)
    if (cent(cent(r.gross) - cent(r.tax)) !== r.net || cent(r.tax) !== r.tax) rentBad++
    const y = propertyYield({ value: 150_000, monthlyRent: m, monthsRented: n, enfia: 180.28, expenses: 500, otherRentalIncome: 3333, year: 2026, viaBank: true })
    if (cent(cent(y.gross) - cent(y.tax) - y.enfia - y.expenses) !== cent(y.net)) yieldBad++
  }
  for (let p = 0; p <= 100; p += 0.5) {
    const s = compareShortVsLong(shortVsLongInput({ ...SVL_SPEC, plirotita: String(p).replace('.', ',') })).short
    if (cent(s.gross - s.tax - s.platformFee - s.running - s.municipalTax) !== s.net || !Number.isInteger(s.nights)) svlBad++
  }
  ok('φόρος ενοικίων: η ανάλυση κλείνει στο λεπτό (4.680 συνδυασμοί)', rentBad === 0, `${rentBad} δεν κλείνουν`)
  ok('καθαρή απόδοση: η ανάλυση κλείνει στο λεπτό (4.680 συνδυασμοί)', yieldBad === 0, `${yieldBad} δεν κλείνουν`)
  ok('βραχυχρόνια: ακέραιες νύχτες και καθαρά που κλείνουν (201 πληρότητες)', svlBad === 0, `${svlBad} όχι`)
}

// ═══ ΤΙΜΟΛΟΓΙΑ ΡΕΥΜΑΤΟΣ: ΚΑΘΕ ΑΠΛΟ ΤΙΜΟΛΟΓΙΟ ΤΟΥ ΚΑΤΑΛΟΓΟΥ ═══════════════
// Ο κατάλογος αλλάζει κάθε μήνα, οπότε το παράδειγμα είναι ο ΤΥΠΟΣ και όχι
// ένα ποσό: (πάγιο + kWh × τιμή + kWh × ΕΤΜΕΑΡ) × (1 + ΦΠΑ), στο λεπτό, για
// κάθε τιμολόγιο χωρίς νυχτερινή, κλίμακα ή πακέτο, σε έξι καταναλώσεις.
{
  let checked = 0, bad = 0
  for (const kwh of [0, 50, 150, 300, 600, 1200]) {
    const r = comparePower({ kwh, period: 'month', nightPct: 0, ebill: false, colour: 'ola' }, new Date('2026-12-10T12:00:00Z'))
    for (const row of r.rows) {
      const t = row.t
      if (row.monthly === null || t.type === 'fixed_monthly' || t.kwh_day == null || t.kwh_tier2 || t.fixed_tier2 != null) continue
      const vat = (t.vat ?? 6) / 100
      const want = cent((t.fixed + kwh * t.kwh_day + kwh * LAW.etmear) * (1 + vat))
      checked++
      if (!same(row.monthly, want)) { bad++; if (bad < 4) console.log(`    ${t.id} ${kwh}kWh: ${row.monthly} ≠ ${want}`) }
      if (row.annual !== null && !same(row.annual, cent(row.monthly * 12))) bad++
    }
    // Η σειρά: φθηνότερο πρώτο, μόνο όσα έχουν θέση.
    const ranked = r.rows.filter(x => x.rank !== null)
    ok(`ρεύμα ${kwh} kWh: η σειρά είναι αύξουσα`, ranked.every((x, i) => i === 0 || (x.monthly ?? 0) >= (ranked[i - 1].monthly ?? 0)))
  }
  ok('ρεύμα: ΦΠΑ καταλόγου 6% (Παράρτημα ΙΙΙ ν. 2859/2000)', LAW.powerVat === 0.06)
  ok(`ρεύμα: ο τύπος βγάζει κάθε απλό τιμολόγιο στο λεπτό (${checked} έλεγχοι)`, bad === 0 && checked >= 6, `${bad} διαφορές`)
}

console.log(`\nΧρυσά παραδείγματα υπολογιστών: ${passed} ✓ · ${failed} ✗ · ${GOLDEN_CASES.length} παραδείγματα`)
if (failed > 0) process.exit(1)
