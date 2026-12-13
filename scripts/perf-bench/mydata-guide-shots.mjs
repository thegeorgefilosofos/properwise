// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΤΙΓΜΙΟΤΥΠΑ ΤΟΥ PROPERWISE ΣΤΟΝ ΟΔΗΓΟ myDATA, ΑΠΟ ΤΟΝ ΠΑΓΚΟ
// ─────────────────────────────────────────────────────────────────────────
//   node scripts/perf-bench/build-mobile.mjs && node scripts/perf-bench/mydata-guide-shots.mjs
//
// Αξιολόγηση 11/12/2026: ολόκληρη οθόνη σμικρυμένη σε κάρτα 200 εικονοστοιχείων
// δεν διαβάζεται· το πλαίσιο 16:10 έκοβε τα βήματα 6 και 7. Τώρα κάθε εικόνα
// είναι ΜΟΝΟ η περιοχή του βήματος, σε πλάτος τηλεφώνου (360) με πυκνότητα 2,
// οπότε τα γράμματα μένουν στο φυσικό τους μέγεθος μέσα στην κάρτα. Πλασματικά
// στοιχεία του πάγκου, κανένα πραγματικό κλειδί. Γράφει public/mydata-guide/
// *-{light,dark}.webp και τυπώνει τις διαστάσεις για το GUIDE_SIZES (lib/mydata/guide.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { launchEngine } from '../lib/engine.mjs'
import { benchUrl, repoRoot } from '../lib/paths.mjs'

const sharp = createRequire(import.meta.url)('sharp')
const OUT = join(repoRoot, 'public', 'mydata-guide')
const PAD = 10

/** Κάθε βήμα: σκηνή, τι ετοιμάζεται πριν, ποια στοιχεία ορίζουν την περιοχή. */
const SHOTS = [
  // 5: επικόλληση στα δύο πεδία, με το κλειδί σε εστίαση.
  { name: 'fields', scene: 'mydataSelfFilled', prep: 'focusKey', parts: ['section[aria-label="Σύνδεση myDATA"] form'] },
  // 6: η τελευταία πρόταση των όρων και το τικ υγείας, τσεκαρισμένο. Ολόκληροι
  // οι όροι βγαίνουν πολύ ψηλοί για κάρτα· η εικόνα αρχίζει σε αρχή πρότασης.
  { name: 'consent', scene: 'mydataSelfFilled', prep: 'tick', padTop: 3, parts: ['section[aria-label="Τι κρατάμε και τι όχι"] li:last-child', 'label:has(input[type="checkbox"])'] },
  // 7: η ΑΑΔΕ δέχτηκε το κλειδί, ακριβώς κάτω από τα πεδία.
  { name: 'check', scene: 'mydataSelfVerified', prep: null, parts: ['section[aria-label="Σύνδεση myDATA"] form', 'section[aria-label="Σύνδεση myDATA"] form + [role="status"]'] },
  // 8: συνδεδεμένο, με την τελευταία άντληση και το κουμπί.
  { name: 'done', scene: 'mydataSelfConnected', prep: null, parts: ['section[aria-label="Σύνδεση myDATA"]'] },
]

const browser = await launchEngine()
const sizes = {}
for (const s of SHOTS) {
  for (const mode of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 360, height: 2400 }, deviceScaleFactor: 2 })
    await page.goto(benchUrl(s.scene))
    await page.evaluate(m => document.documentElement.setAttribute('data-mode', m), mode)
    await page.waitForSelector('section[aria-label="Σύνδεση myDATA"]')
    if (s.prep === 'focusKey') await page.focus('input[name="password"]')
    if (s.prep === 'tick') await page.check('input[type="checkbox"]')
    await page.mouse.move(0, 0)
    await page.waitForTimeout(400)
    const box = await page.evaluate(({ parts, pad, padTop }) => {
      const rects = parts.flatMap(q => [...document.querySelectorAll(q)].slice(0, 1)).map(e => e.getBoundingClientRect())
      if (!rects.length) return null
      const x = Math.max(0, Math.min(...rects.map(r => r.left)) - pad)
      const y = Math.max(0, Math.min(...rects.map(r => r.top)) - padTop)
      const right = Math.min(innerWidth, Math.max(...rects.map(r => r.right)) + pad)
      const bottom = Math.max(...rects.map(r => r.bottom)) + pad
      return { x, y, width: right - x, height: bottom - y }
    }, { parts: s.parts, pad: PAD, padTop: s.padTop ?? PAD })
    if (!box) throw new Error(`${s.name}: δεν βρέθηκε η περιοχή στη σκηνή ${s.scene}`)
    const png = await page.screenshot({ clip: box })
    const file = join(OUT, `${s.name}-${mode}.webp`)
    const img = sharp(png).webp({ quality: 82, effort: 6 })
    const meta = await img.toFile(file)
    sizes[s.name] = { w: meta.width, h: meta.height }
    console.log(`${file}  ${meta.width}×${meta.height}  ${(meta.size / 1024).toFixed(1)} KB`)
    await page.close()
  }
}
await browser.close()
console.log(JSON.stringify(sizes))
