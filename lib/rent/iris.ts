// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΟΙΚΙΟ ΜΕ IRIS: ΕΝΑ ΚΙΝΗΤΟ ΑΝΤΙ ΓΙΑ 27 ΧΑΡΑΚΤΗΡΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης ορίζει το κινητό που έχει ενεργό στο IRIS. Ο ενοικιαστής το
// αντιγράφει από την πύλη και πληρώνει στην εφαρμογή της τράπεζάς του. Εμείς
// δεν ξεκινάμε την πληρωμή ούτε πιάνουμε χρήματα (η νομική βάση στη
// μετανάστευση 20261229100000). Δημόσια διεπαφή του IRIS για τρίτη εφαρμογή δεν υπάρχει για
// πληρωμές μεταξύ ιδιωτών, οπότε δεν υπάρχει και «κουμπί που πληρώνει».
//
// ΤΟ ΟΡΙΟ. ΔΙΑΣ, https://www.dias.com.gr/el/services/iris-payments/ (ανάγνωση
// 29/12/2026): 1.000€ την ημέρα και 5.000€ τον μήνα ανά χρήστη, χωρίς χρέωση.
// Το ίδιο όριο έχει και η ΛΗΨΗ (https://www.dias.com.gr/el/faqs/): δύο ενοικιαστές
// την ίδια ημέρα μετρούν μαζί. Και το P2P είναι για «προσωπική χρήση», όχι για
// επαγγελματικό σκοπό· για ενοίκιο ιδιώτη η ΔΙΑΣ δεν γράφει τίποτα. Γι' αυτό το
// πεδίο λέει «για ιδιώτες» και το IBAN μένει πάντα δίπλα.
// Πάνω από το ημερήσιο όριο το IRIS δεν προτείνεται καθόλου: μια πληρωμή που θα
// απορριφθεί είναι χειρότερη από κανένα κουμπί.
// ═══════════════════════════════════════════════════════════════════════════
import { ibanCompact } from '@/lib/core/iban';
import { normalizePhone } from '@/lib/core/greek';
import { copyAmount } from './payCopy';

/** Το ημερήσιο όριο του IRIS μεταξύ ιδιωτών, σε ευρώ. */
export const IRIS_DAY_MAX = 1000;

/** Το κινητό όπως το θέλει το IRIS: 10 ψηφία από 69. `null` όταν δεν είναι ελληνικό κινητό. */
export function irisMobile(text: string | null | undefined): string | null {
  const n = normalizePhone(text);
  return /^69\d{8}$/.test(n) ? n : null;
}

/** Το σφάλμα του προαιρετικού πεδίου. Κενό πεδίο: κανένα σφάλμα. */
export const irisProblem = (text: string): string | null =>
  !text.trim() || irisMobile(text) ? null : 'Γράψε ελληνικό κινητό με 10 ψηφία, από 69.';

/**
 * Το κινητό που προτείνεται για ΑΥΤΟ το ποσό, ή `null`. Ο κανόνας του IBAN
 * είναι ο ίδιος με τον δικαιούχο (`beneficiaryFor`, `get_portal_data`): όταν ο
 * ενοικιαστής έχει άλλον IBAN, το IRIS θα έβαζε τα χρήματα σε λάθος λογαριασμό.
 */
export function irisFor(
  tenantIban: string | null | undefined, payee: { iban: string; iris_phone?: string | null } | null | undefined, amount: number,
): string | null {
  if (!payee) return null;
  if (tenantIban?.trim() && ibanCompact(tenantIban) !== ibanCompact(payee.iban)) return null;
  return irisFits(amount) ? irisMobile(payee.iris_phone) : null;
}

export const irisFits = (amount: number): boolean => amount > 0 && amount <= IRIS_DAY_MAX;

export interface IrisLabels { phone: string; amount: string; reference: string }

/** Κινητό, ποσό, αιτιολογία: μία γραμμή το καθένα, για κοινοποίηση. */
export function irisDetailsText(d: { phone: string; amount: number; rf: string }, l: IrisLabels): string {
  return [`${l.phone}: ${d.phone}`, `${l.amount}: ${copyAmount(d.amount)}`, d.rf ? `${l.reference}: ${d.rf.replace(/\s+/g, '')}` : '']
    .filter(Boolean).join('\n');
}
