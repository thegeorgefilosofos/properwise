// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΕΝΟΙΚΙΟ ΤΗΣ ΑΡΧΙΚΗΣ ΠΕΡΝΑ ΣΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ (πρώτη επαφή, 23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο επισκέπτης γράφει στην αρχική πόσο ενοίκιο παίρνει τον μήνα, βλέπει φόρο,
// προθεσμία και φάκελο και πατά «Αποθήκευσέ το». Αν ο οδηγός του πρώτου
// ακινήτου τον ρωτούσε ξανά το μίσθωμα, η υπόσχεση θα έσπαγε στο πρώτο λεπτό.
//
// Η ΔΙΑΔΡΟΜΗ, ΙΔΙΑ ΜΕ ΤΟΥ ΕΝΦΙΑ (lib/tools/enfiaCarry.ts). Ο σύνδεσμος γίνεται
// «/signup?next=/dashboard?action=rent&enoikio=…». Η συνέχεια περνά ήδη από
// email, Google και σύνδεση (lib/auth/continuation.ts) και ο πίνακας διαβάζει
// το `action` στην εκκίνηση (lib/nav/history.ts).
//
// ΚΑΙ ΠΩΣ ΦΤΑΝΕΙ ΣΤΟΝ ΟΔΗΓΟ ΧΩΡΙΣ ΝΑ ΤΟΝ ΑΓΓΙΞΟΥΜΕ. Ο οδηγός ξαναγεμίζει νέο
// ακίνητο από το πρόχειρό του στο sessionStorage (`WIZARD_DRAFT`, lib/ui/
// dismiss.ts, `restoreDraft` κρατά μόνο πεδία με τον σωστό τύπο). Ο πίνακας
// γράφει εκεί ΜΟΝΟ το μίσθωμα πριν ανοίξει τον οδηγό (useDashboard). Η δοκιμή
// (rentCarry.test.ts) διαβάζει τον οδηγό και κοκκινίζει αν αλλάξει όνομα το
// πρόχειρο ή το πεδίο.
//
// ΚΛΕΙΔΑΡΙΕΣ. Προορισμός πάντα ο σταθερός πίνακας, τιμές μόνο μέσα από
// URLSearchParams. Διαβάζεται μόνο το `enoikio` και μόνο με `action=rent`. Ο
// αριθμός πρέπει να είναι θετικός, πεπερασμένος και κάτω από το ταβάνι.
// ═══════════════════════════════════════════════════════════════════════════
import { parseAmount } from '@/lib/core/greek'
import { HOME } from '@/lib/auth/redirect'
import { draftKey } from '@/lib/ui/dismiss'

/** Η τιμή του `action` που ζητά τη συνέχεια από την αρχική. */
export const RENT_ACTION = 'rent'
/** Το κλειδί του μηνιαίου ενοικίου, ίδιο με τον υπολογιστή φόρου ενοικίων. */
export const RENT_KEY = 'enoikio'
/** Ταβάνι μηνιαίου ενοικίου: πάνω από αυτό είναι λάθος πληκτρολόγησης, όχι ενοίκιο. */
export const RENT_MAX = 100_000
/** Το όνομα του προχείρου του οδηγού (app/dashboard/components/AddPropertyWizard.tsx). */
export const RENT_WIZARD_DRAFT = 'property_wizard'

/** Το ενοίκιο ως αριθμός που αξίζει να ταξιδέψει, ή `null`. */
export function rentValue(n: number | null | undefined): number | null {
  if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0 || n > RENT_MAX) return null
  return Math.round(n * 100) / 100
}

/** Η διαδρομή του πίνακα που ανοίγει τον οδηγό με αυτό το ενοίκιο. */
export function rentCarryPath(monthly: number): string {
  return `${HOME}?${new URLSearchParams({ action: RENT_ACTION, [RENT_KEY]: String(rentValue(monthly) ?? 0) }).toString()}`
}

/**
 * Ο σύνδεσμος του «Αποθήκευσέ το». Χωρίς ενοίκιο, σκέτη εγγραφή: κενό πεδίο
 * δεν γίνεται ακίνητο κανενός.
 */
export function rentSignupHref(monthly: number | null): string {
  const v = rentValue(monthly)
  if (v === null) return '/signup'
  return `/signup?${new URLSearchParams({ next: rentCarryPath(v) }).toString()}`
}

/** Το ενοίκιο μιας διεύθυνσης εκκίνησης, ή `null`. */
export function readRentCarry(params: URLSearchParams): number | null {
  if (params.get('action') !== RENT_ACTION) return null
  const raw = (params.get(RENT_KEY) ?? '').trim()
  // Μόνο ψηφία και χωριστικά: «1e9», «Infinity» και «600&…» δεν είναι ποσό.
  if (!/^[\d.,]+$/.test(raw)) return null
  return rentValue(parseAmount(raw))
}

/** Το πρόχειρο που ανοίγει τον οδηγό με το μίσθωμα γραμμένο. Μόνο αυτό. */
export function rentWizardDraft(monthly: number): { rent: string } {
  return { rent: String(rentValue(monthly) ?? '') }
}

/** Το κλειδί του προχείρου του οδηγού για αυτόν τον χρήστη. */
export const rentDraftKey = (userId: string): string => draftKey(RENT_WIZARD_DRAFT, userId)
