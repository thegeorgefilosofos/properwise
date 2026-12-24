// Τεστ για τον απλό χώρο του ιδιοκτήτη: η κύρια μπάρα και τα «Περισσότερα εργαλεία».
import {
  workspaceOf, ESSENTIAL_TABS, SHORT_TERM_TABS, MORE_TOOLS, TOOL_NOTES,
  inSimpleBar, sheetTools, pin, unpin, isPinned, canPin, PIN_PREFIX, pinsOf, withPins,
} from './workspace'
import { NAV_LABELS } from './labels'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const none = { pinned: [] as string[], shortTerm: false }
const MENU = ['portfolio', 'overview', 'calendar', 'tenant', 'pricing', 'clients', 'documents', 'plan',
  'finances', 'accounting', 'loan', 'roi', 'referral', 'inventory', 'checklist', 'settings']

// ── Ποιος παίρνει ποιον χώρο ────────────────────────────────────────────────
ok('ο ιδιώτης παίρνει τον απλό χώρο', workspaceOf('individual') === 'simple')
ok('ο επαγγελματίας κρατά όλο τον χώρο του', workspaceOf('professional') === 'full')

// ── Η κύρια μπάρα: πέντε δουλειές και ο λογαριασμός ─────────────────────────
ok('η μπάρα έχει Επισκόπηση, Ενοικιαστές, Λογιστική, Ημερολόγιο, Φάκελο',
  ['overview', 'tenant', 'accounting', 'calendar', 'documents'].every(id => inSimpleBar(id, none)))
ok('ο Λογαριασμός μένει πάντα', inSimpleBar('settings', none))
ok('κάθε βασική είναι υπαρκτή καρτέλα', ESSENTIAL_TABS.every(id => id in NAV_LABELS))
ok('οι Δαπάνες πάνε στα εργαλεία', !inSimpleBar('finances', none))
ok('η Απόδοση (IRR/NPV/DSCR) πάει στα εργαλεία', !inSimpleBar('roi', none))
ok('το Δάνειο πάει στα εργαλεία', !inSimpleBar('loan', none))
ok('τα Έπιπλα πάνε στα εργαλεία', !inSimpleBar('inventory', none))
ok('οι Εκκρεμότητες πάνε στα εργαλεία', !inSimpleBar('checklist', none))
ok('το Πρόγραμμα πρόσκλησης πάει στα εργαλεία', !inSimpleBar('referral', none))
ok('χωρίς βραχυχρόνια, οι Τιμές δεν είναι στη μπάρα', !inSimpleBar('pricing', none))
ok('χωρίς βραχυχρόνια, οι Επισκέπτες δεν είναι στη μπάρα', !inSimpleBar('clients', none))
// Το Χαρτοφυλάκιο (δύο ακίνητα και πάνω) και η Αξιοποίηση (κενό ακίνητο) τα
// κρίνει η κατάσταση (lib/property/visibility.ts): εδώ λέγεται μόνο ότι δεν τα κρύβουμε.
ok('το Χαρτοφυλάκιο δεν κρύβεται από τον απλό χώρο', inSimpleBar('portfolio', none))
ok('η Αξιοποίηση δεν κρύβεται από τον απλό χώρο', inSimpleBar('plan', none))
ok('άγνωστος κωδικός δεν μπαίνει στη μπάρα', !inSimpleBar('χαζό', none))
ok('στη μπάρα μένουν το πολύ οκτώ γραμμές του μενού', MENU.filter(id => inSimpleBar(id, none)).length <= 8)

// ── Βραχυχρόνια: από τα δεδομένα, όχι από μαντεψιά ──────────────────────────
const str = { pinned: [] as string[], shortTerm: true }
ok('με βραχυχρόνιο ακίνητο, οι Τιμές στη μπάρα', inSimpleBar('pricing', str))
ok('με βραχυχρόνιο ακίνητο, οι Επισκέπτες στη μπάρα', inSimpleBar('clients', str))
ok('τα εργαλεία βραχυχρόνιας είναι δύο', SHORT_TERM_TABS.length === 2)
ok('η βραχυχρόνια δεν φέρνει την Απόδοση', !inSimpleBar('roi', str))

// ── Καρφίτσωμα: ο χρήστης επιλέγει. Η επιλογή αναιρείται ─────────────────────
const p1 = pin([], 'loan')
ok('το καρφίτσωμα βάζει το Δάνειο στη μπάρα', inSimpleBar('loan', { ...none, pinned: p1 }))
ok('καρφιτσωμένο λέγεται καρφιτσωμένο', isPinned('loan', p1))
ok('δεύτερο καρφίτσωμα δεν αλλάζει τίποτα (ίδια αναφορά)', pin(p1, 'loan') === p1)
const p2 = unpin(p1, 'loan')
ok('το ξεκαρφίτσωμα το βγάζει από τη μπάρα', !inSimpleBar('loan', { ...none, pinned: p2 }))
ok('ξεκαρφίτσωμα όσου δεν υπάρχει: ίδια αναφορά', unpin(p2, 'loan') === p2)
ok('το ξεκαρφίτσωμα δεν πειράζει τα άλλα', unpin(['roi', 'loan', 'finances'], 'loan').join() === 'roi,finances')
ok('βασική καρτέλα δεν καρφιτσώνεται (είναι ήδη εκεί)', pin([], 'overview').length === 0)
ok('άγνωστος κωδικός δεν καρφιτσώνεται', pin([], 'χαζό').length === 0)
ok('«Όλα στη μπάρα» βάζει και τα εργαλεία', inSimpleBar('loan', { ...none, showAll: true }))

// ── Τα «Περισσότερα εργαλεία» ──────────────────────────────────────────────
const all = () => true
ok('ο κατάλογος δείχνει όλα τα εργαλεία που ισχύουν', sheetTools(all).join() === MORE_TOOLS.join())
ok('ό,τι δεν ισχύει για το ακίνητο δεν φαίνεται', !sheetTools(id => id !== 'pricing').includes('pricing'))
ok('κανένα εργαλείο δεν είναι και βασική καρτέλα', MORE_TOOLS.every(id => !ESSENTIAL_TABS.includes(id)))
ok('κάθε εργαλείο είναι υπαρκτή καρτέλα', MORE_TOOLS.every(id => id in NAV_LABELS))
ok('κάθε εργαλείο λέει σε μία γραμμή τι κάνει', MORE_TOOLS.every(id => typeof TOOL_NOTES[id] === 'string' && TOOL_NOTES[id].length > 10 && TOOL_NOTES[id].length <= 64))
ok('καμία περιγραφή δεν λέει «βοηθός»', Object.values(TOOL_NOTES).every(s => !/βοηθ/i.test(s)))
ok('καμία περιγραφή δεν τελειώνει σε τελεία', Object.values(TOOL_NOTES).every(s => !s.endsWith('.')))
ok('κάθε καρτέλα του μενού είναι είτε βασική, είτε εργαλείο, είτε της κατάστασης',
  MENU.every(id => ESSENTIAL_TABS.includes(id) || MORE_TOOLS.includes(id) || id === 'portfolio' || id === 'plan'))

// ── Τα Έπιπλα και οι Εκκρεμότητες δεν έχουν θέση στη μπάρα: πινέζα που δεν κάνει τίποτα δεν υπάρχει ──
ok('τα Έπιπλα δεν καρφιτσώνονται', !canPin('inventory') && pin([], 'inventory').length === 0)
ok('οι Εκκρεμότητες δεν καρφιτσώνονται', !canPin('checklist') && pin([], 'checklist').length === 0)
ok('οι Δαπάνες καρφιτσώνονται', canPin('finances'))

// ── Οι πινέζες ζουν δίπλα στις παλιές αποκαλύψεις, χωρίς να μπερδεύονται ─────
// Η στήλη revealed_tabs κρατούσε ό,τι είχε ανοίξει ο χρήστης. Αυτά ΔΕΝ είναι
// πινέζες: ο υπάρχων χρήστης δεν πρέπει να βρει γεμάτη μπάρα επειδή κάποτε τα άνοιξε.
ok('το πρόθεμα της πινέζας', PIN_PREFIX === 'pin:')
ok('οι παλιές αποκαλύψεις δεν μετρούν ως πινέζες', pinsOf(['finances', 'roi', 'loan']).length === 0)
ok('οι πινέζες διαβάζονται χωρίς πρόθεμα', pinsOf(['roi', 'pin:finances', 'pin:loan']).join() === 'finances,loan')
ok('άγνωστη ή μη καρφιτσώσιμη πινέζα πετιέται', pinsOf(['pin:χαζό', 'pin:inventory', 'pin:finances', 'pin:finances', 42]).join() === 'finances')
ok('η εγγραφή κρατά τις αποκαλύψεις και προσθέτει τις πινέζες', withPins(['roi', 'pin:loan'], ['finances']).join() === 'roi,pin:finances')
ok('η εγγραφή χωρίς πινέζες σβήνει μόνο τις πινέζες', withPins(['roi', 'pin:loan'], []).join() === 'roi')
ok('μη πίνακας από τη βάση: μόνο οι πινέζες', withPins(null, ['finances']).join() === 'pin:finances')

console.log(`nav/workspace.test.ts: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
