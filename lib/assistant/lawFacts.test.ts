// npx tsx lib/assistant/lawFacts.test.ts
//
// ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ ΤΩΝ ΚΑΝΟΝΩΝ ΠΟΥ ΔΙΝΕΙ ΤΟ cite_law: κάθε id υπάρχει στο μητρώο
// ισχύος, κάθε ψηφίο κανόνα βγαίνει από σταθερά του οδηγού και κανένα κείμενο
// δεν φλυαρεί ούτε σπάει τους κανόνες γραφής.
import { readFileSync } from 'node:fs'
import { LAW_FACTS, lawFact } from './lawFacts'
import { REGULATED } from '@/lib/legal/validity'
import { LISTED_GUIDES } from '@/app/odigos/guides'
import { LEASE_RETURN } from '@/lib/guides/leaseReturn'
import { LAW_GUIDE } from './citations'
import { REBATE_2026_LATE } from '@/lib/guides/rentRebate'

let pass = 0, fail = 0
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error(`✗ ${n}${d ? ` · ${d}` : ''}`) } }

const ids = new Set<string>(REGULATED.map(r => r.id))
for (const id of Object.keys(LAW_FACTS)) {
  const t = lawFact(id, '2027-01-02')!
  ok(`${id}: υπάρχει στο μητρώο ισχύος`, ids.has(id))
  ok(`${id}: έχει ουσία και δεν φλυαρεί`, t.length > 80 && t.length < 1400, String(t.length))
  ok(`${id}: καμία τιμή που λείπει`, !/undefined|NaN|null|\[object/.test(t))
  ok(`${id}: χωρίς κόμμα πριν από το «και»`, !/,\s+(και|κι)\s/.test(t))
  ok(`${id}: τελειώνει με τελεία`, /[.]$/.test(t))
}
ok('άγνωστος κανόνας: null', lawFact('den-yparxei', '2027-01-02') === null)

// ΚΑΝΕΝΑΣ ΑΡΙΘΜΟΣ ΚΑΝΟΝΑ ΜΕ ΤΟ ΧΕΡΙ. Επιτρέπονται μόνο αριθμοί άρθρων, νόμων
// και ονόματα εντύπων ή μητρώων· κάθε άλλο ψηφίο πρέπει να είναι μέσα σε ${…}.
{
  const src = readFileSync('lib/assistant/lawFacts.ts', 'utf8')
  const body = src.slice(src.indexOf('export const LAW_FACTS'), src.indexOf('/** Τι λέει ο κανόνας σήμερα'))
  const typed = body.replace(/^\s*'[a-z0-9-]+':/gm, '').replace(/\$\{[^}]*\}/g, '')
    .replace(/άρθρ(ο|α) \d+( και \d+)*( ΑΚ)?/g, '').replace(/ν\. \d+\/\d{4}/g, '').replace(/Ε9|myAADE|1η Ιανουαρίου/g, '')
  const left = typed.split('\n').filter(l => /\d/.test(l) && !/=>|const /.test(l)).map(l => l.trim().slice(0, 90))
  ok('κανένα ψηφίο κανόνα γραμμένο με το χέρι', left.length === 0, left.join(' | '))
}

// Κάθε οδηγός με κανόνα μίσθωσης, Ε9, τελών ή κληρονομιάς βρίσκει κείμενο.
for (const href of ['/odigos/o-enoikiastis-den-plironei', '/odigos/eggyisi-enoikiou', '/odigos/koinoxrista-polykatoikias', '/odigos/apodeixi-enoikiou',
  '/odigos/protokollo-paradosis-paralavis-misthiou', '/odigos/epistrofi-enoikiou', '/odigos/telos-topikis-anaptyxis', '/odigos/diorthosi-e9',
  '/odigos/e9-dilosi-stoixeion-akiniton', '/odigos/dilosi-misthosis-taxisnet', '/odigos/klironomia-akinitou', '/odigos/goniki-paroxi-akinitou', '/odigos/foros-metavivasis-agorastes-ektos-ee-2027']) {
  const g = LISTED_GUIDES.find(x => x.href === href)
  ok(`${href}: ο κανόνας του έχει απάντηση`, !!g && g.rules.some(r => r in LAW_FACTS))
}
for (const href of Object.values(LAW_GUIDE)) ok(`${href}: είναι στον κατάλογο των οδηγών`, LISTED_GUIDES.some(g => g.href === href))

ok('απλήρωτο ενοίκιο: η προθεσμία της όχλησης', lawFact('lease-return-order', '2027-01-02')!.includes(`${LEASE_RETURN.arrearsNoticeDays} ημέρες`))
ok('επιστροφή ενοικίου: η εκπρόθεσμη πληρωμή φεύγει μόνη της', lawFact('rent-rebate', REBATE_2026_LATE.paidBy)!.includes('Για την επιστροφή του')
  && !lawFact('rent-rebate', '2027-02-15')!.includes('Για την επιστροφή του'))

console.log(fail === 0 ? `✓ lawFacts: ${pass} έλεγχοι πέρασαν` : `✗ lawFacts: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
