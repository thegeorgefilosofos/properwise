// ═══════════════════════════════════════════════════════════════════════════
// «ΕΞΟΦΛΗΘΗΚΕ» ΑΠΟ ΚΙΝΗΣΗ ΤΡΑΠΕΖΑΣ: Η ΔΟΣΗ ΚΑΙ Η ΑΠΟΔΕΙΞΗ ΜΑΖΙ
// ─────────────────────────────────────────────────────────────────────────
// Ο,τι έκανε το `apply` του RentBankPanel, έξω από το component ώστε να
// δοκιμάζεται: σημειώνει τις δόσεις πληρωμένες και γράφει την κίνηση που τις
// εξόφλησε (`rent_bank_matches`). Αν η απόδειξη δεν γραφτεί, οι δόσεις γυρίζουν
// πίσω στο απλήρωτο: τίποτα δεν μένει μισό.
// ═══════════════════════════════════════════════════════════════════════════
import * as rentStore from '@/lib/data/rent';
import * as bankStore from '@/lib/data/rentBank';
import { ensureDpa } from '@/lib/legal/dpa';

export interface BankSettlement {
  /** Η δόση: αναγνωριστικό και λήξη (για τις ημέρες καθυστέρησης). */
  payment: { id: string; due_date: string | null };
  /** Η γραμμή του αντιγράφου που την εξόφλησε, όπως γράφεται στην απόδειξη. */
  match: bankStore.BankMatch;
}

export type SettleRefusal = 'dpa' | 'write' | 'proof';

/**
 * Εξοφλεί και κρατά την κίνηση. Επιστρέφει τις δόσεις που εξοφλήθηκαν, ή γιατί
 * δεν εξοφλήθηκε καμία: `dpa` όταν δεν έγινε αποδοχή της σύμβασης επεξεργασίας,
 * `write` όταν δεν γράφτηκε ούτε μία δόση, `proof` όταν δεν γράφτηκε η απόδειξη.
 */
export async function settleFromBank(
  db: bankStore.Db, userId: string, list: BankSettlement[], method: string,
): Promise<{ ids: string[]; refused: SettleRefusal | null; rows: bankStore.BankMatch[] }> {
  // Ο ΠΛΗΡΩΤΗΣ ΕΙΝΑΙ ΣΤΟΙΧΕΙΟ ΤΡΙΤΟΥ (docs/legal/dpa.md §4, /terms#epexergasia):
  // χωρίς αποδοχή της σύμβασης επεξεργασίας δεν γράφεται ούτε η δόση ούτε η κίνηση.
  if (!(await ensureDpa(db))) return { ids: [], refused: 'dpa', rows: [] };
  return writeSettlement(db, userId, list, method);
}

/**
 * Η εγγραφή χωρίς την ερώτηση της σύμβασης. Μόνο για τον διακομιστή, που έχει
 * ήδη δει την αποδοχή στα στοιχεία του χρήστη (lib/banking/rentSync.ts): εκεί δεν
 * υπάρχει οθόνη να ρωτήσει.
 */
export async function writeSettlement(
  db: bankStore.Db, userId: string, list: BankSettlement[], method: string,
): Promise<{ ids: string[]; refused: SettleRefusal | null; rows: bankStore.BankMatch[] }> {
  const ok: string[] = [];
  for (const { payment, match } of list) {
    const { error } = await rentStore.markPaid(db, payment.id, payment.due_date, match.booked_on, method);
    if (error) break;
    ok.push(payment.id);
  }
  if (!ok.length) return { ids: [], refused: 'write', rows: [] };
  const rows = list.filter(x => ok.includes(x.payment.id)).map(x => x.match);
  const { error } = await bankStore.saveMatches(db, userId, rows);
  if (error) {
    for (const id of ok) await rentStore.markUnpaid(db, id);
    return { ids: [], refused: 'proof', rows: [] };
  }
  return { ids: ok, refused: null, rows };
}
