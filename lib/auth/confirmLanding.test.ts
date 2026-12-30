// npx tsx lib/auth/confirmLanding.test.ts
//
// Ο ΣΥΝΔΕΣΜΟΣ ΕΠΙΒΕΒΑΙΩΣΗΣ ΠΟΥ ΑΝΟΙΓΕΙ ΣΕ ΑΛΛΟ ΠΡΟΓΡΑΜΜΑ. Όποιος γράφεται μέσα
// στο Instagram ή στο Facebook ανοίγει το email από την εφαρμογή του
// ταχυδρομείου, άρα ο σύνδεσμος ανοίγει στο Safari ή στον Chrome, όχι εκεί
// όπου ξεκίνησε η εγγραφή. Ο πάροχος έχει ήδη επιβεβαιώσει τη διεύθυνση· λείπει
// μόνο το κλειδί PKCE του πρώτου προγράμματος. Εδώ κρίνεται ότι αυτή η
// περίπτωση ξεχωρίζει από την αποτυχία και ότι η συνέχεια δεν χάνεται.
import { confirmOutcome, confirmLanding, confirmFromQuery, continueOutcome, deletedLanding, deletedFromQuery } from './confirmLanding'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

// ── Η ΕΚΒΑΣΗ ΤΗΣ ΑΝΤΑΛΛΑΓΗΣ ─────────────────────────────────────────────────
ok('χωρίς σφάλμα: ok', confirmOutcome(null) === 'ok' && confirmOutcome(undefined) === 'ok')
ok('χωρίς κλειδί PKCE: άνοιξε αλλού', confirmOutcome({ code: 'pkce_code_verifier_not_found' }) === 'elsewhere')
ok('ληγμένος κωδικός: αποτυχία', confirmOutcome({ code: 'flow_state_expired' }) === 'failed')
ok('άγνωστο σφάλμα χωρίς κωδικό: αποτυχία', confirmOutcome({}) === 'failed' && confirmOutcome({ code: undefined }) === 'failed')

// ── ΠΟΥ ΠΡΟΣΓΕΙΩΝΕΤΑΙ ───────────────────────────────────────────────────────
ok('ok: κατευθείαν στη συνέχεια', confirmLanding('ok', '/dashboard') === '/dashboard')
ok('αποτυχία: η γνωστή διεύθυνση, αμετάβλητη', confirmLanding('failed', '/tameio?plan=solo') === '/login?confirm=failed')
ok('αλλού: σύνδεση με θετικό μήνυμα', confirmLanding('elsewhere', '/dashboard') === '/login?confirm=elsewhere')
ok('αλλού: η συνέχεια ταξιδεύει (ταμείο, οδηγός ΕΝΦΙΑ)',
  confirmLanding('elsewhere', '/tameio?plan=solo&cycle=annual') === `/login?confirm=elsewhere&next=${encodeURIComponent('/tameio?plan=solo&cycle=annual')}`)

// ── ΜΕΤΑ ΤΗ ΔΙΑΓΡΑΦΗ ΛΟΓΑΡΙΑΣΜΟΥ ─────────────────────────────────────────────
ok('διαγραφή: σύνδεση στη γλώσσα της εφαρμογής', deletedLanding(false).startsWith('/login?') && deletedLanding(true).startsWith('/en/login?'))
ok('διαγραφή: η σύνδεση τη διαβάζει', [false, true].every(en => deletedFromQuery(new URL(deletedLanding(en), 'https://x.gr').search)))
ok('διαγραφή: τίποτα άλλο', !deletedFromQuery('') && !deletedFromQuery('?account=1') && !deletedFromQuery('?confirm=failed'))

// ── ΤΙ ΔΙΑΒΑΖΕΙ Η ΣΥΝΔΕΣΗ ──────────────────────────────────────────────────
ok('διαβάζει το αλλού', confirmFromQuery('?confirm=elsewhere&next=%2Fdashboard') === 'elsewhere')
ok('διαβάζει την αποτυχία', confirmFromQuery('?confirm=failed') === 'failed')
ok('τίποτα άλλο', confirmFromQuery('') === null && confirmFromQuery('?confirm=ok') === null && confirmFromQuery('?confirm=ELSEWHERE') === null)
ok('κάθε προσγείωση ξαναδιαβάζεται ίδια', (['elsewhere', 'failed'] as const)
  .every(o => confirmFromQuery(confirmLanding(o, '/dashboard').slice('/login'.length)) === o))

// ── «ΕΠΙΒΕΒΑΙΩΣΑ ΤΟ EMAIL» ΣΤΗΝ ΚΑΡΤΕΛΑ ΤΗΣ ΕΓΓΡΑΦΗΣ ───────────────────────────
ok('σύνδεση πέρασε: συνέχεια', continueOutcome(null) === 'ok')
ok('δεν επιβεβαιώθηκε ακόμη: το λέμε, δεν είναι βλάβη', continueOutcome({ code: 'email_not_confirmed' }) === 'not_yet')
ok('οτιδήποτε άλλο: αποτυχία', continueOutcome({ code: 'invalid_credentials' }) === 'failed' && continueOutcome({}) === 'failed')

console.log(`${fail ? '✗' : '✓'} επιβεβαίωση σε άλλο πρόγραμμα: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
