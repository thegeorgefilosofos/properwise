// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΝΕΝΑ ΕΛΛΗΝΙΚΟ ΓΡΑΜΜΑ ΣΤΙΣ ΑΓΓΛΙΚΕΣ ΟΘΟΝΕΣ ΤΗΣ ΕΦΑΡΜΟΓΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (08/12/2026). Ο φύλακας scripts/guard-en-copy.mjs κοιτάζει τα
// αγγλικά ΛΕΞΙΚΑ. Δεν βλέπει ό,τι δεν πέρασε ποτέ από λεξικό: η κάρτα «Δυσκολότερος
// μήνας», τα Συμβόλαια, ο Προϋπολογισμός, ο οδηγός ακινήτου και η εισαγωγή από
// το myAADE έγραφαν ελληνικά σε όποιον είχε διαλέξει English. Κανένας
// έλεγχος δεν κοκκίνιζε. Εδώ κρίνεται το ΑΠΟΔΟΜΕΝΟ κείμενο, όπως το βλέπει ο
// χρήστης, στον πάγκο κινητού με `&lang=en`.
//
// ΤΙ ΕΠΙΤΡΕΠΕΤΑΙ ΝΑ ΜΕΙΝΕΙ ΕΛΛΗΝΙΚΟ (ΜΟΝΟ ΑΥΤΟ):
//   · Ο,τι έγραψε ο ίδιος ο χρήστης (ονόματα, διευθύνσεις, πάροχοι): ο πάγκος
//     δίνει κάθε συμβολοσειρά που επέστρεψε η ψεύτικη βάση (`__userText`).
//   · Ο,τι είναι σημειωμένο `lang="el"`: το ίδιο το έγγραφο της ΑΑΔΕ (διευθύνσεις
//     και δήμοι του Ε9) και τα μενού του myAADE, όπως τα γράφει εκείνο.
//   · Οι τιμές των πεδίων (ό,τι πληκτρολογεί ο χρήστης).
// Ολα τα άλλα, κείμενο, placeholder, aria-label, title, είναι εύρημα.
// ═══════════════════════════════════════════════════════════════════════════

/** Οι οθόνες που κρίνονται, με ό,τι χρειάζεται για να φανεί όλο το κείμενό τους. */
export const EN_SCENES = [
  // Η κάρτα «Tightest month» είναι κλειστή: ανοίγει μαζί με τον πίνακα.
  // ΜΟΝΟ Η ΚΑΡΤΑ (`root`): η υπόλοιπη Επισκόπηση έχει ακόμη ελληνικά (η «Χρονιά»,
  // η Πληρότητα) και θα μπει εδώ όταν μεταφραστεί.
  { scene: 'overview', root: '.fc', stages: [
    { name: 'closed' },
    { name: 'open', run: async p => { await p.locator('.fc .po-row-btn').first().click(); await p.locator('.fc-foot button').first().click() } },
  ] },
  { scene: 'bills' },
  { scene: 'budget' },
  { scene: 'budgetPro' },
  // Ο οδηγός: το πρώτο βήμα, μετά «Long-term rental» και «Continue» στο δεύτερο.
  { scene: 'wizard', stages: [
    { name: 'type' },
    { name: 'money', run: async p => { await p.locator('.wiz-status').first().click(); await p.locator('.act-fill').click(); await p.locator('[data-more]').first().click() } },
  ] },
  { scene: 'bulkWizard' },
  { scene: 'myaade' },
  { scene: 'myaadeReview', stages: [
    { name: 'review' },
    { name: 'edit', run: async p => { await p.locator('.mya-disclose').filter({ hasText: /Edit|Answer/ }).first().click() } },
  ] },
  { scene: 'bulkE9' },
  { scene: 'bulkPlan' },
  { scene: 'bulkWrongDoc' },
]

/** Περιμένει να ησυχάσει η σκηνή (φόρτωση λεξικών, ψεύτικη βάση, κινήσεις). */
export async function settle(p) {
  await p.waitForFunction(() => document.documentElement.lang === 'en' && document.querySelector('.app-content')?.childElementCount > 0, null, { timeout: 20000 })
  await p.waitForTimeout(900)
}

/**
 * Τρέχει ΜΕΣΑ στη σελίδα. Επιστρέφει κάθε ορατό κείμενο με ελληνικά γράμματα που
 * δεν είναι δεδομένο του χρήστη ούτε σημειωμένο `lang="el"`.
 */
export function scanGreek(rootSel) {
  const GREEK = /\p{Script=Greek}/u
  const user = (window.__userText?.() ?? []).filter(t => GREEK.test(t)).sort((a, b) => b.length - a.length)
  const skip = el => !el || el.closest('[lang="el"], .bench-topbar, .bench-bottomnav, script, style, noscript')
  const clean = t => { let s = t; for (const u of user) if (s.includes(u)) s = s.split(u).join(' '); return s }
  const out = new Set()
  const report = (where, text) => { const c = clean(text); if (GREEK.test(c)) out.add(`${where}: «${text.trim().replace(/\s+/g, ' ').slice(0, 110)}»`) }
  const root = (rootSel && document.querySelector(rootSel)) || document.body
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement
    if (!n.nodeValue || !GREEK.test(n.nodeValue) || skip(el)) continue
    // Ορατό ή διαβασμένο από αναγνώστη οθόνης (sr-only): και τα δύο είναι κείμενο της εφαρμογής.
    const sr = el.closest('.sr-only')
    if (!sr && !el.checkVisibility({ visibilityProperty: true })) continue
    report(el.tagName.toLowerCase(), n.nodeValue)
  }
  for (const el of root.querySelectorAll('[placeholder], [aria-label], [title]')) {
    if (skip(el) || !el.checkVisibility()) continue
    for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute(a); if (v && GREEK.test(v)) report(`@${a}`, v) }
  }
  return [...out]
}
