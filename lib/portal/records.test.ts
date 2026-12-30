// npx tsx lib/portal/records.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Τα στοιχεία της φάσης 2 της πύλης (20261211160000): ιστορικό
// πληρωμών με απόδειξη, κατάσταση βλάβης, κοινοποιημένα έγγραφα, εγγύηση,
// μηνύματα και τρόπος επικοινωνίας. Η σελίδα διαβάζει ό,τι έστειλε η βάση
// αμυντικά (παλιά βάση χωρίς τα κλειδιά, λάθος τύποι), δεν γεννά κανένα ποσό
// με το χέρι και δεν φτιάχνει σύνδεσμο από τιμή που δεν στέκει.
import { readRecords, requestSteps, depositView, contactHref, receiptModel, receiptFileName, restOf, RECEIPT_EL, PORTAL_RECORDS_EL } from './records'
import { PORTAL_RECORDS_EN, PORTAL_RECEIPT_EN } from '../i18n/en/recipients'
import { fe, grDate } from '../core/format'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

// ── 1. ΠΑΛΙΑ ΒΑΣΗ Ή ΣΚΟΥΠΙΔΙΑ: ΚΕΝΑ, ΟΧΙ ΣΦΑΛΜΑ ────────────────────────────
{
  const r = readRecords({})
  ok('χωρίς κλειδιά: κενές λίστες', r.paid.length === 0 && r.requests.length === 0 && r.documents.length === 0 && r.messages.length === 0)
  ok('χωρίς κλειδιά: καμία εγγύηση, καμία επικοινωνία', r.deposit === null && r.contact === null)
  const s = readRecords(null)
  ok('null: κενά', s.paid.length === 0 && s.contact === null)
  const t = readRecords({ paid: 'x', requests: [null, 5, { title: '' }], documents: [{ id: 3 }], messages: [{ body: '' }] })
  ok('λάθος τύποι: πετιούνται', t.paid.length === 0 && t.requests.length === 0 && t.documents.length === 0 && t.messages.length === 0)
}

// ── 2. ΙΣΤΟΡΙΚΟ ΠΛΗΡΩΜΩΝ ─────────────────────────────────────────────────────
{
  const r = readRecords({ paid: [
    { year: 2026, month: 11, amount: 650, paid_on: '2026-11-03', method: 'Τραπεζική κατάθεση' },
    { year: 2026, month: 10, amount: '650.00', paid_on: null, method: '' },
    { year: 2026, month: 13, amount: 650 },
    { year: 2026, month: 9, amount: -5 },
  ] })
  ok('δύο έγκυρες δόσεις', r.paid.length === 2)
  ok('ποσό από κείμενο αριθμού', r.paid[1].amount === 650)
  ok('κενός τρόπος γίνεται null', r.paid[1].method === null)
  ok('μήνας εκτός 1 έως 12: έξω', !r.paid.some(p => p.month === 13))
  ok('αρνητικό ποσό: έξω', !r.paid.some(p => p.amount < 0))
}

// ── 3. ΚΑΤΑΣΤΑΣΗ ΒΛΑΒΗΣ ──────────────────────────────────────────────────────
{
  const r = readRecords({ requests: [
    { title: 'Διαρροή', status: 'in_progress', created_at: '2026-12-01T09:00:00Z', in_progress_at: '2026-12-02T10:00:00Z', resolved_at: null },
    { title: 'Θερμοσίφωνας', status: 'weird', created_at: '2026-11-01T09:00:00Z' },
  ] })
  ok('άγνωστη κατάσταση: «νέο»', r.requests[1].status === 'new')
  const s = requestSteps(r.requests[0])
  ok('τρία βήματα με σειρά', s.map(x => x.key).join() === 'received,in_progress,done')
  ok('σε εξέλιξη: φτάσαμε στα δύο πρώτα', s[0].reached && s[1].reached && !s[2].reached)
  ok('κάθε βήμα με την ημερομηνία του', s[0].at === '2026-12-01T09:00:00Z' && s[1].at === '2026-12-02T10:00:00Z' && s[2].at === null)
  const d = requestSteps({ title: 'x', status: 'done', created_at: '2026-12-01', in_progress_at: null, resolved_at: '2026-12-05' })
  ok('ολοκληρώθηκε χωρίς έναρξη: το μεσαίο περασμένο, χωρίς ημερομηνία', d[1].reached && d[1].at === null && d[2].reached && d[2].at === '2026-12-05')
  const n = requestSteps({ title: 'x', status: 'new', created_at: '2026-12-01', in_progress_at: null, resolved_at: null })
  ok('νέο: μόνο η παραλαβή', n[0].reached && !n[1].reached && !n[2].reached)
}

// ── 4. ΕΓΓΡΑΦΑ ───────────────────────────────────────────────────────────────
{
  const r = readRecords({ documents: [
    { id: '3f2b7c1e-9a4d-4e8f-b6a1-0c2d3e4f5a6b', name: 'Μισθωτήριο', category: 'Μίσθωση', date: '2026-01-10', mime: 'application/pdf', size: 1000 },
    { id: 'not-a-uuid', name: 'x' },
    { id: '3f2b7c1e-9a4d-4e8f-b6a1-0c2d3e4f5a6c', name: '' },
  ] })
  ok('μόνο έγγραφα με uuid', r.documents.length === 2)
  ok('χωρίς όνομα: παίρνει γενικό όνομα, όχι κενό', r.documents[1].name.length > 0)
}

// ── 5. ΕΓΓΥΗΣΗ ───────────────────────────────────────────────────────────────
{
  ok('χωρίς εγγύηση: τίποτα', depositView(readRecords({ deposit: { amount: null, returned: false } }).deposit) === null)
  const held = depositView(readRecords({ deposit: { amount: 1300, returned: false } }).deposit)
  ok('σε κατοχή', held?.state === 'held' && held.amount === 1300 && held.withheld === null)
  const back = depositView(readRecords({ deposit: { amount: 1300, returned: true, return_date: '2026-12-01', return_amount: 1250.5 } }).deposit)
  ok('επεστράφη με ποσό και ημερομηνία', back?.state === 'returned' && back.returnAmount === 1250.5 && back.returnDate === '2026-12-01')
  ok('η παρακράτηση βγαίνει από τον κώδικα, στρογγυλεμένη στο λεπτό', back?.withheld === 49.5)
  const full = depositView(readRecords({ deposit: { amount: 1300, returned: true, return_date: '2026-12-01', return_amount: 1300 } }).deposit)
  ok('ολόκληρη επιστροφή: καμία παρακράτηση', full?.withheld === null)
  const noAmt = depositView(readRecords({ deposit: { amount: 1300, returned: true, return_date: '2026-12-01', return_amount: null } }).deposit)
  ok('επεστράφη χωρίς καταχωρημένο ποσό: δεν μαντεύουμε', noAmt?.returnAmount === null && noAmt.withheld === null)
}

// ── 6. ΜΗΝΥΜΑΤΑ ΚΑΙ ΕΠΙΚΟΙΝΩΝΙΑ ──────────────────────────────────────────────
{
  const r = readRecords({ messages: [{ kind: 'notice', body: 'Διακοπή νερού', created_at: '2026-12-10T08:00:00Z' }, { kind: 'x', body: 'Γεια', created_at: '2026-12-09T08:00:00Z' }] })
  ok('ανακοίνωση και μήνυμα', r.messages[0].kind === 'notice' && r.messages[1].kind === 'message')
  ok('τηλέφωνο: tel χωρίς κενά', contactHref({ kind: 'phone', value: '69 1234 5678' }) === 'tel:6912345678')
  ok('τηλέφωνο με +30', contactHref({ kind: 'phone', value: '+30 210 123 4567' }) === 'tel:+302101234567')
  ok('email: mailto', contactHref({ kind: 'email', value: 'owner@example.com' }) === 'mailto:owner@example.com')
  ok('email που δεν στέκει: τίποτα', contactHref({ kind: 'email', value: 'javascript:alert(1)' }) === null)
  ok('τηλέφωνο με γράμματα: τίποτα', contactHref({ kind: 'phone', value: 'καλέστε με' }) === null)
  ok('readRecords: επικοινωνία μόνο με γνωστό είδος', readRecords({ contact: { kind: 'fax', value: '1' } }).contact === null)
}

// ── 7. Η ΑΠΟΔΕΙΞΗ: ΚΑΘΕ ΑΡΙΘΜΟΣ ΑΠΟ ΤΑ ΔΕΔΟΜΕΝΑ ──────────────────────────────
{
  const p = { year: 2026, month: 11, amount: 650, paid_on: '2026-11-03', method: 'Τραπεζική κατάθεση' }
  const ctx = { propertyName: 'Σπίτι Α', address: 'Οδός 1', tenantName: 'Ενοικιαστής Α', issuedAt: '2026-12-11T10:00:00Z' }
  const m = receiptModel(p, ctx, RECEIPT_EL)
  const text = JSON.stringify(m)
  ok('ποσό από τον μορφοποιητή', text.includes(JSON.stringify(fe(650)).slice(1, -1)))
  ok('ημερομηνία πληρωμής από τα δεδομένα', text.includes(grDate('2026-11-03')))
  ok('η περίοδος γράφεται', text.includes('Νοέμβριος 2026'))
  ok('ο ενοικιαστής και το ακίνητο', text.includes('Ενοικιαστής Α') && text.includes('Σπίτι Α'))
  ok('εκτός μητρώου επαλήθευσης: χωρίς αριθμό και QR', m.meta.id === '' && m.meta.verifyUrl === '')
  ok('κανένας άλλος αριθμός ποσού γραμμένος στο χέρι', !/\d+,\d\d€/.test(text.replace(JSON.stringify(fe(650)).slice(1, -1), '')))
  const noDate = JSON.stringify(receiptModel({ ...p, paid_on: null, method: null }, ctx, RECEIPT_EL))
  ok('χωρίς ημερομηνία ή τρόπο: οι γραμμές δεν γράφονται κενές', !noDate.includes('"value":""'))
  ok('όνομα αρχείου χωρίς επικίνδυνους χαρακτήρες', receiptFileName(p, 'Σπίτι/Α:1') === 'Apodeixi_2026-11_Σπίτι_Α_1')
}

// ── 7β. ΜΕΡΟΣ ΤΗΣ ΔΟΣΗΣ, ΕΚΜΙΣΘΩΤΗΣ, ΔΙΕΥΘΥΝΣΗ (30/12/2026) ─────────────────────
{
  const p = { year: 2026, month: 10, amount: 299.5, paid_on: null, method: null }
  const ctx = { propertyName: 'Οδός 47', address: 'Οδός 47', tenantName: null, landlord: 'Ονομα Επώνυμο', issuedAt: '2026-12-30T10:00:00Z' }
  const due = [{ year: 2026, month: 10, amount: 400.5 }, { year: 2026, month: 11, amount: 700 }]
  ok('ό,τι μένει μετρά μόνο τον ίδιο μήνα', restOf(p, [p], due) === 400.5)
  ok('δύο πληρωμές, τίποτα ανοιχτό: έναντι με μηδέν υπόλοιπο', restOf(p, [p, { ...p, amount: 400.5 }], []) === 0)
  ok('μία ολόκληρη πληρωμή', restOf(p, [p], [due[1]]) === null)
  const m = receiptModel(p, { ...ctx, rest: 400.5 }, RECEIPT_EL), text = JSON.stringify(m)
  ok('το μέρος δεν λέγεται εξόφληση', !text.includes('ως εξοφλημένη') && text.includes(fe(400.5)))
  ok('η κεφαλίδα έχει τον εκμισθωτή', m.issuer === 'Ονομα Επώνυμο')
  ok('η ίδια διεύθυνση μία φορά', !text.includes('Οδός 47 · Οδός 47'))
}

// ── 8. ΤΑ ΑΓΓΛΙΚΑ ΛΕΝΕ ΤΑ ΙΔΙΑ ────────────────────────────────────────────────
{
  const same = (a: object, b: object) => Object.keys(a).sort().join() === Object.keys(b).sort().join()
  ok('ίδια κλειδιά στις λέξεις των ενοτήτων', same(PORTAL_RECORDS_EL, PORTAL_RECORDS_EN))
  ok('ίδια κλειδιά στην απόδειξη', same(RECEIPT_EL, PORTAL_RECEIPT_EN))
  ok('δώδεκα μήνες στην αγγλική απόδειξη', PORTAL_RECEIPT_EN.months.length === 12)
  const en = JSON.stringify(receiptModel({ year: 2026, month: 11, amount: 650, paid_on: null, method: null },
    { propertyName: 'P', address: null, tenantName: null, issuedAt: '2026-12-11T10:00:00Z' }, PORTAL_RECEIPT_EN))
  ok('η αγγλική απόδειξη χωρίς ελληνικά', !/[α-ωΑ-Ω]/.test(en))
}

console.log(`records: ${pass} ✓, ${fail} ✗`)
if (fail) process.exit(1)
