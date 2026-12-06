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
//   · ο χρήστης έχει ένα ακίνητο (με περισσότερα, ο ίδιος πάροχος είναι δύο σπίτια)·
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
  const auto = !!provider && providerVerified(provider) && !!kindSlug
    && (f.learnedSlug === null || f.learnedSlug === kindSlug)
    && typeof f.amount === 'number' && Number.isFinite(f.amount) && f.amount > 0
    && !!f.date && f.propertyIds.length === 1 && usual && !f.duplicate;
  return { auto, slug, provider, propertyId: auto ? f.propertyIds[0] : null };
}
