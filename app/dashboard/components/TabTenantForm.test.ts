// ═══════════════════════════════════════════════════════════════════════════
// Η ΦΟΡΜΑ ΤΟΥ ΝΕΟΥ ΕΝΟΙΚΙΑΣΤΗ: ΤΙ ΞΕΡΕΙ ΑΠΟ ΤΟ ΑΚΙΝΗΤΟ, ΠΟΙΟ ΠΕΔΙΟ ΦΤΑΙΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Πριν (17/11/2026) η φόρμα ξεκινούσε άδεια και το σφάλμα δεν έλεγε πεδίο, άρα
// δεν μπορούσε να μπει δίπλα σε κανένα: έβγαινε στο τέλος της φόρμας, εκτός
// οθόνης. Τρέξε: npx tsx app/dashboard/components/TabTenantForm.test.ts
// ═══════════════════════════════════════════════════════════════════════════
import { tenantDefaults, tenantFormProblem, tenantFieldId, blank, tenantRow } from './TabTenantTypes'
import { calcEnd, leaseTermOf } from './TabTenantHelpers'

let passed = 0, failed = 0
const fails: string[] = []
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; fails.push(name) } }

// Κατοικία μόνο για τύπο κατοικίας σε μακροχρόνια μίσθωση.
ok('διαμέρισμα σε μακροχρόνια → Κατοικία', tenantDefaults({ propType: 'apartment', status: 'rent_long' }).lease_category === 'residential')
ok('μονοκατοικία σε μακροχρόνια → Κατοικία', tenantDefaults({ propType: 'house', status: 'rent_long' }).lease_category === 'residential')
ok('διαμέρισμα σε βραχυχρόνια → χωρίς πρόταση', tenantDefaults({ propType: 'apartment', status: 'rent_short' }).lease_category === undefined)
ok('γραφείο σε μακροχρόνια → χωρίς πρόταση', tenantDefaults({ propType: 'office', status: 'rent_long' }).lease_category === undefined)
ok('άγνωστος τύπος → χωρίς πρόταση', tenantDefaults({ propType: null, status: 'rent_long' }).lease_category === undefined)

// Το μίσθωμα από θετικό στόχο του ακινήτου.
ok('στόχος 650 → μίσθωμα «650»', tenantDefaults({ targetRent: 650 }).monthly_rent === '650')
ok('στόχος 0 → κενό', tenantDefaults({ targetRent: 0 }).monthly_rent === undefined)
ok('χωρίς στόχο → κενό', tenantDefaults({ targetRent: null }).monthly_rent === undefined)
ok('χωρίς ακίνητο → τίποτα', Object.keys(tenantDefaults(null)).length === 0)

// Η κενή φόρμα με τις προτάσεις: η μόνη αλλαγή είναι τα δύο πεδία.
{
  const f = { ...blank(), ...tenantDefaults({ propType: 'apartment', status: 'rent_long', targetRent: 650 }) }
  ok('η φόρμα ξεκινά με Κατοικία και 650', f.lease_category === 'residential' && f.monthly_rent === '650')
}

// Το σφάλμα λέει πεδίο, ώστε να γραφτεί δίπλα του.
ok('χωρίς όνομα → πεδίο ονοματεπώνυμου', tenantFormProblem({ full_name: '  ', lease_category: 'residential' })?.field === 'full_name')
ok('χωρίς τύπο → πεδίο τύπου μίσθωσης', tenantFormProblem({ full_name: 'Μαρία', lease_category: '' })?.field === 'lease_category')
ok('πλήρης → κανένα πρόβλημα', tenantFormProblem({ full_name: 'Μαρία', lease_category: 'commercial' }) === null)
ok('κάθε πεδίο έχει δικό του id', tenantFieldId('full_name') !== tenantFieldId('lease_category'))
// Ο IBAN είσπραξης πάει στο QR και στην πύλη: λάθος ψηφίο σταματά εδώ, όχι στην τράπεζα.
ok('IBAN με λάθος ψηφίο → πεδίο IBAN', tenantFormProblem({ full_name: 'Μαρία', lease_category: 'residential', rent_iban: 'GR1601101250000000012300696' })?.field === 'rent_iban')
ok('έγκυρος IBAN με κενά → κανένα πρόβλημα', tenantFormProblem({ full_name: 'Μαρία', lease_category: 'residential', rent_iban: 'GR16 0110 1250 0000 0001 2300 695' }) === null)
ok('κενός IBAN → κανένα πρόβλημα (προαιρετικός)', tenantFormProblem({ full_name: 'Μαρία', lease_category: 'residential', rent_iban: '  ' }) === null)

// ── ΜΙΑ ΓΡΑΜΜΗ ΓΙΑ ΤΗΝ ΚΑΡΤΕΛΑ ΚΑΙ ΤΟΝ ΟΔΗΓΟ ΑΚΙΝΗΤΟΥ ──────────────────────────
// Ο οδηγός γράφει τον ενοικιαστή του νέου ακινήτου από την ίδια συνάρτηση με
// την καρτέλα «Ενοικιαστές»: ίδια κενά σε null, ίδια ημέρα πληρωμής 1–28.
{
  const f = { ...blank(), full_name: '  Μαρία Παπά  ', lease_category: 'residential' as const, monthly_rent: '650', rent_due_day: '31', lease_start: '2026-03-01' }
  const r = tenantRow(f, { propertyId: 'p1', userId: 'u1' }, null)
  ok('ονοματεπώνυμο χωρίς κενά στις άκρες', r.full_name === 'Μαρία Παπά')
  ok('ακίνητο και χρήστης', r.property_id === 'p1' && r.user_id === 'u1')
  ok('μίσθωμα ως αριθμός', r.monthly_rent === 650)
  ok('ημέρα πληρωμής ως το 28', r.rent_due_day === 28)
  ok('κενή λήξη → null', r.lease_end === null && r.lease_start === '2026-03-01')
  ok('κενά πεδία → null', r.email === null && r.afm === null && r.rent_iban === null)
  ok('η παλιά στήλη καθαρισμού σβήνει', r.cleaning === null && Array.isArray(r.streaming))
}
// Η ΛΗΞΗ ΠΟΥ ΓΡΑΦΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ ΜΕΝΕΙ ΟΠΩΣ ΤΗ ΓΡΑΦΕΙ. Η καρτέλα ξαναϋπολογίζει
// τη λήξη από έναρξη και τύπο, οπότε ο τύπος πρέπει να τη βγάζει ακριβώς.
{
  const start = '2026-03-01'
  const three = calcEnd(start, '36months', 0)
  ok('τριετία → «36 μήνες»', leaseTermOf(start, three).lease_type === '36months')
  const odd = leaseTermOf(start, '2027-08-15')
  ok('άλλη λήξη → προσαρμοσμένη', odd.lease_type === 'custom')
  ok('η προσαρμοσμένη ξαναβγάζει την ίδια λήξη', calcEnd(start, 'custom', odd.custom_lease_days) === '2027-08-15')
  const none = leaseTermOf(start, '')
  ok('χωρίς λήξη → οι προεπιλογές της κενής φόρμας', none.lease_type === blank().lease_type && none.custom_lease_days === blank().custom_lease_days)
}

console.log(`TabTenantForm.test.ts: ${passed} passed, ${failed} failed`)
if (failed) { console.log('FAILED:\n' + fails.map(f => '  ✗ ' + f).join('\n')); process.exit(1) }
