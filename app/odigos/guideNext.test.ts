// npx tsx app/odigos/guideNext.test.ts
//
// ΚΑΘΕ ΟΔΗΓΟΣ ΔΕΙΧΝΕΙ ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ ΜΕΤΑ ΤΗΝ ΑΠΑΝΤΗΣΗ (30/12/2026). Οι 22 από τους
// 26 δεν είχαν κανέναν σύνδεσμο εγγραφής στο σώμα τους. Νέος οδηγός χωρίς γραμμή
// εδώ, ή με `jump` σε ενότητα που δεν υπάρχει, κοκκινίζει.
import { existsSync, readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { LISTED_GUIDES } from './guides'
import { HUBS, hubPath } from '../thema/hubs'
import { GUIDE_NEXT } from './guideNext'
import { GuideNext } from './GuideParts'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

for (const g of LISTED_GUIDES) {
  ok(`${g.href}: έχει γραμμή`, g.href in GUIDE_NEXT)
  const step = GUIDE_NEXT[g.href]
  if (!step) continue
  const file = `app${g.href}/view.tsx`
  const src = existsSync(file) ? readFileSync(file, 'utf8') : ''
  ok(`${g.href}: τη δείχνει`, src.includes('<GuideDoc') || src.includes('<GuideNext guide'))
  if (step.el.jump) ok(`${g.href}: η ενότητα «${step.el.jump.id}» υπάρχει`, src.includes(`id: '${step.el.jump.id}'`))
  for (const locale of ['el', 'en'] as const) {
    const html = renderToStaticMarkup(GuideNext({ guide: g, locale }) as React.ReactElement)
    ok(`${g.href} ${locale}: εγγραφή με σημείο εισόδου «guide»`, html.includes(`href="${locale === 'en' ? '/en' : ''}/signup?from=guide"`))
    ok(`${g.href} ${locale}: κανένα ψηφίο γραμμένο με το χέρι`, !/\d/.test(step[locale].line.replace(/Ε[29]|[eE][29]/g, '')))
  }
}
ok('ο δήμος έρχεται πρώτος στο Τέλος Τοπικής Ανάπτυξης', /intro=\{<><section id="dimos"/.test(readFileSync('app/odigos/telos-topikis-anaptyxis/view.tsx', 'utf8')))
for (const h of HUBS) ok(`${hubPath(h)}: έχει γραμμή`, !!GUIDE_NEXT[hubPath(h)])

console.log(`${fail ? '✗' : '✓'} το επόμενο βήμα των οδηγών: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
