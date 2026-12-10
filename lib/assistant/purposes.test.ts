// npx tsx lib/assistant/purposes.test.ts
//
// Η ΚΛΕΙΣΤΗ ΛΙΣΤΑ ΤΩΝ ΣΚΟΠΩΝ ΤΟΥ /api/anthropic (10.12.2026). Κάθε σκοπός
// εκτός της Νόας έχει system από τον διακομιστή· ο σκοπός σάρωσης χωρά στο
// σχήμα της σάρωσης, αλλιώς η διαδρομή θα τον απέρριπτε πάντα με 400.
import { AI_PURPOSES, purposeOf, type AiPurpose } from './purposes'
import { systemForPurpose } from './purposePrompts'
import { SCAN_SHAPE } from './scanShape'

let pass = 0, fail = 0
function ok(name: string, cond: boolean, detail = '') {
  if (cond) pass++
  else { fail++; console.error('✗ ' + name + (detail ? `  (${detail})` : '')) }
}

const ids = Object.keys(AI_PURPOSES) as AiPurpose[]
ok('η Νόα είναι στη λίστα', ids.includes('noa'))
for (const id of ids) {
  ok(`«${id}»: αναγνωρίζεται`, purposeOf(id) === id)
  ok(`«${id}»: ταβάνι απάντησης`, Number.isInteger(AI_PURPOSES[id].maxTokens) && AI_PURPOSES[id].maxTokens > 0 && AI_PURPOSES[id].maxTokens <= 2000)
  if (id === 'noa') continue
  const sys = systemForPurpose(id)
  ok(`«${id}»: έχει system από τον διακομιστή`, typeof sys === 'string' && sys.length > 50, String(sys?.length))
  if (AI_PURPOSES[id].meter === 'scan') {
    ok(`«${id}»: το system χωρά στο σχήμα της σάρωσης`, sys.length < SCAN_SHAPE.maxSystemChars, String(sys.length))
    ok(`«${id}»: η απάντηση χωρά στο ταβάνι της σάρωσης`, AI_PURPOSES[id].maxTokens <= SCAN_SHAPE.maxTokens)
  }
}
// Η ανάγνωση εγγράφου και η φωτογραφία του myAADE κρατούν τα prompts που
// ελέγχονται ήδη αλλού (documents.test.ts, bulk.test.ts).
ok('ανάγνωση: το prompt της ανάγνωσης', systemForPurpose('doc_scan').startsWith('Διαβάζεις έγγραφα ακινήτων στην Ελλάδα'))
ok('myAADE: το prompt της φωτογραφίας', systemForPurpose('myaade_photo').startsWith('Διαβάζεις φωτογραφία ελληνικού φορολογικού εγγράφου'))

for (const bad of ['', 'NOA', 'general', '__proto__', 'toString', 'hasOwnProperty', 'constructor', null, undefined, 1, {}, ['noa']]) {
  ok(`άγνωστος σκοπός ${JSON.stringify(bad)}: απορρίπτεται`, purposeOf(bad) === null)
}

console.log(fail === 0 ? `✓ purposes: ${pass} έλεγχοι πέρασαν` : `✗ purposes: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
