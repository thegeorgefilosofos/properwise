// npx tsx supabase/functions/_shared/mydataKeys.test.ts
//
// Ε2β (απόφαση ιδιοκτήτη 7/12/2026): ΠΟΤΕ ΦΥΛΑΓΕΤΑΙ ΚΑΙ ΠΟΤΕ ΣΒΗΝΕΤΑΙ ΤΟ ΚΛΕΙΔΙ.
// Φυλάγεται μόνο αφού η ΑΑΔΕ το δεχτεί. Σβήνεται μόλις η ΑΑΔΕ το απορρίψει.
// Η απόφαση δεν επιστρέφει ποτέ το ίδιο το κλειδί.
import { credsFromBody, afterRun } from './mydataKeys.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

const K = 'abcdefghijklmnop1234'
ok('χωρίς τίποτα στο σώμα: από το φυλαγμένο', credsFromBody({}).kind === 'stored')
const b = credsFromBody({ aadeUserId: ' user ', key: ` ${K} ` })
ok('με όνομα και κλειδί: από το σώμα, καθαρισμένα', b.kind === 'body' && b.creds.aadeUserId === 'user' && b.creds.key === K)
ok('κλειδί λάθος μορφής: κωδικός, όχι το κλειδί', (() => { const r = credsFromBody({ aadeUserId: 'u', key: 'short!' }); return r.kind === 'bad' && r.reason === 'bad_key_shape' && !JSON.stringify(r).includes('short!') })())
ok('όνομα με κενό: bad_user', (() => { const r = credsFromBody({ aadeUserId: 'a b', key: K }); return r.kind === 'bad' && r.reason === 'bad_user' })())
ok('μόνο κλειδί χωρίς όνομα: bad_user', (() => { const r = credsFromBody({ key: K }); return r.kind === 'bad' && r.reason === 'bad_user' })())

const okRun = { ok: true, clients: 1, added: 2, failed: 0, partial: false }
const auth = { ok: false, reason: 'auth', clients: 1, added: 0, failed: 1, partial: false }
const down = { ok: false, reason: 'server', clients: 1, added: 0, failed: 1, partial: false }
ok('νέο κλειδί που η ΑΑΔΕ δέχτηκε: φυλάγεται', afterRun(okRun, 'body').store && !afterRun(okRun, 'body').drop)
ok('νέο κλειδί που η ΑΑΔΕ απέρριψε: ΔΕΝ φυλάγεται', !afterRun(auth, 'body').store && !afterRun(auth, 'body').drop)
ok('φυλαγμένο κλειδί που η ΑΑΔΕ απέρριψε: σβήνεται, λόγος key_rejected', afterRun(auth, 'stored').drop && afterRun(auth, 'stored').reason === 'key_rejected')
ok('φυλαγμένο που δούλεψε: ούτε ξαναγράφεται ούτε σβήνεται', !afterRun(okRun, 'stored').store && !afterRun(okRun, 'stored').drop)
ok('ΑΑΔΕ εκτός: δεν φυλάγεται (δεν ξέρουμε αν ισχύει), δεν σβήνεται', !afterRun(down, 'body').store && !afterRun(down, 'stored').drop)
ok('ΑΦΜ που η ΑΑΔΕ αρνείται (403 ανά πελάτη): το κλειδί ισχύει, φυλάγεται', afterRun({ ...okRun, failed: 1, added: 0 }, 'body').store)

console.log(`mydataKeys: ${pass} ✓ · ${fail} ✗`)
if (fail) process.exit(1)
