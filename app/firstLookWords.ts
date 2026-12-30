// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΛΕΞΕΙΣ ΤΗΣ ΠΡΩΤΗΣ ΜΑΤΙΑΣ, ΕΤΟΙΜΕΣ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η νησίδα (app/HeroFirstLook.tsx) δεν παίρνει συναρτήσεις ούτε λεξικά: μόνο
// κείμενα, με την ημερομηνία και τις ημέρες ήδη γραμμένες στη γλώσσα της
// σελίδας. Το μόνο κενό που γεμίζει ο περιηγητής είναι ο φόρος («{tax}»).
// ═══════════════════════════════════════════════════════════════════════════
import { fmtFor } from '@/lib/core/format';
import type { FirstLookFacts } from '@/lib/home/firstLook';
import type { HomeCopy } from './homeCopy';

export interface FirstLookWords {
  label: string; unit: string; placeholder: string;
  tax: string; taxEmpty: string; taxBad: string; taxSrc: string;
  next: string; nextTitle: string; nextWhen: string;
  /** [χωρίς ενοίκιο, με ενοίκιο] */
  folder: string; folderOf: readonly [string, string]; folderNote: readonly [string, string];
  /** Το κουμπί με ενοίκιο («Αποθήκευση υπολογισμού») και χωρίς («Ξεκίνα χωρίς συνδρομή»). */
  cta: string; ctaPlain: string;
  /** Δύο προτάσεις, μία ανά γραμμή στο κινητό. */
  note: readonly [string, string];
  /** Η γραμμή για όποιον δεν εισπράττει ενοίκιο: [ερώτηση, διεύθυνση, σύνδεσμος]. */
  others: readonly (readonly [string, string, string])[];
  /** Η σύνοψη του αναγνώστη οθόνης, με «{tax}» στη θέση του φόρου. */
  liveTail: string;
}

export function firstLookWords(c: HomeCopy, facts: FirstLookFacts, taxSrc: string): FirstLookWords {
  const f = c.first;
  const { date } = fmtFor(c.locale);
  const d = facts.deadline;
  // Οι ημέρες είναι ο αριθμός· η ημερομηνία και η υποχρέωση η γραμμή από κάτω.
  // Στο κινητό «31/12/2026 · σε 7 ημέρες» δεν χωρούσε δίπλα στην ετικέτα.
  const nextWhen = d ? c.inDays(d.days) : '';
  const nextTitle = d ? `${date(d.date)} · ${d.title}` : '';
  const r = facts.folder.withRent;
  return {
    label: f.label, unit: f.unit, placeholder: f.placeholder,
    tax: f.tax(facts.year), taxEmpty: f.taxEmpty, taxBad: f.taxBad, taxSrc,
    next: f.next, nextTitle, nextWhen,
    // Πριν γραφτεί ενοίκιο ο φάκελος δεν μετρά ακόμη: «0 από 9» και «θέλει ακόμη 3
    // στοιχεία» διαβάζονταν ως εκκρεμότητα πριν καν ξεκινήσει ο επισκέπτης.
    folder: f.folder, folderOf: [f.folderWait, f.folderOf(r.done, r.total)],
    folderNote: [f.folderWaitNote, f.folderNote(r.blockingYours)],
    cta: f.cta, ctaPlain: c.cta, note: f.note, others: f.others,
    liveTail: f.live('{tax}', d ? `${d.title}, ${date(d.date)}, ${nextWhen}` : '', f.folderOf(r.done, r.total)),
  };
}
