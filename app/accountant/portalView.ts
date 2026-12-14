// ═══════════════════════════════════════════════════════════════════════════
// Η ΟΘΟΝΗ ΤΟΥ ΠΕΛΑΤΗ ΣΤΗΝ ΠΥΛΗ, ΧΩΡΙΣ REACT
// ─────────────────────────────────────────────────────────────────────────
// Η κατάσταση της χρήσης (statement.ts) δίνει τις γραμμές και τα σύνολα. Εδώ
// ζει ό,τι χρειάζεται η ΟΘΟΝΗ πάνω τους: οι στήλες του πίνακα ανά ακίνητο, οι
// δαπάνες ανά κατηγορία και το ποσό όπως επικολλάται στο TAXISnet. Ηταν
// πράξεις μέσα στο JSX· εδώ δοκιμάζονται (portalView.test.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { roundHalfUp } from '@/lib/core/money';
import { shareOf, type PortalExpense, type PropertyLine } from './statement';

export const NO_CATEGORY = 'Χωρίς κατηγορία';

const cents = (n: number) => roundHalfUp(n, 2);

/** Οι δαπάνες ανά κατηγορία, η μεγαλύτερη πρώτη· σε ισοπαλία αλφαβητικά. */
export function expensesByCategory(expenses: readonly PortalExpense[]): [string, number][] {
  const m = new Map<string, number>();
  for (const e of expenses) {
    const k = e.category?.trim() || NO_CATEGORY;
    m.set(k, (m.get(k) ?? 0) + (Number(e.amount) || 0));
  }
  return [...m.entries()].map(([k, v]) => [k, cents(v)] as [string, number])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'el'));
}

/**
 * Το ποσό όπως γράφεται σε πεδίο του TAXISnet: υποδιαστολή κόμμα, δύο δεκαδικά,
 * χωρίς διαχωριστικό χιλιάδων και χωρίς σύμβολο. Η τελεία των χιλιάδων
 * («9.600,00») σε πεδίο ποσού διαβάζεται ως υποδιαστολή.
 */
export function taxisAmount(n: number): string {
  return cents(n).toFixed(2).replace('.', ',');
}

/** Μία γραμμή του πίνακα ανά ακίνητο: τα ποσά της, όπως στο Ε2. */
export interface PropertyRow {
  name: string;
  /** Ενοίκια της χρήσης (δεδουλευμένα), η βάση του Ε2. */
  rent: number;
  /** Ανείσπρακτα της χρήσης· `null` όταν η βάση δεν ξεχωρίζει την είσπραξη. */
  unpaid: number | null;
  shortGross: number;
  income: number;
  expenses: number;
  /** Ποσοστό συνιδιοκτησίας, μόνο όταν είναι κάτω από 100. */
  share: number | null;
  incomeShare: number;
  expensesShare: number;
  missingAtak: boolean;
}

export function propertyRows(lines: readonly PropertyLine[]): PropertyRow[] {
  return lines.map(l => {
    const pct = Number(l.p.ownership);
    const partial = Number.isFinite(pct) && pct > 0 && pct < 100;
    return {
      name: l.p.name,
      rent: l.rentAnnual,
      unpaid: l.rentCollected === null ? null : cents(Math.max(0, l.rentAnnual - l.rentCollected)),
      shortGross: l.shortGross,
      income: l.income,
      expenses: l.expenses,
      share: partial ? pct : null,
      incomeShare: cents(shareOf(l.income, l.p.ownership)),
      expensesShare: cents(shareOf(l.expenses, l.p.ownership)),
      missingAtak: !l.p.atak,
    };
  });
}

/**
 * Η ΓΡΑΜΜΗ ΤΗΣ ΑΛΛΑΓΗΣ ΑΦΜ ΣΤΗ ΛΙΣΤΑ ΤΩΝ ΠΕΛΑΤΩΝ. Εγραφε «άλλαξε το ΑΦΜ του σε
 * 23/11/2026» και η ημερομηνία διαβαζόταν ως το νέο ΑΦΜ. `when` είναι η μέρα της
 * αλλαγής, ήδη γραμμένη ως ημερομηνία (ΗΗ/ΜΜ/ΕΕΕΕ).
 */
export function afmChangedLine(when: string): string {
  return `Ο πελάτης άλλαξε το ΑΦΜ του στις ${when}. Για το myDATA χρειάζεται έλεγχος στο myAADE του γραφείου.`;
}
