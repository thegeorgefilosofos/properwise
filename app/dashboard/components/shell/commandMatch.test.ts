// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΝΑΖΗΤΗΣΗ (⌘K) ΔΙΑΒΑΖΕΙ GREEKLISH ΟΠΩΣ ΤΟ ΓΡΑΦΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Λίγα ψευδώνυμα (enfia, e9) δεν αρκούν: «papad» για τον Παπαδόπουλο,
// «kwstas» και «kostas» για τον Κώστα, «deh» για τη ΔΕΗ. Αναζήτηση και
// κείμενο περνούν από την ίδια μεταγραφή (shell/commandMatch.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { queryAlternatives, matchScore, foldedIncludes } from './commandMatch'

let passed = 0, failed = 0
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + name) } }
const hits = (q: string, label: string, hint = '') => matchScore({ label, hint }, queryAlternatives(q)) > 0

ok('papad → Παπαδόπουλος', hits('papad', 'Γιώργος Παπαδόπουλος'))
ok('kwstas → Κώστας', hits('kwstas', 'Κώστας Νικολάου'))
ok('kostas → Κώστας', hits('kostas', 'Κώστας Νικολάου'))
ok('deh → ΔΕΗ', hits('deh', 'ΔΕΗ · 84,20€'))
ok('enfia → ΕΝΦΙΑ', hits('enfia', 'ΕΝΦΙΑ, δόση'))
ok('e9 → Ε9', hits('e9', 'Μαζική καταχώρηση από Ε9 ή ΕΝΦΙΑ'))
ok('misthoma → μίσθωμα', hits('misthoma', 'Μίσθωμα Δεκεμβρίου'))
ok('enoikio → ενοίκιο', hits('enoikio', 'Είσπραξη ενοικίου'))
// Δεύτερος γύρος (αξιολόγηση #746, 11/12/2026): ch/kh, ει/οι, ντ, αυ/ευ.
ok('christos → Χρήστος', hits('christos', 'Χρήστος Γεωργίου'))
ok('chania → Χανιά', hits('chania', 'Διαμέρισμα Χανιά'))
ok('khania → Χανιά', hits('khania', 'Διαμέρισμα Χανιά'))
ok('irini → Ειρήνη', hits('irini', 'Ειρήνη Αλεξίου'))
ok('eirini → Ειρήνη', hits('eirini', 'Ειρήνη Αλεξίου'))
ok('dinos → Ντίνος', hits('dinos', 'Ντίνος Μαυρίδης'))
ok('ntinos → Ντίνος', hits('ntinos', 'Ντίνος Μαυρίδης'))
ok('kafsimo → Καύσιμο', hits('kafsimo', 'Καύσιμο θέρμανσης'))
ok('kavsimo → Καύσιμο', hits('kavsimo', 'Καύσιμο θέρμανσης'))
ok('evangelia → Ευαγγελία', hits('evangelia', 'Ευαγγελία Πάνου'))
ok('ϋ δεν είναι δίφθογγος: «taig» → Ταΰγετος', hits('taig', 'Οδός Ταΰγετου 4'))
ok('ελληνικά χωρίς τόνους → με τόνους', hits('δαπανη', 'Νέα δαπάνη'))
ok('αρχή λέξης, όχι μέση: «δε» δεν βρίσκει «ιδεώδες»', !hits('δε', 'ιδεώδες'))
ok('όλες οι λέξεις πρέπει να ταιριάζουν', !hits('papad nikol', 'Γιώργος Παπαδόπουλος'))
ok('η υπόδειξη μετρά λιγότερο από τον τίτλο',
  matchScore({ label: 'ΔΕΗ', hint: 'Ακίνητο 1' }, queryAlternatives('deh')) > matchScore({ label: 'Ρεύμα', hint: 'ΔΕΗ' }, queryAlternatives('deh')))

// Ο επιλογέας ακινήτου (PropertySwitcher): «περιέχει», χωρίς τόνους και κεφαλαία.
ok('επιλογέας: χωρίς τόνους και κεφαλαία', foldedIncludes('Διαμέρισμα Κυψέλη', 'κυψελη') && foldedIncludes('Διαμέρισμα Κυψέλη', 'ΚΥΨΕΛΗ'))
ok('επιλογέας: μέση λέξης', foldedIncludes('Διαμέρισμα Κυψέλη', 'ψελ'))
ok('επιλογέας: λέξεις με άλλη σειρά', foldedIncludes('Στούντιο Πατησίων 12', '12 πατησιων'))
ok('επιλογέας: άσχετο δεν ταιριάζει', !foldedIncludes('Διαμέρισμα Κυψέλη', 'πατησιων'))

console.log(`shell/commandMatch: ${passed} ✓ · ${failed} ✗`)
if (failed) process.exit(1)
