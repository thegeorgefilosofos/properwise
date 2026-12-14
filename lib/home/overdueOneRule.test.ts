// ΕΝΑΣ ΚΑΝΟΝΑΣ ΓΙΑ ΤΟ «ΛΗΞΙΠΡΟΘΕΣΜΗ» (απόφαση ιδιοκτήτη, 07/12/2026).
//
// Για τις ίδιες 4 απλήρωτες δαπάνες των 342,00€ η Επισκόπηση έλεγε «όλες
// ληξιπρόθεσμες» και οι Δαπάνες «2 ληξιπρόθεσμες, 2 μέλλουν». Η Επισκόπηση
// έπεφτε πίσω στην ημερομηνία της δαπάνης όταν έλειπε προθεσμία. Ο κανόνας
// είναι ένας, του lib/expenses/attention.ts: ληξιπρόθεσμη είναι μόνο η
// απλήρωτη με προθεσμία που πέρασε.
import { cashPosition, cashSideNote, payablesOfLedger } from './cash'
import { attentionOf, isOverdue } from '../expenses/attention'
import { unpaidNote } from '../facts/labels'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const TODAY = '2026-11-24'
// Οι 4 δαπάνες του πάγκου: δύο λογαριασμοί με προθεσμία που πέρασε, δύο
// σκέτες δαπάνες με παλιά ημερομηνία και χωρίς προθεσμία.
const rows = [
  { date: '2026-10-01', due: '2026-10-28', amount: 69, paid: false, title: 'Ρεύμα', category: 'electricity', group: null },
  { date: '2026-10-05', due: '2026-11-10', amount: 45, paid: false, title: 'Νερό', category: 'water', group: null },
  { date: '2026-09-12', due: null, amount: 128, paid: false, title: 'Υδραυλικός', category: 'plumber', group: null },
  { date: '2026-08-30', due: null, amount: 100, paid: false, title: 'Καθαρισμός', category: 'cleaning', group: null },
]

const expenses = attentionOf(rows, TODAY)
const home = cashPosition({ rent: [], payables: payablesOfLedger(rows), today: TODAY }).owedByMe

ok('Δαπάνες: 2 ληξιπρόθεσμες', expenses.overdue.n === 2)
ok('Επισκόπηση: ίδιο πλήθος ληξιπρόθεσμων με τις Δαπάνες', home.overdueCount === expenses.overdue.n)
ok('Επισκόπηση: ίδιο ποσό ληξιπρόθεσμων με τις Δαπάνες', home.overdue === expenses.overdue.sum)
ok('Επισκόπηση: ίδιο σύνολο', home.count === rows.length && home.total === 342)
ok('ίδια φράση στις δύο οθόνες', cashSideNote(home, 'out').startsWith(unpaidNote(rows.length, expenses.overdue.n)))
ok('κάθε γραμμή της Επισκόπησης κρίνεται με τον ίδιο κανόνα',
  home.lines.every(l => (l.daysLeft != null && l.daysLeft < 0) === isOverdue({ paid: false, due: l.due }, TODAY)))

console.log(`ένας κανόνας ληξιπρόθεσμης: ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed > 0) process.exit(1)
console.log('όλα πέρασαν')
