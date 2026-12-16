// Τεστ για τους οκτώ φακέλους του Φακέλου ακινήτου και τη μέτρηση «αρχείο ή όχι».
import { ARCHIVE_FOLDERS, folderOfKind, folderOfExpense, folderLabel, hasPaper, splitPaper } from './folders'
import { folderTree } from './tree'
import { shelfChoices, shelfFolder, shelfPathOf, shelfForKind } from './shelves'
import { KINDS, kindOfShelf, kindOfText, BILL_KIND, archiveFileName } from './naming'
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
eq('είδος χωρίς ράφι: Άλλο έγγραφο', shelfForKind('Υδραυλικός'), 'Άλλο Έγγραφο')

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

console.log(`archive/folders: ${passed} ✓ · ${failed} ✗`)
if (failed) process.exit(1)
