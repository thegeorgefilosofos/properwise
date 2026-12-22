// npx tsx supabase/functions/_shared/emailCopy/correctionNotice.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ EMAIL ΤΗΣ ΔΙΟΡΘΩΣΗΣ: ΥΠΗΡΕΣΙΑΚΟ, ΜΕ ΤΗΝ ΠΗΓΗ, ΧΩΡΙΣ ΑΠΕΓΓΡΑΦΗ
// ─────────────────────────────────────────────────────────────────────────
// Το «σε ειδοποιούμε» της πρότασης ευθύνης (lib/legal/corrections.ts). Ελέγχεται:
//   · χωρίς περίληψη δεν στέλνεται (null), σε καμία γλώσσα·
//   · η περίληψη και η πηγή γράφονται με διαφυγή· σύνδεσμος μόνο https·
//   · είναι συναλλακτικό: ούτε σύνδεσμος απεγγραφής, ούτε στα εμπορικά·
//   · κλείνει με την πρόταση ευθύνης αυτούσια.
// ═══════════════════════════════════════════════════════════════════════════
import { CATALOG } from '../emailCopy.ts'
import { CATALOG_EN } from './en/index.ts'
import { policyFor } from '../emailPolicy.ts'
import { COMMERCIAL } from '../lifecycleConsent.ts'
import { LIABILITY_LINE } from '../../../../lib/legal/corrections.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

const el = CATALOG.correction_notice
const en = CATALOG_EN.correction_notice
ok('υπάρχει στα ελληνικά και στα αγγλικά', typeof el === 'function' && typeof en === 'function')

const base = {
  appUrl: 'https://properwise.gr', name: 'Μαρία', unsubUrl: 'https://properwise.gr/unsubscribe/t',
  area: 'enfia', summaryEl: 'Ο συντελεστής οικοπέδου <b>διορθώθηκε</b>.', summaryEn: 'The plot coefficient was corrected.',
  source: 'ν. 4223/2013', sourceUrl: 'https://www.aade.gr/enfia', correctionDate: '22/12/2026',
}

ok('χωρίς περίληψη, ελληνικά: δεν στέλνεται', el({ ...base, summaryEl: '  ' }) === null)
ok('χωρίς περίληψη, αγγλικά: δεν στέλνεται', en({ ...base, summaryEn: undefined }) === null)

const o = el(base)!
ok('θέμα με την περιοχή', o.subject === 'Διορθώσαμε έναν υπολογισμό: ΕΝΦΙΑ')
ok('η περίληψη με διαφυγή', o.html.includes('Ο συντελεστής οικοπέδου &lt;b&gt;διορθώθηκε&lt;/b&gt;.'))
ok('η πηγή με σύνδεσμο https', o.html.includes('href="https://www.aade.gr/enfia"') && o.html.includes('Πηγή: ν. 4223/2013'))
ok('η ημερομηνία της διόρθωσης', o.html.includes('το διορθώσαμε στις 22/12/2026'))
ok('κλείνει με την πρόταση ευθύνης', o.html.includes(LIABILITY_LINE.el))
ok('χωρίς σύνδεσμο απεγγραφής (συναλλακτικό)', !o.html.includes('/unsubscribe/'))

const bad = el({ ...base, sourceUrl: 'javascript:alert(1)' })!
ok('σύνδεσμος που δεν είναι https: μόνο το κείμενο της πηγής', !bad.html.includes('javascript:') && bad.html.includes('Πηγή: ν. 4223/2013'))
const unknown = el({ ...base, area: 'weather' })!
ok('άγνωστη περιοχή: γενικό θέμα', unknown.subject === 'Διορθώσαμε έναν υπολογισμό')

const e = en(base)!
ok('αγγλικό θέμα', e.subject === 'We corrected a calculation: ENFIA')
ok('αγγλικά: η πρόταση ευθύνης', e.html.includes(LIABILITY_LINE.en))
ok('αγγλικά: χωρίς απεγγραφή', !e.html.includes('/unsubscribe/'))
ok('αγγλικά: χωρίς αγγλική πηγή, η ελληνική', e.html.includes('Source: ν. 4223/2013'))
ok('αγγλικά: η αγγλική πηγή όταν υπάρχει', en({ ...base, sourceEn: 'Law 4223/2013' })!.html.includes('Source: Law 4223/2013'))

ok('συναλλακτικό στην πολιτική αποστολής', policyFor('correction_notice').category === 'transactional')
ok('όχι στα εμπορικά', !COMMERCIAL.has('correction_notice'))

console.log(`correctionNotice — ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
