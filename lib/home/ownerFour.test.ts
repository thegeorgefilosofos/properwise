// Τεστ για τα τέσσερα της αρχικής του ιδιοκτήτη: ΕΝΦΙΑ, φόρος ενοικίων, ενοίκια, λογιστής.
// Τα ποσά των παραδειγμάτων είναι είσοδοι· ό,τι ελέγχεται είναι το πώς διαβάζονται.
import { ownerFour, payingEnfia, ownerFourText, rentCells, leaseMonthsIn, ownShareLine } from './ownerFour'
import { fe, grDate } from '../core/format'
import { enfiaYear, ENFIA_DEFAULTS } from '../facts/enfia'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const inst = (no: number, date: string, amount: number) => ({ no, date, amount })
const ENFIA = { annual: 129.5, instalments: [
  inst(1, '2026-03-31', 10.79), inst(2, '2026-04-30', 10.79), inst(11, '2026-11-30', 10.79), inst(12, '2027-01-29', 10.81),
] }
const base = {
  year: 2026, today: '2026-11-24', let: true, shortTerm: false,
  enfia: ENFIA, rentTax: 769.5, received: 3600, expected: 5400,
}

// ── Μακροχρόνια μίσθωση, μέσα στη χρονιά ────────────────────────────────────
const m = ownerFour(base)
ok('ΕΝΦΙΑ: το ετήσιο ποσό', m.enfia.amount === 129.5)
ok('ΕΝΦΙΑ: η επόμενη δόση είναι η πρώτη που δεν πέρασε', m.enfia.next?.no === 11 && m.enfia.next?.date === '2026-11-30')
ok('ΕΝΦΙΑ: το ποσό της δόσης από το πρόγραμμα', m.enfia.next?.amount === 10.79)
ok('φόρος: όπως τον βγάζει η μηχανή, χωρίς στρογγύλεμα', m.tax.amount === 769.5)
ok('ενοίκια: όσα μπήκαν ως σήμερα', m.rent.amount === 3600)
ok('ενοίκια: από πόσα του έτους', m.rent.expected === 5400)
ok('ενοίκια: το κλάσμα για τη μπάρα', Math.abs((m.rent.share ?? 0) - 2 / 3) < 1e-9)
ok('ενοίκια: όχι βραχυχρόνια', m.rent.kind === 'rent')

// ── Η μέρα της δόσης μετρά ακόμη ως επόμενη ────────────────────────────────
ok('δόση σήμερα: είναι ακόμη η επόμενη', ownerFour({ ...base, today: '2026-11-30' }).enfia.next?.no === 11)
ok('μετά την 11η: η 12η του επόμενου έτους', ownerFour({ ...base, today: '2026-12-01' }).enfia.next?.no === 12)
const done = ownerFour({ ...base, today: '2027-02-01' })
ok('όλες πέρασαν: καμία επόμενη', done.enfia.next === null && done.enfia.paidOff)

// ── Ακίνητο χωρίς ΕΝΦΙΑ γραμμένο ────────────────────────────────────────────
const noEnfia = ownerFour({ ...base, enfia: { annual: 0, instalments: [] } })
ok('χωρίς ΕΝΦΙΑ: κανένα ποσό, όχι μηδέν', noEnfia.enfia.amount === null)
ok('χωρίς ΕΝΦΙΑ: ζητά το εκκαθαριστικό', noEnfia.enfia.missing)

// ── Δεν νοικιάζεται ────────────────────────────────────────────────────────
const own = ownerFour({ ...base, let: false, received: 0, expected: 0, rentTax: 0 })
ok('ιδιοχρησία: φόρος ενοικίων μηδέν', own.tax.amount === 0)
ok('ιδιοχρησία: τα ενοίκια δεν έχουν ποσό', own.rent.amount === null && own.rent.kind === 'none')
ok('ιδιοχρησία: καμία μπάρα', own.rent.share === null)
ok('ιδιοχρησία: χωρίς κελιά ενοικίων', !rentCells(own))
ok('νοικιάζεται: με κελιά ενοικίων', rentCells(ownerFour({ ...base, received: 0 })))
ok('έφυγε ο ενοικιαστής φέτος: τα ενοίκια μένουν', rentCells(ownerFour({ ...base, let: false, received: 1400 })))
ok('ό,τι δεν διαβάστηκε δεν κρύβεται', rentCells(ownerFour({ ...base, let: false, received: 0, rentTax: 0, unread: true })))

// ── Βραχυχρόνια ────────────────────────────────────────────────────────────
const str = ownerFour({ ...base, shortTerm: true, received: 6680, expected: 0 })
ok('βραχυχρόνια: έσοδα διαμονών', str.rent.kind === 'stays' && str.rent.amount === 6680)
ok('χωρίς αναμενόμενο ποσό: καμία μπάρα', str.rent.share === null)
ok('το κλάσμα δεν περνά το 1', ownerFour({ ...base, received: 6000 }).rent.share === 1)
ok('αρνητικό ή άκυρο ποσό δεν περνά', ownerFour({ ...base, received: Number.NaN }).rent.amount === 0)

// ── Τα κείμενα: ποσά μόνο από το fe, ημερομηνίες από το grDate ──────────────
const t = ownerFourText(m, { year: 2026, fe, date: grDate }, 'el')
ok('ΕΝΦΙΑ: τίτλος με το έτος', t.enfia.title === 'ΕΝΦΙΑ 2026')
ok('ΕΝΦΙΑ: η γραμμή λέει δόση, ημερομηνία και ποσό',
  t.enfia.note === `11η δόση ${grDate('2026-11-30')} · ${fe(10.79)}`)
ok('φόρος: τίτλος', t.tax.title === 'Φόρος ενοικίων 2026')
ok('φόρος: λέει ότι είναι εκτίμηση και για ποια δήλωση', t.tax.note === 'Εκτίμηση για τη δήλωση του 2027')
const co = ownerFour({ ...base, rentTax: 3420, ownTax: 1710 })
ok('συνιδιοκτησία: το μερίδιο δίπλα στο ποσό όλου του ακινήτου',
  ownerFourText(co, { year: 2026, fe, date: grDate }).tax.note === `Εκτίμηση για τη δήλωση του 2027 · όλου του ακινήτου, δικός σου ${fe(1710)}`)
ok('συνιδιοκτησία, αγγλικά', ownerFourText(co, { year: 2026, fe, date: grDate }, 'en').tax.note.endsWith(`whole property, your share ${fe(1710)}`))
ok('ενοίκια: τίτλος', t.rent.title === 'Ενοίκια που μπήκαν')
ok('ενοίκια: από πόσα', t.rent.note === `από ${fe(5400)} του 2026`)
ok('ενοίκια: η τιμή γραμμένη με fe', t.rent.value === fe(3600))
ok('ΕΝΦΙΑ: η τιμή γραμμένη με fe', t.enfia.value === fe(129.5))
ok('χωρίς ΕΝΦΙΑ: λέξεις αντί για παύλα ή μηδέν, μαζί με το τι λείπει',
  ownerFourText(noEnfia, { year: 2026, fe, date: grDate }, 'el').enfia.value === 'Χωρίς ποσό'
  && ownerFourText(noEnfia, { year: 2026, fe, date: grDate }, 'el').enfia.note === 'Γράψε το ποσό του εκκαθαριστικού')
const tOwn = ownerFourText(own, { year: 2026, fe, date: grDate }, 'el')
ok('ιδιοχρησία: τα ενοίκια λένε γιατί λείπουν', tOwn.rent.value === fe(0) && tOwn.rent.note === 'Το ακίνητο δεν νοικιάζεται')
ok('ιδιοχρησία: ο φόρος λέει γιατί είναι μηδέν', tOwn.tax.note === 'Χωρίς ενοίκιο δεν υπάρχει φόρος ενοικίων')
ok('βραχυχρόνια: τίτλος για διαμονές', ownerFourText(str, { year: 2026, fe, date: grDate }, 'el').rent.title === 'Έσοδα διαμονών που μπήκαν')
ok('εξόφληση: το λέει', ownerFourText(done, { year: 2026, fe, date: grDate }, 'el').enfia.note === 'Όλες οι δόσεις του έτους πέρασαν')
ok('μία δόση: εφάπαξ', ownerFourText(ownerFour({ ...base, enfia: { annual: 40, instalments: [inst(1, '2026-12-31', 40)] } }), { year: 2026, fe, date: grDate }, 'el').enfia.note
  === `Εφάπαξ ως ${grDate('2026-12-31')}`)
const en = ownerFourText(m, { year: 2026, fe: n => `€${n.toFixed(2)}`, date: d => d }, 'en')
ok('αγγλικά: τίτλοι', en.enfia.title === 'ENFIA 2026' && en.tax.title === 'Rental income tax 2026' && en.rent.title === 'Rent received')
ok('αγγλικά: η δόση', en.enfia.note === 'Installment 11, 2026-11-30 · €10.79')
// ── Από πού είναι ο ΕΝΦΙΑ: η εκτίμηση λέγεται εκτίμηση ─────────────────────
const est = (source: 'declared' | 'lastYear' | 'estimate') => ownerFourText(ownerFour({ ...base, enfia: { ...ENFIA, source } }), { year: 2026, fe, date: grDate }, 'el').enfia.note
ok('ΕΝΦΙΑ εκτίμηση: το λέει πρώτο', est('estimate') === `Εκτίμηση · 11η δόση ${grDate('2026-11-30')} · ${fe(10.79)}`)
ok('ΕΝΦΙΑ περσινός: το λέει πρώτο', est('lastYear') === `Περσινό ποσό · 11η δόση ${grDate('2026-11-30')} · ${fe(10.79)}`)
ok('ΕΝΦΙΑ από εκκαθαριστικό: χωρίς πρόθεμα', est('declared') === `11η δόση ${grDate('2026-11-30')} · ${fe(10.79)}`)
// ── Μίσθωση που δεν πιάνει όλη τη χρονιά: το «από» μετρά μόνο τους μήνες της ──
ok('ολόκληρη χρονιά: 12', leaseMonthsIn(2026, '2024-03-01', null) === 12)
ok('από Ιούλιο: 6', leaseMonthsIn(2026, '2026-07-01', null) === 6)
ok('από 15 Ιουλίου: ο Ιούλιος μετρά', leaseMonthsIn(2026, '2026-07-15', null) === 6)
ok('ως τέλος Μαρτίου: 3', leaseMonthsIn(2026, '2025-01-01', '2026-03-31') === 3)
ok('Μάιος ως Αύγουστος: 4', leaseMonthsIn(2026, '2026-05-01', '2026-08-31') === 4)
ok('μίσθωση άλλης χρονιάς: 0', leaseMonthsIn(2026, '2027-01-01', null) === 0 && leaseMonthsIn(2026, '2020-01-01', '2025-12-31') === 0)
ok('χωρίς ημερομηνίες: 12', leaseMonthsIn(2026, null, null) === 12)
ok('χαλασμένη ημερομηνία: 12', leaseMonthsIn(2026, 'χθες', undefined) === 12)
const half = ownerFour({ ...base, received: 3600, expected: 7200, leaseMonths: 6 })
ok('μισή χρονιά: το αναμενόμενο είναι έξι μήνες', half.rent.expected === 3600 && half.rent.share === 1)
ok('μηδέν μήνες: χωρίς «από» και χωρίς μπάρα', ownerFour({ ...base, leaseMonths: 0 }).rent.expected === null)

// ── Ό,τι δεν διαβάστηκε δεν γράφεται «0,00€» ───────────────────────────────
const unread = ownerFourText(ownerFour({ ...base, unread: true }), { year: 2026, fe, date: grDate }, 'el')
ok('δεν διαβάστηκε: ο φόρος λέει ότι περιμένει', unread.tax.value === 'Δεν διαβάστηκε' && unread.tax.note === 'Δοκίμασε ξανά από την κάρτα από κάτω')
ok('δεν διαβάστηκε: τα ενοίκια το ίδιο', unread.rent.value === 'Δεν διαβάστηκε')
ok('δεν διαβάστηκε: καμία μπάρα', ownerFour({ ...base, unread: true }).rent.share === null)
ok('δεν διαβάστηκε: ο ΕΝΦΙΑ μένει (έρχεται από τα στοιχεία του ακινήτου)', unread.enfia.value === fe(129.5))

ok('συνιδιοκτησία: το μερίδιο σε μία γραμμή', ownShareLine(50, 4680.5, 666.98, fe) === `Δικό σου 50%: έσοδα ${fe(2340.25)}, φόρος ${fe(333.49)}`)
ok('το ίδιο στα αγγλικά, χωρίς φόρο', ownShareLine(33.33, 300, null, fe, true) === `Your 33.33%: income ${fe(99.99)}`)

ok('κανένα κείμενο δεν λέει «βοηθός»', JSON.stringify(t).indexOf('βοηθ') < 0)

// ── Ιανουάριος: οι δύο τελευταίες δόσεις του περσινού είναι αυτό που χρωστά ──
{
  const prev = enfiaYear(ENFIA_DEFAULTS, 2026, { stored: 300 }), now = enfiaYear(ENFIA_DEFAULTS, 2027, { stored: 300 })
  const cell = (today: string) => {
    const e = payingEnfia(prev, now, today)
    const four = ownerFour({ ...base, year: 2027, today, enfia: { annual: e.annual, instalments: e.instalments, source: e.inUse.source, year: e.year, unissued: e === now && !now.datesConfirmed } })
    return ownerFourText(four, { year: 2027, fe, date: grDate }).enfia
  }
  const JAN = '2027-01-02', FEB = '2027-02-10', MAR = '2027-03-20'
  ok('02/01: ο περσινός ΕΝΦΙΑ με τη δόση του Ιανουαρίου', cell(JAN).title === 'ΕΝΦΙΑ 2026' && cell(JAN).note === '11η δόση 29/01/2027 · 25,00€')
  ok('10/02: η τελευταία δόση του περσινού', cell(FEB).title === 'ΕΝΦΙΑ 2026' && cell(FEB).note.startsWith('12η δόση 26/02/2027'))
  const mar = cell(MAR)
  ok('20/03: ο νέος ΕΝΦΙΑ, χωρίς να λέει φετινό ένα ποσό που γράφτηκε πριν', mar.title === 'ΕΝΦΙΑ 2027' && (now.datesConfirmed || mar.note.startsWith('Με το τελευταίο ποσό · ')))
}

console.log(`home/ownerFour.test.ts: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
