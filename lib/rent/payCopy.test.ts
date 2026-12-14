// npx tsx lib/rent/payCopy.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Χωρίς QR, ο ενοικιαστής αντιγράφει. Τα στοιχεία μπαίνουν με τη
// σειρά που τα ζητούν οι φόρμες μεταφοράς: δικαιούχος, IBAN, ποσό, αιτιολογία.
//   · IBAN χωρίς κενά: επικολλάται σε πεδίο που δέχεται μόνο 27 χαρακτήρες.
//   · Ποσό με κόμμα και ΧΩΡΙΣ χωριστικό χιλιάδων: «1250,05». Με ελληνικό
//     πληκτρολόγιο το κόμμα είναι η υποδιαστολή. Το «1.250,05» κινδυνεύει να
//     διαβαστεί 1,25. Οδηγία τράπεζας για το χωριστικό δεν βρέθηκε· το QR
//     κουβαλά το ποσό σε μορφή μηχανής (EUR1250.05) και δεν εξαρτάται από αυτό.
//   · Αιτιολογία: η RF συνεχόμενη, χωρίς κενά.
import { copyAmount, payDetailsText } from './payCopy'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

ok('650 → 650,00', copyAmount(650) === '650,00')
ok('487,5 → 487,50', copyAmount(487.5) === '487,50')
ok('χωρίς χωριστικό χιλιάδων', copyAmount(1250.05) === '1250,05')
ok('στρογγυλοποίηση στα λεπτά', copyAmount(10.005) === '10,01' || copyAmount(10.005) === '10,00')

const t = payDetailsText({ beneficiary: 'Μαρία Δοκιμή', iban: 'GR16 0110 1250 0000 0001 2300 695', amount: 650, rf: 'RF20 2612 ABCD' })
const lines = t.split('\n')
ok('τέσσερις γραμμές', lines.length === 4)
ok('σειρά: δικαιούχος', lines[0] === 'Δικαιούχος: Μαρία Δοκιμή')
ok('σειρά: IBAN χωρίς κενά', lines[1] === 'IBAN: GR1601101250000000012300695')
ok('σειρά: ποσό με κόμμα', lines[2] === 'Ποσό: 650,00')
ok('σειρά: αιτιολογία συνεχόμενη', lines[3] === 'Αιτιολογία: RF202612ABCD')
const en = payDetailsText({ beneficiary: null, iban: 'GR1601101250000000012300695', amount: 5, rf: '' }, { beneficiary: 'Beneficiary', iban: 'IBAN', amount: 'Amount', reference: 'Reference' })
ok('χωρίς δικαιούχο και RF: δύο γραμμές', en === 'IBAN: GR1601101250000000012300695\nAmount: 5,00')

console.log(`payCopy.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
