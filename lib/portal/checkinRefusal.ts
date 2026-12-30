// ═══════════════════════════════════════════════════════════════════════════
// ΓΙΑΤΙ ΑΡΝΗΘΗΚΕ Η ΥΠΟΒΟΛΗ ΣΤΟΙΧΕΙΩΝ ΔΙΑΜΟΝΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Η `submit_checkin` (20261230235000) απαντά `false` σε τέσσερις περιπτώσεις:
// άκυρος σύνδεσμος, κενό ονοματεπώνυμο, χωρίς συγκατάθεση, όριο τριών
// υποβολών την ώρα. Τις δύο μεσαίες τις αποκλείει η φόρμα (το κουμπί μένει
// ανενεργό). Μένουν δύο, που τις ξεχωρίζει μια δεύτερη ανάγνωση του συνδέσμου
// (`get_checkin_context`): αν ισχύει ακόμη, η άρνηση ήταν το όριο.
// ═══════════════════════════════════════════════════════════════════════════
import { linkLoad, type LinkLoad } from './linkLoad'

export type CheckinRefusal = 'limited' | 'gone' | 'unknown'

/** Η αιτία της άρνησης από τη δεύτερη ανάγνωση του συνδέσμου. */
export function checkinRefusal(recheck: LinkLoad): CheckinRefusal {
  if (recheck === 'notfound') return 'gone'
  // Η δεύτερη ανάγνωση δεν απάντησε: δεν ξέρουμε ποιο από τα δύο ήταν. Ούτε
  // «όριο» ούτε «δίκτυο» (η υποβολή ΠΗΡΕ απάντηση)· ουδέτερο μήνυμα.
  if (recheck === 'offline') return 'unknown'
  return 'limited'
}

/**
 * Το όριο της `submit_checkin`: `allow_public_submit('checkin', p_token, 12,
 * interval '1 hour')` (20261005150000). Το checkinRefusal.test.ts το διαβάζει
 * από τη μετανάστευση· αν αλλάξει εκεί, κοκκινίζει εδώ.
 */
export const CHECKIN_LIMIT = { count: 12, hours: 1 } as const

const inHours = (h: number) => (h === 1 ? 'σε μία ώρα' : `σε ${h} ώρες`)

export const CHECKIN_SAY = {
  limited: `Πολλές υποβολές από αυτόν τον σύνδεσμο. Νέα προσπάθεια ${inHours(CHECKIN_LIMIT.hours)}.`,
  invalid: 'Κάποια στοιχεία δεν στέκουν. Έλεγξε τις ημερομηνίες και τα άτομα.',
  unknown: 'Η υποβολή δεν ολοκληρώθηκε. Νέα προσπάθεια σε λίγο.',
} as const

type Answer = { data: unknown; error: unknown }

/**
 * Η υποβολή ολόκληρη: πρώτα η `submit_checkin` και μόνο σε άρνηση η δεύτερη
 * ανάγνωση του συνδέσμου. Επιστρέφει αφού απαντήσουν και οι δύο, ώστε η σελίδα
 * να κρατά το «Αποστολή…» ως το τέλος: δεύτερο πάτημα στο μεταξύ θα έκαιγε
 * μία από τις υποβολές της ώρας.
 */
export async function checkinOutcome(
  submit: () => PromiseLike<Answer>,
  recheck: () => PromiseLike<Answer>,
): Promise<'sent' | 'network' | 'invalid' | CheckinRefusal> {
  const { data, error } = await submit()
  if (error) return /checkin_invalid/.test((error as { message?: string }).message ?? '') ? 'invalid' : 'network'
  if (data) return 'sent'
  return checkinRefusal(linkLoad(await recheck()))
}
