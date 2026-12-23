// npx tsx lib/metrics/accountantChannel.test.ts
//
// ΤΟ ΚΑΝΑΛΙ ΤΩΝ ΛΟΓΙΣΤΩΝ ΣΕ 30 ΗΜΕΡΕΣ. Κρίνονται: ο αναλυτής (μόνο μη αρνητικοί
// ακέραιοι περνούν στην οθόνη), τα ποσοστά με ανεξάρτητα γραμμένες τιμές·
// το συμβόλαιο της βάσης (πόρτα διαχειριστή, πλήθη μόνο, η αποδοχή γράφει ποιος
// λογιστής κάλεσε ποιον ιδιοκτήτη).
import { readFileSync, readdirSync } from 'node:fs'
import { parseAccountantChannel, accountantChannelLines, accountantChannelCsv } from './accountantChannel'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const RAW = {
  days: 30, active_accountants: 4, invites_sent: 120, inviting_accountants: 3,
  invites_signed_up: 18, invites_accepted: 12, invites_viewed: 9,
  invited_signups: 12, invited_paid: 3, organic_signups: 200, organic_paid: 10,
}

// ── Ο ΑΝΑΛΥΤΗΣ ─────────────────────────────────────────────────────────────
const c = parseAccountantChannel(RAW)
ok('διαβάζεται', c !== null)
ok('οι αριθμοί περνούν αυτούσιοι', c?.invitesSent === 120 && c?.invitingAccountants === 3 && c?.activeAccountants === 4)
ok('οι δύο ομάδες', c?.invited.signups === 12 && c?.invited.paid === 3 && c?.organic.signups === 200 && c?.organic.paid === 10)
ok('χωρίς απάντηση: null', parseAccountantChannel(null) === null && parseAccountantChannel('x') === null)
ok('χωρίς το βασικό κλειδί: null', parseAccountantChannel({ invites_sent: 1 }) === null)
const bad = parseAccountantChannel({ ...RAW, invites_sent: -5, invited_paid: 2.5, organic_paid: 'πολλά' })
ok('αρνητικό, δεκαδικό ή κείμενο γίνεται 0', bad?.invitesSent === 0 && bad?.invited.paid === 0 && bad?.organic.paid === 0)

// ── ΟΙ ΓΡΑΜΜΕΣ: ποσοστά γραμμένα με το χέρι ──────────────────────────────
const lines = c ? accountantChannelLines(c) : []
const line = (k: string) => lines.find(l => l.key === k)
ok('προσκλήσεις ανά λογιστή: 120/3 = 40', line('per_accountant')?.value === '40')
ok('από την πρόσκληση στην εγγραφή: 18 από 120 = 15%', line('invite_signup')?.rate === '15%')
ok('από την αποδοχή στην πρώτη ματιά: 9 από 12 αποδοχές = 75%', line('invite_view')?.rate === '75%')
ok('συνδρομή με πρόσκληση: 3 από 12 = 25%', line('paid_invited')?.rate === '25%')
ok('συνδρομή χωρίς λογιστή: 10 από 200 = 5%', line('paid_organic')?.rate === '5%')
const empty = accountantChannelLines(parseAccountantChannel({ ...RAW, invites_sent: 0, inviting_accountants: 0, invites_accepted: 0, invited_signups: 0, organic_signups: 0 })!)
ok('μηδέν βάση: κενό ποσοστό, όχι διαίρεση με μηδέν', empty.every(l => !/NaN|Infinity/.test(`${l.value}${l.rate}`)) && empty.find(l => l.key === 'invite_signup')?.rate === '')
ok('το CSV έχει κάθε γραμμή', c ? accountantChannelCsv(c).split('\r\n').filter(Boolean).length === lines.length + 1 : false)

// ── Η ΒΑΣΗ ─────────────────────────────────────────────────────────────────
const dir = 'supabase/migrations'
const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort()
const all = files.map(f => readFileSync(`${dir}/${f}`, 'utf8')).join('\n')
const lastDef = (name: string) => {
  const at = all.lastIndexOf(`create or replace function public.${name}(`)
  return at < 0 ? '' : all.slice(at, all.indexOf('\n$$;', at))
}
const fn = lastDef('metrics_accountant_channel')
ok('υπάρχει η συνάρτηση των 30 ημερών', fn.includes('p_days integer default 30'))
ok('μόνο για διαχειριστή με δεύτερο βήμα', /from public\.app_admins/.test(fn) && /private\.mfa_satisfied\(\)/.test(fn) && /errcode = '42501'/.test(fn))
ok('security definer με κλειδωμένο search_path', /security definer/.test(fn) && /set search_path = ''/.test(fn))
// Κάθε κλειδί της απάντησης είναι κλειδί του αναλυτή: καμία διεύθυνση, καμία ταυτότητα.
const built = fn.slice(fn.indexOf('jsonb_build_object('))
const keys = [...built.matchAll(/^\s*'([a-z_]+)',/gm)].map(m => m[1])
ok('δεν επιστρέφει διευθύνσεις ή ταυτότητες, μόνο πλήθη', keys.length === Object.keys(RAW).length && keys.every(k => k in RAW))
ok('κανείς άλλος δεν την εκτελεί', /revoke all on function public\.metrics_accountant_channel\(integer\) from public, anon, service_role;/.test(all)
  && /grant execute on function public\.metrics_accountant_channel\(integer\) to authenticated;/.test(all))
ok('κάθε κλειδί του αναλυτή το δίνει η βάση', Object.keys(RAW).every(k => fn.includes(`'${k}'`)))

// Ποιος λογιστής κάλεσε ποιον ιδιοκτήτη: η αποδοχή το γράφει στην ίδια γραμμή.
ok('νέα στήλη που σβήνει με τον λογαριασμό', /add column if not exists accepted_owner uuid references auth\.users\s*\(id\) on delete set null/.test(all))
const answer = lastDef('accountant_invite_answer')
ok('η αποδοχή γράφει τον ιδιοκτήτη', /set status = 'accepted', answered_at = now\(\), accepted_owner = v_me/.test(answer))
ok('η αποδοχή κρατά MFA και τον σύνδεσμο', /mfa_satisfied/.test(answer) && /'no_link'/.test(answer))

console.log(`${fail ? '✗' : '✓'} κανάλι λογιστών: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
