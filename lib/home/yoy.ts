// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΥΓΚΡΙΣΗ ΜΕ ΠΕΡΥΣΙ ΚΑΤΩ ΑΠΟ ΤΟΝ ΜΕΓΑΛΟ ΑΡΙΘΜΟ
// ─────────────────────────────────────────────────────────────────────────
// Ενας αριθμός χωρίς σύγκριση δεν λέει «καλά ή άσχημα» (benchmark αισθητικής
// #2, Stripe). Κάτω από το «Καθαρό μετά τον φόρο» της Επισκόπησης μπαίνει μία
// γραμμή «+4,2% από πέρυσι», ΜΟΝΟ όταν υπάρχει περσινό: περσινό καθαρό που
// βγήκε από καταγεγραμμένα έσοδα και είναι θετικό. Ποσοστό πάνω σε μηδέν ή σε
// αρνητικό δεν σημαίνει τίποτα («+340% από −120€»), οπότε τότε δεν γράφεται.
//
// Τα δύο καθαρά βγαίνουν από τις ΙΔΙΕΣ συναρτήσεις (lib/accounting/net.ts και
// lib/facts), το περσινό με έτος το προηγούμενο και «σήμερα» την 31/12 του.
// Εδώ ζει μόνο η διαφορά και η διατύπωσή της.
// ═══════════════════════════════════════════════════════════════════════════
import { roundHalfUp } from '@/lib/core/money';
import { fpRate } from '@/lib/core/format';

/** Η μεταβολή σε ποσοστό με ένα δεκαδικό, ή `null` όταν δεν έχει νόημα. */
export function yoyChange(current: number, previous: number | null | undefined): number | null {
  if (previous == null || !Number.isFinite(previous) || !Number.isFinite(current)) return null;
  if (previous <= 0) return null;
  return roundHalfUp(((current - previous) / previous) * 100, 1);
}

/** Η κατεύθυνση, για το χρώμα του βέλους και μόνο: το κείμενο μένει μελάνι. */
export function yoyDirection(pct: number): 'up' | 'down' | 'flat' {
  return pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat';
}

/**
 * «+4,2% από πέρυσι», «−3% από πέρυσι», «0% από πέρυσι». Μείον U+2212. Το
 * ποσοστό από το `fpRate` (lib/core/format.ts): όσα δεκαδικά έχει, ως δύο.
 */
export function yoyText(pct: number, rate: (n: number) => string = fpRate): string {
  return `${yoySigned(pct, rate)} από πέρυσι`;
}

/** Η αγγλική εκδοχή της ίδιας γραμμής, με τον αγγλικό μορφοποιητή του καλούντα. */
export function yoyTextEn(pct: number, rate: (n: number) => string): string {
  return `${yoySigned(pct, rate)} vs last year`;
}

function yoySigned(pct: number, rate: (n: number) => string): string {
  const sign = pct > 0 ? '+' : pct < 0 ? '\u2212' : '';
  return `${sign}${rate(Math.abs(pct))}`;
}
