// ── Η ΣΕΛΙΔΑ ΠΟΥ ΕΚΛΕΙΣΕ Ή ΞΑΝΑΦΟΡΤΩΣΕ ────────────────────────────────────────────────
// Ο περιηγητής του Instagram συχνά ξαναφορτώνει τη σελίδα όταν ο χρήστης γυρίζει από
// το email και πολλοί τον κλείνουν για να διαβάσουν τον κωδικό. Το email της αναμονής
// μένει στη συσκευή μία ώρα το πολύ, ώστε να ξανανοίξει η οθόνη του κωδικού από τον ίδιο
// σύνδεσμο. Σβήνεται με τον σωστό κωδικό, με το «Άλλο email» και στην αποσύνδεση
// (lib/localPrivacy.ts). Ο κωδικός δεν αποθηκεύεται ποτέ.
const KEY = 'pw-code-wait'
const WAIT_MS = 60 * 60_000

export function keepWaiting(email: string | null): void {
  try {
    if (email) localStorage.setItem(KEY, JSON.stringify({ email, at: Date.now() }))
    else localStorage.removeItem(KEY)
  } catch { /* χωρίς αποθήκη: η φόρμα ξαναρχίζει */ }
}
export function waitingEmail(): string {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { email?: unknown; at?: unknown } | null
    return v && typeof v.email === 'string' && typeof v.at === 'number' && Date.now() - v.at < WAIT_MS ? v.email : (keepWaiting(null), '')
  } catch { return '' }
}
