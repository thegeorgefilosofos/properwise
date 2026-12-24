#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΟΝΣΟΛΑ ΜΕΝΕΙ ΣΙΩΠΗΛΗ: ΚΑΝΕΝΑ ΜΗΝΥΜΑ, ΚΑΝΕΝΑ ΣΦΑΛΜΑ, ΚΑΜΙΑ ΠΑΡΑΒΙΑΣΗ CSP
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΜΕΤΡΗΘΗΚΕ (22/12/2026). Σάρωση όλου του χάρτη (82 διευθύνσεις), των
// σελίδων 404, της σύνδεσης και όλων των σκηνών του πάγκου, σε 390 και 1440,
// στο σκούρο και στο φωτεινό, με πληκτρολόγηση και διακόπτες στους
// υπολογιστές. Οι δημόσιες σελίδες βγήκαν καθαρές. Οι σκηνές του πίνακα
// τύπωναν τρία κόκκινα μηνύματα η καθεμία σε 34 από 260 όψεις: ο πάγκος είναι
// αρχείο και το `/api/billing/words` γινόταν `file:///api/…` που ο Chromium
// κόβει με CORS (διορθώθηκε στο scripts/perf-bench/mobile.tsx). Κανένας έλεγχος
// δεν άκουγε την κονσόλα· οι λίγοι που την άκουγαν (e2e-sidebar-fit, perf-bench)
// έψαχναν ένα μόνο μοτίβο ή μόνο `pageerror`.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ. Ενα αντιπροσωπευτικό σύνολο: αρχική ελληνική και αγγλική, δύο
// υπολογιστές με πληκτρολόγηση και διακόπτη, ένας οδηγός, πακέτα, λογιστές,
// σύνδεση, εγγραφή, μια 404· και οκτώ σκηνές του πίνακα. Σε 390 και 1440, στο
// θέμα του BENCH_MODE (το CI το τρέχει μία φορά σκούρο και μία φωτεινό).
// Αποτυγχάνει σε ΟΠΟΙΟΔΗΠΟΤΕ μήνυμα κονσόλας (κάθε επίπεδο μαζί με το `log`),
// `pageerror`, αίτημα που απέτυχε, απάντηση ≥400 και παραβίαση CSP.
//
// ΤΙ ΔΕΝ ΜΕΤΡΑΕΙ ΚΑΙ ΓΙΑΤΙ — ΜΟΝΟ Ο,ΤΙ ΔΕΝ ΥΠΑΡΧΕΙ ΓΙΑ ΠΡΑΓΜΑΤΙΚΟ ΧΡΗΣΤΗ:
//   • `/_vercel/insights/*`: το σενάριο της μέτρησης το σερβίρει μόνο η Vercel.
//     Τοπικά και στο CI απαντά 404 και το πακέτο τυπώνει «Failed to load
//     script». Εδώ απαντά άδειο σενάριο, όπως θα απαντούσε η πλατφόρμα.
//   • `*.supabase.co`: στο CI δεν υπάρχει βάση (η διεύθυνση είναι placeholder)
//     και το αίτημα θα έπεφτε σε DNS. Απαντά 204 με CORS, χωρίς σώμα.
//   • Η ίδια η 404: το έγγραφο ΟΦΕΙΛΕΙ να απαντά 404 και ο Chromium το γράφει
//     πάντα ως «Failed to load resource». Εξαιρείται μόνο για τη δική του
//     διεύθυνση, τίποτα άλλο στη σελίδα.
// Τίποτα δεν σωπαίνει μέσα στην εφαρμογή: οι εξαιρέσεις ζουν εδώ, στο δίκτυο
// του ελέγχου· η καθεμία λέει γιατί.
//
// ΤΡΕΧΕΙ ΜΕ ΖΩΝΤΑΝΟ SERVER ΚΑΙ ΧΤΙΣΜΕΝΟ ΠΑΓΚΟ:
//     npm run build && npx next start -p 3100
//     node scripts/perf-bench/build-mobile.mjs && node scripts/e2e-console.mjs
// ═══════════════════════════════════════════════════════════════════════════
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { chromePath } from './lib/chrome.mjs'
import { applyMode, MODE } from './lib/bench-mode.mjs'
import { SEED_CONSENT } from './lib/consent.mjs'
import { pool, still, benchReady } from './lib/sweep.mjs'

const BASE = process.env.E2E_BASE || 'http://localhost:3100'
const BENCH = process.cwd() + '/.perf-bench/mobile.html'
if (!existsSync(BENCH)) { console.error('Λείπει ο πάγκος. Τρέξε: node scripts/perf-bench/build-mobile.mjs'); process.exit(2) }

/** Δημόσιες σελίδες· `type` σημαίνει πληκτρολόγηση και διακόπτης, `status` η αναμενόμενη απάντηση. */
const PAGES = [
  { path: '/' }, { path: '/en' },
  { path: '/ypologismos-enfia', type: true }, { path: '/ypologismos-forou-enoikion', type: true },
  { path: '/odigos/forologia-enoikion-2026' }, { path: '/paketa' }, { path: '/logistes' },
  { path: '/login' }, { path: '/signup' }, { path: '/den-yparxei-afti-i-selida', status: 404 },
]
/** Σκηνές του πίνακα: η αρχή, η λίστα, οι φόρμες, η χρέωση και ο χώρος του γραφείου. */
const SCENES = ['overview', 'portfolio', 'settings', 'billing', 'accounting', 'modal', 'firmWorkspace', 'referral']
const WIDTHS = [390, 1440]

const CSP_LISTENER = `window.__csp = []; document.addEventListener('securitypolicyviolation', e =>
  window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || 'inline') + ' ' + (e.sourceFile || '') + ':' + e.lineNumber))`

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromePath(), args: ['--no-sandbox'] })
const found = []
let views = 0

async function listen(ctx, url, label, { status = 200, type = false, bench = false } = {}) {
  const p = await ctx.newPage()
  // Κάθε όψη κρατά τα δικά της μηνύματα· μπαίνουν στο `found` στη σειρά της
  // λίστας, όχι όπως τελείωσαν οι παράλληλες σελίδες.
  const mine = []
  const add = (kind, text) => mine.push(`${label}  ${kind}: ${String(text).replace(/\s+/g, ' ').slice(0, 220)}`)
  const expected404 = (u) => status === 404 && u === url
  p.on('console', m => {
    const loc = m.location()?.url || ''
    if (expected404(loc) && /status of 404/.test(m.text())) return
    add('console.' + m.type(), m.text() + (loc ? `  <${loc.replace(BASE, '')}>` : ''))
  })
  p.on('pageerror', e => add('pageerror', e.message))
  p.on('requestfailed', r => add('αίτημα απέτυχε', `${r.method()} ${r.url().replace(BASE, '')} ${r.failure()?.errorText || ''}`))
  p.on('response', r => { if (r.status() >= 400 && !expected404(r.url())) add('HTTP ' + r.status(), r.url().replace(BASE, '')) })
  const res = await p.goto(url, { waitUntil: bench ? 'load' : 'networkidle', timeout: 60000 })
  if (!bench && res?.status() !== status) add('κατάσταση', `${res?.status()} αντί για ${status}`)
  if (bench) await benchReady(p)
  if (type) {
    const input = p.locator('main input:not([type=hidden]):not([type=checkbox]):not([type=radio]):visible').first()
    if (await input.count()) { await input.fill('125000'); await p.keyboard.press('Tab') }
    else add('έλεγχος', 'ο υπολογιστής δεν έχει ορατό πεδίο: η πληκτρολόγηση δεν δοκιμάστηκε')
    const sw = p.locator('main [role=switch]:visible').first()
    if (await sw.count()) await sw.click()
    await still(p)
  }
  for (const c of await p.evaluate(() => window.__csp || [])) add('CSP', c)
  views++
  await p.close()
  return mine
}

for (const w of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, isMobile: w < 600, hasTouch: w < 600, locale: 'el-GR' })
  await ctx.addInitScript(SEED_CONSENT)
  await ctx.addInitScript(CSP_LISTENER)
  await applyMode(ctx)
  await ctx.route('**/_vercel/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }))
  await ctx.route(/^https:\/\/[^/]+\.supabase\.co\//, r => r.fulfill({
    status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' },
  }))
  // ΠΑΡΑΛΛΗΛΑ (24/12/2026): τρέχει ΔΥΟ φορές στο «Rendered checks» (σκούρο,
  // φωτεινό), που ακυρωνόταν στο όριο των 45΄. Οι όψεις είναι ανεξάρτητες·
  // ο ύπνος μετά τη φόρτωση και την πληκτρολόγηση έγινε `benchReady`/`still`.
  const views_ = [
    ...PAGES.map(pg => [BASE + pg.path, `${pg.path}@${w}`, pg]),
    ...SCENES.map(s => [`file://${BENCH}?c=${s}&n=6`, `πάγκος:${s}@${w}`, { bench: true }]),
  ]
  for (const mine of await pool(views_, ([url, label, o]) => listen(ctx, url, label, o), { floor: 4 })) found.push(...mine)
  await ctx.close()
}
await browser.close()

const theme = MODE === 'light' ? 'φωτεινό' : 'σκούρο'
if (found.length) {
  console.error(`\n✗ ${found.length} μηνύματα στην κονσόλα (θέμα ${theme}, ${views} όψεις):\n`)
  for (const f of found.slice(0, 30)) console.error('  ' + f)
  if (found.length > 30) console.error(`  … και ${found.length - 30} ακόμη`)
  console.error(`\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: διόρθωσε την αιτία στη σελίδα ή στο component. Μη σωπάσεις την κονσόλα,
  μην καταπιείς το σφάλμα και μη χαλαρώσεις την CSP. Αν το μήνυμα υπάρχει μόνο εκτός
  παραγωγής (υπηρεσία που δεν τρέχει στο CI), βάλε απάντηση στο δίκτυο αυτού του
  ελέγχου με τον λόγο της, όπως το /_vercel και το supabase πιο πάνω.\n`)
  process.exit(1)
}
console.log(`✓ η κονσόλα έμεινε σιωπηλή σε ${views} όψεις (${PAGES.length} σελίδες και ${SCENES.length} σκηνές × ${WIDTHS.length} πλάτη, θέμα ${theme})`)
