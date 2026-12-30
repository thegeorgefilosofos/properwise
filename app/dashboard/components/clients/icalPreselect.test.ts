// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ «ΣΥΝΔΕΣΗ AIRBNB / BOOKING» ΑΝΟΙΓΕΙ ΤΟ ΠΑΡΑΘΥΡΟ ΣΤΟ ΙΔΙΟ ΑΚΙΝΗΤΟ
// ─────────────────────────────────────────────────────────────────────────
// Η κάρτα ζει στην Επισκόπηση και στο Ημερολόγιο ενός ακινήτου. Το πάτημά της
// περνά από τη σελίδα στους Επισκέπτες και ανοίγει το κοινό παράθυρο. Αν σε
// κάποιο βήμα χαθεί το ακίνητο, το παράθυρο διαλέγει το πρώτο της λίστας και ο
// οικοδεσπότης συνδέει το Airbnb του Β στο ημερολόγιο του Α, χωρίς να το δει.
//
// Τι καρφώνεται:
//   1. ΣΥΜΠΕΡΙΦΟΡΑ (`icalPreselect`): το ζητούμενο ακίνητο επιλέγεται και όταν
//      δεν είναι το πρώτο· χωρίς αίτημα, ή με ακίνητο που δεν υπάρχει, το πρώτο.
//   2. ΑΛΥΣΙΔΑ (κείμενο): η σελίδα δίνει στην κάρτα το επιλεγμένο ακίνητο και
//      το περνά στους Επισκέπτες· οι Επισκέπτες το δίνουν στο `openIcal`· το
//      `openIcal` το δίνει στο `icalPreselect`.
//
// Τρέξε: npx tsx app/dashboard/components/clients/icalPreselect.test.ts
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { icalPreselect, stayPreselect } from './model'

let passed = 0, failed = 0
const fails: string[] = []
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; fails.push(name) } }

const HERE = dirname(fileURLToPath(import.meta.url))
const PAGE = readFileSync(join(HERE, '..', '..', 'page.tsx'), 'utf8')
const TAB = readFileSync(join(HERE, '..', 'TabClients.tsx'), 'utf8')
const HOOK = readFileSync(join(HERE, 'useClients.ts'), 'utf8')

const props = [{ id: 'p0' }, { id: 'p1' }, { id: 'p2' }]

// 1. Συμπεριφορά
ok('από την κάρτα του p1 επιλέγεται το p1, όχι το πρώτο', icalPreselect(props, 'p1') === 'p1')
ok('από την κάρτα του p2 επιλέγεται το p2', icalPreselect(props, 'p2') === 'p2')
ok('από το μενού, χωρίς ακίνητο, το πρώτο', icalPreselect(props, undefined) === 'p0')
ok('ακίνητο που δεν υπάρχει πια: το πρώτο', icalPreselect(props, 'gone') === 'p0')
ok('χωρίς ακίνητα: κενό', icalPreselect([], 'p1') === '')

// 1β. Νέα διαμονή: το ανοιχτό ακίνητο, αλλιώς το μοναδικό
ok('νέα διαμονή: το ανοιχτό ακίνητο', stayPreselect(props, 'p1') === 'p1')
ok('νέα διαμονή: το μοναδικό ακίνητο', stayPreselect([{ id: 'p0' }], null) === 'p0')
ok('νέα διαμονή: με πολλά και κανένα ανοιχτό διαλέγει ο χρήστης', stayPreselect(props, null) === '')

// 2. Αλυσίδα
const card = /<ChannelConnectCard[\s\S]*?\/>/.exec(PAGE)?.[0] ?? ''
ok('η κάρτα παίρνει το επιλεγμένο ακίνητο', /propertyId=\{selected\.id\}/.test(card))
ok('το πάτημα κρατά το ίδιο ακίνητο', /onConnect=\{\(\) => \{ setConnectFor\(selected\.id\);/.test(card))
ok('οι Επισκέπτες το παίρνουν', /<TabClients [^>]*connectPropertyId=\{connectFor\}/.test(PAGE))
ok('οι Επισκέπτες ξέρουν το ανοιχτό ακίνητο', /<TabClients [^>]*openPropertyId=\{selected\.id\}/.test(PAGE))
ok('και το δίνουν στη νέα διαμονή', /useClients\(\{[^}]*openPropertyId \}\)/.test(TAB) && /emptyStay\(stayPreselect\(props, openPropertyId\)\)/.test(HOOK))
ok('οι Επισκέπτες ανοίγουν το παράθυρο σε αυτό', /openIcal\(connectPropertyId\)/.test(TAB))
ok('το openIcal το δίνει στην επιλογή', /const openIcal = \(propertyId\?: string\)[\s\S]{0,300}setIcalPropertyId\(icalPreselect\(props, propertyId\)\)/.test(HOOK))

console.log(`icalPreselect: ${passed} passed, ${failed} failed${fails.length ? '\n  ✗ ' + fails.join('\n  ✗ ') : ''}`)
if (failed) process.exit(1)
