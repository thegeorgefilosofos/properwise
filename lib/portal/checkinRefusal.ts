// ═══════════════════════════════════════════════════════════════════════════
// ΓΙΑΤΙ ΑΡΝΗΘΗΚΕ Η ΥΠΟΒΟΛΗ ΣΤΟΙΧΕΙΩΝ ΔΙΑΜΟΝΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Η `submit_checkin` (20261005150000) απαντά `false` σε τέσσερις περιπτώσεις:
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

export const CHECKIN_SAY = {
  limited: 'Πολλές υποβολές από αυτόν τον σύνδεσμο. Νέα προσπάθεια σε μία ώρα.',
  unknown: 'Η υποβολή δεν ολοκληρώθηκε. Νέα προσπάθεια σε λίγο.',
} as const

type Answer = { data: unknown; error: unknown }

/**
 * Η υποβολή ολόκληρη: πρώτα η `submit_checkin` και μόνο σε άρνηση η δεύτερη
 * ανάγνωση του συνδέσμου. Επιστρέφει αφού απαντήσουν και οι δύο, ώστε η σελίδα
 * να κρατά το «Αποστολή…» ως το τέλος: δεύτερο πάτημα στο μεταξύ θα έκαιγε
 * μία από τις τρεις υποβολές της ώρας.
 */
export async function checkinOutcome(
  submit: () => PromiseLike<Answer>,
  recheck: () => PromiseLike<Answer>,
): Promise<'sent' | 'network' | CheckinRefusal> {
  const { data, error } = await submit()
  if (error) return 'network'
  if (data) return 'sent'
  return checkinRefusal(linkLoad(await recheck()))
}
