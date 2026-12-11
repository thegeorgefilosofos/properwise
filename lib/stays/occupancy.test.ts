// npx tsx lib/stays/occupancy.test.ts
//
// ΠΛΗΡΟΤΗΤΑ ΧΑΡΤΟΦΥΛΑΚΙΟΥ: ΝΥΧΤΕΣ ΔΙΑ ΔΙΑΘΕΣΙΜΕΣ ΗΜΕΡΕΣ, ΟΧΙ ΜΕΣΟΣ ΟΡΟΣ ΠΟΣΟΣΤΩΝ.
// Ο πάγκος (κύμα 1) έγραφε «19,50%» ως μέσο όρο ποσοστών: ένα στούντιο με δύο
// διαθέσιμους μήνες ζύγιζε όσο ένα διαμέρισμα με δώδεκα.
import { portfolioOccupancy } from './occupancy'
import { fpWhole } from '../core/format'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

// 30 νύχτες σε 300 ημέρες και 45 σε 60: (30 + 45) / (300 + 60) = 75 / 360 = 20,83%.
// Ο μέσος όρος ποσοστών θα έδινε (10% + 75%) / 2 = 42,5%.
ok('Σνύχτες / Σδιαθέσιμες ημέρες', Math.abs((portfolioOccupancy([{ nights: 30, availableDays: 300 }, { nights: 45, availableDays: 60 }]) ?? 0) - 75 / 360 * 100) < 1e-9)
ok('χωρίς διαθέσιμες ημέρες: κανένα ποσοστό', portfolioOccupancy([{ nights: 0, availableDays: 0 }]) === null)
ok('χωρίς βραχυχρόνια: κανένα ποσοστό', portfolioOccupancy([]) === null)
ok('ακέραιο ποσοστό', fpWhole(75 / 360 * 100) === '21%')
ok('ακέραιο ποσοστό: το 19,5 γίνεται 20', fpWhole(19.5) === '20%')
ok('ακέραιο ποσοστό: χιλιάδες με τελεία', fpWhole(1234) === '1.234%')

console.log(fail === 0 ? `✓ occupancy: ${pass} έλεγχοι πέρασαν` : `✗ occupancy: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
