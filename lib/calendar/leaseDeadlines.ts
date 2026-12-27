// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΥΟ ΔΗΛΩΣΕΙΣ ΤΗΣ ΜΙΣΘΩΣΗΣ: ΕΝΑ ΚΛΕΙΔΙ, ΕΝΑΣ ΤΙΤΛΟΣ, ΕΝΑΣ ΚΑΝΟΝΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Η δήλωση νέας μίσθωσης και η δήλωση πρόωρης λύσης φαίνονται στην Επισκόπηση
// (obligations.ts), γράφονται στο ημερολόγιο (leaseReminders.ts) και κλείνουν
// από το «Έγινε» (lib/home/markDone.ts). Ο τίτλος, η πηγή και το «πότε οφείλεται»
// ζουν εδώ, ώστε οι τρεις να μη μιλούν για διαφορετικό γεγονός.
//
// Χωρίς πρόσβαση στη βάση. Η προθεσμία βγαίνει από τη μηχανή της δήλωσης
// (lib/tax/leaseDeclaration)· καμία ημερομηνία δεν υπολογίζεται εδώ.
// ═══════════════════════════════════════════════════════════════════════════
import { declarationDeadline } from '@/lib/tax/leaseDeclaration';

export type LeaseDeadlineKind = 'lease_decl' | 'lease_termination';

export const LEASE_DEADLINE: Record<LeaseDeadlineKind, { title: string; note: string }> = {
  lease_decl: {
    title: 'Δήλωση Πληροφοριακών Στοιχείων Μίσθωσης (ΑΑΔΕ)',
    note: 'Κάθε νέα ή τροποποιημένη μίσθωση δηλώνεται ηλεκτρονικά στην ΑΑΔΕ εντός του επόμενου μήνα από την έναρξη.',
  },
  lease_termination: {
    title: 'Δήλωση λύσης μίσθωσης στην ΑΑΔΕ',
    note: 'Ο μισθωτής έφυγε πριν από τη λήξη της μίσθωσης. Η λύση δηλώνεται ηλεκτρονικά στην ΑΑΔΕ ως το τέλος του επόμενου μήνα από την αποχώρηση, αλλιώς η μίσθωση μένει ενεργή στο myAADE.',
  },
};

/** Η πηγή της εγγραφής στο ημερολόγιο: μία ανά μισθωτή και είδος. */
export const leaseDeadlineSource = (tenantId: string, kind: LeaseDeadlineKind): string => `tenant:${tenantId}:${kind}`;

/**
 * Το κλειδί με το οποίο έγραφε το «Έγινε» ως τις 27/12/2026. Η ατζέντα έβαζε
 * `tax:` μπροστά από κάθε άγνωστο θέμα, οπότε η γραμμή κλεινόταν σε πηγή που δεν
 * διάβαζε κανείς. Διαβάζεται ακόμη, ώστε ό,τι έκλεισε ο χρήστης να μείνει κλειστό.
 */
export const legacyTerminationSource = (tenantId: string): string => `tax:lease_termination:${tenantId}`;

const TERMINATION = /^tenant:[^:]+:lease_termination$/;
export const isTerminationSource = (source: string | null | undefined): boolean => TERMINATION.test(String(source ?? ''));

const day = (v: string | null | undefined): string => {
  const s = String(v ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
};

/** Η προθεσμία της δήλωσης λύσης, ή `null` όταν η αποχώρηση δεν είναι πρόωρη λύση. */
export function terminationDue(t: { lease_end?: string | null; move_out_date?: string | null }): string | null {
  const out = day(t.move_out_date), end = day(t.lease_end);
  return out && end && out < end ? declarationDeadline(out) : null;
}

/** Η προθεσμία της δήλωσης νέας μίσθωσης, ή `null` χωρίς ημερομηνία έναρξης. */
export function leaseDeclDue(t: { lease_start?: string | null }): string | null {
  const start = day(t.lease_start);
  return start ? declarationDeadline(start) : null;
}
