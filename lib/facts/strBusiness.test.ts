// npx tsx lib/facts/strBusiness.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΡΙΑ ΒΡΑΧΥΧΡΟΝΙΑ: ΚΑΜΙΑ ΟΘΟΝΗ ΜΕ ΚΛΙΜΑΚΑ ΕΝΟΙΚΙΩΝ (27/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Άρθρο 39Α ΚΦΕ όπως διαμορφώθηκε με το άρθρο 27 ν. 5073/2023 (ΦΕΚ Α΄
// 204/11.12.2023, σελ. 6360): με τρία ή περισσότερα βραχυχρόνια ακίνητα, ή όταν
// εκμισθώνει νομικό πρόσωπο, το εισόδημα είναι επιχειρηματικό. Η κλίμακα του
// άρθρου 40 και η έκπτωση 5% δεν ισχύουν. Δεν μαντεύουμε τον φόρο: τον αφήνουμε
// έξω και το λέμε. Τα μακροχρόνια του ίδιου ανθρώπου μένουν στην κλίμακα.
// ═══════════════════════════════════════════════════════════════════════════
import { propertyRentTax } from './rentTax'
import type { TaxpayerPropInput } from '../accounting/taxpayerIncome'
import type { TaxIncomeRow } from './taxIncome'
import { rentalIncomeTax } from '../billing/greekTax'
import { PRESUMPTIVE_DEDUCTION_RATE } from '../billing/presumptive'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }
const near = (a: number, b: number, tol = 0.011) => Math.abs(a - b) <= tol

const YEAR = 2026, TODAY = '2026-12-27'
const short = (id: string, more: Partial<TaxpayerPropInput> = {}) => ({ id, rental_mode: 'short_term', status_detail: null, client_id: null, ownership: 100, ...more }) as TaxpayerPropInput
const long = (id: string) => ({ id, rental_mode: 'long_term', status_detail: null, client_id: null, ownership: 100 }) as TaxpayerPropInput
const stays = (total: number, year = YEAR): TaxIncomeRow => ({ rents: [], stays: [{ check_in: `${year}-07-01`, check_out: `${year}-07-11`, nights: 10, total, gross_guest_paid: total }] as never })
const lease = (m: number): TaxIncomeRow => ({ rents: [], stays: [], leaseMonthly: m })
const tax = (props: TaxpayerPropInput[], rows: Record<string, TaxIncomeRow>, id: string, o: { year?: number; today?: string; owners?: ReadonlySet<string>; individual?: boolean } = {}) =>
  propertyRentTax({ props, propertyId: id, ownerClientIds: o.owners ?? null, income: new Map(Object.entries(rows)), year: o.year ?? YEAR, today: o.today ?? TODAY, individual: o.individual })
const scale = (gross: number) => rentalIncomeTax(gross * (1 - PRESUMPTIVE_DEDUCTION_RATE))

// ── 2 ΒΡΑΧΥΧΡΟΝΙΑ: ΟΠΩΣ ΣΗΜΕΡΑ ─────────────────────────────────────────────
{
  const props = [short('A'), short('B')], rows = { A: stays(6000), B: stays(6000) }
  const a = tax(props, rows, 'A')
  ok('δύο: ο φόρος στο σύνολο, μοιρασμένος', a.strBusiness === false && near(a.tax, scale(12000) / 2) && a.consolidated.count === 2)
}

// ── 3 ΒΡΑΧΥΧΡΟΝΙΑ ──────────────────────────────────────────────────────────
{
  const props = [short('A'), short('B'), short('C')], rows = { A: stays(6000), B: stays(6000), C: stays(6000) }
  for (const id of ['A', 'B', 'C']) {
    const r = tax(props, rows, id)
    ok(`τρία, ${id}: κανένας φόρος ενοικίων και το λέει`, r.strBusiness === true && r.tax === 0 && r.consolidated.totalTax === 0)
    ok(`τρία, ${id}: τα έσοδα μένουν`, r.income.annual === 6000)
  }
  // Το πλήθος μετρά τα δηλωμένα, όχι όσα είχαν ήδη έσοδα.
  ok('τρία, ένα χωρίς διαμονές: μετρά κι αυτό', tax(props, { A: stays(6000), B: stays(6000) }, 'A').strBusiness)
  // Παλιά γραφή της κατάστασης (`seasonal` χωρίς rental_mode), ίδια μέτρηση.
  const old = { ...short('C'), rental_mode: null, status_detail: 'seasonal' } as TaxpayerPropInput
  ok('τρία, το ένα με παλιά γραφή «seasonal»', tax([short('A'), short('B'), old], rows, 'A').strBusiness)
  ok('χρήση 2023: ο κανόνας δεν ίσχυε', tax(props, { A: stays(6000, 2023), B: {}, C: {} }, 'A', { year: 2023, today: '2023-12-31' }).strBusiness === false)
}

// ── 3 ΒΡΑΧΥΧΡΟΝΙΑ ΚΑΙ 1 ΜΑΚΡΟΧΡΟΝΙΟ ────────────────────────────────────────
{
  const props = [short('A'), short('B'), short('C'), long('L')]
  const rows = { A: stays(6000), B: stays(6000), C: stays(6000), L: lease(650) }
  const l = tax(props, rows, 'L')
  ok('το μακροχρόνιο: φόρος μόνο στα δικά του 7.800€', l.strBusiness === false && near(l.tax, scale(7800)) && l.consolidated.count === 1)
  const a = tax(props, rows, 'A')
  ok('το βραχυχρόνιο: κανένας φόρος', a.strBusiness && a.tax === 0)
}

// ── ΤΟ ΙΔΙΟ ΑΚΙΝΗΤΟ ΜΕ ΔΥΟ ΕΙΔΗ ΕΣΟΔΩΝ ─────────────────────────────────────
{
  const props = [short('A'), short('B'), short('C')]
  const months = [1, 2, 3, 4].map(m => ({ amount: 500, paid: true, period_year: YEAR, period_month: m, due_date: `${YEAR}-0${m}-05`, paid_date: `${YEAR}-0${m}-05` }))
  const rows = { A: { ...stays(6000), rents: months }, B: stays(6000), C: stays(6000) }
  const a = tax(props, rows, 'A')
  ok('τα τέσσερα μισθώματα μένουν στην κλίμακα', a.strBusiness && near(a.tax, scale(2000)) && a.longTermIncome === 2000)
}

// ── ΕΤΑΙΡΕΙΑ ΚΑΙ ΙΔΙΟΚΤΗΤΕΣ-ΠΕΛΑΤΕΣ ────────────────────────────────────────
{
  ok('εταιρεία με ένα βραχυχρόνιο', tax([short('A')], { A: stays(6000) }, 'A', { individual: false, owners: new Set() }).strBusiness)
  const owners = new Set(['o1', 'o2'])
  const props = [short('A', { client_id: 'o1' }), short('B', { client_id: 'o1' }), short('C', { client_id: 'o2' })]
  const rows = { A: stays(6000), B: stays(6000), C: stays(6000) }
  ok('τρία σε δύο ιδιοκτήτες: μετρά ο καθένας χωριστά', !tax(props, rows, 'A', { owners }).strBusiness && !tax(props, rows, 'C', { owners }).strBusiness)
  ok('διαχειρίστρια εταιρεία: ο ιδιοκτήτης δεν γίνεται εταιρεία', !tax(props, rows, 'C', { owners, individual: false }).strBusiness)
}

// ── ΕΠΑΓΓΕΛΜΑΤΙΑΣ ΧΩΡΙΣ ΚΑΡΤΕΛΕΣ «ΙΔΙΟΚΤΗΤΗΣ» (30/12/2026) ─────────────────
{
  const none = new Set<string>(), rows = { A: stays(1000), B: stays(1000), C: stays(1000), L: lease(650), M: lease(650) }
  const three = [short('A'), short('B'), short('C')]
  ok('τρία του κατόχου: κανένας φόρος ενοικίων', three.every(p => { const r = tax(three, rows, p.id, { owners: none }); return r.strBusiness && r.tax === 0 }))
  ok('δύο του κατόχου: μένει η κλίμακα', !tax(three.slice(0, 2), rows, 'A', { owners: none }).strBusiness)
  // Σύνδεση που δεν ξέρουμε πού δείχνει (π.χ. η λίστα δεν διαβάστηκε): δεν ενώνεται.
  const linked = [short('A', { client_id: 'x' }), short('B', { client_id: 'y' }), short('C', { client_id: 'z' })]
  ok('τρία με σύνδεση, άγνωστοι ιδιοκτήτες: καμία ένωση', linked.every(p => !tax(linked, rows, p.id, { owners: none }).strBusiness))
  ok('τα συνδεδεμένα δεν μετρούν στα ασύνδετα', !tax([short('A'), short('B'), linked[2]], rows, 'A', { owners: none }).strBusiness)
  // ΜΟΝΟ ΤΟ ΠΛΗΘΟΣ: τα μακροχρόνια δεν ανεβάζουν κλιμάκιο το ένα του άλλου.
  ok('τα μακροχρόνια μένουν χωριστά στην κλίμακα', tax([long('L'), long('M')], rows, 'L', { owners: none }).consolidated.count === 1)
}

console.log(failed ? `✗ ${failed} απέτυχαν, ${passed} πέρασαν` : `✓ ${passed}`)
if (failed) process.exit(1)
