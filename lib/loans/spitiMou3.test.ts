// Τεστ για lib/loans/spitiMou3.ts — τρέξε με: npx tsx lib/loans/spitiMou3.test.ts
//
// Οι όροι της ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄ 7749/21.12.2026) και ο έλεγχος
// κριτηρίων. Τα όρια της δοκιμής γράφονται εδώ με το χέρι ΕΠΙΤΗΔΕΣ: είναι η
// δεύτερη ανάγνωση του ΦΕΚ, ώστε μια αλλαγή στη σταθερά να μη «περνά» επειδή
// η δοκιμή διαβάζει την ίδια σταθερά.
import {
  SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS as K, SPITI_MOU_3_OPENING,
  spitiMou3IncomeLimit, spitiMou3MaxSqm, spitiMou3SuitableHomeSqm, spitiMou3MaxLoan,
  spitiMou3Check, spitiMou3ProgramStatus, spitiMou3Line, spitiMou3TermLines,
  type SpitiMou3Input,
} from './spitiMou3'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.error('FAIL:', name) } }

// ── Η ΚΥΑ ──
ok('ΚΥΑ: αριθμός', SPITI_MOU_3_KYA.number === '214590 ΕΞ 2026')
ok('ΚΥΑ: ΦΕΚ', SPITI_MOU_3_KYA.fek === 'Β΄ 7749/21.12.2026')
ok('ΚΥΑ: ημερομηνία', SPITI_MOU_3_KYA.publishedOn === '2026-12-21')
ok('ΚΥΑ: το PDF του Εθνικού Τυπογραφείου', SPITI_MOU_3_KYA.url === 'https://api.et.gr/apiFEK/2/2026/7749/pdf')
ok('ΚΥΑ: sha256 του PDF', /^[0-9a-f]{64}$/.test(SPITI_MOU_3_KYA.sha256))

// ── Κάθε όρος έχει παραπομπή σε άρθρο ──
for (const [k, t] of Object.entries(K)) ok(`όρος ${k}: παραπομπή σε άρθρο`, /^άρθρο \d+/.test(t.ref))

// ── Οι αριθμοί, όπως τους γράφει το ΦΕΚ ──
ok('ηλικία 25 έως 55', K.ageMin.value === 25 && K.ageMax.value === 55)
ok('εισόδημα: ελάχιστο 10.000', K.incomeMin.value === 10_000)
ok('αξία έως 300.000', K.maxPropertyValue.value === 300_000)
ok('δάνειο έως 230.000 και 90%', K.maxAmount.value === 230_000 && K.maxLtvPct.value === 90)
ok('διάρκεια 3 έως 30', K.minYears.value === 3 && K.maxYears.value === 30)
ok('εμβαδόν 150', K.maxSqm.value === 150)
ok('κατασκευή έως 31/12/2009, ΑμεΑ έως 31/12/2022', K.builtBy.value === '2009-12-31' && K.builtByDisability.value === '2022-12-31')
ok('υπαγωγή έως 31/10/2027, σύμβαση έως 31/03/2028', K.applicationDeadline.value === '2027-10-31' && K.contractDeadline.value === '2028-03-31')
ok('μισό από το πρόγραμμα με 0%', K.programShare.value === 0.5 && K.programRatePct.value === 0)
ok('επιδότηση 50% των τόκων της τράπεζας', K.rateSubsidyShare.value === 0.5)

// ── Εισόδημα ανά οικογενειακή κατάσταση (άρθρο 3 παρ. 3 περ. α΄) ──
ok('άγαμος 25.000', spitiMou3IncomeLimit('single', 0) === 25_000)
ok('άγαμος: τα παιδιά δεν αλλάζουν το όριο', spitiMou3IncomeLimit('single', 2) === 25_000)
ok('ζευγάρι χωρίς παιδιά 35.000', spitiMou3IncomeLimit('married', 0) === 35_000)
ok('ζευγάρι με 2 παιδιά 49.000', spitiMou3IncomeLimit('married', 2) === 49_000)
ok('μονογονεϊκή με 1 παιδί 39.000', spitiMou3IncomeLimit('single_parent', 1) === 39_000)
ok('μονογονεϊκή με 3 παιδιά 53.000', spitiMou3IncomeLimit('single_parent', 3) === 53_000)

// ── Εμβαδόν: +10 τ.μ. για κάθε παιδί πάνω από τα τέσσερα (άρθρο 4 παρ. 2.3) ──
ok('4 παιδιά: 150', spitiMou3MaxSqm(4) === 150)
ok('5 παιδιά: 160', spitiMou3MaxSqm(5) === 160)
ok('7 παιδιά: 180', spitiMou3MaxSqm(7) === 180)

// ── Κατάλληλη κατοικία (άρθρο 5 παρ. 1 περ. στ΄) ──
ok('άγαμος: 50', spitiMou3SuitableHomeSqm({ married: false, children: 0 }) === 50)
ok('ζευγάρι, 3 παιδιά: 50+20+25+25+30 = 150', spitiMou3SuitableHomeSqm({ married: true, children: 3 }) === 150)
ok('ΑμεΑ 67%: 70', spitiMou3SuitableHomeSqm({ married: false, children: 0, disability67: true }) === 70)

// ── Ανώτατο δάνειο ──
ok('200.000 αξία: 180.000', spitiMou3MaxLoan(200_000) === 180_000)
ok('300.000 αξία: 230.000 (όχι 270.000)', spitiMou3MaxLoan(300_000) === 230_000)
ok('300.001 αξία: εκτός', spitiMou3MaxLoan(300_001) === 0)

// ── Επιδότηση τόκων (άρθρο 4 παρ. 1.12) ──
const spitiMou3RateSubsidy = (i: SpitiMou3Input) => spitiMou3Check(i).rateSubsidy
ok('δύο παιδιά: όχι', !spitiMou3RateSubsidy({ household: 'married', children: 2 }))
ok('τρίτεκνος: ναι', spitiMou3RateSubsidy({ household: 'married', children: 3 }))
ok('μονογονέας: ναι', spitiMou3RateSubsidy({ household: 'single_parent', children: 1 }))
ok('ΑμεΑ: ναι', spitiMou3RateSubsidy({ household: 'single', children: 0, disabled: true }))
ok('δύο παιδιά σε Ορεστιάδα, Σουφλί ή Διδυμότειχο: ναι', spitiMou3RateSubsidy({ household: 'married', children: 2, evros: true }))

// ── Ο έλεγχος: όρια ακριβώς πάνω στη γραμμή ──
const BASE: SpitiMou3Input = {
  age: 30, household: 'single', children: 0, income: 20_000, propertyValue: 200_000, amount: 150_000,
  sqm: 80, builtYear: 2000, ownedHomeSqm: 0, years: 25, firstHome: true,
}
const state = (i: SpitiMou3Input, id: string) => spitiMou3Check(i).checks.find(c => c.id === id)?.state
ok('βάση: πληροί όλα', spitiMou3Check(BASE).criteriaMet === true)
ok('ηλικία ακριβώς 55: περνά', state({ ...BASE, age: 55 }, 'age') === 'pass')
ok('ηλικία 56: όχι', state({ ...BASE, age: 56 }, 'age') === 'fail')
ok('ηλικία 25: περνά', state({ ...BASE, age: 25 }, 'age') === 'pass')
ok('ηλικία 24: όχι', state({ ...BASE, age: 24 }, 'age') === 'fail')
ok('ζευγάρι: αρκεί ο ένας στο όριο', state({ ...BASE, household: 'married', age: 58, partnerAge: 50 }, 'age') === 'pass')
ok('ζευγάρι: κανένας στο όριο', state({ ...BASE, household: 'married', age: 58, partnerAge: 57 }, 'age') === 'fail')
// Η ηλικία του ζευγαριού γράφεται μία φορά στο τέλος: «36 και 34 ετών», όχι «36 ετών και 34 ετών».
const ageDetail = (i: SpitiMou3Input) => spitiMou3Check(i).checks.find(c => c.id === 'age')?.detail
ok('ζευγάρι: «36 και 34 ετών»', ageDetail({ ...BASE, household: 'married', age: 36, partnerAge: 34 }) === '36 και 34 ετών')
ok('ένας: «36 ετών»', ageDetail({ ...BASE, age: 36 }) === '36 ετών')
ok('αξία ακριβώς 300.000: περνά', state({ ...BASE, propertyValue: 300_000, amount: 230_000 }, 'value') === 'pass')
ok('αξία 300.001: όχι', state({ ...BASE, propertyValue: 300_001 }, 'value') === 'fail')
ok('εμβαδόν ακριβώς 150: περνά', state({ ...BASE, sqm: 150 }, 'sqm') === 'pass')
ok('εμβαδόν 151: όχι', state({ ...BASE, sqm: 151 }, 'sqm') === 'fail')
ok('εμβαδόν 160 με 5 παιδιά: περνά', state({ ...BASE, household: 'married', children: 5, income: 60_000, sqm: 160 }, 'sqm') === 'pass')
ok('εμβαδόν 161 με 5 παιδιά: όχι', state({ ...BASE, household: 'married', children: 5, income: 60_000, sqm: 161 }, 'sqm') === 'fail')
ok('κατασκευή 2009: περνά', state({ ...BASE, builtYear: 2009 }, 'built') === 'pass')
ok('κατασκευή 2010: όχι', state({ ...BASE, builtYear: 2010 }, 'built') === 'fail')
ok('κατασκευή 2015 με ΑμεΑ 67%: περνά', state({ ...BASE, builtYear: 2015, disability67: true }, 'built') === 'pass')
ok('κατασκευή 2023 με ΑμεΑ 67%: όχι', state({ ...BASE, builtYear: 2023, disability67: true }, 'built') === 'fail')
// Παιδί με αναπηρία 67%: αλλάζει μόνο η παλαιότητα (άρθρο 4 παρ. 2.4). Η βάση των
// 70 τ.μ. είναι «δικαιούχου με ποσοστό αναπηρίας» (άρθρο 5 παρ. 1 περ. στ΄).
{
  const child: SpitiMou3Input = { ...BASE, household: 'married', partnerAge: 30, children: 1, childDisability67: true }
  ok('παιδί με αναπηρία: κατασκευή 2015 περνά', state({ ...child, builtYear: 2015 }, 'built') === 'pass')
  ok('παιδί με αναπηρία: σπίτι 95 τ.μ. περνά', state({ ...child, ownedHomeSqm: 95 }, 'home') === 'pass')
  ok('παιδί με αναπηρία: σπίτι 110 τ.μ. όχι', state({ ...child, ownedHomeSqm: 110 }, 'home') === 'fail')
  ok('ο ίδιος με αναπηρία: σπίτι 110 τ.μ. περνά', state({ ...child, childDisability67: false, disability67: true, ownedHomeSqm: 110 }, 'home') === 'pass')
  ok('παιδί με αναπηρία: δεν δίνει επιδότηση τόκων', spitiMou3Check(child).rateSubsidy === false)
}
ok('εισόδημα ακριβώς 25.000: περνά', state({ ...BASE, income: 25_000 }, 'income') === 'pass')
// ΤΟ ΣΦΑΛΜΑ (27/12/2026): άγαμος με 27.000€ έβγαινε «Δεν καλύπτεται». Η ΚΥΑ, άρθρο 3
// παρ. 3 περ. α΄ (σελ. 83850-83851), πάνω από το όριο μετρά τον μέσο όρο τριετίας.
ok('εισόδημα 25.001 χωρίς μέσο όρο: άγνωστο, όχι «όχι»', state({ ...BASE, income: 25_001 }, 'income') === 'unknown')
ok('...και λέει τι μετρά', /μέσος όρος/.test(spitiMou3Check({ ...BASE, income: 27_000 }).checks.find(c => c.id === 'income')?.note ?? ''))
ok('εισόδημα 27.000 με μέσο όρο 24.000: περνά', state({ ...BASE, income: 27_000, incomeAvg3: 24_000 }, 'income') === 'pass')
ok('εισόδημα 27.000 με μέσο όρο ακριβώς 25.000: περνά', state({ ...BASE, income: 27_000, incomeAvg3: 25_000 }, 'income') === 'pass')
ok('εισόδημα 27.000 με μέσο όρο 25.001: όχι', state({ ...BASE, income: 27_000, incomeAvg3: 25_001 }, 'income') === 'fail')
ok('ο μέσος όρος δεν σώζει το κατώτατο', state({ ...BASE, income: 9_999, incomeAvg3: 12_000 }, 'income') === 'fail')
ok('εισόδημα ακριβώς 10.000: περνά', state({ ...BASE, income: 10_000 }, 'income') === 'pass')
ok('εισόδημα 9.999: όχι', state({ ...BASE, income: 9_999 }, 'income') === 'fail')
ok('δάνειο 90% της αξίας: περνά', state({ ...BASE, amount: 180_000 }, 'amount') === 'pass')
ok('δάνειο πάνω από το 90%: όχι', state({ ...BASE, amount: 180_001 }, 'amount') === 'fail')
ok('δάνειο 230.001: όχι', state({ ...BASE, propertyValue: 300_000, amount: 230_001 }, 'amount') === 'fail')
ok('σπίτι 50 τ.μ.: δεν είναι κατάλληλο, περνά', state({ ...BASE, ownedHomeSqm: 50 }, 'home') === 'pass')
ok('σπίτι 51 τ.μ.: κατάλληλο, όχι', state({ ...BASE, ownedHomeSqm: 51 }, 'home') === 'fail')
ok('όχι πρώτη κατοικία: όχι', state({ ...BASE, firstHome: false }, 'home') === 'fail')
ok('διάρκεια 31: όχι', state({ ...BASE, years: 31 }, 'years') === 'fail')
ok('διάρκεια 2: όχι', state({ ...BASE, years: 2 }, 'years') === 'fail')

// Ό,τι λείπει δεν κόβει και δεν περνά: «προς επιβεβαίωση».
{
  const r = spitiMou3Check({ propertyValue: 200_000 })
  ok('χωρίς ηλικία: άγνωστο', r.checks.find(c => c.id === 'age')?.state === 'unknown')
  ok('με άγνωστα και κανένα «όχι»: δεν βγαίνει ναι', r.criteriaMet === null)
  ok('ένα «όχι» αρκεί για «όχι»', spitiMou3Check({ propertyValue: 400_000 }).criteriaMet === false)
  ok('κάθε κριτήριο λέει το άρθρο του', r.checks.every(c => /^άρθρο \d+/.test(c.ref)))
}

// ── Κατάσταση: η ΚΥΑ ισχύει, οι αιτήσεις όχι ακόμη ──
{
  ok('η έναρξη δεν έχει ανακοινωθεί', SPITI_MOU_3_OPENING.opensOn === null)
  const s = spitiMou3ProgramStatus('2026-12-22')
  ok('22/12/2026: δεν δέχεται αιτήσεις', !s.acceptsApplications && s.state === 'upcoming')
  ok('ο έλεγχος δεν λέει «δέχεται αιτήσεις» όσο δεν ανοίγει', spitiMou3Check(BASE).acceptsApplications === false)
  ok('μετά τη λήξη υπαγωγής: όχι', !spitiMou3ProgramStatus('2027-11-01').acceptsApplications)
  ok('μετά τη λήξη συμβάσεων: κλειστό', spitiMou3ProgramStatus('2028-04-01').state === 'closed')
  ok('άκυρη μέρα: όχι ανοιχτό', !spitiMou3ProgramStatus('xx').acceptsApplications)
}

// ── Η πρόταση και οι γραμμές ──
{
  const l = spitiMou3Line()
  ok('η πρόταση ονομάζει την ΚΥΑ και το ΦΕΚ', l.includes(SPITI_MOU_3_KYA.number) && l.includes(SPITI_MOU_3_KYA.fek))
  ok('η πρόταση λέει ότι η έναρξη δεν έχει ανακοινωθεί', /δεν είχε ανακοινωθεί/.test(l))
  ok('η πρόταση λέει τη λήξη υπαγωγής', l.includes('31/10/2027'))
  ok('η πρόταση χωρά στο FAQ: έως 45 λέξεις', l.split(/\s+/).length <= 45)
  ok('η πρόταση δεν λέει πια «Αναμένεται ΚΥΑ»', !/Αναμένεται ΚΥΑ/.test(l))
  const lines = spitiMou3TermLines()
  ok('κάθε γραμμή όρου έχει άρθρο', lines.length >= 12 && lines.every(x => /^άρθρο \d+/.test(x.ref)))
  const all = lines.map(x => x.text).join(' ')
  for (const s of ['230.000€', '300.000€', '25.000€', '35.000€', '39.000€', '7.000€', '10.000€', '150 τ.μ.', '31/12/2009', '128/1975', '4438/2016'])
    ok(`οι γραμμές γράφουν ${s}`, all.includes(s))
  ok('χωρίς κόμμα πριν από «και»', !/,\s+και\s/.test(all + l))
}

console.log(`\nspitiMou3.test: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
