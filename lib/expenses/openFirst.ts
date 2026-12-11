// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΑΝΟΙΧΤΕΣ ΠΡΩΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Οι Δαπάνες ανοίγουν στις «Ανοιχτές» όποτε υπάρχουν ανεξόφλητες: αυτό ζητά
// κίνηση σήμερα, όχι το ιστορικό. Οι ληξιπρόθεσμες πρώτες, μετά όσες μέλλουν,
// η καθεμία με τη λήξη της (ή την ημερομηνία της, αν δεν έχει λήξη).
// ═══════════════════════════════════════════════════════════════════════════
import { isOverdue } from './attention';
import type { LedgerEntry } from './ledger';

const when = (e: Pick<LedgerEntry, 'due' | 'date'>): string => e.due || e.date || '';

/**
 * Οι ανεξόφλητες, ληξιπρόθεσμες πρώτες. Το `keep` κρατά στη λίστα (στο τέλος)
 * όσες πληρώθηκαν μόλις, ώστε να φανεί η κατάσταση «Πληρώθηκε ✓».
 */
export function openBillsFirst(
  entries: readonly LedgerEntry[], today: string, keep: (e: LedgerEntry) => boolean = () => false,
): LedgerEntry[] {
  const open = entries.filter(e => !e.paid);
  const rank = (e: LedgerEntry) => (isOverdue(e, today) ? 0 : 1);
  open.sort((a, b) => rank(a) - rank(b) || (when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : 0));
  return [...open, ...entries.filter(e => e.paid && keep(e))];
}

/** Η επόμενη ανεξόφλητη που δεν έχει λήξει, η πιο κοντινή. `null` όταν δεν υπάρχει. */
export function nextBill(entries: readonly LedgerEntry[], today: string): LedgerEntry | null {
  const ahead = entries.filter(e => !e.paid && !isOverdue(e, today) && when(e) >= today);
  ahead.sort((a, b) => (when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : 0));
  return ahead[0] ?? null;
}
