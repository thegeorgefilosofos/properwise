// npx tsx supabase/functions/_shared/reminderWord.test.ts
// Μια δήλωση δεν «πληρώνεται»: ο σύνδεσμος του email λέει «Έγινε», όπως το
// κουμπί της Επισκόπησης (lib/home/markDone.ts), με τον ίδιο κανόνα.
import { buildEmail } from './reminderEmail.ts'
let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }
const link = (source: string | null, lang: 'el' | 'en' = 'el') => {
  const e = { id: 'e1', title: 'Χ', category: 'contract', event_date: '2027-03-01', amount: null, source }
  return />([^<]+)<\/a>/.exec(buildEmail([e] as never, '7days', new Map([['e1', 'https://x.gr/plirosa/T']]), lang).html.split('plirosa/T')[1] ?? '')?.[1]
}
ok('λύση μίσθωσης: Έγινε', link('tenant:t1:lease_termination') === 'Έγινε')
ok('νέα μίσθωση: Έγινε', link('tenant:t1:lease_decl') === 'Έγινε')
ok('φορολογική δήλωση: Έγινε', link('tax:e9-2027') === 'Έγινε')
ok('αγγλικά: Done', link('tenant:t1:lease_decl', 'en') === 'Done')
ok('δόση ΕΝΦΙΑ: Πλήρωσα', link('tax:enfia-instalment-2026-4') === 'Πλήρωσα')
ok('ενοίκιο και δικά σου: Πλήρωσα', link('tenant:t1:rent_due') === 'Πλήρωσα' && link('manual') === 'Πλήρωσα' && link(null) === 'Πλήρωσα')
console.log(`reminderWord: ${pass} ✓ · ${fail} ✗`)
if (fail) process.exit(1)
