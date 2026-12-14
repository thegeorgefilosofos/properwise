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
export const laneCount = (jobs) =>
  Math.max(1, Math.min(Number(process.env.E2E_LANES || cpus().length), 4, jobs))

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
      a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity)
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
