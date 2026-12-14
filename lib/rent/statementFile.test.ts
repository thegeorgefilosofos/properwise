// npx tsx lib/rent/statementFile.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Πολλά ελληνικά e-banking κατεβάζουν CSV σε κωδικοσελίδα
// Windows-1253, όχι σε UTF-8. Διαβασμένο ως UTF-8, το «ΕΜΒΑΣΜΑ» γίνεται
// «�����» και κανένα όνομα πληρωτή δεν ταιριάζει. Το Excel διαβάζεται μέσα
// στη συσκευή (lib/core/readSheet.ts).
import { decodeStatementText, isSheetFile } from './statementFile'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const utf8 = new TextEncoder().encode('Ημερομηνία;Περιγραφή\n03/12/2026;ΕΜΒΑΣΜΑ\n')
ok('UTF-8 μένει ως έχει', decodeStatementText(utf8.buffer as ArrayBuffer).includes('ΕΜΒΑΣΜΑ'))
const bom = Uint8Array.from([0xef, 0xbb, 0xbf, ...utf8])
ok('UTF-8 με BOM: χωρίς BOM', !decodeStatementText(bom.buffer as ArrayBuffer).startsWith('﻿'))
// «ΕΜΒΑΣΜΑ» σε Windows-1253.
const w1253 = Uint8Array.from([0xc5, 0xcc, 0xc2, 0xc1, 0xd3, 0xcc, 0xc1])
ok('Windows-1253 → ελληνικά', decodeStatementText(w1253.buffer as ArrayBuffer) === 'ΕΜΒΑΣΜΑ')
ok('xlsx: φύλλο', isSheetFile('kiniseis.XLSX') && isSheetFile('a.xls'))
ok('csv: όχι φύλλο', !isSheetFile('kiniseis.csv') && !isSheetFile('kiniseis.txt'))

console.log(`statementFile.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
