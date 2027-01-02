// Ο ΠΕΛΑΤΗΣ ΤΑΥΤΟΤΗΤΑΣ, ΨΕΥΤΙΚΟΣ. Το μόνο ψεύτικο κομμάτι του πάγκου: όλα τα
// υπόλοιπα είναι ο κώδικας της παραγωγής. Η εγγραφή πετυχαίνει πάντα, γιατί
// αυτό που δοκιμάζεται εδώ είναι τι κάνει η ΟΘΟΝΗ μετά την επιτυχία.
type Ok = { error: null }
type Funnel = { __funnel?: Record<string, unknown>[] }
export async function authClient() {
  return {
    // Το χωνί της εγγραφής: κάθε κλήση μένει στο `window.__funnel` για να τη
    // διαβάσει ο πάγκος.
    rpc: async (fn: string, args: Record<string, unknown>): Promise<Ok> => {
      ((window as Funnel).__funnel ??= []).push({ fn, ...args })
      return { error: null }
    },
    auth: {
      // Μετριέται: χωρίς συνεδρία η σελίδα δεν επιτρέπεται να ρωτήσει καθόλου.
      getUser: async () => {
        const w = window as { __getUser?: number }
        w.__getUser = (w.__getUser ?? 0) + 1
        return { data: { user: (window as { __user?: unknown }).__user ?? null } }
      },
      getSession: async () => ({ data: { session: null } }),
      // Κάθε αποστολή κωδικού μετριέται: δύο πατήματα δεν επιτρέπεται να δώσουν δύο.
      signInWithOtp: async (args?: { email?: string; options?: { shouldCreateUser?: boolean } }) => {
        const w = window as { __signups?: number; __signupEmail?: string; __creates?: boolean; __otpDelay?: number; __otpError?: { message: string; code?: string } | null }
        w.__signups = (w.__signups ?? 0) + 1
        // Η διεύθυνση όπως έφυγε, για να ελεγχθεί ότι η φόρμα την καθάρισε.
        w.__signupEmail = args?.email
        w.__creates = args?.options?.shouldCreateUser
        if (w.__otpDelay) await new Promise(r => setTimeout(r, w.__otpDelay))
        return { error: w.__otpError ?? null }
      },
      // Σωστός είναι ο 123456, ή όποιος ορίσει ο πάγκος (`__code`).
      verifyOtp: async (args: { email: string; token: string; type: string }) => {
        const w = window as { __verifies?: unknown[]; __user?: unknown }
        ;(w.__verifies ??= []).push(args)
        await new Promise(r => setTimeout(r, (window as { __verifyDelay?: number }).__verifyDelay ?? 0))
        if (args.token !== ((window as { __code?: string }).__code ?? '123456')) return { error: { code: 'otp_expired', message: 'Token has expired or is invalid' } }
        const now = new Date().toISOString()
        w.__user = { id: 'u', email: args.email, user_metadata: {}, created_at: now, confirmation_sent_at: now, email_confirmed_at: now, last_sign_in_at: now }
        return { error: null }
      },
      resend: async (): Promise<Ok> => ({ error: null }),
      // Ο πάγκος ορίζει την απάντηση (`__signIn`).
      signInWithPassword: async () => {
        const w = window as { __signIn?: { code?: string } | null; __signIns?: number }
        w.__signIns = (w.__signIns ?? 0) + 1
        return { data: {}, error: w.__signIn ?? null }
      },
      // Δεν απαντά ποτέ: η σελίδα μένει εκεί για να διαβαστεί το χωνί.
      mfa: { getAuthenticatorAssuranceLevel: () => new Promise(() => {}) },
      updateUser: async (args: unknown): Promise<Ok> => {
        ((window as { __updates?: unknown[] }).__updates ??= []).push(args)
        return { error: null }
      },
      signOut: async (): Promise<Ok> => ({ error: null }),
      signInWithOAuth: async (): Promise<Ok> => ({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
  }
}

// Προεπιλογή «ίσως»: ο πάγκος περνά από τον ψεύτικο `getUser()` όπως πριν, ώστε
// να ελέγχεται και η διαδρομή «είσαι ήδη συνδεδεμένος». Με
// `window.__mayHaveSession = false` ελέγχεται η διαδρομή του ανώνυμου επισκέπτη,
// όπου ο πελάτης δεν φορτώνει καθόλου. Η πραγματική απόφαση (cookie και
// διεύθυνση) ελέγχεται στο lib/supabase/lazy.test.ts.
export function mayHaveSession(): boolean {
  return (window as { __mayHaveSession?: boolean }).__mayHaveSession !== false
}
