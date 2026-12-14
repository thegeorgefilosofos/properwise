// npx tsx lib/legal/limitWords.test.ts
//
// ΤΑ ΛΟΓΙΑ ΤΩΝ ΟΡΙΩΝ ΦΤΑΝΟΥΝ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ ΧΩΡΙΣ ΤΟΝ ΚΩΔΙΚΑ ΤΗΣ ΧΡΕΩΣΗΣ (#730).
// Το lib/i18n/en/landingParts.ts (φορτώνεται από το app/en/landingEn.tsx, που
// είναι 'use client') εισήγαγε το billingWords για το «N scans a month». Το
// billingWords διαβάζει τον έμπορο, οπότε τα ονόματα CREEM_* έφταναν στο πακέτο
// του περιηγητή και το scripts/check-bundle-secrets.mjs κοκκίνιζε.
import { existsSync, readFileSync } from 'node:fs'
import * as limit from './limitWords'

let pass = 0, fail = 0
function ok(name: string, cond: boolean) { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

const code = (p: string) => readFileSync(p, 'utf8').split('\n').filter(l => !l.trim().startsWith('//')).join('\n')
const LIMIT = code('lib/legal/limitWords.ts')
ok('limitWords: κανένα process.env', !/process\.env/.test(LIMIT))
ok('limitWords: δεν εισάγει έμπορο, ταμείο ή billingWords', !/merchant|checkout|billingWords|identity/.test(LIMIT))
const PARTS = code('lib/i18n/en/landingParts.ts')
ok('landingParts (πελάτης): δεν εισάγει το billingWords ούτε το limitWords', !/legal\/(billingWords|limitWords)/.test(PARTS))
ok('landingParts: ίδια φράση με το scanAllowanceEn', PARTS.includes('`' + '$' + '{n} scans a month`') && limit.scanAllowanceEn(7) === '7 scans a month')
// Η κάρτα πακέτων φορτώνεται σε κάθε δημόσια σελίδα: μόνο η γυμνή φράση.
ok('LandingParts: χωρίς τα λόγια της χρέωσης', !/legal\/(billingWords|limitWords)/.test(code('app/LandingParts.tsx')))
// Η αρχική C (#734) έβγαλε την κάρτα της Νόας από το LandingParts και το app/en/landingEn.tsx·
// αν η φράση των σαρώσεων ξαναμπεί εκεί, πρέπει να είναι η ίδια με το scanAllowance.
const LP = code('app/LandingParts.tsx')
ok('LandingParts: ίδια φράση με το scanAllowance', (!/σαρώσεις τον μήνα/.test(LP) || LP.includes('`' + '$' + '{n} σαρώσεις τον μήνα`')) && limit.scanAllowance(7) === '7 σαρώσεις τον μήνα')
ok('κανένα component πελάτη δεν φορτώνει τα λόγια της χρέωσης μέσω του landingParts',
  !existsSync('app/en/landingEn.tsx') || (/^'use client'/.test(readFileSync('app/en/landingEn.tsx', 'utf8')) && /en\/landingParts/.test(readFileSync('app/en/landingEn.tsx', 'utf8'))))
// Και δεν τα επανεξάγει το billingWords, που το φορτώνει κάθε δημόσια σελίδα.
ok('το billingWords δεν κουβαλά τα λόγια των ορίων', !/limitWords/.test(code('lib/legal/billingWords.ts')))
ok('τα λόγια των ορίων υπάρχουν', typeof limit.scansExhaustedMessage === 'function' && typeof limit.REQUEST_RATE_WORDS.day === 'function')

console.log(fail === 0 ? `✓ limitWords: ${pass} έλεγχοι πέρασαν` : `✗ limitWords: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
