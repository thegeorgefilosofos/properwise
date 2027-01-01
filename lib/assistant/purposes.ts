// ═══════════════════════════════════════════════════════════════════════════
// ΓΙΑ ΤΙ ΚΑΛΕΙΤΑΙ ΤΟ /api/anthropic: ΜΙΑ ΚΛΕΙΣΤΗ ΛΙΣΤΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ (10.12.2026). Ο πελάτης έστελνε το δικό του `system`
// και η διαδρομή το προωθούσε στον πάροχο με το κλειδί μας. Ενας συνδεδεμένος
// χρήστης έγραφε ό,τι system ήθελε και είχε γενικό μοντέλο γλώσσας πληρωμένο
// από εμάς, με μόνο φράγμα τον μετρητή.
//
// ΤΩΡΑ ο πελάτης στέλνει ΜΟΝΟ τον σκοπό (`purpose`) και το περιεχόμενο του
// χρήστη. Το system το διαλέγει ο διακομιστής από αυτή τη λίστα
// (lib/assistant/purposePrompts.ts). Αγνωστος σκοπός: 400, χωρίς χρέωση.
//
// ΓΙΑΤΙ ΔΥΟ ΑΡΧΕΙΑ. Αυτό εδώ το εισάγουν οι οθόνες: κρατά μόνο ονόματα και
// μετρητή, ώστε το κείμενο των prompts να μη φορτώνεται στη συσκευή. Τα
// κείμενα ζουν μόνο εκεί που τα διαβάζει ο διακομιστής.
// ═══════════════════════════════════════════════════════════════════════════

/** Ο μετρητής που χρεώνει κάθε σκοπός. */
export type PurposeMeter = 'scan' | 'ai';

/**
 * Οι σκοποί που γνωρίζει ο διακομιστής, με τον μετρητή τους και το ανώτατο
 * `max_tokens` της απάντησης (όσο ζητούσε ήδη η κάθε οθόνη).
 *
 * Ο σκοπός σάρωσης δέχεται ΜΟΝΟ σώμα στο σχήμα της σάρωσης (ένα μήνυμα, ένα
 * αρχείο, lib/assistant/scanShape.ts). Ο σκοπός ερώτησης χρεώνεται στη Νόα.
 */
export const AI_PURPOSES = {
  /** Η Νόα: γνώση από τον διακομιστή, προσωπικό κείμενο από τον πελάτη. */
  noa:            { meter: 'ai',   maxTokens: 2000 },
  /** Ανάγνωση εγγράφου (scanDoc.ts `scanDocument`, TabTenantMoney). */
  doc_scan:       { meter: 'scan', maxTokens: 1500 },
  /** Ταξινόμηση φωτογραφίας ακινήτου (scanDoc.ts `scanPhoto`). */
  photo_classify: { meter: 'scan', maxTokens: 200 },
  /** Φωτογραφία Ε9 ή πράξης ΕΝΦΙΑ από το myAADE (lib/myaade/photo.ts). */
  myaade_photo:   { meter: 'scan', maxTokens: 1500 },
  /** Λογαριασμός ρεύματος, μισθωτήριο ή Ε9, για το πρώτο ακίνητο (lib/myaade/paper.ts). */
  property_paper: { meter: 'scan', maxTokens: 1500 },
  /** Επαγγελματική κάρτα ή τιμολόγιο προς επαφή (TabContacts). */
  contact_card:   { meter: 'scan', maxTokens: 900 },
  /** Εξοπλισμός από φωτογραφία, στη φόρμα απογραφής (ItemFormModal). */
  inventory_item: { meter: 'scan', maxTokens: 600 },
  /** Αντικείμενο από φωτογραφία, μέσα στη συνομιλία με τη Νόα. */
  assistant_item: { meter: 'scan', maxTokens: 500 },
  /** Ανάγκες δανειολήπτη ή υπάρχον δάνειο (LoanDocScan). */
  loan_needs:     { meter: 'scan', maxTokens: 1200 },
  /** Προσφορά τράπεζας / ESIS (EsisScanPanel). */
  esis_offer:     { meter: 'scan', maxTokens: 1200 },
  /** Email κράτησης προς διαμονή (useClients). */
  booking_email:  { meter: 'ai',   maxTokens: 500 },
  /** Σύνταξη email προς πελάτες (ClientCompose). */
  client_email:   { meter: 'ai',   maxTokens: 900 },
} as const satisfies Record<string, { meter: PurposeMeter; maxTokens: number }>;

export type AiPurpose = keyof typeof AI_PURPOSES;

/** Ο σκοπός, αν είναι γνωστός· αλλιώς `null`. Μόνο ιδιότητες του ίδιου αντικειμένου. */
export function purposeOf(v: unknown): AiPurpose | null {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(AI_PURPOSES, v)
    ? (v as AiPurpose) : null;
}
