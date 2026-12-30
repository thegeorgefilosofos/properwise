// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΤΟΙΧΕΙΑ ΤΟΥ ΑΚΙΝΗΤΟΥ ΕΛΕΓΧΟΝΤΑΙ ΠΡΙΝ ΓΡΑΦΤΟΥΝ
// ─────────────────────────────────────────────────────────────────────────
// ΜΕΤΡΗΜΕΝΟ (εικονικοί πελάτες, 30/12/2026): ΑΤΑΚ «12345», έτος 3025, Τ.Κ. «123», ΑΦΜ με
// λάθος ψηφίο ελέγχου και ποσοστό 150% αποθηκεύονταν χωρίς λέξη και ο φάκελος του
// λογιστή έγραφε «έτοιμη».
//
// ΜΟΝΟ Ο,ΤΙ ΑΛΛΑΞΕ ΣΕ ΑΥΤΗ ΤΗ ΦΟΡΜΑ. Παλιά εγγραφή με μισό ΑΤΑΚ δεν εμποδίζει τον
// ιδιοκτήτη να αλλάξει το μίσθωμα. Το κενό περνά: κανένα από τα πέντε δεν είναι υποχρεωτικό.
// ═══════════════════════════════════════════════════════════════════════════
import { isValidAfm } from '@/lib/core/greek';
import { isAtak } from './atak';

export interface BasicsFields { atak: string; postalCode: string; yearBuilt: string; ownership: string; ownerAfm: string }
export type BasicsProblem = keyof BasicsFields;

export const BASICS_PROBLEM: Record<BasicsProblem, string> = {
  atak: 'Ο ΑΤΑΚ έχει 11 ψηφία. Συμπλήρωσέ τον ή άφησέ τον κενό.',
  postalCode: 'Ο ταχυδρομικός κώδικας έχει 5 ψηφία.',
  yearBuilt: 'Έλεγξε το έτος κατασκευής.',
  ownership: 'Το ποσοστό ιδιοκτησίας είναι από 0 έως 100%.',
  ownerAfm: 'Το ΑΦΜ του ιδιοκτήτη δεν είναι σωστό. Έλεγξε τα 9 ψηφία.',
};

const OK: Record<BasicsProblem, (v: string, year: number) => boolean> = {
  atak: v => isAtak(v),
  postalCode: v => /^\d{5}$/.test(v),
  // Τρία χρόνια μπροστά: ακίνητο που αγοράζεται από τα σχέδια.
  yearBuilt: (v, year) => /^\d{4}$/.test(v) && Number(v) >= 1800 && Number(v) <= year + 3,
  ownership: v => Number(v) > 0 && Number(v) <= 100,
  ownerAfm: v => isValidAfm(v),
};

/** Το πρώτο πεδίο που άλλαξε και δεν στέκει, ή `null`. */
/** Η βάση δίνει null στα κενά της: μετρά ως κενό. */
type Loose = { [K in keyof BasicsFields]: string | null | undefined };
export function basicsProblem(now: Loose, before: Loose, year: number): BasicsProblem | null {
  for (const k of Object.keys(OK) as BasicsProblem[]) {
    const v = (now[k] ?? '').trim();
    if (v && v !== (before[k] ?? '').trim() && !OK[k](v, year)) return k;
  }
  return null;
}
