// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΝΑΦΟΡΑ ΤΗΣ ΔΟΣΗΣ: RF ΚΑΤΑ ISO 11649
// ─────────────────────────────────────────────────────────────────────────
// Κάθε δόση ενοικίου παίρνει δική της αναφορά πιστωτή: «RF», δύο ψηφία
// ελέγχου, σώμα έως 21 αλφαριθμητικά. Ο ενοικιαστής τη βάζει στην αιτιολογία
// (ή τη φέρνει το QR στο πεδίο της δομημένης αναφοράς) και η αντιστοίχιση
// τη βρίσκει στο αντίγραφο κίνησης χωρίς να μαντεύει.
//
// ΤΟ ΣΩΜΑ: έτος και μήνας (YYMM) και τα δέκα πρώτα αλφαριθμητικά του
// αναγνωριστικού της δόσης. Το ίδιο για την ίδια δόση, για πάντα, χωρίς να
// αποθηκεύεται πουθενά· διαφορετικό για άλλη δόση. Δεν έχει όνομα, ΑΦΜ ή
// ποσό: μια αιτιολογία φαίνεται σε τρίτους (τράπεζα, λογιστή).
//
// ΤΑ ΨΗΦΙΑ ΕΛΕΓΧΟΥ: σώμα + «RF00», γράμματα σε αριθμούς (A=10 … Z=35),
// 98 − (mod 97). Ο έλεγχος από την άλλη μεριά είναι η `isValidRf`.
// ═══════════════════════════════════════════════════════════════════════════

const toDigits = (s: string): string =>
  [...s].map(ch => (ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch)).join('');

const mod97 = (digits: string): number => {
  let rem = 0;
  for (const d of digits) rem = (rem * 10 + Number(d)) % 97;
  return rem;
};

/** Αναφορά RF από σώμα. Κενό όταν το σώμα δεν χωρά στο πρότυπο. */
export function makeRf(body: string): string {
  const b = String(body ?? '').replace(/\s+/g, '').toUpperCase();
  if (!/^[0-9A-Z]{1,21}$/.test(b)) return '';
  const check = 98 - mod97(toDigits(b + 'RF00'));
  return `RF${String(check).padStart(2, '0')}${b}`;
}

/** Η αναφορά μιας δόσης ενοικίου. Κενό χωρίς αναγνωριστικό. */
export function rentRf(paymentId: string, year: number | null | undefined, month: number | null | undefined): string {
  const id = String(paymentId ?? '').replace(/[^0-9a-z]/gi, '').toUpperCase().slice(0, 10);
  if (!id) return '';
  const ym = year && month && month >= 1 && month <= 12
    ? `${String(year % 100).padStart(2, '0')}${String(month).padStart(2, '0')}`
    : '';
  return makeRf(ym + id);
}

/** Σε τετράδες, για ανάγνωση. Η αντιγραφή παίρνει τη συνεχή μορφή. */
export const groupRf = (rf: string): string =>
  String(rf ?? '').replace(/\s+/g, '').replace(/(.{4})(?=.)/g, '$1 ');
