#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΟΘΟΝΕΣ «ΧΑΡΤΙ»: ΤΙΠΟΤΑ ΠΑΝΩ ΣΕ ΤΙΠΟΤΑ, ΟΛΑ ΣΤΗΝ ΙΔΙΑ ΑΚΡΗ, ΕΝΑΣ ΡΥΘΜΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης (10–11/12/2026): «δεν θέλω να πέφτει τίποτα πάνω σε άλλο» και
// «όλα στοιχισμένα, ισορροπημένα, κεντραρισμένα μόνο όπου πρέπει», μετρήσιμα.
// Στο origin/main 2b15117 η απογραφή είχε 120 κείμενα με αριστερή άκρη 1 έως
// 4 εικονοστοιχεία δίπλα σε άλλο, 9 ζεύγη ετικέτας και ποσού σε διαφορετική
// γραμμή βάσης και έξι διαφορετικά κενά ενοτήτων στις τέσσερις οθόνες.
//
// Για κάθε οθόνη του συστήματος, σε 320–1440 και στα δύο θέματα:
//   · ΣΕ ΚΑΘΕ ΒΗΜΑ ΚΥΛΙΣΗΣ: επικάλυψη κειμένου και χειριστηρίων (ροή με ροή,
//     πλωτό με πλωτό· περιεχόμενο κάτω από πλωτό μόνο στο τέλος της κύλισης,
//     όπου το πλωτό πρέπει να έχει κρατήσει χώρο), κομμένο κείμενο, κείμενο
//     κάτω από 11px, λέξη σπασμένη χωρίς ενωτικό, οριζόντια υπερχείλιση.
//   · ΜΙΑ ΦΟΡΑ, ΜΕ ΟΛΗ ΤΗ ΣΕΛΙΔΑ ΑΝΟΙΧΤΗ: απόκλιση αριστερής άκρης 1–4px
//     ανά στήλη, μπλοκ πρώτου επιπέδου έξω από την άκρη της σελίδας, ποσά σε
//     στήλη με διαφορετική δεξιά άκρη ή χωρίς tabular ψηφία, ετικέτα και ποσό
//     σε άλλη γραμμή βάσης, στήλες με μεγάλη διαφορά ύψους (≥ 1024),
//     ασύμμετρο εσωτερικό περιθώριο, κεντραρισμένο κείμενο εκτός κενής
//     κατάστασης, παραθύρου και ζωντανής ένδειξης (το βήμα περιόδου «‹ Νοέμβριος
//     2026 ›»), κενά ενοτήτων που δεν είναι ένα.
//
// Χρήση: npm run e2e:paper   (E2E_ONLY=documents,contacts για υποσύνολο)
// ═══════════════════════════════════════════════════════════════════════════
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { chromePath } from './lib/chrome.mjs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const repo = process.cwd()
/** Οι οθόνες που φορούν το <Paper>. Όποια περνά στο σύστημα, μπαίνει εδώ. */
const PAPER_SCENES = ['documents', 'contacts', 'inventory', 'settings', 'calendar']
const scenes = process.env.E2E_ONLY ? PAPER_SCENES.filter(s => process.env.E2E_ONLY.split(',').includes(s)) : PAPER_SCENES
const widths = [320, 375, 390, 768, 1024, 1280, 1440]
const themes = ['light', 'dark']
const browser = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] })
const report = []
const scanFn = () => {
  const vis = el => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 }
  const clipRect = el => { const cs0 = getComputedStyle(el); let a = /(hidden|clip|auto|scroll)/.test(cs0.overflowX + cs0.overflowY) ? el : el.parentElement; let x1 = -1e9, y1 = -1e9, x2 = 1e9, y2 = 1e9
    while (a && a !== document.documentElement) { const s = getComputedStyle(a); if (/(hidden|clip|auto|scroll)/.test(s.overflowX + s.overflowY)) { const q = a.getBoundingClientRect(); x1 = Math.max(x1, q.left); y1 = Math.max(y1, q.top); x2 = Math.min(x2, q.right); y2 = Math.min(y2, q.bottom) } a = a.parentElement }
    return { x1, y1, x2: Math.min(x2, innerWidth), y2: Math.min(y2, innerHeight) } }
  const isFixed = el => { for (let a = el; a && a !== document.body; a = a.parentElement) { const q = getComputedStyle(a).position; if (q === 'fixed' || q === 'sticky') return true } return false }
  const items = [], small = [], clipped = [], broken = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n
  while ((n = walker.nextNode())) {
    const txt = n.textContent
    if (!txt.trim()) continue
    const el = n.parentElement; if (!el || !vis(el) || el.closest('.sr-only, script, style, [hidden], svg')) continue
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const cs = getComputedStyle(el)
    const fs = parseFloat(cs.fontSize)
    const rg = document.createRange(); rg.selectNodeContents(n)
    const rects = [...rg.getClientRects()].filter(r => r.width >= 1 && r.height >= 1 && r.bottom > 0 && r.top < innerHeight)
    if (!rects.length) continue
    const c = clipRect(el)
    const ell = [el, el.parentElement].some(x => x && getComputedStyle(x).textOverflow === 'ellipsis')
    for (const r of rects) {
      const x1 = Math.max(r.left, c.x1), y1 = Math.max(r.top, c.y1), x2 = Math.min(r.right, c.x2), y2 = Math.min(r.bottom, c.y2)
      // Κομμένο: μόνο οριζόντια (η κάθετη αποκοπή στην άκρη της θύρας είναι κύλιση, όχι σφάλμα).
      if (!ell && r.top >= 0 && r.bottom <= innerHeight && ((r.right - x2) > 2 || (x1 - r.left) > 2)) clipped.push(`κομμένο «${txt.trim().slice(0, 28)}»`)
      if (x2 - x1 > 1 && y2 - y1 > 1) { items.push({ el, x1, y1, x2, y2, t: txt.trim().slice(0, 28), f: isFixed(el) }); if (fs < 11) small.push(`${fs}px «${txt.trim().slice(0, 28)}»`) }
    }
    // Σπασμένη λέξη: μια λέξη χωρίς μαλακό ενωτικό που πιάνει δύο γραμμές.
    if (rects.length > 1 && !/(nowrap|pre)/.test(cs.whiteSpace)) {
      const re = /[^\s ]+/g; let m
      while ((m = re.exec(txt))) {
        const w = m[0]; if (w.length < 2 || /­|-|‐|\/|·/.test(w)) continue
        const wr = document.createRange(); wr.setStart(n, m.index); wr.setEnd(n, m.index + w.length)
        const lines = new Set([...wr.getClientRects()].filter(r => r.width > 0.5).map(r => Math.round(r.top)))
        if (lines.size > 1) broken.push(`σπασμένη «${w.slice(0, 28)}»`)
      }
    }
  }
  const painted = e => { const s = getComputedStyle(e); const bg = s.backgroundColor; const hasBg = bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg); const hasBorder = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !/rgba\([^)]*,\s*0\)$/.test(s.borderTopColor); const hasText = (e.innerText || '').trim().length > 0; const hasIcon = !!e.querySelector('svg'); return hasBg || hasBorder || hasText || hasIcon || /INPUT|SELECT|TEXTAREA/.test(e.tagName) }
  const ctrls = [...document.querySelectorAll('button, a[href], input, select, textarea, [role="button"], [role="radio"], [role="tab"], [role="switch"]')].filter(e => vis(e) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 2 && painted(e)).map(el => { const r = el.getBoundingClientRect(); const c = clipRect(el); return { el, x1: Math.max(r.left, c.x1), y1: Math.max(r.top, c.y1), x2: Math.min(r.right, c.x2), y2: Math.min(r.bottom, c.y2), t: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 28), f: isFixed(el) } }).filter(b => b.x2 - b.x1 > 1 && b.y2 - b.y1 > 1)
  const ov = (a, b) => Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 2 && Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > 2
  // hits: ροή×ροή ή πλωτό×πλωτό (σφάλμα σε κάθε βήμα)· under: περιεχόμενο κάτω από πλωτό
  // (σφάλμα μόνο στο τέλος της κύλισης, όπου το πλωτό πρέπει να έχει κρατήσει χώρο).
  const hits = [], under = []
  const put = (a, b, msg) => (a.f !== b.f ? under : hits).push(msg)
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j]
    if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue
    if (ov(a, b)) put(a, b, `κείμενο «${a.t}» × «${b.t}»`) }
  for (let i = 0; i < ctrls.length; i++) for (let j = i + 1; j < ctrls.length; j++) { const a = ctrls[i], b = ctrls[j]
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue
    if (ov(a, b)) put(a, b, `χειριστήριο «${a.t}» × «${b.t}»`) }
  for (const c of ctrls) for (const t of items) { if (c.el.contains(t.el) || t.el.contains(c.el)) continue; if (ov(c, t)) put(c, t, `χειριστήριο «${c.t}» × κείμενο «${t.t}»`) }
  // ΚΑΤΩ ΑΠΟ ΤΗ ΝΟΑ, ΣΕ ΚΑΘΕ ΒΗΜΑ (αξιολόγηση #753): από τα 769 κανένα χειριστήριο
  // της σελίδας δεν περνά κάτω από το πλωτό κουμπί, σε κανένα σημείο της κύλισης.
  const fab = document.querySelector('.pa-fab')
  if (fab && innerWidth >= 769) {
    const fr = fab.getBoundingClientRect(), F = { x1: fr.left, y1: fr.top, x2: fr.right, y2: fr.bottom }
    for (const c of ctrls) if (!c.f && !fab.contains(c.el) && ov(c, F)) hits.push(`κάτω από τη Νόα: χειριστήριο «${c.t}»`)
  }
  const overflow = Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('.app-main,.app-content')].map(e => e.scrollWidth)) - innerWidth
  return { hits, under, clipped, small, broken, overflow }
}


// ── Στοίχιση, ισορροπία, ρυθμός (απαίτηση ιδιοκτήτη 11/12/2026) ─────────────
// Μετριέται μία φορά, με τη θύρα ανοιγμένη ως το τέλος του περιεχομένου.
const alignFn = () => {
  const root = document.querySelector('.app-content'); if (!root) return null
  const vis = el => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) }
  const fixed = el => { for (let a = el; a && a !== document.body; a = a.parentElement) { const q = getComputedStyle(a).position; if (q === 'fixed' || q === 'sticky') return true } return false }
  const inDialog = el => !!el.closest('[role="dialog"], .po-empty, [data-empty], .empty-state, .es-root')
  // 1. Αριστερές άκρες: η αρχή κάθε κειμένου (πρώτη γραμμή) και κάθε χειριστηρίου,
  // ομαδοποιημένες ανά ΣΤΗΛΗ: το πλησιέστερο δοχείο-στήλη (κεφαλίδα, αριθμός,
  // αντικείμενο, γραμμή λίστας, ενότητα). Δύο κείμενα σε διαφορετικές στήλες
  // που τυχαίνει να απέχουν 3px δεν είναι απόκλιση.
  const COL = '.ds-fig, .ds-object, .card, [role="article"], [data-list] > *, li, .ds-sec-head, .ds-head, .page-head, .ds-sec, section, .ds-paper'
  const colOf = el => el.closest(COL) || root
  const lefts = []
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n
  const seen = new Set()
  while ((n = w.nextNode())) {
    if (!n.textContent.trim()) continue
    const el = n.parentElement; if (!el || seen.has(el) || !vis(el) || fixed(el) || el.closest('svg, .sr-only, [hidden], [role="dialog"]')) continue
    seen.add(el)
    const rg = document.createRange(); rg.selectNodeContents(n); const r = [...rg.getClientRects()].find(r => r.width > 1)
    if (!r) continue
    // Μόνο αρχές μπλοκ: το κείμενο ξεκινά στην αριστερή άκρη του περιεχομένου του γονέα του.
    const cs = getComputedStyle(el); if (cs.textAlign === 'center' || cs.textAlign === 'right' || cs.textAlign === 'end') continue
    // Μόνο αρχές ΜΠΛΟΚ: ένα inline κομμάτι που τύλιξε μετά από κενό δεν είναι άκρη στήλης.
    if (cs.display === 'inline') continue
    const box = el.getBoundingClientRect(); const pl = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)
    if (Math.abs(r.left - (box.left + pl)) > 1) continue
    lefts.push({ el, x: r.left, y: r.top, t: n.textContent.trim().slice(0, 24), col: colOf(el) })
  }
  // Οι επιλογές ΜΕΣΑ σε ομάδα (Segmented, tablist) είναι σκόπιμα εσοχή: μετρά η άκρη της ομάδας.
  for (const c of root.querySelectorAll('button, a[href], input, select, textarea, [role="button"], [role="switch"], [role="radio"], [role="radiogroup"], [role="tablist"]')) {
    if (!vis(c) || fixed(c) || c.closest('[role="dialog"]')) continue
    if (c.parentElement && c.parentElement.closest('[role="radiogroup"], [role="tablist"], [role="group"], .po-segmented')) continue
    const r = c.getBoundingClientRect(); if (r.width < 4) continue
    lefts.push({ el: c, x: r.left, y: r.top, t: '⌘' + (c.getAttribute('aria-label') || c.textContent || c.tagName).trim().slice(0, 22), col: colOf(c) })
  }
  const drift = []
  for (let i = 0; i < lefts.length; i++) for (let j = i + 1; j < lefts.length; j++) {
    if (lefts[i].col !== lefts[j].col) continue
    // Ενα χειριστήριο και το δικό του λεκτικό δεν είναι δύο στήλες.
    if (lefts[i].el.contains(lefts[j].el) || lefts[j].el.contains(lefts[i].el)) continue
    // Το λεκτικό ΜΕΣΑ σε άλλο χειριστήριο (τσιπ, κουμπί) στοιχίζεται με το δικό του γέμισμα.
    const inCtl = e => !!e.closest('button, a[href], [role="button"]')
    if ((lefts[i].t.startsWith('⌘') && inCtl(lefts[j].el)) || (lefts[j].t.startsWith('⌘') && inCtl(lefts[i].el))) continue
    const d = Math.abs(lefts[i].x - lefts[j].x)
    if (d > 1 && d <= 4) { drift.push({ d: +d.toFixed(1), a: lefts[i].t, b: lefts[j].t }); lefts[i].bad = lefts[j].bad = true }
  }
  const driftEls = lefts.filter(l => l.bad).length
  drift.sort((a, b) => b.d - a.d)
  // 2. Αριθμοί: ποσά σε στήλη έχουν την ίδια δεξιά άκρη και tabular ψηφία.
  const MONEY = /^[−+\-]?\d{1,3}(\.\d{3})*(,\d{1,2})?\s?(€|%)(\s*\/.*)?$/
  const nums = []
  for (const el of root.querySelectorAll('*')) {
    if (el.children.length || !vis(el) || fixed(el) || el.closest('svg, [role="dialog"]')) continue
    const t = el.textContent.trim(); if (!MONEY.test(t)) continue
    const r = el.getBoundingClientRect(); if (r.width < 1) continue
    const cs = getComputedStyle(el)
    const tab = /tabular-nums/.test(cs.fontVariantNumeric) || /"tnum" 1|"tnum"(?! 0)/.test(cs.fontFeatureSettings)
    // Στήλη τιμών είναι μόνο ποσό στο ΤΕΛΟΣ της γραμμής του (δεξιά στοιχισμένο).
    // Ενα ποσό μέσα σε πρόταση ή δίπλα σε ετικέτα δεν είναι στήλη.
    let blk = el.parentElement; while (blk && getComputedStyle(blk).display === 'inline') blk = blk.parentElement
    const br = blk ? blk.getBoundingClientRect() : r, bcs = blk ? getComputedStyle(blk) : cs
    const endAligned = Math.abs(r.right - (br.right - parseFloat(bcs.paddingRight) - parseFloat(bcs.borderRightWidth))) <= 2
    nums.push({ el, x2: r.right, x1: r.left, y: r.top, t, tab, ta: cs.textAlign, endAligned })
  }
  const notTab = nums.filter(n => !n.tab).map(n => n.t)
  // Στήλη: ποσά που ΔΕΝ είναι στην ίδια γραμμή, με δεξιές άκρες σε απόσταση έως 6px.
  const numDrift = []
  for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) {
    const a = nums[i], b = nums[j]; if (Math.abs(a.y - b.y) < 4 || !a.endAligned || !b.endAligned) continue
    const d = Math.abs(a.x2 - b.x2); if (d > 1 && d <= 6) { numDrift.push({ d: +d.toFixed(1), a: a.t, b: b.t }); a.bad = b.bad = true }
  }
  const numEls = nums.filter(n => n.bad).length
  // 3. Γραμμή βάσης: ποσό και η ετικέτα στα αριστερά του, στην ίδια γραμμή.
  const baseline = el => { const p = document.createElement('span'); p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; el.appendChild(p); const y = p.getBoundingClientRect().bottom; p.remove(); return y }
  const baseDrift = []
  for (const nm of nums) {
    // Η ετικέτα: το πλησιέστερο κείμενο αριστερά, με κάθετη επικάλυψη, στον ίδιο γονέα-γραμμή.
    let row = nm.el.parentElement; for (let k = 0; k < 4 && row && row.getBoundingClientRect().width < root.clientWidth * 0.5; k++) row = row.parentElement
    if (!row) continue
    let best = null
    for (const el of row.querySelectorAll('*')) {
      if (el === nm.el || el.contains(nm.el) || nm.el.contains(el) || el.children.length || !vis(el)) continue
      const t = el.textContent.trim(); if (!t || MONEY.test(t)) continue
      const r = el.getBoundingClientRect(); if (r.right > nm.x1 + 1) continue
      const nr = nm.el.getBoundingClientRect(); const ov = Math.min(r.bottom, nr.bottom) - Math.max(r.top, nr.top)
      if (ov < Math.min(r.height, nr.height) * 0.5) continue
      if (!best || r.right > best.r.right) best = { el, r, t }
    }
    if (!best) continue
    const d = Math.abs(baseline(best.el) - baseline(nm.el))
    if (d > 1) baseDrift.push({ d: +d.toFixed(1), a: best.t.slice(0, 20), b: nm.t })
  }
  // 5. Ισορροπία: πλέγματα/σειρές με στήλες δίπλα δίπλα (μόνο ≥ 1024).
  const imbalance = []
  if (innerWidth >= 1024) for (const g of root.querySelectorAll('*')) {
    const cs = getComputedStyle(g); if (!/^(grid|flex)$/.test(cs.display) || (cs.display === 'flex' && cs.flexDirection.startsWith('column'))) continue
    const kids = [...g.children].filter(k => vis(k) && getComputedStyle(k).position !== 'absolute' && getComputedStyle(k).position !== 'fixed').map(k => k.getBoundingClientRect()).filter(r => r.height > 0)
    if (kids.length < 2) continue
    const top = kids[0].top; const row = kids.filter(r => Math.abs(r.top - top) < 4); if (row.length < 2) continue
    if (row.some(r => r.width < 200)) continue
    // Η ΟΡΑΤΗ στήλη: το ύψος του περιεχομένου, όχι του κελιού (το stretch τα εξισώνει).
    const hs = [...g.children].filter(k => vis(k) && Math.abs(k.getBoundingClientRect().top - top) < 4).map(k => { let b = k.getBoundingClientRect().top; for (const d of k.querySelectorAll('*')) { if (!vis(d)) continue; const r = d.getBoundingClientRect(); if (r.height > 0) b = Math.max(b, r.bottom) } return b - top })
    const mx = Math.max(...hs), mn = Math.min(...hs)
    if (mx - mn > 160 && mn < mx * 0.6) imbalance.push({ d: Math.round(mx - mn), t: (g.className && String(g.className).slice(0, 30)) || g.tagName })
  }
  // Συμμετρικό εσωτερικό περιθώριο σε δοχεία με όριο ή γέμισμα.
  const asym = []
  for (const el of root.querySelectorAll('*')) {
    if (!vis(el) || fixed(el) || el.matches('button, a, input, select, textarea, [role="button"], li, span, svg *')) continue
    const cs = getComputedStyle(el)
    const boxed = parseFloat(cs.borderLeftWidth) > 0 && parseFloat(cs.borderRightWidth) > 0 || (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent')
    if (!boxed || el.getBoundingClientRect().width < 120) continue
    // Μπάρα ανοιχτή στη μία άκρη (κράτηση που συνεχίζει): η ασυμμετρία είναι το νόημά της.
    if (cs.borderTopLeftRadius !== cs.borderTopRightRadius) continue
    const d = Math.abs(parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)); if (d > 1) asym.push({ d, t: (String(el.className || el.tagName)).slice(0, 30) })
  }
  // 6. Κεντράρισμα εκτός επιτρεπτών θέσεων (κενή κατάσταση, παράθυρο, επιβεβαίωση).
  const centred = []
  for (const el of root.querySelectorAll('p, div, span, h1, h2, h3, h4, li')) {
    if (el.children.length > 2 || !vis(el) || fixed(el) || inDialog(el) || el.closest('button, a, [role="button"], label, .po-chip, [class*="chip"], [class*="badge"], [class*="pill"]')) continue
    const t = el.textContent.trim(); if (t.length < 12 || !/\s/.test(t)) continue
    if (getComputedStyle(el).textAlign === 'center' && !el.matches('[aria-live]')) centred.push(t.slice(0, 30))
  }
  // 1β. Η άκρη της σελίδας: κάθε μπλοκ πρώτου επιπέδου (κεφαλίδα, ενότητα,
  // αριθμοί) αρχίζει στην αριστερή άκρη του περιεχομένου, όχι 1 ή 24px μέσα.
  const edges = []
  const paperEl = root.querySelector('.ds-paper') || root.firstElementChild
  if (paperEl) {
    const L = paperEl.getBoundingClientRect().left + parseFloat(getComputedStyle(paperEl).paddingLeft)
    for (const k of paperEl.children) {
      if (!vis(k) || /fixed|absolute/.test(getComputedStyle(k).position) || k.closest('[role="dialog"]')) continue
      let min = Infinity
      const tw = document.createTreeWalker(k, NodeFilter.SHOW_TEXT); let tn
      while ((tn = tw.nextNode())) { if (!tn.textContent.trim() || !vis(tn.parentElement) || tn.parentElement.closest('svg, .sr-only, [hidden]')) continue; const rg = document.createRange(); rg.selectNodeContents(tn); for (const r of rg.getClientRects()) if (r.width > 1) min = Math.min(min, r.left) }
      for (const c of k.querySelectorAll('button, input, select, a[href], [role="radiogroup"]')) { if (!vis(c)) continue; const r = c.getBoundingClientRect(); if (r.width > 2) min = Math.min(min, r.left) }
      if (min !== Infinity && Math.abs(min - L) > 1) edges.push(`${Math.round(min - L)}px «${(k.textContent || '').trim().slice(0, 24)}»`)
    }
  }
  // 7. Ρυθμός: τα κενά ανάμεσα στα ορατά παιδιά της σελίδας.
  const page = root.querySelector('.ds-paper') || root.firstElementChild
  const gaps = []
  if (page) { let prev = null
    for (const k of page.children) { if (!vis(k) || /fixed|absolute/.test(getComputedStyle(k).position)) continue; const r = k.getBoundingClientRect(); if (r.height < 1) continue; if (prev) gaps.push(Math.round(r.top - prev.bottom)); prev = r } }
  return { drift: driftEls, driftMax: drift[0]?.d || 0, driftEx: drift.slice(0, 4).map(d => `${d.d}px «${d.a}»|«${d.b}»`),
    notTab: notTab.length, notTabEx: [...new Set(notTab)].slice(0, 3),
    numDrift: numEls, numDriftMax: Math.max(0, ...numDrift.map(d => d.d)), numEx: numDrift.slice(0, 3).map(d => `${d.d}px ${d.a}|${d.b}`),
    baseDrift: baseDrift.length, baseMax: Math.max(0, ...baseDrift.map(d => d.d)), baseEx: baseDrift.slice(0, 3).map(d => `${d.d}px «${d.a}»|${d.b}`),
    imbalance: imbalance.length, imbEx: imbalance.slice(0, 3).map(d => `${d.d}px ${d.t}`),
    asym: asym.length, asymEx: [...new Set(asym.map(d => `${d.d}px ${d.t}`))].slice(0, 3),
    centred: centred.length, centredEx: centred.slice(0, 3), edge: edges.length, edgeEx: edges.slice(0, 3), gaps: [...new Set(gaps)] }
}

for (const theme of themes) for (const w of widths) {
  const mobile = w < 769
  const H = mobile ? 844 : 900
  const ctx = await browser.newContext({ viewport: { width: w, height: H }, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, locale: 'el-GR', reducedMotion: process.env.RM === '1' ? 'reduce' : 'no-preference' })
  await ctx.addInitScript((t) => { try { localStorage.setItem('pw:cookie-consent', JSON.stringify({ v: 1, necessary: true })) } catch {} ; try { document.documentElement.setAttribute('data-mode', t) } catch {} }, theme)
  for (const sc of scenes) {
    const p = await ctx.newPage()
    const errs = []
    p.on('pageerror', e => errs.push(e.message))
    await p.goto(pathToFileURL(join(repo, '.perf-bench', 'mobile.html')).href + `?c=${sc}&n=6&noa=1`, { waitUntil: 'networkidle' })
    await p.evaluate(t => document.documentElement.setAttribute('data-mode', t), theme)
    await p.waitForTimeout(1200)
    await p.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important}' })
    await p.waitForTimeout(300)
    // Σάρωση σε κάθε βήμα κύλισης, στην πραγματική θύρα.
    const all = { hits: new Set(), clipped: new Set(), small: new Set(), broken: new Set(), overflow: 0 }
    const total = await p.evaluate(() => { const c = document.querySelector('.app-content'); return c ? c.scrollHeight - c.clientHeight : 0 })
    const step = Math.round(H * 0.6)
    let steps = 0
    for (let y = 0; ; y += step) {
      await p.evaluate(y => { const c = document.querySelector('.app-content'); if (c) c.scrollTop = y; window.scrollTo(0, y) }, Math.min(y, total))
      await p.waitForTimeout(80)
      const s = await p.evaluate(scanFn)
      steps++
      s.hits.forEach(x => all.hits.add(x)); if (y >= total) s.under.forEach(x => all.hits.add('στο τέλος, κάτω από πλωτό: ' + x)); else all.passed = (all.passed || 0) + s.under.length; s.clipped.forEach(x => all.clipped.add(x)); s.small.forEach(x => all.small.add(x)); s.broken.forEach(x => all.broken.add(x))
      all.overflow = Math.max(all.overflow, s.overflow)
      if (y >= total) break
    }
    await p.evaluate(() => { const c = document.querySelector('.app-content'); if (c) c.scrollTop = 0 })
    let file = ''
    for (let k = 0; k < 10; k++) {
      const extra = await p.evaluate(() => { const c = document.querySelector('.app-content'); return c ? c.scrollHeight - c.clientHeight : 0 })
      if (extra <= 1) break
      await p.setViewportSize({ width: w, height: p.viewportSize().height + extra })
      await p.waitForTimeout(250)
    }
    const al = await p.evaluate(alignFn)
    report.push({ al, sc, w, theme, file, steps, passedUnder: all.passed || 0, overlaps: all.hits.size, clipped: all.clipped.size, small: all.small.size, broken: all.broken.size, hOverflow: Math.max(0, all.overflow), errs, detail: [...all.hits, ...all.clipped, ...all.small, ...all.broken].slice(0, 14) })
    await p.close()
  }
  await ctx.close()
}
await browser.close()
let bad = 0
for (const r of report) {
  const A = r.al || {}
  const rhythmBad = (A.gaps || []).length > 1 ? 1 : 0
  const sum = r.overlaps + r.clipped + r.small + r.broken + (r.hOverflow > 0 ? 1 : 0) + r.errs.length
    + (A.drift || 0) + (A.numDrift || 0) + (A.notTab || 0) + (A.baseDrift || 0) + (A.imbalance || 0) + (A.asym || 0) + (A.centred || 0) + (A.edge || 0) + rhythmBad
  if (sum) bad++
  const a = r.al || {}
  console.log(`${`${r.sc}-${r.w}-${r.theme}`.padEnd(28)} ΣΤΟΙΧΙΣΗ drift=${a.drift}(max ${a.driftMax}px) num=${a.numDrift}(max ${a.numDriftMax}px) notTab=${a.notTab} baseline=${a.baseDrift}(max ${a.baseMax}px) imbalance=${a.imbalance} asymPad=${a.asym} centred=${a.centred} edge=${a.edge} rhythm=[${(a.gaps||[]).join(',')}]${[...(a.driftEx||[]), ...(a.numEx||[]), ...(a.notTabEx||[]).map(x=>'notTab '+x), ...(a.baseEx||[]), ...(a.imbEx||[]).map(x=>'imb '+x), ...(a.asymEx||[]).map(x=>'asym '+x), ...(a.centredEx||[]).map(x=>'centre '+x), ...(a.edgeEx||[]).map(x=>'edge '+x)].map(x => '\n      · ' + x).join('')}`)
  console.log(`${`${r.sc}-${r.w}-${r.theme}`.padEnd(28)} steps=${String(r.steps).padStart(2)} overlaps=${r.overlaps} clipped=${r.clipped} text<11=${r.small} broken=${r.broken} hOverflow=${r.hOverflow}${r.errs.length ? ' ERR=' + r.errs.join('|').slice(0, 200) : ''}${r.detail.length ? '\n    ' + r.detail.join('\n    ') : ''}`)
}
console.log(`\n${report.length} λήψεις, ${report.length - bad} καθαρές, ${bad} με εύρημα`)
process.exit(bad ? 1 : 0)
