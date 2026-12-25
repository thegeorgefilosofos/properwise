// Η εορταστική περίοδος της Νόας: 15 Δεκεμβρίου ως και 7 Ιανουαρίου, με την
// ημερομηνία της Αθήνας. Ο runner τρέχει σε UTC, οπότε τα όρια ελέγχονται
// εκεί όπου διαφέρουν οι δύο ζώνες.
import { isChristmasSeason } from './christmas'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.log('  ✗ ' + name) } }

ok('14/12 μεσημέρι: όχι ακόμη', !isChristmasSeason(new Date('2026-12-14T10:00:00Z')))
// 22:30 UTC της 14ης = 00:30 της 15ης στην Αθήνα (χειμερινή, UTC+2).
ok('14/12 22:30 UTC = 15/12 στην Αθήνα: ναι', isChristmasSeason(new Date('2026-12-14T22:30:00Z')))
ok('15/12: ναι', isChristmasSeason(new Date('2026-12-15T12:00:00Z')))
ok('24/12: ναι', isChristmasSeason(new Date('2026-12-24T08:00:00Z')))
ok('31/12: ναι', isChristmasSeason(new Date('2026-12-31T21:00:00Z')))
ok('1/1: ναι', isChristmasSeason(new Date('2027-01-01T10:00:00Z')))
ok('7/1 βράδυ στην Αθήνα: ναι', isChristmasSeason(new Date('2027-01-07T21:30:00Z')))
// 22:30 UTC της 7ης = 00:30 της 8ης στην Αθήνα.
ok('7/1 22:30 UTC = 8/1 στην Αθήνα: όχι', !isChristmasSeason(new Date('2027-01-07T22:30:00Z')))
ok('Ιούλιος: όχι', !isChristmasSeason(new Date('2026-07-01T10:00:00Z')))
ok('30/11: όχι', !isChristmasSeason(new Date('2026-11-30T10:00:00Z')))

console.log(fail === 0 ? `✓ seasonal/christmas: ${pass} έλεγχοι πέρασαν` : `✗ seasonal/christmas: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
