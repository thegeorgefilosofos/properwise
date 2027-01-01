// ── Η ΚΑΡΤΕΛΑ ΠΟΥ ΞΑΝΑΦΟΡΤΩΣΕ ────────────────────────────────────────────────
// Ο περιηγητής του Instagram συχνά ξαναφορτώνει τη σελίδα όταν ο χρήστης γυρίζει από
// το email. Το email της αναμονής μένει στη sessionStorage ΤΗΣ ΚΑΡΤΕΛΑΣ, μία ώρα το
// πολύ, ώστε να ξανανοίξει η οθόνη του κωδικού. Ο κωδικός δεν αποθηκεύεται ποτέ.
const KEY = 'pw-code-wait'
const WAIT_MS = 60 * 60_000

export function keepWaiting(email: string | null): void {
  try {
    if (email) sessionStorage.setItem(KEY, JSON.stringify({ email, at: Date.now() }))
    else sessionStorage.removeItem(KEY)
  } catch { /* χωρίς αποθήκη: η φόρμα ξαναρχίζει */ }
}
export function waitingEmail(): string {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { email?: unknown; at?: unknown } | null
    return v && typeof v.email === 'string' && typeof v.at === 'number' && Date.now() - v.at < WAIT_MS ? v.email : ''
  } catch { return '' }
}
