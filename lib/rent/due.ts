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
// ΟΦΕΙΛΟΜΕΝΗ είναι η δόση της οποίας η περίοδος έχει έρθει (μήνας ≤ τρέχων
// μήνας Ελλάδας) ή η λήξη έχει περάσει (`due_date` ≤ σήμερα). Οι υπόλοιπες
// ανεξόφλητες «αναμένονται» και λέγονται χωριστά, χωρίς να αφαιρούνται.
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
  const y = Number(r.period_year), m = Number(r.period_month);
  if (Number.isFinite(y) && m >= 1 && m <= 12 && `${y}-${p2(m)}` <= today.slice(0, 7)) return true;
  return !!r.due_date && r.due_date.slice(0, 10) <= today;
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

/** Η γραμμή των δόσεων που δεν έχουν λήξει, κάτω από την Κατάσταση (δεν αφαιρούνται). */
export const notYetDueLabel = (year: number): string => `Αναμένονται έως 31/12/${year}`;
