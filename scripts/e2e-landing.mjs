#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΡΧΙΚΗ ΔΕΝ ΚΟΒΕΙ ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ ΤΗΣ ΚΑΙ ΟΙ ΣΤΗΛΕΣ ΣΤΟΙΧΙΖΟΝΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΓΕΝΝΗΣΕ ΑΥΤΟΝ ΤΟΝ ΕΛΕΓΧΟ. Για να μετριέται μια κίνηση σε
// «cqh», η κάρτα της σάρωσης έγινε δοχείο μεγέθους («container-type: size»).
// Η δήλωση περιορίζει ΚΑΙ ΤΟΥΣ ΔΥΟ άξονες: το ύψος έπαψε να βγαίνει από το
// περιεχόμενο, η κάρτα κατέρρευσε στο γέμισμά της και το «overflow: hidden»
// έκοψε περίοδο, κατανάλωση, ημερομηνία λήξης και πληρωτέο. Έμεινε ορατός
// μόνο ο τίτλος «Ρεύμα».
//
// Κανένας έλεγχος δεν το είδε: η μεταγλώττιση ήταν καθαρή, οι τύποι σωστοί,
// τα κείμενα υπήρχαν ΜΕΣΑ στο έγγραφο. Το μόνο που είχε αλλάξει ήταν πόσο
// ψηλό ήταν ένα κουτί και αυτό το βλέπει μόνο περιηγητής.
//
// ΓΙ' ΑΥΤΟ Ο ΕΛΕΓΧΟΣ ΕΙΝΑΙ ΓΕΝΙΚΟΣ, ΟΧΙ ΓΙΑ ΤΗ ΣΥΓΚΕΚΡΙΜΕΝΗ ΚΑΡΤΑ. Σαρώνει
// ΚΑΘΕ στοιχείο της σελίδας που κρύβει την υπερχείλισή του και ρωτά αν κόβει
// το ίδιο του το περιεχόμενο. Η ίδια δικλείδα πιάνει και κάθε επόμενο
// «container-type», κάθε σταθερό ύψος που δεν άντεξε ένα μακρύτερο κείμενο,
// κάθε πλέγμα με λάθος σειρές.
//
// ΤΡΕΧΕΙ ΜΕ ΖΩΝΤΑΝΟ SERVER:  npm run build && npx next start -p 3100
// ═══════════════════════════════════════════════════════════════════════════
import { chromePath } from './lib/chrome.mjs';
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
let pkg
try { pkg = require('playwright-core') }
catch { console.error('Λείπει το playwright-core. Τρέξε: npm i -D playwright-core'); process.exit(2) }
const { chromium } = pkg
import { applyMode, MODE } from './lib/bench-mode.mjs'
import { SEED_CONSENT } from './lib/consent.mjs'
import { pool } from './lib/sweep.mjs'
import { readFileSync } from 'node:fs'
import { overlapProbe, CARDS, FLATTEN_CSS } from './lib/overlap.mjs'

// ΠΟΣΕΣ ΕΡΩΤΗΣΕΙΣ ΦΑΙΝΟΝΤΑΙ ΚΛΕΙΣΤΕΣ: από το FAQ_VISIBLE της σελίδας, όχι
// γραμμένο εδώ. Ηταν «5» και στις δύο πλευρές· όταν μπήκε πρώτη η ερώτηση «Τι
// είναι το PROPERWISE;» (17/11/2026) ο αριθμός άλλαξε μόνο στη σελίδα.
const FAQ_VISIBLE = Number(/export const FAQ_VISIBLE = (\d+)/.exec(readFileSync('app/landingContent.ts', 'utf8'))?.[1])
if (!Number.isInteger(FAQ_VISIBLE)) throw new Error('Δεν βρέθηκε το FAQ_VISIBLE στο app/landingContent.ts')

const BASE = process.env.E2E_BASE || 'http://localhost:3100'
const EXE = process.env.CHROME || chromePath()

let pass = 0, fail = 0
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log(`  ✓ ${name}`) }
  else { fail++; console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`) }
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] })

// ── ΚΑΘΕ ΣΕΛΙΔΑ ΜΕ ΤΟ ΘΕΜΑ ΤΗΣ, ΑΠΟ ΜΙΑ ΠΟΡΤΑ ────────────────────────────
// Η αρχική σερβίρεται από τον ΖΩΝΤΑΝΟ διακομιστή, όχι από τον πάγκο: το θέμα
// δεν έρχεται από το build, το διαβάζει το script πριν το πρώτο paint από το
// `pos_mode`. Με τρία σημεία που άνοιγαν σελίδα, αυτό που θα ξεχνούσε το
// κλειδί θα μετρούσε άλλο θέμα από τα άλλα δύο — σιωπηλά. Μία πόρτα, λοιπόν:
// όποιος προσθέσει τέταρτο πέρασμα το παίρνει μαζί χωρίς να το σκεφτεί.
const newPage = async (opts) => {
  const page = await browser.newPage(opts)
  await applyMode(page)
  return page
}

// ── ΠΑΡΑΛΛΗΛΑ (24/12/2026) ────────────────────────────────────────────────
// Τρέχει ΔΥΟ φορές στο «Rendered checks» (σκούρο, φωτεινό), που ακυρωνόταν
// στο όριο των 45΄. Κάθε ενότητα παρακάτω είναι βρόχος πάνω σε ανεξάρτητα
// πλάτη: τα πλάτη της τρέχουν σε θέσεις του `pool` (scripts/lib/sweep.mjs).
// Το `ok` και το `log` μέσα στον βρόχο κρατούν τα αποτελέσματα κάθε
// πλάτους· τυπώνονται μετά, στη σειρά της λίστας. Οι αναμονές μένουν όπως
// είναι: εδώ μετρούν σκόπιμα ΧΡΟΝΟ (ομαλή κύλιση, ενότητες στη μέση της
// εισόδου τους), όχι «τελείωσε η φόρτωση».
const each = async (list, body) => {
  const all = await pool(list, async (item) => {
    const seen = []
    await body(item, (...a) => seen.push([ok, a]), (...a) => seen.push([console.log, a]))
    return seen
  }, { floor: 4 })
  for (const seen of all) for (const [fn, a] of seen) fn(...a)
}

// ── Το μάτι του ελέγχου: ποιο κουτί κόβει ΟΡΑΤΟ ΚΕΙΜΕΝΟ ────────────────────
// ΓΙΑΤΙ ΜΕΤΡΑΕΙ ΚΕΙΜΕΝΟ ΚΑΙ ΟΧΙ «scrollHeight». Η πρώτη γραφή σύγκρινε
// scrollHeight με clientHeight και κατήγγειλε πέντε στοιχεία, από τα οποία
// κανένα δεν έκρυβε λέξη: η ατμόσφαιρα του φόντου, η διακοσμητική κορδέλα του
// υπολογιστή, το hero με τη θολούρα του και το `.sr-only` που ΕΙΝΑΙ ένα
// εικονοστοιχείο εξ ορισμού. Όλα τους υπερχειλίζουν με απολύτως τοποθετημένα
// διακοσμητικά, όχι με περιεχόμενο. Ένας φρουρός που φωνάζει πέντε φορές για
// το τίποτα σταματά να διαβάζεται μετά τη δεύτερη.
//
// Η ερώτηση που έχει σημασία είναι στενότερη: υπάρχει ΚΕΙΜΕΝΟ που ο αναγνώστης
// δεν μπορεί να δει; Ο έλεγχος βρίσκει τους κόμβους κειμένου, μετράει πού
// τελειώνει ο καθένας και τον συγκρίνει με το κάτω όριο του κουτιού.
//
// ΤΙ ΕΞΑΙΡΕΙΤΑΙ ΡΗΤΑ ΚΑΙ ΓΙΑΤΙ: το `-webkit-line-clamp` είναι ΑΠΟΦΑΣΗ, όχι
// ατύχημα — κόβει επίτηδες και βάζει αποσιωπητικά ώστε ο αναγνώστης να ξέρει
// ότι υπάρχει συνέχεια. Το `.sr-only` και το `aria-hidden` δεν απευθύνονται στο
// μάτι. Οτιδήποτε άλλο κόβει κείμενο, το κόβει κατά λάθος.
const CLIP_PROBE = `(() => {
  const bad = []
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const boxes = new Map()
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden') continue
    if (cs.overflowY !== 'hidden' && cs.overflowY !== 'clip') continue
    if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none') continue
    if (el.closest('[aria-hidden="true"], .sr-only')) continue
    boxes.set(el, el.getBoundingClientRect().bottom)
  }
  if (!boxes.size) return bad
  const r = document.createRange()
  let n
  while ((n = walk.nextNode())) {
    if (!n.nodeValue || !n.nodeValue.trim()) continue
    let host = null
    for (const el of boxes.keys()) if (el.contains(n)) { host = el; break }
    if (!host) continue
    r.selectNodeContents(n)
    const rects = [...r.getClientRects()]
    if (!rects.length) continue
    const low = Math.max(...rects.map(x => x.bottom))
    const over = Math.round(low - boxes.get(host))
    if (over > 2) {
      const id = typeof host.className === 'string' && host.className.trim()
        ? '.' + host.className.trim().split(/\\s+/).join('.') : host.tagName
      bad.push({ sel: id.slice(0, 70), over, h: Math.round(host.getBoundingClientRect().height), txt: n.nodeValue.trim().slice(0, 40) })
    }
  }
  return bad
})()`

// ΚΑΙ ΣΤΑ 320 ΚΑΙ ΣΤΗΝ ΑΓΓΛΙΚΗ ΑΡΧΙΚΗ (23/12/2026): το «Το κατάλαβα» / «Got it» δεν
// σκεπάζεται από την πλωτή γραμμή εγγραφής όταν ο επισκέπτης φτάσει στο τέλος.
await each([[320, '/'], [320, '/en'], [390, '/en']], async ([w, path], ok) => {
  const p = await newPage({ viewport: { width: w, height: 844 } })
  await p.goto(BASE + path, { waitUntil: 'networkidle' })
  if (await p.locator('.po-cookie-cta').count()) {
    const onTop = await p.evaluate(async () => {
      window.scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => setTimeout(r, 400))
      const btn = document.querySelector('.po-cookie-cta'); const r = btn.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, Math.min(r.top + r.height / 2, innerHeight - 1))
      return !!hit && (hit === btn || btn.contains(hit))
    })
    ok(`το κουμπί του πλαισίου cookies δεν σκεπάζεται στο τέλος (${path}, ${w})`, onTop)
  }
  await p.close()
})

// ═══ Η ΠΡΩΤΗ ΜΑΤΙΑ: ΕΝΟΙΚΙΟ → ΦΟΡΟΣ, ΠΡΟΘΕΣΜΙΑ, ΦΑΚΕΛΟΣ → ΕΓΓΡΑΦΗ (23/12/2026) ═══
// Στον πραγματικό περιηγητή: ο επισκέπτης γράφει 600, βλέπει τον φόρο που
// δίνει η μηχανή (1.026,00€ στα ελληνικά, €1,026.00 στα αγγλικά, παράδειγμα
// του lib/home/firstLook.test.ts), το ποσό δεν σπάει σε δύο γραμμές και το
// κύριο κουμπί οδηγεί στην εγγραφή με το ενοίκιο στη συνέχεια.
await each([[390, '/', '1.026,00€', '/signup'], [1440, '/', '1.026,00€', '/signup'], [390, '/en', '€1,026.00', '/en/signup']], async ([w, path, taxShown, signup], ok) => {
  const p = await newPage({ viewport: { width: w, height: 900 } })
  await p.goto(BASE + path, { waitUntil: 'networkidle' })
  const input = p.locator('#fl-rent')
  ok(`το πεδίο του ενοικίου στο hero (${path}, ${w})`, await input.count() === 1)
  if (await input.count()) {
    const before = await p.locator('.fl-cta').getAttribute('href')
    ok(`χωρίς ενοίκιο, σκέτη εγγραφή (${path}, ${w})`, !!before && before.startsWith(signup + '?') && !before.includes('enoikio'))
    await input.fill('600')
    // Ο φόρος εμφανίζεται μόλις ζωντανέψει η νησίδα (και όσα γράφτηκαν πριν μένουν).
    await p.waitForFunction(() => /\d/.test(document.querySelector('.fl-row .fl-n')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {})
    const tax = (await p.locator('.fl-row').first().locator('.fl-n').innerText()).trim()
    ok(`ο φόρος για 600€ τον μήνα είναι ${taxShown} (${path}, ${w})`, tax === taxShown, tax)
    const oneLine = await p.evaluate(() => [...document.querySelectorAll('.fl-n')].every(el => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size <= 1 }))
    ok(`κανένα ποσό δεν σπάει σε δύο γραμμές (${path}, ${w})`, oneLine)
    const href = await p.locator('.fl-cta').getAttribute('href')
    const u = new URL(href ?? '', BASE)
    ok(`το κουμπί κουβαλά το ενοίκιο στην εγγραφή (${path}, ${w})`, u.pathname === signup && u.searchParams.get('next') === '/dashboard?action=rent&enoikio=600', href ?? '')
    const blue = await p.evaluate(() => [...document.querySelectorAll('.fl-card *')].filter(el => getComputedStyle(el).backgroundColor === getComputedStyle(document.querySelector('.fl-cta')).backgroundColor && !el.closest('.fl-cta')).length)
    ok(`μπλε μόνο το κύριο κουμπί της κάρτας (${path}, ${w})`, blue === 0, String(blue))
  }
  await p.close()
})

await each([[1440, 900, 'υπολογιστής 1440'], [820, 1180, 'ταμπλέτα 820'], [390, 844, 'κινητό 390']], async ([w, h, label], ok, log) => {
  log(`\n── ${label}`)
  const p = await newPage({ viewport: { width: w, height: h } })
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  // ΤΟ «ΤΟ ΚΑΤΑΛΑΒΑ» ΠΑΤΙΕΤΑΙ ΚΑΙ ΣΤΟ ΤΕΛΟΣ ΤΗΣ ΣΕΛΙΔΑΣ (23/12/2026). Στο κινητό η
  // πλωτή γραμμή εγγραφής (`.hm-sticky`, z-index 40) σκέπαζε το κουμπί του πλαισίου,
  // που ζει στη ροή μετά το υποσέλιδο: ο επισκέπτης στο τέλος της σελίδας δεν
  // μπορούσε να το κλείσει· το CI (#865) έπεσε στο κλικ. Ελέγχεται με το τι
  // βρίσκεται κάτω από το κέντρο του κουμπιού, όχι με το κλικ που ξανασκρολάρει.
  if (await p.locator('.po-cookie-cta').count()) {
    const onTop = await p.evaluate(async () => {
      window.scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => setTimeout(r, 400))
      const btn = document.querySelector('.po-cookie-cta'); const r = btn.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, Math.min(r.top + r.height / 2, innerHeight - 1))
      window.scrollTo(0, 0); return !!hit && (hit === btn || btn.contains(hit))
    })
    ok(`το «Το κατάλαβα» δεν σκεπάζεται στο τέλος της σελίδας (${label})`, onTop)
  }
  // Το πλαίσιο των cookies σκεπάζει τμήμα της σελίδας και δεν είναι υπό έλεγχο εδώ.
  const accept = p.getByRole('button', { name: 'Το κατάλαβα' })
  if (await accept.count()) { await accept.click(); await p.waitForTimeout(300) }
  // Οι ενότητες αποκαλύπτονται με IntersectionObserver: χωρίς πέρασμα από όλη
  // τη σελίδα, τα μισά πάνελ δεν έχουν αποδοθεί ποτέ και ο έλεγχος θα ήταν κενός.
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)) }
    window.scrollTo(0, 0)
  })
  await p.waitForTimeout(400)

  const clipped = await p.evaluate(CLIP_PROBE)
  ok(`κανένα κουτί δεν κόβει το περιεχόμενό του (${label})`, clipped.length === 0,
     clipped.map(c => `${c.sel} ύψος ${c.h}, κομμένα ${c.over}px («${c.txt}»)`).join(' · '))

  // ── ΤΟ ΤΗΛΕΦΩΝΟ ΤΟΥ HERO ΜΠΑΙΝΕΙ ΣΤΗΝ ΠΡΩΤΗ ΟΘΟΝΗ (νέα αρχική, 06/12/2026) ──
  // Η πρώτη οθόνη έχει μία ιδέα: τίτλο, κουμπί και την εφαρμογή. Αν το τηλέφωνο
  // κατέβει κάτω από το κάδρο, ο επισκέπτης του κινητού βλέπει μόνο κείμενο,
  // δηλαδή το σφάλμα της παλιάς σελίδας που ξεκινούσε το προϊόν στα ~1080px.
  const hero = await p.evaluate(() => {
    // ΑΡΧΙΚΗ C (10/12/2026): το hero είναι το `.hc-hero` και η εικόνα του το αξονομετρικό (`.hc-draw`).
    const phone = [...document.querySelectorAll(':is(.hm-hero, .hc-hero) :is(.hm-phone, .hm-scene, .hm-survey, .hc-draw)')].find(e => e.getClientRects().length)
    const cta = document.querySelector(':is(.hm-hero, .hc-hero) .hm-cta')
    if (!phone || !cta) return null
    return { phone: Math.round(phone.getBoundingClientRect().top), cta: Math.round(cta.getBoundingClientRect().bottom), vh: innerHeight }
  })
  // ΤΟ ΚΤΙΡΙΟ ΠΑΝΩ ΑΠΟ ΤΗΝ ΚΑΡΤΑ (απόφαση ιδιοκτήτη, 27/12/2026): στη μία στήλη (ως
  // 1100) η πρώτη οθόνη έχει τίτλο, κτίριο και ολόκληρο το πεδίο του ενοικίου· το κουμπί
  // και οι τρεις απαντήσεις έρχονται ως μιάμιση οθόνη. Στις δύο στήλες όλα στην πρώτη.
  const first = await p.evaluate(() => {
    const field = document.querySelector('.hc-hero #fl-rent'), rows = [...document.querySelectorAll('.hc-hero .fl-row')]
    return field && rows.length === 3 ? { field: Math.round(field.getBoundingClientRect().bottom), rows: Math.round(rows[2].getBoundingClientRect().bottom), card: Math.round(field.closest('.fl-card').getBoundingClientRect().top), draw: Math.round(document.querySelector('.hc-hero .hc-draw').getBoundingClientRect().bottom) } : null
  })
  const twoCol = w > 1100
  const reach = (hero?.vh ?? 0) * (twoCol ? 1 : 1.5)
  ok(`το κουμπί ${twoCol ? 'και η κορυφή του σχεδίου στην πρώτη οθόνη' : 'ως μιάμιση οθόνη'} (${label})`, !!hero && hero.cta <= reach && hero.phone < hero.vh - 80,
     hero ? `κουμπί ως ${hero.cta}, σχέδιο από ${hero.phone}, οθόνη ${hero.vh}` : 'δεν βρέθηκε το hero')
  ok(`το πεδίο του ενοικίου ολόκληρο στην πρώτη οθόνη (${label})`, first !== null && first.field <= (hero?.vh ?? 0) && first.rows <= reach, JSON.stringify(first))
  if (!twoCol) ok(`το κτίριο στέκεται πάνω από την κάρτα (${label})`, first !== null && first.draw <= first.card, JSON.stringify(first))
  // ΚΑΘΕ ΤΙΤΛΟΣ ΕΝΟΤΗΤΑΣ ΣΕ ΜΙΑ ΓΡΑΜΜΗ, ΜΕΣΑ ΣΤΗΝ ΟΘΟΝΗ (27/12/2026).
  const titles = await p.evaluate(() => [...document.querySelectorAll('main .hm-h2')].map(n => { const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); return { t: n.textContent, lines: Math.round(b.height / parseFloat(getComputedStyle(n).lineHeight)), in: b.left >= 0 && b.right <= innerWidth } }))
  const broken = titles.filter(x => x.lines !== 1 || !x.in)
  if (w >= 360 && w <= 640) {
    const subs = await p.evaluate(() => [...document.querySelectorAll('main :is(.hc-lede, .hm-p, .hm-step-d)')].map(n => ({ t: n.textContent.slice(0, 40), lines: Math.round((n.getBoundingClientRect().height) / parseFloat(getComputedStyle(n).lineHeight)) })))
    const tall = subs.filter(x => x.lines > 2)
    ok(`κάθε υπότιτλος ως δύο γραμμές (${label})`, subs.length >= 9 && tall.length === 0, JSON.stringify(tall))
  }
  ok(`κάθε τίτλος ενότητας σε μία γραμμή (${label})`, titles.length >= 8 && broken.length === 0, JSON.stringify(broken))

  // ── Οι τίτλοι των τριών ενοτήτων με οθόνη ως τρεις γραμμές ─────────────────────
  if (w >= 820) {
    // ΑΡΧΙΚΗ C: μία ενότητα με οθόνη (ο λογιστής)· υπενθυμίσεις και ενοίκια τα δείχνει το πάνελ.
    const heads = await p.evaluate(() => [...document.querySelectorAll('.hm-feat .hm-h2')].map(n => {
      const lh = parseFloat(getComputedStyle(n).lineHeight) || 40
      return Math.round(n.getBoundingClientRect().height / lh)
    }))
    ok(`οι τίτλοι των ενοτήτων μένουν ως 3 γραμμές (${label})`, heads.length === 1 && heads.every(a => a <= 3),
       `γραμμές ${JSON.stringify(heads)}`)
  }

  // ── Οι υπόλοιπες ερωτήσεις: ενιαία λίστα και δρόμος πίσω ────────────────
  const more = p.locator('details.lp-faq-more > summary')
  await more.scrollIntoViewIfNeeded()
  await more.click()
  await p.waitForTimeout(200)
  const faq = await p.evaluate(() => {
    const qs = [...document.querySelectorAll('#faq details.lp-faq:not(.lp-faq-more)')]
      .filter(n => n.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }))
    const sum = document.querySelector('details.lp-faq-more > summary')
    const sr = sum.getBoundingClientRect()
    return {
      count: qs.length,
      seam: Math.round(qs[5].getBoundingClientRect().top - qs[4].getBoundingClientRect().bottom),
      belowAll: sr.top >= qs[qs.length - 1].getBoundingClientRect().bottom - 1,
      // ΤΟ ΟΡΑΤΟ ΣΗΜΑ, ΟΧΙ ΟΛΟ ΤΟ textContent: το κουμπί κουβαλά και τα δύο
      // λεκτικά και το φύλλο στυλ κρύβει το ένα. Το textContent τα δίνει και τα
      // δύο κολλητά και ο έλεγχος θα κατηγορούσε σωστό κώδικα.
      label: [...sum.querySelectorAll('span')]
        .filter(sp => getComputedStyle(sp).display !== 'none' && !sp.className.includes('lp-plus'))
        .map(sp => sp.textContent.trim()).join(' '),
      visible: sr.height > 0,
    }
  })
  ok(`η λίστα ερωτήσεων μένει ενιαία (${label})`, faq.seam <= 2, `ραφή ${faq.seam}px`)
  ok(`το κουμπί κατεβαίνει κάτω από τις ${faq.count} ερωτήσεις (${label})`, faq.belowAll && faq.visible)
  ok(`και λέει πώς γυρνάς πίσω (${label})`, faq.label === 'Λιγότερες ερωτήσεις', `λέει «${faq.label}»`)

  // ── ΤΟ ΚΛΕΙΣΙΜΟ ΔΕΝ ΑΦΗΝΕΙ ΤΟΝ ΕΠΙΣΚΕΠΤΗ ΝΑ ΑΙΩΡΕΙΤΑΙ ───────────────────
  // Οι έξι κρυμμένες ερωτήσεις πιάνουν πάνω από μία οθόνη. Πριν, το native
  // <details> έκλεινε ΧΩΡΙΣ να κουνήσει το σκρολ: όποιος διάβαζε την
  // τελευταία ερώτηση και πατούσε «Λιγότερες ερωτήσεις» έμενε κρεμασμένος στο
  // κενό που άφησε το κείμενο που μόλις έφυγε, χωρίς σημείο αναφοράς στην
  // οθόνη. Προσομοιώνουμε ακριβώς αυτό: σκρολάρουμε στην τελευταία ερώτηση
  // πριν κλείσουμε.
  // ΣΤΗΝ ΚΟΡΥΦΗ ΤΗΣ ΟΘΟΝΗΣ, ΟΧΙ «ΑΝ ΧΡΕΙΑΖΕΤΑΙ» (17/11/2026). Με τη σελίδα
  // πιο κοντή η ανοιχτή λίστα χωρά σχεδόν ολόκληρη στα 820×1180: η τελευταία
  // ερώτηση ήταν ήδη ορατή, το scrollIntoViewIfNeeded δεν κουνούσε τίποτα και η
  // κορυφή της ενότητας έμενε στα −20, δηλαδή ο έλεγχος δεν δοκίμαζε κύλιση.
  // Ο αναγνώστης που διαβάζει την τελευταία ερώτηση την έχει ψηλά στην οθόνη.
  await p.locator('#faq details.lp-faq:not(.lp-faq-more)').last().evaluate(el => el.scrollIntoView({ block: 'start' }))
  const beforeShut = await p.evaluate(() => {
    const r = document.getElementById('faq').getBoundingClientRect()
    return { scrollY: window.scrollY, faqTop: Math.round(r.top) }
  })
  await more.click()
  await p.waitForTimeout(700) // ολοκλήρωση του smooth scroll
  const afterShut = await p.evaluate(() => {
    const r = document.getElementById('faq').getBoundingClientRect()
    return {
      scrollY: window.scrollY, faqTop: Math.round(r.top),
      // Πόσο ΜΠΟΡΕΙ να κυλήσει η σελίδα συνολικά: χωρίς αυτό, ο έλεγχος δεν
      // ξεχωρίζει το «δεν πήγε» από το «δεν γίνεται να πάει άλλο».
      max: Math.round(document.documentElement.scrollHeight - window.innerHeight),
    }
  })
  // ΤΟ ΜΕΤΡΟ ΕΙΝΑΙ Η ΚΟΡΥΦΗ ΤΗΣ ΕΝΟΤΗΤΑΣ, ΟΧΙ Η ΚΑΤΕΥΘΥΝΣΗ ΤΟΥ scrollY. Σε
  // στενότερες οθόνες η τελευταία ερώτηση δεν κάθεται πάντα στον πάτο του
  // παραθύρου όταν είναι ανοιχτή, οπότε το «πάει προς τα πάνω» δεν είναι
  // εγγυημένο — το «καταλήγει ΑΚΡΙΒΩΣ στην κορυφή της ενότητας» είναι.
  // ΟΤΑΝ Η ΣΕΛΙΔΑ ΤΕΛΕΙΩΝΕΙ, Η ΚΥΛΙΣΗ ΣΤΑΜΑΤΑ ΟΠΟΥ ΤΕΛΕΙΩΝΕΙ. Μετρημένο στα
  // 820 × 1180: μόλις κλείσουν οι έξι ερωτήσεις, κάτω από την ενότητα μένουν
  // 1172 εικονοστοιχεία, δηλαδή λιγότερα από ένα παράθυρο. Ο περιηγητής
  // κατεβάζει τη σελίδα ως τον πάτο της (scrollY 8721 = max 8721) και η κορυφή
  // της ενότητας σταματά στα 8. Δεν είναι αστοχία της κύλισης: είναι το τέλος
  // του εγγράφου και καμία υλοποίηση δεν μπορεί να πάει παρακάτω.
  //
  // Ο παλιός ισχυρισμός ζητούσε |faqTop| <= 4 πάντα, δηλαδή κάτι ανέφικτο σε
  // αυτό το παράθυρο και κοκκίνιζε μόνιμα σε σωστό κώδικα. Τώρα λέει αυτό που
  // πραγματικά εννοεί: η ενότητα ανεβαίνει στην κορυφή — ή, αν η σελίδα έχει
  // τελειώσει, όσο ψηλά την αφήνει το τέλος της και πάντα ορατή.
  const atBottom = afterShut.scrollY >= afterShut.max - 1
  const landed = atBottom
    ? afterShut.faqTop >= 0 && afterShut.faqTop <= 40
    : Math.abs(afterShut.faqTop) <= 4
  ok(`το κλείσιμο ξαναδείχνει την κορυφή της ενότητας (${label})`,
     landed && Math.abs(beforeShut.faqTop) > 40,
     `πριν κορυφή FAQ σε ${beforeShut.faqTop}px (scrollY ${beforeShut.scrollY}), μετά σε ${afterShut.faqTop}px ` +
     `(scrollY ${afterShut.scrollY}${atBottom ? ` = πάτος ${afterShut.max}` : `, από ${afterShut.max}`})`)
  // Επαναφορά, ώστε ο έλεγχος που ακολουθεί να ξεκινά ανοιχτό.
  await more.click()
  await p.waitForTimeout(200)

  // Και κλείνει πραγματικά.
  await more.click()
  await p.waitForTimeout(200)
  // ΓΙΑΤΙ `checkVisibility` ΚΑΙ ΟΧΙ ΜΕΤΡΗΜΑ ΚΟΜΒΩΝ Η ΥΨΟΥΣ. Ένα κλειστό <details>
  // ΔΕΝ βγάζει τα παιδιά του από το έγγραφο: ο Chrome τα κρύβει με
  // «content-visibility» πάνω στο ::details-content, οπότε συνεχίζουν να έχουν
  // κουτί 62 εικονοστοιχείων. Και το querySelectorAll και το getBoundingClientRect
  // απαντούν «έντεκα ορατές» σε λίστα που δείχνει πέντε.
  const shut = await p.evaluate(() => [...document.querySelectorAll('#faq details.lp-faq:not(.lp-faq-more)')]
    .filter(n => n.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })).length)
  ok(`κλείνοντας επιστρέφουν οι ${FAQ_VISIBLE} ερωτήσεις (${label})`, shut === FAQ_VISIBLE, `έμειναν ${shut}`)

  await p.close()
})

// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΙΚΟΝΑ ΤΟΥ ΠΡΟΪΟΝΤΟΣ ΔΙΑΒΑΖΕΤΑΙ ΣΕ ΚΑΘΕ LAPTOP
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΜΕΤΡΗΘΗΚΕ ΠΡΙΝ. Το πλαίσιο της ιστορίας μένει ~505px σε ΚΑΘΕ laptop
// (1280, 1366, 1440, 1512, 1680, 1920), αλλά η σειρά των δεικτών από μέσα του
// έχει 273: το πλευρικό μενού τρώει 150 και τα γεμίσματα άλλα 76. Τρία
// πλακίδια των 84 με ετικέτες που θέλουν 60, 84 και 75 σημαίνει ότι κόβονταν
// ΚΑΙ ΤΑ ΤΡΙΑ, στην πρώτη εικόνα του προϊόντος. Και το «92%» έβγαινε 7px έξω.
//
// ΚΑΙ ΓΙΑΤΙ ΜΕΤΡΙΟΥΝΤΑΙ ΓΡΑΜΜΕΣ ΚΑΙ ΟΧΙ ΜΟΝΟ ΚΟΨΙΜΟ. Η πρώτη διόρθωση έβαλε
// «overflow-wrap: anywhere»: τίποτα δεν κοβόταν πια, η μέτρηση έβγαινε πράσινη
// και η ετικέτα αποδιδόταν με ΕΝΑ ΓΡΑΜΜΑ ΑΝΑ ΣΕΙΡΑ. Ενας έλεγχος που ρωτά
// μόνο «κόπηκε;» δεν βλέπει το «διαβάζεται;».
await each([390, 430, 768, 820, 1024, 1280, 1366, 1440, 1512, 1920], async (w, ok) => {
  const p = await newPage()
  await p.setViewportSize({ width: w, height: 900 })
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  // ΠΡΑΓΜΑΤΙΚΑ ΣΤΙΓΜΙΟΤΥΠΑ ΑΠΟ 26/12/2026 (app/HomePhones.tsx). Ως τότε οι οθόνες ήταν
  // ζωγραφισμένες σε HTML (`.hm-screen`) και ο έλεγχος μετρούσε κομμένες ετικέτες
  // μέσα τους. Μια εικόνα δεν κόβει λέξεις· χαλά αλλιώς: δεν φορτώνει, παραμορφώνεται,
  // μεγεθύνεται πάνω από τα εικονοστοιχεία της ή βγαίνει έξω από τη στήλη της.
  // Κάθε ορατή εικόνα έρχεται στην οθόνη πρώτα, ώστε να φορτώσει (loading="lazy").
  for (const img of await p.locator('.hp-img').all()) {
    if (!(await img.isVisible())) continue
    await img.scrollIntoViewIfNeeded()
    await img.evaluate(el => el.complete && el.naturalWidth ? null : new Promise(res => { el.addEventListener('load', res, { once: true }); el.addEventListener('error', res, { once: true }); setTimeout(res, 4000) }))
  }
  const r = await p.evaluate(() => {
    const shots = [...document.querySelectorAll('.hp-img')].filter(el => el.getClientRects().length)
    // Ως τα 760 η οθόνη του λογιστή δεν δείχνεται (02/01/2027): έβγαινε κομμένη στη μέση,
    // τέταρτο τηλέφωνο στην ίδια κύλιση. Μένουν οι τρεις της σειράς, καμία λιγότερη.
    const want = innerWidth <= 760 ? 3 : 4
    if (shots.length !== want) return { bad: [`${shots.length} οθόνες της εφαρμογής αντί για ${want}`] }
    const bad = []
    for (const img of shots) {
      const b = img.getBoundingClientRect()
      const name = (img.getAttribute('src') || '').split('/').pop()
      if (!img.complete || !img.naturalWidth) { bad.push(`δεν φόρτωσε η ${name}`); continue }
      const ratio = img.naturalWidth / img.naturalHeight
      if (Math.abs(b.width / b.height - ratio) > 0.01) bad.push(`παραμορφωμένη ${name}: ${Math.round(b.width)}×${Math.round(b.height)}`)
      // Πιο πλατιά από το δηλωμένο πλάτος της σημαίνει θολή εικόνα.
      if (b.width > Number(img.getAttribute('width')) + 1) bad.push(`μεγεθυμένη ${name}: ${Math.round(b.width)}px`)
      if (b.width < 180) bad.push(`πολύ μικρή για να διαβαστεί ${name}: ${Math.round(b.width)}px`)
      // Μέσα στη στήλη της: η σειρά του κινητού κυλά στο πλάι, η σελίδα όχι.
      const strip = img.closest('.hp-row')
      const box = (strip && getComputedStyle(strip).overflowX !== 'visible' ? strip : document.documentElement).getBoundingClientRect()
      if (!strip && (b.right > box.right + 1 || b.left < box.left - 1)) bad.push(`έξω από τη σελίδα ${name}`)
      if (!img.getAttribute('alt') && img.getAttribute('aria-hidden') !== 'true') bad.push(`χωρίς περιγραφή ${name}`)
    }
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push(`οριζόντια κύλιση σελίδας ${document.documentElement.scrollWidth - innerWidth}px`)
    return { bad: [...new Set(bad)] }
  })
  ok(`η εικόνα του προϊόντος διαβάζεται στα ${w}`, !r || r.bad.length === 0, r ? r.bad.slice(0, 3).join(' · ') : '')
  await p.close()
})

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΕΣΣΕΡΙΣ ΚΑΡΤΕΣ ΠΑΚΕΤΟΥ ΖΥΓΙΖΟΥΝ ΣΕ ΚΑΘΕ ΠΛΑΤΟΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΜΕΤΡΗΘΗΚΕ ΠΡΙΝ (πραγματικό Chromium, Αύγουστος 2026):
//
//   861 ως 1020  τρεις στήλες για τέσσερα πακέτα, δηλαδή 3+1. Στα 900: ύψη
//                450/450/450/376, το κουμπί του τέταρτου 388px πιο κάτω από
//                των άλλων και η τιμή του 463px πιο κάτω.
//   ως 860       το καρουζέλ ήταν «display: flex», που σβήνει το subgrid των
//                καρτών. Ισοϋψείς κάρτες με ΤΙΠΟΤΑ στοιχισμένο μέσα τους: η
//                τιμή ξεκινούσε 28px πιο κάτω σε άλλο πακέτο απ' ό,τι σε άλλο,
//                γιατί η υπότιτλη φράση σπάει σε δύο σειρές μόνο σε μερικά.
//
// Η ΣΥΓΚΡΙΣΗ ΓΙΝΕΤΑΙ ΑΝΑ ΣΕΙΡΑ ΚΑΡΤΩΝ. Σε διάταξη 2+2 οι δύο σειρές έχουν
// φυσιολογικά άλλο ύψος στη σελίδα και τις χωρίζει κενό: ένας έλεγχος που
// συνέκρινε και τις τέσσερις μαζί θα κοκκίνιζε σε σωστή διάταξη.
//
// ΝΕΑ ΑΡΧΙΚΗ (06/12/2026): τα πακέτα είναι τέσσερα πλακίδια (`.hm-plans`) με
// όνομα, τιμή και υπότιτλο· ο πλήρης τιμοκατάλογος ζει στο /paketa. Ο έλεγχος
// μένει ο ίδιος: ίσα ύψη και τιμές στην ίδια γραμμή ανά σειρά, καμία μισή σειρά.
const PLAN_WIDTHS = [390, 430, 768, 820, 834, 860, 900, 960, 1020, 1024, 1112, 1180, 1280, 1440]
await each(PLAN_WIDTHS, async (w, ok) => {
  const p = await newPage()
  await p.setViewportSize({ width: w, height: 1000 })
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.locator('.hm-plans').scrollIntoViewIfNeeded()
  const r = await p.evaluate(() => {
    const g = document.querySelector('.hm-plans')
    if (!g) return null
    const rows = new Map()
    for (const c of g.children) {
      const b = c.getBoundingClientRect()
      const price = c.querySelector('.hm-plan-price')?.getBoundingClientRect()
      const key = Math.round(b.top)
      if (!rows.has(key)) rows.set(key, [])
      rows.get(key).push({ h: b.height, price: price?.top ?? 0 })
    }
    const spread = a => Math.max(...a) - Math.min(...a)
    let worst = 0, what = ''
    for (const [, cs] of rows) {
      for (const [name, get] of [['ύψος', c => c.h], ['τιμή', c => c.price]]) {
        const d = spread(cs.map(get))
        if (d > worst) { worst = d; what = name }
      }
    }
    return { per: [...rows.values()].map(cs => cs.length), rows: rows.size, worst: Math.round(worst), what, n: g.children.length }
  })
  ok(`τα πακέτα ζυγίζουν στα ${w} (${r?.rows} ${r?.rows === 1 ? 'σειρά' : 'σειρές'})`,
    // A4: τέσσερις σειρές, πρώτο το πακέτο χωρίς συνδρομή και μετά τα τρία πληρωμένα.
    !!r && r.n === 4 && r.worst <= 1, r ? `${r.what} ${r.worst}px` : 'δεν βρέθηκαν κάρτες')
  // ΚΑΜΙΑ ΟΡΦΑΝΗ ΚΑΡΤΑ: ζητούνται ΙΣΕΣ σειρές, όχι τέλεια διαίρεση (3+1 διαιρείται).
  ok(`και καμία σειρά δεν μένει μισή στα ${w}`, !!r && new Set(r.per).size === 1,
    r ? `σειρές ${r.per.join('+')}` : '')
  await p.close()
})

// ═══ ΤΙΤΛΟΣ ΣΕ ΜΙΑ ΓΡΑΜΜΗ, ΛΕΖΑΝΤΑ ΣΕ ΔΥΟ ═════════════════════════════════
// Απόφαση ιδιοκτήτη (26.09.2026, με φωτογραφίες): στη Συμβατότητα ο τίτλος κάθε
// κελιού σε ΜΙΑ γραμμή και η λεζάντα σε ΔΥΟ το πολύ· στις Δυνατότητες η λεζάντα
// σε ΔΥΟ το πολύ. Ήταν τίτλος δύο γραμμών και λεζάντες τριών, οπότε ο πίνακας
// διαβαζόταν ανώμαλος. Μετριέται στα πλάτη όπου οι στήλες είναι πλήρεις.
await each([1280, 1440, 1920], async (w, ok) => {
  const p = await newPage()
  await p.setViewportSize({ width: w, height: 1000 })
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  const lines = await p.evaluate(() => {
    const n = el => { const lh = parseFloat(getComputedStyle(el).lineHeight) || 20; return Math.round(el.getBoundingClientRect().height / lh) }
    const txt = el => el.textContent.replace(/\u00ad/g, '').slice(0, 30)
    const bad = []
    // ΝΕΑ ΑΡΧΙΚΗ (06/12/2026): το «όσα δεν βρήκαμε αλλού» και τα τρία βήματα.
    // v7: τα τρία βήματα του «Πώς δουλεύει» (στη θέση των δύο πινάκων).
    document.querySelectorAll('.hm-step-t').forEach(el => { if (n(el) > 1) bad.push(`τίτλος «${txt(el)}» ${n(el)} γραμμές`) })
    document.querySelectorAll('.hm-step-d').forEach(el => { if (n(el) > 3) bad.push(`λεζάντα «${txt(el)}» ${n(el)} γραμμές`) })
    return { bad, count: document.querySelectorAll('.hm-step-t, .hm-step-d').length }
  })
  ok(`τίτλοι βημάτων σε μία γραμμή, λεζάντες ως τρεις, στα ${w}`, lines.count >= 6 && lines.bad.length === 0, lines.bad.join(' · ') || `${lines.count} στοιχεία`)
  // (Ο έλεγχος «οι κάρτες μέσα στα τηλέφωνα γεμίζουν την οθόνη» έφυγε στις 26/12/2026 μαζί με
  // τα ζωγραφισμένα τηλέφωνα: οι οθόνες είναι πλέον εικόνες και κρίνονται πιο πάνω.)
  await p.close()
})

// ═══ ΤΟ ΜΕΝΟΥ ΤΟΥ ΤΗΛΕΦΩΝΟΥ ΦΤΑΝΕΙ ΣΤΟΥΣ ΥΠΟΛΟΓΙΣΜΟΥΣ (#289, 12.10.2026) ════
// Το φύλλο κρατούσε Οδηγοί, Τιμές και Σύνδεση· οι υπολογιστές και το «Ποιοι
// είμαστε» ζούσαν μόνο στο υποσέλιδο. Η λίστα δεν γράφεται εδώ: συγκρίνεται
// με τη στήλη «Υπολογισμοί» του υποσέλιδου της ίδιας σελίδας. Η αρχική έχει
// κολλητή κεφαλίδα, οπότε το φύλλο πρέπει να χωρά στην οθόνη και να κυλά μόνο
// του· ο υπολογιστής έχει κεφαλίδα στη ροή. Στα 320 κρίνεται και το πλάτος.
// Με το πλαίσιο cookies ήδη αναγνωρισμένο: η κεφαλίδα στην κορυφή, όπως τη
// βλέπει όποιος επιστρέφει (για την πρώτη επίσκεψη βλ. globals.css, .pub-menu-sheet).
await each(['/', '/ypologismos-enfia'].flatMap(path => [[320, 568], [390, 844]].map(([w, h]) => [path, w, h])), async ([path, w, h], ok) => {
  const p = await newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
  await p.addInitScript(SEED_CONSENT)
  await p.goto(BASE + path, { waitUntil: 'networkidle' })
  await p.locator('.pub-menu-btn').first().click()
  await p.waitForTimeout(250)
  const m = await p.evaluate(() => {
    const sheet = document.querySelector('.pub-menu[open] .pub-menu-sheet')
    if (!sheet) return null
    const hrefs = [...sheet.querySelectorAll('a')].map(a => a.getAttribute('href'))
    const col = [...document.querySelectorAll('footer .lp-footcol')].find(c => /Υπολογισμοί/.test(c.firstElementChild?.textContent || ''))
    const tools = col ? [...col.querySelectorAll('a')].map(a => a.getAttribute('href')) : []
    const r = sheet.getBoundingClientRect()
    sheet.scrollTop = sheet.scrollHeight
    // Ο ΤΕΛΕΥΤΑΙΟΣ ΣΥΝΔΕΣΜΟΣ ΤΟΥ ΦΥΛΛΟΥ, όχι ο τελευταίος της πρώτης ομάδας: το
    // `li:last-child a` έπιανε το πρώτο `li` που είναι τελευταίο στη λίστα του,
    // δηλαδή το τέλος των υπολογισμών. Με οκτώ υπολογισμούς αυτό ανεβαίνει έξω
    // από το φύλλο όταν κυλήσει στο τέλος: ο έλεγχος κοκκίνιζε ενώ ο
    // πραγματικά τελευταίος σύνδεσμος φαινόταν (28/10/2026).
    const last = [...sheet.querySelectorAll('li a')].at(-1).getBoundingClientRect()
    const cut = [...sheet.querySelectorAll('a')].filter(a => a.scrollWidth > a.clientWidth + 1).map(a => a.textContent)
    return { hrefs, tools, left: r.left, right: r.right, bottom: r.bottom, vw: innerWidth, vh: innerHeight,
      lastIn: last.bottom <= r.bottom + 1 && last.top >= r.top - 1, cut, page: document.documentElement.scrollWidth }
  })
  const at = `${path} στα ${w}×${h}`
  ok(`μενού ανοίγει: ${at}`, !!m)
  if (!m) { await p.close(); return }
  ok(`κάθε υπολογισμός του υποσέλιδου στο μενού: ${at}`, m.tools.length >= 4 && m.tools.every(t => m.hrefs.includes(t)), `λείπουν ${m.tools.filter(t => !m.hrefs.includes(t)).join(', ')}`)
  ok(`«Ποιοι είμαστε» στο μενού: ${at}`, m.hrefs.includes('/trust'))
  ok(`φύλλο μέσα στην οθόνη: ${at}`, m.left >= 0 && m.right <= m.vw && m.bottom <= m.vh, `${Math.round(m.left)}–${Math.round(m.right)} × ως ${Math.round(m.bottom)} σε ${m.vw}×${m.vh}`)
  ok(`ο τελευταίος σύνδεσμος φτάνεται με κύλιση: ${at}`, m.lastIn)
  ok(`κανένας σύνδεσμος κομμένος: ${at}`, m.cut.length === 0, m.cut.join(' · '))
  ok(`χωρίς οριζόντια κύλιση με ανοιχτό μενού: ${at}`, m.page <= m.vw, `${m.page} > ${m.vw}`)
  await p.close()
})

// ═══ Η ΑΡΧΙΚΗ ΔΕΝ ΞΑΝΑΜΑΚΡΑΙΝΕΙ ════════════════════════════════════════════
// ΤΙ ΜΕΤΡΗΘΗΚΕ (17/11/2026). Η σελίδα ήταν 10.640 ύψος στα 1.440 και 13.631 στα
// 390: δώδεκα ενότητες με κενό 80, μια ιστορία τριών βημάτων των 58vh, δύο
// ενότητες που έλεγαν το μήνυμα της διπλανής τους. Μετά τη σύμπτυξη ήταν 7.433
// και 10.405 (−30% και −24%). Το ταβάνι κρατά λίγο περιθώριο για μια γραμμή
// κειμένου παραπάνω· όχι για νέα ενότητα. Μετά το πέρασμα κειμένου της ίδιας
// μέρας («όχι πολλά λόγια, μόνο ουσία») έπεσε σε 7.306 και 9.887 και το ταβάνι
// κατέβηκε μαζί. Όποιος προσθέσει ενότητα, βγάζει ή
// συμπτύσσει μια άλλη ή ανεβάζει το ταβάνι εδώ, με σημείωση γιατί.
// Στις 23/11/2026 βγήκαν οι κάρτες «Υπολογισμοί / Οδηγοί» κάτω από τον
// υπολογιστή (τους ίδιους συνδέσμους έχει το υποσέλιδο): 7.038 και 9.289· το
// ταβάνι κατέβηκε μαζί, με το ίδιο περιθώριο των ~200.
// Στις 07/12/2026 η νέα αρχική πρόσθεσε τη στοίβα σε βάθος και τους
// αυτοματισμούς και έβγαλε την ενότητα myDATA (μπήκε στους αυτοματισμούς):
// 7.465 και 9.752, με τον επιλογέα αναγνώστη στο hero. Ζητήθηκαν από τον
// ιδιοκτήτη· το ταβάνι ανεβαίνει με το ίδιο περιθώριο των ~200.
// Η v5 της ίδιας μέρας έβγαλε τη στοίβα (το Ε9 σε βάθος το δείχνει πια το hero):
// περίπου 6.700 και 7.900. Το ταβάνι γυρνά στις τιμές πριν από τη νέα αρχική.
const HEIGHT_CEILING = { 1440: 7250, 390: 9500 }
await each([[1440, 900], [390, 844]], async ([w, h], ok) => {
  const p = await newPage({ viewport: { width: w, height: h } })
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 30)) }
    window.scrollTo(0, 0)
  })
  const tall = await p.evaluate(() => document.documentElement.scrollHeight)
  ok(`η αρχική δεν ξεπερνά τα ${HEIGHT_CEILING[w]} ύψος στα ${w}`, tall <= HEIGHT_CEILING[w], `${tall}`)
  await p.close()
})

// ═══ ΚΑΝΕΝΑ ΚΕΙΜΕΝΟ ΚΑΙ ΚΑΜΙΑ ΚΑΡΤΑ ΠΑΝΩ ΣΕ ΑΛΛΗ (v6, 07/12/2026) ═════════════
// Οκτώ πλάτη, σε ηρεμία και σε τρία σημεία της κύλισης (εκεί όπου οι ενότητες
// είναι στη μέση της εισόδου τους). Δύο περάσματα ανά θέση: «διάταξη» χωρίς
// μετασχηματισμούς και «ζωγραφική» όπως φαίνεται. Τα κριτήρια: scripts/lib/overlap.mjs.
await each([320, 360, 390, 430, 768, 1024, 1280, 1440], async (w, ok) => {
  const mobile = w < 768
  const p = await newPage({ viewport: { width: w, height: mobile ? 800 : 900 }, isMobile: mobile, hasTouch: mobile })
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.addStyleTag({ content: '.lp-reveal { content-visibility: visible !important; }' })
  const H = await p.evaluate(() => document.documentElement.scrollHeight)
  const found = new Set()
  for (const [i, y] of [0, .25, .5, .75].entries()) {
    await p.evaluate(y => window.scrollTo(0, y), Math.round(H * y))
    await p.waitForTimeout(i === 0 ? 2600 : 350)
    for (const f of await p.evaluate(overlapProbe, ['paint', CARDS])) found.add(`ζωγραφική@${y}: ${f}`)
    const tag = await p.addStyleTag({ content: FLATTEN_CSS })
    for (const f of await p.evaluate(overlapProbe, ['layout', CARDS])) found.add(`διάταξη: ${f}`)
    await tag.evaluate(n => n.remove())
  }
  const list = [...found]
  ok(`τίποτα δεν πατά πάνω σε τίποτα στα ${w}`, list.length === 0, list.slice(0, 6).join(' · ') + (list.length > 6 ? ` … +${list.length - 6}` : ''))
  await p.close()
})

await browser.close()
console.log(`\nΑρχική σελίδα, θέμα ${MODE === 'light' ? 'φωτεινό' : 'σκούρο'} — ${pass} πέρασαν, ${fail} απέτυχαν`)
process.exit(fail ? 1 : 0)
