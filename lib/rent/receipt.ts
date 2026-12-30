// ΤΙ ΒΕΒΑΙΩΝΕΙ ΜΙΑ ΑΠΟΔΕΙΞΗ ΟΤΑΝ Ο ΜΗΝΑΣ ΕΧΕΙ ΧΩΡΙΣΤΕΙ (εικονικοί πελάτες, 30/12/2026).
// Για 299,50€ από δόση 700€ η απόδειξη έγραφε «εξοφλήθηκε» και οι δύο αποδείξεις του
// μήνα είχαν τον ίδιο αριθμό. Οι γραμμές ενός μήνα διαβάζονται πάντα μαζί.
import { roundHalfUp } from '@/lib/core/money';

export interface PeriodRow { period_year: number; period_month: number; part?: number | null; paid: boolean; amount: number }

const key = (r: PeriodRow) => `${r.period_year}-${String(r.period_month).padStart(2, '0')}`;

/** Ο αριθμός της απόδειξης, αν είναι έναντι της δόσης και πόσα μένουν απλήρωτα. */
export function receiptPart(p: PeriodRow, rows: readonly PeriodRow[]): { num: string; split: boolean; rest: number } {
  const month = rows.filter(r => key(r) === key(p));
  const last = month.reduce((m, r) => Math.max(m, r.part ?? 0), 0);
  if (last === 0) return { num: key(p), split: false, rest: 0 };
  return {
    num: `${key(p)}/${(p.part ?? 0) || last + 1}`, split: true,
    rest: roundHalfUp(month.reduce((t, r) => t + (r.paid ? 0 : r.amount), 0), 2),
  };
}

/** Πόσες δόσεις έκλεισαν: ο χωρισμένος μήνας μετρά μία φορά και μόνο όταν πληρώθηκε όλος. */
export function monthsSettled(rows: readonly PeriodRow[]): { paid: number; total: number } {
  // Η δόση είναι η γραμμή `part` 0· τα κομμάτια της απλώς την κρατούν ανοιχτή όσο δεν έχουν μπει.
  const bases = rows.filter(r => !r.part), parts = rows.filter(r => r.part);
  const openPart = new Set(parts.filter(r => !r.paid).map(key));
  const orphans = [...new Set(parts.map(key))].filter(k => !bases.some(b => key(b) === k));
  return {
    paid: bases.filter(r => r.paid && !openPart.has(key(r))).length + orphans.filter(k => !openPart.has(k)).length,
    total: bases.length + orphans.length,
  };
}
