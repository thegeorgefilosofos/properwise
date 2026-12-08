#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΜΑΚΕΤΑ ΤΟΥ HERO: ΑΠΟΔΟΣΗ ΕΚΤΟΣ ΣΥΝΔΕΣΗΣ ΜΕ THREE.JS (αρχική v7, 08/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Φωτογραφία προϊόντος μιας λευκής μακέτας: μία αθηναϊκή πολυκατοικία είναι
// το θέμα, ~60 % του ύψους. Οι γείτονες είναι ένα χαμηλότερο, απλό πλαίσιο που
// κόβεται από το κάδρο. Στο ακίνητο: πιλοτή σε λεπτές κολόνες με είσοδο,
// πόρτα και στέγαστρο, συνεχείς εξώστες με πάχος, ακμή σταγόνας και λεπτό
// κάγκελο, κάσες στις μπαλκονόπορτες, τυλιγμένες και ανοιχτές τέντες, λίγες
// γλάστρες, ρετιρέ σε εσοχή με πέργκολα, κλιμακοστάσιο, ηλιακός και κεραία.
// Γωνιακά κτίρια με τσαφρά, πεζοδρόμιο με κράσπεδο και νεραντζιές. Βάση από
// σημύδα πάνω σε γραφείο, φύλλα σχεδίων γύρω της, ρηχό βάθος πεδίου.
//
// ΓΙΑΤΙ ΕΚΤΟΣ ΣΥΝΔΕΣΗΣ. Το three.js είναι devDependency και ΔΕΝ φτάνει ποτέ
// στον περιηγητή του επισκέπτη. Βγαίνουν μόνο εικόνες, φωτεινή και σκούρα,
// με διαφανές γραφείο ώστε να κάθονται πάνω σε κάθε φόντο της σελίδας.
//
// ΙΧΝΗΛΑΤΗΣΗ ΔΙΑΔΡΟΜΩΝ (προεπιλογή). Το three-gpu-pathtracer τρέχει σε
// Chromium χωρίς οθόνη (WebGL2 σε CPU μέσω SwiftShader): στούντιο με μεγάλο
// softbox πάνω αριστερά, λευκό θόλο, κάρτα ανάκλασης δεξιά και ματ δάπεδο,
// 3 αναπηδήσεις φωτός, ήπιο βάθος πεδίου εστιασμένο στο ακίνητο, έπειτα ήπια
// αποθορυβοποίηση. Ο γύψος έχει ελαφριά διαφορά λευκού ανά κτίριο, η σανίδα
// είναι σημύδα, κάθε ακμή έχει λοξοτομή ~1 χλστ. της μακέτας. Χρόνος σε 4
// πυρήνες: ~10 δευτ. ανά δείγμα για τον υπολογιστή, ~6 για το κινητό.
//
// ΜΙΑ ΣΚΗΝΗ, ΤΕΣΣΕΡΙΣ ΛΗΨΕΙΣ. Με το ίδιο φως και το ίδιο γραφείο βγαίνουν και
// οι εικόνες της υπόλοιπης σελίδας, ώστε να μοιάζουν όλες από την ίδια
// φωτογράφιση: «hero» η μακέτα του τετραγώνου, «model» το ακίνητο μόνο του
// στη δική του βάση (βήματα 2 και 3 του «Πώς δουλεύει»), «e9» ένα έντυπο
// πάνω στη βάση (βήμα 1), «desk» το γραφείο με ένα φύλλο σχεδίου, κάτω από τα
// τηλέφωνα των ενοτήτων.
//
// Η εικόνα δεν έχει αριθμούς ούτε κείμενο. Ό,τι γράφεται είναι HTML της σελίδας.
//
//   SAMPLES=160 node scripts/render-hero-model.mjs  (όλες οι λήψεις)
//   SCENES=model,e9 SAMPLES=64 node scripts/render-hero-model.mjs  (μόνο αυτές)
//   ONLY=model SAMPLES=8 PNG_DIR=/tmp/x node scripts/render-hero-model.mjs  (δοκιμή σε PNG)
// ═══════════════════════════════════════════════════════════════════════════
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { chromePath } from './lib/chrome.mjs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const sharp = require('sharp')

const SAMPLES = Number(process.env.SAMPLES || 160)
const NM = new URL('../node_modules/', import.meta.url)
// Το γραφείο γίνεται το χρώμα του hero στο ύψος της εικόνας (ανάμεσα σε
// --mkt-bg-surface και --mkt-bg-base στο app/globals.css), με τις σκιές του:
// η άκρη της φωτογραφίας λιώνει μέσα στη σελίδα.
const BG = { light: [247, 248, 251], dark: [11, 16, 26] }
// Μία λήψη, σαν φωτογραφία προϊόντος: το ακίνητο είναι το θέμα (~60 % του
// ύψους), οι γείτονες χαμηλότερο πλαίσιο, κομμένοι από το κάδρο. Το κινητό
// παίρνει την ίδια εικόνα σε μικρότερο μέγεθος (ίδια αναλογία 8:7).
// «look»: σημείο στόχευσης (ή «hero»/«model» γύρω από το ακίνητο), «bokeh»:
// διάμετρος διαφράγματος σε χιλιοστά της κλίμακας της σκηνής (βάθος πεδίου).
const VIEWS = {
  hero: { W: 1280, H: 1120, dist: 84, el: 20, az: -28, look: 'hero', bokeh: 1600, out: 'maketa' },
  model: { W: 800, H: 600, dist: 68, el: 28, az: -34, look: 'model', bokeh: 700, out: 'vig-model' },
  e9: { W: 800, H: 600, dist: 108, el: 50, az: -22, look: [300, 0, 2], bokeh: 900, out: 'vig-e9' },
  desk: { W: 1120, H: 1080, dist: 150, el: 64, az: -18, look: [-300, -4, 10], bokeh: 2500, out: 'desk' },
}
const RENDER = (process.env.ONLY || process.env.SCENES || Object.keys(VIEWS).join(',')).split(',')

const page = `<!doctype html><html><body style="margin:0;background:#000">
<script type="importmap">{"imports":{
  "three":"http://r.local/three/build/three.module.js",
  "three/addons/":"http://r.local/three/examples/jsm/",
  "three/examples/jsm/":"http://r.local/three/examples/jsm/",
  "three-mesh-bvh":"http://r.local/three-mesh-bvh/build/index.module.js",
  "three-gpu-pathtracer":"http://r.local/three-gpu-pathtracer/build/index.module.js"}}</script>
<script type="module">
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { WebGLPathTracer, PhysicalCamera, GradientEquirectTexture, DenoiseMaterial } from 'three-gpu-pathtracer'
const N = ${SAMPLES}, VIEWS = ${JSON.stringify(VIEWS)}, BG = ${JSON.stringify(BG)}, RENDER = ${JSON.stringify(RENDER)}
let seed = 20261208
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }

// ── ΣΥΛΛΟΓΗ ΓΕΩΜΕΤΡΙΑΣ ΑΝΑ ΥΛΙΚΟ ───────────────────────────────────────
// Κάθε κομμάτι ανήκει σε ένα σύνολο (tag) και έχει ένα υλικό (into). Κάθε
// λήψη δείχνει μόνο τα σύνολά της.
const parts = {}
let into = 'plaster', tint = 1, tag = 'block'
// Κάθε κτίριο έχει λίγο διαφορετικό λευκό (χρώμα κορυφών), όπως τα κομμάτια
// γύψου που χυτεύτηκαν σε διαφορετική μέρα.
const add = (g) => {
  g = g.index ? g.toNonIndexed() : g
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k)
  const n = g.attributes.position.count
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(tint), 3))
  const key = tag + '|' + into
  if (!parts[key]) parts[key] = []
  parts[key].push(g)
}
// Στη μακέτα 1:200 κάθε ακμή έχει λοξοτομή ~1 χλστ., δηλαδή ~0,2 μ. εδώ. Στα
// λεπτά στοιχεία μικραίνει, ώστε να μη στρογγυλεύει όλο το κομμάτι.
const box = (x0, y0, z0, x1, y1, z1) => {
  const a = Math.abs(x1 - x0), b = Math.abs(y1 - y0), c = Math.abs(z1 - z0)
  const r = Math.min(.12, Math.min(a, b, c) * .3)
  const g = r > .004 ? new RoundedBoxGeometry(a, b, c, 1, r) : new THREE.BoxGeometry(a, b, c)
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(g)
}
// Πρίσμα από πολύγωνο κάτοψης [x, z], από ύψος y0 με ύψος h.
const prism = (pts, y0, h) => {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); add(g)
}

// ── ΜΙΑ ΠΟΛΥΚΑΤΟΙΚΙΑ ──────────────────────────────────────────────────
// x0..x0+w η πρόσοψη, z0..z0+d το βάθος, πρόσοψη στο z0+d (face +1) ή στο z0 (−1).
// cham: τσαφρά στη γωνία πρόσοψης 'L' ή 'R'. rail: κάγκελο αντί για στηθαίο.
const FL = 3.0, GF = 3.4, BAL = 1.4, KH = .18
const building = ({ x0, z0, w, d, f, face, cham, rail, awn = [], heater = true, isTarget, antenna }) => {
  into = isTarget ? 'target' : 'plaster'; tag = isTarget ? 'target' : 'block'
  tint = isTarget ? 1 : 1 - rnd() * .035
  const s = face
  const zF = s > 0 ? z0 + d : z0                 // γραμμή δρόμου
  const zB = s > 0 ? z0 : z0 + d                 // πίσω όψη
  const out = (dz) => zF - s * dz                 // απόσταση προς τα μέσα από τη γραμμή δρόμου
  const typ = f - 2                               // τυπικοί όροφοι (χωρίς πιλοτή και ρετιρέ)
  const topY = GF + typ * FL
  const C = 3.2                                   // μέγεθος τσαφρά
  const plan = (inset) => {                       // κάτοψη με τσαφρά, εσοχή inset από τον δρόμο (και από την πλάγια όψη της γωνίας)
    const zA = out(inset)
    const xl = x0 + (cham === 'L' ? inset : 0), xr = x0 + w - (cham === 'R' ? inset : 0)
    const pts = [[xl, zB], [xr, zB], [xr, zA], [xl, zA]]
    if (cham === 'R') pts.splice(2, 1, [xr, out(C)], [x0 + w - C, zA])
    if (cham === 'L') pts.splice(pts.length - 1, 1, [x0 + C, zA], [xl, out(C)])
    return s > 0 ? pts : pts.reverse()
  }
  const lo = (a, b) => Math.min(a, b), hi = (a, b) => Math.max(a, b)
  // πιλοτή: πυρήνας εισόδου πίσω, κολόνες στη γραμμή του κτιρίου, στέγαστρο
  const coreW = Math.min(6, w * .4), cx = x0 + w / 2
  box(cx - coreW / 2, KH, lo(zB + s, out(5.5)), cx + coreW / 2, GF, hi(zB + s, out(5.5)))
  box(cx - 1.6, 2.75, lo(out(5.5), out(4.2)), cx + 1.6, 2.9, hi(out(5.5), out(4.2)))
  if (isTarget) {                                                                   // πόρτα εισόδου: κάσα, φύλλο με τζάμι, σκαλί
    const zf = out(5.5), zo = (dz) => [zf, zf + s * dz].sort((a, b) => a - b)
    box(cx - 1.0, KH, zo(.12)[0], cx - .88, KH + 2.5, zo(.12)[1])
    box(cx + .88, KH, zo(.12)[0], cx + 1.0, KH + 2.5, zo(.12)[1])
    box(cx - 1.0, KH + 2.38, zo(.12)[0], cx + 1.0, KH + 2.5, zo(.12)[1])
    box(cx - .04, KH, zo(.08)[0], cx + .04, KH + 2.38, zo(.08)[1])
    box(cx - .88, KH + 1.0, zo(.06)[0], cx + .88, KH + 1.06, zo(.06)[1])
    box(cx - 1.3, KH, zo(.9)[0], cx + 1.3, KH + .15, zo(.9)[1])
  }
  const cols = Math.max(3, Math.round(w / 4.5))
  for (let i = 0; i <= cols; i++) {
    const x = x0 + .35 + (w - .7) * i / cols
    box(x - .2, KH, out(BAL + .15) - .2, x + .2, GF, out(BAL + .15) + .2)
    box(x - .2, KH, zB + s * .3 - .2, x + .2, GF, zB + s * .3 + .2)
  }
  // κορμός πίσω από τους εξώστες
  prism(plan(BAL + .15), GF, typ * FL)
  // ρυθμός ανοιγμάτων: μπαλκονόπορτα 2,4 μ., παράθυρο 1,3 μ., πεσσός 0,9 μ.
  const e0 = x0 + (cham === 'L' ? C : 0), e1 = x0 + w - (cham === 'R' ? C : 0)
  const bays = []
  { let x = e0 + .6, i = 0; while (true) { const door = i % 2 === 0, bw = door ? 2.4 : 1.3; if (x + bw > e1 - .6) break; bays.push([x, bw, door]); x += bw + .9; i++ } }
  const fz = [out(BAL + .15), out(BAL)].sort((a, b) => a - b)
  const pz = [zF - s * .1, zF].sort((a, b) => a - b)
  for (let k = 0; k <= typ; k++) {
    const y = GF + k * FL
    prism(plan(0), y - .18, .18)                                                     // πλάκα εξώστη, 18 εκ.
    box(e0, y - .23, lo(zF, zF - s * .05), e1, y - .18, hi(zF, zF - s * .05))         // ακμή σταγόνας
    if (k === typ) break
    if (rail) {
      box(e0, y + .96, pz[0] - .02, e1, y + 1.02, pz[1] + .02)                        // κουπαστή
      box(e0, y + .45, pz[0] + .02, e1, y + .49, pz[1] - .02)
      for (let x = e0 + .25; x < e1; x += 1.8) box(x, y, pz[0] + .02, x + .05, y + .96, pz[1] - .02)
    } else {
      box(e0, y, pz[0], e1, y + .9, pz[1])                                            // συμπαγές στηθαίο
      box(e0 - .02, y + .9, pz[0] - .03, e1 + .02, y + .95, pz[1] + .03)             // καπάκι
    }
    if (cham) {                                                                       // στηθαίο της πλάγιας όψης της γωνίας
      const sx = cham === 'L' ? [x0, x0 + .1] : [x0 + w - .1, x0 + w]
      const sz = [zB + s * .3, out(C)].sort((a, b) => a - b)
      box(sx[0], y, sz[0], sx[1], y + .9, sz[1]); box(sx[0] - .03, y + .9, sz[0], sx[1] + .03, y + .95, sz[1])
    }
    box(e0, y + 2.4, fz[0], e1, y + FL - .18, fz[1])                                  // πρέκι
    let last = e0
    for (const [bx, bw, door] of bays) {
      if (bx > last) box(last, y, fz[0], bx, y + 2.4, fz[1])                          // πεσσός
      if (!door) box(bx, y, fz[0], bx + bw, y + 1.0, fz[1])                          // ποδιά παραθύρου
      else box(bx + bw / 2 - .03, y, fz[0] + .04, bx + bw / 2 + .03, y + 2.4, fz[1] - .04)   // μπινί
      if (isTarget) {                                                                 // κάσες συρόμενων και παραθύρων
        const y0 = door ? y : y + 1.0
        box(bx, y0, fz[0] + .03, bx + .07, y + 2.4, fz[1] - .03); box(bx + bw - .07, y0, fz[0] + .03, bx + bw, y + 2.4, fz[1] - .03)
        box(bx, y + 2.33, fz[0] + .03, bx + bw, y + 2.4, fz[1] - .03)
        if (!door) box(bx + bw / 2 - .025, y0, fz[0] + .05, bx + bw / 2 + .025, y + 2.4, fz[1] - .05)
        if (door && !awn.includes(k)) {                                               // τυλιγμένη τέντα κάτω από το πρέκι
          const r = new THREE.CylinderGeometry(.11, .11, bw + .2, 14); r.rotateZ(Math.PI / 2); r.translate(bx + bw / 2, y + 2.27, out(BAL) + s * .14); add(r)
        }
      }
      last = bx + bw
    }
    if (isTarget) {                                                                   // γλάστρες: κύλινδρος και σφαίρα
      for (const [bx, bw] of bays) {
        if (rnd() < .7) continue
        const px = bx + .3 + rnd() * (bw - .6), pz2 = out(.45)
        const pot = new THREE.CylinderGeometry(.17, .13, .42, 18); pot.translate(px, y + .21, pz2); add(pot)
        const stem = new THREE.CylinderGeometry(.03, .03, .3, 8); stem.translate(px, y + .57, pz2); add(stem)
        const leaf = new THREE.SphereGeometry(.22, 20, 14); leaf.translate(px, y + .82, pz2); add(leaf)
      }
    }
    box(last, y, fz[0], e1, y + 2.4, fz[1])
    if (awn.includes(k)) {                                                            // τέντα
      const [bx, bw] = bays.find(b => b[2]) || bays[0]
      const g = new THREE.BoxGeometry(bw + .3, .035, 1.3); g.rotateX(s * .5)
      g.translate(bx + bw / 2, y + 2.32, out(BAL + .15) + s * .58); add(g)
    }
  }
  // ρετιρέ σε εσοχή 2,8 μ., στηθαίο ταράτσας με καπάκι
  const rx0 = x0 + 1.2, rx1 = x0 + w - 1.2
  const rz = [out(BAL + 3.4), zB + s * 3.0].sort((a, b) => a - b)
  box(rx0, topY, rz[0], rx1, topY + FL - .2, rz[1])
  box(rx0 - .06, topY + FL - .2, rz[0] - .06, rx1 + .06, topY + FL - .04, rz[1] + .06)
  if (isTarget) {                                                                   // πέργκολα στη βεράντα του ρετιρέ
    const zr = s > 0 ? rz[1] : rz[0], zp = out(BAL + .5), ph = topY + 2.55
    const zz = [zr, zp].sort((a, b) => a - b)
    for (let x = rx0 + .2; x <= rx1 - .1; x += (rx1 - rx0 - .4) / 3) box(x - .09, topY, zp - .09, x + .09, ph, zp + .09)
    box(rx0, ph, zp - .1, rx1, ph + .22, zp + .1)
    for (let x = rx0 + .1; x < rx1; x += .75) box(x - .05, ph + .22, zz[0], x + .05, ph + .34, zz[1])
  }
  box(e0, topY, pz[0], e1, topY + .95, pz[1]); box(e0 - .02, topY + .95, pz[0] - .03, e1 + .02, topY + 1.0, pz[1] + .03)
  box(x0, topY, lo(zB, zB + s * .12), x0 + w, topY + .6, hi(zB, zB + s * .12))
  // δώμα: κλιμακοστάσιο, ηλιακός, ίσως κεραία
  const ry = topY + FL - .04
  box(cx - 1.3, ry, rz[0] + .6, cx + 1.3, ry + 2.3, rz[0] + 3.3)
  if (heater) {
    const hx = rx1 - 3, hz = (rz[0] + rz[1]) / 2
    const pnl = new THREE.BoxGeometry(2.0, .06, 1.1); pnl.rotateX(-.6); pnl.translate(hx, ry + .7, hz); add(pnl)
    const cyl = new THREE.CylinderGeometry(.3, .3, 1.9, 20); cyl.rotateZ(Math.PI / 2); cyl.translate(hx, ry + 1.35, hz - .55); add(cyl)
    box(hx - .95, ry, hz - .7, hx - .85, ry + 1.2, hz - .6); box(hx + .85, ry, hz - .7, hx + .95, ry + 1.2, hz - .6)
  }
  if (antenna ?? rnd() > .5) { box(rx0 + 1.5, ry, rz[1] - 1.2, rx0 + 1.56, ry + 2.6, rz[1] - 1.14); box(rx0 + .9, ry + 2.2, rz[1] - 1.19, rx0 + 2.2, ry + 2.24, rz[1] - 1.15) }
}

// ── ΤΟ ΤΕΤΡΑΓΩΝΟ ───────────────────────────────────────────────────────
const BX = -36, BZ = -19, BW = 69, BD = 38
// Ανάμεσα στη γωνιακή και στο ακίνητο, ένα άδειο οικόπεδο με μάντρα: εκεί
// φαίνεται στο έδαφος η πλάγια πλευρά του οικοπέδου και οι γωνίες Κ1 και Κ4.
const front = [
  { w: 14, f: 3, d: 15, cham: 'L', rail: false, heater: false },
  { w: 11, plot: true },
  { w: 15, f: 7, d: 15, rail: true, awn: [1, 3], isTarget: true, antenna: true },
  { w: 16, f: 5, d: 14, rail: false, heater: false },
  { w: 13, f: 4, d: 15, cham: 'R', rail: false, heater: false },
]
const back = [
  { w: 18, f: 4, d: 13, cham: 'R', rail: false }, { w: 17, f: 4, d: 13, rail: false },
  { w: 16, f: 5, d: 13, rail: false }, { w: 18, f: 5, d: 13, cham: 'L', rail: false },
]
const target = {}
// ένας αρμός 20 εκ. ανάμεσα σε γειτονικά κτίρια, όπως στις μακέτες: ξεχωρίζει το καθένα
{ let x = BX; for (const b of front) {
  if (b.plot) { into = 'plaster'; tint = .975; box(x + .3, KH, BZ + BD - .25, x + b.w - .3, KH + 1.0, BZ + BD); x += b.w; continue }   // άδειο οικόπεδο με μάντρα
  const o = { ...b, x0: x, w: b.w - .2, z0: BZ + BD - b.d, face: +1 }; building(o); if (b.isTarget) Object.assign(target, o); x += b.w
} }
{ let x = BX; for (const b of back) { building({ ...b, x0: x, w: b.w - .2, z0: BZ, face: -1, heater: false }); x += b.w } }
into = 'plaster'; tint = .985; tag = 'block'
// πεζοδρόμιο 2,4 μ. με κράσπεδο 18 εκ. και νεραντζιές
const PW = 2.4
box(BX - PW, 0, BZ - PW, BX + BW + PW, KH, BZ + BD + PW)
for (let x = BX + 4.5; x < BX + BW; x += 9) {
  for (const z of [BZ + BD + PW - 1.0, BZ - PW + 1.0]) {
    if (z > 0 && x > target.x0 - 3 && x < target.x0 + target.w + 1.5) continue   // μπροστά στο ακίνητο ελεύθερο
    const t = new THREE.CylinderGeometry(.1, .13, 2.2, 10); t.translate(x, KH + 1.1, z); add(t)
    const c = new THREE.SphereGeometry(1.15, 28, 18); c.translate(x, KH + 3.05, z); add(c)
  }
}
// Βάση από σημύδα 2 εκ. (4 μ. στην κλίμακα) με λευκή επιφάνεια, πάνω σε
// γραφείο. Γύρω και κάτω από τη βάση, φύλλα σχεδίων: χαρτί μιλιμετρέ με
// κάτοψη, θολά από το βάθος πεδίου, μόνο υπαινιγμός.
const SB = { x0: BX - 7, x1: BX + BW + 7, z0: BZ - 7, z1: BZ + BD + 7 }, BT = 4
into = 'board'; tint = 1
{
  const sh = new THREE.Shape(); const { x0, x1, z0, z1 } = SB
  sh.moveTo(x0, -z0); sh.lineTo(x1, -z0); sh.lineTo(x1, -z1); sh.lineTo(x0, -z1); sh.lineTo(x0, -z0)
  const g = new THREE.ExtrudeGeometry(sh, { depth: BT - .8, bevelEnabled: true, bevelThickness: .4, bevelSize: .4, bevelSegments: 2 })
  g.rotateX(-Math.PI / 2); g.translate(0, -BT + .4, 0); add(g)
}
into = 'plaster'; tint = .955
box(SB.x0 + .1, -.02, SB.z0 + .1, SB.x1 - .1, .01, SB.z1 - .1)
into = 'paper'; tint = 1
for (const [cx, cz, rot, wd] of [[-95, -60, .18, 170], [70, 40, -.12, 150], [-30, 95, .06, 130]]) {
  const g = new THREE.PlaneGeometry(wd, wd / 1.414); g.rotateX(-Math.PI / 2); g.rotateY(rot)
  g.translate(cx, -BT + .03 + (cx > 0 ? .03 : 0), cz); add(g)
}
tag = 'desk'; into = 'bg'
{ const g = new THREE.PlaneGeometry(5000, 5000); g.rotateX(-Math.PI / 2); g.translate(0, -BT, 0); add(g) }
const slab = (x0, x1, z0, z1, h) => {                    // βάση σημύδας με λευκή επιφάνεια
  into = 'board'; tint = 1
  const sh = new THREE.Shape(); sh.moveTo(x0, -z0); sh.lineTo(x1, -z0); sh.lineTo(x1, -z1); sh.lineTo(x0, -z1); sh.lineTo(x0, -z0)
  const g = new THREE.ExtrudeGeometry(sh, { depth: h - .8, bevelEnabled: true, bevelThickness: .4, bevelSize: .4, bevelSegments: 2 })
  g.rotateX(-Math.PI / 2); g.translate(0, -BT + .4, 0); add(g)
  into = 'plaster'; tint = .955; box(x0 + .1, -BT + h - .02, z0 + .1, x1 - .1, -BT + h + .01, z1 - .1)
}
// «model»: το ακίνητο στη δική του βάση, με το πεζοδρόμιο μπροστά του
tag = 'vbase'
{
  const x0 = target.x0 - 6, x1 = target.x0 + target.w + 6, z0 = target.z0 - 5, z1 = BZ + BD + PW + 5
  slab(x0, x1, z0, z1, BT)
  into = 'plaster'; tint = .985
  box(x0 + 1.5, 0, z0 + 1.5, x1 - 1.5, KH, BZ + BD + PW)
  for (const x of [x0 + 3, x1 - 3]) {
    const t = new THREE.CylinderGeometry(.1, .13, 2.2, 10); t.translate(x, KH + 1.1, BZ + BD + PW - 1); add(t)
    const c = new THREE.SphereGeometry(1.15, 28, 18); c.translate(x, KH + 3.05, BZ + BD + PW - 1); add(c)
  }
}
// «e9»: το έντυπο Ε9 πάνω σε μια μικρή βάση, με ένα μολύβι
tag = 'e9'
{
  slab(300 - 34, 300 + 34, -26, 26, 3)
  into = 'form'; tint = 1
  const g = new THREE.PlaneGeometry(29.7, 42); g.rotateX(-Math.PI / 2); g.rotateY(.14); g.translate(296, -BT + 3.05, 1); add(g)
  into = 'paper'
  const h = new THREE.PlaneGeometry(42, 29.7); h.rotateX(-Math.PI / 2); h.rotateY(-.08); h.translate(312, -BT + 3.02, -4); add(h)
  into = 'plaster'; tint = .97
  const pen = new THREE.CylinderGeometry(.45, .45, 19, 6); pen.rotateZ(Math.PI / 2); pen.rotateY(.7); pen.translate(316, -BT + 3.5, 10); add(pen)
  const tip = new THREE.ConeGeometry(.45, 1.6, 6); tip.rotateZ(Math.PI / 2); tip.rotateY(.7); tip.translate(316 - Math.cos(.7) * 10.3, -BT + 3.5, 10 + Math.sin(.7) * 10.3); add(tip)
}
// «desk»: η γωνία ενός φύλλου σχεδίου πάνω στο γραφείο
tag = 'dplate'; into = 'paper'; tint = 1
{ const g = new THREE.PlaneGeometry(150, 106); g.rotateX(-Math.PI / 2); g.rotateY(.12); g.translate(-300 + 58, -BT + .03, 10 + 50); add(g) }

// ── ΦΥΛΛΟ ΣΧΕΔΙΟΥ: μιλιμετρέ και μια κάτοψη, χωρίς κείμενο ─────────────
const paperTex = (() => {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1448
  const x = c.getContext('2d'); x.fillStyle = 'rgb(250,249,245)'; x.fillRect(0, 0, c.width, c.height)
  const per = 8
  for (let i = 0; i * per <= c.width; i++) {
    const p = Math.round(i * per) + .5
    x.strokeStyle = i % 10 === 0 ? 'rgba(120,150,170,.40)' : i % 5 === 0 ? 'rgba(130,160,180,.24)' : 'rgba(140,170,190,.12)'
    x.lineWidth = i % 10 === 0 ? 2 : 1
    x.beginPath(); x.moveTo(p, 0); x.lineTo(p, c.height); x.stroke()
    x.beginPath(); x.moveTo(0, p); x.lineTo(c.width, p); x.stroke()
  }
  x.strokeStyle = 'rgba(40,45,55,.55)'; x.lineWidth = 5
  x.strokeRect(260, 240, 1100, 760)
  x.lineWidth = 3
  for (const [a, b, w, h] of [[260, 240, 420, 360], [680, 240, 330, 360], [1010, 240, 350, 260], [260, 600, 300, 400], [560, 600, 450, 400], [1010, 500, 350, 500]]) x.strokeRect(a, b, w, h)
  x.lineWidth = 2
  for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(1400, 260 + k * 36); x.lineTo(1700, 260 + k * 36); x.stroke() }
  x.strokeRect(1500, 1150, 480, 240); x.beginPath(); x.moveTo(1500, 1230); x.lineTo(1980, 1230); x.stroke()
  x.setLineDash([18, 10]); x.beginPath(); x.moveTo(200, 1100); x.lineTo(1420, 1100); x.stroke()
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t
})()

// ── ΕΝΤΥΠΟ Ε9: πίνακας με κελιά, χωρίς κείμενο ─────────────────────────
const formTex = (() => {
  const c = document.createElement('canvas'); c.width = 1448; c.height = 2048
  const x = c.getContext('2d'); x.fillStyle = 'rgb(251,251,248)'; x.fillRect(0, 0, c.width, c.height)
  x.fillStyle = 'rgba(60,80,110,.10)'; x.fillRect(90, 110, 1268, 150)
  x.strokeStyle = 'rgba(50,65,90,.55)'; x.lineWidth = 3; x.strokeRect(90, 110, 1268, 150)
  x.fillStyle = 'rgba(40,50,70,.45)'; for (const [a, w] of [[130, 420], [130, 260]]) x.fillRect(a, w === 420 ? 150 : 200, w, 18)
  for (let r = 0; r < 26; r++) {
    const y = 330 + r * 62
    x.strokeStyle = 'rgba(50,65,90,.35)'; x.lineWidth = r % 5 === 0 ? 3 : 1.5
    x.beginPath(); x.moveTo(90, y); x.lineTo(1358, y); x.stroke()
    if (r < 25) { x.fillStyle = 'rgba(40,50,70,.28)'; x.fillRect(110, y + 22, 120 + (r * 37) % 160, 14) }
  }
  for (const cx of [90, 300, 640, 820, 1000, 1180, 1358]) { x.beginPath(); x.moveTo(cx, 330); x.lineTo(cx, 330 + 25 * 62); x.stroke() }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t
})()

const scene = new THREE.Scene()
const white = new THREE.MeshBasicMaterial({ color: 0xffffff })
const meshes = {}
for (const [k, list] of Object.entries(parts)) {
  const [tg, mt] = k.split('|')
  const m = new THREE.Mesh(mergeGeometries(list), white); m.userData = { tag: tg, mat: mt }; scene.add(m); meshes[k] = m
}
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
renderer.setPixelRatio(1)
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping
document.body.appendChild(renderer.domElement)
const gl = renderer.getContext()

// ── ΙΧΝΗΛΑΤΗΣΗ ΔΙΑΔΡΟΜΩΝ (three-gpu-pathtracer) ─────────────────────────
// Στούντιο: μεγάλο softbox πάνω αριστερά, λευκός θόλος από πάνω (ουρανός
// στούντιο), λευκή κάρτα ανάκλασης δεξιά, ματ λευκό δάπεδο (κυκλόραμα) κάτω από
// τη σανίδα. Το φως αναπηδά πραγματικά (5 αναπηδήσεις): οι εσοχές των ανοιγμάτων
// και οι κάτω πλευρές των εξωστών παίρνουν το φως που γυρίζει από τον γύψο.
const C3l = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace)
const std = (o) => new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, vertexColors: true, ...o })
const MAT = {
  plaster: std({ color: C3l(.845, .83, .80) }),
  target: std({ color: C3l(1, .995, .985), roughness: .86 }),
  board: std({ color: C3l(.87, .835, .77), roughness: .7 }),
  paper: std({ map: paperTex, roughness: .95 }),
  form: std({ map: formTex, roughness: .95 }),
  bg: std({ color: C3l(.88, .88, .88), roughness: 1 }),
}
const COV = {}
for (const k of Object.keys(MAT)) COV[k] = new THREE.MeshBasicMaterial({ color: k === 'bg' ? 0xffffff : 0x000000, side: THREE.DoubleSide })
const TILES = Number(${JSON.stringify(process.env.TILES || 2)})
const DENOISE = ${process.env.DENOISE !== '0'}
const yieldUI = () => new Promise(r => setTimeout(r, 0))
async function pathTrace(vk, W, H, cam, look, V) {
  const R = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), B = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2)
  B.y = 0; B.normalize()
  const UP = new THREE.Vector3(0, 1, 0)
  // εστίαση στο σημείο στόχευσης· το γραφείο πίσω θολώνει σαν φωτογραφία
  cam.focusDistance = cam.position.distanceTo(look)
  cam.bokehSize = V.bokeh
  cam.apertureBlades = 0
  const keyDir = new THREE.Vector3().addScaledVector(R, -.55).addScaledVector(UP, .85).addScaledVector(B, .6).normalize()
  const rimDir = new THREE.Vector3().addScaledVector(R, .55).addScaledVector(UP, .45).addScaledVector(B, -.7).normalize()
  const key = new THREE.RectAreaLight(0xfff8f0, 14, 90, 90)
  key.position.copy(look).addScaledVector(keyDir, 190); key.lookAt(look)
  const rim = new THREE.RectAreaLight(0xeef2ff, 4, 60, 20)
  rim.position.copy(look).addScaledVector(rimDir, 170); rim.lookAt(look)
  const cardG = new THREE.PlaneGeometry(120, 50)
  const card = new THREE.Mesh(cardG, std({ color: 0xffffff, vertexColors: false, side: THREE.DoubleSide }))
  card.position.copy(look).addScaledVector(R, 120).addScaledVector(B, -20).addScaledVector(UP, 15); card.lookAt(look)
  const env = new GradientEquirectTexture(256)
  env.topColor.setRGB(1, 1, 1); env.bottomColor.setRGB(.55, .55, .55); env.exponent = 1.6; env.update()
  scene.add(key, rim, card)
  scene.environment = env; scene.background = env; scene.environmentIntensity = .42; scene.backgroundIntensity = .42
  for (const mm of Object.values(meshes)) mm.material = MAT[mm.userData.mat]

  const pt = new WebGLPathTracer(renderer)
  Object.assign(pt, { renderToCanvas: false, rasterizeScene: false, renderDelay: 0, minSamples: 0, fadeDuration: 0, synchronizeRenderSize: true })
  pt.tiles.set(TILES, TILES)
  pt.bounces = Number(${JSON.stringify(process.env.BOUNCES || 3)})
  pt.multipleImportanceSampling = true
  const t0 = performance.now()
  pt.setScene(scene, cam)
  const tb = performance.now()
  const run = async (n, tag) => {
    let lastY = performance.now(), lastLog = lastY
    while (pt.samples < n) {
      pt.renderSample()
      const now = performance.now()
      if (now - lastY > 1500) { gl.finish(); await yieldUI(); lastY = performance.now() }
      if (now - lastLog > 20000) { console.log(vk + ' ' + tag + ' ' + pt.samples.toFixed(1) + '/' + n + ' σε ' + ((now - t0) / 1000).toFixed(0) + 's'); lastLog = now }
    }
    gl.finish()
  }
  await run(N, 'φως')
  const read = (rt) => { const b = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, b); return b }
  let L = read(pt.target)
  const tr2 = performance.now()
  // Δύο περάσματα αποθορυβοποίησης: ήπιο για όλη την εικόνα, πιο δυνατό για τις
  // μεγάλες λείες επιφάνειες του ακινήτου, όπου ο κόκκος φαίνεται περισσότερο.
  let Ls = L
  if (DENOISE) {
    const dn = (sigma, threshold) => {
      const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType })
      const q = new FullScreenQuad(new DenoiseMaterial({ map: pt.target.texture, sigma, kSigma: 1.5, threshold }))
      renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(null)
      const b = read(rt); rt.dispose(); return b
    }
    L = dn(1.5, .015); Ls = dn(3, .03)
  }
  // κάλυψη φόντου: πέρασμα ράστερ με λευκό δάπεδο και όλα τα άλλα μαύρα, με
  // την ίδια υπερδειγματοληψία. Το βάθος πεδίου είναι τόσο ήπιο που η άκρη
  // της σανίδας μένει μέσα σε ένα εικονοστοιχείο.
  scene.remove(key, rim, card); scene.environment = null; scene.background = null
  pt.dispose()
  for (const mm of Object.values(meshes)) mm.material = COV[mm.userData.mat]
  renderer.setRenderTarget(null); renderer.setSize(W, H)
  const NC = 32, px = new Uint8Array(W * H * 4), cv = new Float32Array(W * H * 4)
  for (let n = 0; n < NC; n++) {
    cam.setViewOffset(W, H, rnd() - .5, rnd() - .5, W, H); renderer.render(scene, cam)
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px)
    for (let i = 0; i < px.length; i += 4) cv[i] += px[i] / 255 / NC
  }
  // μάσκα του ακινήτου, με τον ίδιο τρόπο
  for (const mm of Object.values(meshes)) mm.material = mm.userData.mat === 'target' ? COV.bg : COV.plaster
  const tm = new Float32Array(W * H)
  for (let n = 0; n < 16; n++) {
    cam.setViewOffset(W, H, rnd() - .5, rnd() - .5, W, H); renderer.render(scene, cam)
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px)
    for (let i = 0; i < px.length; i += 4) tm[i >> 2] += px[i] / 255 / 16
  }
  cam.clearViewOffset()
  for (let i = 0; i < W * H; i++) { const a = tm[i]; if (a > 0) for (let k = 0; k < 3; k++) L[i * 4 + k] = L[i * 4 + k] * (1 - a) + Ls[i * 4 + k] * a }
  const tc2 = performance.now()
  env.dispose(); cardG.dispose()
  console.log(vk + ': BVH ' + ((tb - t0) / 1000).toFixed(1) + 's, ' + N + ' δείγματα σε ' + ((tr2 - tb) / 1000).toFixed(0) + 's, κάλυψη ' + ((tc2 - tr2) / 1000).toFixed(0) + 's')
  const timing = { bvh: (tb - t0) / 1000, light: (tr2 - tb) / 1000, cov: (tc2 - tr2) / 1000 }

  // σύνθεση: έκθεση από το φωτεινό 97ο εκατοστημόριο του αντικειμένου, φόντο
  // = χρώμα σελίδας επί τον λόγο σκιάς του δαπέδου
  const lum = (a, i) => .2126 * a[i] + .7152 * a[i + 1] + .0722 * a[i + 2]
  const objL = [], bgL = []
  for (let i = 0; i < W * H * 4; i += 4 * 7) { const f = Math.min(1, cv[i]); (f < .02 ? objL : f > .98 ? bgL : []).push(lum(L, i)) }
  const pct = (a, p) => { a.sort((x, y) => x - y); return a[Math.min(a.length - 1, a.length * p | 0)] }
  const allL = []; for (let i = 0; i < W * H * 4; i += 4 * 11) allL.push(lum(L, i))
  const E = 1.1 / pct(objL.length > 200 ? objL : allL, .97)
  // Το δάπεδο σκουραίνει όσο απομακρύνεται από το softbox. Ταιριάζουμε επίπεδο
  // a + b·x + c·y στη φωτεινότητα του ελεύθερου δαπέδου (πετώντας κάθε φορά ό,τι
  // είναι κάτω από 97 %, δηλαδή τις σκιές): ο λόγος προς αυτό είναι μόνο σκιά,
  // και το φόντο γίνεται ακριβώς το χρώμα της σελίδας εκεί που δεν πέφτει σκιά.
  let pl = [pct(bgL, .9), 0, 0]
  for (let it = 0; it < 4; it++) {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], r = [0, 0, 0]
    for (let yy = 0; yy < H; yy += 3) for (let xx = 0; xx < W; xx += 3) {
      const i = (yy * W + xx) * 4
      if (cv[i] < .995) continue
      const u = xx / W, v = yy / H, l = lum(L, i)
      const pf = pl[0] + pl[1] * u + pl[2] * v
      if (it && (l < .97 * pf || l > 1.12 * pf)) continue
      const f = [1, u, v]
      for (let p = 0; p < 3; p++) { r[p] += f[p] * l; for (let q = 0; q < 3; q++) A[p][q] += f[p] * f[q] }
    }
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
    const D = det(A); if (!D) break
    pl = [0, 1, 2].map(c => det(A.map((row, k) => row.map((x, j) => j === c ? r[k] : x))) / D)
  }
  const fit = (i) => { const px = (i / 4) % W, py = (i / 4 / W) | 0; return Math.max(1e-4, pl[0] + pl[1] * px / W + pl[2] * py / H) }
  const toS = (x) => { x = Math.max(0, x); x = x / (1 + x * .12); return Math.min(255, Math.round((x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055) * 255)) }
  const res = { timing }
  if (!bgL.length) bgL.push(1)
  // Το γραφείο γίνεται το χρώμα της σελίδας επί τη σκιά του (τα φύλλα σχεδίων
  // μένουν αχνό ίχνος). Στο σκούρο θέμα η μακέτα παίρνει λιγότερο, ψυχρότερο φως.
  const lin = (c) => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4) }
  const enc = (x) => { x = Math.min(1, Math.max(0, x)); return Math.round((x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055) * 255) }
  // ΔΙΑΦΑΝΕΣ ΓΡΑΦΕΙΟ. Η μακέτα και η βάση της είναι αδιαφανείς. Το γραφείο
  // γίνεται διαφάνεια: η σκιά του είναι μελάνι με αδιαφάνεια ανάλογη της
  // σκιάς, τα φύλλα σχεδίων λευκό με λίγη αδιαφάνεια. Έτσι η εικόνα κάθεται
  // πάνω στη διαβάθμιση του hero χωρίς καμία ραφή, σε φωτεινό και σκούρο.
  // Στο σκούρο το ακίνητο παίρνει ένα θερμό, αχνό κύριο φως και οι γείτονες
  // μένουν πιο ψυχροί και σκοτεινοί, ώστε να διαβάζεται πρώτο.
  for (const name of ['light', 'dark']) {
    const c = document.createElement('canvas'); c.width = W; c.height = H
    const x = c.getContext('2d'); const img = x.createImageData(W, H)
    const ink = name === 'light' ? [70, 64, 58] : [0, 0, 0], lift = name === 'light' ? [255, 255, 255] : [150, 165, 190]
    const tT = name === 'light' ? [1, 1, 1] : [.46, .43, .40], tN = name === 'light' ? [1, 1, 1] : [.25, .27, .33]
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const i = ((H - 1 - yy) * W + xx) * 4, o = (yy * W + xx) * 4
      const f = Math.min(1, Math.max(0, cv[i])), a = tm[i >> 2]
      const sr = vk === 'desk' ? 1 : lum(L, i) / fit(i)
      const dark = Math.min(1, Math.max(0, 1 - sr)), light = Math.min(1, Math.max(0, sr - 1))
      const aB = name === 'light' ? Math.min(.85, dark * .9) + light * .7 : Math.min(.9, dark * 1.1) + light * .25
      const cB = dark >= light ? ink : lift
      const A = (1 - f) + f * aB
      for (let k = 0; k < 3; k++) {
        const objv = toS(L[i + k] * E * (tT[k] * a + tN[k] * (1 - a)))
        img.data[o + k] = A > 0 ? Math.round((objv * (1 - f) + cB[k] * aB * f) / A) : 0
      }
      img.data[o + 3] = Math.round(Math.min(1, A) * 255)
    }
    x.putImageData(img, 0, 0)
    res[name] = c.toDataURL('image/png')
  }
  return res
}

const out = {}
const tc = new THREE.Vector3(target.x0 + target.w / 2, 0, target.z0 + target.d / 2)
const SCN = { hero: ['block', 'target', 'desk'], model: ['target', 'vbase', 'desk'], e9: ['e9', 'desk'], desk: ['dplate', 'desk'] }
for (const [vk, V] of Object.entries(VIEWS)) {
  const { W, H } = V
  for (const mm of Object.values(meshes)) mm.visible = SCN[vk].includes(mm.userData.tag)
  renderer.setSize(W, H)
  // Φακός 50 χλστ. σε κάδρο 35 χλστ. (κάθετη γωνία 27°). Στο hero χαμηλά, ~20°
  // πάνω από τον ορίζοντα, όπως φωτογραφίζεται μια μακέτα πάνω σε γραφείο.
  const fov = 27, D2R = Math.PI / 180
  const cam = new PhysicalCamera(fov, W / H, 1, 3000)
  const el = V.el * D2R, az = V.az * D2R
  const look = V.look === 'hero' ? new THREE.Vector3(tc.x + 4, 11, tc.z + 3)
    : V.look === 'model' ? new THREE.Vector3(tc.x, 9, tc.z + 4) : new THREE.Vector3(...V.look)
  cam.position.set(look.x + Math.sin(az) * Math.cos(el) * V.dist, look.y + Math.sin(el) * V.dist, look.z + Math.cos(az) * Math.cos(el) * V.dist)
  cam.lookAt(look); cam.updateMatrixWorld()
  out[vk] = { W, H }
  if (!RENDER.includes(vk)) continue
  Object.assign(out[vk], await pathTrace(vk, W, H, cam, look, V))
}
window.__done = out
</script></body></html>`

const browser = await chromium.launch({ executablePath: process.env.CHROME || chromePath(), args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await browser.newPage({ viewport: { width: 1280, height: 1120 } })
await p.route('http://r.local/**', r => {
  const rel = new URL(r.request().url()).pathname.slice(1)
  r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(new URL(rel, NM), 'utf8'), headers: { 'access-control-allow-origin': '*' } })
})
p.on('pageerror', e => console.error('σφάλμα σελίδας:', e.message))
p.on('console', m => { if (m.type() === 'log' || m.type() === 'error') console.log('  ' + m.text()) })
await p.route('http://page.local/', r => r.fulfill({ status: 200, contentType: 'text/html', body: page }))
const t0 = Date.now()
await p.goto('http://page.local/', { waitUntil: 'commit' })
await p.waitForFunction(() => window.__done, null, { timeout: 8 * 3600 * 1000, polling: 5000 })
const res = await p.evaluate(() => window.__done)
await browser.close()
console.log(`απόδοση σε ${((Date.now() - t0) / 1000).toFixed(0)}s, ${SAMPLES} δείγματα ανά εικονοστοιχείο`)
for (const vk of Object.keys(VIEWS)) if (res[vk]?.timing) console.log(vk, JSON.stringify(res[vk].timing))

// δοκιμή μίας λήψης: μόνο PNG σε φάκελο της επιλογής σου, τίποτα στο αποθετήριο
if (process.env.ONLY) {
  const dir = process.env.PNG_DIR || '.'
  mkdirSync(dir, { recursive: true })
  for (const theme of ['light', 'dark']) writeFileSync(`${dir}/${process.env.ONLY}-${theme}.png`, Buffer.from(res[process.env.ONLY][theme].split(',')[1], 'base64'))
  process.exit(0)
}
mkdirSync('public/home', { recursive: true })
for (const [vk, V] of Object.entries(VIEWS)) {
  if (!res[vk].light) continue
  for (const theme of ['light', 'dark']) {
    const src = Buffer.from(res[vk][theme].split(',')[1], 'base64')
    if (process.env.PNG_DIR) { mkdirSync(process.env.PNG_DIR, { recursive: true }); writeFileSync(`${process.env.PNG_DIR}/${vk}-${theme}.png`, src) }
    // το hero και στο κινητό: ίδια λήψη, 720 και 360 πλάτος
    const sizes = [['', '2x', V.W], ['', '1x', V.W / 2], ...(vk === 'hero' ? [['-m', '2x', 720], ['-m', '1x', 360]] : [])]
    for (const [suffix, scale, w] of sizes) {
      const base = sharp(src).resize(w)
      const f = `public/home/${V.out}${suffix}-${theme}-${scale}`
      await base.clone().avif({ quality: scale === '2x' ? 70 : 72, effort: 9, chromaSubsampling: '4:4:4' }).toFile(`${f}.avif`)
      await base.clone().webp({ quality: scale === '2x' ? 78 : 82, effort: 6 }).toFile(`${f}.webp`)
    }
  }
}
console.log('✓ public/home/*.{avif,webp}')
