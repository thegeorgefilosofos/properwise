// npx tsx lib/mydata/testLimit.test.ts
//
// Το μήνυμα όταν ο έλεγχος σύνδεσης χτυπά το δικό μας όριο (8/12/2026).
import { rateLocalLine } from './testLimit'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

ok('με ώρα: «Πολλές δοκιμές. Δοκίμασε ξανά στις ΩΩ:ΛΛ.»', rateLocalLine('2026-12-08T11:30:00Z', () => '13:30') === 'Πολλές δοκιμές. Δοκίμασε ξανά στις 13:30.')
ok('χωρίς ώρα: δεν γράφει ώρα που δεν ξέρει', rateLocalLine(null, () => 'ΛΑΘΟΣ') === 'Πολλές δοκιμές. Δοκίμασε ξανά αργότερα.')
ok('ώρα που δεν διαβάζεται: το ίδιο με το κενό', rateLocalLine('όχι ώρα', () => 'Invalid Date') === 'Πολλές δοκιμές. Δοκίμασε ξανά αργότερα.')
console.log(`testLimit: ${pass} ✓ · ${fail} ✗`)
if (fail) process.exit(1)
