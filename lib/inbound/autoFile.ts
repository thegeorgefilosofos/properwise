// ═══════════════════════════════════════════════════════════════════════════
// ΛΟΓΑΡΙΑΣΜΟΣ ΜΕ EMAIL: ΜΠΑΙΝΕΙ ΜΟΝΟΣ ΤΟΥ Ή ΠΑΕΙ «ΓΙΑ ΕΛΕΓΧΟ» (Γ1)
// ─────────────────────────────────────────────────────────────────────────
// ΠΗΓΗ. Απόφαση ιδιοκτήτη 29/11/2026: σελίδα «Επαλήθευσα» και αυτόματη
// καταχώρηση λογαριασμών από επαληθευμένους παρόχους.
//
// ΑΥΤΟΜΑΤΑ ΜΟΝΟ ΟΤΑΝ ΙΣΧΥΟΥΝ ΟΛΑ:
//   · το μήνυμα γράφει ΑΦΜ ΕΝΟΣ μόνο παρόχου του μητρώου (το ΑΦΜ του πελάτη
//     που γράφει επίσης ο λογαριασμός δεν είναι στο μητρώο)·
//   · ο πάροχος είναι επαληθευμένος από άνθρωπο (`providerVerified`) με ΕΝΑ
//     είδος (`providerKind`)·
//   · ο χρήστης δεν έχει διαλέξει άλλη κατηγορία για αυτόν τον αποστολέα·
//   · διαβάστηκαν ποσό και ημερομηνία·
//   · ο χρήστης έχει ένα ακίνητο, Ή ο αριθμός παροχής του λογαριασμού ταιριάζει
//     στο `power_supply_no` ΕΝΟΣ μόνο ακινήτου (με περισσότερα χωρίς ταίριασμα,
//     ο ίδιος πάροχος είναι δύο σπίτια)·
//   · ο χρήστης έχει ήδη καταχωρήσει ο ίδιος λογαριασμό του παρόχου από email
//     και το ποσό είναι ως UNUSUAL_FACTOR × τον μέσο όρο εκείνων (όπως στο
//     myDATA): το email δεν επαληθεύει αποστολέα, οπότε όποιος μάθει τη
//     διεύθυνση δεν φυτεύει δαπάνη σε πάροχο που ο χρήστης δεν έχει·
//   · δεν υπάρχει ήδη καταχώρηση με το ίδιο ΑΦΜ, ποσό και ημερομηνία (η
//     υπενθύμιση του ίδιου λογαριασμού δεν γίνεται δεύτερη δαπάνη).
// Ολα τα άλλα πάνε για έλεγχο, με την κατηγορία προσυμπληρωμένη όπου είναι
// γνωστή: η επιλογή του χρήστη πρώτα, μετά το είδος, μετά «Ρεύμα» για πάροχο
// ρεύματος και αερίου (απόφαση ιδιοκτήτη 24/11/2026). Η «Αναίρεση» ζει στα
// Εισερχόμενα (InboundInbox.tsx), όπως στο myDATA.
// ═══════════════════════════════════════════════════════════════════════════
import { KIND_CATEGORY, providerKind, providerVerified, type Provider } from '@/lib/mydata/providers';
import { UNUSUAL_FACTOR } from '@/lib/mydata/limits';
import { E2_POWER_SUPPLY_DIGITS } from '@/lib/property/powerSupply';

export interface InboundFacts {
  /** Τα ΑΦΜ του μηνύματος (lib/inbound/parse.ts, `afmsIn`). */
  afms: readonly string[];
  amount: number | null;
  date: string | null;
  /** Τα ακίνητα του χρήστη. */
  propertyIds: readonly string[];
  /** Η κατηγορία (slug) που έχει διαλέξει ο χρήστης για αυτόν τον αποστολέα, αν υπάρχει. */
  learnedSlug: string | null;
  /** Η κατηγορία (slug) που διάβασε το parse από θέμα και αποστολέα, αν υπάρχει. */
  parsedSlug: string | null;
  /** Οσα ο χρήστης καταχώρησε ο ίδιος από email του ίδιου παρόχου: πλήθος, μέσο ποσό. */
  history: { n: number; avg: number } | null;
  /** Υπάρχει ήδη καταχώρηση με το ίδιο ΑΦΜ, ποσό και ημερομηνία. */
  duplicate: boolean;
  /** Το μόνο ακίνητο με τον αριθμό παροχής του λογαριασμού (`propertyForSupply`), ή null. */
  supplyPropertyId: string | null;
}

const digitsOf = (v: string | null | undefined): string => String(v ?? '').replace(/\D/g, '');

/**
 * Το ΕΝΑ ακίνητο του οποίου ο αριθμός παροχής ταιριάζει με του λογαριασμού.
 * Ταίριασμα: ίδια ψηφία, ή τα εννιά πρώτα όταν το ακίνητο κρατά μόνο όσα ζητά
 * η στήλη 18 του Ε2. Κανένα ή περισσότερα από ένα: null, χωρίς μαντεψιά.
 */
export function propertyForSupply(
  supplyNo: string | null | undefined,
  props: readonly { id: string; power_supply_no?: string | null }[],
): string | null {
  const bill = digitsOf(supplyNo);
  if (bill.length < E2_POWER_SUPPLY_DIGITS) return null;
  const hits = props.filter(p => {
    const own = digitsOf(p.power_supply_no);
    if (own.length < E2_POWER_SUPPLY_DIGITS) return false;
    return own === bill || (own.length === E2_POWER_SUPPLY_DIGITS && bill.startsWith(own));
  });
  return hits.length === 1 ? hits[0].id : null;
}

export interface InboundDecision {
  auto: boolean;
  /** Η κατηγορία της ταξινομίας για καταχώρηση ή προσυμπλήρωση, ή null. */
  slug: string | null;
  provider: Provider | null;
  /** Το ακίνητο της αυτόματης καταχώρησης· null όταν πάει για έλεγχο. */
  propertyId: string | null;
}

export function inboundDecision(f: InboundFacts, registry: (afm: string) => Provider | null): InboundDecision {
  const found = new Map<string, Provider>();
  for (const afm of f.afms) { const p = registry(afm); if (p) found.set(p.afm, p); }
  const provider = found.size === 1 ? [...found.values()][0] : null;
  const kind = providerKind(provider);
  const kindSlug = kind ? KIND_CATEGORY[kind].slug : null;
  const suggested = !kind && provider?.kinds.includes('electricity') && provider.kinds.includes('gas') ? KIND_CATEGORY.electricity.slug : null;
  // Ρεύμα ΚΑΙ αέριο: αν το θέμα λέει ένα από τα δύο, αυτό· αλλιώς «Ρεύμα».
  const fromSubject = !kind && f.parsedSlug && provider?.kinds.some(k => KIND_CATEGORY[k].slug === f.parsedSlug) ? f.parsedSlug : null;
  const slug = f.learnedSlug ?? kindSlug ?? fromSubject ?? suggested;
  const usual = !!f.history && f.history.n > 0 && f.history.avg > 0 && (f.amount ?? 0) <= UNUSUAL_FACTOR * f.history.avg;
  // ΕΝΑ ακίνητο, Ή μοναδικό ταίριασμα παροχής μέσα στα ακίνητα του χρήστη.
  const home = f.propertyIds.length === 1 ? f.propertyIds[0]
    : f.supplyPropertyId && f.propertyIds.includes(f.supplyPropertyId) ? f.supplyPropertyId : null;
  const auto = !!provider && providerVerified(provider) && !!kindSlug
    && (f.learnedSlug === null || f.learnedSlug === kindSlug)
    && typeof f.amount === 'number' && Number.isFinite(f.amount) && f.amount > 0
    && !!f.date && !!home && usual && !f.duplicate;
  return { auto, slug, provider, propertyId: auto ? home : null };
}
