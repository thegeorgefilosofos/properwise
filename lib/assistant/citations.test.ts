// npx tsx lib/assistant/citations.test.ts
//
// Οι πηγές μιας απάντησης γίνονται αριθμημένες ετικέτες: [1], [2] … με τη σειρά
// που ήρθαν χωρίς διπλές και κάθε ετικέτα ανοίγει την επίσημη πηγή ή τον
// οδηγό/υπολογιστή του properwise.gr. Ένας σύνδεσμος που δεν είναι https ή
// εσωτερική διαδρομή δεν αποδίδεται ποτέ.
import { existsSync } from 'node:fs'
import { answerGuide, numberCitations, safeHref, lawGuide, recordGuide, LAW_GUIDE } from './citations'
import type { NoaSource } from '@/app/dashboard/components/assistant/NoaSources'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const law: NoaSource = { id: 'law:rental-brackets', kind: 'law', label: 'Κλίμακα φόρου εισοδήματος από ακίνητα', href: 'https://api.et.gr/apiFEK/1/2025/198/pdf' }
const e9: NoaSource = { id: 'e9:p1', kind: 'record', label: 'Ε9 · Παγκράτι', fields: [{ label: 'Εμβαδόν', value: '85 τ.μ.' }] }
const dl: NoaSource = { id: 'deadlines:2026-12-16:2027-02-28', kind: 'record', label: 'Φορολογικό ημερολόγιο' }

const c = numberCitations([law, e9, law, dl])
ok('αριθμοί από το 1, με τη σειρά', c.map(x => x.n).join(',') === '1,2,3')
ok('χωρίς διπλές', c.map(x => x.source.id).join('|') === 'law:rental-brackets|e9:p1|deadlines:2026-12-16:2027-02-28')
ok('ο νόμος ανοίγει την επίσημη πηγή, σε νέα καρτέλα', c[0].href === 'https://api.et.gr/apiFEK/1/2025/198/pdf' && c[0].external === true)
ok('ο νόμος κρατά και τον οδηγό του properwise.gr', c[0].guide === '/odigos/forologia-enoikion-2026')
ok('η εγγραφή με πεδία ανοίγει φύλλο, όχι σύνδεσμο', c[1].href === null && c[1].sheet === true)
ok('το ημερολόγιο ανοίγει τη σελίδα προθεσμιών', c[2].href === '/prothesmies' && c[2].external === false)
ok('το Ε9 έχει οδηγό τον υπολογιστή ΕΝΦΙΑ', c[1].guide === '/ypologismos-enfia')
ok('κενή λίστα: καμία ετικέτα', numberCitations([]).length === 0)

ok('href: https περνά', safeHref('https://www.aade.gr/polites/enfia') === 'https://www.aade.gr/polites/enfia')
ok('href: εσωτερική διαδρομή περνά', safeHref('/odigos/pos-ypologizetai-o-enfia') === '/odigos/pos-ypologizetai-o-enfia')
ok('href: javascript: κόβεται', safeHref('javascript:alert(1)') === null)
ok('href: http κόβεται', safeHref('http://example.com') === null)
ok('href: //host κόβεται', safeHref('//evil.example') === null)
ok('href: μη κείμενο κόβεται', safeHref(42) === null)
const bad = numberCitations([{ id: 'law:x', kind: 'law', label: 'Χ', href: 'javascript:alert(1)' }])
ok('κακός σύνδεσμος από τον διακομιστή: ετικέτα χωρίς σύνδεσμο', bad[0].href === null)

ok('ένας οδηγός, του πρώτου νόμου που έχει', answerGuide([e9, { ...law, id: 'law:vat-rates' }, law]) === '/odigos/forologia-enoikion-2026' && answerGuide([e9]) === null)
ok('νόμος χωρίς οδηγό: null', lawGuide('vat-rates') === null)
ok('εγγραφή αγνώστου είδους: null', recordGuide('expense:1') === null)
// Κάθε οδηγός της αντιστοίχισης υπάρχει ως σελίδα: αλλιώς η ετικέτα θα έβγαζε 404.
// Οδηγός χωρίς page.tsx αποδίδεται από τον διανομέα του /en (view.tsx, app/odigos/GuideDoc.tsx).
for (const [id, path] of Object.entries(LAW_GUIDE)) ok(`ο οδηγός του ${id} υπάρχει`, existsSync(`app${path}/page.tsx`) || existsSync(`app${path}/view.tsx`))
for (const p of ['/prothesmies', '/ypologismos-enfia', '/ypologismos-forou-enoikion']) ok(`η σελίδα ${p} υπάρχει`, existsSync(`app${p}/page.tsx`))

console.log(fail === 0 ? `✓ citations: ${pass} έλεγχοι πέρασαν` : `✗ citations: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
