// npx tsx lib/home/onePlace.test.ts
//
// ΚΑΘΕ ΥΠΟΧΡΕΩΣΗ ΜΙΑ ΦΟΡΑ ΣΤΗΝ ΕΠΙΣΚΟΠΗΣΗ (έλεγχος βαθμολόγησης, 16/12/2026).
// Η ληγμένη δήλωση βραχυχρόνιας διαμονής φαινόταν τρεις φορές: στο «Σήμερα»
// («Έληξε 20/11/2026»), στην ατζέντα ως η επόμενη δήλωση («Σε 27 ημέρες») και
// στην κάρτα «Δηλώσεις του μήνα» με κόκκινο περίγραμμα. Το τέλος
// ανθεκτικότητας δύο: στην ατζέντα και στην κάρτα. Η πιο επείγουσα θέση κρατά
// την υποχρέωση· οι από κάτω δεν την ξαναλένε.
import { buildAgenda, declarationAgenda, type ObligationLike } from './agenda'
import { todayActions } from './today'
import { onePerObligation, shownIds, declareCardShows } from './onePlace'
import { declareMonth } from '@/lib/stays/declareMonth'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const TODAY = '2026-11-24'
const obl = (o: Partial<ObligationLike>): ObligationLike =>
  ({ id: 'x', title: 'Τ', note: '', date: TODAY, daysUntil: 0, priority: 'high', ...o })

// Οι διαμονές του πάγκου: δύο που αναχώρησαν τον Οκτώβριο (προθεσμία 20/11,
// έληξε) και μία που αναχωρεί τον Νοέμβριο (προθεσμία 21/12, δεν έληξε).
const stays = [
  { id: 'a', check_in: '2026-10-14', check_out: '2026-10-18', declared_at: null },
  { id: 'b', check_in: '2026-10-20', check_out: '2026-10-24', declared_at: null },
  { id: 'c', check_in: '2026-11-02', check_out: '2026-11-06', declared_at: null },
]
const m = declareMonth(stays, TODAY, { sqm: 50, isHouse: false })
const nextDeadline = m.groups.find(g => !g.overdue)!.deadline
const levyDeadline = m.levy!.deadline

const agendaAll = buildAgenda({
  today: TODAY,
  obligations: [
    obl({ id: 'str-registry-2026-12', title: 'Δήλωση βραχυχρόνιας διαμονής (Μητρώο ΑΑΔΕ)', date: nextDeadline, daysUntil: 27 }),
    obl({ id: 'str-climate-fee-2026-11', title: 'Τέλος ανθεκτικότητας κλιματικής κρίσης, απόδοση', date: levyDeadline, daysUntil: 6 }),
  ],
  extra: declarationAgenda(m, TODAY),
})

const list = onePerObligation(agendaAll)
const today = todayActions({ today: TODAY, rentTap: null, lateRent: [], agenda: list, doneable: () => false })
const inToday = new Set(today.map(a => a.key))
const agenda = list.slice(0, 5).filter(it => !inToday.has(it.key))
const above = shownIds(list.filter(it => inToday.has(it.key) || agenda.includes(it)))
const card = declareCardShows(m, above)

const declarationRows =
  [...today.map(a => (a.kind === 'agenda' ? a.item.title : '')), ...agenda.map(it => it.title)].filter(t => t.startsWith('Δήλωση')).length
  + (card.late ? 1 : 0) + card.groups.length

ok('η ληγμένη δήλωση ανεβαίνει στο «Σήμερα»', today.some(a => a.key === 'stays:declare-overdue'))
ok('η επόμενη δήλωση δεν ξαναγράφεται στην ατζέντα δίπλα στη ληγμένη', !agenda.some(it => it.key === 'tax:str-registry-2026-12'))
ok('η κάρτα δεν ξαναλέει τη ληγμένη', card.late === false)
ok('η κάρτα κρατά την επόμενη, που δεν φαίνεται πουθενά αλλού', card.groups.length === 1 && card.groups[0] === nextDeadline)
ok(`μία γραμμή «Δήλωση» ανά προθεσμία (βγήκαν ${declarationRows}, ανά 2 προθεσμίες)`, declarationRows === 2)
ok('το τέλος ανθεκτικότητας λέγεται στην ατζέντα και όχι ξανά στην κάρτα',
  [...today.map(a => a.key), ...agenda.map(it => it.key)].includes('tax:str-climate-fee-2026-11') && card.levy === false)
ok('όταν δεν φαίνεται πουθενά πάνω, η κάρτα τα δείχνει όλα', (() => {
  const c = declareCardShows(m, new Set())
  return c.late && c.groups.length === 1 && c.levy
})())
ok('χωρίς ληγμένη, η επόμενη δήλωση μένει στην ατζέντα',
  onePerObligation(buildAgenda({ today: TODAY, obligations: [obl({ id: 'str-registry-2026-12', date: nextDeadline, daysUntil: 27 })] }))
    .some(it => it.key === 'tax:str-registry-2026-12'))

console.log(fail === 0 ? `✓ onePlace: ${pass} έλεγχοι πέρασαν` : `✗ onePlace: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
