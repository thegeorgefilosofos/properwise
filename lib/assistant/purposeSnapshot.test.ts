// npx tsx lib/assistant/purposeSnapshot.test.ts   (ξαναγράφεται με: npx tsx scripts/purpose-texts.ts)
//
// ΤΑ PROMPTS ΠΟΥ ΧΤΙΖΟΝΤΑΙ ΑΠΟ ΤΟ ΛΕΞΙΛΟΓΙΟ ΤΗΣ ΦΟΡΜΑΣ, ΩΣ ΣΤΙΓΜΙΟΤΥΠΟ (#730).
// Η ανάγνωση εγγράφου (lib/billing/scanPrompt.ts), η φωτογραφία του myAADE
// (lib/myaade/photo.ts) και η ταξινόμηση φωτογραφίας (κατηγορίες του
// scanPrompt) χτίζονται από πίνακες του κώδικα. Αν τους εισήγαγε η διαδρομή
// /api/anthropic, η συνάρτησή της θα κουβαλούσε όλη τη μηχανή εγγράφων
// (documents, parse, invoiceIntel) για τρία κείμενα: +63 KB στη μέτρηση του
// διακομιστή (npm run perf:server). Η διαδρομή διαβάζει λοιπόν το
// lib/assistant/purposeTexts.ts, ένα σκέτο κείμενο. ΑΥΤΟΣ ο έλεγχος
// κοκκινίζει τη στιγμή που το λεξιλόγιο αλλάξει χωρίς να ξαναγραφτεί.
import { readFileSync } from 'node:fs'
import { SYSTEM_PROMPT, PHOTO_AI_CATEGORIES } from '../billing/scanPrompt'
import { PHOTO_PROMPT } from '../myaade/photo'
import { PHOTO_CLASSIFY_SYSTEM } from './purposePrompts'
import * as snap from './purposeTexts'

const FILE = 'lib/assistant/purposeTexts.ts'
const live = {
  DOC_SCAN_SYSTEM: SYSTEM_PROMPT,
  MYAADE_PHOTO_SYSTEM: PHOTO_PROMPT,
  PHOTO_CATEGORIES_LINE: PHOTO_AI_CATEGORIES.join(' | '),
}

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }
for (const [k, v] of Object.entries(live)) {
  ok(`${k}: το στιγμιότυπο είναι ίδιο με το λεξιλόγιο (αλλιώς: npx tsx scripts/purpose-texts.ts)`,
    (snap as Record<string, string>)[k] === v)
}
ok('η ταξινόμηση φωτογραφίας έχει τις κατηγορίες', PHOTO_CLASSIFY_SYSTEM.includes(live.PHOTO_CATEGORIES_LINE))
ok('το στιγμιότυπο δεν εισάγει τίποτα', !/^import /m.test(readFileSync(FILE, 'utf8')))
ok('η διαδρομή δεν φορτώνει τη μηχανή εγγράφων',
  !/billing\/scanPrompt|myaade\/photo/.test(readFileSync('lib/assistant/purposePrompts.ts', 'utf8').split('\n').filter(l => l.startsWith('import')).join('\n')))

console.log(fail === 0 ? `✓ purposeSnapshot: ${pass} έλεγχοι πέρασαν` : `✗ purposeSnapshot: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
