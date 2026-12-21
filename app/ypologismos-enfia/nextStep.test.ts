// npx tsx app/ypologismos-enfia/nextStep.test.ts
//
// ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ ΔΙΠΛΑ ΣΤΟ ΑΠΟΤΕΛΕΣΜΑ. Μετρημένο στα 390 (21/12/2026): το
// «Ξεκίνα» καθόταν 900 εικονοστοιχεία κάτω από τον αριθμό του ΕΝΦΙΑ, πίσω από
// το «Τι δεν περιλαμβάνει» και το υποσέλιδο του χαρτιού. Ο επισκέπτης που
// μόλις είδε τις δόσεις του δεν έβλεπε πουθενά ότι μπορεί να του τις θυμίζουμε.
// Τώρα η πρόσκληση έρχεται αμέσως μετά τον πίνακα των δόσεων, πριν από τα
// δευτερεύοντα και ο τίτλος της λέει τι κερδίζει με αυτόν τον υπολογισμό.
import { readFileSync } from 'node:fs'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const src = readFileSync('app/ypologismos-enfia/EnfiaCalculator.tsx', 'utf8')
const at = (s: string) => src.indexOf(s)
const cta = at('<ToolCtaHref.Provider')
ok('η πρόσκληση υπάρχει μία φορά', cta > 0 && src.indexOf('<ToolCtaHref.Provider', cta + 1) === -1)
ok('μετά τον πίνακα των δόσεων', at('<Instalments ') > 0 && at('<Instalments ') < cta)
ok('πριν από το «Τι δεν περιλαμβάνει»', cta < at('<details className="enfia-not"'))
ok('και πριν από το υποσέλιδο του χαρτιού', cta < at('<ToolPaperFoot'))

const page = readFileSync('app/ypologismos-enfia/page.tsx', 'utf8')
const title = /<ToolCta[\s\S]*?title="([^"]+)"/.exec(page)?.[1] ?? ''
ok('ο τίτλος λέει το όφελος: υπενθύμιση πριν από τη δόση', /υπενθύμιση/i.test(title) && /δόση/.test(title))
ok('κανένα ψηφίο γραμμένο με το χέρι στην πρόσκληση', !/\d/.test(title))

console.log(`${fail ? '✗' : '✓'} ΕΝΦΙΑ, το επόμενο βήμα: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
