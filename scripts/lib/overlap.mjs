// ═══════════════════════════════════════════════════════════════════════════
// ΤΙΠΟΤΑ ΔΕΝ ΠΑΤΑΕΙ ΠΑΝΩ ΣΕ ΤΙΠΟΤΑ (αρχική v6, 07/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης έθεσε κανόνα: κανένα κείμενο και καμία κάρτα δεν σκεπάζει άλλο.
// Η v5 είχε κάρτες πάνω στο χαρτί του Ε9 που έκοβαν τον τίτλο του. Κανένας
// έλεγχος δεν το είδε, γιατί τίποτα δεν «ξεχείλιζε»: απλώς δύο κουτιά έπεφταν
// το ένα πάνω στο άλλο.
//
// ΔΥΟ ΠΕΡΑΣΜΑΤΑ, ΓΙΑΤΙ ΤΟ 3D ΛΕΕΙ ΨΕΜΑΤΑ ΣΤΑ ΟΡΘΟΓΩΝΙΑ.
//   · «διάταξη»: όλοι οι μετασχηματισμοί σβηστοί. Συγκρίνει κάθε ζεύγος, ακόμη
//     και μέσα στη σκηνή 3D, στη θέση που έχουν τα κουτιά πριν γείρουν.
//   · «ζωγραφική»: όπως φαίνεται τώρα. Ό,τι ζει κάτω από περιστροφή ή 3D
//     μετρά ως ΕΝΑ κουτί, το εξωτερικό, γιατί το ορθογώνιο ενός γερμένου
//     στοιχείου είναι μεγαλύτερο από ό,τι ζωγραφίζει και θα έδινε ψεύτικα
//     ευρήματα ανάμεσα στα αδέλφια του. Μετακίνηση και κλίμακα μετρούν ακριβώς.
// Ό,τι κόβεται από πρόγονο με overflow μετρά μόνο στο κομμάτι που φαίνεται.
// Δεν συγκρίνεται στοιχείο με πρόγονο ή απόγονό του.
// ═══════════════════════════════════════════════════════════════════════════
export const CARDS = '.hm-lift, .hm-e9, .hm-card, .hm-notif, .hm-plan, .hm-phone-body, .hm-aud, .hm-cta, .hm-plate'

export function overlapProbe([pass, cards]) {
  const main = document.querySelector('main')
  // Ο ΕΞΩΤΕΡΙΚΟΤΕΡΟΣ πρόγονος (ή το ίδιο) με περιστροφή, προοπτική ή 3D.
  const flat = el => {
    let root = null
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a)
      if (c.rotate !== 'none' || c.perspective !== 'none') { root = a; continue }
      const t = c.transform
      if (t && t !== 'none') {
        if (t.startsWith('matrix3d')) { root = a; continue }
        const m = t.match(/matrix\(([^)]+)\)/)
        if (m) { const v = m[1].split(',').map(Number); if (Math.abs(v[1]) > 1e-3 || Math.abs(v[2]) > 1e-3) root = a }
      }
    }
    return root
  }
  const clip = (el, r) => {
    let x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a)
      if (c.overflowX !== 'visible' || c.overflowY !== 'visible') {
        const q = a.getBoundingClientRect()
        x1 = Math.max(x1, q.left); y1 = Math.max(y1, q.top); x2 = Math.min(x2, q.right); y2 = Math.min(y2, q.bottom)
      }
    }
    return x2 - x1 > 1 && y2 - y1 > 1 ? { x1, y1, x2, y2 } : null
  }
  const name = el => (typeof el.className === 'string' && el.className.split(/\s+/)[0]) || el.tagName.toLowerCase()
  const label = el => `${name(el)}«${(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24)}»`
  const boxes = [], roots = new Set()
  for (const el of main.querySelectorAll('*')) {
    if (!el.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: false, opacityProperty: true })) continue
    if (el.closest('.sr-only, [hidden]')) continue
    const card = el.matches(cards)
    const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    if (!card && !text) continue
    if (pass === 'paint') {
      const root = flat(el)
      if (root) { roots.add(root); continue }
    }
    let r
    if (text && !card) { const g = document.createRange(); g.selectNodeContents(el); r = g.getBoundingClientRect() }
    else r = el.getBoundingClientRect()
    const c = clip(el, r)
    if (c) boxes.push({ el, c })
  }
  for (const el of roots) { const c = clip(el, el.getBoundingClientRect()); if (c) boxes.push({ el, c }) }
  const out = []
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j]
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue
    const w = Math.min(a.c.x2, b.c.x2) - Math.max(a.c.x1, b.c.x1)
    const h = Math.min(a.c.y2, b.c.y2) - Math.max(a.c.y1, b.c.y1)
    if (w > 2 && h > 2) out.push(`${label(a.el)} × ${label(b.el)} (${Math.round(w)}×${Math.round(h)})`)
  }
  return out
}

/** Σβήνει κάθε μετασχηματισμό και κάθε κίνηση στο <main> για το πέρασμα «διάταξη». */
export const FLATTEN_CSS = 'main *, main *::before, main *::after { transform: none !important; translate: none !important; rotate: none !important; scale: none !important; animation: none !important; transition: none !important; perspective: none !important; }'
