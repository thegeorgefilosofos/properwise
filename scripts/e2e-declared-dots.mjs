#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΓΡΑΜΜΕΣ ΜΕ ΤΕΛΕΙΑ ΑΝΑΜΕΣΑ ΣΕ ΚΟΜΜΑΤΙΑ: ΚΑΜΙΑ ΤΕΛΕΙΑ ΣΤΗΝ ΑΚΡΗ ΓΡΑΜΜΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Δύο σημεία της εφαρμογής γράφουν κομμάτια με «·» ανάμεσα και η τελεία είναι
// `::before` στο κενό αριστερά κάθε κομματιού, που κόβεται στην αρχή γραμμής:
//
//   1. Η γραμμή «δηλώθηκε» της πύλης ενοικιαστή (.tp-dots,
//      app/portal/[token]/page.tsx). Καμία σκηνή του πάγκου δεν αποδίδει την
//      πύλη ενοικιαστή, οπότε εδώ αποδίδεται το ΙΔΙΟ CSS της σελίδας (το
//      `STYLES` της) με τη γραμματοσειρά της εφαρμογής, σε κάθε πλάτος
//      280–1440 και σε μέγεθος κειμένου 100% και 200%.
//   2. Η πηγή κάτω από τον ενδεικτικό φόρο της πύλης λογιστή (.acp-dots), στη
//      σκηνή `firmClientLink` του πάγκου (χρειάζεται `build-mobile` πριν), σε
//      κάθε πλάτος 280–400 και σε 100% και 200%. Εκεί κόβει και κάθε
//      ξεχείλισμα της κάρτας: με άθραυστα κενά γύρω από την τελεία, τα
//      «26/08/2026 · Πηγή:» γίνονταν ένα κομμάτι που δεν χωρούσε στο 200%.
//
// ΤΙ ΚΟΒΕΙ:
//   · τελεία που χάθηκε ή δεν κάθεται στο κενό (content, position, right)
//   · τελεία ορατή στην αρχή γραμμής (έξω από το κουτί χωρίς κόψιμο, ή μέσα)
//   · τελεία κομμένη στη μέση γραμμής, ή πάνω στο προηγούμενο κομμάτι
//   · κομμάτι έξω από το κουτί, κουτί ή κάρτα που ξεχειλίζει
// ═══════════════════════════════════════════════════════════════════════════
import { chromium } from 'playwright-core'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { chromePath, CHROME_ARGS } from './lib/chrome.mjs'
import { repoRoot, benchUrl } from './lib/paths.mjs'

// Τρέχει μέσα στη σελίδα: όλα τα ευρήματα ενός επιλογέα κουτιών.
function dotFindings(sel) {
  const out = []
  for (const box of document.querySelectorAll(sel)) {
    const cb = box.getBoundingClientRect()
    const clips = /hidden|clip/.test(getComputedStyle(box).overflowX)
    if (box.scrollWidth > box.clientWidth + 1) out.push(`${box.id || sel}: το κουτί ξεχειλίζει ${box.scrollWidth - box.clientWidth}px`)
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
      const name = `${box.id || sel} «${s.textContent}»`
      if (dot.content === 'none' || dot.content === 'normal' || dot.content === '""' || dot.position !== 'absolute'
        || Math.abs((parseFloat(dot.right) || 0) - r.width) > 0.5) out.push(`${name}: τελεία χάθηκε / δεν κάθεται στο κενό`)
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
}

const bad = []
const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_ARGS })

// ── 1. Η γραμμή «δηλώθηκε», με το CSS της σελίδας ─────────────────────────
{
  const src = readFileSync(join(repoRoot, 'app/portal/[token]/page.tsx'), 'utf8')
  const styles = src.match(/const STYLES = `([\s\S]*?)`;/)
  if (!styles) { console.error('✗ δεν βρέθηκε το STYLES στο app/portal/[token]/page.tsx'); process.exit(1) }
  const css = styles[1].replace(/\$\{[^}]+\}/g, 'Inter, sans-serif')
  if (!/\.tp-dots/.test(css)) { console.error('✗ το STYLES δεν ορίζει το .tp-dots'); process.exit(1) }
  const font = f => readFileSync(join(repoRoot, 'public/fonts', f)).toString('base64')
  const faces = `@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font('inter-latin.woff2')}) format('woff2');unicode-range:U+0000-00FF,U+2000-206F,U+20AC}
@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font('inter-greek.woff2')}) format('woff2');unicode-range:U+0370-03FF}`
  // Οι μορφές της γραμμής όπως τις γράφει η σελίδα, με τα πιο μακριά νούμερα
  // και μήνες. Τα ποσά έρχονται από τον ίδιο μορφοποιητή και στα αγγλικά.
  const cases = {
    el1: ['Νοέμβριος 2026', '650,00€ δηλώθηκε', 'περιμένει επιβεβαίωση'],
    el1long: ['Σεπτέμβριος 2026', '12.345,67€ δηλώθηκε', 'περιμένει επιβεβαίωση'],
    elmany: ['1.950,00€ δηλώθηκε', 'περιμένει επιβεβαίωση'],
    en1: ['November 2026', '650,00€ declared', 'awaiting confirmation'],
    en1long: ['September 2026', '12.345,67€ declared', 'awaiting confirmation'],
    enmany: ['1.950,00€ declared', 'awaiting confirmation'],
  }
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${faces}${css} body{margin:0}
:root{--text-secondary:#555;--bg-surface:#fff;--border-subtle:#ddd;--bg-base:#f6f6f6}</style></head><body>
<div class="tp-page"><div class="tp-wrap" style="padding:0 16px"><section class="tp-card">${
    Object.entries(cases).map(([k, p]) => `<div class="tp-note tp-dots" id="${k}" style="margin-top:4px"><span>${p.map(x => `<span>${x}</span>`).join('')}</span></div>`).join('')
  }</section></div></div></body></html>`
  const page = await browser.newPage()
  await page.setContent(html)
  await page.evaluate(() => document.fonts.ready)
  for (const scale of [1, 2]) {
    if (scale === 2) await page.addStyleTag({ content: '.tp-note{font-size:26px !important}' })
    for (let vw = 280; vw <= 1440; vw++) {
      await page.setViewportSize({ width: vw, height: 800 })
      for (const f of await page.evaluate(dotFindings, '.tp-dots')) bad.push(`πύλη ενοικιαστή · ${scale * 100}% · ${vw}px · ${f}`)
    }
  }
  await page.close()
}

// ── 2. Η πηγή του ενδεικτικού φόρου, στη σκηνή του πάγκου ─────────────────
{
  if (!existsSync(join(repoRoot, '.perf-bench', 'mobile.html'))) {
    console.error('✗ λείπει ο πάγκος: τρέξε πρώτα node scripts/perf-bench/build-mobile.mjs'); process.exit(1)
  }
  const ctx = await browser.newContext({ viewport: { width: 400, height: 900 } })
  const page = await ctx.newPage()
  await page.goto(benchUrl('firmClientLink'), { waitUntil: 'networkidle' })
  await page.waitForSelector('.acp-dots', { timeout: 15000 }).catch(() => {})
  for (const scale of [1, 2]) for (let vw = 280; vw <= 400; vw++) {
    // Το 200% μόνο στο σημείωμα του φόρου: εκεί ζει το ρίσκο του ξεχειλίσματος.
    await page.evaluate((big) => { const n = document.querySelector('.acp-dots')?.parentElement; if (n) n.style.fontSize = big ? '26px' : '' }, scale === 2)
    await page.setViewportSize({ width: vw, height: 900 })
    const found = await page.evaluate((sel) => {
      const box = document.querySelector(sel)
      if (!box) return ['δεν αποδόθηκε το .acp-dots']
      const out = []
      const note = box.parentElement
      if (note.scrollWidth > note.clientWidth + 1) out.push(`το σημείωμα ξεχειλίζει ${note.scrollWidth - note.clientWidth}px`)
      let card = note.parentElement
      while (card && card.scrollWidth <= card.clientWidth + 1 && card !== document.body) card = card.parentElement
      if (card && card !== document.body) out.push(`η κάρτα ξεχειλίζει ${card.scrollWidth - card.clientWidth}px`)
      return out
    }, '.acp-dots')
    for (const f of [...found, ...await page.evaluate(dotFindings, '.acp-dots')]) bad.push(`πύλη λογιστή · ${scale * 100}% · ${vw}px · ${f}`)
  }
  await ctx.close()
}

await browser.close()

if (bad.length) {
  console.error(`✗ Γραμμές με τελεία: ${bad.length} ευρήματα (πρώτα 20):\n` + bad.slice(0, 20).map(b => '  ' + b).join('\n'))
  process.exit(1)
}
console.log('✓ Γραμμές με τελεία: «δηλώθηκε» σε 6 μορφές × 280–1440 × 100/200%, πηγή του φόρου σε 280–400 × 100/200%. Καμία τελεία στην άκρη γραμμής, τίποτα έξω.')
