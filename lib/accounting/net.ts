// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΑΘΑΡΟ ΜΕΤΑ ΤΟΝ ΦΟΡΟ, ΜΙΑ ΣΥΝΑΡΤΗΣΗ ΓΙΑ ΔΥΟ ΟΘΟΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Η κορυφή της Επισκόπησης και η γραμμή πριν από τις δόσεις δανείου στην
// «Κατάσταση αποτελεσμάτων» της Λογιστικής. Πριν, η Επισκόπηση δεν αφαιρούσε
// τον ΕΝΦΙΑ: 2.104,09€ απέναντι σε 1.676,09€ για το ίδιο ακίνητο. Το καθαρό
// είναι ό,τι μένει μετά από δαπάνες, φόρο εισοδήματος ΚΑΙ φόρους του ακινήτου
// (ΕΝΦΙΑ, τέλη)· οι δόσεις δανείου μένουν έξω, είναι χρηματοδότηση.
// Η ετικέτα είναι μία: NET_LABELS.el.afterTax (lib/facts/labels.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { roundHalfUp } from '../core/money';

export interface NetParts {
  /** Τα έσοδα που μετρούν (για τη Λογιστική, χωρίς όσα δεν εισπράχθηκαν). */
  income: number;
  /** Οι δαπάνες, χωρίς τον ΕΝΦΙΑ, που μπαίνει στο `propertyTaxes`. */
  expenses: number;
  /** Οι προμήθειες των πλατφορμών, όταν η οθόνη τις λέει χωριστά. */
  fees?: number;
  /** Ο φόρος εισοδήματος (ή το μερίδιο του ακινήτου). */
  incomeTax: number;
  /** ΕΝΦΙΑ και τέλη του ακινήτου. */
  propertyTaxes?: number;
}

export function netAfterTax(p: NetParts): number {
  return roundHalfUp(p.income - p.expenses - (p.fees ?? 0) - p.incomeTax - (p.propertyTaxes ?? 0), 2);
}

/** Το ποσό του ΕΝΦΙΑ που δεν είναι ήδη μέσα στις δαπάνες ως δαπάνη «ΕΝΦΙΑ». */
export function enfiaNotRecorded(annual: number, entries: readonly { category: string; amount: number }[]): number {
  const recorded = entries.filter(e => e.category === ENFIA_CATEGORY).reduce((s, e) => s + e.amount, 0);
  return Math.max(0, roundHalfUp(annual - recorded, 2));
}

/** Η κατηγορία δαπάνης του ΕΝΦΙΑ, όπως τη φιλτράρει και η Λογιστική (useAccounting). */
const ENFIA_CATEGORY = 'ΕΝΦΙΑ';
