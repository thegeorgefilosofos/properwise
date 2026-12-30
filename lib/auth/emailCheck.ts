// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ EMAIL ΤΗΣ ΕΓΓΡΑΦΗΣ, ΕΛΕΓΜΕΝΟ ΣΤΟ ΠΕΔΙΟ ΚΑΙ ΟΧΙ ΑΠΟ ΤΟΝ ΠΕΡΙΗΓΗΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η φόρμα στηριζόταν στο εγγενές `type="email" required`: το μήνυμα ερχόταν
// από τον περιηγητή, στη δική του γλώσσα και μέσα στο Instagram συχνά καθόλου.
// Εδώ ο έλεγχος γίνεται στον κώδικα, με ελληνική πρόταση που λέει τι να
// διορθωθεί και με πρόταση για τα συχνά τυπογραφικά στο όνομα του παρόχου
// (gmail.con, hotmial.com). Καθαρό αρχείο, χωρίς React: το διαβάζουν η φόρμα
// και οι δοκιμές.
// ═══════════════════════════════════════════════════════════════════════════

export type EmailProblem = 'empty' | 'invalid' | 'greek' | 'space' | 'no_at' | 'no_tld'

/** Αρκετά αυστηρό για να πιάσει το προφανές λάθος, αρκετά χαλαρό για να μην απορρίψει πραγματική διεύθυνση. */
const SHAPE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

// ═══ ΟΤΙ ΕΧΕΙ ΜΙΑ ΜΟΝΟ ΑΝΑΓΝΩΣΗ ΔΙΟΡΘΩΝΕΤΑΙ, ΔΕΝ ΑΠΟΡΡΙΠΤΕΤΑΙ (23/12/2026) ═══
// Το χωνί της 23/12: κινητό, ένα «invalid», καμία δεύτερη προσπάθεια. Στο
// κινητό η αυτόματη διόρθωση βάζει κενό μετά την τελεία, η επικόλληση φέρνει
// αόρατους χαρακτήρες και το ελληνικό πληκτρολόγιο έχει κόμμα εκεί που ο
// αντίχειρας ψάχνει τελεία. Τίποτα από αυτά δεν έχει δεύτερη ανάγνωση, άρα
// διορθώνεται σιωπηλά. Κενό ΜΕΣΑ στο όνομα («maria papa@») δεν σβήνεται: ίσως
// ήταν τελεία ή παύλα και μια μαντεψιά θα έστελνε τον σύνδεσμο σε ξένο.
// Τα πεζά: η Auth αποθηκεύει τη διεύθυνση με πεζά, άρα το ίδιο κάνουμε κι εμείς.
const INVISIBLE = /[\u00a0\u200b-\u200d\u2060\ufeff]/g

/** Η διεύθυνση όπως θα σταλεί: πεζά, χωρίς κενά γύρω από @ και τελείες, χωρίς τελεία στο τέλος. */
export function normalizeEmail(raw: string): string {
  let e = raw.replace(INVISIBLE, ' ').trim().toLowerCase()
  e = e.replace(/\s*([@.])\s*/g, '$1')
  const at = e.lastIndexOf('@')
  if (at > 0) e = e.slice(0, at + 1) + e.slice(at + 1).replace(/,/g, '.')
  return e.replace(/[.,]+$/, '')
}

/** Γράμματα του ελληνικού αλφαβήτου (με τόνους): σημάδι ότι το πληκτρολόγιο έμεινε στα ελληνικά. */
const GREEK = /[\u0370-\u03ff\u1f00-\u1fff]/

/** Τι λείπει από τη διεύθυνση· `null` όταν μοιάζει σωστή. Τελικός κριτής μένει η Auth. */
export function emailProblem(email: string): EmailProblem | null {
  const e = normalizeEmail(email)
  if (!e) return 'empty'
  if (GREEK.test(e)) return 'greek'
  if (SHAPE.test(e)) return null
  if (/\s/.test(e)) return 'space'
  const at = e.indexOf('@')
  if (at < 1 || at !== e.lastIndexOf('@')) return at < 0 ? 'no_at' : 'invalid'
  const domain = e.slice(at + 1)
  if (/^[^\s@.]+$/.test(domain)) return 'no_tld'
  return 'invalid'
}

/** Οι πάροχοι που γράφουν σχεδόν όλοι οι επισκέπτες μας. */
const DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.gr', 'hotmail.com', 'outlook.com', 'live.com', 'icloud.com', 'otenet.gr', 'windowslive.com', 'mail.com', 'ymail.com'] as const

/** Απόσταση Levenshtein, μόνο για λέξεις λίγων χαρακτήρων. */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = keep
    }
  }
  return row[b.length]
}

/**
 * Η διεύθυνση με διορθωμένο πάροχο, όταν ο πάροχος απέχει ένα ή δύο
 * πλήκτρα από γνωστό. `null` όταν δεν υπάρχει τι να προταθεί.
 */
export function suggestEmail(email: string): string | null {
  const e = email.trim().toLowerCase()
  const at = e.lastIndexOf('@')
  if (at < 1) return null
  const domain = e.slice(at + 1).replace(/[.,]+$/, '')
  if (!domain || (DOMAINS as readonly string[]).includes(domain)) return null
  // «maria@gmail»: λείπει μόνο η κατάληξη ενός γνωστού παρόχου.
  if (!domain.includes('.')) {
    const known = DOMAINS.find(d => d.split('.')[0] === domain)
    return known ? `${email.trim().slice(0, at)}@${known}` : null
  }
  // Η Gmail έχει μία κατάληξη: «gmail.gr» ή «gmail.co» είναι πάντα gmail.com.
  if (domain.startsWith('gmail.')) return `${email.trim().slice(0, at)}@gmail.com`
  let best: string | null = null, bestD = 3
  for (const d of DOMAINS) {
    const dist = distance(domain, d)
    if (dist < bestD) { best = d; bestD = dist }
  }
  // Δύο αλλαγές μόνο όταν το όνομα είναι μακρύ: «aol.com» δεν γίνεται «gmail.com».
  if (!best || (bestD === 2 && domain.length < 8)) return null
  return `${email.trim().slice(0, at)}@${best}`
}

/** Τα μηνύματα του πεδίου, ελληνικά. Τα αγγλικά ζουν στο lib/i18n/en/auth.ts. */
// ΕΝΑ ΜΗΝΥΜΑ ΑΝΑ ΑΙΤΙΑ (23/12/2026). Ηταν ένα για όλα («χρειάζεται @ και
// κατάληξη»), που σε email με ελληνικά γράμματα ή με κενό έλεγε κάτι που ήδη υπήρχε.
export const EMAIL_MSG = {
  empty: 'Χρειάζεται email.',
  invalid: 'Το email δεν φαίνεται σωστό. Χρειάζεται @ και κατάληξη (π.χ. .gr ή .com).',
  greek: 'Το email γράφεται με λατινικούς χαρακτήρες. Άλλαξε το πληκτρολόγιο σε αγγλικά.',
  space: 'Το email δεν έχει κενά. Σβήσε το κενό ή βάλε τελεία στη θέση του.',
  no_at: 'Λείπει το @, π.χ. onoma@gmail.com.',
  no_tld: 'Λείπει η κατάληξη μετά το @, π.χ. .gr ή .com.',
  suggest: 'Μήπως εννοείς',
} as const
