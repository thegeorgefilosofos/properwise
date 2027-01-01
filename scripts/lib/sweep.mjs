// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΑΡΩΣΗ ΠΛΑΤΩΝ ΕΠΙ ΣΚΗΝΩΝ, ΓΡΑΜΜΕΝΗ ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Πέντε σαρωτές έγραφαν τον ΙΔΙΟ βρόχο: για κάθε πλάτος, για κάθε σκηνή,
// άνοιξε σελίδα, φόρτωσε τον πάγκο, περίμενε, ξεδίπλωσε τα πτυσσόμενα,
// ρώτησε το DOM, κλείσε. Οι διαφορές τους ήταν τρεις αριθμοί.
//
// ΤΟ ΚΟΣΤΟΣ ΤΗΣ ΕΠΑΝΑΛΗΨΗΣ ΤΟ ΠΛΗΡΩΣΑΜΕ ΜΕΤΡΗΤΟΙΣ. Οταν το CI άρχισε να
// ακυρώνεται στα είκοσι λεπτά, η διόρθωση —να τρέχουν τα πλάτη παράλληλα—
// έπρεπε να γραφτεί πέντε φορές, σε πέντε αρχεία, με πέντε ευκαιρίες να
// ξεχαστεί το ένα. Γράφεται εδώ μία φορά και την παίρνουν όλοι.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ. Δεν κρίνει τίποτα. Το τι είναι εύρημα το ξέρει μόνο ο κάθε
// σαρωτής και μένει στο δικό του αρχείο· εδώ ζει μόνο η μετακίνηση.
// ═══════════════════════════════════════════════════════════════════════════
import { cpus } from 'node:os'
import { benchUrl } from './paths.mjs'

/**
 * ΟΙ ΘΕΣΕΙΣ ΕΙΝΑΙ ΟΣΟΙ ΟΙ ΠΥΡΗΝΕΣ, ΜΕ ΤΑΒΑΝΙ ΤΕΣΣΕΡΙΣ. Η απόδοση σελίδας είναι
 * δουλειά επεξεργαστή: περισσότερες παράλληλες σελίδες από πυρήνες τις κάνει
 * ΟΛΕΣ πιο αργές και προσθέτει και θόρυβο στις μετρήσεις χρόνου. Το E2E_LANES
 * υπάρχει για να μπορεί να γίνει 1 όταν χρειάζεται καθαρή σειρά εξόδου.
 */
export const laneCount = (jobs, floor = 1) =>
  Math.max(1, Math.min(Number(process.env.E2E_LANES || Math.max(cpus().length, floor)), 4, jobs))

/**
 * ΟΠΟΙΑ ΛΙΣΤΑ ΔΟΥΛΕΙΩΝ, ΣΕ ΠΑΡΑΛΛΗΛΕΣ ΘΕΣΕΙΣ, ΜΕ ΤΑ ΑΠΟΤΕΛΕΣΜΑΤΑ ΣΤΗ ΣΕΙΡΑ ΤΗΣ ΛΙΣΤΑΣ
 * (24/12/2026). Το «Rendered checks» έφτασε τα 40–45΄ σε όριο 45΄ και
 * ακυρωνόταν: οι σαρωτές του άνοιγαν μία σελίδα τη φορά και η κάθε μία
 * περίμενε μισό δευτερόλεπτο ησυχίας δικτύου και μετά σταθερό ύπνο. Το
 * `sweep` πιο κάτω λύνει το ίδιο για τον πάγκο· αυτό είναι το ίδιο σχήμα για
 * σελίδες του διακομιστή ή για ό,τι άλλο.
 *
 * ΤΟ `floor`. Μια σελίδα του διακομιστή περνά τον περισσότερο χρόνο της
 * περιμένοντας (δίκτυο, `networkidle`), όχι ζωγραφίζοντας: με δύο πυρήνες,
 * δύο θέσεις αφήνουν τον επεξεργαστή μισοάδειο. Οι σαρωτές του διακομιστή
 * ζητούν `floor: 4`· το E2E_LANES το παρακάμπτει (1 = καθαρή σειρά).
 *
 * Τα αποτελέσματα επιστρέφουν ΠΑΝΤΑ στη σειρά της λίστας, όχι στη σειρά που
 * τελείωσαν, ώστε δύο εκτελέσεις στον ίδιο κώδικα να τυπώνουν το ίδιο κείμενο.
 *
 * @template T, R
 * @param {T[]} items
 * @param {(item:T, i:number)=>Promise<R>} fn
 * @param {{floor?:number}} [o]
 * @returns {Promise<R[]>}
 */
export async function pool(items, fn, { floor = 1 } = {}) {
  const out = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: laneCount(items.length, floor) }, async () => {
    for (;;) {
      const i = next++
      if (i >= items.length) return
      out[i] = await fn(items[i], i)
    }
  }))
  return out
}

/**
 * ΠΕΡΙΜΕΝΕ ΝΑ ΗΣΥΧΑΣΕΙ Η ΣΕΛΙΔΑ, ΟΧΙ ΝΑ ΠΕΡΑΣΕΙ ΧΡΟΝΟΣ (14/12/2026).
 *
 * Το «Browser scans 2/2» κοκκίνιζε πού και πού με «accounting-owner@390 το
 * μέγιστο της κύλισης αλλάζει με την κύλιση: κορυφή 2157 · μέση 2161 ·
 * μέση 2161 · τέλος 2161». Η στήλη ήταν σωστή: το πρώτο κάδρο απλώς
 * μετρήθηκε ενώ η σκηνή έστηνε ακόμη τη διάταξή της και οι ενότητες έπαιζαν
 * την είσοδό τους (`ds-draw`/`ds-rise`, 420ms). Το σταθερό `settle` φτάνει σε
 * ήσυχο μηχάνημα· σε φορτωμένο δρομέα όχι. Με έξι αντίγραφα του σαρωτή
 * παράλληλα, το λάθος έβγαινε σε κάθε εκτέλεση και στο main.
 *
 * Εδώ ρωτάμε τη σελίδα: (α) τελείωσαν οι πεπερασμένες κινήσεις που τρέχουν
 * (οι ατέρμονες, όπως ένας δείκτης φόρτωσης, δεν περιμένονται· όπως στο
 * scripts/e2e-layout.mjs). Και (β) το ύψος κύλισης της στήλης έμεινε ίδιο
 * για τουλάχιστον δύο διαδοχικά κάδρα και `quiet` χιλιοστά. Με ταβάνι
 * `timeout`: αν η σελίδα δεν ησυχάσει ποτέ, ο σαρωτής μετρά ό,τι βλέπει και
 * ο έλεγχός του το λέει — η αναμονή δεν κρύβει τίποτα, μόνο δεν μετρά
 * τη μέση μιας κίνησης.
 *
 * ΜΟΝΟ ΟΣΑ ΤΡΕΧΟΥΝ ΜΕ ΤΟΝ ΧΡΟΝΟ (01/01/2027): κίνηση δεμένη στην κύλιση
 * (`animation-timeline: scroll()`, το πλέγμα στο τέλος της .app-content) είναι
 * πάντα «running» και δεν τελειώνει ποτέ. Κάθε μέτρηση έτρωγε ολόκληρο το
 * ταβάνι και τέσσερις δουλειές του CI κόπηκαν στα 40 λεπτά (#940).
 *
 * @param {any} page
 * @param {{timeout?:number, quiet?:number}} [o]
 * @returns {Promise<boolean>} true αν ησύχασε πριν από το ταβάνι
 */
export const settled = (page, { timeout = 4000, quiet = 120 } = {}) =>
  page.evaluate(({ timeout, quiet }) => new Promise((resolve) => {
    const deadline = performance.now() + timeout
    const col = () => document.querySelector('.app-content') || document.scrollingElement || document.documentElement
    const sig = () => { const c = col(); return c ? `${c.scrollHeight}:${c.clientHeight}:${document.documentElement.scrollHeight}` : '' }
    const moving = () => document.getAnimations().filter(a =>
      a.timeline === document.timeline && a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity)
    let last = sig(), since = performance.now(), frames = 0
    const tick = async () => {
      const now = performance.now()
      if (now >= deadline) return resolve(false)
      const anims = moving()
      if (anims.length) {
        await Promise.race([
          Promise.all(anims.map(a => a.finished.catch(() => {}))),
          new Promise(r => setTimeout(r, deadline - now)),
        ])
        last = sig(); since = performance.now(); frames = 0
        return requestAnimationFrame(tick)
      }
      const s = sig()
      if (s !== last) { last = s; since = now; frames = 0 }
      else if (++frames >= 2 && now - since >= quiet) return resolve(true)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }), { timeout, quiet }).catch(() => false)

/**
 * ΑΚΙΝΗΤΗ ΣΕΛΙΔΑ: ΤΟ ΣΗΜΑ ΠΟΥ ΑΝΤΙΚΑΘΙΣΤΑ ΤΟΝ ΣΤΑΘΕΡΟ ΥΠΝΟ (24/12/2026).
 *
 * Οι σαρωτές του «Rendered checks» περίμεναν 150 ως 1.500 χιλιοστά μετά από
 * κάθε φόρτωση — σε ήσυχο μηχάνημα σπατάλη, σε φορτωμένο στοίχημα. Εδώ
 * ρωτάμε τη σελίδα, αυστηρότερα από το `settled`, που κοιτά μόνο το ύψος:
 *
 *   (α) φόρτωσαν οι γραμματοσειρές (`document.fonts.ready`)·
 *   (β) δεν τρέχει καμία πεπερασμένη κίνηση ή μετάβαση (οι ατέρμονες, όπως
 *       ένας δείκτης φόρτωσης, δεν περιμένονται)·
 *   (γ) το DOM δεν άλλαξε ΚΑΘΟΛΟΥ —κόμβος, χαρακτηριστικό, κείμενο— για
 *       `quiet` χιλιοστά και τουλάχιστον δύο κάδρα.
 *
 * Με ταβάνι `timeout`: σελίδα που δεν ησυχάζει ποτέ (ρολόι που χτυπά)
 * μετριέται όπως είναι· η αναμονή δεν κρύβει τίποτα.
 *
 * @param {any} page
 * @param {{timeout?:number, quiet?:number}} [o]
 * @returns {Promise<boolean>} true αν ησύχασε πριν από το ταβάνι
 */
export const still = (page, { timeout = 5000, quiet = 150 } = {}) =>
  page.evaluate(({ timeout, quiet }) => new Promise((resolve) => {
    const deadline = performance.now() + timeout
    let since = performance.now(), frames = 0
    const mo = new MutationObserver(() => { since = performance.now(); frames = 0 })
    mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true })
    const done = (v) => { mo.disconnect(); resolve(v) }
    const moving = () => document.getAnimations().some(a =>
      a.timeline === document.timeline && a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity)
    const tick = () => {
      const now = performance.now()
      if (now >= deadline) return done(false)
      if (document.fonts.status !== 'loaded' || moving()) { since = now; frames = 0 }
      else if (++frames >= 2 && now - since >= quiet) return done(true)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }), { timeout, quiet }).catch(() => false)

/**
 * Ο ΠΑΓΚΟΣ ΕΤΟΙΜΟΣ: η σκηνή μπήκε στο `.app-content` και η σελίδα ακίνησε.
 * Αντικαθιστά τα 900–1.500 χιλιοστά ύπνου μετά το `load` του πάγκου. Ο
 * πάγκος αποδίδει στον πελάτη (createRoot), άρα το `load` δεν λέει τίποτα
 * για το αν ζωγραφίστηκε η σκηνή· το παιδί στο `.app-content` το λέει.
 */
export async function benchReady(page, o) {
  await page.waitForFunction(() => (document.querySelector('.app-content')?.childElementCount || 0) > 0,
    null, { timeout: 8000 }).catch(() => {})
  return still(page, o)
}

/**
 * Ανοίγει κάθε συνδυασμό πλάτους × σκηνής και δίνει τη σελίδα στον `visit`.
 *
 * @param {import('playwright-core').Browser} browser
 * @param {object} o
 * @param {(number|[number,number])[]} o.widths πλάτος, ή ζεύγος [πλάτος, ύψος]
 * @param {number|((w:number)=>number)} [o.height] ύψος όταν το πλάτος είναι σκέτο
 * @param {string[]} o.scenes
 * @param {string} [o.suffix] ό,τι κολλά στο URL του πάγκου, π.χ. '&noa=1'
 * @param {number} [o.settle] αναμονή μετά τη φόρτωση
 * @param {number} [o.passes] πόσες φορές ανοίγουν τα πτυσσόμενα
 * @param {number} [o.passWait] αναμονή μετά από κάθε πέρασμα
 * @param {number} [o.timeout] όριο φόρτωσης
 * @param {(page:any, at:{scene:string,width:number})=>Promise<any>} o.visit
 * @param {(err:Error, at:{scene:string,width:number})=>any} [o.onError]
 *        Οταν λείπει, η σκηνή που δεν φόρτωσε ΠΡΟΣΠΕΡΝΙΕΤΑΙ σιωπηλά: το λέει
 *        η σάρωση διάταξης, που ελέγχει ρητά για κενή σκηνή.
 * @returns {Promise<{scene:string,width:number,value:any}[]>}
 *        ΠΑΝΤΑ στη σειρά «πλάτος, μετά σκηνή» — όχι στη σειρά που τελείωσαν.
 *        Αλλιώς δύο εκτελέσεις πάνω στον ΙΔΙΟ κώδικα θα τύπωναν τα ίδια
 *        ευρήματα ανακατεμένα και η διαφορά δεν θα διαβαζόταν.
 */
export async function sweep(browser, o) {
  const heightAt = (w) =>
    typeof o.height === 'function' ? o.height(w) : (o.height ?? 1000)

  const jobs = []
  for (const spec of o.widths) {
    const [width, h] = Array.isArray(spec) ? spec : [spec, heightAt(spec)]
    for (const scene of o.scenes) jobs.push({ scene, width, height: h })
  }

  const results = new Array(jobs.length)
  let next = 0
  const lanes = laneCount(jobs.length)

  await Promise.all(Array.from({ length: lanes }, async () => {
    for (;;) {
      const i = next++
      if (i >= jobs.length) return
      const { scene, width, height } = jobs[i]
      const page = await browser.newPage({ viewport: { width, height } })
      try {
        await page.goto(benchUrl(scene) + (o.suffix || ''), { waitUntil: 'networkidle', timeout: o.timeout ?? 30000 })
        // ═══ Η ΣΚΗΝΗ ΑΠΟΔΙΔΕΤΑΙ ΑΠΟ ΤΗ REACT, ΜΕΤΑ ΤΟ networkidle ═══════════
        // Το `networkidle` λέει «σταμάτησε η κίνηση δικτύου», όχι «ζωγραφίστηκε
        // η οθόνη». Ο πάγκος είναι στατικό HTML που αποδίδει στον πελάτη: με
        // τέσσερις σελίδες να τρέχουν μαζί σε δρομέα CI, τα λίγα χιλιοστά της
        // `settle` άλλοτε φτάνουν κι άλλοτε όχι. Οταν δεν φτάνουν, ο σαρωτής
        // μετρά ΚΕΝΗ σκηνή — και η κενή σκηνή περνά κάθε έλεγχο ή, χειρότερα,
        // αναφέρεται ως ελάττωμα που δεν υπάρχει. Η αναμονή στο ΠΕΡΙΕΧΟΜΕΝΟ
        // είναι ερώτηση με απάντηση· η αναμονή σε χιλιοστά είναι στοίχημα στην
        // ταχύτητα του μηχανήματος.
        //
        // Το `catch` είναι σκόπιμο: αν η σκηνή ΟΝΤΩΣ βγήκε κενή, το λέει ο
        // έλεγχος κενής σκηνής της σάρωσης διάταξης, με μετρημένο αριθμό
        // χαρακτήρων. Δεν κρύβεται εδώ ως χρονικό σφάλμα.
        await page.waitForFunction(
          () => (document.querySelector('.app-content')?.innerText || '').trim().length > 120,
          { timeout: 8000 },
        ).catch(() => {})
        await page.waitForTimeout(o.settle ?? 350)
        // ΤΑ ΔΙΠΛΩΜΕΝΑ ΠΑΝΕΛ ΕΙΝΑΙ ΤΟ ΜΙΣΟ ΠΡΟΪΟΝ. Το πάνελ έγκρισης, η ανάλυση
        // ESIS και ο προϋπολογισμός ανά κατηγορία ζουν πίσω από πτυσσόμενη
        // ενότητα: χωρίς άνοιγμα, ο σαρωτής έβγαζε καθαρή σκηνή για οθόνη που
        // δεν είχε δει. Πάνω από ένα πέρασμα, γιατί ενότητα κρύβει ενότητα.
        for (let pass = 0; pass < (o.passes ?? 0); pass++) {
          await page.evaluate(() => {
            for (const b of document.querySelectorAll('[aria-expanded="false"]')) { if (b instanceof HTMLElement) b.click() }
          })
          await page.waitForTimeout(o.passWait ?? 400)
        }
        // Και μετά το ξεδίπλωμα: τα πάνελ μπαίνουν με κίνηση και αλλάζουν ύψος.
        await settled(page)
        results[i] = { scene, width, value: await o.visit(page, { scene, width }) }
      } catch (err) {
        if (o.onError) results[i] = { scene, width, value: o.onError(err, { scene, width }) }
      }
      await page.close()
    }
  }))

  return results.filter(Boolean)
}
