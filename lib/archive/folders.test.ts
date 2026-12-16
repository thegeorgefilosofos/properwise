// Τεστ για τους οκτώ φακέλους του Φακέλου ακινήτου και τη μέτρηση «αρχείο ή όχι».
import { readFileSync } from 'node:fs'
import { ARCHIVE_FOLDERS, folderOfKind, folderOfExpense, folderLabel, hasPaper, splitPaper, fillFromRecord, amountMismatch, mismatchText } from './folders'
import { folderTree } from './tree'
import { shelfChoices, shelfFolder, shelfPathOf, shelfForKind } from './shelves'
import { KINDS, kindOfShelf, kindOfText, kindOfExpense, BILL_KIND, archiveFileName } from './naming'
import { CATEGORIES as EXPENSE_CATEGORIES } from '../expenses/taxonomy'
import { ARCHIVE_CATEGORIES } from '../billing/documents'
import { isPeaText } from '../property/pea'
import { EXPENSE_MAP } from '../billing/parse'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }
const eq = (name: string, got: unknown, want: unknown) => ok(`${name}: «${String(got)}» αντί «${String(want)}»`, got === want)

// ── Οι οκτώ φάκελοι ──────────────────────────────────────────────────────
eq('οκτώ φάκελοι, με αυτή τη σειρά', ARCHIVE_FOLDERS.map(f => f.label).join(','),
  'Μίσθωση,Φόροι,Λογαριασμοί,Δαπάνες,Ασφάλιση,Ακίνητο,Εγγυήσεις,Φωτογραφίες')
const KEYS = new Set(ARCHIVE_FOLDERS.map(f => f.key))
ok('κάθε είδος του λεξιλογίου έχει φάκελο', KINDS.every(k => KEYS.has(folderOfKind(k))))
ok('κάθε ράφι έχει φάκελο', ARCHIVE_CATEGORIES.every(c => KEYS.has(shelfFolder(c))))
ok('κάθε κατηγορία δαπάνης και λογαριασμού έχει φάκελο',
  Object.values(EXPENSE_MAP).every(e => KEYS.has(folderOfKind(kindOfText(e.cat)))) && Object.values(BILL_KIND).every(k => KEYS.has(folderOfKind(k))))

const at = (k: string) => folderLabel(folderOfKind(k))
eq('Ρεύμα → Λογαριασμοί', at('Ρεύμα'), 'Λογαριασμοί')
eq('Κοινόχρηστα → Λογαριασμοί', at('Κοινόχρηστα'), 'Λογαριασμοί')
eq('ΕΝΦΙΑ → Φόροι', at('ΕΝΦΙΑ'), 'Φόροι')
eq('Ε9 → Φόροι', at('Ε9'), 'Φόροι')
eq('Δημοτικά τέλη → Φόροι', at('Δημοτικά τέλη'), 'Φόροι')
eq('Μισθωτήριο → Μίσθωση', at('Μισθωτήριο'), 'Μίσθωση')
eq('Είσπραξη ενοικίου → Μίσθωση', at('Είσπραξη ενοικίου'), 'Μίσθωση')
eq('Υδραυλικός → Δαπάνες', at('Υδραυλικός'), 'Δαπάνες')
eq('Τιμολόγιο → Δαπάνες', at('Τιμολόγιο'), 'Δαπάνες')
eq('Ασφαλιστήριο → Ασφάλιση', at('Ασφαλιστήριο'), 'Ασφάλιση')
eq('Τίτλος ιδιοκτησίας → Ακίνητο', at('Τίτλος ιδιοκτησίας'), 'Ακίνητο')
eq('ΠΕΑ → Ακίνητο', at('ΠΕΑ'), 'Ακίνητο')
eq('Έγγραφο → Ακίνητο', at('Έγγραφο'), 'Ακίνητο')
eq('Εξοπλισμός → Εγγυήσεις', at('Εξοπλισμός'), 'Εγγυήσεις')
eq('φωτογραφία → Φωτογραφίες, όποια κι αν είναι η κατηγορία', folderLabel(folderOfKind('Κατάσταση Ακινήτου', true)), 'Φωτογραφίες')
eq('άγνωστο είδος → Ακίνητο', at('Κάτι άλλο'), 'Ακίνητο')
eq('κενό είδος → Ακίνητο', folderLabel(folderOfKind(null)), 'Ακίνητο')

// ── Το ΠΕΑ έχει δικό του είδος ───────────────────────────────────────────
eq('ΠΕΑ από τίτλο στο ράφι της τεχνικής έκθεσης', kindOfShelf('Τεχνική Έκθεση', 'ΠΕΑ — Διαμέρισμα'), 'ΠΕΑ')
eq('ΠΕΑ από ολόκληρο τον όρο', kindOfShelf('Άλλο Έγγραφο', 'Πιστοποιητικό Ενεργειακής Απόδοσης'), 'ΠΕΑ')
eq('τεχνική έκθεση μένει τεχνική έκθεση', kindOfShelf('Τεχνική Έκθεση', 'Έκθεση αυτοψίας μηχανικού'), 'Τεχνική έκθεση')
eq('λέξη που περιέχει «πεα» δεν είναι ΠΕΑ', kindOfShelf('Άλλο Έγγραφο', 'Ευρωπαϊκό πεαμ'), 'Έγγραφο')
// Ο ΙΔΙΟΣ ανιχνευτής με τη σάρωση (lib/property/pea.ts `isPeaText`): το
// «ενεργειακής απόδοσης» μέσα σε άλλο χαρτί δεν το κάνει πιστοποιητικό.
eq('αίτηση Εξοικονομώ δεν είναι ΠΕΑ', kindOfShelf('Άλλο Έγγραφο', 'Αίτηση Εξοικονομώ – βελτίωση ενεργειακής απόδοσης'), 'Έγγραφο')
eq('τιμολόγιο αντλίας θερμότητας δεν είναι ΠΕΑ', kindOfShelf('Άλλο Έγγραφο', 'Τιμολόγιο αντλίας θερμότητας υψηλής ενεργειακής απόδοσης'), 'Έγγραφο')
eq('τεχνική έκθεση για ενεργειακή απόδοση μένει τεχνική έκθεση', kindOfShelf('Τεχνική Έκθεση', 'Μελέτη βελτίωσης ενεργειακής απόδοσης'), 'Τεχνική έκθεση')
eq('η σάρωση και ο Φάκελος συμφωνούν: ΠΕΑ', isPeaText('Πιστοποιητικό Ενεργειακής Απόδοσης'), true)
eq('η σάρωση και ο Φάκελος συμφωνούν: όχι ΠΕΑ', isPeaText('Αίτηση Εξοικονομώ – βελτίωση ενεργειακής απόδοσης'), false)
// ΣΤΑΘΕΡΟ ΟΝΟΜΑ: το κοινό όνομα βγαίνει από το είδος. Τα χαρτιά που δεν είναι
// ΠΕΑ κρατούν το όνομα που είχαν· το ΠΕΑ δεν αλλάζει όνομα με τη μετονομασία του τίτλου.
eq('όνομα αίτησης Εξοικονομώ, όπως πριν', archiveFileName({ kind: kindOfShelf('Άλλο Έγγραφο', 'Αίτηση Εξοικονομώ – βελτίωση ενεργειακής απόδοσης'), provider: null, date: '2026-05-24', amount: null, ext: 'pdf' }), 'Έγγραφο_2026_05.pdf')
eq('ΠΕΑ μετά από μετονομασία σε «ΠΕΑ διαμερίσματος 2026»: ίδιο είδος', kindOfShelf('Τεχνική Έκθεση', 'ΠΕΑ διαμερίσματος 2026'), kindOfShelf('Τεχνική Έκθεση', 'Πιστοποιητικό ενεργειακής απόδοσης'))

// ── Η φόρμα σάρωσης διαβάζει τους ίδιους φακέλους ─────────────────────────
const opts = shelfChoices()
eq('η φόρμα δείχνει όλα τα ράφια, μία φορά', opts.map(o => o.value).sort().join('|'), [...ARCHIVE_CATEGORIES].sort().join('|'))
const headers = opts.filter(o => o.header).map(o => o.header!)
ok('κάθε επικεφαλίδα είναι ένας από τους οκτώ', headers.every(h => ARCHIVE_FOLDERS.some(f => f.label === h)))
eq('επικεφαλίδες με τη σειρά των φακέλων', headers.join(','), 'Μίσθωση,Φόροι,Λογαριασμοί,Δαπάνες,Ασφάλιση,Ακίνητο')
{
  // Κάθε ράφι κάθεται κάτω από την επικεφαλίδα του φακέλου του.
  let cur = ''; let good = true
  for (const o of opts) { if (o.header) cur = o.header; if (cur !== folderLabel(shelfFolder(o.value))) good = false }
  ok('κάθε ράφι κάτω από τον φάκελό του', good)
}
eq('διαδρομή ραφιού', shelfPathOf('Λογαριασμός Ρεύματος'), 'Λογαριασμοί › Ρεύμα')
eq('διαδρομή φορολογικών', shelfPathOf('ΕΝΦΙΑ / Φορολογικά'), 'Φόροι › Φορολογικά έγγραφα')
eq('διαδρομή ασφαλιστηρίου', shelfPathOf('Ασφαλιστήριο Συμβόλαιο'), 'Ασφάλιση › Ασφαλιστήριο')
eq('η είσπραξη ενοικίου στη Μίσθωση', folderLabel(shelfFolder('Είσπραξη ενοικίου')), 'Μίσθωση')
// «Ανέβασμα» σε λογαριασμό: το χαρτί μπαίνει στο ράφι του είδους του.
eq('ράφι για Ρεύμα', shelfForKind('Ρεύμα'), 'Λογαριασμός Ρεύματος')
eq('ράφι για Κοινόχρηστα', shelfForKind('Κοινόχρηστα'), 'Κοινόχρηστα')
eq('ράφι για ΕΝΦΙΑ: τα φορολογικά', shelfForKind('ΕΝΦΙΑ'), 'ΕΝΦΙΑ / Φορολογικά')

// ── ΕΝΑΣ ΜΕΤΡΗΤΗΣ: αρχείο είναι ό,τι έχει χαρτί ─────────────────────────────
type R = { id: string; raw?: object; url?: string | null }
const rows: R[] = [
  { id: 'doc', raw: {}, url: 'https://x/doc' },
  { id: 'doc-no-link', raw: {}, url: null },     // ανεβασμένο, σύνδεσμος δεν υπογράφηκε: ΕΙΝΑΙ αρχείο
  { id: 'receipt', url: 'https://x/r.pdf' },
  { id: 'bill', url: null },
  { id: 'equipment' },
]
ok('ανεβασμένο αρχείο έχει χαρτί', hasPaper(rows[0]))
ok('ανεβασμένο χωρίς σύνδεσμο έχει χαρτί', hasPaper(rows[1]))
ok('συνημμένο δαπάνης έχει χαρτί', hasPaper(rows[2]))
ok('λογαριασμός χωρίς αρχείο δεν έχει', !hasPaper(rows[3]))
ok('εξοπλισμός χωρίς φωτογραφία δεν έχει', !hasPaper(rows[4]))
const sp = splitPaper(rows)
eq('αρχεία', sp.files.map(r => r.id).join(','), 'doc,doc-no-link,receipt')
eq('λείπει το χαρτί', sp.missing.map(r => r.id).join(','), 'bill,equipment')


// ── ΤΟ ΧΑΡΤΙ ΤΟΥ ΛΟΓΑΡΙΑΣΜΟΥ ΒΡΙΣΚΕΙ ΤΟΝ ΛΟΓΑΡΙΑΣΜΟ ───────────────────────────
// Η σάρωση ενός λογαριασμού γράφει ΚΑΙ έγγραφο ΚΑΙ λογαριασμό (planDocSave).
// Ο λογαριασμός δεν έχει στήλη που να δείχνει το έγγραφο· ταιριάζουν είδος,
// ποσό στο λεπτό και ημερομηνία κοντά ή μέσα στην περίοδο του χαρτιού.
type P = { id: string; source: string; kind: string; value: number | null; date: string | null; raw?: { period_from?: string | null; period_to?: string | null }; url?: string | null }
const scanned: P = { id: 'doc:1', source: 'document', kind: 'Ρεύμα', value: 96.4, date: '2026-07-08', raw: { period_from: '2026-05-10', period_to: '2026-07-05' }, url: 'https://x/d' }
const itsBill: P = { id: 'bill:1', source: 'bill', kind: 'Ρεύμα', value: 96.4, date: '2026-07-28', url: null }
{
  const s = splitPaper([scanned, itsBill])
  eq('λογαριασμός με το σαρωμένο χαρτί του: ένα αρχείο', s.files.length, 1)
  eq('λογαριασμός με το σαρωμένο χαρτί του: καμία γραμμή «Λείπει»', s.missing.length, 0)
}
eq('άλλο ποσό: ο λογαριασμός περιμένει ακόμη χαρτί', splitPaper([scanned, { ...itsBill, value: 117 }]).missing.length, 1)
eq('άλλο είδος: ο λογαριασμός νερού δεν καλύπτεται από χαρτί ρεύματος', splitPaper([scanned, { ...itsBill, kind: 'Νερό' }]).missing.length, 1)
eq('έναν χρόνο μετά: δεν είναι το ίδιο χαρτί', splitPaper([scanned, { ...itsBill, date: '2027-07-28' }]).missing.length, 1)
eq('χωρίς περίοδο, ημερομηνίες κοντά: καλύπτεται', splitPaper([{ ...scanned, raw: {} }, itsBill]).missing.length, 0)
eq('γενικό είδος στο χαρτί («Λογαριασμός») καλύπτει', splitPaper([{ ...scanned, kind: 'Λογαριασμός' }, itsBill]).missing.length, 0)
eq('ένα χαρτί καλύπτει ΕΝΑΝ λογαριασμό, όχι δύο ίδιους', splitPaper([scanned, itsBill, { ...itsBill, id: 'bill:2' }]).missing.map(r => r.id).join(','), 'bill:2')
eq('φορολογικό χαρτί καλύπτει τη δόση ΕΝΦΙΑ με ίδιο ποσό', splitPaper([{ ...scanned, kind: 'Φορολογικά' }, { ...itsBill, kind: 'ΕΝΦΙΑ' }]).missing.length, 0)
eq('χωρίς ποσό δεν ταιριάζει τίποτα', splitPaper([{ ...scanned, value: null }, { ...itsBill, value: null }]).missing.length, 1)

// ── Δάνεια και τράπεζα: στο Ακίνητο, όχι στις Δαπάνες ─────────────────────
eq('δόση δανείου → Ακίνητο', folderLabel(folderOfExpense('Λοιπά', 'Δόση δανείου')), 'Ακίνητο')
eq('τραπεζικά έξοδα → Ακίνητο', folderLabel(folderOfExpense('Λοιπά', 'Άλλο', 'Προμήθεια τράπεζας')), 'Ακίνητο')
eq('ομάδα δαπάνης «loan» → Ακίνητο', folderLabel(folderOfExpense('Λοιπά', 'Άλλο', 'Δόση', 'loan')), 'Ακίνητο')
eq('υδραυλικός μένει στις Δαπάνες', folderLabel(folderOfExpense('Υδραυλικός', 'Υδραυλικός', 'Επισκευή βρύσης')), 'Δαπάνες')
{
  const t = folderTree([{ id: 'e1', kind: 'Λοιπά', provider: null, nameDate: '2026-01-01', value: 300, folder: folderOfExpense('Λοιπά', 'Δόση δανείου') }])
  eq('το δέντρο κρατά τον φάκελο του αρχείου', t[0].label, 'Ακίνητο')
}

// ═══ ΔΕΥΤΕΡΗ ΑΞΙΟΛΟΓΗΣΗ ═══════════════════════════════════════════════════
// Το χαρτί πηγαίνει στην ΚΟΝΤΙΝΟΤΕΡΗ εγγραφή, όχι στην πρώτη που ταιριάζει.
{
  // Ίσες δόσεις φόρου ακινήτων: το χαρτί της 30/6 καλύπτει τη 30/6, όχι την 30/4.
  // (Το είδος σε δική του σταθερά: ο έλεγχος του obligations.test δεν θέλει
  // όνομα φόρου και ημερομηνία στην ίδια γραμμή.)
  const TAX = BILL_KIND.enfia
  const dueDays = ['2026-04-30', '2026-05-29', '2026-06-30', '2026-07-31', '2026-08-31']
  const inst = dueDays.map((d, i) => ({ id: `tax:${i}`, source: 'bill', kind: TAX, value: 85.6, date: d, url: null } as P))
  const paperJune: P = { id: 'doc:e', source: 'document', kind: TAX, value: 85.6, date: dueDays[2], raw: {}, url: 'x' }
  const leftDays = [dueDays[0], dueDays[1], dueDays[3], dueDays[4]].join(',')
  eq('δόσεις: το χαρτί της 30/6 καλύπτει την 30/6', splitPaper([...inst, paperJune]).missing.map(r => r.date).join(','), leftDays)
  eq('δόσεις: και με το χαρτί πρώτο στη λίστα', splitPaper([paperJune, ...inst.slice().reverse()]).missing.map(r => r.date).sort().join(','), leftDays)
}
{
  // Ίσοι λογαριασμοί νερού: χαρτί με περίοδο 1–28/2, έκδοση 31/3. Η 31/1 δεν είναι αυτή.
  const water = ['2026-01-31', '2026-02-28', '2026-03-31']
    .map((d, i) => ({ id: `w:${i}`, source: 'bill', kind: 'Νερό', value: 40, date: d, url: null } as P))
  const paper: P = { id: 'doc:w', source: 'document', kind: 'Νερό', value: 40, date: '2026-03-31', raw: { period_from: '2026-02-01', period_to: '2026-02-28' }, url: 'x' }
  const left = splitPaper([...water, paper]).missing.map(r => r.date)
  ok(`νερό: η 31/1 μένει χωρίς χαρτί (${left.join(',')})`, left.includes('2026-01-31'))
  eq('νερό: ένας μόνο λογαριασμός καλύπτεται', left.length, 2)
}
// Λογαριασμός χωρίς ποσό: ίδιο είδος και ίδια ημερομηνία.
{
  const noAmount: P = { id: 'bill:n', source: 'bill', kind: 'Ρεύμα', value: null, date: '2026-07-28', url: null }
  eq('χωρίς ποσό, ίδιο είδος και ίδια μέρα: καλύπτεται', splitPaper([{ ...scanned, date: '2026-07-28' }, noAmount]).missing.length, 0)
  eq('χωρίς ποσό, άλλη μέρα: όχι', splitPaper([{ ...scanned, date: '2026-07-20' }, noAmount]).missing.length, 1)
  eq('χωρίς ποσό, γενικό είδος: όχι', splitPaper([{ ...scanned, kind: 'Λογαριασμός', date: '2026-07-28' }, noAmount]).missing.length, 1)
  eq('μηδέν ποσό, ίδιο είδος και ίδια μέρα: καλύπτεται', splitPaper([{ ...scanned, date: '2026-07-28' }, { ...noAmount, value: 0 }]).missing.length, 0)
}
// Το «Φορολογικά» είναι γενικό ΜΟΝΟ για τους φόρους.
eq('φορολογικό χαρτί δεν καλύπτει λογαριασμό ρεύματος', splitPaper([{ ...scanned, kind: 'Φορολογικά' }, itsBill]).missing.length, 1)
// Κάθε είδος λογαριασμού βρίσκει ράφι στον ΙΔΙΟ φάκελο.
for (const k of new Set(Object.values(BILL_KIND))) {
  eq(`ράφι για ${k}: ίδιος φάκελος`, folderLabel(shelfFolder(shelfForKind(k))), folderLabel(folderOfKind(k)))
  const sk = kindOfShelf(shelfForKind(k))
  ok(`ράφι για ${k}: το είδος του χαρτιού ταιριάζει με τον λογαριασμό (${sk})`, splitPaper([{ ...scanned, kind: sk }, { ...itsBill, kind: k }]).missing.length === 0)
}
ok('η φόρμα δείχνει και ράφι εκτός λίστας, κάτω από τον φάκελό του',
  (() => { const o = shelfChoices('Κλιματισμός'); const i = o.findIndex(x => x.value === 'Κλιματισμός'); let h = ''; for (let j = 0; j <= i; j++) if (o[j].header) h = o[j].header!; return i >= 0 && h === 'Δαπάνες' })())
eq('η φόρμα δεν διπλασιάζει γνωστό ράφι', shelfChoices('Κοινόχρηστα').filter(o => o.value === 'Κοινόχρηστα').length, 1)
// ΠΕΑ: συντομογραφίες, ναι· επιθεώρηση, όχι (έκθεση ελέγχου συστήματος, όχι πιστοποιητικό).
eq('«Πιστ. Ενεργειακής Απόδοσης» είναι ΠΕΑ', isPeaText('Πιστ. Ενεργειακής Απόδοσης'), true)
eq('«Π.Ε.Α. διαμερίσματος» είναι ΠΕΑ', isPeaText('Π.Ε.Α. διαμερίσματος'), true)
eq('«ΠΕΑ» είναι ΠΕΑ', isPeaText('ΠΕΑ 2026'), true)
eq('«Επιθεώρηση ενεργειακής απόδοσης» δεν είναι ΠΕΑ', isPeaText('Επιθεώρηση ενεργειακής απόδοσης λέβητα'), false)
eq('Εξοικονομώ, ξανά: όχι ΠΕΑ', isPeaText('Αίτηση Εξοικονομώ – βελτίωση ενεργειακής απόδοσης'), false)
eq('«ΠΕΑΚ» δεν είναι ΠΕΑ', isPeaText('ΠΕΑΚ 2026'), false)

// «Ανέβασμα» σε λογαριασμό: ό,τι διαβάστηκε από το χαρτί μένει.
{
  const rec = { value: 57, date: '2026-09-28' }
  eq('διαβάστηκαν ποσό και ημερομηνία: μένουν', JSON.stringify(fillFromRecord({ amount: 61.2, doc_date: '2026-09-10' }, rec)), JSON.stringify({ amount: 61.2, doc_date: '2026-09-10' }))
  eq('δεν διαβάστηκε τίποτα: από την εγγραφή', JSON.stringify(fillFromRecord({}, rec)), JSON.stringify({ amount: 57, doc_date: '2026-09-28' }))
  eq('μηδέν δεν είναι ανάγνωση: από την εγγραφή', JSON.stringify(fillFromRecord({ amount: 0, doc_date: null }, rec)), JSON.stringify({ amount: 57, doc_date: '2026-09-28' }))
  // Άλλο ποσό στο χαρτί: δεν σβήνει τη γραμμή του λογαριασμού.
  const doc: P = { id: 'doc:x', source: 'document', kind: 'Νερό', value: 61.2, date: '2026-09-10', raw: {}, url: 'x' }
  eq('άλλο ποσό στο χαρτί: ο λογαριασμός μένει στο «Λείπει»', splitPaper([doc, { id: 'bill:x', source: 'bill', kind: 'Νερό', value: 57, date: '2026-09-28', url: null }]).missing.length, 1)
}

// ═══ ΤΡΙΤΗ ΑΞΙΟΛΟΓΗΣΗ ═════════════════════════════════════════════════════
// Κάθε κατηγορία δαπάνης της οθόνης Δαπάνες (lib/expenses/taxonomy.ts), με
// ετικέτα ΚΑΙ με slug, στον φάκελο που περιμένει ο ιδιοκτήτης. Γραμμένο με το
// χέρι, όχι υπολογισμένο: «Ασφάλεια» έπεφτε στις Δαπάνες, «Ίντερνετ» επίσης.
const EXPECTED_FOLDER: Record<string, string> = {
  electricity: 'Λογαριασμοί', water: 'Λογαριασμοί', gas: 'Λογαριασμοί', heating: 'Λογαριασμοί',
  internet: 'Λογαριασμοί', common: 'Λογαριασμοί', insurance: 'Ασφάλιση', security: 'Δαπάνες',
  subscription: 'Λογαριασμοί', plumber: 'Δαπάνες', electrician: 'Δαπάνες', cleaning: 'Δαπάνες',
  garden: 'Δαπάνες', elevator: 'Δαπάνες', ac_service: 'Δαπάνες', pool: 'Δαπάνες', pest: 'Δαπάνες',
  repair: 'Δαπάνες', enfia: 'Φόροι', municipal: 'Φόροι', notary: 'Δαπάνες', engineer: 'Δαπάνες',
  broker_fee: 'Δαπάνες', platform_fee: 'Δαπάνες', renovation: 'Δαπάνες', appliance: 'Εγγυήσεις',
  furniture: 'Εγγυήσεις', other: 'Δαπάνες',
}
ok('κάθε κατηγορία δαπάνης έχει αναμενόμενο φάκελο', EXPENSE_CATEGORIES.every(c => EXPECTED_FOLDER[c.slug]))
for (const c of EXPENSE_CATEGORIES) {
  eq(`δαπάνη «${c.label}» → ${EXPECTED_FOLDER[c.slug]}`, folderLabel(folderOfKind(kindOfExpense(c.label))), EXPECTED_FOLDER[c.slug])
  eq(`δαπάνη ${c.slug} → ${EXPECTED_FOLDER[c.slug]}`, folderLabel(folderOfKind(kindOfExpense(c.slug))), EXPECTED_FOLDER[c.slug])
}
// Η ΜΕΤΟΝΟΜΑΣΙΑ ΤΩΝ ΔΑΠΑΝΩΝ, ΚΑΡΦΩΜΕΝΗ: παλιό είδος → νέο (γραμμένο στην περιγραφή του PR).
eq('δαπάνη «Ανακαίνιση»: Λοιπά → Ανακαίνιση', kindOfExpense('Ανακαίνιση'), 'Ανακαίνιση')
eq('δαπάνη «Ασφάλεια»: Λοιπά → Ασφαλιστήριο', kindOfExpense('Ασφάλεια'), 'Ασφαλιστήριο')
eq('δαπάνη «Ίντερνετ και τηλέφωνο»: Λοιπά → Internet', kindOfExpense('Ίντερνετ και τηλέφωνο'), 'Internet')
eq('δαπάνη «Κήπος»: Λοιπά → Κηπουρός', kindOfExpense('Κήπος'), 'Κηπουρός')
eq('δαπάνη χωρίς κατηγορία: Λοιπά', kindOfExpense(''), 'Λοιπά')
eq('δαπάνη άγνωστη: Λοιπά', kindOfExpense('Κάτι εντελώς άλλο'), 'Λοιπά')
// ΤΑ ΕΓΓΡΑΦΑ ΔΕΝ ΜΕΤΟΝΟΜΑΖΟΝΤΑΙ: παλιές ελεύθερες κατηγορίες μένουν «Έγγραφο».
eq('έγγραφο με κατηγορία «Λοιπά»: Έγγραφο, όπως πριν', kindOfShelf('Λοιπά'), 'Έγγραφο')
eq('έγγραφο με κατηγορία «Ασφάλεια»: Έγγραφο, όπως πριν', kindOfShelf('Ασφάλεια'), 'Έγγραφο')
eq('έγγραφο με κατηγορία «Κήπος»: Έγγραφο, όπως πριν', kindOfShelf('Κήπος'), 'Έγγραφο')
eq('έγγραφο Λοιπά: στο Ακίνητο', folderLabel(shelfFolder('Λοιπά')), 'Ακίνητο')
// Μόνο οι κατηγορίες που γράφει το «Ανέβασμα» (shelfForKind) δίνουν το είδος τους.
eq('χαρτί λογαριασμού «Λοιπά» → ράφι Τιμολόγιο (Δαπάνες), όχι «Λοιπά»', shelfForKind('Λοιπά'), 'Τιμολόγιο')
eq('χαρτί λογαριασμού «Ανακαίνιση» → είδος Ανακαίνιση', kindOfShelf(shelfForKind('Ανακαίνιση')), 'Ανακαίνιση')

// Μετά το «Ανέβασμα»: αν το χαρτί γράφει άλλο ποσό, ο χρήστης το μαθαίνει.
eq('άλλο ποσό: και τα δύο ποσά', JSON.stringify(amountMismatch({ amount: 61.2 }, { value: 57 })), JSON.stringify({ paper: 61.2, record: 57 }))
eq('το κείμενο της ειδοποίησης', mismatchText('61,20€', '57,00€', 'bill'), 'Το χαρτί γράφει 61,20€, ο λογαριασμός 57,00€')
eq('ίδιο ποσό: τίποτα', amountMismatch({ amount: 57 }, { value: 57 }), null)
eq('ποσό που δεν διαβάστηκε: τίποτα', amountMismatch({ amount: null }, { value: 57 }), null)
eq('εγγραφή χωρίς ποσό: τίποτα', amountMismatch({ amount: 61.2 }, { value: null }), null)

// Μόνο ό,τι γράφει το «Ανέβασμα» δίνει είδος σε έγγραφο: λέξεις με δικό τους ράφι όχι.
eq('έγγραφο «Ασφαλιστήριο» (ελεύθερη τιμή): Έγγραφο', kindOfShelf('Ασφαλιστήριο'), 'Έγγραφο')
eq('έγγραφο «Απεντόμωση» (ελεύθερη τιμή): Έγγραφο', kindOfShelf('Απεντόμωση'), 'Έγγραφο')
eq('έγγραφο «ΕΝΦΙΑ» (ελεύθερη τιμή): όπως πριν', kindOfShelf('ΕΝΦΙΑ'), kindOfText('ΕΝΦΙΑ', 'Έγγραφο'))
// Ο εξοπλισμός στις Εγγυήσεις.
eq('ράφι για Εξοπλισμός', shelfForKind('Εξοπλισμός'), 'Εξοπλισμός')
eq('χαρτί εξοπλισμού: Εγγυήσεις', folderLabel(shelfFolder(shelfForKind('Εξοπλισμός'))), 'Εγγυήσεις')
// Ό,τι επιστρέφει το shelfForKind εκτός ραφιών, το kindOfShelf το διαβάζει πίσω ως το ίδιο είδος.
for (const k of new Set([...Object.values(BILL_KIND), 'Εξοπλισμός'])) {
  const sh = shelfForKind(k)
  if (!(ARCHIVE_CATEGORIES as readonly string[]).includes(sh)) ok(`«${sh}» διαβάζεται πίσω`, kindOfShelf(sh) === sh)
}

// Το ουσιαστικό της εγγραφής: λογαριασμός ή αγορά εξοπλισμού.
eq('διαφορά σε εξοπλισμό: «η αγορά»', mismatchText('61,20€', '57,00€', 'inventory'), 'Το χαρτί γράφει 61,20€, η αγορά 57,00€')
eq('διαφορά σε λογαριασμό: «ο λογαριασμός»', mismatchText('61,20€', '57,00€', 'bill'), 'Το χαρτί γράφει 61,20€, ο λογαριασμός 57,00€')
{
  // Ίδιο ουσιαστικό και στα αγγλικά (lib/i18n/en/app/archive.ts).
  const src = readFileSync('lib/i18n/en/app/archive.ts', 'utf8')
  ok('αγγλικά: «the purchase» για εξοπλισμό', src.includes("source === 'inventory' ? 'the purchase' : 'the bill'"))
}

console.log(`archive/folders: ${passed} ✓ · ${failed} ✗`)
if (failed) process.exit(1)
