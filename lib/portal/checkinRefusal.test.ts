// npx tsx lib/portal/checkinRefusal.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Η `submit_checkin` απαντά σκέτο `false` για άκυρο σύνδεσμο και
// για το όριο των τριών υποβολών την ώρα. Ο επισκέπτης που έπεφτε στο όριο
// διάβαζε «Έλεγξε τα στοιχεία»: έψαχνε λάθος σε στοιχεία που ήταν σωστά. Η
// σελίδα ξαναδιαβάζει τον σύνδεσμο και λέει ό,τι έμαθε.
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkinRefusal, CHECKIN_SAY } from './checkinRefusal'
import { CHECKIN_EN } from '../i18n/en/recipients'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

ok('ο σύνδεσμος ισχύει: όριο', checkinRefusal('ok') === 'limited')
ok('ο σύνδεσμος δεν βρέθηκε: έφυγε', checkinRefusal('notfound') === 'gone')
// Ο διακομιστής ΑΠΑΝΤΗΣΕ στην υποβολή (false)· μια δεύτερη ανάγνωση που
// αποτυγχάνει δεν κάνει την άρνηση πρόβλημα δικτύου.
ok('η δεύτερη ανάγνωση απέτυχε: όριο, όχι δίκτυο', checkinRefusal('offline') === 'limited')
ok('το μήνυμα του ορίου δεν στέλνει να ελέγξει τα στοιχεία', !/Έλεγξε τα στοιχεία/.test(CHECKIN_SAY.limited))
ok('το αγγλικό μήνυμα του ορίου υπάρχει', typeof (CHECKIN_EN as Record<string, unknown>).limited === 'string')

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const src = readFileSync(join(ROOT, 'app/checkin/[token]/page.tsx'), 'utf8')
ok('η σελίδα ξαναδιαβάζει τον σύνδεσμο μετά από άρνηση', /checkinRefusal\(linkLoad\(/.test(src))
ok('η σελίδα δεν γράφει πια «Έλεγξε τα στοιχεία»', !/Έλεγξε τα στοιχεία/.test(src))
// Πλάτη και αυτόματη συμπλήρωση: όλα τα πεδία στο ίδιο πλέγμα, το τηλέφωνο ως τηλέφωνο.
ok('ονοματεπώνυμο: autoComplete="name"', /id="ci-name"[^>]*autoComplete="name"/.test(src))
ok('email: autoComplete="email"', /id="ci-email"[^>]*autoComplete="email"/.test(src))
// Οι σειρές του πλέγματος: ταυτότητα|εθνικότητα, γέννηση|άφιξη, τηλέφωνο|άτομα,
// email σε όλη τη σειρά. Το email στη μισή στήλη τύλιγε την ετικέτα του.
const order = ['ci-id', 'ci-nat', 'ci-birth', 'ci-arrival', 'ci-phone', 'ci-guests', 'ci-email'].map(id => src.indexOf(`id="${id}"`))
ok(`σειρά πεδίων (${order.join(',')})`, order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])))
ok('email σε όλη τη σειρά', /gridColumn: '1 \/ -1' \}\}><label htmlFor="ci-email"/.test(src))
ok('το «Αποστολή…» μένει ως την απάντηση της δεύτερης ανάγνωσης', !/setSending\(false\);\n\s*\/\/ Το σφάλμα δικτύου/.test(src))
ok('τηλέφωνο: type="tel", inputMode="tel", autoComplete="tel"',
  /id="ci-phone"(?=[^>]*type="tel")(?=[^>]*inputMode="tel")(?=[^>]*autoComplete="tel")/.test(src))

console.log(`checkinRefusal: ${pass} ✓, ${fail} ✗`)
if (fail) process.exit(1)
