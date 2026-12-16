// npx tsx lib/portal/checkinRefusal.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Η `submit_checkin` απαντά σκέτο `false` για άκυρο σύνδεσμο και
// για το όριο των τριών υποβολών την ώρα. Ο επισκέπτης που έπεφτε στο όριο
// διάβαζε «Έλεγξε τα στοιχεία»: έψαχνε λάθος σε στοιχεία που ήταν σωστά. Η
// σελίδα ξαναδιαβάζει τον σύνδεσμο και λέει ό,τι έμαθε.
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkinRefusal, checkinOutcome, CHECKIN_SAY } from './checkinRefusal'
import { CHECKIN_EN } from '../i18n/en/recipients'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

ok('ο σύνδεσμος ισχύει: όριο', checkinRefusal('ok') === 'limited')
ok('ο σύνδεσμος δεν βρέθηκε: έφυγε', checkinRefusal('notfound') === 'gone')
// Η δεύτερη ανάγνωση απέτυχε: δεν ξέρουμε γιατί αρνήθηκε. Ούτε όριο ούτε
// δίκτυο· ένα ουδέτερο μήνυμα που δεν ισχυρίζεται τίποτα.
ok('η δεύτερη ανάγνωση απέτυχε: άγνωστο', checkinRefusal('offline') === 'unknown')
ok('το μήνυμα του ορίου λέει πότε', CHECKIN_SAY.limited.endsWith('Νέα προσπάθεια σε μία ώρα.'))
ok('το ουδέτερο μήνυμα', CHECKIN_SAY.unknown === 'Η υποβολή δεν ολοκληρώθηκε. Νέα προσπάθεια σε λίγο.')
const EN = CHECKIN_EN as Record<string, unknown>
ok('αγγλικά: όριο σε μία ώρα', typeof EN.limited === 'string' && /in an hour\.$/.test(EN.limited as string))
ok('αγγλικά: ουδέτερο', typeof EN.unknown === 'string')

// Η ΣΕΙΡΑ ΤΗΣ ΥΠΟΒΟΛΗΣ, ΜΕ ΣΥΜΠΕΡΙΦΟΡΑ. Το αποτέλεσμα έρχεται μόνο αφού
// απαντήσει και η δεύτερη ανάγνωση· ως τότε το κουμπί μένει «Αποστολή…».
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const src = readFileSync(join(ROOT, 'app/checkin/[token]/page.tsx'), 'utf8')
ok('η σελίδα περνά από το checkinOutcome και μετά σβήνει το «Αποστολή…»', /await checkinOutcome\([\s\S]*?\);\s*setSending\(false\);/.test(src))
ok('η σελίδα δεν γράφει πια «Έλεγξε τα στοιχεία»', !/Έλεγξε τα στοιχεία/.test(src))
// Πλάτη και αυτόματη συμπλήρωση: όλα τα πεδία στο ίδιο πλέγμα, το τηλέφωνο ως τηλέφωνο.
ok('ονοματεπώνυμο: autoComplete="name"', /id="ci-name"[^>]*autoComplete="name"/.test(src))
ok('email: autoComplete="email"', /id="ci-email"[^>]*autoComplete="email"/.test(src))
// Οι σειρές του πλέγματος: ταυτότητα|εθνικότητα, γέννηση|άφιξη, τηλέφωνο|άτομα,
// email σε όλη τη σειρά. Το email στη μισή στήλη τύλιγε την ετικέτα του.
const order = ['ci-id', 'ci-nat', 'ci-birth', 'ci-arrival', 'ci-phone', 'ci-guests', 'ci-email'].map(id => src.indexOf(`id="${id}"`))
ok(`σειρά πεδίων (${order.join(',')})`, order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])))
ok('email σε όλη τη σειρά', /gridColumn: '1 \/ -1' \}\}><label htmlFor="ci-email"/.test(src))
ok('τηλέφωνο: type="tel", inputMode="tel", autoComplete="tel"',
  /id="ci-phone"(?=[^>]*type="tel")(?=[^>]*inputMode="tel")(?=[^>]*autoComplete="tel")/.test(src))

async function flow() {
  const ans = (data: unknown, error: unknown = null) => async () => ({ data, error });
  {
    const log: string[] = []
    const recheck = async () => { await new Promise(r => setTimeout(r, 5)); log.push('recheck'); return { data: { property: {} }, error: null } }
    const out = await checkinOutcome(ans(false), recheck)
    log.push('outcome')
    ok(`άρνηση με ισχύοντα σύνδεσμο: όριο (${out})`, out === 'limited')
    ok(`το αποτέλεσμα μετά τη δεύτερη ανάγνωση (${log.join('→')})`, log.join() === 'recheck,outcome')
  }
  {
    let rechecked = false
    const out = await checkinOutcome(ans(true), async () => { rechecked = true; return { data: null, error: null } })
    ok(`δεκτή: στάλθηκε, χωρίς δεύτερη ανάγνωση (${out})`, out === 'sent' && !rechecked)
    ok('σφάλμα δικτύου: δίκτυο', (await checkinOutcome(ans(null, { message: 'x' }), ans(null))) === 'network')
    ok('άρνηση, ο σύνδεσμος έφυγε', (await checkinOutcome(ans(false), ans(null))) === 'gone')
    ok('άρνηση, η δεύτερη ανάγνωση απέτυχε', (await checkinOutcome(ans(false), ans(null, { message: 'x' }))) === 'unknown')
  }
}

flow().then(() => {
  console.log(`checkinRefusal: ${pass} ✓, ${fail} ✗`)
  if (fail) process.exit(1)
})
