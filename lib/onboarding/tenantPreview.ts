// Τι θα δει ο χρήστης μόλις γραφτεί ο ενοικιαστής στον οδηγό νέου ακινήτου: το επόμενο ενοίκιο
// και αν υπάρχουν ήδη περασμένες δόσεις, που τότε ρωτάμε αν πληρώθηκαν. Η ημέρα λήξης της δόσης
// είναι η προεπιλογή της φόρμας ενοικιαστή· αλλάζει από την καρτέλα του.
import { instalmentPeriods } from '@/lib/rent/frequency';

export interface TenantPreview {
  /** Η πρώτη δόση που δεν έχει λήξει ακόμη, μέσα στη μίσθωση. */
  next: string | null;
  /** Υπάρχουν δόσεις που έληξαν πριν από σήμερα. */
  past: boolean;
}

export function tenantPreview(input: { start: string; end: string; rent: number | null; today: string; dueDay?: number }): TenantPreview {
  const { start, end, rent, today } = input;
  if (!start || !rent || rent <= 0) return { next: null, past: false };
  // Ως τον επόμενο μήνα του σημερινού ή της έναρξης, όποιος είναι αργότερα: εκεί βρίσκεται η επόμενη δόση.
  const from = start > today ? start : today;
  const y = Number(from.slice(0, 4)), m = Number(from.slice(5, 7));
  const dues = instalmentPeriods({ startISO: start, lastYear: m === 12 ? y + 1 : y, lastMonth: m === 12 ? 1 : m + 1, freq: 'monthly', dueDay: input.dueDay ?? 1 })
    .map(p => p.due_date).filter(d => !end || d <= end);
  return { next: dues.find(d => d >= today) ?? null, past: dues.some(d => d < today) };
}

/** Οι τρεις ημέρες που αρχίζει συνήθως μια μίσθωση: η 1η αυτού του μήνα, η σημερινή, η 1η του επόμενου. */
export function startChoices(today: string): string[] {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  return [...new Set([`${today.slice(0, 7)}-01`, today, next])];
}
