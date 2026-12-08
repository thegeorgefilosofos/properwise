// ═══════════════════════════════════════════════════════════════════════════
// IBAN: ΕΛΕΓΧΟΣ ΠΡΙΝ ΓΙΝΕΙ QR
// ─────────────────────────────────────────────────────────────────────────
// Ο IBAN είσπραξης γράφεται μία φορά και από εκεί πάει στο QR πληρωμής, στην
// πύλη του ενοικιαστή και σε κάθε αίτημα. Ελέγχεται κατά ISO 13616: τα τέσσερα
// πρώτα πάνε στο τέλος, τα γράμματα γίνονται αριθμοί (A=10 … Z=35) και το
// σύνολο mod 97 δίνει 1. Ο ελληνικός IBAN έχει 27 χαρακτήρες: «GR», δύο ψηφία
// ελέγχου και 23 ψηφία (κωδικός τράπεζας, καταστήματος, λογαριασμού).
//
// Ο ίδιος αλγόριθμος ελέγχει και την αναφορά RF (lib/myaade/rf.ts).
// ═══════════════════════════════════════════════════════════════════════════

/** Χωρίς κενά και παύλες, κεφαλαία: έτσι συγκρίνεται και έτσι μπαίνει στο QR. */
export const ibanCompact = (raw: string | null | undefined): string =>
  String(raw ?? '').replace(/[\s-]+/g, '').toUpperCase();

/** Μήκος IBAN ανά χώρα για όσες συναντάμε· οι υπόλοιπες ελέγχονται μόνο στο εύρος 15-34. */
const LENGTH: Record<string, number> = { GR: 27, CY: 28, DE: 22, IT: 27, FR: 27, ES: 24, NL: 18, BE: 16, AT: 20, BG: 22, RO: 24 };

const mod97 = (s: string): number => {
  let rem = 0;
  for (const ch of s) {
    const v = ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem;
};

/** Ισχύει ο IBAN (σχήμα, μήκος χώρας, ψηφία ελέγχου); */
export function isValidIban(raw: string | null | undefined): boolean {
  const s = ibanCompact(raw);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  const want = LENGTH[s.slice(0, 2)];
  if (want && s.length !== want) return false;
  if (s.slice(0, 2) === 'GR' && !/^GR\d{25}$/.test(s)) return false;
  // ISO 7064 MOD 97-10: ψηφία ελέγχου 02 έως 98. Το 00, 01 και 99 περνούν το
  // mod 97 ως δεύτερη γραφή του 97, 98 και 02, αλλά IBAN με αυτά δεν εκδίδεται.
  const check = Number(s.slice(2, 4));
  if (check < 2 || check > 98) return false;
  return mod97(s.slice(4) + s.slice(0, 4)) === 1;
}

/**
 * Τι φταίει, σε μία πρόταση για την οθόνη. `null` όταν ο IBAN είναι ελληνικός
 * και έγκυρος. Η είσπραξη ενοικίου εδώ αφορά λογαριασμό σε ελληνική τράπεζα.
 */
export function ibanProblem(raw: string | null | undefined): string | null {
  const s = ibanCompact(raw);
  if (!s) return 'Γράψε τον IBAN του λογαριασμού είσπραξης.';
  if (!/^[A-Z0-9]+$/.test(s)) return 'Ο IBAN έχει μόνο γράμματα και ψηφία.';
  if (!s.startsWith('GR')) return 'Γράψε ελληνικό IBAN, που αρχίζει από GR.';
  if (s.length !== 27) return `Ο ελληνικός IBAN έχει 27 χαρακτήρες· εδώ είναι ${s.length}.`;
  if (!isValidIban(s)) return 'Ο IBAN δεν περνά τον έλεγχο. Κάποιο ψηφίο είναι λάθος.';
  return null;
}
