// Τεστ για την έκπτωση φόρου ανακαίνισης (lib/accounting/renovation39b.ts).
// Ο κανόνας του ν.5073/2023 και της ΚΥΑ Α.1153/2025: μείωση ίση με τη δαπάνη,
// έως 16.000€ συνολικά, ισόποσα σε πέντε έτη. ΟΧΙ 40% με μέγιστο 6.400€.
import {
  renovationCredit, renovationYearReduction, RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_FROM, RENO_39B_TO,
} from './renovation39b'
import { REGULATORY_UPDATES_2026 } from './updates2026'
import { YIELD_LEVERS } from '@/lib/market/greekMarket'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

// ── Οι σταθερές ────────────────────────────────────────────────────────────
ok('όριο 16.000', RENO_39B_CAP === 16000)
ok('πέντε έτη', RENO_39B_YEARS === 5)
ok('3.200 τον χρόνο', RENO_39B_PER_YEAR === 3200)
ok('παράθυρο 01/01/2024 έως 31/12/2027 (άρθρο 18 ν. 5355/2026)', RENO_39B_FROM === '01/01/2024' && RENO_39B_TO === '31/12/2027')

// ── Τα παραδείγματα του οδηγού ─────────────────────────────────────────────
const a = renovationCredit({ services: 12000, materials: 4000 })
ok('12.000 + 4.000: υλικά μετρούν ολόκληρα', a.materialsCounted === 4000)
ok('12.000 + 4.000: επιλέξιμη 16.000', a.eligible === 16000)
ok('12.000 + 4.000: μείωση 16.000, όχι 6.400', a.total === 16000)
ok('12.000 + 4.000: 3.200 τον χρόνο', a.perYear === 3200)

const b = renovationCredit({ services: 9000, materials: 5000 })
ok('9.000 + 5.000: μετρούν 3.000 υλικά', b.materialsCounted === 3000)
ok('9.000 + 5.000: επιλέξιμη 12.000', b.eligible === 12000)
ok('9.000 + 5.000: μείωση 12.000, όχι 4.800', b.total === 12000)
ok('9.000 + 5.000: 2.400 τον χρόνο', b.perYear === 2400)

const c = renovationCredit({ services: 20000, materials: 5000 })
ok('25.000 επιλέξιμη: η μείωση κόβεται στα 16.000', c.eligible === 25000 && c.total === 16000 && c.perYear === 3200)

const z = renovationCredit({ services: NaN, materials: -5 })
ok('άκυρη είσοδος δίνει μηδέν', z.total === 0 && z.perYear === 0)

// ── Η μείωση του έτους κόβεται στον φόρο του έτους ────────────────────────
ok('φόρος 1.500: μείωση 1.500, όχι 3.200', renovationYearReduction(3200, 1500) === 1500)
ok('φόρος 0: μείωση 0', renovationYearReduction(3200, 0) === 0)
ok('φόρος πάνω από το μερίδιο: όλο το μερίδιο', renovationYearReduction(3200, 9000) === 3200)
ok('αρνητικός ή άκυρος φόρος: μηδέν', renovationYearReduction(3200, -10) === 0 && renovationYearReduction(3200, NaN) === 0)
const t = renovationCredit({ services: 12000, materials: 4000, yearTaxes: [5000, 1500, 0, 3200, 2000] })
ok('ανά έτος: 3.200, 1.500, 0, 3.200, 2.000', JSON.stringify(t.byYear) === JSON.stringify([3200, 1500, 0, 3200, 2000]))
ok('σύνολο που δίνεται: 9.900, όχι 16.000', t.applied === 9900 && t.total === 16000)
ok('χωρίς φόρους δεν επινοείται byYear', a.byYear === undefined && a.applied === undefined)

// ── Λεπτά: το άθροισμα των πέντε ετών είναι ακριβώς η μείωση (έλεγχος 29/11/2026) ──
{
  const odd = renovationCredit({ services: 10000.01, materials: 0 })
  const sum = Math.round(odd.shares.reduce((x, y) => x + y, 0) * 100) / 100
  ok('10.000,01€: άθροισμα ετών = 10.000,01€', sum === 10000.01)
  ok('10.000,01€: τα τέσσερα πρώτα 2.000,00€', odd.shares.slice(0, 4).every(v => v === 2000))
  ok('10.000,01€: το πέμπτο παίρνει το υπόλοιπο', odd.shares[4] === 2000.01)
  const capd = renovationCredit({ services: 30000, materials: 0 })
  ok('πλαφόν: 5 × 3.200€', capd.shares.every(v => v === 3200))
}

// ── Κανένα κείμενο δεν λέει πια τον κανόνα του 2020 ──────────────────────────
const OLD = /6\.400|40%/
const reno = REGULATORY_UPDATES_2026.find(u => /39Β/.test(u.summary))
ok('βάση γνώσης: υπάρχει εγγραφή 39Β', !!reno)
ok('βάση γνώσης: χωρίς 40% ή 6.400', !!reno && !OLD.test(reno.title + reno.summary))
ok('βάση γνώσης: λέει 16.000€ και 3.200€', !!reno && reno.summary.includes('16.000€') && reno.summary.includes('3.200€'))

const lever = YIELD_LEVERS.find(l => l.key === 'renovation_credit')
ok('μοχλός αγοράς: χωρίς 40% ή 6.400', !!lever && !OLD.test(lever.title + lever.gain + lever.impact + lever.detail))

console.log(`renovation39b.ts — ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed > 0) { process.exit(1) }
console.log('όλα πέρασαν')
