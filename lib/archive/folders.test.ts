// Τεστ για τους οκτώ φακέλους του Φακέλου ακινήτου και τη μέτρηση «αρχείο ή όχι».
import { ARCHIVE_FOLDERS, folderOfKind, folderLabel, hasPaper, splitPaper } from './folders'
import { shelfChoices, shelfFolder, shelfPathOf } from './shelves'
import { KINDS, kindOfShelf, kindOfText, BILL_KIND } from './naming'
import { ARCHIVE_CATEGORIES } from '../billing/documents'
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

console.log(`archive/folders: ${passed} ✓ · ${failed} ✗`)
if (failed) process.exit(1)
