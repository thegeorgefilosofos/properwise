import { mustDropPassword } from './emailCode'
import { readFileSync } from 'node:fs'

let n = 0, bad = 0
const ok = (name: string, c: boolean) => { n++; if (!c) { bad++; console.error(`✗ ${name}`) } }
const T = Date.parse('2027-01-01T10:00:00Z')
const at = (s: number) => new Date(T + s * 1000).toISOString()

ok('νέος λογαριασμός: τίποτα να πέσει',
  !mustDropPassword({ created_at: at(0), confirmation_sent_at: at(0.2), email_confirmed_at: at(40), last_sign_in_at: at(40) }))
// Κάποιος έβαλε ξένο email με δικό του password· ο κάτοχος ζητά κωδικό μέρες μετά.
ok('παλιός ανεπιβεβαίωτος: το password που δεν έβαλε ο κάτοχος πέφτει',
  mustDropPassword({ created_at: at(-3 * 86_400), confirmation_sent_at: at(0), email_confirmed_at: at(40), last_sign_in_at: at(40) }))
ok('χωρίς ώρα αποστολής: η ασφαλής πλευρά',
  mustDropPassword({ created_at: at(0), email_confirmed_at: at(40), last_sign_in_at: at(40) }))
ok('ήδη επιβεβαιωμένος που μπαίνει με κωδικό κρατά το password του',
  !mustDropPassword({ created_at: at(-9e6), confirmation_sent_at: at(-8e6), email_confirmed_at: at(-7e6), last_sign_in_at: at(40) }))

const signup = readFileSync('app/signup/page.tsx', 'utf8'), login = readFileSync('app/login/page.tsx', 'utf8')
ok('εγγραφή χωρίς password', !/type="password"|signUp\(/.test(signup))
ok('η σύνδεση με κωδικό δεν φτιάχνει λογαριασμό χωρίς Όρους', /shouldCreateUser: false/.test(login))
ok('η συνεδρία του κωδικού περνά από το δεύτερο βήμα', /afterEmailCode[\s\S]{0,260}return enter\(supabase\)/.test(login))

console.log(`auth/emailCode: ${n - bad} ✓ · ${bad} ✗`)
if (bad) process.exit(1)
