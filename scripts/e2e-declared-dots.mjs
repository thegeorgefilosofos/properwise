#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΓΡΑΜΜΗ «ΔΗΛΩΘΗΚΕ» ΤΗΣ ΠΥΛΗΣ ΕΝΟΙΚΙΑΣΤΗ: ΚΑΜΙΑ ΤΕΛΕΙΑ ΣΤΗΝ ΑΚΡΗ ΓΡΑΜΜΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Η γραμμή κάτω από την «Οφειλή» είναι κομμάτια («Νοέμβριος 2026», «650,00€
// δηλώθηκε», «περιμένει επιβεβαίωση») με τελεία ανάμεσα (.tp-dots στο
// app/portal/[token]/page.tsx). Η τελεία είναι `::before` στο κενό αριστερά
// κάθε κομματιού· του πρώτου κομματιού κάθε γραμμής πέφτει έξω από το κουτί
// και κόβεται. Καμία σκηνή του πάγκου δεν αποδίδει την πύλη ενοικιαστή, οπότε
// εδώ αποδίδεται το ΙΔΙΟ CSS της σελίδας (το `STYLES` της) με τη γραμματοσειρά
// της εφαρμογής, σε κάθε πλάτος 280–1440 και σε μέγεθος κειμένου 100% και 200%.
//
// ΤΙ ΚΟΒΕΙ:
//   · τελεία ορατή στην αρχή γραμμής (έξω από το κουτί αλλά χωρίς κόψιμο, ή μέσα)
//   · τελεία κομμένη στη μέση γραμμής (χάθηκε διαχωριστικό)
//   · τελεία πάνω στο προηγούμενο κομμάτι (το κενό δεν χωρά την τελεία)
//   · κομμάτι έξω από το κουτί, αριστερά ή δεξιά
// ═══════════════════════════════════════════════════════════════════════════
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromePath, CHROME_ARGS } from './lib/chrome.mjs'
import { repoRoot } from './lib/paths.mjs'

const src = readFileSync(join(repoRoot, 'app/portal/[token]/page.tsx'), 'utf8')
const styles = src.match(/const STYLES = `([\s\S]*?)`;/)
if (!styles) { console.error('✗ δεν βρέθηκε το STYLES στο app/portal/[token]/page.tsx'); process.exit(1) }
const css = styles[1].replace(/\$\{[^}]+\}/g, 'Inter, sans-serif')
if (!/\.tp-dots/.test(css)) { console.error('✗ το STYLES δεν ορίζει το .tp-dots'); process.exit(1) }
const font = f => readFileSync(join(repoRoot, 'public/fonts', f)).toString('base64')
const faces = `@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font('inter-latin.woff2')}) format('woff2');unicode-range:U+0000-00FF,U+2000-206F,U+20AC}
@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font('inter-greek.woff2')}) format('woff2');unicode-range:U+0370-03FF}`

// Οι μορφές της γραμμής, με τα πιο μακριά νούμερα και μήνες που βγαίνουν.
const cases = {
  el1: ['Νοέμβριος 2026', '650,00€ δηλώθηκε', 'περιμένει επιβεβαίωση'],
  el1long: ['Σεπτέμβριος 2026', '12.345,67€ δηλώθηκε', 'περιμένει επιβεβαίωση'],
  elmany: ['1.950,00€ δηλώθηκε', 'περιμένει επιβεβαίωση'],
  en1: ['November 2026', '€650.00 declared', 'awaiting confirmation'],
  en1long: ['September 2026', '€12,345.67 declared', 'awaiting confirmation'],
  enmany: ['€1,950.00 declared', 'awaiting confirmation'],
}
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${faces}${css} body{margin:0}
:root{--text-secondary:#555;--bg-surface:#fff;--border-subtle:#ddd;--bg-base:#f6f6f6}</style></head><body>
<div class="tp-page"><div class="tp-wrap" style="padding:0 16px"><section class="tp-card">${
  Object.entries(cases).map(([k, p]) => `<div class="tp-note tp-dots" id="${k}" style="margin-top:4px"><span>${p.map(x => `<span>${x}</span>`).join('')}</span></div>`).join('')
}</section></div></div></body></html>`

const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_ARGS })
const page = await browser.newPage()
await page.setContent(html)
await page.evaluate(() => document.fonts.ready)

const bad = []
for (const scale of [1, 2]) {
  if (scale === 2) await page.addStyleTag({ content: '.tp-note{font-size:26px !important}' })
  for (let vw = 280; vw <= 1440; vw++) {
    await page.setViewportSize({ width: vw, height: 800 })
    const found = await page.evaluate(() => {
      const out = []
      for (const box of document.querySelectorAll('.tp-dots')) {
        const cb = box.getBoundingClientRect()
        const clips = /hidden|clip/.test(getComputedStyle(box).overflowX)
        const spans = [...box.querySelectorAll(':scope > span > span')]
        const lineOf = new Map()
        spans.forEach((s, i) => {
          const r = s.getBoundingClientRect()
          const top = Math.round(r.top)
          const first = !lineOf.has(top)
          if (first) lineOf.set(top, i)
          const dot = getComputedStyle(s, '::before')
          const dw = parseFloat(dot.width) || 0
          const dotL = r.left - dw
          const name = `${box.id} «${s.textContent}»`
          if (first && r.left > cb.left + 0.5) out.push(`${name}: η γραμμή δεν ξεκινά στην άκρη`)
          if (first && (!clips || dotL + dw > cb.left + 0.5)) out.push(`${name}: τελεία ορατή στην αρχή γραμμής`)
          if (!first && dotL < cb.left - 0.5) out.push(`${name}: τελεία κομμένη στη μέση γραμμής`)
          if (!first && i > 0) {
            const prev = spans[i - 1].getBoundingClientRect()
            if (Math.round(prev.top) === top && dotL < prev.right - 0.5) out.push(`${name}: τελεία πάνω στο προηγούμενο κομμάτι`)
          }
          if (r.right > cb.right + 0.5) out.push(`${name}: βγαίνει δεξιά ${(r.right - cb.right).toFixed(1)}px`)
          if (r.left < cb.left - 0.5) out.push(`${name}: βγαίνει αριστερά`)
        })
      }
      return out
    })
    for (const f of found) bad.push(`${scale * 100}% · ${vw}px · ${f}`)
  }
}
await browser.close()

if (bad.length) {
  console.error(`✗ Η γραμμή «δηλώθηκε»: ${bad.length} ευρήματα (πρώτα 20):\n` + bad.slice(0, 20).map(b => '  ' + b).join('\n'))
  process.exit(1)
}
console.log(`✓ Η γραμμή «δηλώθηκε»: ${Object.keys(cases).length} μορφές × 1.161 πλάτη × 2 μεγέθη, καμία τελεία στην άκρη γραμμής, κανένα κομμάτι έξω`)
