// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΕΧΕΙ ΛΗΞΕΙ ΚΑΙ ΤΙ ΑΝΑΜΕΝΕΤΑΙ: ΚΑΘΑΡΗ ΛΟΓΙΚΗ, ΚΑΜΙΑ ΒΑΣΗ
// ═══════════════════════════════════════════════════════════════════════════
//
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ (10/12/2026). Η Λογιστική έγραφε «Ανείσπρακτα» ως
// `δεδουλευμένα έτους − εισπραγμένα έτους`, δηλαδή μετρούσε και τον Δεκέμβριο
// στις 24 Νοεμβρίου. Στον πάγκο: 1.800,00€ εκεί που η κάρτα του μισθωτή έγραφε
// 1.350,00€. Ο ίδιος αριθμός πήγαινε στο κουτάκι «διεκδικήθηκαν νομικά», που
// αλλάζει τον φόρο: μια δόση που δεν έχει λήξει δεν μπορεί να έχει διεκδικηθεί.
//
// ΟΦΕΙΛΟΜΕΝΗ είναι η δόση που έχει ΛΗΞΕΙ, με την ίδια σύμβαση με την κάρτα του
// μισθωτή (`due_date < σήμερα`):
//   1. με ημερομηνία λήξης: μόνο αν η λήξη είναι πριν από σήμερα,
//   2. χωρίς λήξη: αν ο μήνας της περιόδου είναι πριν από τον τρέχοντα μήνα,
//   3. χωρίς λήξη και χωρίς μήνα: αν η χρήση έχει κλείσει.
// Η πρώτη εκδοχή μετρούσε και τη δόση του τρέχοντος μήνα με λήξη αργότερα μέσα
// στον μήνα (αξιολόγηση #745). Οι υπόλοιπες ανεξόφλητες «αναμένονται» και
// λέγονται χωριστά.
import { rentIncomeOf, type RentSplit } from './split';

export interface DueRow extends RentSplit {
  period_year?: number | null;
  period_month?: number | null;
  paid?: boolean | null;
  due_date?: string | null;
}

export interface RentDueSplit {
  /** Μίσθωμα των δόσεων του έτους που έχουν ήδη λήξει (εξοφλημένες ή όχι). */
  due: number;
  /** Μίσθωμα των εξοφλημένων δόσεων του έτους. */
  collected: number;
  /** `max(0, due − εισπραγμένα από τις ληγμένες)`: ό,τι έχει λήξει και δεν
   *  εισπράχθηκε. Μια προπληρωμή του Δεκεμβρίου ΔΕΝ συμψηφίζει ανεξόφλητο Νοέμβριο. */
  uncollected: number;
  /** Ανεξόφλητες δόσεις του έτους που δεν έχουν λήξει ακόμη. */
  notYetDue: number;
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** Εχει λήξει η δόση στις `today` («YYYY-MM-DD», ημερομηνία Ελλάδας); */
export function isRentDue(r: DueRow, today: string): boolean {
  if (r.due_date) return r.due_date.slice(0, 10) < today;
  const y = Number(r.period_year), m = Number(r.period_month);
  if (!Number.isFinite(y) || !r.period_year) return false;
  if (m >= 1 && m <= 12) return `${y}-${p2(m)}` < today.slice(0, 7);
  return y < Number(today.slice(0, 4));
}

/** Οφειλόμενα, εισπραγμένα, ανείσπρακτα και αναμενόμενα του έτους. */
export function rentDueSplit(rows: readonly DueRow[], year: number, today: string): RentDueSplit {
  let due = 0, collected = 0, collectedDue = 0, notYetDue = 0;
  for (const r of rows) {
    if (r.period_year !== year) continue;
    const v = rentIncomeOf(r);
    if (r.paid) collected += v;
    if (isRentDue(r, today)) { due += v; if (r.paid) collectedDue += v; }
    else if (!r.paid) notYetDue += v;
  }
  return { due, collected, uncollected: Math.max(0, due - collectedDue), notYetDue };
}


/**
 * Το ληξιπρόθεσμο ΜΙΣΘΩΜΑ (χωρίς υπηρεσίες) με τη σύμβαση της κάρτας του
 * μισθωτή: ανεξόφλητη δόση με λήξη πριν από σήμερα. Ίδιο μέγεθος με τα
 * «Ανείσπρακτα» της Κατάστασης, ώστε ο έλεγχος ίδιου αριθμού να συγκρίνει όμοια.
 */
export function overdueRentOf(rows: readonly DueRow[], today: string, year?: number): number {
  // Με `year`, μόνο οι δόσεις εκείνης της χρήσης, όπως τα «Ανείσπρακτα» της Λογιστικής.
  return rows.reduce((s, r) => (!r.paid && r.due_date && r.due_date.slice(0, 10) < today && (year == null || r.period_year === year) ? s + rentIncomeOf(r) : s), 0);
}

/**
 * Τα ποσά ενοικίου της χρήσης για όποιον τα λέει με λόγια (η Νόα): το
 * δεδουλευμένο μίσθωμα του έτους και η ίδια διάσπαση με τη Λογιστική. Η Νόα
 * έλεγε «ανείσπρακτα 1.800€» από το `amount` όλου του έτους ενώ η Λογιστική
 * και η κάρτα του μισθωτή έλεγαν 1.350€ (αξιολόγηση #745).
 */
export function rentYearFigures(rows: readonly DueRow[], year: number, today: string): RentDueSplit & { accrued: number } {
  const accrued = rows.reduce((s, r) => (r.period_year === year ? s + rentIncomeOf(r) : s), 0);
  return { ...rentDueSplit(rows, year, today), accrued };
}
