// npx tsx lib/rent/iris.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Το IRIS προτείνεται μόνο όταν η πληρωμή μπορεί να περάσει και
// πάει στον σωστό λογαριασμό: ελληνικό κινητό, ποσό μέσα στο ημερήσιο όριο,
// ενοικιαστής χωρίς άλλον IBAN.
import { irisMobile, irisProblem, irisFor, irisFits, irisDetailsText, IRIS_DAY_MAX } from './iris'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }
const IBAN = 'GR1601101250000000012300695'
const payee = { iban: IBAN, iris_phone: '6941234567' }

ok('κενά και κωδικός χώρας', irisMobile('+30 694 123 4567') === '6941234567')
ok('σταθερό: όχι', irisMobile('210 555 0002') === null)
ok('λίγα ψηφία: όχι', irisMobile('69412345') === null)
ok('ξένο κινητό: όχι', irisMobile('+44 7700 900123') === null)
ok('κενό πεδίο: κανένα σφάλμα', irisProblem('  ') === null)
ok('λάθος κινητό: σφάλμα', !!irisProblem('12345'))

ok('χωρίς IBAN ενοικιαστή', irisFor(null, payee, 650) === '6941234567')
ok('ίδιος IBAN με κενά', irisFor('gr16 0110 1250 0000 0001 2300 695', payee, 650) === '6941234567')
ok('ΑΛΛΟΣ IBAN: δεν προτείνεται', irisFor('GR1402600000000000000000123', payee, 650) === null)
ok('χωρίς κινητό', irisFor(null, { iban: IBAN, iris_phone: null }, 650) === null)
ok('χωρίς λογαριασμό είσπραξης', irisFor(null, null, 650) === null)
ok('στο όριο: ναι', irisFits(IRIS_DAY_MAX))
ok('πάνω από το όριο: όχι', irisFor(null, payee, IRIS_DAY_MAX + 0.01) === null)
ok('μηδέν: όχι', !irisFits(0))

ok('κείμενο: κινητό, ποσό με κόμμα, αιτιολογία συνεχόμενη',
  irisDetailsText({ phone: '6941234567', amount: 650, rf: 'RF20 2612 ABCD' }, { phone: 'Κινητό', amount: 'Ποσό', reference: 'Αιτιολογία' })
  === 'Κινητό: 6941234567\nΠοσό: 650,00\nΑιτιολογία: RF202612ABCD')

console.log(`iris.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
