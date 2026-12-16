// npx tsx lib/accounting/net.test.ts
//
// ΕΝΑ ΚΑΘΑΡΟ ΣΕ ΕΠΙΣΚΟΠΗΣΗ ΚΑΙ ΛΟΓΙΣΤΙΚΗ (έλεγχος βαθμολόγησης, 16/12/2026).
// Για το ίδιο βραχυχρόνιο ακίνητο η Επισκόπηση έγραφε «Καθαρό μετά τον φόρο»
// 2.104,09€ και η Λογιστική «Καθαρό πριν από το δάνειο» 1.676,09€. Η διαφορά
// ήταν ακριβώς ο ΕΝΦΙΑ (428,00€): η Επισκόπηση δεν τον αφαιρούσε. Τώρα και οι
// δύο οθόνες περνούν από το `netAfterTax`, με την ίδια ετικέτα.
import { netAfterTax, enfiaNotRecorded } from './net'
import { incomeStatement } from './statement'
import { NET_LABELS } from '../facts/labels'

let pass = 0, fail = 0
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? ` (${d})` : '')) } }

// Τα ποσά του πάγκου (στιγμιότυπα accounting-390 και overview-390, 16/12/2026).
// Ο φόρος εισοδήματος δίνεται ρητά: είναι το μερίδιο του χαρτοφυλακίου.
const income = 6680, expenses = 1890, fees = 1058.40, incomeTax = 1627.51, enfia = 428, loan = 11067.58

const acct = incomeStatement({
  regime: 'individual_shortterm', grossIncome: income, enfia, enfiaBasis: 'lastYear',
  overrideIncomeTax: incomeTax, otherCashExpenses: expenses + fees, loanPrincipal: loan,
})
const overview = netAfterTax({ income, expenses, fees, incomeTax, propertyTaxes: enfia })

ok('η Λογιστική: 6.680,00 − 1.627,51 − 428,00 − 2.948,40 = 1.676,09', acct.netBeforeLoan === 1676.09, String(acct.netBeforeLoan))
ok('η Επισκόπηση βγάζει το ίδιο καθαρό με τη Λογιστική', overview === acct.netBeforeLoan, `Επισκόπηση ${overview} · Λογιστική ${acct.netBeforeLoan}`)
const line = acct.lines.find(l => l.key === 'netBeforeLoan')
ok('η γραμμή της Λογιστικής έχει την ετικέτα της Επισκόπησης', line?.label === NET_LABELS.el.afterTax, line?.label)
ok('η ετικέτα της κορυφής ξεκινά με την ίδια', NET_LABELS.el.afterTaxYear(2026).startsWith(NET_LABELS.el.afterTax))
ok('χωρίς ΕΝΦΙΑ ο ΕΝΦΙΑ δεν αφαιρείται', netAfterTax({ income: 100, expenses: 10, incomeTax: 5 }) === 85)

// Ο ΕΝΦΙΑ που καταχωρήθηκε ήδη ως δαπάνη δεν αφαιρείται δεύτερη φορά: η
// Λογιστική βγάζει τη δαπάνη «ΕΝΦΙΑ» από τις δαπάνες, η Επισκόπηση την κρατά
// στις «Δαπάνες έτους» και αφαιρεί μόνο ό,τι λείπει.
ok('χωρίς δαπάνη ΕΝΦΙΑ: όλο το ετήσιο', enfiaNotRecorded(428, [{ category: 'Νερό', amount: 57 }]) === 428)
ok('με δόσεις ως δαπάνη: μόνο το υπόλοιπο', enfiaNotRecorded(428, [{ category: 'ΕΝΦΙΑ', amount: 35.67 }, { category: 'ΕΝΦΙΑ', amount: 35.67 }]) === 356.66)
ok('ποτέ αρνητικό', enfiaNotRecorded(100, [{ category: 'ΕΝΦΙΑ', amount: 150 }]) === 0)

console.log(fail === 0 ? `✓ net: ${pass} έλεγχοι πέρασαν` : `✗ net: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
