// Η ΓΡΑΜΜΗ ΚΑΤΩ ΑΠΟ ΤΙΣ «UNPAID EXPENSES», ΣΤΑ ΑΓΓΛΙΚΑ (έλεγχος 06/12/2026).
// Ελεγε «4 unpaid, 4 overdue»: τον ίδιο αριθμό δύο φορές. Ιδιος κανόνας με το
// ελληνικό `unpaidNote` (lib/facts/labels.ts): όταν έληξαν όλες, «all overdue».
import { EXPENSES_EN as E } from './expenses'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const line = (count: number, overdue: number) => `${E.unpaid(count)}${overdue ? E.overdueTail(overdue, count) : ''}`
ok('μέρος: «4 unpaid, 2 overdue»', line(4, 2) === '4 unpaid, 2 overdue')
ok('όλες: «4 unpaid, all overdue»', line(4, 4) === '4 unpaid, all overdue')
ok('μία: «1 unpaid, overdue»', line(1, 1) === '1 unpaid, overdue')
ok('καμία: «3 unpaid»', line(3, 0) === '3 unpaid')

console.log(`expenses EN: ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed > 0) process.exit(1)
console.log('όλα πέρασαν')
