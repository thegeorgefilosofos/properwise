// npx tsx app/accountant/workspace/clientLinkWords.test.ts
//
// Η ΚΑΡΤΑ «Ο ΣΥΝΔΕΣΜΟΣ ΣΟΥ ΓΙΑ ΠΕΛΑΤΕΣ» ΛΕΕΙ ΤΟ ΙΔΙΟ ΣΤΙΣ ΔΥΟ ΓΛΩΣΣΕΣ. Ίδια
// κλειδιά στο ελληνικό και στο αγγλικό λεξικό, πληθυντικοί σωστοί, κανένα
// κόμμα πριν από «και». Το στιγμιότυπο του /logistes διαβάζει το ίδιο
// αρχείο λέξεων με την κάρτα.
import { readFileSync } from 'node:fs'
import { CLIENT_LINK_EL } from './clientLinkWords'
import { ACCOUNTANT_EN } from '@/lib/i18n/en/app/accountant'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const EN = ACCOUNTANT_EN.clientLink
ok('ίδια κλειδιά στα δύο λεξικά', Object.keys(CLIENT_LINK_EL).sort().join() === Object.keys(EN).sort().join())
ok('ίδιος τύπος σε κάθε κλειδί', Object.keys(CLIENT_LINK_EL).every(k => typeof (CLIENT_LINK_EL as unknown as Record<string, unknown>)[k] === typeof (EN as unknown as Record<string, unknown>)[k]))

const L = CLIENT_LINK_EL
ok('κανένα αποτέλεσμα: λέγεται με λέξεις', L.byLink(0, 0) === 'Με τον σύνδεσμο: καμία εγγραφή ακόμη.' && L.byEmail(0, 0, 0) === 'Με email: καμία πρόσκληση ακόμη.')
ok('ενικός', L.byLink(1, 1) === 'Με τον σύνδεσμο: 1 εγγραφή, 1 με ακίνητο και έγγραφο.' && L.byEmail(1, 1, 1) === 'Με email: 1 πρόσκληση, 1 δεκτή, 1 περιμένει.')
ok('πληθυντικός', L.byLink(4, 2) === 'Με τον σύνδεσμο: 4 εγγραφές, 2 με ακίνητο και έγγραφο.' && L.byEmail(12, 5, 6) === 'Με email: 12 προσκλήσεις, 5 δεκτές, 6 περιμένουν.')
ok('αγγλικά: ενικός και πληθυντικός', EN.byLink(1, 0) === 'By link: 1 sign-up, 0 with a property and a document.' && EN.byEmail(2, 1, 1) === 'By email: 2 invitations, 1 accepted, 1 waiting.')
ok('το όνομα του γραφείου όπως δόθηκε', L.firmShown('Γραφείο Χ').includes('«Γραφείο Χ»') && EN.firmShown('Firm X').includes('“Firm X”'))

const all = JSON.stringify(Object.values(L).map(v => (typeof v === 'function' ? (v as (...a: number[]) => string)(3, 2, 1) : v)))
ok('κανένα κόμμα πριν από «και»', !/,\s+κα[ιί][\s,.]/.test(all))
ok('καμία μεγάλη παύλα', !all.includes('\u2014'))
ok('η κάρτα και το /logistes διαβάζουν το ίδιο αρχείο λέξεων',
  readFileSync('app/accountant/workspace/ClientLink.tsx', 'utf8').includes("from './clientLinkWords'")
  && readFileSync('app/logistes/page.tsx', 'utf8').includes("from '../accountant/workspace/clientLinkWords'"))

console.log(`${fail ? '✗' : '✓'} λέξεις του συνδέσμου για πελάτες: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
