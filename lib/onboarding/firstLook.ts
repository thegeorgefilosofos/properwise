// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΜΑΤΙΑ: Η ΤΡΙΤΗ ΟΘΟΝΗ ΤΗΣ ΠΡΩΤΗΣ ΕΙΣΟΔΟΥ (10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Μόλις καταχωρηθούν τα ακίνητα του Ε9, ο νέος χρήστης βλέπει τρία πράγματα:
// τον ΕΝΦΙΑ, την επόμενη προθεσμία και το πολύ τρεις ενέργειες. Κανένας
// αριθμός δεν γράφεται εδώ με το χέρι:
//   · ο ΕΝΦΙΑ από το `enfiaDeadline` (firstTax.ts), τον ίδιο υπολογισμό με την
//     Επισκόπηση. Ποσό μόνο όταν το έφερε το έγγραφο (πράξη ΕΝΦΙΑ)· το Ε9 δεν
//     έχει ποσό, οπότε τότε φαίνεται μόνο το έτος και ο μήνας.
//   · η προθεσμία από το φορολογικό ημερολόγιο (lib/tax/greekTaxCalendar.ts)
//     για τις καταστάσεις που διάλεξε ο χρήστης, στην ακρίβεια που ξέρει
//     (`deadlineDate`): ολόκληρη ημερομηνία ή μόνο μήνας.
//   · οι ημέρες από το `daysBetweenIso`.
// ΧΩΡΙΣ myDATA (01/01/2027, απόφαση ιδιοκτήτη): το έχει όποιος έχει επιχείρηση. Ενας
// ιδιώτης με ένα σπίτι έβλεπε στο δεύτερο βήμα κάτι που δεν έχει. Μένει στις Δαπάνες
// και στις Ρυθμίσεις.
// Τα κείμενα ζουν στην οθόνη (E9Onboard.tsx), ώστε τα αγγλικά να γράφονται από
// τα ίδια δεδομένα.
// ═══════════════════════════════════════════════════════════════════════════
import type { PropertyStatus } from '@/lib/property/status';
import { taxProfileOfStatus } from '@/lib/facts/deadlines';
import { greekPropertyTaxObligations, type TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { daysBetweenIso } from '@/lib/core/time';
import { deadlineDate, deadlineRowOf, enfiaDeadline, isRented } from './firstTax';

/** Οι ενέργειες της πρώτης ματιάς, με τη σειρά προτίμησης. */
export type FirstAction = 'tenant' | 'stays' | 'enfia' | 'scan';

export interface FirstLook {
  enfia: {
    year: number;
    /** Το ποσό της χρονιάς, από την πράξη ή από τον χρήστη· `null` όσο δεν γράφτηκε. */
    amount: number | null;
    /** Η επόμενη δόση ή ο μήνας του εκκαθαριστικού, στην ακρίβεια του ημερολογίου. */
    next: string | null;
  };
  deadline: { id: string; title: string; date: string; iso: string; days: number; ob: TaxObligation } | null;
  actions: { key: FirstAction }[];
}

export function firstLook(input: {
  statuses: readonly PropertyStatus[];
  /** Ο ΕΝΦΙΑ της πράξης ή αυτός που έγραψε ο χρήστης στην ίδια οθόνη. */
  enfiaTotal: number | null;
  today: string;
}): FirstLook {
  const { statuses, today } = input;
  const year = Number(today.slice(0, 4));
  const amount = typeof input.enfiaTotal === 'number' && input.enfiaTotal > 0 ? input.enfiaTotal : null;
  // Ο ΕΝΦΙΑ πληρώνεται για κάθε ακίνητο· η κατάσταση αλλάζει μόνο το προφίλ του ημερολογίου.
  const plan = enfiaDeadline(statuses.find(s => !isRented(s)) ?? statuses[0] ?? 'own_use', today, amount);
  const enfia = { year: plan?.year ?? year, amount, next: plan?.row?.date ?? plan?.next?.date ?? null };

  const profiles = [...new Set(statuses.map(taxProfileOfStatus))];
  const upcoming = profiles
    .flatMap(p => [...greekPropertyTaxObligations(year, p), ...greekPropertyTaxObligations(year + 1, p)])
    .filter(o => o.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const first = upcoming[0];
  const deadline = first ? { ...deadlineRowOf(first), date: deadlineDate(first), iso: first.date, days: daysBetweenIso(today, first.date), ob: first } : null;

  const actions: { key: FirstAction }[] = [];
  if (statuses.includes('rent_long')) actions.push({ key: 'tenant' });
  // Στη βραχυχρόνια δεν υπάρχει ενοικιαστής: το πρώτο βήμα είναι οι διαμονές.
  if (statuses.includes('rent_short')) actions.push({ key: 'stays' });
  if (amount === null) actions.push({ key: 'enfia' });
  actions.push({ key: 'scan' });
  return { enfia, deadline, actions: actions.slice(0, 3) };
}
