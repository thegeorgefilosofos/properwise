// Η ΓΡΑΜΜΗ ΚΑΤΩ ΑΠΟ ΤΙΣ «UNPAID EXPENSES», ΣΤΑ ΑΓΓΛΙΚΑ (έλεγχος 06/12/2026).
// Ελεγε «4 unpaid, 4 overdue»: τον ίδιο αριθμό δύο φορές. Από το minimal
// πέρασμα των Δαπανών (15/12/2026) λέει ΜΟΝΟ την εξαίρεση: το πλήθος το γράφει
// ήδη το «Open N» του φίλτρου, οπότε κάτω από το ποσό μένει «2 overdue».
import { EXPENSES_EN as E } from './expenses'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

ok('μέρος: «2 overdue»', E.overdueN(2) === '2 overdue')
ok('ίδιος αριθμός με τον μετρητή, χωρίς δεύτερο πλήθος', !E.overdueN(4).includes('unpaid'))
ok('το φίλτρο κρατά το πλήθος: «Open 4»', E.open(4) === 'Open 4')

console.log(`expenses EN: ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed > 0) process.exit(1)
console.log('όλα πέρασαν')
