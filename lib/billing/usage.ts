// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΛΗΘΟΣ ΑΚΙΝΗΤΩΝ ΠΡΟΣ ΤΟΝ ΜΕΤΡΗΤΗ ΤΟΥ ΕΜΠΟΡΟΥ: ΠΟΙΟΣ, ΠΟΣΑ, ΜΕ ΤΙ ΓΕΓΟΝΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Καθαρές συναρτήσεις, χωρίς βάση και χωρίς δίκτυο. Η αποστολή ζει στο
// usageReport.ts, η κλήση στον έμπορο στη θύρα (merchant/creem.ts).
//
// Η ΡΥΘΜΙΣΗ ΣΤΟΝ CREEM (ιδιοκτήτης, 17/12/2026). Μετρητής «Ακίνητα»: γεγονός
// `properties_snapshot`, άθροιση `max(properties)`. Κάθε προϊόν έχει τιμή
// χρήσης στον μετρητή: εκ των υστέρων, στην ανανέωση, με δωρεάν όσα ακίνητα
// περιλαμβάνει το πακέτο (`includedProperties`) και τιμή μονάδας το
// `extraPropertyMonthly` (×10 στην ετήσια). Ο μετρητής κρατά το ΜΕΓΙΣΤΟ της
// περιόδου, οπότε στέλνουμε σκέτο το πλήθος και η επανάληψη δεν κοστίζει.
//
// ΤΙ ΜΕΤΡΑ. Ακριβώς ό,τι μετρά το όριο του πακέτου στη βάση
// (`enforce_property_limit`): οι γραμμές του `user_properties` με
// `user_id` = ο λογαριασμός. Δεν υπάρχει αρχειοθέτηση· η διαγραφή σβήνει τη
// γραμμή. Τα ακίνητα τα καταχωρεί ο ιδιοκτήτης στον δικό του λογαριασμό· το
// μέλος γραφείου τα βλέπει, δεν τα μετρά στο δικό του (FIRM_NO_PROPERTIES).
//
// ΟΙ ΘΕΣΕΙΣ ΤΩΝ ΠΡΟΣΚΛΗΣΕΩΝ ΔΕΝ ΧΡΕΩΝΟΝΤΑΙ. Οι Οροι λένε ότι οι ανταμοιβές
// είναι «επιπλέον θέσεις ακινήτων» χωρίς χρέωση. Οσες ισχύουν
// (`bonus_properties` ως το `bonus_properties_until`, ίδιος κανόνας με τη
// βάση) αφαιρούνται από το πλήθος που στέλνεται.
// ═══════════════════════════════════════════════════════════════════════════
import type { BillingProfilesRow } from '@/lib/supabase/tables';
import type { UsageEvent } from './merchant/port';
import { activeBonusSlots } from './entitlements';

export { usageLiveFrom, USAGE_LIVE_ENV } from './pricing';

/** Το όνομα του γεγονότος, όπως το ακούει ο μετρητής «Ακίνητα». */
export const PROPERTIES_EVENT = 'properties_snapshot';
/** Το πεδίο που αθροίζει ο μετρητής (`max(properties)`). */
export const PROPERTIES_PROPERTY = 'properties';
/** Το όριο του εμπόρου ανά κλήση. */
export const USAGE_BATCH = 100;

/** Οι στήλες του `billing_profiles` που χρειάζεται η αναφορά. */
export const USAGE_COLUMNS =
  'user_id, subscription_status, mor_customer_id, mor_subscription_id, bonus_properties, bonus_properties_until';

export type UsageRow = Pick<BillingProfilesRow,
  'user_id' | 'subscription_status' | 'mor_customer_id' | 'mor_subscription_id' | 'bonus_properties' | 'bonus_properties_until'>;

/**
 * ΟΙ ΚΑΤΑΣΤΑΣΕΙΣ ΠΟΥ ΑΝΑΦΕΡΟΝΤΑΙ: όσες θα ανανεωθούν.
 *
 *   `active`    η κανονική περίπτωση.
 *   `past_due`  η ανανέωση εκκρεμεί και ο έμπορος ξαναδοκιμάζει.
 *
 * ΟΧΙ η `cancelled`: δεν υπάρχει επόμενη ανανέωση να χρεώσει. ΟΧΙ η `on_trial`:
 * η δοκιμή είναι δωρεάν και ακίνητα της δοκιμής δεν πρέπει να εμφανιστούν
 * στον πρώτο λογαριασμό (η δοκιμή ζει στην εφαρμογή, όχι στον Creem, οπότε
 * κανονικά δεν φτάνει εδώ). ΟΧΙ οι `paused`, `unpaid`, `expired`.
 */
export const REPORTED_STATUSES: readonly string[] = ['active', 'past_due'];

export interface UsageAccount {
  userId: string;
  customerId: string;
  subscriptionId: string;
  /** Θέσεις ακινήτων από προσκλήσεις που ισχύουν τώρα: δεν χρεώνονται. */
  freeSlots: number;
}

/** Ο λογαριασμός, αν αναφέρεται· αλλιώς `null`. */
export function usageAccount(row: UsageRow, nowIso: string): UsageAccount | null {
  const status = (row.subscription_status || '').trim();
  if (!REPORTED_STATUSES.includes(status)) return null;
  const customerId = (row.mor_customer_id || '').trim();
  const subscriptionId = (row.mor_subscription_id || '').trim();
  if (!customerId || !subscriptionId || !row.user_id) return null;
  const freeSlots = activeBonusSlots({
    bonusProperties: row.bonus_properties, bonusUntil: row.bonus_properties_until, now: Date.parse(nowIso),
  });
  return { userId: row.user_id, customerId, subscriptionId, freeSlots };
}

/** Τα ακίνητα που μετρούν για χρέωση: όλα, μείον τις θέσεις δώρου. Ποτέ αρνητικό. */
export function billableProperties(count: number, freeSlots: number): number {
  if (!Number.isFinite(count) || count <= 0) return 0;
  return Math.max(0, Math.floor(count) - Math.max(0, Math.floor(freeSlots) || 0));
}

/**
 * Το γεγονός για τον μετρητή.
 *
 * ΤΟ ΑΝΑΓΝΩΡΙΣΤΙΚΟ ΕΙΝΑΙ ΣΥΝΔΡΟΜΗ, ΜΕΡΑ (UTC) ΚΑΙ ΠΛΗΘΟΣ. Ο έμπορος αγνοεί
 * δεύτερο γεγονός με το ίδιο αναγνωριστικό, οπότε η ίδια μέτρηση την ίδια μέρα
 * (το πρωινό πέρασμα, μια ανανέωση της σελίδας, μια επανάληψη μετά από σφάλμα
 * δικτύου) γράφεται μία φορά. Νέο πλήθος ή νέα μέρα δίνει νέο γεγονός: έτσι η
 * επόμενη περίοδος παίρνει τη δική της μέτρηση από το πρώτο πρωινό της. Με
 * `max` ακόμη και διπλό γεγονός δεν θα άλλαζε το ποσό.
 *
 * Η ΣΥΝΔΡΟΜΗ ΤΑΞΙΔΕΥΕΙ ΣΤΑ ΠΕΔΙΑ (`subscription_id`). Ο έμπορος δεν χρεώνει
 * χρήση σημαδεμένη με μία συνδρομή σε άλλη· και χωρίς σημάδι, όταν ο πελάτης
 * έχει δύο συνδρομές στον ίδιο μετρητή, την κρατά για έλεγχο αντί να τη χρεώσει.
 */
export function propertiesEvent(acc: UsageAccount, count: number, now: Date): UsageEvent {
  const n = billableProperties(count, acc.freeSlots);
  const day = now.toISOString().slice(0, 10);
  return {
    name: PROPERTIES_EVENT,
    customerId: acc.customerId,
    eventId: `properties:${acc.subscriptionId}:${day}:${n}`,
    timestamp: now.toISOString(),
    properties: { [PROPERTIES_PROPERTY]: n, subscription_id: acc.subscriptionId },
  };
}

/** Κομμάτια του πολύ `size` στοιχείων, με τη σειρά τους. */
export function batches<T>(list: readonly T[], size: number = USAGE_BATCH): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}
