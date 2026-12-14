// npx tsx lib/rent/statement.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Ο ιδιοκτήτης ανεβάζει το αντίγραφο κίνησης όπως το κατέβασε από
// το e-banking. Κάθε τράπεζα το γράφει αλλιώς: χωριστές στήλες Χρέωση και
// Πίστωση, ένα ποσό με πρόσημο, ποσό με στήλη «Χ/Π», τίτλοι πάνω από την
// κεφαλίδα, ελληνικά ή αγγλικά ονόματα στηλών, CSV ή Excel.
//
// ΤΑ ΑΡΧΕΙΑ ΕΙΝΑΙ ΣΥΝΘΕΤΙΚΑ (lib/rent/fixtures). Αντίγραφα κίνησης από
// Eurobank, Alpha, Πειραιώς και Εθνική δεν υπήρχαν διαθέσιμα και πραγματικό
// αντίγραφο δεν μπαίνει ποτέ σε δημόσιο αποθετήριο. Τα τέσσερα υποδείγματα
// καλύπτουν τα σχήματα που περιγράφει η παράγραφος από πάνω. Οταν ένα αρχείο
// δεν αναγνωρίζεται, ο ιδιοκτήτης διαλέγει τις στήλες μόνος του (`mapping`).
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import XLSX from 'xlsx-js-style'
import { readStatement, guessMapping, mappingReady, type Mapping } from './statement'
import { readSheetAsCsv } from '../core/readSheet'
import { rentRf, groupRf } from './reference'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const here = dirname(fileURLToPath(import.meta.url))
const RF_A = rentRf('7f3a9c12-4b8e-4d21-9e0f-123456789abc', 2026, 12)
const fixture = (name: string) => readFileSync(join(here, 'fixtures', name), 'utf8')
  .replaceAll('__RF_A_SPACED__', groupRf(RF_A)).replaceAll('__RF_A__', RF_A)

async function main() {
  // ── 1. Χωριστές στήλες Χρέωση / Πίστωση, «;», ποσά 1.650,00 ──────────────
  {
    const r = readStatement(fixture('ypodeigma-1-xreosi-pistosi.csv'))
    ok('1: αναγνωρίστηκε χωρίς αντιστοίχιση στηλών', !r.needsMapping)
    ok('1: τέσσερις κινήσεις', r.lines.length === 4)
    const [a, b, c] = r.lines
    ok('1: πίστωση θετική', a.amount === 650)
    ok('1: χρέωση αρνητική', b.amount === -42.3)
    ok('1: ημερομηνία συναλλαγής, όχι αξίας, σε ISO', a.date === '2026-12-03')
    ok('1: η RF της αιτιολογίας μπαίνει στο κείμενο', a.text.includes(RF_A))
    ok('1: πληρωτής από «Επωνυμία Εντολέα»', a.payer === 'ΔΟΚΙΜΑΣΤΙΚΟΣ ΝΙΚΟΣ')
    ok('1: πληρωτής με λατινικά', c.payer === 'PARADEIGMA ELENI')
    ok('1: το υπόλοιπο δεν γίνεται ποτέ ποσό', r.lines.every(l => l.amount !== 1650 && l.amount !== 1607.7))
    ok('1: κάθε κίνηση έχει αποτύπωμα', r.lines.every(l => l.key.length > 0) && new Set(r.lines.map(l => l.key)).size === 4)
  }

  // ── 2. Ενα ποσό με πρόσημο, κόμμα, εισαγωγικά, δεκαδικά με τελεία ───────
  {
    const r = readStatement(fixture('ypodeigma-2-ena-poso.csv'))
    ok('2: αναγνωρίστηκε', !r.needsMapping && r.lines.length === 2)
    ok('2: 650.00 → 650', r.lines[0].amount === 650)
    ok('2: -80.10 → -80,1', r.lines[1].amount === -80.1)
    ok('2: RF με κενά μένει στο κείμενο', r.lines[0].text.includes(groupRf(RF_A)))
    ok('2: χωρίς στήλη πληρωτή, κενός πληρωτής', r.lines[0].payer === '')
  }

  // ── 3. Τίτλοι πάνω από την κεφαλίδα, ποσό χωρίς πρόσημο και στήλη Χ/Π ───
  {
    const text = fixture('ypodeigma-3-xp-titloi.csv')
    ok('3: η κεφαλίδα βρίσκεται κάτω από τους τίτλους', readStatement(text).headers[0] === 'Α/Α')
    const r = readStatement(text)
    ok('3: αναγνωρίστηκε', !r.needsMapping && r.lines.length === 2)
    ok('3: Π → πίστωση', r.lines[0].amount === 650)
    ok('3: Χ → χρέωση', r.lines[1].amount === -2)
    ok('3: ημερομηνία με τελείες', r.lines[0].date === '2026-12-03')
    ok('3: «Αντισυμβαλλόμενος» είναι πληρωτής', r.lines[0].payer === 'DOKIMASTIKOS NIKOS')
    ok('3: ο αύξων αριθμός δεν γίνεται ποσό', r.mapping.amount !== 0)
  }

  // ── 4. Excel με αγγλικές στήλες: διαβάζεται στη συσκευή ──────────────────
  {
    const ws = XLSX.utils.aoa_to_sheet([
      ['Booking date', 'Value date', 'Details', 'Counterparty name', 'Debit', 'Credit', 'Balance'],
      [new Date(Date.UTC(2026, 11, 3)), new Date(Date.UTC(2026, 11, 3)), `SEPA INSTANT ${RF_A}`, 'DOKIMASTIKOS NIKOS', '', 650, 1650],
      [new Date(Date.UTC(2026, 11, 4)), new Date(Date.UTC(2026, 11, 4)), 'CARD PURCHASE', '', 12.5, '', 1637.5],
    ], { cellDates: true })
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Κινήσεις')
    const bytes = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const file = new File([bytes], 'kiniseis.xlsx')
    const csv = await readSheetAsCsv(file)
    const r = readStatement(csv)
    ok('4: Excel αναγνωρίστηκε', !r.needsMapping && r.lines.length === 2)
    ok('4: πίστωση 650', r.lines[0].amount === 650)
    ok('4: χρέωση 12,5', r.lines[1].amount === -12.5)
    ok('4: ημερομηνία από κελί ημερομηνίας', r.lines[0].date === '2026-12-03')
    ok('4: πληρωτής από Counterparty', r.lines[0].payer === 'DOKIMASTIKOS NIKOS')
    ok('4: RF στο κείμενο', r.lines[0].text.includes(RF_A))
  }

  // ── 5. Αγνωστες στήλες: ζητείται αντιστοίχιση και μετά διαβάζεται ────────
  {
    const text = 'Στήλη Α;Στήλη Β;Στήλη Γ;Στήλη Δ\n03/12/2026;ΕΜΒΑΣΜΑ;650,00;ΝΙΚΟΣ\n04/12/2026;ΑΓΟΡΑ;-5,00;\n'
    const r = readStatement(text)
    ok('5: άγνωστες στήλες → ζητά αντιστοίχιση', r.needsMapping)
    ok('5: δίνει τις επικεφαλίδες για τις επιλογές', r.headers.join('|') === 'Στήλη Α|Στήλη Β|Στήλη Γ|Στήλη Δ')
    const m: Mapping = { ...r.mapping, date: 0, text: [1], amount: 2, payer: 3 }
    ok('5: η αντιστοίχιση του χρήστη είναι πλήρης', mappingReady(m))
    const r2 = readStatement(text, m)
    ok('5: με αντιστοίχιση διαβάζεται', !r2.needsMapping && r2.lines.length === 2 && r2.lines[0].amount === 650 && r2.lines[0].payer === 'ΝΙΚΟΣ')
  }

  // ── 6. Ακρες ─────────────────────────────────────────────────────────────
  ok('κενό αρχείο: τίποτα', readStatement('').lines.length === 0)
  ok('μόνο κεφαλίδα: τίποτα', readStatement('Ημερομηνία;Περιγραφή;Ποσό\n').lines.length === 0)
  {
    const r = readStatement('Ημερομηνία;Περιγραφή;Ποσό\n03/12/2026;Α;650,00\nΣΥΝΟΛΟ;;\n04/12/2026;Β;abc\n')
    ok('γραμμή χωρίς ποσό μετριέται, δεν χάνεται σιωπηλά', r.lines.length === 1 && r.unreadable === 2)
  }
  {
    // Δύο ίδιες κινήσεις την ίδια ημέρα είναι δύο κινήσεις.
    const r = readStatement('Ημερομηνία;Περιγραφή;Ποσό\n03/12/2026;ΕΜΒΑΣΜΑ;650,00\n03/12/2026;ΕΜΒΑΣΜΑ;650,00\n')
    ok('ίδιες γραμμές: δύο αποτυπώματα', r.lines.length === 2 && r.lines[0].key !== r.lines[1].key)
  }
  {
    // Η ΙΔΙΑ κίνηση σε δύο αντίγραφα: ένα με στήλη υπολοίπου και ποσό «650,00»,
    // ένα (π.χ. από Excel, ή άλλο διάστημα) χωρίς υπόλοιπο και με «650.00». Το
    // αποτύπωμα πρέπει να είναι ίδιο, αλλιώς το δεύτερο ανέβασμα την ξαναπροτείνει
    // για άλλον μήνα και μία πίστωση εξοφλεί δύο.
    const a = readStatement('Ημερομηνία;Περιγραφή;Εντολέας;Ποσό;Υπόλοιπο\n03/12/2026;ΕΜΒΑΣΜΑ  ΕΝΟΙΚΙΟ;DOKIMASTIKOS NIKOS;650,00;2.087,70\n')
    const b = readStatement('Date,Description,Payer,Amount\n2026-12-03,"εμβασμα ενοικιο",DOKIMASTIKOS NIKOS,650.00\n')
    ok('ίδια κίνηση σε δύο αντίγραφα: ίδιο αποτύπωμα', a.lines.length === 1 && b.lines.length === 1 && a.lines[0].key === b.lines[0].key)
  }
  ok('guessMapping: «Πίστωση» χωρίς «Ποσό»', guessMapping(['Ημερομηνία', 'Περιγραφή', 'Πίστωση']).credit === 2)

  console.log(`statement.test.ts: ${pass} passed, ${fail} failed`)
  if (fail) process.exit(1)
}
void main()
