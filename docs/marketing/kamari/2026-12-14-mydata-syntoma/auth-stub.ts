// v4.2: ο πάγκος της σύνδεσης χωρίς δίκτυο. Στη θέση του @/lib/supabase/lazy: η είσοδος πετυχαίνει όπως για έναν
// πραγματικό χρήστη χωρίς δεύτερο βήμα, ώστε η ταινία να μη δείχνει ποτέ σφάλμα δικτύου. Κανένα αίτημα δεν φεύγει.
const ok = <T,>(data: T) => Promise.resolve({ data, error: null });
const client = {
  auth: {
    signInWithPassword: () => ok({ user: { id: 'demo' }, session: {} }),
    getSession: () => ok({ session: null }),
    getUser: () => ok({ user: null }),
    signOut: () => ok({}),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    mfa: { getAuthenticatorAssuranceLevel: () => ok({ currentLevel: 'aal1', nextLevel: 'aal1', currentAuthenticationMethods: [] }) },
  },
};
export async function authClient(): Promise<typeof client> { return client; }
export function mayHaveSession(): boolean { return false; }
