#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΞΟΝΟΜΕΤΡΙΚΟ ΤΟΥ HERO: ΠΑΡΑΜΕΤΡΙΚΟ ΣΧΕΔΙΟ, ΓΡΑΜΜΕΝΟ ΜΙΑ ΦΟΡΑ (αρχική C, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Μια αθηναϊκή πολυκατοικία σε πιλοτή, με συνεχείς εξώστες, ρετιρέ σε εσοχή
// με πέργκολα και έναν χαμηλότερο γείτονα, σε αξονομετρική προβολή. Μονάδες σε
// μέτρα. Η σειρά του ζωγράφου (πίσω προς τα μπροστά) κάνει την αφαίρεση των
// κρυμμένων γραμμών, οπότε δεν χρειάζεται τίποτα στον περιηγητή.
//
// ΓΙΑΤΙ ΕΚΤΟΣ ΣΥΝΔΕΣΗΣ. Το σχέδιο δεν αλλάζει ανά επισκέπτη· βγαίνει εδώ μία
// φορά και γράφεται στο app/HomeAxoSvg.ts ως κείμενο SVG χωρίς ούτε ένα χρώμα:
// κάθε επιφάνεια έχει μόνο κλάση και τα χρώματα τα δίνουν τα tokens του
// app/HomeStyles.tsx, άρα το ίδιο σχέδιο είναι φωτεινό και σκούρο.
//
// ΒΕΛΤΙΣΤΟΠΟΙΗΣΗ. Δύο δεκαδικά (1 εκ. της μακέτας, κάτω από το μισό
// εικονοστοιχείο στο μεγαλύτερο μέγεθος) και οι διαδοχικές γραμμές χωρίς
// γέμισμα της ίδιας κλάσης ενώνονται σε μία διαδρομή.
//
// Η εικόνα δεν έχει αριθμούς ούτε κείμενο. Ό,τι γράφεται είναι HTML της σελίδας.
// Δεν σχεδιάζει το σήμα: αυτό ζει μόνο στο components/BrandMark.tsx.
//
//   node scripts/render-hero-axo.mjs
// ═══════════════════════════════════════════════════════════════════════════
import { writeFileSync } from 'node:fs'
import { brotliCompressSync, constants as zc } from 'node:zlib'

const OUT = new URL('../app/HomeAxoSvg.ts', import.meta.url).pathname

const AX = 24 * Math.PI / 180, AY = 30 * Math.PI / 180, KP = 0.62 // KP: χαμηλότερο μάτι (βράχυνση κάτοψης)
const cx = Math.cos(AX), sx = Math.sin(AX), cy = Math.cos(AY), sy = Math.sin(AY)
const P = (x, y, z) => [x * cx - y * cy, (x * sx + y * sy) * KP - z]

function drawing() {
  const out = []
  const pts = []
  const f = n => n.toFixed(3)
  const poly = (ps, cls) => { const q = ps.map(p => P(...p)); q.forEach(p => pts.push(p)); out.push(`<path class="${cls}" d="M${q.map(p => f(p[0]) + ' ' + f(p[1])).join('L')}Z"/>`) }
  const line = (a, b, cls) => { const p = P(...a), q = P(...b); pts.push(p, q); out.push(`<path class="${cls}" d="M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}"/>`) }
  // κουτί: μόνο οι τρεις όψεις που βλέπει ο θεατής (+y μπροστά, +x πλάι, πάνω)
  const box = (x0, x1, y0, y1, z0, z1, k = '') => {
    const c = k ? ' ' + k : ''
    poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], `fr${c}`)
    poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], `sd${c}`)
    poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], `tp${c}`)
  }
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  const W = 13, D = 10, g = 3.4, h = 3.05, N = 6, t = 0.3, bp = 1.35

  // ── βάση της μακέτας και δρόμος ──
  const B = { x0: -12.4, x1: 17.8, y0: -3, y1: 16.5 }
  box(B.x0, B.x1, B.y0, B.y1, -1.1, 0, 'base')
  line([B.x0, 13.2, 0], [B.x1, 13.2, 0], 'd')
  line([B.x0, 13.6, 0], [B.x1, 13.6, 0], 'h')
  line([B.x1, B.y0, -0.55], [B.x1, B.y1, -0.55], 'h')
  line([B.x0, B.y1, -0.55], [B.x1, B.y1, -0.55], 'h')

  // σκιά πάνω στη βάση, με διαγράμμιση
  const shx = B.x1 - (W + bp) - 0.4, shy = -1.6
  out.push(`<path class="shadow" d="M${[[W + bp, 0, 0], [W + bp + shx, shy, 0], [W + bp + shx, D + bp + shy, 0], [W + bp, D + bp, 0]].map(p => P(...p)).map(p => f(p[0]) + ' ' + f(p[1])).join('L')}Z" fill="url(#hcax-hatch)"/>`)

  // ── ο γείτονας, χαμηλότερος, σε λεπτότερη γραμμή ──
  const nx0 = -11.5, nH = g + 3 * h + t
  box(nx0, 0, 0.6, D - 0.2, 0, g, 'nb')
  for (let k = 0; k < 3; k++) {
    const z0 = g + k * h
    box(nx0, 0, 0.6, D + 0.9, z0, z0 + t, 'nb')
    box(nx0 + 0.2, 0, 0.6, D - 0.2, z0 + t, z0 + h, 'nb')
    for (let b = 0; b < 4; b++) { const x0 = nx0 + 0.9 + b * 2.7; poly([[x0, D - 0.2, z0 + t + 0.15], [x0 + 1.9, D - 0.2, z0 + t + 0.15], [x0 + 1.9, D - 0.2, z0 + t + 2.3], [x0, D - 0.2, z0 + t + 2.3]], 'gl nb') }
    poly([[nx0, D + 0.9, z0 + t], [0, D + 0.9, z0 + t], [0, D + 0.9, z0 + t + 1], [nx0, D + 0.9, z0 + t + 1]], 'rl nb')
  }
  box(nx0, 0, 0.6, D + 0.9, nH - t, nH, 'nb')
  box(nx0 + 2, nx0 + 4.5, 2, 4.5, nH, nH + 2.2, 'nb')

  // ── το ακίνητο: πιλοτή ──
  box(1.4, 11.6, 1.2, 8.4, 0, g, 'core')
  for (let x = 2.6; x < 11.4; x += 1.6) line([x, 8.4, 0.05], [x, 8.4, g - 0.05], 'h')
  poly([[5.6, 8.4, 0], [7.4, 8.4, 0], [7.4, 8.4, 2.5], [5.6, 8.4, 2.5]], 'door')
  const cols = [[0.25, D - 0.25], [6.5, D - 0.25], [W - 0.25, D - 0.25], [W - 0.25, 0.25], [W - 0.25, 5]].sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]))
  cols.forEach(([x, y]) => box(x - 0.22, x + 0.22, y - 0.22, y + 0.22, 0, g, 'col'))

  // ── τυπικοί όροφοι ──
  const shutter = (x0, x1, zt, frac, face) => {
    const zb = zt - frac * 2.2
    if (face === 'y') poly([[x0, D, zb], [x1, D, zb], [x1, D, zt], [x0, D, zt]], 'sh')
    else poly([[W, x0, zb], [W, x1, zb], [W, x1, zt], [W, x0, zt]], 'sh')
    for (let z = zt - 0.16; z > zb + 0.04; z -= 0.16) {
      if (face === 'y') line([x0, D, z], [x1, D, z], 'hh')
      else line([W, x0, z], [W, x1, z], 'hh')
    }
  }
  for (let k = 1; k <= N + 1; k++) {
    const z0 = g + (k - 1) * h
    box(0, W + bp, 0, D + bp, z0, z0 + t, 'slab')
    if (k === N + 1) break
    const zf = z0 + t
    box(0, W, 0, D, zf, z0 + h, 'wall')
    const nbF = 5, mF = 0.45, gapF = 0.42, bw = (W - 2 * mF - (nbF - 1) * gapF) / nbF
    for (let b = 0; b < nbF; b++) {
      const x0 = mF + b * (bw + gapF), x1 = x0 + bw, top = zf + 2.35
      poly([[x0, D, zf + 0.04], [x1, D, zf + 0.04], [x1, D, top], [x0, D, top]], 'gl')
      line([(x0 + x1) / 2, D, zf + 0.04], [(x0 + x1) / 2, D, top], 'h')
      const r = rnd(); if (r < .55) shutter(x0, x1, top, r < .2 ? 0.92 : r < .4 ? 0.5 : 0.25, 'y')
    }
    const nbS = 4, mS = 0.5, gapS = 0.45, sw = (D - 2 * mS - (nbS - 1) * gapS) / nbS
    for (let b = 0; b < nbS; b++) {
      const y0 = mS + b * (sw + gapS), y1 = y0 + sw, top = zf + 2.35
      poly([[W, y0, zf + 0.04], [W, y1, zf + 0.04], [W, y1, top], [W, y0, top]], 'gl sdg')
      line([W, (y0 + y1) / 2, zf + 0.04], [W, (y0 + y1) / 2, top], 'h')
      const r = rnd(); if (r < .5) shutter(y0, y1, top, r < .2 ? 0.92 : 0.4, 'x')
    }
    const rz = zf + 1.0
    poly([[0, D + bp, zf], [W + bp, D + bp, zf], [W + bp, D + bp, rz], [0, D + bp, rz]], 'rl')
    poly([[W + bp, 0, zf], [W + bp, D + bp, zf], [W + bp, D + bp, rz], [W + bp, 0, rz]], 'rl rls')
    line([0, D + bp, rz], [W + bp, D + bp, rz], 'e')
    line([W + bp, 0, rz], [W + bp, D + bp, rz], 'e')
    for (let x = 0.1; x < W + bp; x += 1.45) line([x, D + bp, zf], [x, D + bp, rz], 'h')
    for (let y = 0.1; y < D + bp; y += 1.45) line([W + bp, y, zf], [W + bp, y, rz], 'h')
  }

  // ── ταράτσα ──
  const zr = g + N * h + t
  box(0.8, 8.4, 0.6, 6.6, zr, zr + 2.9, 'wall')
  for (let b = 0; b < 3; b++) { const x0 = 1.4 + b * 2.4; poly([[x0, 6.6, zr + 0.1], [x0 + 1.7, 6.6, zr + 0.1], [x0 + 1.7, 6.6, zr + 2.3], [x0, 6.6, zr + 2.3]], 'gl'); line([x0 + 0.85, 6.6, zr + 0.1], [x0 + 0.85, 6.6, zr + 2.3], 'h') }
  poly([[8.4, 1.6, zr + 0.1], [8.4, 3.4, zr + 0.1], [8.4, 3.4, zr + 2.3], [8.4, 1.6, zr + 2.3]], 'gl sdg')
  box(0.6, 8.6, 0.4, 6.8, zr + 2.9, zr + 3.15, 'slab')
  box(9.4, 11.8, 0.8, 3.6, zr, zr + 2.5, 'wall')
  box(9.3, 11.9, 0.7, 3.7, zr + 2.5, zr + 2.65, 'slab')
  const pr = zr + 3.15
  box(2.2, 4.6, 1.4, 2.2, pr, pr + 0.75, 'wall')
  poly([[2.0, 2.6, pr + 0.05], [4.8, 2.6, pr + 0.05], [4.8, 3.9, pr + 1.0], [2.0, 3.9, pr + 1.0]], 'panel')
  line([6.6, 2.0, pr], [6.6, 2.0, pr + 2.6], 'e'); line([6.0, 2.0, pr + 2.2], [7.2, 2.0, pr + 2.2], 'h'); line([6.6, 1.4, pr + 1.9], [6.6, 2.6, pr + 1.9], 'h')
  const pz = zr + 2.6
  ;[[0.9, 10.1], [8.3, 10.1]].forEach(([x, y]) => box(x - 0.1, x + 0.1, y - 0.1, y + 0.1, zr, pz, 'col'))
  box(0.8, 8.4, 9.95, 10.25, pz - 0.18, pz, 'slab')
  for (let x = 0.95; x < 8.3; x += 0.42) box(x, x + 0.1, 6.6, 10.45, pz, pz + 0.14, 'slat')
  const rz = zr + 1.0
  poly([[0, D + bp, zr], [W + bp, D + bp, zr], [W + bp, D + bp, rz], [0, D + bp, rz]], 'rl')
  poly([[W + bp, 0, zr], [W + bp, D + bp, zr], [W + bp, D + bp, rz], [W + bp, 0, rz]], 'rl rls')
  line([0, D + bp, rz], [W + bp, D + bp, rz], 'e'); line([W + bp, 0, rz], [W + bp, D + bp, rz], 'e')
  for (let x = 0.1; x < W + bp; x += 1.45) line([x, D + bp, zr], [x, D + bp, rz], 'h')
  for (let y = 0.1; y < D + bp; y += 1.45) line([W + bp, y, zr], [W + bp, y, rz], 'h')

  // ── δέντρα στο πεζοδρόμιο ──
  ;[[-9.5, 14.9], [16.4, 2.6]].sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([x, y]) => {
    line([x, y, 0], [x, y, 2.6], 'e')
    const c = P(x, y, 3.7); pts.push([c[0] - 1.2, c[1] - 1.2], [c[0] + 1.2, c[1] + 1.2])
    out.push(`<circle class="tree" cx="${f(c[0])}" cy="${f(c[1])}" r="1.1"/>`)
  })

  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  const pad = 0.6
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad]
  return { vb: vb.map(n => n.toFixed(2)).join(' '), body: out.join('') }
}

const { vb, body } = drawing()
// Δύο δεκαδικά, χωρίς μηδενικά στην αρχή και στο τέλος.
let s = body.replace(/-?\d+\.\d{3}/g, m => { let v = (+m).toFixed(2).replace(/0+$/, '').replace(/\.$/, ''); if (v === '-0') v = '0'; return v })
s = s.replace(/([ MLZ"-])0\./g, '$1.')
// Διαδοχικές γραμμές χωρίς γέμισμα, ίδιας κλάσης: μία διαδρομή.
s = s.replace(/(<path class="(h|hh|e|d)" d="[^"]+"\/>)(?:<path class="\2" d="[^"]+"\/>)+/g, m => {
  const cls = m.match(/class="([^"]+)"/)[1]
  return `<path class="${cls}" d="${[...m.matchAll(/d="([^"]+)"/g)].map(x => x[1]).join('')}"/>`
})
const defs = '<defs><pattern id="hcax-hatch" patternUnits="userSpaceOnUse" width=".55" height=".55" patternTransform="rotate(45)"><path d="M0 0V.55" class="hatchln"/></pattern></defs>'

writeFileSync(OUT, `// ΠΑΡΑΓΕΤΑΙ ΑΠΟ ΤΟ scripts/render-hero-axo.mjs. Μην το διορθώνεις με το χέρι.
// Το αξονομετρικό του hero χωρίς κανένα χρώμα: μόνο κλάσεις, που τις βάφουν
// τα tokens του app/HomeStyles.tsx (.hc-axo).
export const AXO_VIEWBOX = '${vb}';
export const AXO_BODY = '${defs}${s}';
`)
console.log(`✓ app/HomeAxoSvg.ts: ${(defs + s).length} χαρακτήρες, viewBox ${vb}`)

// ΚΑΙ ΣΥΜΠΙΕΣΜΕΝΟ, ΓΙΑ ΤΗΝ ΚΑΡΤΑ ΚΟΙΝΟΠΟΙΗΣΗΣ (app/og/axo.ts). Τα 32 KB του
// κειμένου ανέβαιναν αυτούσια με τη συνάρτηση /og/[slug]· σε Brotli είναι ~7 KB
// και ο Node τα ανοίγει χωρίς πακέτο. Το app/og/version.test.ts ελέγχει ότι
// ανοίγουν στο ίδιο ακριβώς σχέδιο με το app/HomeAxoSvg.ts.
const packed = brotliCompressSync(defs + s, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }).toString('base64')
writeFileSync(new URL('../app/og/axoPacked.ts', import.meta.url).pathname, `// ΠΑΡΑΓΕΤΑΙ ΑΠΟ ΤΟ scripts/render-hero-axo.mjs. Μην το διορθώνεις με το χέρι.
// Το AXO_BODY του app/HomeAxoSvg.ts σε Brotli και base64, για την κάρτα κοινοποίησης.
export const AXO_PACKED_VIEWBOX = '${vb}';
export const AXO_PACKED = '${packed}';
`)
console.log(`✓ app/og/axoPacked.ts: ${packed.length} χαρακτήρες`)
