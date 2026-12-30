#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΔΗΜΟΣΙΑ ΕΡΓΑΛΕΙΑ ΧΩΡΙΣ ΠΟΝΤΙΚΙ ΚΑΙ ΧΩΡΙΣ ΜΑΤΙΑ
// ─────────────────────────────────────────────────────────────────────────
// ΔΥΟ ΑΣΤΟΧΙΕΣ ΠΟΥ ΒΡΕΘΗΚΑΝ ΜΕ ΜΕΤΡΗΣΗ, ΤΟΝ ΑΥΓΟΥΣΤΟ 2026:
//
//   1. ΚΑΝΕΝΑ αποτέλεσμα δεν ανακοινωνόταν. Με MutationObserver μετρήθηκαν 18
//      ως 61 αλλαγές κειμένου ανά σελίδα καθώς πληκτρολογεί ο χρήστης και
//      ΜΗΔΕΝ μέσα σε ζωντανή περιοχή. Ο τυφλός χρήστης έγραφε το ενοίκιό του
//      και δεν μάθαινε ποτέ τον φόρο — δηλαδή η σελίδα δεν έκανε τίποτα γι'
//      αυτόν, ενώ ΟΛΟΚΛΗΡΗ η σελίδα είναι το αποτέλεσμα.
//
//   2. Δεκαεπτά πεδία σε τέσσερις σελίδες είχαν inline `outline: 'none'`, που
//      νικά το :focus-visible του globals.css. Μετρημένο με το πεδίο
//      εστιασμένο: outlineWidth 0px, boxShadow none, εικόνα ΤΑΥΤΟΣΗΜΗ με την
//      ανεστίαστη. Ο χρήστης πληκτρολογίου δεν έβλεπε πού βρίσκεται.
//
// ΓΙΑΤΙ ΤΟ ΤΕΣΤ ΣΥΓΚΡΙΝΕΙ ΟΘΟΝΗ ΜΕ ΑΝΑΚΟΙΝΩΣΗ. Μια ζωντανή περιοχή που λέει
// ΚΑΤΙ δεν αρκεί: αν πει άλλο νούμερο από αυτό που δείχνει η οθόνη, είναι
// χειρότερη από το να σωπαίνει. Ελέγχεται ότι το ποσό που ακούγεται είναι
// ΤΟ ΙΔΙΟ με αυτό που διαβάζεται.
//
// ΔΕΝ ΤΡΕΧΕΙ ΣΤΟ CI: χρειάζεται ζωντανό server και browser.
//     npm run build && npx next start -p 3100
//     node scripts/e2e-a11y.mjs
// ═══════════════════════════════════════════════════════════════════════════
import { chromePath } from './lib/chrome.mjs';
import { createRequire } from 'node:module'
import { SEED_CONSENT } from './lib/consent.mjs'
import { pool } from './lib/sweep.mjs'
const require = createRequire(import.meta.url)
let pkg
try { pkg = require('playwright-core') }
catch { console.error('Λείπει το playwright-core. Τρέξε: npm i -D playwright-core'); process.exit(2) }
const { chromium } = pkg

const B = process.env.E2E_BASE || 'http://localhost:3100'

/** Κάθε σελίδα, με το χειριστήριο που οδηγείται και το ποσό που πρέπει να ακουστεί. */
const PAGES = [
  // Η αρχική δεν έχει πια υπολογιστή (νέα σχεδίαση 06/12/2026): ο ίδιος
  // υπολογισμός απόδοσης ζει στο /kathari-apodosi, που μετριέται πιο κάτω.
  { path: '/ypologismos-forou-enoikion', what: 'φόρος ενοικίων' },
  { path: '/ypologismos-enfia',          what: 'ΕΝΦΙΑ' },
  { path: '/vraxyxronia-i-makroxronia',  what: 'βραχυχρόνια ή μακροχρόνια' },
  { path: '/kathari-apodosi',            what: 'καθαρή απόδοση' },
  // Με επιτόκιο στη διεύθυνση: χωρίς τιμή αγοράς (τοπικό build) το πεδίο
  // ξεκινά κενό και δεν θα υπήρχε δόση να ακουστεί.
  { path: '/ypologismos-stegastikou-daneiou?epitokio=3%2C5', what: 'δόση στεγαστικού' },
  { path: '/sygkrisi-timologion-revmatos', what: 'σύγκριση ρεύματος' },
  { path: '/anaprosarmogi-enoikiou',     what: 'αναπροσαρμογή ενοικίου' },
  { path: '/exoda-agoras-akinitou', what: 'έξοδα αγοράς' },
  { path: '/ypologismos-ekptosis-anakainisis', what: 'έκπτωση ανακαίνισης' },
  { path: '/symplirosi-e2', what: 'συμπλήρωση Ε2' },
]

/** Ολα τα ποσά και ποσοστά ενός κειμένου, ώστε να συγκριθούν οθόνη και φωνή. */
// Και τα ακέραια ευρώ («1.020€»): η σύγκριση βραχυχρόνιας και μακροχρόνιας τα
// γράφει χωρίς λεπτά, στην οθόνη και στην ανακοίνωση.
const figures = t => [...String(t).matchAll(/[\d.]+(?:,\d{2})?\s*(?:€|%)/g)].map(m => m[0].replace(/\s+/g, ' '))

let pass = 0, fail = 0
const bad = n => { fail++; console.log('  ✗ ' + n) }
const ok = (n, c) => c ? pass++ : bad(n)

const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || chromePath(),
  args: ['--no-sandbox'],
})

// ΠΑΡΑΛΛΗΛΑ (24/12/2026): οι σελίδες είναι ανεξάρτητες (δικό τους context
// η καθεμία) και τρέχουν σε θέσεις του `pool` (scripts/lib/sweep.mjs). Το
// `ok` μέσα κρατά τα αποτελέσματα κάθε σελίδας· μετρώνται μετά, στη σειρά της
// λίστας. Τα 1.100 χιλιοστά μετά την πληκτρολόγηση ΜΕΝΟΥΝ: είναι η παύση
// μετά την οποία η σελίδα ανακοινώνει το αποτέλεσμα (components/LiveResult.tsx),
// δηλαδή συμπεριφορά του προϊόντος που ελέγχεται, όχι αναμονή φόρτωσης.
for (const got of await pool(PAGES, async (pg) => {
  const got = []
  const ok = (n, c) => got.push([n, c])
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, locale: 'el-GR' })
  const p = await ctx.newPage()
  await p.addInitScript(SEED_CONSENT)
  await p.goto(B + pg.path, { waitUntil: 'networkidle' })

  // ΟΤΑΝ Η ΠΕΡΙΟΧΗ ΛΕΙΠΕΙ, ΤΟ ΤΕΣΤ ΤΟ ΛΕΕΙ — ΔΕΝ ΣΚΑΕΙ. Η πρώτη εκδοχή
  // περίμενε το στοιχείο και πέθαινε με TimeoutError, κρύβοντας ποιο ακριβώς
  // πράγμα λείπει και σταματώντας τον έλεγχο των υπόλοιπων σελίδων.
  // ══════════════════════════════════════════════════════════════════════
  // Η ΓΛΩΣΣΑ ΤΟΥ ΕΓΓΡΑΦΟΥ ΚΡΙΝΕΙ ΤΟΝ ΤΟΝΟ ΣΤΑ ΚΕΦΑΛΑΙΑ
  //
  // Δεκάδες ετικέτες γράφονται πεζές και τις κεφαλαιοποιεί το CSS. Οτι ο
  // περιηγητής αφαιρεί τον ελληνικό τόνο στα κεφαλαία ΔΕΝ είναι ιδιότητα του
  // κειμένου: είναι κανόνας που εφαρμόζεται ΜΟΝΟ όταν το έγγραφο δηλώνει
  // ελληνικά. Ενα `lang` που θα έφευγε από το app/layout.tsx θα γέμιζε
  // ολόκληρη την εφαρμογή με «ΌΡΟΦΟΣ» και «ΈΤΟΣ ΚΑΤΑΣΚΕΥΉΣ», σιωπηλά, χωρίς
  // να αλλάξει ούτε ένας χαρακτήρας σε κανένα αρχείο κειμένου. Ο φύλακας
  // guard-uppercase-tonos ελέγχει τις ΓΡΑΜΜΕΝΕΣ συμβολοσειρές και δεν μπορεί
  // να δει αυτό.
  //
  // ΚΑΙ ΕΙΝΑΙ ΚΑΙ ΠΡΟΣΒΑΣΙΜΟΤΗΤΑ: χωρίς γλώσσα, ο αναγνώστης οθόνης διαβάζει
  // ελληνικά με αγγλική προφορά (WCAG 3.1.1).
  ok(`${pg.what}: το έγγραφο δηλώνει ελληνικά`,
    (await p.evaluate(() => document.documentElement.lang)) === 'el')

  const live = p.locator('[aria-live="polite"].sr-only').first()
  const hasLive = await live.count() > 0
  ok(`${pg.what}: υπάρχει ζωντανή περιοχή`, hasLive)

  // Η αρχική οδηγείται με ολισθητές, οι υπολογιστές με πεδία: το σενάριο
  // προσαρμόζεται στο χειριστήριο που υπάρχει, αντί να υποθέτει.
  const inp = p.locator('input:not([type=hidden]):not([type=checkbox])').first()
  const kind = await inp.getAttribute('type')
  if (kind === 'range') { await inp.focus(); for (let i = 0; i < 6; i++) await p.keyboard.press('ArrowRight') }
  else { await inp.fill(''); await inp.pressSequentially('1234', { delay: 30 }) }
  await p.waitForTimeout(1100)

  const said = hasLive ? ((await live.textContent()) || '').trim() : ''
  ok(`${pg.what}: το αποτέλεσμα ανακοινώνεται`, said.length > 0)

  // ΟΘΟΝΗ ΚΑΙ ΦΩΝΗ ΛΕΝΕ ΤΟ ΙΔΙΟ. Καθε ποσό της ανακοίνωσης πρέπει να υπάρχει
  // αυτούσιο στην οθόνη· αλλιώς ο ένας χρήστης ακούει άλλα νούμερα από όσα
  // βλέπει ο άλλος.
  const screen = await p.locator('body').innerText()
  const heard = figures(said)
  const onScreen = new Set(figures(screen))
  ok(`${pg.what}: η ανακοίνωση περιέχει ποσά`, heard.length > 0)
  const drift = heard.filter(f => !onScreen.has(f))
  ok(`${pg.what}: κάθε ποσό που ακούγεται φαίνεται και στην οθόνη${drift.length ? ' — λείπει ' + drift.join(', ') : ''}`, drift.length === 0)

  // Η ΕΣΤΙΑΣΗ ΦΑΙΝΕΤΑΙ, ΣΕ ΚΑΘΕ ΠΕΔΙΟ ΤΗΣ ΣΕΛΙΔΑΣ.
  const fields = p.locator('input:not([type=hidden]):not([type=checkbox]):not([type=range])')
  const n = await fields.count()
  let blind = 0
  for (let i = 0; i < n; i++) {
    const f = fields.nth(i)
    // ΠΕΔΙΟ ΣΕ ΚΛΕΙΣΤΟ <details> (η αξία του εκκαθαριστικού στον ΕΝΦΙΑ): δεν παίρνει
    // εστίαση ώσπου να ανοίξει· ο χρήστης του πληκτρολογίου το ανοίγει πρώτα.
    await f.evaluate(el => { const d = el.closest('details'); if (d) d.open = true })
    await f.focus()
    // ΤΟ ΠΕΔΙΟ ΖΩΓΡΑΦΙΖΕΤΑΙ ΠΡΙΝ ΚΡΙΘΕΙ. Οι ενότητες της αρχικής έχουν
    // `content-visibility: auto`: έξω από την οθόνη δεν ζωγραφίζονται και η
    // εστίαση τις ξυπνά στο ΕΠΟΜΕΝΟ καρέ. Στο CI το μέτρημα έπεφτε πότε πριν
    // πότε μετά (ο διακόπτης των πακέτων πέρασε στη μία εκτέλεση, κόπηκε στην
    // επόμενη χωρίς αλλαγή). Κύλιση και δύο καρέ: ό,τι βλέπει ο χρήστης του
    // πληκτρολογίου, που το πεδίο του έρχεται πρώτα στην οθόνη.
    await f.scrollIntoViewIfNeeded()
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    // ΚΡΥΦΟ ΧΕΙΡΙΣΤΗΡΙΟ, ΟΡΑΤΗ ΕΤΙΚΕΤΑ. Ο διακόπτης «Χωρίς βοηθό / Με τη Νόα»
    // είναι δύο κουμπιά επιλογής με opacity 0· αυτό που βλέπει το μάτι είναι
    // οι ετικέτες τους, οπότε εκεί ζει και το σημάδι εστίασης. Περίγραμμα
    // πάνω σε αόρατο στοιχείο δεν το βλέπει κανείς: για τέτοιο πεδίο μετράει
    // η ετικέτα του, ποτέ ένα σημάδι που δεν φαίνεται. Ενα ορατό πεδίο κρίνεται
    // όπως πάντα, μόνο από τον εαυτό του.
    const seen = await f.evaluate(el => {
      const mark = e => {
        const c = getComputedStyle(e)
        return (parseFloat(c.outlineWidth) > 0 && c.outlineStyle !== 'none') || (c.boxShadow && c.boxShadow !== 'none')
      }
      const c = getComputedStyle(el)
      const invisible = parseFloat(c.opacity) === 0 || el.getBoundingClientRect().width <= 1
      if (!invisible) return mark(el)
      return [...(el.labels || [])].some(l => l.getClientRects().length > 0 && mark(l))
    })
    if (!seen) blind++
  }
  ok(`${pg.what}: και τα ${n} πεδία δείχνουν την εστίαση${blind ? ` — ${blind} χωρίς σημάδι` : ''}`, blind === 0)
  await ctx.close()
  return got
}, { floor: 4 })) for (const [n, c] of got) ok(n, c)

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΣΕΛΙΔΕΣ ΣΥΝΔΕΣΗΣ ΚΑΙ ΕΓΓΡΑΦΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Μετρημένες αστοχίες, Αύγουστος 2026: καμία περιοχή <main>, κανένας σύνδεσμος
// παράκαμψης και —η χειρότερη— το κουμπί «Ξεκίνα τη δοκιμή» ήταν `disabled`,
// δηλαδή ΕΞΩ από τη σειρά Tab. Ο χρήστης πληκτρολογίου διέσχιζε όλη τη φόρμα
// και έβγαινε χωρίς να το συναντήσει· πατώντας Enter δεν γινόταν τίποτα και
// δεν λεγόταν τίποτα. Η εγγραφή έμοιαζε χαλασμένη.
// ═══════════════════════════════════════════════════════════════════════════
for (const path of ['/login', '/signup']) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1200 }, locale: 'el-GR' })
  const p = await ctx.newPage()
  await p.addInitScript(SEED_CONSENT)
  await p.goto(B + path, { waitUntil: 'networkidle' })
  const land = await p.evaluate(() => ({
    mains: document.querySelectorAll('main').length,
    skips: document.querySelectorAll('a[href^="#"]').length,
  }))
  ok(`${path}: μία περιοχή <main>`, land.mains === 1)
  ok(`${path}: σύνδεσμος παράκαμψης`, land.skips >= 1)
  await ctx.close()
}

{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1200 }, locale: 'el-GR' })
  const p = await ctx.newPage()
  await p.addInitScript(SEED_CONSENT)
  await p.goto(B + '/signup', { waitUntil: 'networkidle' })
  // Το κουμπί της φόρμας, όχι μια κλάση: έγινε το κοινό Btn και η κλάση
  // `auth-cta` έφυγε μαζί με το χειροποίητο «χάπι».
  const SUBMIT = 'main form button[type="submit"]'
  const cta = p.locator(SUBMIT)

  // ΤΟ ΚΟΥΜΠΙ ΕΙΝΑΙ ΚΑΝΟΝΙΚΟ. Ούτε `disabled` (βγαίνει από το Tab) ούτε
  // `aria-disabled` (ο αναγνώστης το λέει «μη διαθέσιμο» και δεν το πατά).
  ok('εγγραφή: το κουμπί δεν είναι ανενεργό', await cta.getAttribute('disabled') === null && await cta.getAttribute('aria-disabled') === null)

  await p.locator('body').click({ position: { x: 5, y: 5 } })
  let reached = false
  for (let i = 0; i < 40 && !reached; i++) {
    await p.keyboard.press('Tab')
    reached = await p.evaluate((sel) => document.activeElement?.matches(sel) === true, SUBMIT)
  }
  ok('εγγραφή: το Tab φτάνει στο κουμπί', reached)

  const why = ((await p.locator('#su-cta-why').textContent()) || '').trim()
  ok('εγγραφή: ο λόγος λέγεται πριν το πάτημα', why.length > 0)
  ok('εγγραφή: το κουμπί δείχνει στον λόγο', await cta.getAttribute('aria-describedby') === 'su-cta-why')

  // ΤΟ ΠΕΔΙΟ ΚΩΔΙΚΟΥ ΔΕΝ ΔΕΙΧΝΕΙ ΣΕ ΑΝΥΠΑΡΚΤΟ ΣΤΟΧΟ. Η σπασμένη αναφορά δεν
  // αγνοείται: καταπίνει και το placeholder, οπότε πριν την πληκτρολόγηση δεν
  // ακουγόταν ΚΑΝΕΝΑΣ κανόνας κωδικού.
  // ΣΕ ΚΑΘΑΡΗ ΣΕΛΙΔΑ. Η πλοήγηση με Tab παραπάνω περνά ΜΕΣΑ από το πεδίο
  // κωδικού, οπότε το `pwTouched` έχει ήδη ανάψει: ο έλεγχος «πριν αγγίξει
  // κανείς το πεδίο» πρέπει να γίνει σε σελίδα που δεν την άγγιξε κανείς.
  {
    const fresh = await ctx.newPage()
    await fresh.goto(B + '/signup', { waitUntil: 'networkidle' })
    // Από 23/12/2026 ο κανόνας φαίνεται πριν από την πληκτρολόγηση (#su-pw-rule),
    // οπότε το πεδίο ΕΧΕΙ περιγραφή: κάθε id της πρέπει να υπάρχει και να λέει τον κανόνα.
    const ids = ((await fresh.locator('#su-password').getAttribute('aria-describedby')) || '').split(/\s+/).filter(Boolean)
    const targets = await Promise.all(ids.map(id => fresh.locator(`#${id}`).count()))
    const told = (await Promise.all(ids.map(id => fresh.locator(`#${id}`).textContent().catch(() => '')))).join(' ')
    ok('εγγραφή: πριν από την πληκτρολόγηση η περιγραφή δείχνει σε υπαρκτό στόχο με τον κανόνα',
      ids.length > 0 && targets.every(n => n === 1) && /10/.test(told) && /σύμβολο/.test(told))
    await fresh.close()
  }

  const pwField = p.locator('#su-password')
  await pwField.fill('Ab1!')
  await p.waitForTimeout(300)
  ok('εγγραφή: η περιγραφή δείχνει σε υπαρκτό στόχο',
    await pwField.getAttribute('aria-describedby') === 'su-pw-req' && await p.locator('#su-pw-req').count() === 1)

  // ΥΠΟΒΟΛΗ ΧΩΡΙΣ ΣΥΓΚΑΤΑΘΕΣΗ: ΕΞΗΓΕΙΤΑΙ, ΜΙΑ ΦΟΡΑ, ΣΤΑ ΕΛΛΗΝΙΚΑ. Ο ιδιοκτήτης
  // δεν έχει πια κουτί Όρων (αποδοχή με το πάτημα, 13/11/2026). Το μόνο
  // υποχρεωτικό κουτί που μένει είναι οι όροι επεξεργασίας του γραφείου.
  await p.getByRole('button', { name: 'Λογαριασμός γραφείου' }).click()
  await p.waitForTimeout(300)
  await p.locator('#su-email').fill('dokimi@example.com')
  await pwField.fill('Dokimastiko2026!x')
  await p.waitForTimeout(400)
  await cta.click()
  await p.waitForTimeout(700)
  const said = (await p.locator('[role="alert"]').allInnerTexts()).map(t => t.trim()).filter(Boolean)
  ok('εγγραφή: η υποβολή χωρίς όρους εξηγείται', said.some(t => /αποδεχ[θτ]είς|αποδοχή/i.test(t)))
  ok(`εγγραφή: εξηγείται ΜΙΑ φορά${said.length > 1 ? ' — ειπώθηκε ' + said.length : ''}`, said.length === 1)
  await ctx.close()
}

await b.close()
console.log(`\nΠροσβασιμότητα δημόσιων σελίδων — ${pass} πέρασαν, ${fail} απέτυχαν`)
process.exit(fail ? 1 : 0)
