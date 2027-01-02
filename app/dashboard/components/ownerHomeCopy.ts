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
  /** Ο τίτλος της ίδιας γραμμής όταν δεν τρέχει τίποτα και δείχνει μπροστά. */
  ahead: string;
  more: string;
  /** Χωρίς ενοίκια δεν υπόσχεται πύλη ενοικιαστή. */
  moreHint: (rents: boolean) => string;
  /** Το «Πληρώθηκε» της δόσης του μήνα, όπως στο «Σήμερα». */
  paid: string;
}

export const OWNER_HOME: Record<'el' | 'en', OwnerHomeCopy> = {
  el: {
    title: y => `Η χρονιά σου, ${y}`,
    meter: 'Ο φάκελος για τον λογιστή',
    next: 'Επόμενο βήμα',
    ahead: 'Επόμενη προθεσμία',
    more: 'Όλη η εικόνα του ακινήτου',
    moreHint: r => `Καθαρό της χρονιάς, ταμείο, πρόβλεψη 12\u00a0μηνών${r ? ', myDATA, πύλη ενοικιαστή' : ''}`,
    paid: 'Πληρώθηκε',
  },
  en: {
    title: y => `Your year, ${y}`,
    meter: 'Your file for the accountant',
    next: 'Next step',
    ahead: 'Next deadline',
    more: 'The full picture of the property',
    moreHint: r => `Net for the year, cash, 12-month forecast${r ? ', myDATA, tenant portal' : ''}`,
    paid: 'Paid',
  },
};

/** «Οι τελευταίοι 12 μήνες» της αρχικής (YearFlow.tsx). */
export interface YearFlowCopy {
  title: string; total: string; prev: string; next: string; income: string; expenses: string; net: string; chart: string; source: string;
  where: string; rest: string; all: string;
}
export const YEAR_FLOW: Record<'el' | 'en', YearFlowCopy> = {
  el: {
    title: 'Οι τελευταίοι 12\u00a0μήνες', total: 'Σύνολο', prev: 'Προηγούμενος μήνας', next: 'Επόμενος μήνας',
    income: 'Έσοδα', expenses: 'Έξοδα', net: 'Διαφορά',
    chart: 'Έσοδα και έξοδα ανά μήνα, τους τελευταίους 12\u00a0μήνες',
    source: 'Όσα έχουν καταχωρηθεί ως σήμερα, πριν από τον φόρο ενοικίων.',
    where: 'Πού πήγαν τα έξοδα', rest: 'Υπόλοιπα', all: 'Όλα τα έξοδα',
  },
  en: {
    title: 'The last 12\u00a0months', total: 'Total', prev: 'Previous month', next: 'Next month',
    income: 'Income', expenses: 'Expenses', net: 'Difference',
    chart: 'Income and expenses by month, last 12\u00a0months',
    source: 'Everything recorded to date, before rental income tax.',
    where: 'Where the expenses went', rest: 'Everything else', all: 'All expenses',
  },
};
