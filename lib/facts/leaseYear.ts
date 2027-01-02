// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΜΙΣΘΩΜΑ ΤΗΣ ΧΡΟΝΙΑΣ: ΜΟΝΟ ΟΙ ΜΗΝΕΣ ΤΗΣ ΜΙΣΘΩΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΜΕΤΡΗΜΕΝΟ (εικονικοί πελάτες, 30/12/2026). Η βάση του φόρου ήταν το μίσθωμα × 12,
// όποτε κι αν άρχισε η μίσθωση: από 01/03 με 550,50€ η Επισκόπηση έγραφε έσοδα
// 6.606,00€ και φόρο 941,36€ αντί για 5.505,00€ και 784,46€. Με έναρξη τον
// επόμενο χρόνο έγραφε και πάλι δώδεκα μήνες.
//
// ΤΟ ΔΕΔΟΥΛΕΥΜΕΝΟ ΤΟΥ ΕΤΟΥΣ, όπως το δηλώνει το Ε2 (βλ. taxIncome.ts):
//   1. κάθε δόση του έτους, πληρωμένη ή όχι, με το δικό της ποσό. Έτσι η αύξηση
//      μέσα στη χρονιά και ο προηγούμενος ενοικιαστής μετρούν με ό,τι οφειλόταν·
//   2. οι μήνες της μίσθωσης χωρίς δόση ακόμη (οι επόμενοι), με το σημερινό
//      μίσθωμα και μόνο από την έναρξη ως τη λήξη.
// ═══════════════════════════════════════════════════════════════════════════
import { rentIncomeOf } from '@/lib/rent/split';
import { roundHalfUp } from '@/lib/core/money';
import { instalmentStep, type IncomeRent } from '@/lib/income/propertyIncome';

export interface LeaseSpan {
  monthly: number;
  /** ISO. Χωρίς έναρξη, από τον Ιανουάριο. */
  start?: string | null;
  /** ISO. Χωρίς λήξη, ως τον Δεκέμβριο. */
  end?: string | null;
  /** Ο ενοικιαστής: οι δόσεις του κρίνουν τους δικούς του μήνες, όχι του συγκατοίκου. */
  id?: string | null;
  /** Πόσους μήνες καλύπτει μία δόση (lib/rent/frequency.ts). */
  step?: number;
  /** Το συμβόλαιο έληξε και ο ενοικιαστής μένει: τα έσοδα είναι εκτίμηση. */
  held?: boolean;
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})/;
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/**
 * Ο τελευταίος μισθωτικός μήνας, ως «έτος × 12 + μήνας − 1». Μίσθωση από 15/12 ως 14/12
 * έχει δώδεκα μήνες, όχι δεκατρείς: νέος μήνας αρχίζει μόνο αν η ημέρα της έναρξης
 * πέφτει ΠΡΙΝ από τη λήξη. Ισχύει και για λήξη γραμμένη στην ίδια ημέρα («01/10»).
 */
export function lastLeaseMonth(start: string, end: string): number | null {
  const s = DAY.exec(start), e = DAY.exec(end);
  if (!s || !e) return null;
  const from = Number(s[1]) * 12 + Number(s[2]) - 1;
  const to = Number(e[1]) * 12 + Number(e[2]) - 1;
  const starts = Math.min(Number(s[3]), lastDay(Number(e[1]), Number(e[2])));
  return Math.max(from, Number(e[3]) > starts ? to : to - 1);
}

/** Οι μήνες (1 έως 12) του έτους που πιάνει μία μίσθωση. */
export function leaseMonthsOf(l: LeaseSpan, year: number): number[] {
  const s = DAY.exec(l.start ?? '');
  const from = s ? Number(s[1]) * 12 + Number(s[2]) - 1 : year * 12;
  const e = DAY.exec(l.end ?? '');
  const to = !e ? year * 12 + 11 : (s ? lastLeaseMonth(l.start as string, l.end as string) : Number(e[1]) * 12 + Number(e[2]) - 1) ?? year * 12 + 11;
  const out: number[] = [];
  for (let k = Math.max(from, year * 12); k <= Math.min(to, year * 12 + 11); k++) out.push((k % 12) + 1);
  return out;
}

/**
 * Το μίσθωμα που αναλογεί στο έτος, όλου του ακινήτου.
 *
 * Η ΔΟΣΗ ΑΝΗΚΕΙ ΟΛΟΚΛΗΡΗ ΣΤΟ ΕΤΟΣ ΤΗΣ, όπως στο Ε2. Τριμηνιαία από 01/11 έχει δόσεις
 * Φεβρουάριο, Μάιο, Αύγουστο, Νοέμβριο: ο Ιανουάριος μέτρησε ήδη στο προηγούμενο έτος
 * με τη δόση του Νοεμβρίου. Γι' αυτό συμπληρώνονται ΔΟΣΕΙΣ που λείπουν, όχι μήνες.
 */
export function leaseYearIncome(i: { rents: readonly IncomeRent[]; leases: readonly LeaseSpan[]; year: number }): number {
  return roundHalfUp(leaseYearMonths(i).reduce((a, b) => a + b, 0), 2);
}

/** Το ίδιο ποσό στον μήνα κάθε δόσης (Ιανουάριος πρώτος). Δόση χωρίς μήνα μοιράζεται ισόποσα. */
export function leaseYearMonths(i: { rents: readonly IncomeRent[]; leases: readonly LeaseSpan[]; year: number }): number[] {
  const rents = i.rents.filter(r => (r.period_year ?? i.year) === i.year);
  const monthOf = (r: IncomeRent) => Number(r.period_month) || 0;
  const seen = instalmentStep(rents.map(monthOf));
  const out = rentMonths(rents);
  for (const l of i.leases) {
    if (!(l.monthly > 0)) continue;
    const step = l.step ?? 1;
    const covered = new Set<number>();
    for (const r of rents) {
      if (l.id && r.tenant_id && r.tenant_id !== l.id) continue;
      // Πόσους μήνες πιάνει: το λέει η συχνότητα ή, αν άλλαξε στο μεταξύ, το ποσό της.
      const times = Math.round(rentIncomeOf(r) / l.monthly * 100) / 100;
      const span = Math.max(l.step ?? seen, times === 2 || times === 3 ? times : 1);
      const m = monthOf(r);
      if (m >= 1) for (let k = m; k < m + span && k <= 12; k++) covered.add(k);
    }
    const s = DAY.exec(l.start ?? '');
    const first = s ? Number(s[2]) - 1 : 0;
    const starts = leaseMonthsOf(l, i.year).filter(m => ((m - 1 - first) % step + step) % step === 0);
    for (const m of starts) if (!covered.has(m)) out[m - 1] += l.monthly * step;
  }
  return out;
}

/** Το μίσθωμα των καταγεγραμμένων δόσεων ανά μήνα. */
export function rentMonths(rents: readonly IncomeRent[]): number[] {
  const out: number[] = new Array(12).fill(0);
  for (const r of rents) {
    const m = Number(r.period_month) || 0, v = rentIncomeOf(r);
    if (m >= 1 && m <= 12) out[m - 1] += v;
    else for (let k = 0; k < 12; k++) out[k] += v / 12;
  }
  return out;
}
