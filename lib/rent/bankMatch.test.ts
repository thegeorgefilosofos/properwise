// npx tsx lib/rent/bankMatch.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Από το αντίγραφο κίνησης στο «Εξοφλήθηκε», με τρία κλειδιά και
// με αυτή τη σειρά εμπιστοσύνης:
//   1. RF: η αναφορά της δόσης βρέθηκε στην αιτιολογία. Αν και το ποσό είναι
//      ίσο, η αντιστοίχιση είναι βέβαιη.
//   2. Ποσό και όνομα: ίδιο ποσό και ο πληρωτής είναι ο ενοικιαστής (ελληνικά ή
//      λατινικά, σε όποια σειρά). Βέβαιη.
//   3. Μόνο ποσό, κοντά στην προθεσμία: πρόταση, που επιβεβαιώνει ο ιδιοκτήτης.
// Ό,τι δεν ταιριάζει μένει «χωρίς αντιστοίχιση» και ανατίθεται με ένα πάτημα.
// Μια χρέωση (αρνητικό ποσό) δεν είναι ποτέ ενοίκιο.
import { matchStatement, samePayer, type ExpectedRent } from './bankMatch'
import type { StatementLine } from './statement'
import { rentRf, groupRf } from './reference'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

let seq = 0
const line = (date: string, amount: number, text: string, payer = ''): StatementLine =>
  ({ date, amount, text, payer, raw: text, key: `k${++seq}`, row: seq })

const exp = (id: string, amount: number, dueDate: string, tenant: string, y = 2026, m = 12): ExpectedRent =>
  ({ id, amount, dueDate, rf: rentRf(id, y, m), tenantName: tenant, label: `${tenant} ${m}/${y}` })

// ── Ονόματα ────────────────────────────────────────────────────────────────
ok('ελληνικά → λατινικά', samePayer('Γεώργιος Παπαδόπουλος', 'PAPADOPOULOS GEORGIOS'))
ok('σειρά λέξεων δεν μετρά', samePayer('Νίκος Δοκιμαστικός', 'ΔΟΚΙΜΑΣΤΙΚΟΣ ΝΙΚΟΣ'))
ok('χ ως ch ή h', samePayer('Χρήστος Δοκιμής', 'HRISTOS DOKIMIS'))
ok('μπ ως b', samePayer('Ελένη Μπαλτά', 'BALTA ELENI'))
ok('ου ως ou ή u', samePayer('Ελένη Δουκάκη', 'DUKAKI ELENI'))
ok('μόνο το μικρό όνομα δεν αρκεί', !samePayer('Γεώργιος Παπαδόπουλος', 'GEORGIOS ALLOS'))
ok('κενός πληρωτής δεν ταιριάζει', !samePayer('Γεώργιος Παπαδόπουλος', ''))
ok('επώνυμο μόνο, μοναδικό: ταιριάζει', samePayer('Γεώργιος Παπαδόπουλος', 'PAPADOPOULOS'))

// ── 1. RF ─────────────────────────────────────────────────────────────────
{
  const e = [exp('a1', 650, '2026-12-01', 'Νίκος Δοκιμαστικός'), exp('a2', 650, '2026-12-01', 'Ελένη Παράδειγμα')]
  const r = matchStatement([line('2026-12-03', 650, `ΕΜΒΑΣΜΑ ${groupRf(e[1].rf)}`, 'ΚΑΠΟΙΟΣ ΑΛΛΟΣ')], e)
  ok('RF: βρίσκει τη σωστή δόση ανάμεσα σε δύο ίδιου ποσού', r.matches.length === 1 && r.matches[0].expectedId === 'a2')
  ok('RF: τρόπος rf, βέβαιη', r.matches[0].by === 'rf' && r.matches[0].sure)
  const r2 = matchStatement([line('2026-12-03', 600, `${e[0].rf}`)], e)
  ok('RF με άλλο ποσό: αντιστοίχιση, όχι βέβαιη (μερική πληρωμή;)', r2.matches.length === 1 && r2.matches[0].by === 'rf' && !r2.matches[0].sure)
  const r3 = matchStatement([line('2026-12-03', 650, e[0].rf.toLowerCase())], e)
  ok('RF με πεζά', r3.matches[0]?.expectedId === 'a1')
  const r4 = matchStatement([line('2026-12-03', -650, e[0].rf)], e)
  ok('χρέωση με RF δεν είναι ενοίκιο', r4.matches.length === 0 && r4.unmatched.length === 0)
}

// ── 2. Ποσό και όνομα ─────────────────────────────────────────────────────
{
  const e = [exp('b1', 480, '2026-12-01', 'Ελένη Παράδειγμα'), exp('b2', 480, '2026-12-01', 'Νίκος Δοκιμαστικός')]
  const r = matchStatement([line('2026-12-05', 480, 'ΕΙΣΕΡΧΟΜΕΝΟ IRIS', 'DOKIMASTIKOS NIKOS')], e)
  ok('όνομα: διαλέγει τον σωστό ενοικιαστή ανάμεσα σε δύο ίδιου ποσού', r.matches[0]?.expectedId === 'b2' && r.matches[0].by === 'name' && r.matches[0].sure)
  const r2 = matchStatement([line('2026-12-05', 470, 'ΕΙΣΕΡΧΟΜΕΝΟ', 'DOKIMASTIKOS NIKOS')], e)
  ok('όνομα με άλλο ποσό: όχι', r2.matches.length === 0 && r2.unmatched.length === 1)
  const r3 = matchStatement([line('2026-12-05', 480, 'ΕΜΒΑΣΜΑ ΑΠΟ ΔΟΚΙΜΑΣΤΙΚΟΣ ΝΙΚΟΣ')], e)
  ok('όνομα μέσα στην περιγραφή όταν δεν υπάρχει στήλη πληρωτή', r3.matches[0]?.expectedId === 'b2' && r3.matches[0].by === 'name')
}

// ── 3. Μόνο ποσό ──────────────────────────────────────────────────────────
{
  const e = [exp('c1', 700, '2026-12-01', 'Νίκος Δοκιμαστικός')]
  const r = matchStatement([line('2026-12-04', 700, 'ΜΕΤΑΦΟΡΑ', 'ΑΛΛΟ ΟΝΟΜΑ')], e)
  ok('ποσό κοντά στην προθεσμία: πρόταση', r.matches[0]?.by === 'amount' && !r.matches[0].sure)
  const r2 = matchStatement([line('2026-10-01', 700, 'ΜΕΤΑΦΟΡΑ')], e)
  ok('ποσό δύο μήνες μακριά: όχι', r2.matches.length === 0 && r2.unmatched.length === 1)
  const two = [exp('c1', 700, '2026-11-01', 'Α Β', 2026, 11), exp('c2', 700, '2026-12-01', 'Α Β')]
  const r3 = matchStatement([line('2026-12-02', 700, 'ΜΕΤΑΦΟΡΑ')], two)
  ok('ποσό: η πιο κοντινή προθεσμία', r3.matches[0]?.expectedId === 'c2')
}

// ── 4. Κάθε κίνηση και κάθε δόση μία φορά ────────────────────────────────
{
  const e = [exp('d1', 500, '2026-11-01', 'Νίκος Δοκιμαστικός', 2026, 11), exp('d2', 500, '2026-12-01', 'Νίκος Δοκιμαστικός')]
  const lines = [
    line('2026-11-02', 500, 'ΕΜΒΑΣΜΑ', 'DOKIMASTIKOS NIKOS'),
    line('2026-12-02', 500, 'ΕΜΒΑΣΜΑ', 'DOKIMASTIKOS NIKOS'),
    line('2026-12-03', 500, 'ΕΜΒΑΣΜΑ', 'DOKIMASTIKOS NIKOS'),
  ]
  const r = matchStatement(lines, e)
  ok('δύο μήνες, δύο κινήσεις, σωστό ζευγάρωμα', r.matches.length === 2
    && r.matches.find(m => m.expectedId === 'd1')?.line.date === '2026-11-02'
    && r.matches.find(m => m.expectedId === 'd2')?.line.date === '2026-12-02')
  ok('η τρίτη κίνηση μένει χωρίς αντιστοίχιση', r.unmatched.length === 1 && r.unmatched[0].date === '2026-12-03')
  // Η RF νικά το όνομα ακόμη κι αν η κίνηση με το όνομα ήρθε πρώτη.
  const r2 = matchStatement([line('2026-12-01', 500, 'ΕΜΒΑΣΜΑ', 'DOKIMASTIKOS NIKOS'), line('2026-12-02', 500, e[0].rf)], e)
  ok('η RF πάει πρώτη', r2.matches.find(m => m.expectedId === 'd1')?.by === 'rf' && r2.matches.find(m => m.expectedId === 'd2')?.by === 'name')
}

// ── 5. Ενα δεδομένο που δεν ταιριάζει δεν χάνεται ──────────────────────────
{
  const r = matchStatement([line('2026-12-05', 75, 'ΕΠΙΣΤΡΟΦΗ'), line('2026-12-05', -20, 'ΑΓΟΡΑ')], [])
  ok('χωρίς αναμενόμενα: η πίστωση μένει για ανάθεση', r.unmatched.length === 1 && r.unmatched[0].amount === 75)
  ok('οι χρεώσεις δεν προτείνονται για ενοίκιο', !r.unmatched.some(l => l.amount < 0))
}

console.log(`bankMatch.test.ts: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
