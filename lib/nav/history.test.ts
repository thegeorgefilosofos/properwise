// npx tsx lib/nav/history.test.ts
//
// ΤΟ HASH ΤΟ ΓΡΑΦΕΙ Ο ΧΡΗΣΤΗΣ.
// Μπορεί να το πληκτρολογήσει, να το επικολλήσει από παλιό μήνυμα, ή να μείνει
// από προηγούμενη έκδοση της εφαρμογής. Καμία τιμή δεν επιτρέπεται να ρίξει τον
// πίνακα — και καμία δεν επιτρέπεται να μπει αυτούσια σε επόμενο σύνδεσμο.
import { parseNavHash, formatNavHash, shouldPush, readLaunchShortcut, settleLaunch, backTarget, navState } from './history'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }
const FB = 'overview'

// ── Ανάγνωση ──────────────────────────────────────────────────────────────
ok('σκέτη καρτέλα', parseNavHash('#finances', FB).tab === 'finances')
ok('καρτέλα με ακίνητο', parseNavHash('#finances/abc-123', FB).propertyId === 'abc-123')
ok('χωρίς δίεση', parseNavHash('finances', FB).tab === 'finances')
ok('κενό → η προεπιλογή', parseNavHash('', FB).tab === FB)
ok('μόνο δίεση → η προεπιλογή', parseNavHash('#', FB).tab === FB)
ok('null → η προεπιλογή', parseNavHash(null, FB).tab === FB)
ok('κενά γύρω-γύρω', parseNavHash('  #tenant  ', FB).tab === 'tenant')
ok('χωρίς ακίνητο → null, όχι κενή συμβολοσειρά', parseNavHash('#tenant', FB).propertyId === null)

// ── Ό,τι δεν αναγνωρίζεται ΔΕΝ περνά ──────────────────────────────────────
// Το `SAFE` δεν είναι διακοσμητικό: το hash καταλήγει σε `history.pushState` και
// σε συγκρίσεις με ονόματα καρτελών. Μια τιμή με `<`, κενά ή κάθετες θα
// ταξίδευε μέσα στην εφαρμογή σαν να ήταν καρτέλα.
ok('σκουπίδια → προεπιλογή', parseNavHash('#<script>', FB).tab === FB)
ok('κενό μέσα → προεπιλογή', parseNavHash('#two words', FB).tab === FB)
ok('άκυρο ακίνητο αγνοείται', parseNavHash('#finances/../etc', FB).propertyId === null)
ok('το άκυρο ακίνητο δεν παρασέρνει την καρτέλα', parseNavHash('#finances/@@', FB).tab === 'finances')
ok('παύλες και κάτω παύλες επιτρέπονται', parseNavHash('#rent_roi/a-b_c', FB).propertyId === 'a-b_c')

// ── Γραφή ─────────────────────────────────────────────────────────────────
ok('μόνο καρτέλα', formatNavHash({ tab: 'finances', propertyId: null }) === '#finances')
ok('καρτέλα και ακίνητο', formatNavHash({ tab: 'finances', propertyId: 'x1' }) === '#finances/x1')
ok('άκυρη καρτέλα → κενό', formatNavHash({ tab: 'a b', propertyId: null }) === '')
ok('άκυρο ακίνητο → μόνο η καρτέλα', formatNavHash({ tab: 'finances', propertyId: 'a/b' }) === '#finances')

// Ανάγνωση και γραφή είναι αντίστροφες: ό,τι γράφτηκε, ξαναδιαβάζεται ίδιο.
for (const loc of [
  { tab: 'overview', propertyId: null },
  { tab: 'finances', propertyId: 'abc' },
  { tab: 'rent_roi', propertyId: 'a-1_b' },
]) {
  const back = parseNavHash(formatNavHash(loc), FB)
  ok(`κύκλος γραφής/ανάγνωσης: ${loc.tab}`, back.tab === loc.tab && back.propertyId === loc.propertyId)
}

// ── ΠΟΤΕ ΓΡΑΦΕΤΑΙ ΕΓΓΡΑΦΗ ΣΤΟ ΙΣΤΟΡΙΚΟ ────────────────────────────────────
// Αυτό είναι που κάνει το «πίσω» χρήσιμο αντί για βασανιστήριο. Χωρίς τον
// έλεγχο, κάθε `setNav` με την ίδια τιμή προσθέτει εγγραφή και ο χρήστης πατά
// «πίσω» πέντε φορές για να φύγει από μία οθόνη.
const L = (tab: string, propertyId: string | null = null) => ({ tab, propertyId })
ok('ίδια καρτέλα, ίδιο ακίνητο → καμία εγγραφή', !shouldPush(L('a', 'p'), L('a', 'p')))
ok('αλλαγή καρτέλας → εγγραφή', shouldPush(L('a'), L('b')))
ok('αλλαγή ακινήτου → εγγραφή', shouldPush(L('a', 'p1'), L('a', 'p2')))
ok('προσθήκη ακινήτου → εγγραφή', shouldPush(L('a'), L('a', 'p')))
ok('αφαίρεση ακινήτου → εγγραφή', shouldPush(L('a', 'p'), L('a')))

// ── ΤΟ ΙΔΙΟ ΑΚΙΝΗΤΟ ΣΕ ΔΥΟ ΚΑΡΤΕΛΕΣ ───────────────────────────────────────
{
  const a = parseNavHash('#finances/p1', FB)
  const b = parseNavHash('#tenant/p1', FB)
  ok('το ακίνητο επιβιώνει της αλλαγής καρτέλας', a.propertyId === b.propertyId)
  ok('και μετράει ως νέα θέση', shouldPush(a, b))
}

// ── ΟΙ ΣΥΝΤΟΜΕΥΣΕΙΣ ΤΟΥ ΕΙΚΟΝΙΔΙΟΥ ────────────────────────────────────────
// Το manifest υπόσχεται δύο ενέργειες στο μακρύ πάτημα. Οποιος τις πατά είναι
// όρθιος, με το ένα χέρι και δεν έχει διάθεση να ψάξει καρτέλα.
{
  const KNOWN = ['overview', 'finances', 'calendar']
  const s1 = readLaunchShortcut('?tab=finances', '', KNOWN)
  ok('η καρτέλα γίνεται hash', s1.hash === '#finances' && s1.consumed && !s1.scan)
  ok('και το ερώτημα αδειάζει', s1.search === '')

  const s2 = readLaunchShortcut('?action=scan', '', KNOWN)
  ok('η σάρωση ζητείται', s2.scan && s2.hash === null && s2.consumed)

  const s3 = readLaunchShortcut('?tab=hack', '', KNOWN)
  ok('άγνωστη καρτέλα αγνοείται', s3.hash === null)
  ok('αλλά το κλειδί καταναλώνεται, ώστε να φύγει από τη διεύθυνση', s3.consumed)

  const s4 = readLaunchShortcut('?tab=finances', '#overview/p7', KNOWN)
  ok('το ακίνητο επιβιώνει της συντόμευσης', s4.hash === '#finances/p7')

  const s5 = readLaunchShortcut('?utm_source=x&tab=calendar', '', KNOWN)
  ok('τα ξένα κλειδιά μένουν', s5.search === '?utm_source=x' && s5.hash === '#calendar')

  const s6 = readLaunchShortcut('', '#finances', KNOWN)
  ok('χωρίς ερώτημα δεν αγγίζεται τίποτα', !s6.consumed && s6.hash === null && !s6.scan)

  const s7 = readLaunchShortcut('?action=whatever', '', KNOWN)
  ok('άγνωστη ενέργεια δεν ανοίγει παράθυρο', !s7.scan && s7.consumed)
}

// ── Η ΕΚΤΙΜΗΣΗ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ ΕΝΦΙΑ ΑΠΟ ΤΗΝ ΕΓΓΡΑΦΗ ──────────────────────────
// Το «Ξεκίνα δωρεάν» του /ypologismos-enfia γράφει «/dashboard?action=enfia&…».
// Ο πίνακας κρατά ΜΟΝΟ τα κλειδιά του υπολογιστή, ΜΟΝΟ με έγκυρες τιμές και
// καθαρίζει τη διεύθυνση από αυτά, ώστε η ανανέωση να μην ξανανοίγει τον οδηγό.
{
  const KNOWN = ['overview', 'finances']
  const e1 = readLaunchShortcut('?action=enfia&tm=120&zoni=2100&orofos=third&palaiotita=y10_14&pososto=50', '', KNOWN)
  ok('η εκτίμηση φτάνει', !!e1.enfia && e1.enfia.inputs.sqm === 120 && e1.enfia.inputs.zone === '1501_2500'
     && e1.enfia.values.orofos === 'third' && e1.enfia.inputs.own === 50)
  ok('…και η διεύθυνση καθαρίζει από τα κλειδιά της', e1.consumed && e1.search === '' && !e1.scan && e1.hash === null)

  const e2 = readLaunchShortcut('?action=enfia', '', KNOWN)
  // Χωρίς πεδία έμενε το παράδειγμα της σελίδας (85 τ.μ.) και ο οδηγός άνοιγε μ' αυτό.
  ok('χωρίς πεδία → καμία εκτίμηση', e2.enfia === null && e2.consumed && e2.search === '')

  const e3 = readLaunchShortcut('?utm_source=x&action=enfia&tm=90&next=%2F%2Fkako.gr&plan=pro', '', KNOWN)
  ok('ξένα κλειδιά δεν μπαίνουν στο φορτίο', !!e3.enfia && Object.keys(e3.enfia.values).join() === 'tm,zoni,orofos,palaiotita,pososto,voith,axia')
  ok('…και μένουν στη διεύθυνση όπως κάθε ξένο κλειδί', e3.search === '?utm_source=x&next=%2F%2Fkako.gr&plan=pro')

  for (const bad of ['tm=%2F%2Fkako.gr', 'tm=https%3A%2F%2Fkako.gr', 'tm=javascript%3Aalert(1)', 'orofos=constructor',
    'palaiotita=__proto__', 'pososto=150', 'zoni=abc', 'tm=-5']) {
    const e = readLaunchShortcut(`?action=enfia&${bad}`, '', KNOWN)
    ok(`άκυρη τιμή (${bad}) → καμία εκτίμηση`, e.enfia === null)
    ok(`…αλλά η διεύθυνση καθαρίζει (${bad})`, e.consumed && e.search === '')
  }

  const e4 = readLaunchShortcut('?action=scan&tm=90', '', KNOWN)
  ok('χωρίς action=enfia τα πεδία δεν διαβάζονται', e4.enfia === null && e4.scan && e4.search === '?tm=90')
  ok('κεφαλαία δεν είναι η ενέργεια', readLaunchShortcut('?action=ENFIA&tm=90', '', KNOWN).enfia === null)
  ok('συντόμευση χωρίς ενέργεια ΕΝΦΙΑ: καμία εκτίμηση', readLaunchShortcut('?tab=finances', '', KNOWN).enfia === null)
}

// ── ΤΟ «ΠΙΣΩ» ΓΥΡΝΑ ΑΠΟ ΟΠΟΥ ΗΡΘΕΣ (feedback χρήστη #1, A1 και A2) ───────
// Ημερολόγιο → «Εκκρεμότητες» → «Πίσω» πήγαινε στην Επισκόπηση. Το κουμπί
// μένει μόνο στις οθόνες που δεν έχουν γραμμή στην πλαϊνή μπάρα και γυρνά στην
// καρτέλα της προηγούμενης εγγραφής του ιστορικού.
{
  ok('καρτέλα της πλαϊνής μπάρας → κανένα «πίσω»', backTarget('finances', null) === null)
  ok('Ημερολόγιο → κανένα «πίσω»', backTarget('calendar', navState('overview')) === null)
  ok('Επισκόπηση → κανένα «πίσω»', backTarget('overview', null) === null)
  const fromCal = backTarget('checklist', navState('calendar'))
  ok('Εκκρεμότητες από το Ημερολόγιο → πίσω στο Ημερολόγιο', fromCal?.tab === 'calendar')
  ok('…μέσω του ιστορικού, ώστε να συμφωνεί με το πλήκτρο του περιηγητή', fromCal?.history === true)
  const cold = backTarget('checklist', null)
  ok('Εκκρεμότητες από σύνδεσμο → Επισκόπηση', cold?.tab === 'overview' && cold.history === false)
  ok('Έπιπλα από σύνδεσμο → Φάκελος', backTarget('inventory', null)?.tab === 'documents')
  ok('Έπιπλα από τον Φάκελο → ιστορικό', backTarget('inventory', navState('documents'))?.history === true)
  ok('ξένη κατάσταση ιστορικού → γονέας', backTarget('checklist', { foo: 'calendar' })?.history === false)
  ok('άκυρη καρτέλα στην κατάσταση → γονέας', backTarget('checklist', navState('<x>'))?.tab === 'overview')
  ok('ίδια καρτέλα στην κατάσταση → γονέας', backTarget('checklist', navState('checklist'))?.tab === 'overview')
}

// ── Ο ΔΡΟΜΟΛΟΓΗΤΗΣ ΞΑΝΑΓΡΑΦΕΙ ΤΗ ΔΙΕΥΘΥΝΣΗ ΤΗΣ ΕΚΚΙΝΗΣΗΣ (30/12/2026) ─────────
{
  const K = ['overview', 'accounting', 'finances']
  const at = (search: string, hash = '') => ({ pathname: '/dashboard', search, hash })
  ok('το ?tab= που ξαναγράφτηκε γίνεται hash', settleLaunch(at('?tab=accounting'), '#accounting', K) === '/dashboard#accounting')
  ok('και χωρίς όσα κράτησε η φόρτωση (μαλακή πλοήγηση)', settleLaunch(at('?tab=accounting'), null, K) === '/dashboard#accounting')
  ok('η διεύθυνση που έχασε και τα δύο παίρνει ό,τι ζητήθηκε', settleLaunch(at(''), '#accounting', K) === '/dashboard#accounting')
  ok('όποιος διάλεξε ήδη καρτέλα μένει εκεί', settleLaunch(at('', '#finances'), '#accounting', K) === null)
  ok('όλα στη θέση τους: καμία εγγραφή', settleLaunch(at('', '#accounting'), '#accounting', K) === null)
  ok('χωρίς συντόμευση: καμία εγγραφή', settleLaunch(at('?utm_source=x'), null, K) === null)
  ok('τα άλλα κλειδιά επιζούν', settleLaunch(at('?tab=accounting&utm_source=x'), null, K) === '/dashboard?utm_source=x#accounting')
  ok('το action καθαρίζεται, το hash μένει', settleLaunch(at('?action=scan', '#finances'), null, K) === '/dashboard#finances')
  ok('άγνωστη καρτέλα: καθαρίζεται χωρίς hash', settleLaunch(at('?tab=xyz'), null, K) === '/dashboard')
}

console.log(fail === 0 ? `✓ navHistory: ${pass} έλεγχοι πέρασαν` : `✗ navHistory: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
