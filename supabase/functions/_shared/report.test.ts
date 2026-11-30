// npx tsx supabase/functions/_shared/report.test.ts
//
// ΚΑΝΕΝΑ ΚΛΕΙΔΙ ΣΕ ΚΑΤΑΓΡΑΦΗ. Ο νομικός έλεγχος του Φ1 (Κ37) βρήκε ότι το scrub
// δεν έκρυβε ονόματα πεδίων όπως `key`, `secret`, `subscription` και ότι το
// console.error τύπωνε το ωμό `extra` πριν από κάθε καθαρισμό. Το κλειδί myDATA
// (Ocp-Apim-Subscription-Key, aade-user-id) περνά από τις συναρτήσεις άκρου.
import { scrub } from './report.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

const out = scrub({
  subscriptionKey: 'K-SECRET',
  'Ocp-Apim-Subscription-Key': 'K-SECRET',
  'aade-user-id': 'logistis1',
  clientSecret: 's3cr3t',
  apiKey: 'abc',
  authorization: 'Bearer x',
  email: 'a@b.gr',
  pages: 3,
  status: 'timeout',
}) ?? {}

for (const k of ['subscriptionKey', 'Ocp-Apim-Subscription-Key', 'aade-user-id', 'clientSecret', 'apiKey', 'authorization', 'email']) {
  ok(`κρύβεται: ${k}`, out[k] === '[redacted]')
}
ok('μένει: pages', out.pages === 3)
ok('μένει: status', out.status === 'timeout')
ok('χωρίς extra: undefined', scrub(undefined) === undefined)
ok('καμία τιμή μυστικού δεν επιβιώνει', !JSON.stringify(out).includes('K-SECRET') && !JSON.stringify(out).includes('s3cr3t'))

console.log(`report: ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
