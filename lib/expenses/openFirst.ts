// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΑΝΟΙΧΤΕΣ ΠΡΩΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Οι Δαπάνες ανοίγουν στις «Ανοιχτές» όποτε υπάρχουν ανεξόφλητες: αυτό ζητά
// κίνηση σήμερα, όχι το ιστορικό. Οι ληξιπρόθεσμες πρώτες, μετά όσες μέλλουν,
// η καθεμία με τη λήξη της (ή την ημερομηνία της, αν δεν έχει λήξη).
// ═══════════════════════════════════════════════════════════════════════════
import { isOverdue } from './attention';
import type { LedgerEntry } from './ledger';
import { expectedSeries } from './expected';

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
function nextBill(entries: readonly LedgerEntry[], today: string): LedgerEntry | null {
  const ahead = entries.filter(e => !e.paid && !isOverdue(e, today) && when(e) >= today);
  ahead.sort((a, b) => (when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : 0));
  return ahead[0] ?? null;
}

export interface NextUp {
  title: string; vendor: string | null; category: string; amount: number; date: string
  /** Πρόβλεψη από το ιστορικό (όχι καταχωρημένη χρέωση): η οθόνη τη λέει «Αναμένεται» με «≈». */
  predicted: boolean
}

const monthAdd = (ym: string, n: number): string => {
  const t = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + n;
  return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`;
};

/**
 * Η ΜΕΡΑ ΚΟΒΕΤΑΙ ΣΤΗΝ ΤΕΛΕΥΤΑΙΑ ΤΟΥ ΜΗΝΑ: καμία 31/02. Το `typicalDay` είναι
 * σήμερα ως 28, αλλά η ημερομηνία δεν στηρίζεται σε αυτό.
 */
export function dayIn(ym: string, day: number): string {
  const last = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
  return `${ym}-${String(Math.min(Math.max(1, day), last)).padStart(2, '0')}`;
}

/**
 * «ΕΠΟΜΕΝΗ» ΓΙΑ ΤΟ ΠΛΑΚΙΔΙΟ ΤΟΥ ΜΗΝΑ. Πρώτα η πιο κοντινή ανεξόφλητη που δεν
 * έληξε· αλλιώς η επόμενη αναμενόμενη πάγια χρέωση από το ιστορικό
 * (`expectedSeries`, τυπικό ποσό και τυπική μέρα). `null` όταν δεν υπάρχει.
 */
export function nextUp(entries: readonly LedgerEntry[], today: string): NextUp | null {
  const bill = nextBill(entries, today);
  if (bill) return { title: bill.title, vendor: bill.vendor, category: bill.category, amount: bill.amount, date: bill.due || bill.date, predicted: false };
  const series = expectedSeries(entries, new Date(`${today}T12:00:00`));
  const ahead = series.map(s => {
    let ym = monthAdd(s.lastMonth, s.everyMonths);
    let date = dayIn(ym, s.typicalDay);
    while (date < today) { ym = monthAdd(ym, s.everyMonths); date = dayIn(ym, s.typicalDay); }
    return { title: s.title, vendor: s.vendor, category: s.category, amount: s.typicalAmount, date, predicted: true };
  }).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return ahead[0] ?? null;
}

/**
 * ΤΟ ΠΛΑΚΙΔΙΟ ΤΗΣ «ΕΠΟΜΕΝΗΣ». Πρόβλεψη δεν λέγεται σαν γεγονός (αξιολόγηση
 * #748): «Αναμένεται» και «≈» πριν από το ποσό· η καταχωρημένη χρέωση μένει
 * «Επόμενη» με σκέτο ποσό.
 */
export function nextUpTile(up: NextUp, words: { next: string; expected: string }, money: (n: number) => string): { label: string; value: string } {
  return up.predicted
    ? { label: words.expected, value: `≈\u00a0${money(up.amount)}` }
    : { label: words.next, value: money(up.amount) };
}
