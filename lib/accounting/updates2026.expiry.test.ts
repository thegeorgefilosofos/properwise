// ΟΣΑ ΕΛΗΞΑΝ ΔΕΝ ΜΕΝΟΥΝ «ΕΠΙΚΑΙΡΑ» (έλεγχος περιεχομένου, 06/12/2026).
//
// Το «Ανακαινίζω 2026» έκλεισε για νέες βεβαιώσεις στις 30/09/2026 και, δύο
// μήνες μετά, η εφαρμογή το έδειχνε ακόμη ως «νέο» στα «N νέα» της αρχικής,
// ως «επίκαιρο κανόνα» στη Λογιστική και ως μοχλό «έως 36.000€» στην Απόδοση.
// Η ημερομηνία λήξης ζει πλέον στην εγγραφή και το φίλτρο βγαίνει από το
// ημερολόγιο, όχι από το χέρι. Οι ημερομηνίες εδώ δίνονται ρητά, ώστε η
// δοκιμή να μη γερνά.
import {
  REGULATORY_UPDATES_2026, updatesForAudience, actionableUpdatesFor,
  liveUpdates, pastUpdates, isPastUpdate, pastLabel,
} from './updates2026'
import { YIELD_LEVERS, liveLevers } from '@/lib/market/greekMarket'
import { ANAK_ELIGIBILITY_CLOSED_TO } from './anakainisi2026'
import { planFor, fundingNow } from '@/lib/property/plan'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const get = (id: string) => REGULATORY_UPDATES_2026.find(u => u.id === id)!
const AUG = '2026-08-15', DEC = '2026-12-06', FEB27 = '2027-02-01', FEB28 = '2028-02-01'

// ── Η εγγραφή ξέρει πότε έκλεισε ────────────────────────────────────────────
const anak = get('anakainizo-2026')
ok('το «Ανακαινίζω 2026» έχει ημερομηνία κλεισίματος', anak.closedOn === '2026-09-30')
ok('η ημερομηνία βγαίνει από τη σταθερά του προγράμματος', ANAK_ELIGIBILITY_CLOSED_TO === '30/09/2026')
// Άρθρο 140 παρ. 1 ν. 5371/2026 (ΦΕΚ Α΄ 221/23.12.2026, σελ. 9934): «έως και την 31η Δεκεμβρίου 2027».
ok('το πλαφόν 3% λήγει με τη σταθερά του 2027', get('commercial-rent-cap-3pct').closedOn === '2027-12-31')
ok('κανόνας χωρίς λήξη δεν έχει closedOn', get('rent-bank-payment').closedOn === undefined)

// ── Πριν και μετά ──────────────────────────────────────────────────────────
ok('τον Αύγουστο το «Ανακαινίζω» είναι ακόμη ζωντανό', !isPastUpdate(anak, AUG))
ok('την ημέρα του κλεισίματος μετρά ακόμη', !isPastUpdate(anak, '2026-09-30'))
ok('τον Δεκέμβριο έχει κλείσει', isPastUpdate(anak, DEC))
ok('ζωντανά τον Δεκέμβριο: όχι το «Ανακαινίζω»', !liveUpdates(DEC).some(u => u.id === 'anakainizo-2026'))
ok('περασμένα τον Δεκέμβριο: μόνο το «Ανακαινίζω»', pastUpdates(DEC).map(u => u.id).join() === 'anakainizo-2026')
ok('ζωντανά + περασμένα = όλα', liveUpdates(DEC).length + pastUpdates(DEC).length === REGULATORY_UPDATES_2026.length)
ok('η ετικέτα λέει πότε', pastLabel(anak) === 'Έκλεισε 30/09/2026')
ok('η ετικέτα του πλαφόν λέει «Έληξε»', pastLabel(get('commercial-rent-cap-3pct')) === 'Έληξε 31/12/2027')

// ── Τα φίλτρα του προφίλ δεν δίνουν ό,τι έληξε ─────────────────────────────
ok('ο μακροχρόνιος δεν βλέπει το «Ανακαινίζω» τον Δεκέμβριο', !updatesForAudience('long_term', DEC).some(u => u.id === 'anakainizo-2026'))
ok('τον Αύγουστο το έβλεπε', updatesForAudience('long_term', AUG).some(u => u.id === 'anakainizo-2026'))
ok('εκκρεμότητα πλαφόν: ναι μέσα στο 2026', actionableUpdatesFor('long_term', DEC).some(a => a.update.id === 'commercial-rent-cap-3pct'))
ok('εκκρεμότητα πλαφόν: ναι και μέσα στο 2027', actionableUpdatesFor('long_term', FEB27).some(a => a.update.id === 'commercial-rent-cap-3pct'))
ok('εκκρεμότητα πλαφόν: όχι το 2028', !actionableUpdatesFor('long_term', FEB28).some(a => a.update.id === 'commercial-rent-cap-3pct'))

// ── Οι μοχλοί απόδοσης ──────────────────────────────────────────────────────
ok('ο μοχλός «Ανακαινίζω» έχει λήξη', YIELD_LEVERS.find(l => l.key === 'anakainizo')?.closedOn === '2026-09-30')
ok('τον Αύγουστο φαίνεται', liveLevers(AUG).some(l => l.key === 'anakainizo'))
ok('τον Δεκέμβριο δεν φαίνεται', !liveLevers(DEC).some(l => l.key === 'anakainizo'))
ok('οι υπόλοιποι μοχλοί μένουν', liveLevers(DEC).length === YIELD_LEVERS.length - 1)

// ── Τα προγράμματα της ανακαίνισης ─────────────────────────────────────────
const reno = planFor({ status: 'renovation' } as Parameters<typeof planFor>[0])!.funding
const aug = fundingNow(reno, AUG), dec = fundingNow(reno, DEC)
ok('τον Αύγουστο κανένα κλειστό', aug.every(r => !r.closed))
ok('τον Δεκέμβριο το «Ανακαινίζω» κλειστό', dec.find(r => r.f.id === 'anakainizo')?.closed === true)
ok('και τελευταίο', dec[dec.length - 1].f.id === 'anakainizo')
ok('με την ημερομηνία του', dec[dec.length - 1].label === 'Έκλεισε 30/09/2026')
ok('κανένα δεν σβήνεται', dec.length === reno.length)

console.log(`updates2026 λήξεις: ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`)
if (failed > 0) { process.exit(1) }
console.log('όλα πέρασαν')
