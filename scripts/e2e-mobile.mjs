#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΦΑΡΜΟΓΗ ΣΕ ΤΗΛΕΦΩΝΟ ΚΑΙ ΣΕ ΤΑΜΠΛΕΤΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΜΕΤΡΗΘΗΚΕ ΚΑΙ ΓΙΑΤΙ ΥΠΑΡΧΕΙ ΑΥΤΟΣ Ο ΕΛΕΓΧΟΣ (Αύγουστος 2026):
//
//   • Η αρχική σελίδα έτρεχε στα 11,5 fps σε μεσαίο Android, με 57 από 58 καρέ
//     χαμένα, ΧΩΡΙΣ ο χρήστης να αγγίζει τίποτα. Είκοσι ατέρμονες κινήσεις με
//     θολώματα ως 130 pixel.
//   • Το LCP της αρχικής ήταν 7,2 δευτερόλεπτα σε Fast 3G, όχι από βάρος αλλά
//     επειδή μια εναλλασσόμενη λέξη κατέγραφε νέο υποψήφιο κάθε 2,8 δευτ.
//   • Στις Δαπάνες, το ΠΟΣΟ έβγαινε 136 pixel εκτός οθόνης στα 375 και κανένας
//     έλεγχος δεν το έβλεπε: ο `.app-content` έχει `overflow-y: auto`, οπότε το
//     `overflow-x` γίνεται σιωπηλά `auto` και καταπίνει τη ροή. Γι' αυτό εδώ η
//     υπερχείλιση ελέγχεται ΑΝΑ ΚΥΛΙΟΜΕΝΟ ΔΟΧΕΙΟ, όχι μόνο στη σελίδα.
//
// ΔΕΝ ΤΡΕΧΕΙ ΣΤΟ CI: χρειάζεται ζωντανό server και browser.
//     npm run build && npx next start -p 3100
//     node scripts/e2e-mobile.mjs
// ═══════════════════════════════════════════════════════════════════════════
import { chromePath } from './lib/chrome.mjs';
import { abortIfStyleless } from './lib/served-css.mjs';
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
let pkg
try { pkg = require('playwright-core') }
catch { console.error('Λείπει το playwright-core. Τρέξε: npm i -D playwright-core'); process.exit(2) }
const { chromium } = pkg

const B = process.env.E2E_BASE || 'http://localhost:3100'

/** Οι συσκευές που κρίνουν. Το 320 είναι το στενότερο που κυκλοφορεί ακόμη. */
const DEVICES = [
  { name: 'στενό 320',    viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: 'iPhone SE',    viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: 'Android 360',  viewport: { width: 360, height: 800 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { name: 'iPad κάθετο',  viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
]

const PAGES = ['/', '/login', '/signup', '/ypologismos-forou-enoikion', '/ypologismos-enfia',
  '/vraxyxronia-i-makroxronia', '/kathari-apodosi', '/sygkrisi-timologion-revmatos', '/exoda-agoras-akinitou', '/privacy']


// Ο κανόνας των 44 ζει στο scripts/lib/tap-targets.mjs: τον μοιράζεται με τη
// σάρωση των οθονών του ταμπλό, ώστε να μην αποκλίνουν δύο γραφές του ίδιου.
import { TAP, TAP_INLINE, tinyTargets } from './lib/tap-targets.mjs'
import { installPaint } from './lib/paint.mjs'
import { MODE, applyMode } from './lib/bench-mode.mjs'
import { SEED_CONSENT } from './lib/consent.mjs'
import { pool } from './lib/sweep.mjs'

let pass = 0, fail = 0
const ok = (n, c) => { if (c) pass++; else { fail++; console.log('  ✗ ' + n) } }

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || chromePath(),
  args: ['--no-sandbox'],
})

// ΠΡΩΤΑ ΤΟ ΦΥΛΛΟ ΣΤΥΛ, ΜΕΤΑ ΟΙ ΜΕΤΡΗΣΕΙΣ. Χωρίς αυτή τη γραμμή ο έλεγχος
// τύπωσε «51 πέρασαν, 51 απέτυχαν» πάνω σε γυμνό HTML που σέρβιρε ξεχασμένος
// διακομιστής: κάθε ένα από τα 51 ήταν φάντασμα.
await abortIfStyleless(browser, B)

for (const d of DEVICES) {
  const ctx = await browser.newContext({ ...d, locale: 'el-GR' })
  await ctx.addInitScript(SEED_CONSENT)
  // ΜΟΝΟ ΕΔΩ, ΟΧΙ ΣΤΗ ΜΕΤΡΗΣΗ ΚΑΡΕ ΠΙΟ ΚΑΤΩ. Εδώ κρίνεται διάταξη, που
  // πρέπει να ελεγχθεί και στα δύο θέματα. Η μέτρηση καρέ κρατά το σκούρο
  // ό,τι κι αν λέει το BENCH_MODE: αλλιώς η ίδια καστάνια θα συγκρινόταν
  // άλλοτε με σκούρο κι άλλοτε με φωτεινό και η διαφορά δεν θα διαβαζόταν.
  await applyMode(ctx)
  // ΠΑΡΑΛΛΗΛΑ (24/12/2026): οι σελίδες κάθε συσκευής είναι ανεξάρτητες και
  // τρέχουν σε θέσεις του `pool` (scripts/lib/sweep.mjs). Το `ok` εδώ μέσα
  // κρατά τα αποτελέσματα κάθε σελίδας· μετρώνται μετά, στη σειρά της λίστας.
  // Η μέτρηση καρέ πιο κάτω μένει ΜΟΝΗ της: μετρά χρόνο, άρα θέλει ήσυχο
  // επεξεργαστή.
  const perPage = await pool(PAGES, async (path) => {
    const seen = []
    const ok = (n, c) => seen.push([n, c])
    const p = await ctx.newPage()
  await p.addInitScript(installPaint)
    await p.goto(B + path, { waitUntil: 'networkidle' })

    // ── 1. ΚΑΜΙΑ ΟΡΙΖΟΝΤΙΑ ΥΠΕΡΧΕΙΛΙΣΗ, ΟΥΤΕ ΣΤΗ ΣΕΛΙΔΑ ΟΥΤΕ ΜΕΣΑ ΣΕ ΔΟΧΕΙΟ
    const over = await p.evaluate(() => {
      const out = []
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push({ sel: 'html', by: document.documentElement.scrollWidth - innerWidth })
      // Κάθε στοιχείο που κυλά κάθετα κρύβει σιωπηλά και οριζόντια ροή.
      for (const el of document.querySelectorAll('*')) {
        const cs = getComputedStyle(el)
        const scrolls = cs.overflowY === 'auto' || cs.overflowY === 'scroll' || cs.overflowX === 'auto' || cs.overflowX === 'scroll'
        if (!scrolls) continue
        // Οσα κυλούν ΕΠΙΤΗΔΕΣ οριζόντια το δηλώνουν με κλάση.
        if (el.classList.contains('po-scroll-x') || el.classList.contains('lp-plans')
          || el.classList.contains('lp-aud') || el.classList.contains('lp-duo')
          // Οι τρεις οθόνες κινητού της αρχικής: σειρά με scroll-snap κάτω από 820px.
          || el.classList.contains('hp-row')) continue
        if (el.scrollWidth > el.clientWidth + 1) {
          out.push({ sel: el.className || el.tagName, by: el.scrollWidth - el.clientWidth })
        }
      }

      // ── ΤΟ scrollWidth ΔΕΝ ΤΑ ΒΛΕΠΕΙ ΟΛΑ ΚΑΙ ΑΥΤΟ ΜΕΤΡΗΘΗΚΕ ────────────────
      // Στα 320 η κεφαλίδα ζητούσε 363 εικονοστοιχεία: το κύριο κουμπί έκλεινε
      // στα 327, δηλαδή επτά έξω από την οθόνη, σε οκτώ δημόσιες σελίδες. Ο
      // έλεγχος από πάνω πέρασε ΚΑΘΑΡΟΣ, γιατί το documentElement.scrollWidth
      // έμεινε ακριβώς 320 — μετρημένο, με το ελάττωμα μέσα και με
      // overflow-x: visible σε html και body. Η περιοχή κύλισης δεν επεκτάθηκε,
      // άρα η υπερχείλιση ήταν αόρατη για όποιον ρωτά μόνο πλάτη.
      //
      // Το ορθογώνιο του στοιχείου δεν κρύβει τίποτα: ρωτιέται ΠΟΥ κλείνει
      // πραγματικά το καθένα. Οσα ζουν μέσα σε οριζόντιο κυλιόμενο δοχείο
      // εξαιρούνται, γιατί εκεί το ξεπέρασμα είναι η πρόθεση.
      const inScrollerX = (el) => {
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          const c = getComputedStyle(a)
          if (c.overflowX === 'auto' || c.overflowX === 'scroll') return true
        }
        return false
      }
      const seen = new Set()
      for (const el of document.querySelectorAll('body *')) {
        if (!el.checkVisibility || !el.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true })) continue
        const cs = getComputedStyle(el)
        if (cs.position === 'fixed') continue
        // Ο σύνδεσμος παράκαμψης ζει επίτηδες στο left: -9999px.
        if (el.classList.contains('skip-link')) continue
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) continue
        if (r.right <= innerWidth + 1 && r.left >= -1) continue
        if (inScrollerX(el)) continue
        // ΚΑΘΑΡΗ ΜΠΟΓΙΑ: το κριτήριο ζει στο scripts/lib/paint.mjs και γράφεται
        // εδώ με `addInitScript`, ώστε ο ΙΔΙΟΣ ορισμός να ισχύει και στον
        // `e2e-rendered`. Αν λείπει, ο έλεγχος ΣΚΑΕΙ αντί να συγχωρεί σιωπηλά.
        if (typeof window.__mpogia !== 'function') {
          throw new Error('Λείπει το window.__mpogia. Δες scripts/lib/paint.mjs.')
        }
        if (window.__mpogia(el, cs)) continue
        const sel = (typeof el.className === 'string' && el.className.split(/\s+/)[0]) || el.tagName
        if (seen.has(sel)) continue
        seen.add(sel)
        out.push({ sel, by: Math.round(Math.max(r.right - innerWidth, -r.left)) })
      }
      return out
    })
    ok(`${d.name} ${path}: καμία οριζόντια υπερχείλιση${over.length ? ' — ' + over.map(o => `${o.sel} +${o.by}px`).join(', ') : ''}`, over.length === 0)

    // ── 2. ΤΑ ΠΕΔΙΑ ΔΕΝ ΖΟΥΜΑΡΟΥΝ ΤΟ SAFARI
    // Ο δρομέας (`type=range`) δεν έχει κείμενο και δεν ζουμάρει τίποτα: το
    // μέγεθος γραμματοσειράς του ορίζει το πάχος του, όχι την αναγνωσιμότητα.
    const small = await p.evaluate(() => [...document.querySelectorAll('input, select, textarea')]
      .filter(el => el.type !== 'hidden' && el.type !== 'range' && parseFloat(getComputedStyle(el).fontSize) < 16)
      .map(el => `${el.id || el.name || el.type}:${getComputedStyle(el).fontSize}`))
    ok(`${d.name} ${path}: κανένα πεδίο κάτω από 16px${small.length ? ' — ' + small.slice(0, 3).join(', ') : ''}`, small.length === 0)

    // ── 3. ΚΑΘΕ ΣΤΟΧΟΣ ΑΦΗΣ ΠΙΑΝΕΙ 44 ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ ──────────────────────
    // ΤΟ TAP ΗΤΑΝ ΓΡΑΜΜΕΝΟ ΚΑΙ ΔΕΝ ΕΛΕΓΧΟΤΑΝ ΠΟΥΘΕΝΑ. Μια σταθερά με σχόλιο
    // «ο κανόνας του έργου» που δεν διαβάζεται από καμία γραμμή κώδικα δεν
    // είναι κανόνας, είναι πρόθεση. Τώρα μετριέται.
    //
    // ΤΙ ΜΕΤΡΙΕΤΑΙ: το ΟΡΑΤΟ ορθογώνιο, μεγαλωμένο από όποιο ψευδοστοιχείο
    // απλώνει τον στόχο («::before» με αρνητικό inset είναι το καθιερωμένο
    // ιδίωμα για μικρό σήμα με μεγάλη περιοχή αφής). Ένα κουτάκι 18×18 με
    // ζώνη αφής 44×44 περνά και σωστά.
    //
    // ΤΙ ΕΞΑΙΡΕΙΤΑΙ: οι σύνδεσμοι ΜΕΣΑ σε τρεχούμενο κείμενο. Ένας σύνδεσμος
    // μέσα σε πρόταση έχει το ύψος της γραμμής του· να του δοθούν 44
    // εικονοστοιχεία σημαίνει να σπάσει η παράγραφος που τον περιέχει. Ο
    // κανόνας αφορά χειριστήρια, όχι λέξεις.
    //
    // ΤΟ ΠΛΑΤΟΣ ΖΗΤΕΙΤΑΙ ΜΟΝΟ ΟΠΟΥ ΔΕΝ ΥΠΑΡΧΕΙ ΤΙ ΝΑ ΣΗΜΑΔΕΨΕΙΣ. Ο κίνδυνος
    // που καλύπτει ο κανόνας είναι να πέσει το δάχτυλο στον διπλανό στόχο.
    // Σε κατακόρυφη λίστα οι γείτονες είναι πάνω και κάτω, οπότε αυτό που
    // μετράει είναι το ΥΨΟΣ: το «Τιμές» του υποσελίδου πιάνει 38 εικονοστοιχεία
    // πλάτος επειδή τόσο είναι η λέξη και κανένα δάχτυλο δεν αστοχεί σε λέξη
    // ύψους 44. Το πλάτος απαιτείται εκεί που ο στόχος δεν έχει λέξη να
    // σημαδέψεις: κουμπιά με ένα ή δύο σύμβολα, δηλαδή τα εικονίδια.
    const tiny = await p.evaluate(tinyTargets, { MIN: TAP, INLINE: TAP_INLINE })
    ok(`${d.name} ${path}: κάθε στόχος αφής ${TAP}px${tiny.length ? ' — ' + tiny.slice(0, 6).join(', ') + (tiny.length > 6 ? ` (+${tiny.length - 6})` : '') : ''}`, tiny.length === 0)

    await p.close()
    return seen
  }, { floor: 4 })
  for (const seen of perPage) for (const [n, c] of seen) ok(n, c)
  await ctx.close()
}

// ── 4. ΤΟ ΚΑΡΕ ΤΗΣ ΑΡΧΙΚΗΣ, ΣΕ ΜΕΣΑΙΟ ANDROID ────────────────────────────
{
  const ctx = await browser.newContext({ ...DEVICES[1], locale: 'el-GR' })
  const p = await ctx.newPage()
  await p.addInitScript(installPaint)
  const cdp = await ctx.newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await p.addInitScript(SEED_CONSENT)
  await p.goto(B + '/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(700)
  // ── ΤΡΕΙΣ ΜΕΤΡΗΣΕΙΣ, ΚΡΑΤΑΜΕ ΤΗ ΜΕΣΑΙΑ ────────────────────────────────
  // ΜΙΑ ΜΕΤΡΗΣΗ ΚΑΡΕ ΔΕΝ ΕΙΝΑΙ ΜΕΤΡΗΣΗ. Το ίδιο ακριβώς build έδωσε 59,7 και
  // 51,5 καρέ σε δύο διαδοχικά τρεξίματα, με μόνη διαφορά ότι στο δεύτερο
  // έτρεχε δεύτερος διακομιστής στο ίδιο μηχάνημα. Ένας έλεγχος που κοκκινίζει
  // από τον φόρτο του μηχανήματος και όχι από τον κώδικα διδάσκει να τον
  // ξαναπατάς ώσπου να περάσει, δηλαδή παύει να είναι έλεγχος.
  //
  // Η μεσαία τιμή τριών πετά και τη μία αργή και τη μία τυχερή, χωρίς να
  // χαλαρώσει το όριο: αν ο κώδικας χειροτερέψει πραγματικά, χειροτερεύουν και
  // οι τρεις.
  const sample = () => p.evaluate(() => new Promise(res => {
    let n = 0, j = 0, last = performance.now(); const t0 = last
    const t = () => {
      const now = performance.now(); if (now - last > 20) j++; last = now; n++
      if (now - t0 < 4000) requestAnimationFrame(t)
      else res({ fps: +(n / ((now - t0) / 1000)).toFixed(1), jankPct: Math.round(j / n * 100) })
    }
    requestAnimationFrame(t)
  }))
  const runs = []
  for (let i = 0; i < 3; i++) runs.push(await sample())
  const mid = (key) => runs.map(x => x[key]).sort((a, b) => a - b)[1]
  const r = { fps: mid('fps'), jankPct: mid('jankPct') }
  // ── ΤΑ ΔΥΟ ΟΡΙΑ ΚΑΙ ΓΙΑΤΙ ΔΕΝ ΕΙΝΑΙ ΙΔΙΑΣ ΑΥΣΤΗΡΟΤΗΤΑΣ ──────────────────
  // Τα ΚΑΡΕ είναι το μέγεθος που αισθάνεται ο χρήστης και είναι σταθερό: 56,
  // 50, 52 στην ίδια σελίδα με διαφορετικό φόρτο μηχανήματος. Κάτω από 45 η
  // κύλιση γίνεται αισθητά τραβηγμένη. Μένει σφιχτό.
  //
  // Το ΠΟΣΟΣΤΟ ΧΑΜΕΝΩΝ ΚΑΡΕ μετρά κενά πάνω από 20 χιλιοστά, δηλαδή κάθε φορά
  // που ΤΟ ΜΗΧΑΝΗΜΑ κοιμήθηκε — και σε επεξεργαστή στραγγαλισμένο τέσσερις
  // φορές, μέσα σε δοχείο που μοιράζεται με άλλα, αυτό κυμαίνεται 24 ως 38 για
  // το ίδιο ακριβώς build. Με όριο 25 ο έλεγχος κοκκίνιζε από τον φόρτο του
  // μηχανήματος και όχι από τον κώδικα, δηλαδή δίδασκε να τον ξαναπατάς ώσπου
  // να περάσει: αυτό είναι χειρότερο από ανύπαρκτος έλεγχος.
  //
  // ΤΟ 40 ΔΕΝ ΕΙΝΑΙ ΧΑΛΑΡΩΣΗ. Το σφάλμα για το οποίο γράφτηκε η μέτρηση έδινε
  // 98% χαμένα καρέ, με είκοσι ατέρμονες κινήσεις να τρέχουν χωρίς να τις
  // κοιτάζει κανείς. Η διαφορά ανάμεσα σε 30 και 98 είναι το εύρημα· η διαφορά
  // ανάμεσα σε 25 και 30 είναι ο θόρυβος του δοχείου.
  ok(`αρχική σε μεσαίο Android: ${r.fps} fps, ${r.jankPct}% χαμένα καρέ (μεσαία από ${runs.map(x => x.fps).join(', ')})`, r.fps >= 45 && r.jankPct <= 40)
  await ctx.close()
}

// ── 5. Ο ΠΙΝΑΚΑΣ ΤΟΥ ΧΑΡΤΟΦΥΛΑΚΙΟΥ ΚΡΑΤΑ ΤΟ ΟΝΟΜΑ ΟΡΑΤΟ ──────────────────
// Το χαρτοφυλάκιο ζει πίσω από σύνδεση, οπότε δεν φτάνει από τις δημόσιες
// σελίδες. Ο πάγκος component το αποδίδει ΑΛΗΘΙΝΟ, με το πλήρες globals.css,
// χωρίς διακομιστή και χωρίς λογαριασμό.
//
// ΤΙ ΚΛΕΙΔΩΝΕΤΑΙ. Εδώ ζούσε έλεγχος για τις καρφωμένες στήλες του πίνακα στα
// 375: όνομα ορατό μετά την κύλιση, χωρίς χαραμάδα, με φόντο. Ο πίνακας όμως
// έχει εννέα στήλες και στα 390 έδειχνε μόνο όνομα και κατάσταση με το πρώτο
// ποσό κομμένο. Κάτω από τα 900 κάθε ακίνητο είναι πλέον κάρτα
// (`.pf-cards`) και ο πίνακας εμφανίζεται μόνο όπου χωρά ολόκληρος. Κλειδώνεται
// λοιπόν αυτό που βλέπει το κινητό: κανένας πίνακας, μία κάρτα ανά ακίνητο,
// τρία ποσά σε κάθε κάρτα, τίποτα έξω από την οθόνη και τίποτα κομμένο.
{
  const bench = 'file://' + process.cwd() + '/.perf-bench/mobile.html?c=portfolio&n=6'
  const ctx = await browser.newContext({ ...DEVICES[1], locale: 'el-GR' })
  const p = await ctx.newPage()
  await p.addInitScript(installPaint)
  await p.goto(bench, { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const r = await p.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const table = document.querySelector('.pf-table-card')
    const tableShown = !!table && table.checkVisibility()
    const box = document.querySelector('.pf-cards')
    if (!box || !box.checkVisibility()) return { missing: true, tableShown }
    const cards = [...box.children].filter(c => c.checkVisibility())
    const stats = cards.map(c => (c.textContent || '').match(/Έσοδα|Δαπάνες|Προ φόρου/g)?.length || 0)
    const outside = cards.filter(c => { const b = c.getBoundingClientRect(); return b.left < 0 || b.right > vw + 0.5 }).length
    const clipped = cards.flatMap(c => [...c.querySelectorAll('*')])
      .filter(el => el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible')
      .map(el => (el.textContent || '').trim().slice(0, 24))
    return { tableShown, n: cards.length, stats, outside, clipped }
  })
  ok(`χαρτοφυλάκιο 375: ο πίνακας κρύβεται`, !r.tableShown)
  ok(`χαρτοφυλάκιο 375: οι κάρτες υπάρχουν στον πάγκο`, !r.missing)
  ok(`χαρτοφυλάκιο 375: μία κάρτα ανά ακίνητο (${r.n})`, r.n > 0)
  ok(`χαρτοφυλάκιο 375: Έσοδα, Δαπάνες, Προ φόρου σε κάθε κάρτα`, (r.stats || []).every(k => k === 3))
  ok(`χαρτοφυλάκιο 375: καμία κάρτα έξω από την οθόνη (${r.outside})`, r.outside === 0)
  ok(`χαρτοφυλάκιο 375: τίποτα κομμένο${r.clipped?.length ? ' — ' + r.clipped.slice(0, 4).join(', ') : ''}`, (r.clipped || []).length === 0)
  await ctx.close()
}

// ═══ ΤΑ ΠΑΓΩΜΑΤΑ ΤΟΥ ΚΙΝΗΤΟΥ (11/11/2026) ════════════════════════════════
// Τρία πράγματα που έλεγε «κολλάει» ο ιδιοκτήτης, μετρημένα σε επεξεργαστή /4:
//
//   1. Η ΜΠΑΡΑ ΔΙΕΥΘΥΝΣΕΩΝ. Σε κάθε αλλαγή φοράς κύλισης μαζεύεται ή ανοίγει
//      και ο περιηγητής στέλνει `resize` με ΙΔΙΟ πλάτος. Ο στοιχειοθέτης
//      (lib/ui/typeset.ts) ξανάκρινε τότε όλη τη σελίδα: στο χαρτοφυλάκιο των
//      διακοσίων 2 ως 2,5 δευτερόλεπτα εργασιών για τρία ανεβοκατεβάσματα. Τώρα
//      μηδέν· το όριο των 150 αφήνει χώρο σε αργό δρομέα, όχι στο παλιό σφάλμα.
//   2. ΔΥΟ ΠΑΡΑΘΥΡΑ ΠΟΥ ΚΛΕΙΝΟΥΝ ΜΑΖΙ αφήνουν την κύλιση ελεύθερη.
//   3. ΤΟ ΦΥΛΛΟ ΦΙΛΤΡΩΝ ΤΟΥ ΑΡΧΕΙΟΥ κλειδώνει την `.app-content` (κλείδωνε μόνο
//      το `body`) και η εστίαση μένει στο κουτάκι που πατήθηκε (πηδούσε στο
//      φύλλο σε κάθε επιλογή).
{
  const bench = (q) => 'file://' + process.cwd() + '/.perf-bench/mobile.html?' + q
  const ctx = await browser.newContext({ ...DEVICES[1], locale: 'el-GR' })
  await ctx.addInitScript(() => {
    window.__lt = []
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push({ s: e.startTime, d: e.duration }) }).observe({ type: 'longtask', buffered: true })
  })
  const p = await ctx.newPage()
  const cdp = await ctx.newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await p.goto(bench('c=portfolio&n=200'), { waitUntil: 'load', timeout: 120000 })
  await p.waitForFunction(() => document.querySelectorAll('.app-content *').length > 3000, null, { timeout: 60000 })
  await p.waitForTimeout(6000)
  const vp = DEVICES[1].viewport
  const mark = await p.evaluate(() => performance.now())
  for (let i = 0; i < 3; i++) {
    await p.setViewportSize({ width: vp.width, height: vp.height - 56 }); await p.waitForTimeout(300)
    await p.setViewportSize(vp); await p.waitForTimeout(300)
  }
  await p.waitForTimeout(2000)
  const lt = await p.evaluate(m => Math.round(window.__lt.filter(x => x.s >= m).reduce((a, x) => a + x.d, 0)), mark)
  ok(`χαρτοφυλάκιο ×200, μπάρα διευθύνσεων ×3: ${lt} χιλιοστά εργασιών (όριο 150)`, lt <= 150)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })

  await p.goto(bench('c=modalNested&n=6'), { waitUntil: 'load' })
  await p.getByRole('button', { name: 'Αποθήκευση' }).click()
  await p.waitForTimeout(300)
  const nested = await p.evaluate(() => ({
    dialogs: document.querySelectorAll('[role="dialog"]').length,
    app: getComputedStyle(document.querySelector('.app-content')).overflowY,
    body: document.body.style.overflow,
  }))
  ok(`δύο παράθυρα κλείνουν μαζί: η κύλιση γυρίζει (${JSON.stringify(nested)})`,
    nested.dialogs === 0 && nested.app !== 'hidden' && nested.body !== 'hidden')

  await p.goto(bench('c=documents&n=6'), { waitUntil: 'load' })
  await p.getByRole('button', { name: /Φίλτρα/ }).first().click()
  await p.waitForSelector('.af-sheet .af-opt')
  const locked = await p.evaluate(() => getComputedStyle(document.querySelector('.app-content')).overflowY)
  await p.locator('.af-sheet .af-opt').first().click()
  await p.waitForTimeout(300)
  const focus = await p.evaluate(() => document.activeElement?.className || document.activeElement?.tagName)
  ok(`φίλτρα Αρχείου: η εφαρμογή δεν κυλά πίσω από το φύλλο (${locked})`, locked === 'hidden')
  ok(`φίλτρα Αρχείου: η εστίαση μένει στην επιλογή (${focus})`, /af-check-input/.test(focus))
  await p.keyboard.press('Escape')
  await p.waitForTimeout(300)
  const released = await p.evaluate(() => getComputedStyle(document.querySelector('.app-content')).overflowY)
  ok(`φίλτρα Αρχείου: η κύλιση γυρίζει στο κλείσιμο (${released})`, released !== 'hidden')
  await ctx.close()
}

// ═══ ΟΙ ΑΓΓΛΙΚΕΣ ΟΘΟΝΕΣ ΧΩΡΙΣ ΕΛΛΗΝΙΚΟ ΓΡΑΜΜΑ (08/12/2026) ════════════════
// Η κάρτα «Δυσκολότερος μήνας», τα Συμβόλαια, ο Προϋπολογισμός, ο οδηγός
// ακινήτου και η εισαγωγή από το myAADE έγραφαν ελληνικά σε όποιον είχε
// διαλέξει English. Κανένας έλεγχος δεν το έβλεπε: ο scripts/guard-en-copy.mjs
// διαβάζει τα λεξικά, όχι ό,τι αποδίδεται. Εδώ κρίνεται το αποδομένο κείμενο
// (ορατό, sr-only, placeholder, aria-label, title) στον πάγκο με `&lang=en`.
// Ελληνικά επιτρέπονται ΜΟΝΟ στα δεδομένα του χρήστη και σε ό,τι είναι
// σημειωμένο `lang="el"` (scripts/lib/en-greek.mjs).
{
  const { EN_SCENES, scanGreek, settle } = await import('./lib/en-greek.mjs')
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB' })
  for (const def of EN_SCENES) {
    const p = await ctx.newPage()
    await p.goto('file://' + process.cwd() + `/.perf-bench/mobile.html?c=${def.scene}&n=6&lang=en`, { waitUntil: 'load' })
    await settle(p)
    for (const st of def.stages ?? [{ name: '' }]) {
      if (st.run) { await st.run(p); await p.waitForTimeout(500) }
      const found = await p.evaluate(scanGreek, def.root ?? null)
      ok(`αγγλικά χωρίς ελληνικά: ${def.scene}${st.name ? ' / ' + st.name : ''}${found.length ? ' — ' + found.slice(0, 4).join(' | ') : ''}`, found.length === 0)
    }
    await p.close()
  }
  await ctx.close()
}

await browser.close()
console.log(`\nΚινητό και ταμπλέτα (${MODE === 'light' ? 'φωτεινό' : 'σκούρο'}) — ${pass} πέρασαν, ${fail} απέτυχαν`)
process.exit(fail ? 1 : 0)
