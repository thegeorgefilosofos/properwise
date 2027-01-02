// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΥΝΔΕΣΗ ΜΕ GOOGLE ΠΟΥ ΔΕΝ ΟΛΟΚΛΗΡΩΘΗΚΕ ΛΕΓΕΤΑΙ (02/01/2027)
// ─────────────────────────────────────────────────────────────────────────
// Όποιος πατούσε «Συνέχεια με Google» στη Σύνδεση και μετά ακύρωνε, κατέληγε στη
// φόρμα της Εγγραφής χωρίς λέξη: ένας παλιός χρήστης νόμιζε ότι χάθηκε ο
// λογαριασμός του. Ο πάροχος γυρίζει με `error` στη διεύθυνση (στο ερώτημα ή στο
// θραύσμα). Η επιστροφή της Σύνδεσης ξαναπάει στη Σύνδεση με αυτή τη σημαία.
// ═══════════════════════════════════════════════════════════════════════════
export const OAUTH_STOPPED = 'google';
const STOPPED = 'stopped';

/** Από ποια σελίδα ξεκίνησε η σύνδεση που σταμάτησε· `null` όταν δεν είναι τέτοια επιστροφή. */
export function oauthStopped(search: string, hash: string): 'login' | 'signup' | null {
  const q = new URLSearchParams(search);
  const from = q.get('oauth');
  if (!from || !(q.has('error') || new URLSearchParams(hash.replace(/^#/, '')).has('error'))) return null;
  return from === 'login' ? 'login' : 'signup';
}

/** Η Σύνδεση, με τη συνέχεια που είχε και τη σημαία του μηνύματος. */
export const stoppedLoginUrl = (login: string, carried: string): string => {
  const q = new URLSearchParams(carried);
  q.set(OAUTH_STOPPED, STOPPED);
  return `${login}?${q}`;
};
export const loginWasStopped = (search: string): boolean => new URLSearchParams(search).get(OAUTH_STOPPED) === STOPPED;

export const OAUTH_STOPPED_SAY = {
  el: 'Η σύνδεση με Google δεν ολοκληρώθηκε. Δοκίμασε ξανά ή συνέχισε με email.',
  en: 'Google sign-in did not finish. Try again or continue with email.',
} as const;
