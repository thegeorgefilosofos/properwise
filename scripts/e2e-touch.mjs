#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΣΕΡΝΕΤΑΙ Η ΝΟΑ ΜΕ ΤΟ ΔΑΧΤΥΛΟ;
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ: το πλωτό κουμπί του βοηθού σέρνεται με pointer
// events. Με ποντίκι δουλεύει. Με δάχτυλο ο περιηγητής κρίνει μόνος του,
// στην πρώτη κίνηση, αν η χειρονομία ανήκει στη σελίδα (κύλιση) ή στο
// στοιχείο. Οταν την πάρει η σελίδα, στέλνει `pointercancel` και ΣΤΑΜΑΤΑ να
// στέλνει `pointermove`: το κουμπί μένει κολλημένο εκεί που ήταν.
//
// ΓΙΑΤΙ CDP ΚΑΙ ΟΧΙ ΣΥΝΘΕΤΙΚΑ ΣΥΜΒΑΝΤΑ: ένα `new PointerEvent('pointerdown')`
// από JavaScript παρακάμπτει ολόκληρη τη μηχανή χειρονομιών του περιηγητή.
// Θα περνούσε πράσινο ακόμη και με το σφάλμα ζωντανό. Τα `Input.dispatchTouchEvent`
// είναι πραγματικά αγγίγματα: περνούν από τους κανόνες `touch-action`.
//
// ΟΤΙ ΔΕΝ ΕΙΝΑΙ ΚΕΝΟΣ, ΑΠΟΔΕΙΓΜΕΝΟ ΜΕ ΤΡΕΙΣ ΜΕΤΑΛΛΑΞΕΙΣ. Καθεμιά επαναφέρει
// ένα κομμάτι του σφάλματος και ο έλεγχος κοκκινίζει:
//
//   φεύγει το touch-action:none                  10 από 22 κόβουν
//   φεύγει το μηδένισμα του δείκτη στο pointerdown  4 από 22 κόβουν
//   φεύγει ο ακροατής του pointercancel             2 από 22 κόβουν
//   γυρίζει το κούμπωμα στο parseFloat του calc()   6 από 22 κόβουν
//
// Η ΣΕΙΡΑ ΤΩΝ ΕΛΕΓΧΩΝ ΕΙΝΑΙ ΚΑΝΟΝΑΣ, ΟΧΙ ΤΥΧΑΙΑ. Οι έλεγχοι της γωνίας μπήκαν
// πρώτα ΠΡΙΝ από το «άγγιγμα μετά το σύρσιμο» και το CI κοκκίνισε στο iPad:
// ο περιηγητής καταπίνει το πάτημα που έρχεται αμέσως μετά από χειρονομία·
// τρία σύρσιμα στη σειρά έσπρωξαν το παράθυρο καταπίνοντας το άγγιγμα. Τοπικά
// περνούσε — σε φορτωμένο μηχάνημα του CI όχι. Πριν από το άγγιγμα υπάρχει
// πλέον ΜΙΑ χειρονομία, όπως ήταν πάντα· οι έλεγχοι της γωνίας έγιναν μετά,
// πάνω στο κουμπί κλεισίματος, που τρέχει τον ίδιο κώδικα κουμπώματος.
//
// ΚΑΙ ΕΝΑ ΚΕΝΟ, ΓΡΑΜΜΕΝΟ ΩΣΤΕ ΝΑ ΜΗ ΘΕΩΡΗΘΕΙ ΚΑΛΥΨΗ. Αν φύγει η σύλληψη του
// δείκτη (setPointerCapture), ο πάγκος μένει ΟΛΟΚΛΗΡΟΣ πράσινος: μετρήθηκε.
// Η σύλληψη μετράει μόνο σε γρήγορο σύρσιμο που προσπερνά το κουμπί, ενώ κάθε
// χειρονομία εδώ ξεκινά και μένει πάνω του. Οποιος τη σβήσει δεν θα το μάθει
// από εδώ.
//
// ── ΤΟ ΣΥΜΒΟΛΑΙΟ ΑΛΛΑΞΕ ΚΑΙ Ο ΠΑΓΚΟΣ ΔΥΝΑΜΩΣΕ ─────────────────────────────
// Το κουμπί έμενε όπου το άφηνε το δάχτυλο. Σε ταμπλέτα αυτό σήμαινε «Ν» πάνω
// σε ποσά, σε κουμπιά και σε λεζάντες γραφημάτων: χώρο κρατά ΜΟΝΟ η κάτω άκρη
// της διάταξης, οπότε καμία άλλη θέση δεν είναι ασφαλής. Πλέον το σύρσιμο
// υπάρχει ΟΛΟ και ο προορισμός είναι μία από τις δύο κάτω γωνίες.
//
// ΤΙ ΔΕΝ ΧΑΘΗΚΕ ΑΠΟ ΤΟΝ ΕΛΕΓΧΟ. Το αρχικό σφάλμα ήταν «ο περιηγητής παίρνει τη
// χειρονομία και το κουμπί δεν ακολουθεί το δάχτυλο». Αυτό μετριέται ΟΣΟ το
// δάχτυλο είναι ακόμη κάτω, πριν το κούμπωμα — αλλιώς ένα κουμπί που δεν
// σέρνεται καθόλου θα περνούσε πράσινο, αφού καταλήγει στην ίδια γωνία.
//
// ΚΑΙ ΤΙ ΠΙΑΣΕ Η ΝΕΑ ΜΟΡΦΗ. Το κούμπωμα υπολόγιζε μόνο του την κάτω άκρη με
// parseFloat πάνω σε τιμή calc(): NaN, πτώση στα 24. Το κουμπί προσγειωνόταν
// 58 εικονοστοιχεία ΧΑΜΗΛΟΤΕΡΑ από το σπίτι του — πάνω στην κάτω πλοήγηση,
// δηλαδή ακριβώς το σφάλμα που το κούμπωμα ήρθε να λύσει. Γι' αυτό η γωνία δεν
// συγκρίνεται με τύπο (θα ήταν ταυτολογία με τον κώδικα) αλλά με τη ΘΕΣΗ ΠΟΥ
// ΕΙΧΕ ΤΟ ΚΟΥΜΠΙ ΠΡΙΝ ΤΟ ΑΓΓΙΞΕΙ ΚΑΝΕΙΣ, όπως την έβαλε το CSS.
//
// ── ΚΑΙ ΞΑΝΑ ΑΛΛΑΞΕ, 03/11/2026 ─────────────────────────────────────────
// Ο ιδιοκτήτης ζήτησε ελεύθερη θέση, όπως παλιά: το κουμπί μένει όπου το
// αφήνει το δάχτυλο, μέσα στην οθόνη. Οι έλεγχοι της γωνίας έγιναν έλεγχοι
// «έμεινε εκεί που το άφησα»· ο έλεγχος ΟΣΟ το δάχτυλο είναι κάτω μένει.
//
//     npm run e2e:touch
// ═══════════════════════════════════════════════════════════════════════════
import { chromePath } from './lib/chrome.mjs'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
let pkg
try { pkg = require('playwright-core') }
catch { console.error('Λείπει το playwright-core. Τρέξε: npm i -D playwright-core'); process.exit(2) }
const { chromium } = pkg

const URL_BENCH = pathToFileURL(join(process.cwd(), '.perf-bench/touch.html')).href

/** Οι συσκευές αφής που κρίνουν: τηλέφωνο και ταμπλέτα, κάθετα. */
const DEVICES = [
  { name: 'iPhone SE 375', viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: 'iPad 820', viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
]

let pass = 0, fail = 0
const ok = (n, c) => { if (c) pass++; else { fail++; console.log('  ✗ ' + n) } }

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || chromePath(),
  args: ['--no-sandbox'],
})

/**
 * Ενα ΑΛΗΘΙΝΟ σύρσιμο με το δάχτυλο, βήμα βήμα, όπως το κάνει ο άνθρωπος.
 *
 * Τα ενδιάμεσα βήματα δεν είναι διακοσμητικά: ο περιηγητής αποφασίζει ΠΟΙΟΣ
 * παίρνει τη χειρονομία στην πρώτη ή δεύτερη κίνηση. Ενα μοναδικό άλμα από την
 * αρχή στο τέλος δεν του δίνει ποτέ την ευκαιρία να τη διεκδικήσει, δηλαδή
 * κρύβει ακριβώς το σφάλμα που ψάχνουμε.
 */
async function fingerHold(cdp, from, to, steps = 12) {
  const pt = (x, y) => [{ x: Math.round(x), y: Math.round(y), radiusX: 12, radiusY: 12, force: 1 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(from.x, from.y) })
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: pt(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t),
    })
  }
}

/** Το δάχτυλο φεύγει από το τζάμι. Εδώ — και μόνο εδώ — κουμπώνει το κουμπί. */
const fingerLift = (cdp) => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })

async function fingerDrag(cdp, from, to, steps = 12) {
  await fingerHold(cdp, from, to, steps)
  await fingerLift(cdp)
}

/**
 * ΤΟ `window.scrollY` ΔΕΝ ΚΙΝΕΙΤΑΙ ΕΔΩ ΚΑΙ ΘΑ ΗΤΑΝ ΚΕΝΟΣ ΕΛΕΓΧΟΣ. Το κέλυφος
 * κυλά μέσα στο `.app-content`, όχι στο παράθυρο: ένας έλεγχος που κοιτούσε
 * μόνο το παράθυρο θα περνούσε πράσινος ενώ η σελίδα από κάτω κυλούσε κανονικά.
 * Το άθροισμα ΚΑΘΕ κύλισης της σελίδας είναι το μόνο μέγεθος που λέει αλήθεια.
 */
const SCROLLED = () => {
  window.scrolled = () => {
    let t = window.scrollY
    for (const el of document.querySelectorAll('*')) t += el.scrollTop
    return t
  }
}

const box = (p, sel) => p.evaluate(s => {
  const el = document.querySelector(s)
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }
}, sel)

for (const d of DEVICES) {
  console.log(`\n${d.name}`)
  const ctx = await browser.newContext({ ...d, locale: 'el-GR' })
  await ctx.addInitScript(SCROLLED)
  const p = await ctx.newPage()
  // ══ ΤΟ ΣΠΑΣΜΕΝΟ ΠΑΚΕΤΟ ΕΛΕΓΕ «ΔΕΝ ΒΡΕΘΗΚΕ ΤΟ ΚΟΥΜΠΙ» ═══════════════════
  // Οταν ο πάγκος σκάει στην εκκίνηση —μια εισαγωγή που τραβά `process.env`
  // σε περιηγητή που δεν έχει `process`— δεν αποδίδεται ΤΙΠΟΤΑ. Ο σαρωτής
  // περίμενε οκτώ δευτερόλεπτα το `.pa-fab` κι πέθανε με «Timeout exceeded»,
  // δηλαδή κατηγορούσε τη σελίδα ενώ έφταιγε το χτίσιμο. Χάθηκε ένας γύρος CI
  // για να βρεθεί ένα μήνυμα που ο περιηγητής το είχε ήδη πει.
  //
  // Το σφάλμα σελίδας πιάνεται τώρα κι ανακοινώνεται ΑΥΤΟΥΣΙΟ, πριν από κάθε
  // αναμονή επιλογέα. Η αναμονή μένει για την περίπτωση που όντως αργεί η
  // απόδοση — αλλά δεν είναι πια το μόνο που μιλάει.
  const crashes = []
  p.on('pageerror', e => crashes.push(String(e && e.message ? e.message : e)))
  const cdp = await ctx.newCDPSession(p)
  await p.goto(URL_BENCH, { waitUntil: 'load' })
  if (crashes.length) {
    console.error(`\n✗ Ο πάγκος έσκασε κατά τη φόρτωση — δεν αποδόθηκε τίποτα:\n`)
    for (const c of [...new Set(crashes)]) console.error('    ' + c)
    console.error(`
  Δεν φταίει η σελίδα, φταίει το πακέτο. Συνήθης αιτία: μια εισαγωγή τράβηξε
  module που διαβάζει \`process.env\` κι ο πάγκος δεν το δηλώνει. Ο χάρτης
  μεταβλητών είναι κοινός, στο scripts/lib/bench-env.mjs.`)
    process.exit(1)
  }
  // ══ ΣΤΟ ΤΗΛΕΦΩΝΟ ΚΑΝΕΝΑ ΠΛΩΤΟ ΚΟΥΜΠΙ (απόφαση ιδιοκτήτη 11/12/2026) ══════
  // Ως τα 768 η Νόα ανοίγει από το «Μενού» της κάτω μπάρας (components/
  // usePhoneNav.ts): εδώ ελέγχεται ότι το κουμπί ΛΕΙΠΕΙ. Το σύρσιμο, το
  // κούμπωμα και το κλείσιμο ελέγχονται στο iPad, όπου το κουμπί υπάρχει.
  if (d.viewport.width <= 768) {
    await p.waitForTimeout(800)
    ok('τηλέφωνο: κανένα πλωτό κουμπί Νόας', !(await p.$('.pa-fab-wrap')))
    await ctx.close()
    continue
  }
  await p.waitForSelector('.pa-fab', { timeout: 8000 })

  // ── 1. ΤΟ `touch-action` ΤΟΥ ΚΟΥΜΠΙΟΥ ΔΕΝ ΑΦΗΝΕΙ ΤΗ ΣΕΛΙΔΑ ΝΑ ΤΟ ΠΑΡΕΙ ──
  const ta = await p.evaluate(() => getComputedStyle(document.querySelector('.pa-fab')).touchAction)
  ok(`το κουμπί δηλώνει touch-action:none (είναι «${ta}»)`, ta === 'none')

  // ── 2. ΤΟ ΚΑΘΕΤΟ ΣΥΡΣΙΜΟ ΤΟ ΜΕΤΑΚΙΝΕΙ, ΔΕΝ ΚΥΛΑ ΤΗ ΣΕΛΙΔΑ ──────────────
  // Το κάθετο είναι το χειρότερο: ακριβώς η κατεύθυνση που διεκδικεί η σελίδα.
  // Η ΘΕΣΗ ΤΟΥ CSS, ΠΡΙΝ Η JAVASCRIPT ΤΟΠΟΘΕΤΗΣΕΙ ΟΤΙΔΗΠΟΤΕ. Είναι το μέτρο με
  // το οποίο κρίνεται κάθε προσγείωση παρακάτω.
  const home = await box(p, '.pa-fab')
  const view = await p.evaluate(() => ({ vw: innerWidth, vh: innerHeight }))
  const before = home
  const scrollBefore = await p.evaluate(() => scrolled())
  await fingerHold(cdp, { x: before.cx, y: before.cy }, { x: before.cx, y: before.cy - 220 })
  await p.waitForTimeout(60)
  // ΟΣΟ ΤΟ ΔΑΧΤΥΛΟ ΕΙΝΑΙ ΑΚΟΜΗ ΚΑΤΩ: εδώ κρίνεται αν ο περιηγητής άφησε τη
  // χειρονομία στο κουμπί ή την πήρε η σελίδα.
  const held = await box(p, '.pa-fab')
  const scrollAfter = await p.evaluate(() => scrolled())
  const moved = before.y - held.y
  ok(`το κάθετο σύρσιμο μετακινεί το κουμπί (μετακινήθηκε ${Math.round(moved)}px από 220)`, moved > 180)
  ok(`και ΔΕΝ κυλά τη σελίδα (κύλησε ${Math.round(scrollAfter - scrollBefore)}px)`, Math.abs(scrollAfter - scrollBefore) < 4)

  // ── 2β. ΚΑΙ ΜΟΛΙΣ ΦΥΓΕΙ ΤΟ ΔΑΧΤΥΛΟ, ΜΕΝΕΙ ΕΚΕΙ ΠΟΥ ΤΟ ΑΦΗΣΕ ─────────────
  await fingerLift(cdp)
  await p.waitForTimeout(150)
  const parked = await box(p, '.pa-fab')
  ok(`το σήκωμα του δαχτύλου το αφήνει εκεί που ήταν (${Math.round(parked.x)},${Math.round(parked.y)} έναντι ${Math.round(held.x)},${Math.round(held.y)})`,
    Math.abs(parked.x - held.x) < 3 && Math.abs(parked.y - held.y) < 3)

  // ── 3. ΤΟ ΣΥΡΣΙΜΟ ΔΕΝ ΑΝΟΙΓΕΙ ΤΟΝ ΒΟΗΘΟ ────────────────────────────────
  ok('το σύρσιμο δεν άνοιξε το παράθυρο', !(await p.$('.pa-panel')))

  // ── 4. ΚΑΙ ΜΕΤΑ ΤΟ ΣΥΡΣΙΜΟ, ΤΟ ΑΠΛΟ ΑΓΓΙΓΜΑ ΑΝΟΙΓΕΙ ────────────────────
  // Η ΠΑΥΣΗ ΔΕΝ ΕΙΝΑΙ ΓΙΑ ΤΟΝ ΚΩΔΙΚΑ ΜΑΣ. Ο ίδιος ο περιηγητής καταπίνει το
  // πάτημα που έρχεται αμέσως μετά από χειρονομία (μισό δευτερόλεπτο περίπου),
  // ώστε ένα δεύτερο άγγιγμα να μη μετρήσει ως διπλό. Ο άνθρωπος που σέρνει και
  // μετά πατά κάνει πολύ μεγαλύτερη παύση από αυτήν.
  await p.waitForTimeout(600)
  const at = await box(p, '.pa-fab')
  await p.touchscreen.tap(Math.round(at.cx), Math.round(at.cy))
  await p.waitForTimeout(200)
  ok('το άγγιγμα μετά το σύρσιμο ανοίγει τον βοηθό', !!(await p.$('.pa-panel')))

  // ── 4β. ΣΤΟ ΤΗΛΕΦΩΝΟ Η ΝΟΑ ΠΑΙΡΝΕΙ ΟΛΗ ΤΗΝ ΟΘΟΝΗ (10/12/2026) ───────────
  // Ως 768 το πάνελ είναι φύλλο όλης της οθόνης με δικό του «✕» πάνω αριστερά:
  // πλωτό κλείσιμο δεν υπάρχει, άρα οι έλεγχοι 5 ως 7 αφορούν μόνο την ταμπλέτα.
  if (view.vw <= 768) {
    await p.waitForTimeout(650)
    const sheet = await box(p, '.pa-panel.pa-full')
    ok(`το φύλλο καλύπτει την οθόνη (${sheet ? `${Math.round(sheet.w)}×${Math.round(sheet.h)}` : 'λείπει'} σε ${view.vw}×${view.vh})`,
      !!sheet && sheet.x <= 1 && sheet.y <= 1 && sheet.w >= view.vw - 1 && sheet.h >= view.vh - 1)
    ok('χωρίς δεύτερο, πλωτό κλείσιμο', !(await p.$('.pa-fab-close')))
    // ΣΥΡΣΙΜΟ ΠΡΟΣ ΤΑ ΚΑΤΩ ΑΠΟ ΤΗΝ ΚΕΦΑΛΙΔΑ: κλείνει το φύλλο.
    const head = await box(p, '.pa-full .pa-head-name')
    await fingerDrag(cdp, { x: head.cx, y: head.cy }, { x: head.cx, y: head.cy + 260 })
    await p.waitForTimeout(500)
    ok('το σύρσιμο προς τα κάτω κλείνει το φύλλο', !(await p.$('.pa-panel')))
    await ctx.close()
    continue
  }

  // ── 5. ΚΑΙ ΣΤΗΝ ΤΑΜΠΛΕΤΑ Η ΝΟΑ ΠΑΙΡΝΕΙ ΟΛΗ ΤΗΝ ΟΘΟΝΗ (16/12/2026) ──────
  // Το πλωτό κουμπί κλεισίματος έφυγε μαζί με το πλευρικό πάνελ: η Νόα είναι
  // πια παράθυρο όλης της οθόνης σε κάθε πλάτος, με το «×» στην κεφαλίδα. Το
  // κλείσιμο πρέπει να υπάρχει, να πατιέται άνετα (44×44) και να κλείνει.
  await p.waitForTimeout(400)
  const sheetT = await box(p, '.pa-panel.pa-full')
  ok(`το παράθυρο καλύπτει την οθόνη (${sheetT ? `${Math.round(sheetT.w)}×${Math.round(sheetT.h)}` : 'λείπει'} σε ${view.vw}×${view.vh})`,
    !!sheetT && sheetT.x <= 1 && sheetT.y <= 1 && sheetT.w >= view.vw - 1 && sheetT.h >= view.vh - 1)
  ok('χωρίς δεύτερο, πλωτό κλείσιμο', !(await p.$('.pa-fab-close')))
  const cb = await box(p, '.pa-head button[aria-label="Κλείσιμο"]')
  ok(`το κουμπί κλεισίματος υπάρχει, ως 44×44 (${cb ? `${Math.round(cb.w)}×${Math.round(cb.h)}` : 'λείπει'})`, !!cb && cb.w >= 44 && cb.h >= 44)
  if (!cb) { await ctx.close(); continue }
  await p.touchscreen.tap(Math.round(cb.cx), Math.round(cb.cy))
  await p.waitForTimeout(500)
  ok('το άγγιγμα στο «×» κλείνει τη Νόα', !(await p.$('.pa-panel')))
  await p.waitForSelector('.pa-fab', { timeout: 4000 })

  // ── 6. ΤΟ ΣΥΡΣΙΜΟ ΔΕΝ ΑΦΗΝΕΙ ΤΟ ΚΟΥΜΠΙ ΚΟΛΛΗΜΕΝΟ ΣΕ ΚΑΤΑΣΤΑΣΗ ─────────
  // Χειρονομία που ο περιηγητής ακυρώνει (δεύτερο δάχτυλο, εισερχόμενη κλήση)
  // στέλνει `pointercancel`. Χωρίς ακροατή, το κουμπί έμενε «σε σύρσιμο» για
  // πάντα: κάθε επόμενη κίνηση του δαχτύλου κάπου αλλού το τραβούσε μαζί.
  const c0 = await box(p, '.pa-fab')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(c0.cx), y: Math.round(c0.cy), radiusX: 12, radiusY: 12, force: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(c0.cx) + 30, y: Math.round(c0.cy), radiusX: 12, radiusY: 12, force: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await p.waitForTimeout(80)
  const c1 = await box(p, '.pa-fab')
  // Δεύτερο άγγιγμα ΜΑΚΡΙΑ από το κουμπί: αν είχε μείνει κολλημένο, θα το ακολουθούσε.
  await fingerDrag(cdp, { x: 40, y: 300 }, { x: 40, y: 120 }, 6)
  await p.waitForTimeout(120)
  const c2 = await box(p, '.pa-fab')
  ok(`η ακυρωμένη χειρονομία δεν αφήνει το κουμπί κολλημένο (μετακινήθηκε ${Math.round(Math.hypot(c2.x - c1.x, c2.y - c1.y))}px χωρίς να το αγγίξει κανείς)`,
    Math.hypot(c2.x - c1.x, c2.y - c1.y) < 4)

  // ── 7. Η ΘΕΣΗ ΜΕΤΑ ΑΠΟ ΑΚΥΡΩΜΕΝΗ ΧΕΙΡΟΝΟΜΙΑ ΦΥΛΑΣΣΕΤΑΙ ─────────────────
  // Ο δείκτης «σέρνεται» κρατά τη γραφή στη μνήμη του περιηγητή, ώστε να μη
  // γράφεται σε κάθε καρέ. Αν δεν κλείσει ποτέ, η νέα θέση δεν αποθηκεύεται:
  // ο χρήστης έσυρε το κουμπί, τον διέκοψε μια κλήση και στην επόμενη επίσκεψη
  // το βρίσκει πάλι στη γωνία.
  await p.evaluate(() => localStorage.removeItem('pa_fab_pos'))
  const s0 = await box(p, '.pa-fab')
  const finger = (x, y) => [{ x: Math.round(x), y: Math.round(y), radiusX: 12, radiusY: 12, force: 1 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger(s0.cx, s0.cy) })
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: finger(s0.cx, s0.cy - 90 * i / 8) })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await p.waitForTimeout(150)
  const saved = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('pa_fab_pos') || 'null') } catch { return null } })
  const s1 = await box(p, '.pa-fab')
  ok('η ακυρωμένη χειρονομία αποθηκεύει τη θέση που άφησε', !!saved && Math.abs(saved.y - s1.y) < 2 && Math.abs(saved.x - s1.x) < 2)

  await ctx.close()
}

await browser.close()
console.log(`\nαφή — ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail) process.exit(1)
console.log('✓ η Νόα σέρνεται με το δάχτυλο')
