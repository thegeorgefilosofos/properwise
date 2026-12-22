// npx tsx lib/analytics/signupPage.test.ts
//
// Η ΠΡΩΤΗ ΣΕΛΙΔΑ ΤΗΣ ΕΠΙΣΚΕΨΗΣ, ΩΣ ΛΕΞΗ ΚΑΤΑΛΟΓΟΥ. Κρίνονται τρία: ότι κάθε
// διαδρομή πέφτει στη σωστή ομάδα, ότι σελίδα με μυστικό στη διεύθυνση δεν
// μετρά ποτέ ως ομάδα της· ότι η έξοδος είναι πάντα λέξη του καταλόγου.
import { SIGNUP_PAGES, pageGroup, firstPage } from './signupPage'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const HOST = 'properwise.gr'
const perf = (name?: string) => ({ getEntriesByType: () => (name === undefined ? [] : [{ name }]) as unknown as PerformanceEntryList })

// ── Η ΟΜΑΔΑ ΑΠΟ ΤΗ ΔΙΑΔΡΟΜΗ ────────────────────────────────────────────────
ok('αρχική', pageGroup('/') === 'home')
ok('λογιστές', pageGroup('/logistes') === 'accountant' && pageGroup('/logistes/') === 'accountant')
ok('λογιστές στα αγγλικά: λογιστές, όχι αγγλικά', pageGroup('/en/for-accountants') === 'accountant')
ok('οδηγός', pageGroup('/odigos/forologia-enoikion-2026') === 'guide' && pageGroup('/odigos') === 'guide')
ok('θεματικός κόμβος', pageGroup('/thema/forologia-enoikion') === 'guide')
ok('προθεσμίες και νέα', pageGroup('/prothesmies') === 'guide' && pageGroup('/nea') === 'guide')
ok('ενοικιαστής: επιστροφή ενοικίου, ακόμη και μέσα στους οδηγούς', pageGroup('/odigos/epistrofi-enoikiou') === 'tenant')
ok('ενοικιαστής: κόμβος ενοικιαστών', pageGroup('/thema/enoikiastes') === 'tenant')
ok('υπολογιστής: ιδιοκτήτης', pageGroup('/ypologismos-enfia') === 'owner' && pageGroup('/kathari-apodosi') === 'owner')
ok('πακέτα: ιδιοκτήτης', pageGroup('/paketa') === 'owner')
ok('αγγλικά', pageGroup('/en') === 'en' && pageGroup('/en/enfia-calculator') === 'en')
ok('κεφαλαία και κάθετος στο τέλος', pageGroup('/ODIGOS/') === 'guide')
ok('η εγγραφή η ίδια: other', pageGroup('/signup') === 'other' && pageGroup('/login') === 'other')
ok('λέξη που απλώς αρχίζει όμοια: όχι', pageGroup('/enfia') === 'other' && pageGroup('/logistesx') === 'other')
ok('κενό ή σκουπίδια: other', pageGroup('') === 'other' && pageGroup('όχι διαδρομή') === 'other')

// ΜΥΣΤΙΚΟ ΣΤΗ ΔΙΕΥΘΥΝΣΗ (/privacy: «εξαιρούνται εντελώς από τη μέτρηση»).
ok('σύνδεσμος λογιστή: other', pageGroup('/accountant/abc123token') === 'other')
ok('πύλη ενοικιαστή: other', pageGroup('/portal/abc123token') === 'other')
ok('check-in επισκέπτη: other', pageGroup('/checkin/abc123token') === 'other')
ok('επαλήθευση εγγράφου: other', pageGroup('/verify/abc123') === 'other')

// ── Η ΠΡΩΤΗ ΣΕΛΙΔΑ: ΑΠΟ ΤΗΝ ΚΑΤΑΓΡΑΦΗ ΠΛΟΗΓΗΣΗΣ, ΑΛΛΙΩΣ ΑΠΟ ΤΟΝ REFERRER ───
// Ηπια πλοήγηση ως το /signup: η καρτέλα θυμάται τη διεύθυνση με την οποία άνοιξε.
ok('ήπια πλοήγηση από τους λογιστές', firstPage(perf('https://properwise.gr/logistes?utm_source=linkedin'), '', HOST) === 'accountant')
// Πλήρης πλοήγηση (σκέτο <a>): η καταγραφή λέει /signup, ο referrer λέει από πού.
ok('πλήρης πλοήγηση: ο referrer του ίδιου τομέα', firstPage(perf('https://properwise.gr/signup?kind=firm'), 'https://properwise.gr/logistes', HOST) === 'accountant')
ok('και με www', firstPage(perf('https://www.properwise.gr/signup'), 'https://www.properwise.gr/odigos/x', HOST) === 'guide')
ok('ξένος referrer δεν είναι σελίδα μας', firstPage(perf('https://properwise.gr/signup'), 'https://www.google.com/', HOST) === 'other')
ok('απευθείας στην εγγραφή', firstPage(perf('https://properwise.gr/signup'), '', HOST) === 'other')
ok('η καταγραφή κερδίζει τον referrer', firstPage(perf('https://properwise.gr/ypologismos-enfia'), 'https://properwise.gr/logistes', HOST) === 'owner')
ok('χωρίς καταγραφή: ο referrer', firstPage(perf(), 'https://properwise.gr/en', HOST) === 'en')
ok('χωρίς performance', firstPage(undefined, '', HOST) === 'other')
ok('αν σπάσει: other', firstPage({ getEntriesByType: () => { throw new Error('όχι') } }, 'όχι διεύθυνση', HOST) === 'other')
ok('referrer πύλης με token: other', firstPage(perf('https://properwise.gr/signup'), 'https://properwise.gr/portal/tok', HOST) === 'other')

// Ο ΚΑΤΑΛΟΓΟΣ ΕΙΝΑΙ ΚΛΕΙΣΤΟΣ: τίποτα από τη διεύθυνση δεν περνά αυτούσιο.
const inputs = ['/', '/x/y/z', '/accountant/t?x=1', '/en/x', 'https://evil.example/?email=a@b.gr', '/odigos/%E2%9C%93']
ok('η έξοδος είναι πάντα λέξη του καταλόγου', inputs.every(p => (SIGNUP_PAGES as readonly string[]).includes(pageGroup(p))))
ok('ο κατάλογος έχει τις ομάδες της μέτρησης', ['home', 'owner', 'accountant', 'tenant', 'guide', 'en', 'other'].every(g => (SIGNUP_PAGES as readonly string[]).includes(g)) && SIGNUP_PAGES.length === 7)

console.log(`${fail ? '✗' : '✓'} πρώτη σελίδα: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
