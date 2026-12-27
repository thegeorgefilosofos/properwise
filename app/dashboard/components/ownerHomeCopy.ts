// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΛΕΞΕΙΣ ΤΗΣ ΑΡΧΙΚΗΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ (OwnerHome.tsx), ΣΕ ΕΝΑ ΣΗΜΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Οπως οι λέξεις της μπάρας εντολών στο shell/commandCopy.ts: η Επισκόπηση
// τις διαβάζει από εδώ στα ελληνικά και στα αγγλικά, χωρίς να τις ξαναγράφει.
// ═══════════════════════════════════════════════════════════════════════════
export interface OwnerHomeCopy {
  title: (year: number) => string;
  /** Το όνομα της ομάδας του μετρητή, για τον αναγνώστη οθόνης. */
  meter: string;
  next: string;
  more: string;
  moreHint: string;
  /** Το «Πληρώθηκε» της δόσης του μήνα, όπως στο «Σήμερα». */
  paid: string;
}

export const OWNER_HOME: Record<'el' | 'en', OwnerHomeCopy> = {
  el: {
    title: y => `Η χρονιά σου, ${y}`,
    meter: 'Ο φάκελος για τον λογιστή',
    next: 'Επόμενο βήμα',
    more: 'Όλη η εικόνα του ακινήτου',
    moreHint: 'Καθαρό της χρονιάς, ταμείο, πρόβλεψη 12\u00a0μηνών, myDATA, πύλη ενοικιαστή',
    paid: 'Πληρώθηκε',
  },
  en: {
    title: y => `Your year, ${y}`,
    meter: 'Your file for the accountant',
    next: 'Next step',
    more: 'The full picture of the property',
    moreHint: 'Net for the year, cash, 12-month forecast, myDATA, tenant portal',
    paid: 'Paid',
  },
};
