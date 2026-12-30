// ΑΚΥΡΗ ΕΙΣΟΔΟΣ, ΕΙΠΩΜΕΝΗ (έλεγχος υπολογιστών, 10/12/2026).
//
// Οι δημόσιοι υπολογισμοί διάβαζαν κάθε πεδίο με `Math.max(0, parseAmount(s) ?? 0)`:
// «-500» ή «abc» στο ενοίκιο μετρούσε μηδέν, χωρίς λέξη. Το αποτέλεσμα
// έμενε ίδιο (ο τύπος δεν αλλάζει)· αλλάζει ότι η φόρμα λέει σε μία γραμμή τι
// δεν διαβάστηκε και με ποια τιμή έγινε ο υπολογισμός (`ToolClampNote`).
import { parseAmount } from '@/lib/core/greek';
import { fmtFor } from '@/lib/core/format';

/** Τι δεν πάει καλά σε ένα ποσό: αρνητικό, όχι αριθμός ή τίποτα. Κενό πεδίο δεν είναι λάθος. */
export function amountProblem(raw: string): 'negative' | 'text' | null {
  const t = (raw ?? '').trim();
  if (!t) return null;
  const n = parseAmount(t);
  if (n === null) return 'text';
  return n < 0 ? 'negative' : null;
}

/** Η γραμμή για ένα ποσό που δεν διαβάστηκε, ή `false`. */
export function amountNote(label: string, raw: string, en: boolean): string | false {
  const p = amountProblem(raw);
  if (!p) return false;
  if (en) return p === 'negative' ? `${label}: no negative amounts; calculated with 0.` : `${label}: not a number; calculated with 0.`;
  return p === 'negative' ? `${label}: χωρίς αρνητικό ποσό· υπολογίστηκε 0.` : `${label}: δεν είναι αριθμός· υπολογίστηκε 0.`;
}

/**
 * Η γραμμή για ποσοστό εκτός ορίων, ή `false`. Πάνω από το άνω όριο ο
 * υπολογισμός γίνεται με το άνω όριο· κάτω από το κάτω όριο με το άνω όριο όταν
 * το κάτω είναι θετικό (ποσοστό ιδιοκτησίας: 0 σημαίνει «ολόκληρο»), αλλιώς με
 * το κάτω.
 */
export function percentNote(label: string, raw: string, min: number, max: number, en: boolean): string | false {
  const t = (raw ?? '').trim();
  if (!t) return false;
  const n = parseAmount(t.replace(/%\s*$/, ''));
  let used: number | null = null;
  if (n === null) used = min > 0 ? max : min;
  else if (n > max) used = max;
  else if (n < min) used = min > 0 ? max : min;
  if (used === null) return false;
  const { fpRate } = fmtFor(en ? 'en' : 'el');
  return en ? `${label}: from ${fpRate(min)} to ${fpRate(max)}; calculated with ${fpRate(used)}.` : `${label}: από ${fpRate(min)} έως ${fpRate(max)}· υπολογίστηκε ${fpRate(used)}.`;
}
