// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΕΝΟΙΚΙΟ ΤΗΣ ΑΡΧΙΚΗΣ ΦΤΑΝΕΙ ΣΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ ΙΔΙΟ, ΧΩΡΙΣ ΝΑ ΞΑΝΑΓΡΑΦΤΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Η αρχική ζητά ένα πράγμα: πόσο ενοίκιο παίρνεις τον μήνα. Δείχνει φόρο,
// προθεσμία και φάκελο και το κουμπί «Αποθήκευσέ το» οδηγεί στην εγγραφή. Εδώ
// κρίνεται ότι ο ίδιος αριθμός περνά εγγραφή, email, Google και σύνδεση και
// ανοίγει τον οδηγό του πρώτου ακινήτου με το μίσθωμα γραμμένο. Και ότι ό,τι
// άλλο γράψει κανείς στη διεύθυνση δεν περνά.
//
// Τρέξε: npx tsx lib/tools/rentCarry.test.ts
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import {
  RENT_ACTION, RENT_KEY, RENT_MAX, rentCarryPath, rentSignupHref, readRentCarry, rentWizardDraft,
  RENT_WIZARD_DRAFT, rentDraftKey,
} from './rentCarry'
import { continuation, carried, loginSearch } from '../auth/continuation'
import { HOME } from '../auth/redirect'
import { readLaunchShortcut } from '../nav/history'
import { draftKey, restoreDraft } from '../ui/dismiss'
import { localHref } from '../i18n/paths'
import { withSignupEntry } from '../analytics/signupEntry'

let passed = 0, failed = 0
const fails: string[] = []
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; fails.push(name) } }
const P = (s: string) => new URLSearchParams(s)

// ── Η ΔΙΕΥΘΥΝΣΗ ΠΡΟΣ ΤΑ ΕΞΩ ─────────────────────────────────────────────────
ok('η διαδρομή: πάντα ο πίνακας, μόνο action και ενοίκιο', rentCarryPath(600) === `${HOME}?action=${RENT_ACTION}&${RENT_KEY}=600`)
ok('δεκαδικό ποσό με τελεία στη διεύθυνση', rentCarryPath(612.5) === `${HOME}?action=rent&enoikio=612.5`)
ok('χωρίς ενοίκιο: σκέτη εγγραφή', rentSignupHref(null) === '/signup' && rentSignupHref(0) === '/signup')
ok('αρνητικό ή άπειρο: σκέτη εγγραφή', rentSignupHref(-5) === '/signup' && rentSignupHref(Number.POSITIVE_INFINITY) === '/signup')
ok('πάνω από το ταβάνι: σκέτη εγγραφή', rentSignupHref(RENT_MAX + 1) === '/signup')

{
  const href = rentSignupHref(600)
  ok('η εγγραφή κουβαλά τη διαδρομή ως next', href === `/signup?next=${encodeURIComponent('/dashboard?action=rent&enoikio=600')}`)
  const q = new URL(href, 'https://properwise.gr').searchParams
  ok('η συνέχεια μετά την εγγραφή είναι ο πίνακας με το ενοίκιο', continuation(q) === '/dashboard?action=rent&enoikio=600')
  ok('σύνδεση ↔ εγγραφή και Google κρατούν το next', P(carried(q).slice(1)).get('next') === '/dashboard?action=rent&enoikio=600')
  // Με το σήμα της αρχικής, όπως το γράφει το κουμπί.
  const tagged = new URL(withSignupEntry(href, 'home'), 'https://properwise.gr').searchParams
  ok('το σήμα της αρχικής δεν χαλά τη συνέχεια', continuation(tagged) === '/dashboard?action=rent&enoikio=600' && tagged.get('from') === 'home')
  // Η αγγλική αρχική: η ίδια συνέχεια, από το /en/signup.
  const en = localHref('en', href)
  ok('η αγγλική εγγραφή κρατά το ίδιο next', en.startsWith('/en/signup?') && continuation(new URL(en, 'https://properwise.gr').searchParams) === '/dashboard?action=rent&enoikio=600')
}

// Ο διαμεσολαβητής που κλείνει την πόρτα προς τον πίνακα δεν πετά το ενοίκιο.
ok('loginSearch κρατά το ενοίκιο', P(loginSearch('/dashboard', '?action=rent&enoikio=600&code=x').slice(1)).get('next') === '/dashboard?action=rent&enoikio=600')

// ── Η ΔΙΕΥΘΥΝΣΗ ΠΡΟΣ ΤΑ ΜΕΣΑ ────────────────────────────────────────────────
ok('διαβάζεται το ενοίκιο', readRentCarry(P('action=rent&enoikio=600')) === 600)
ok('με ελληνική γραφή', readRentCarry(P('action=rent&enoikio=1.200,50')) === 1200.5)
ok('χωρίς action=rent δεν διαβάζεται', readRentCarry(P('enoikio=600')) === null && readRentCarry(P('action=enfia&enoikio=600')) === null)
for (const bad of ['', 'abc', '-5', '0', '1e9', '600&next=//kako.gr', String(RENT_MAX + 1), 'Infinity', 'NaN'])
  ok(`άκυρο ενοίκιο «${bad}» → τίποτα`, readRentCarry(P(`action=rent&enoikio=${encodeURIComponent(bad)}`)) === null)

{
  const known = ['overview', 'finances']
  const s = readLaunchShortcut('?action=rent&enoikio=600&utm_source=x', '', known)
  ok('η συντόμευση του πίνακα δίνει το ενοίκιο', s.rent === 600)
  ok('…καταναλώνει action και ενοίκιο, κρατά τα ξένα', s.consumed && s.search === '?utm_source=x')
  ok('…χωρίς ΕΝΦΙΑ ή σάρωση', s.enfia === null && s.scan === false)
  const e = readLaunchShortcut('?action=enfia&tm=90&enoikio=600', '', known)
  ok('η συνέχεια του ΕΝΦΙΑ δεν διαβάζει ενοίκιο', e.rent === null && e.search.includes('enoikio=600'))
}

// ── Ο ΟΔΗΓΟΣ ΑΝΟΙΓΕΙ ΜΕ ΤΟ ΜΙΣΘΩΜΑ ΓΡΑΜΜΕΝΟ ────────────────────────────────
// Ο οδηγός (app/dashboard/components/AddPropertyWizard.tsx) ξαναγεμίζει από το
// πρόχειρό του στο sessionStorage. Η συνέχεια γράφει ΕΚΕΙ μόνο το μίσθωμα. Αν
// ο οδηγός αλλάξει όνομα προχείρου ή πεδίου, αυτή η δοκιμή κοκκινίζει.
{
  const wiz = readFileSync('app/dashboard/components/AddPropertyWizard.tsx', 'utf8')
  ok('το όνομα του προχείρου είναι του οδηγού', wiz.includes(`const WIZARD_DRAFT = '${RENT_WIZARD_DRAFT}';`))
  ok('ο οδηγός διαβάζει το πρόχειρο με αυτό το κλειδί', wiz.includes('const formKey = draftKey(WIZARD_DRAFT, userId);'))
  ok('το πεδίο του μισθώματος λέγεται rent', /\brent: string;/.test(wiz) && wiz.includes('const [rent, setRent] = useState(start.rent);'))
  ok('το κλειδί είναι του κοινού μηχανισμού προχείρων', rentDraftKey('u1') === draftKey(RENT_WIZARD_DRAFT, 'u1'))
  const d = rentWizardDraft(612.5)
  ok('το πρόχειρο έχει μόνο το μίσθωμα', JSON.stringify(d) === JSON.stringify({ rent: '612.5' }))
  const base = { rent: '', sqm: '', statusKey: 'rent_long' as string | null }
  const r = restoreDraft(base, d)
  ok('ο οδηγός το δέχεται και κρατά τα υπόλοιπα', r.rent === '612.5' && r.sqm === '' && r.statusKey === 'rent_long')
}

// ΤΑ ΝΟΥΜΕΡΑ ΧΑΝΟΝΤΑΝ ΜΕΤΑ ΤΗ ΣΥΝΔΕΣΗ (30/12/2026): ο πίνακας διαβάζει τη διεύθυνση στη
// φόρτωση της μονάδας (LAUNCH) και η πλοήγηση μέσα στο ίδιο έγγραφο έδειχνε ακόμη /login.
{
  const login = readFileSync('app/login/page.tsx', 'utf8')
  ok('η σύνδεση φορτώνει τον πίνακα από την αρχή', !/router\.(push|replace)\(/.test(login.replace(/\/\/.*$/gm, '')) && (login.match(/hardNavigate\(afterSignIn\(\)\)/g) ?? []).length === 2)
  ok('και το «Συνέχεια» του συνδεδεμένου', /<a href=\{next\}/.test(readFileSync('app/AlreadySignedIn.tsx', 'utf8')))
}

console.log(`rentCarry: ${passed} passed, ${failed} failed`)
if (failed) { for (const f of fails) console.error('✗ ' + f); process.exit(1) }
