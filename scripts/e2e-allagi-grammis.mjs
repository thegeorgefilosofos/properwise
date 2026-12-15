#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΥ ΣΠΑΕΙ Η ΓΡΑΜΜΗ: ΜΙΑ ΛΕΞΗ ΜΟΝΗ ΚΑΙ ΜΟΝΑΔΑ ΧΩΡΙΣ ΤΟΝ ΑΡΙΘΜΟ ΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο ΙΔΙΟΚΤΗΤΗΣ (15/12/2026): «τα λεκτικά να σπάνε σε σωστό σημείο, να έχει
// νόημα· να μη σπάνε όταν χωράνε». Οι κανόνες του app/globals.css (ζύγιση
// τίτλων, `pretty` στις παραγράφους) και οι δεσμοί του lib/core/hyphenate.ts
// λένε τι ΘΑ έπρεπε να γίνει. Αυτός ο ανιχνευτής μετρά τι ΕΓΙΝΕ στην οθόνη,
// σε κάθε σκηνή του πάγκου.
//
// ΤΡΕΙΣ ΜΕΤΡΗΣΕΙΣ, ΑΝΑ ΜΠΛΟΚ ΚΕΙΜΕΝΟΥ (στοιχείο που δεν είναι inline και έχει
// δικό του κείμενο· τα inline-block παιδιά του, π.χ. τσιπ, μετρούν χωριστά):
//
//   μόνη     η τελευταία γραμμή είναι ΜΙΑ λέξη ενώ η προηγούμενη έχει δύο ή
//            περισσότερες: η λέξη μπορούσε να έχει συντροφιά και δεν έχει.
//            Δύο λέξεις σε δύο γραμμές («Ηλεκτρονική / διεύθυνση») δεν είναι
//            μόνη λέξη· είναι στενή στήλη.
//   σπάσιμο  μονάδα νοήματος σε δύο γραμμές: ποσό και «€», «€/μήνα»,
//            ποσοστό, «15 Ιαν 2027», «31/12», «30 ημέρες», «12 μήνες».
//   κρέμεται γραμμή (όχι η τελευταία) που τελειώνει σε άρθρο, πρόθεση ή
//            σύνδεσμο (λίστα SHORT_WORDS του lib/core/hyphenate.ts).
//   στενό    μπλοκ που τυλίγει μόνο επειδή το στενεύει δικό του `max-width`,
//            ενώ ο γονιός του έχει χώρο για όλο το κείμενο σε μία γραμμή.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ. Δεν κρίνει πού αλλάζει γραμμή μια φράση που ΔΕΝ χωρά: αυτό το
// αποφασίζει το πλάτος. Δεν σταματά το CI από μόνο του: τυπώνει μετρήσεις.
// Με `LG_MAX=μόνη:N,σπάσιμο:M` κοκκινίζει όταν μια μέτρηση ξεπεράσει το N/M.
//
//     BENCH_MODE=light node scripts/perf-bench/build-mobile.mjs
//     node scripts/e2e-allagi-grammis.mjs
//
//   LG_WIDTHS=390,1440   πλάτη (προεπιλογή)
//   E2E_ONLY=overview    μόνο αυτές οι σκηνές
//   LG_LIST=1            κάθε εύρημα με το κείμενό του
//   LG_JSON=αρχείο       τα ευρήματα σε JSON
//   E2E_BASE=url LG_PAGES=/,/timologia   και δημόσιες σελίδες (LG_BENCH=0: μόνο αυτές)
//   LG_FIELD=1           μόνο ο έλεγχος πληκτρολόγησης σε <textarea> (βλ. fieldProbe)
// ═══════════════════════════════════════════════════════════════════════════
import { launchEngine } from './lib/engine.mjs'
import { scenesToRun } from './lib/scenes.mjs'
import { sweep } from './lib/sweep.mjs'
import { abortIfStyleless } from './lib/served-css.mjs'
import { writeFileSync } from 'node:fs'

const env = process.env
const WIDTHS = (env.LG_WIDTHS || '390,1440').split(',').map(Number)

export const PROBE = () => {
  const SHORT = new Set(['και', 'σε', 'στο', 'στη', 'στην', 'στον', 'την', 'τον', 'του', 'της', 'τη', 'τα', 'οι', 'με', 'για', 'ή', 'ο', 'η', 'το', 'να', 'θα', 'δεν', 'από', 'των'])
  const SP = '[ \\u00a0\\u202f]?'
  const MON = '(?:Ιαν|Φεβ|Μαρ|Απρ|Μαΐ|Μαϊ|Ιουν|Ιούν|Ιουλ|Ιούλ|Αυγ|Σεπ|Οκτ|Νοε|Νοέ|Δεκ)\\p{L}*\\.?'
  const UNIT = '(?:ημέρες|ημέρα|ημερών|μέρες|μήνες|μήνα|μηνών|έτη|ετών|χρόνια|χρόνο|ώρες|ώρα|εβδομάδες|εργάσιμες|δόσεις|δόση|τ\\.μ\\.|kWh|ακίνητα|ακίνητο|νύχτες|λεπτά)(?!\\p{L})'
  const UNITS = new RegExp([
    // ποσό με «€» και, αν υπάρχει, το «/μήνα», «/έτος»…
    `[−-]?\\d[\\d.,]*${SP}€(?:${SP}\\/${SP}\\p{L}+\\.?)?`,
    `€${SP}[−-]?\\d[\\d.,]*`,
    `[−+]?\\d[\\d.,]*${SP}%`,
    `\\d{1,2}[ \\u00a0]${MON}(?:[ \\u00a0]\\d{4})?`,
    `\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?`,
    `\\d[\\d.,]*[ \\u00a0\\u202f]${UNIT}`,
  ].join('|'), 'gu')

  const visible = (el) => {
    const b = el.getBoundingClientRect()
    if (b.width < 4 || b.height < 4 || b.left < -500 || b.top < -500) return false
    if (!el.checkVisibility?.({ contentVisibilityAuto: true, visibilityProperty: true })) return false
    if (el.closest('.sr-only, [aria-hidden="true"], svg')) return false
    return true
  }
  const isInline = (d) => d === 'inline' || d === 'contents'
  // Το μπλοκ στο οποίο ανήκει ένας κόμβος κειμένου: ο πρώτος πρόγονος που δεν
  // είναι inline. Τα inline-block (τσιπ, κουμπιά) είναι δικά τους μπλοκ.
  const blockOf = (n) => {
    for (let e = n.parentElement; e; e = e.parentElement) if (!isInline(getComputedStyle(e).display)) return e
    return null
  }
  const groups = new Map()
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!/[\p{L}\p{N}]/u.test(n.data)) continue
    const p = n.parentElement
    if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION|TITLE)$/.test(p.tagName)) continue
    const b = blockOf(n)
    if (!b) continue
    let g = groups.get(b); if (!g) groups.set(b, g = [])
    g.push(n)
  }

  const out = []
  const r = document.createRange()
  const rectsOf = (a, ai, z, zi) => {
    r.setStart(a, ai); r.setEnd(z, zi)
    return [...r.getClientRects()].filter(x => x.width > 0.5 && x.height > 0.5)
  }
  for (const [el, nodes] of groups) {
    if (!visible(el)) continue
    const cs = getComputedStyle(el)
    if (/nowrap|pre$/.test(cs.whiteSpace) || cs.textWrapMode === 'nowrap') continue
    if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none') continue
    if (el.closest('input,select,textarea,[contenteditable]')) continue
    // Οι λέξεις με τις θέσεις τους. Σημείο αλλαγής είναι το απλό κενό· το
    // άθραυστο ενώνει (αυτό είναι όλο το νόημα του U+00A0).
    const words = []
    for (const n of nodes) {
      const re = /[^ \t\n\r​]+/g; let m
      while ((m = re.exec(n.data))) {
        const rs = rectsOf(n, m.index, n, m.index + m[0].length)
        if (!rs.length) continue
        words.push({ t: m[0], n, s: m.index, e: m.index + m[0].length, top: rs[0].top, bot: rs[rs.length - 1].top, h: rs[0].height, cut: rs.length > 1 })
      }
    }
    if (words.length < 2) continue
    // Γραμμές: ομάδες λέξεων με την ίδια κατακόρυφη θέση (ανοχή μισής γραμμής).
    const tol = Math.max(4, Math.min(...words.map(w => w.h)) / 2)
    const lineOf = (y) => { for (let i = 0; i < lines.length; i++) if (Math.abs(lines[i].y - y) < tol) return i; lines.push({ y, w: [] }); return lines.length - 1 }
    const lines = []
    for (const w of words) { lines[lineOf(w.top)].w.push(w); if (w.cut) lineOf(w.bot) }
    if (lines.length < 2) continue
    lines.sort((a, b) => a.y - b.y)
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
    const last = lines[lines.length - 1].w, prev = lines[lines.length - 2].w
    const lettered = (t) => /[\p{L}\p{N}]/u.test(t)
    // Λέξεις δεμένες με άθραυστο κενό («για\u00a0κάθε\u00a0ακίνητο.») είναι φράση
    // που δέθηκε επίτηδες, όχι μία λέξη μόνη.
    if (last.length === 1 && lettered(last[0].t) && !last[0].t.includes('\u00a0') && !last[0].cut && prev.length >= 2)
      out.push({ k: 'μόνη', t: text, w: last[0].t })
    for (let i = 0; i < lines.length - 1; i++) {
      const lw = lines[i].w; const end = lw[lw.length - 1]
      if (!end) continue
      const bare = end.t.toLowerCase().replace(/[«»"“”'(]/g, '')
      if (SHORT.has(bare)) out.push({ k: 'κρέμεται', t: text, w: end.t })
    }
    // Στενό χωρίς λόγο: το μπλοκ τυλίγει λόγω δικού του `max-width`, ενώ ο
    // γονιός του έχει χώρο για ολόκληρο το κείμενο σε μία γραμμή.
    if (cs.maxWidth !== 'none' && el.parentElement) {
      const fs = parseFloat(cs.fontSize) || 14
      const natural = words.reduce((a, w) => a + rectsOf(w.n, w.s, w.n, w.e).reduce((b, x) => b + x.width, 0), 0) + (words.length - 1) * fs * 0.28
      const pcs = getComputedStyle(el.parentElement)
      const room = el.parentElement.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight)
      if (natural <= room - 2 && natural > el.clientWidth) out.push({ k: 'στενό', t: text, w: cs.maxWidth })
    }
    // Μονάδες νοήματος: ταίριασμα πάνω στο ενωμένο κείμενο των κόμβων, ώστε να
    // πιάνεται και το `{fe(x)}/μήνα`, που στο DOM είναι δύο κόμβοι.
    let joined = ''; const map = []
    // Μόνο ΔΙΑΔΟΧΙΚΟΙ κόμβοι είναι συνέχεια ο ένας του άλλου (`{fe(x)}/μήνα`).
    // «έτος 1975» και «100,00%» με διαχωριστικό στοιχείο ανάμεσα δεν είναι.
    let prevNode = null
    for (const n of nodes) {
      if (prevNode && n.previousSibling !== prevNode) joined += '\u0001'
      map.push([joined.length, n]); joined += n.data; prevNode = n
    }
    const at = (i) => { let k = 0; for (let j = 0; j < map.length; j++) if (map[j][0] <= i) k = j; return [map[k][1], i - map[k][0]] }
    for (const m of joined.matchAll(UNITS)) {
      const [a, ai] = at(m.index); const [z, zi] = at(m.index + m[0].length - 1)
      const rs = rectsOf(a, ai, z, zi + 1)
      if (rs.length < 2) continue
      const ys = []
      for (const x of rs) if (!ys.some(y => Math.abs(y - x.top) < tol)) ys.push(x.top)
      if (ys.length > 1) out.push({ k: 'σπάσιμο', t: text, w: m[0] })
    }
  }
  return out
}

const KINDS = ['μόνη', 'σπάσιμο', 'κρέμεται', 'στενό']
// ═══ ΤΟ ΠΕΔΙΟ ΠΟΥ ΓΡΑΦΕΙ Ο ΧΡΗΣΤΗΣ ΔΕΝ ΖΥΓΙΖΕΤΑΙ (15/12/2026) ═══════════════
// Το `balance` του `.app-content` κληρονομείται και στα <textarea>: κάθε λέξη
// που πληκτρολογείται ξαναμοιράζει ΟΛΕΣ τις γραμμές από πάνω, το κείμενο
// χορεύει κάτω από τα δάχτυλα. `LG_FIELD=1`: σε πραγματικό <textarea> σκηνής
// (`LG_FIELD_SCENE`, προεπιλογή scanReview) γράφει μια σημείωση λέξη λέξη και
// μετά από κάθε λέξη διαβάζει πού αρχίζει κάθε οπτική γραμμή, με τον ίδιο τον
// δρομέα του πεδίου (`Selection.modify`: μία γραμμή κάτω, μετά στην αρχή της). Οι γραμμές που
// ήταν ήδη γεμάτες δεν επιτρέπεται να αλλάξουν αρχή όταν προστίθεται κείμενο.
const NOTE = 'Ο ενοικιαστής πλήρωσε με κατάθεση στην τράπεζα την Τρίτη το πρωί και ζήτησε απόδειξη για τον μήνα Δεκέμβριο μαζί με τα κοινόχρηστα του κτιρίου και το νερό.'
async function fieldProbe(browser) {
  const { benchUrl } = await import('./lib/paths.mjs')
  const scene = env.LG_FIELD_SCENE || 'scanReview'
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(benchUrl(scene), { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  const ta = page.locator('.app-content textarea').first()
  if (!(await ta.count())) { console.error(`✗ καμία <textarea> στη σκηνή ${scene}`); return 1 }
  const tws = await ta.evaluate(t => getComputedStyle(t).textWrapStyle)
  await ta.fill('')
  await ta.click()
  const starts = () => ta.evaluate(async (t) => {
    // Ο δρομέας του ίδιου του πεδίου κινείται στις ΟΠΤΙΚΕΣ γραμμές του.
    const out = []
    t.setSelectionRange(0, 0)
    for (let i = 0; i < 40; i++) {
      out.push(t.selectionStart)
      const before = t.selectionStart
      const sel = window.getSelection()
      t.focus()
      sel.modify('move', 'forward', 'line'); sel.modify('move', 'backward', 'lineboundary')
      if (t.selectionStart <= before) break
    }
    return out
  })
  let prev = null, shifts = 0
  const words = NOTE.split(' ')
  for (let i = 0; i < words.length; i++) {
    await ta.press('End')
    await page.keyboard.press('Control+End')
    await page.keyboard.type((i ? ' ' : '') + words[i])
    const cur = await starts()
    if (prev) {
      // Οι πλήρεις γραμμές (όλες εκτός από την τελευταία) πρέπει να μείνουν ίδιες.
      const full = prev.slice(0, -1)
      if (full.some((v, k) => cur[k] !== v)) { shifts++; if (env.LG_LIST) console.log(`  μετατόπιση στη λέξη ${i + 1}: ${prev.join(',')} → ${cur.join(',')}`) }
    }
    prev = cur
  }
  await page.close()
  const lines = prev ? prev.length : 0
  console.log(`πεδίο ${scene}@390: text-wrap-style ${tws} · ${lines} γραμμές · ${shifts} μετατοπίσεις πλήρων γραμμών κατά την πληκτρολόγηση`)
  if (lines < 3) { console.error('✗ η σημείωση δεν έπιασε τρεις γραμμές: ο έλεγχος δεν λέει τίποτα'); return 1 }
  if (shifts) { console.error(`✗ ${shifts} φορές οι γραμμές που ήταν ήδη γραμμένες άλλαξαν θέση (ζύγιση μέσα σε πεδίο)`); return 1 }
  console.log('✓ το πεδίο τυλίγει όπως γράφεται: καμία γραμμή δεν μετακινείται')
  return 0
}

if (import.meta.url === `file://${process.argv[1]}` && env.LG_FIELD) {
  const browser = await launchEngine()
  const code = await fieldProbe(browser)
  await browser.close()
  process.exit(code)
}

if (import.meta.url === `file://${process.argv[1]}` && !env.LG_FIELD) {
  const browser = await launchEngine()
  const scenes = env.LG_BENCH === '0' ? [] : scenesToRun()
  const res = await sweep(browser, {
    widths: WIDTHS, height: (w) => (w < 700 ? 844 : 900), scenes, passes: 1,
    visit: (page) => page.evaluate(PROBE),
  })
  // Δημόσιες σελίδες, όταν απαντά διακομιστής: `E2E_BASE=http://localhost:3111
  // LG_PAGES=/,/timologia`. Ιδιο ανιχνευτή, ίδια πλάτη.
  if (env.E2E_BASE) {
    // Διακομιστής που απαντά δεν είναι διακομιστής που σερβίρει: σελίδα χωρίς
    // φύλλο στυλ θα μετρούσε γυμνό HTML (scripts/lib/served-css.mjs).
    await abortIfStyleless(browser, env.E2E_BASE)
    for (const width of WIDTHS) for (const path of (env.LG_PAGES || '/').split(',')) {
      const page = await browser.newPage({ viewport: { width, height: width < 700 ? 844 : 900 } })
      try {
        await page.goto(env.E2E_BASE + path, { waitUntil: 'networkidle', timeout: 45000 })
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)) } window.scrollTo(0, 0) })
        await page.waitForTimeout(600)
        res.push({ scene: path, width, value: await page.evaluate(PROBE) })
      } catch (e) { console.error(`✗ ${path}@${width}: ${e.message.split('\n')[0]}`) }
      await page.close()
    }
  }
  await browser.close()
  const zero = () => Object.fromEntries(KINDS.map(k => [k, 0]))
  const tot = zero()
  const byW = {}
  const all = []
  for (const { scene, width, value } of res) {
    for (const f of value) {
      tot[f.k]++; byW[width] ??= zero(); byW[width][f.k]++
      all.push({ scene, width, ...f })
    }
  }
  if (env.LG_LIST) for (const f of all) console.log(`${f.k.padEnd(8)} ${f.scene}@${f.width}  «${f.w}»  ${f.t.slice(0, 90)}`)
  if (env.LG_JSON) writeFileSync(env.LG_JSON, JSON.stringify({ scenes: scenes.length, widths: WIDTHS, tot, byW, all }, null, 1))
  console.log(`σκηνές ${scenes.length}${env.E2E_BASE ? ` + σελίδες ${(env.LG_PAGES || '/').split(',').length}` : ''} × πλάτη ${WIDTHS.join('/')} (${res.length} όψεις)`)
  for (const w of Object.keys(byW)) console.log(`  @${w}: ` + KINDS.map(k => `${k} ${byW[w][k]}`).join(' · '))
  console.log('  σύνολο: ' + KINDS.map(k => `${k} ${tot[k]}`).join(' · '))
  const max = Object.fromEntries((env.LG_MAX || '').split(',').filter(Boolean).map(s => s.split(':')).map(([k, v]) => [k, Number(v)]))
  const over = Object.entries(max).filter(([k, v]) => tot[k] > v)
  if (over.length) { for (const [k, v] of over) console.error(`✗ ${k}: ${tot[k]} > ${v}`); process.exit(1) }
}
