// npx tsx lib/core/iban.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Ο IBAN είσπραξης γράφεται μία φορά από τον ιδιοκτήτη και από
// εκεί πάει στο QR, στην πύλη και σε κάθε αίτημα πληρωμής. Ενα ψηφίο λάθος
// στέλνει το ενοίκιο σε ξένο λογαριασμό ή το γυρίζει πίσω. Ο έλεγχος mod 97
// (ISO 13616) πιάνει κάθε λάθος ενός ψηφίου και κάθε αντιμετάθεση δύο γειτονικών.
import { ibanCompact, isValidIban, ibanProblem } from './iban'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

// Το παράδειγμα της Τράπεζας της Ελλάδος για ελληνικό IBAN (δημόσιο, όχι λογαριασμός πελάτη).
const GOOD = 'GR1601101250000000012300695'

ok('έγκυρος ελληνικός', isValidIban(GOOD))
ok('με κενά και πεζά', isValidIban('gr16 0110 1250 0000 0001 2300 695'))
ok('compact βγάζει κενά και κάνει κεφαλαία', ibanCompact(' gr16 0110 1250 ') === 'GR1601101250')
ok('ένα ψηφίο λάθος: όχι', !isValidIban('GR1601101250000000012300696'))
ok('αντιμετάθεση γειτονικών: όχι', !isValidIban('GR1601101250000000012300659'))
ok('ελληνικός με 26 χαρακτήρες: όχι', !isValidIban('GR160110125000000001230069'))
ok('γράμματα στα ψηφία ελέγχου: όχι', !isValidIban('GRAB01101250000000012300695'))
ok('κενό: όχι', !isValidIban('') && !isValidIban(null) && !isValidIban(undefined))
// Γερμανικός (παράδειγμα του προτύπου): ισχύει ως IBAN αλλά δεν είναι ελληνικός.
ok('ξένος έγκυρος: IBAN ναι', isValidIban('DE89370400440532013000'))
ok('ξένος έγκυρος: η είσπραξη θέλει ελληνικό', ibanProblem('DE89370400440532013000') !== null)

// Το μήνυμα λέει ΤΙ φταίει, ώστε ο ιδιοκτήτης να διορθώσει χωρίς να μαντεύει.
ok('έγκυρος: κανένα πρόβλημα', ibanProblem(GOOD) === null)
ok('κενό: ζητείται', /Γράψε/.test(ibanProblem('') || ''))
ok('μήκος: λέει πόσοι χαρακτήρες', /27/.test(ibanProblem('GR160110125000000001230069') || ''))
ok('ψηφίο ελέγχου: λέει «έλεγχο»', /έλεγχο/.test(ibanProblem('GR1601101250000000012300696') || ''))
ok('ξένος: ζητά ελληνικό', /GR/.test(ibanProblem('DE89370400440532013000') || ''))
ok('παύλες ανάμεσα: δεκτές, όπως τις τυπώνουν κάποιες τράπεζες', ibanProblem('GR16-0110-1250-0000-0001-2300-695') === null)
ok('άλλα σύμβολα: όχι', ibanProblem('GR16*0110*1250*0000*0001*2300*695') !== null)

// ISO 7064 MOD 97-10: τα ψηφία ελέγχου είναι 02 έως 98. Το 00, το 01 και το 99
// δίνουν το ίδιο υπόλοιπο με το 97, το 98 και το 02, άρα περνούν το mod 97 αν
// δεν κοιταχτούν χωριστά. Ενας τέτοιος IBAN δεν υπάρχει.
{
  const bban = '01101250000000012300695'
  const withCheck = (cc: string) => `GR${cc}${bban}`
  const real = Array.from({ length: 97 }, (_, i) => String(i + 2).padStart(2, '0')).find(cc => isValidIban(withCheck(cc))) || ''
  ok(`ψηφία ελέγχου ${real} έγκυρα`, real === '16')
  // Για το 16 δεν υπάρχει δεύτερη γραφή· φτιάχνουμε BBAN που δίνουν 02, 97 και 98.
  const find = (want: string) => {
    for (let n = 0; n < 5000; n++) {
      const b = String(n).padStart(23, '0')
      const d = [...(b + 'GR00')].map(c => (c >= 'A' && c <= 'Z' ? String(c.charCodeAt(0) - 55) : c)).join('')
      let r = 0; for (const x of d) r = (r * 10 + Number(x)) % 97
      if (String(98 - r).padStart(2, '0') === want) return b
    }
    return ''
  }
  const b02 = find('02'), b98 = find('98'), b97 = find('97')
  ok('υπάρχει BBAN με 02, 97 και 98', !!b02 && !!b98 && !!b97 && isValidIban(`GR02${b02}`) && isValidIban(`GR98${b98}`) && isValidIban(`GR97${b97}`))
  ok('ψηφία ελέγχου 99 (ίδιο υπόλοιπο με 02): όχι', !isValidIban(`GR99${b02}`))
  ok('ψηφία ελέγχου 00 (ίδιο υπόλοιπο με 97): όχι', !isValidIban(`GR00${b97}`))
  ok('ψηφία ελέγχου 01 (ίδιο υπόλοιπο με 98): όχι', !isValidIban(`GR01${b98}`))
  ok('ψηφία ελέγχου 99: το μήνυμα λέει «έλεγχο»', /έλεγχο/.test(ibanProblem(`GR99${b02}`) || ''))
}

console.log(`iban.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
