// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΕΙΝΑΙ ΚΛΕΙΣΤΗ ΜΕΧΡΙ ΝΑ ΤΗΝ ΑΝΟΙΞΕΙ Ο ΙΔΙΟΣ
// ─────────────────────────────────────────────────────────────────────────
// ΠΟΥ ΖΕΙ Ο ΔΙΑΚΟΠΤΗΣ. Στα μεταδεδομένα του λογαριασμού (`user_metadata`),
// όπως η «Γλώσσα μηνυμάτων και email» (`msg_locale`) και η αποδοχή της
// σύμβασης επεξεργασίας (`dpa_version` με `dpa_accepted_at`). Ετσι δεν
// χρειάζεται νέα στήλη ή πίνακας, άρα ούτε μετανάστευση. Τον γράφει μόνο ο
// ίδιος ο χρήστης (Ρυθμίσεις → Ειδοποιήσεις) και ο σύνδεσμος απεγγραφής.
//
// ΜΟΝΟ ΡΗΤΟ «ΝΑΙ». Οτιδήποτε δεν είναι ακριβώς `true` (λείπει, `null`,
// «true» ως κείμενο) σημαίνει κλειστή, όπως και στα ενημερωτικά
// (supabase/functions/_shared/marketingAudience.ts).
//
// ΧΩΡΙΣ ΕΙΣΑΓΩΓΕΣ. Το διαβάζει και η αποστολή στο Deno
// (supabase/functions/_shared/weeklyConsent.ts) με σχετική διαδρομή.
// ═══════════════════════════════════════════════════════════════════════════

/** Το κλειδί του διακόπτη στα μεταδεδομένα του λογαριασμού. */
export const WEEKLY_DIGEST_KEY = 'weekly_digest';
/** Πότε άλλαξε τελευταία φορά, ώστε η επιλογή να αποδεικνύεται. */
export const WEEKLY_DIGEST_AT_KEY = 'weekly_digest_at';

/** Το αναγνωριστικό του μηνύματος στον κατάλογο. Το `digest_` το κάνει P2, πρωί, χωρίς ξανα-συγχώνευση (emailPolicy). */
export const WEEKLY_DIGEST_COPY_ID = 'digest_weekly';

/** Πόσες ημέρες μπροστά κοιτούν οι προθεσμίες της σύνοψης. */
export const WEEKLY_HORIZON_DAYS = 14;

/** Η τιμή του `?only=` που σταματά μόνο τη σύνοψη. */
export const WEEKLY_ONLY = 'weekly';

/** Ανοιχτή μόνο με ρητό `true`. */
export function weeklyDigestOn(meta: Record<string, unknown> | null | undefined): boolean {
  return meta?.[WEEKLY_DIGEST_KEY] === true;
}

/** Ο,τι γράφεται στα μεταδεδομένα όταν αλλάζει: η τιμή και πότε. */
export function weeklyDigestPatch(on: boolean, now: Date = new Date()): Record<string, unknown> {
  return { [WEEKLY_DIGEST_KEY]: on, [WEEKLY_DIGEST_AT_KEY]: now.toISOString() };
}
