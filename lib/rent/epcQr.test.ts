// npx tsx lib/rent/epcQr.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Το QR πληρωμής ακολουθεί το EPC069-12 («Quick Response Code:
// Guidelines to Enable Data Capture for the Initiation of a SEPA Credit
// Transfer», European Payments Council). Είναι κείμενο σε γραμμές με σταθερή
// σειρά. Μία γραμμή παραπάνω ή λιγότερο και η εφαρμογή της τράπεζας διαβάζει
// τον IBAN ως όνομα. Γι' αυτό ελέγχεται κάθε γραμμή με τη θέση της.
import { epcPayload, EPC_MAX_BYTES, beneficiaryFor, requestIban } from './epcQr'
import { makeRf } from './reference'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const IBAN = 'GR1601101250000000012300695'
const rf = makeRf('2612ABCDEF0123')
const p = epcPayload({ name: 'Μαρία Δοκιμή', iban: 'gr16 0110 1250 0000 0001 2300 695', amount: 650, reference: rf }) || ''
const L = p.split('\n')

ok('1 σήμα', L[0] === 'BCD')
ok('2 έκδοση 002 (BIC προαιρετικό στον ΕΟΧ)', L[1] === '002')
ok('3 κωδικοποίηση 1 = UTF-8', L[2] === '1')
ok('4 ταυτότητα SCT', L[3] === 'SCT')
ok('5 BIC κενό', L[4] === '')
ok('6 δικαιούχος, ελληνικά όπως είναι', L[5] === 'Μαρία Δοκιμή')
ok('7 IBAN χωρίς κενά, κεφαλαία', L[6] === IBAN)
ok('8 ποσό EUR με τελεία και δύο δεκαδικά', L[7] === 'EUR650.00')
ok('9 σκοπός RENT (ISO 20022)', L[8] === 'RENT')
ok('10 δομημένη αναφορά RF', L[9] === rf)
ok('11 ελεύθερο κείμενο κενό όταν υπάρχει RF (ή το ένα ή το άλλο)', L.length === 10)
ok('χωρίς αλλαγή γραμμής στο τέλος', !p.endsWith('\n'))
ok('δεκαδικά: 1234.5 → EUR1234.50', (epcPayload({ name: 'Α', iban: IBAN, amount: 1234.5 }) || '').split('\n')[7] === 'EUR1234.50')
ok('ποσό με κόμμα δεν περνά ποτέ', !/EUR\d+,/.test(p))

// Χωρίς RF: η αιτιολογία πάει στη γραμμή 11 και η 10 μένει κενή.
const q = (epcPayload({ name: 'Α', iban: IBAN, amount: 10, text: 'Ενοίκιο Δεκεμβρίου' }) || '').split('\n')
ok('ελεύθερη αιτιολογία στη γραμμή 11', q[9] === '' && q[10] === 'Ενοίκιο Δεκεμβρίου')

// Ό,τι παραβιάζει το πρότυπο δεν γίνεται QR: καλύτερα κανένα QR παρά λάθος μεταφορά.
ok('άκυρος IBAN: κανένα QR', epcPayload({ name: 'Α', iban: 'GR1601101250000000012300696', amount: 10 }) === null)
ok('χωρίς δικαιούχο: κανένα QR', epcPayload({ name: '  ', iban: IBAN, amount: 10 }) === null)
ok('μηδενικό ποσό: κανένα QR', epcPayload({ name: 'Α', iban: IBAN, amount: 0 }) === null)
ok('αρνητικό ποσό: κανένα QR', epcPayload({ name: 'Α', iban: IBAN, amount: -5 }) === null)
ok('ποσό πάνω από 999999999.99: κανένα QR', epcPayload({ name: 'Α', iban: IBAN, amount: 1e9 }) === null)
ok('άκυρη RF: κανένα QR', epcPayload({ name: 'Α', iban: IBAN, amount: 10, reference: 'RF00ABC' }) === null)
ok('δικαιούχος κόβεται στους 70', (epcPayload({ name: 'Ω'.repeat(90), iban: IBAN, amount: 10 }) || '').split('\n')[5].length === 70)
ok('αιτιολογία κόβεται στους 140', ((epcPayload({ name: 'Α', iban: IBAN, amount: 10, text: 'x'.repeat(200) }) || '').split('\n')[10] || '').length === 140)
ok('αλλαγή γραμμής μέσα σε πεδίο δεν σπάει τη σειρά', (epcPayload({ name: 'Α\nΒ', iban: IBAN, amount: 10 }) || '').split('\n')[5] === 'Α Β')
const big = epcPayload({ name: 'Ω'.repeat(70), iban: IBAN, amount: 10, text: 'Ψ'.repeat(140) }) || ''
ok('όριο 331 byte σε UTF-8', new TextEncoder().encode(big).length <= EPC_MAX_BYTES && EPC_MAX_BYTES === 331)

// Ο δικαιούχος του QR είναι ο ΚΑΤΟΧΟΣ του λογαριασμού, όπως τον έγραψε ο
// ιδιοκτήτης. Η τράπεζα του ενοικιαστή τον ελέγχει με τον IBAN (επαλήθευση
// δικαιούχου, Κανονισμός (ΕΕ) 2024/886). Ενα «Ιδιοκτήτης» στη θέση του, ή το
// όνομα του λογαριασμού είσπραξης πάνω σε ΑΛΛΟΝ IBAN, βγάζει προειδοποίηση
// «δεν ταιριάζει» στον ενοικιαστή. Τότε κανένα QR: μένει η αντιγραφή.
{
  const payee = { iban: IBAN, beneficiary: 'Μαρία Δοκιμή' }
  ok('ίδιος IBAN: ο δικαιούχος του λογαριασμού', beneficiaryFor('gr16 0110 1250 0000 0001 2300 695', payee) === 'Μαρία Δοκιμή')
  ok('άλλος IBAN: κανένας δικαιούχος', beneficiaryFor('GR1402600000000000000000123', payee) === null)
  ok('χωρίς λογαριασμό είσπραξης: κανένας', beneficiaryFor(IBAN, null) === null)
  ok('κενό όνομα: κανένας', beneficiaryFor(IBAN, { iban: IBAN, beneficiary: '  ' }) === null)
}

{
  const payee = { iban: 'GR1601101250000000012300695', beneficiary: 'Ονοματεπώνυμο Ιδιοκτήτη' }
  ok('χωρίς IBAN ενοικιαστή: ο λογαριασμός είσπραξης', requestIban(null, payee) === payee.iban && requestIban('  ', payee) === payee.iban)
  ok('ο IBAN του ενοικιαστή προηγείται', requestIban('GR99', payee) === 'GR99' && requestIban(null, null) === '')
}
console.log(`epcQr.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
