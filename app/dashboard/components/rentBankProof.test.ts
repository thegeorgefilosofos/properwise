// npx tsx app/dashboard/components/rentBankProof.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Η απόδειξη είσπραξης μέσω τράπεζας έχει τα στοιχεία της κίνησης
// όπως ήρθαν από το αντίγραφο. Ό,τι έγραψε ο πληρωτής δεν γίνεται ποτέ HTML.
// Και λέει ότι δεν είναι παραστατικό της τράπεζας ούτε μεσολάβηση πληρωμής.
import { proofHtml, MATCHED_BY } from './rentBankProof'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const base = {
  beneficiary: 'Μαρία Δοκιμή', iban: 'GR1601101250000000012300695', tenant: 'Νίκος Δοκιμαστικός',
  property: 'Διαμέρισμα δοκιμής', period: 'Δεκέμβριος 2026', dueDate: '2026-12-01', amount: 650,
  bookedOn: '2026-12-03', payer: 'DOKIMASTIKOS NIKOS', reference: 'ΕΙΣΕΡΧΟΜΕΝΟ ΕΜΒΑΣΜΑ', rf: 'RF00TEST', matchedBy: 'rf',
}
const h = proofHtml(base)

ok('τίτλος', h.includes('Απόδειξη είσπραξης ενοικίου μέσω τράπεζας'))
ok('ποσό με μορφή οθόνης', h.includes('650,00'))
ok('IBAN σε τετράδες', h.includes('GR16 0110 1250 0000 0001 2300 695'))
ok('πληρωτής όπως στο αντίγραφο', h.includes('DOKIMASTIKOS NIKOS'))
ok('ημερομηνία πίστωσης, όπως σε κάθε αναφορά', h.includes('03 Δεκεμβρίου 2026'))
ok('τρόπος αντιστοίχισης', h.includes(MATCHED_BY.rf))
ok('λέει ότι δεν μεσολαβούμε', h.includes('δεν μεσολαβεί στην πληρωμή') && h.includes('δεν κρατά χρήματα'))
const x = proofHtml({ ...base, payer: '<img src=x onerror=alert(1)>', reference: '"><script>' })
ok('ό,τι ήρθε από το αρχείο δεν γίνεται HTML', !x.includes('<img src=x') && !x.includes('<script>"') && !/<script>(?!window)/.test(x.replace(/<script>window[\s\S]*$/, '')))
ok('χωρίς πληρωτή: το λέει', proofHtml({ ...base, payer: null }).includes('Δεν αναγράφεται'))
ok('άγνωστος τρόπος: ανάθεση', proofHtml({ ...base, matchedBy: 'xyz' }).includes(MATCHED_BY.manual))
ok('μία μεταφορά για δύο μήνες: λέει ποιον άλλο κάλυψε', proofHtml({ ...base, amount: 1300, alsoCovers: ['Νοέμβριος 2026'] }).includes('Νοέμβριος 2026'))
ok('ένας μήνας: καμία γραμμή «και»', !h.includes('εξόφλησε και'))

console.log(`rentBankProof.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
