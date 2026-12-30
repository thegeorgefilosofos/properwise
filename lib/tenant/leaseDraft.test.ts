// npx tsx lib/tenant/leaseDraft.test.ts
import { leaseDraft, mergeLease, rentOn, stepsAfter } from './leaseDraft'
import { leaseNotes, LEASE_READ_EL } from './leaseWords'
import { applyRentSteps } from '@/app/dashboard/components/tenantSaved'
import type { ScannedDoc } from '@/lib/billing/documents'
import type { SupabaseClient } from '@supabase/supabase-js'

let pass = 0, fail = 0
const eq = (n: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.error(`✗ ${n}: ${JSON.stringify(a)}`) } }
const today = '2026-12-30'
const doc = (d: object) => ({ doc_type: 'lease', ...d }) as ScannedDoc
const read = (d: object, page = false) => leaseDraft(doc(d), today, page)
const none = { afm: '', deposit_amount: '', rent_due_day: '' }
const plain = (s: string) => s.replace(/\u00A0/g, ' ')

eq('ολόκληρο μισθωτήριο', read({ tenant_name: ' Δοκιμή Ενοικιαστή ', monthly_rent: 650, lease_start: '2026-02-01', lease_end: '2029-01-31', afm: '123 456 783', deposit: 1300, rent_due_day: 5 }),
  { name: 'Δοκιμή Ενοικιαστή', start: '2026-02-01', end: '2029-01-31', rent: '650', more: { afm: '123456783', deposit_amount: '1300', rent_due_day: '5' }, badAfm: false, others: [], steps: [], atak: '', note: '' })
eq('άλλο χαρτί δεν γεμίζει φόρμα', leaseDraft({ doc_type: 'bill', tenant_name: 'Χ' } as ScannedDoc, today), null)
eq('ό,τι δεν διαβάστηκε μένει κενό', [read({})?.name, read({})?.rent, read({})?.more], ['', '', none])
eq('ημερομηνία που δεν υπάρχει φεύγει', [read({ lease_start: '2026-02-30', lease_end: 'κάποτε' })?.start, read({ lease_end: 'κάποτε' })?.end], ['', ''])
eq('λήξη πριν από την έναρξη φεύγει', read({ lease_start: '2026-05-01', lease_end: '2025-05-01' })?.end, '')
eq('μηδενική εγγύηση και ημέρα 40 φεύγουν', read({ deposit: 0, rent_due_day: 40 })?.more, none)
eq('τέλος του μήνα: φαίνεται ό,τι γράφεται', read({ rent_due_day: 31 })?.more.rent_due_day, '28')
eq('ΑΦΜ με ένα ψηφίο λάθος: φεύγει και το λέμε', [read({ afm: '123456789' })?.more.afm, read({ afm: '123456789' })?.badAfm], ['', true])
eq('το ΑΦΜ του ιδιοκτήτη δεν γίνεται του ενοικιαστή', read({ afm: '123456783', owners: [{ name: 'Ι', afm: '123456783' }] })?.more.afm, '')

// ── Ενοίκιο που ανεβαίνει ──
const rent_steps = [{ from: '2025-02-01', rent: 700 }, { from: '2026-02-01', rent: 720 }, { from: '2027-02-01', rent: 740 }, { from: '2028-02-01', rent: 760 }]
const up = read({ monthly_rent: 700, lease_start: '2025-02-01', rent_steps })!
eq('στη φόρμα το σημερινό ενοίκιο, όχι του πρώτου έτους', up.rent, '720')
eq('η επόμενη και οι μετά από αυτήν', stepsAfter(up.steps, today).map(s => s.rent), [740, 760])
eq('κάθε μέρα με το δικό της ποσό', ['2024-01-01', '2025-05-01', '2026-02-01', '2027-02-01'].map(d => rentOn(up.steps, d)), [700, 700, 720, 740])
eq('ίδιο ποσό παντού δεν είναι αλλαγή', read({ monthly_rent: 700, rent_steps: rent_steps.map(s => ({ ...s, rent: 700 })) })?.steps, [])
eq('διαστήματα με λάθος σειρά ή ποσό δεν περνούν', [read({ rent_steps: [...rent_steps].reverse() })?.steps, read({ rent_steps: [{ from: '2026-01-01', rent: 1 }, { from: 'x', rent: 2 }] })?.steps], [[], []])

// ── Δύο ενοικιαστές ──
const two = read({ tenant_name: 'Πέτρος Δοκιμίου, Σοφία Δοκιμίου', co_tenants: [{ name: 'Σοφία Δοκιμίου', afm: '091100066' }] })!
eq('ο πρώτος μόνος του στο όνομα', two.name, 'Πέτρος Δοκιμίου')
eq('«και» ανάμεσα', read({ tenant_name: 'Πέτρος Δοκιμίου και Σοφία Δοκιμίου', co_tenants: [{ name: 'Σοφία Δοκιμίου' }] })?.name, 'Πέτρος Δοκιμίου')
eq('ο δεύτερος στις σημειώσεις, μαζί με τις μακρινές αυξήσεις', leaseNotes(two.others, [{ from: '2028-02-01', rent: 760 }]), 'Ενοικιαστής και: Σοφία Δοκιμίου, ΑΦΜ 091100066\nΕνοίκιο 760,00€ από 01/02/2028')
eq('χωρίς άλλους, καμία σημείωση', leaseNotes([], []), '')

// ── Πολλές σελίδες ──
const p1 = read({ tenant_name: 'Νίκος', lease_start: '2026-02-01' })!
const p2 = leaseDraft({ doc_type: 'other', monthly_rent: 500, deposit: 500, tenant_name: 'Άλλος' } as ScannedDoc, today, true)!
eq('η δεύτερη σελίδα συμπληρώνει, δεν αντικαθιστά', [mergeLease(p1, p2).name, mergeLease(p1, p2).rent, mergeLease(p1, p2).more.deposit_amount], ['Νίκος', '500', '500'])
eq('σελίδα χωρίς τίποτα χρήσιμο', leaseDraft({ doc_type: 'other' } as ScannedDoc, today, true), null)
eq('ολόκληρο νέο μισθωτήριο παίρνει τη θέση του προηγούμενου', mergeLease(p1, read({ tenant_name: 'Άλλος', monthly_rent: 9, lease_start: '2026-03-01' })!).name, 'Άλλος')
eq('οι λέξεις λένε τι θα γίνει', plain(LEASE_READ_EL.nextStep({ from: '2027-02-01', rent: 740 })), 'Από 01/02/2027 το ενοίκιο γίνεται 740,00€. Αλλάζει μόνο του.')

// ── Η βάση: περασμένες δόσεις με το δικό τους ποσό, επόμενη αύξηση στην ώρα της ──
async function saved() {
  const rows = [{ id: 'a', due_date: '2025-12-05', amount: 720, base_rent: 720 }, { id: 'b', due_date: '2026-03-05', amount: 720, base_rent: 720 }]
  const wrote: unknown[] = []
  const db = { from: (t: string) => ({
    update: (p: unknown) => ({ eq: async () => { wrote.push([t, p]); return { error: null } } }),
    select: () => ({ eq: () => ({ eq: () => ({ lte: async () => ({ data: rows, error: null }) }) }) }),
    upsert: async (r: { id: string; amount: number; base_rent: number }[]) => { wrote.push([t, r.map(x => [x.id, x.amount, x.base_rent])]); return { error: null } },
  }) } as unknown as SupabaseClient
  eq('γράφτηκε', await applyRentSteps(db, 't1', up.steps, today), true)
  eq('ραντεβού για το 2027 και μόνο η δόση του 2025 αλλάζει ποσό', wrote, [['tenants', { pending_rent: 740, pending_rent_from: '2027-02-01' }], ['rent_payments', [['a', 700, 700]]]])
}
void saved().then(() => {
  console.log(`${fail ? '✗' : '✓'} μισθωτήριο → ενοικιαστής: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
  if (fail) process.exit(1)
})
