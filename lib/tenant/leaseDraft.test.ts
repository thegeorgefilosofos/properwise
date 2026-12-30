// npx tsx lib/tenant/leaseDraft.test.ts
import { leaseDraft } from './leaseDraft'
import type { ScannedDoc } from '@/lib/billing/documents'

let pass = 0, fail = 0
const eq = (n: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.error(`✗ ${n}: ${JSON.stringify(a)}`) } }
const doc = (d: object) => ({ doc_type: 'lease', ...d }) as ScannedDoc

eq('ολόκληρο μισθωτήριο', leaseDraft(doc({ tenant_name: ' Δοκιμή Ενοικιαστή ', monthly_rent: 650, lease_start: '2026-02-01', lease_end: '2029-01-31', afm: '123 456 789', deposit: 1300, rent_due_day: 5 })),
  { name: 'Δοκιμή Ενοικιαστή', start: '2026-02-01', end: '2029-01-31', rent: '650', more: { afm: '123456789', deposit_amount: '1300', rent_due_day: '5' } })
eq('άλλο χαρτί δεν γεμίζει φόρμα', leaseDraft({ doc_type: 'bill', tenant_name: 'Χ' } as ScannedDoc), null)
eq('ό,τι δεν διαβάστηκε μένει κενό', leaseDraft(doc({})), { name: '', start: '', end: '', rent: '', more: {} })
eq('ημερομηνία που δεν υπάρχει και λήξη πριν από την έναρξη φεύγουν', leaseDraft(doc({ lease_start: '2026-02-30', lease_end: 'κάποτε' })), { name: '', start: '', end: '', rent: '', more: {} })
eq('λήξη πριν από την έναρξη φεύγει', leaseDraft(doc({ lease_start: '2026-05-01', lease_end: '2025-05-01' }))?.end, '')
eq('ΑΦΜ με λάθος ψηφία, μηδενική εγγύηση και ημέρα 40 φεύγουν', leaseDraft(doc({ afm: '12345', deposit: 0, rent_due_day: 40 }))?.more, {})

console.log(`${fail ? '✗' : '✓'} μισθωτήριο → ενοικιαστής: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
