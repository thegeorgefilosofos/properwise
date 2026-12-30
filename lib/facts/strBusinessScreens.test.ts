// npx tsx lib/facts/strBusinessScreens.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΡΙΑ ΒΡΑΧΥΧΡΟΝΙΑ, ΟΘΟΝΗ ΜΕ ΟΘΟΝΗ (27/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο κανόνας ζει σε μία συνάρτηση (`isStrBusinessIncome`) και το πλήθος σε μία
// (`shortTermCountOf`). Εδώ ελέγχεται ό,τι δείχνει κάθε επιφάνεια: Αποδόσεις,
// Λογιστική, αρχική, οδηγός ακινήτου, πύλη λογιστή, Νόα, τέλος ανά νύχτα. Και ο
// κώδικας των οθονών που δεν αποδίδονται χωρίς βάση.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { taxpayerRentSources, type TaxpayerPropInput } from '../accounting/taxpayerIncome'
import { shortTermCountOf } from '../accounting/taxpayer'
import { incomeStatement } from '../accounting/statement'
import { consolidateRentTax } from '../billing/consolidate'
import { rentalIncomeTax, climateLevyRates, isHighSeasonMonth } from '../billing/greekTax'
import { ownerFour, ownerFourText } from '../home/ownerFour'
import { firstTaxOf } from '../onboarding/firstTax'
import { indicativeTax, propertyLines, taxNote, type PortalProperty } from '../../app/accountant/statement'
import { runTool } from '../assistant/tools'
import { STR_BUSINESS_LABELS } from './strBusiness'
import { STR_BUSINESS_EN } from '../i18n/en/app/strBusiness'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }
const near = (a: number, b: number) => Math.abs(a - b) <= 0.011
const Y = 2026, TODAY = '2026-12-27'
const P = (id: string, mode: string | null) => ({ id, name: id, rental_mode: mode, status_detail: mode ? null : 'vacant', client_id: null, ownership: 100, target_rent: null }) as TaxpayerPropInput & { name: string; target_rent: null }
const stay = (id: string, total: number) => ({ property_id: id, check_in: `${Y}-07-01`, check_out: `${Y}-07-11`, nights: 10, total, gross_guest_paid: total, amount_basis: 'gross' })
const src = (f: string) => readFileSync(f, 'utf8')

async function main() {
  // ── ΑΠΟΔΟΣΕΙΣ: το σενάριο αλλάζει το πλήθος ───────────────────────────────
  {
    const props = [P('A', 'long_term'), P('B', 'short_term'), P('C', 'short_term')]
    const run = (shortTerm: boolean, scenario: boolean, ps = props) => taxpayerRentSources({ props: ps, current: { id: 'A', annualRent: 9000, shortTerm }, scenario, ownerClientIds: null, income: new Map(), year: Y, today: TODAY })
    ok('Αποδόσεις: τρίτο βραχυχρόνιο ως σενάριο, κανένας φόρος ενοικίων', run(true, true)[0].strBusiness === true && consolidateRentTax(run(true, true)).totalTax === 0)
    ok('Αποδόσεις: το ίδιο ως μακροχρόνιο, κανονικός φόρος', !run(false, false)[0].strBusiness && consolidateRentTax(run(false, false)).totalTax > 0)
    const three = [P('A', 'short_term'), P('B', 'short_term'), P('C', 'short_term')]
    ok('Αποδόσεις: ένα από τα τρία ως μακροχρόνιο, τα δύο ξαναμπαίνουν στην κλίμακα', !run(false, true, three).some(s => s.strBusiness))
    ok('μία μέτρηση: δύο και το παλιό «seasonal»', shortTermCountOf([props[1], props[2], { id: 'D', rental_mode: null, status_detail: 'seasonal' }], 'B', null) === 3)
  }
  // ── ΛΟΓΙΣΤΙΚΗ, ΑΝΑΦΟΡΕΣ, EXCEL: οι γραμμές της Κατάστασης ─────────────────
  {
    const st = incomeStatement({ regime: 'individual_shortterm', grossIncome: 12000, strBusiness: true, overrideIncomeTax: 0, enfia: 300, otherCashExpenses: 1000, loanPrincipal: 2000 })
    const keys = st.lines.map(l => l.key)
    ok('Λογιστική: καμία γραμμή κλίμακας', !['presumptive', 'taxable', 'incomeTax', 'netProfit'].some(k => keys.includes(k)) && st.incomeTax === 0 && st.strBusiness === true)
    ok('Λογιστική: κάθε καθαρό γράφει «πριν από τον φόρο εισοδήματος»', st.lines.filter(l => l.kind === 'result').length === 2 && st.lines.filter(l => l.kind === 'result').every(l => l.label.includes('πριν από τον φόρο εισοδήματος')))
    ok('Λογιστική: το ταμείο χωρίς φόρο', st.netCash === 8700)
    const mixed = incomeStatement({ regime: 'individual_shortterm', grossIncome: 12000, strBusiness: true, overrideIncomeTax: 285 })
    ok('Λογιστική: με μακροχρόνια μισθώματα, μόνο ο δικός τους φόρος', mixed.lines.some(l => l.key === 'longTax' && l.amount === 285) && mixed.netCash === 11715)
    const same = incomeStatement({ regime: 'individual_shortterm', grossIncome: 12000 })
    ok('Λογιστική: με δύο, όπως πριν', near(same.incomeTax, rentalIncomeTax(11400)) && same.lines.some(l => l.key === 'incomeTax') && same.strBusiness === undefined)
  }
  // ── ΑΡΧΙΚΗ ────────────────────────────────────────────────────────────────
  {
    const base = { year: Y, today: TODAY, let: true, shortTerm: true, enfia: { annual: 0, instalments: [] }, rentTax: 0, received: 6000, expected: 0 }
    const f = { year: Y, fe: (n: number) => `${n}€`, date: (d: string) => d }
    const t = ownerFourText(ownerFour({ ...base, strBusiness: true }), f).tax
    ok('αρχική: «Χωρίς ποσό» και το γιατί, όχι 0€', t.value === 'Χωρίς ποσό' && t.note === STR_BUSINESS_LABELS.short && !/0€/.test(t.value) && !/ενοικίων/.test(t.title))
    const en = ownerFourText(ownerFour({ ...base, strBusiness: true }), f, 'en').tax
    ok('αρχική στα αγγλικά: τα ίδια λόγια με το λεξικό', en.value === 'No amount' && en.note === STR_BUSINESS_EN.short && en.title === STR_BUSINESS_EN.tax(Y))
  }
  // ── ΟΔΗΓΟΣ ΝΕΟΥ ΑΚΙΝΗΤΟΥ ──────────────────────────────────────────────────
  {
    const draft = { ...P('N', 'short_term'), target_rent: 800 } as never
    ok('οδηγός: τρίτο βραχυχρόνιο', firstTaxOf(draft, TODAY, [P('A', 'short_term'), P('B', 'short_term')]).strBusiness)
    ok('οδηγός: δεύτερο βραχυχρόνιο, όπως πριν', !firstTaxOf(draft, TODAY, [P('A', 'short_term')]).strBusiness)
    ok('οδηγός: τρία ακίνητα αλλά ένα βραχυχρόνιο', !firstTaxOf(draft, TODAY, [P('A', 'long_term'), P('B', null)]).strBusiness)
  }
  // ── ΠΥΛΗ ΛΟΓΙΣΤΗ ──────────────────────────────────────────────────────────
  {
    const pp = (name: string, over: Partial<PortalProperty>): PortalProperty => ({ name, atak: null, address: null, prop_type: null, ownership: 100, rent_collected: 0, rent_months: 0, rent_monthly: null, expenses: [], stays: [], ...over })
    const s = (n: string) => pp(n, { stays: [stay(n, 6000)] as never })
    const l = pp('L', { rent_due: 7800, rent_collected: 7800, rent_months: 12 })
    const all = indicativeTax(propertyLines([s('A'), s('B'), s('C')], Y), Y)
    ok('πύλη: τρία βραχυχρόνια, κανένας φόρος και εξήγηση', all.strBusiness && all.tax === 0 && taxNote(all, Y, false).text === STR_BUSINESS_LABELS.note())
    const four = indicativeTax(propertyLines([s('A'), s('B'), s('C'), l], Y), Y)
    ok('πύλη: και ένα μακροχρόνιο, φόρος μόνο σε αυτό', near(four.tax, rentalIncomeTax(7800 * 0.95)))
    const two = indicativeTax(propertyLines([s('A'), s('B')], Y), Y)
    ok('πύλη: δύο, όπως πριν', !two.strBusiness && near(two.tax, rentalIncomeTax(12000 * 0.95)))
  }
  // ── ΝΟΑ, ΤΟ ΕΡΓΑΛΕΙΟ ΤΟΥ ΦΟΡΟΥ, με ψεύτικη βάση ───────────────────────────
  {
    const db = (tables: Record<string, unknown[]>) => ({ from: (t: string) => {
      let one = false
      const q: unknown = new Proxy({}, { get: (_x, k) => {
        if (k === 'then') return (res: (v: unknown) => void) => res({ data: one ? tables[t]?.[0] ?? null : tables[t] ?? [], error: null, count: 0 })
        return () => { if (k === 'maybeSingle' || k === 'single') one = true; return q }
      } })
      return q
    } }) as never
    const ask = async (modes: string[]) => {
      const ids = modes.map((_, i) => `P${i}`)
      return (await runTool('get_rent_tax', { year: Y }, { db: db({
        billing_profiles: [{ profile_type: 'individual' }],
        user_properties: ids.map((id, i) => P(id, modes[i])),
        tenants: ids.filter((_, i) => modes[i] === 'long_term').map(id => ({ property_id: id, monthly_rent: 650, e_payment: true, status: 'active' })),
        client_stays: ids.filter((_, i) => modes[i] === 'short_term').map(id => stay(id, 6000)),
      }), userId: 'u', propertyId: 'P0', today: TODAY } as never)).text
    }
    const three = await ask(['short_term', 'short_term', 'short_term'])
    ok('Νόα: τρία βραχυχρόνια, το γιατί και κανένα ποσό φόρου', three.includes(STR_BUSINESS_LABELS.before) && !/€/.test(three))
    const four = await ask(['short_term', 'short_term', 'short_term', 'long_term'])
    ok('Νόα: και ένα μακροχρόνιο, φόρος 1.111,50€ μόνο σε αυτό', four.includes('1.111,50€') && four.includes(STR_BUSINESS_LABELS.before))
    const two = await ask(['short_term', 'short_term'])
    ok('Νόα: δύο, όπως πριν', two.includes('1.710,00€') && !two.includes(STR_BUSINESS_LABELS.before))
  }
  // ── ΤΕΛΟΣ ΑΝΘΕΚΤΙΚΟΤΗΤΑΣ ΑΝΑ ΝΥΧΤΑ ────────────────────────────────────────
  ok('2024: 1,50€ και 0,50€, μονοκατοικία άνω των 80 τ.μ. 10€ και 4€',
    JSON.stringify([climateLevyRates(60, false, 2024), climateLevyRates(120, true, 2024)]) === '[{"high":1.5,"low":0.5},{"high":10,"low":4}]')
  ok('2024: ο Μάρτιος υψηλή περίοδος, από το 2025 όχι', isHighSeasonMonth(2, 2024) && !isHighSeasonMonth(2, 2025) && !isHighSeasonMonth(2))

  // ── ΚΑΜΙΑ ΟΘΟΝΗ ΜΕ ΔΙΚΗ ΤΗΣ ΜΕΤΡΗΣΗ Ή ΧΩΡΙΣ ΤΗΝ ΕΞΗΓΗΣΗ ─────────────────
  const D = 'app/dashboard/components/'
  ok('κανένα ερώτημα πλήθους με σκέτο rental_mode', !/countShortTerm/.test(src('lib/data/properties.ts')) && !/=== ?'rent_short'\)\.length/.test(src(D + 'accounting/useAccounting.ts')))
  for (const f of ['OverviewTab.tsx', 'TabPricing.tsx', 'TabRentROI.tsx', 'TabComparison.tsx', 'TabAccounting.tsx', 'TabTenantCare.tsx', 'BillsBudget.tsx', 'AddPropertyWizard.tsx'])
    ok(`${f}: δείχνει την εξήγηση από το lib/facts/strBusiness`, /STR_BUSINESS_LABELS/.test(src(D + f)) && /(SB\.(note|why)|STR_BUSINESS_LABELS\)?\.note)\(/.test(src(D + f)))
  for (const f of ['statement.ts', 'roi/report.ts', 'accountingReport.ts', 'accountantExport.ts', 'assistant/useAssistant.ts'])
    ok(`${f}: το αρχείο γράφει κι αυτό το γιατί`, /strBusinessNote|STR_BUSINESS_LABELS\.note/.test(src(D + f)))
  for (const s of [STR_BUSINESS_LABELS.note(), STR_BUSINESS_LABELS.note({ company: true, longTax: true }), STR_BUSINESS_LABELS.short, STR_BUSINESS_LABELS.mixed])
    ok(`κείμενο: κανένα κόμμα πριν από «και», καμία παύλα: ${s.slice(0, 30)}`, !/, κα?ι /.test(s) && !/[–—]/.test(s))

  console.log(failed ? `✗ ${failed} απέτυχαν, ${passed} πέρασαν` : `✓ ${passed}`)
  if (failed) process.exit(1)
}
void main()
