// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΤΟΙΧΕΙΑ ΤΟΥ ΕΠΙΣΚΕΠΤΗ ΕΛΕΓΧΟΝΤΑΙ ΠΡΙΝ ΦΥΓΟΥΝ
// ─────────────────────────────────────────────────────────────────────────
// Η φόρμα δεχόταν γέννηση στο μέλλον, άφιξη το 2020 και 99999999999 άτομα και τα έστελνε
// στον οικοδεσπότη (εικονικοί πελάτες, 30/12/2026). Τα ίδια όρια κρατά και η βάση
// (submit_checkin, 20261230235000), για όποιον την καλέσει χωρίς τη σελίδα.
// ═══════════════════════════════════════════════════════════════════════════
export const CHECKIN_MAX_GUESTS = 50;
/** Πόσες ημέρες πίσω δέχεται η άφιξη: όποιος συμπληρώνει καθυστερημένα. */
export const CHECKIN_ARRIVAL_BACK_DAYS = 30;
export const CHECKIN_ARRIVAL_AHEAD_DAYS = 1095;

export interface CheckinFields { idNumber: string; nationality: string; birthDate: string; arrival: string; guests: string }
export type CheckinProblem = 'idNumber' | 'nationality' | 'birthDate' | 'arrival' | 'guests';

export const CHECKIN_PROBLEM: Record<CheckinProblem, string> = {
  idNumber: 'Γράψε τον αριθμό ταυτότητας ή διαβατηρίου.',
  nationality: 'Γράψε την εθνικότητα.',
  birthDate: 'Έλεγξε την ημερομηνία γέννησης.',
  arrival: 'Έλεγξε την ημερομηνία άφιξης.',
  guests: `Γράψε πόσα άτομα έρχονται, από 1 έως ${CHECKIN_MAX_GUESTS}.`,
};

const plus = (iso: string, days: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

/** Το πρώτο πεδίο που δεν στέκει, ή `null`. `today` σε YYYY-MM-DD. */
export function checkinProblem(f: CheckinFields, today: string): CheckinProblem | null {
  if (f.idNumber.trim().length < 4) return 'idNumber';
  if (f.nationality.trim().length < 2) return 'nationality';
  if (f.birthDate && (f.birthDate > today || f.birthDate < '1900-01-01')) return 'birthDate';
  if (f.arrival && (f.arrival < plus(today, -CHECKIN_ARRIVAL_BACK_DAYS) || f.arrival > plus(today, CHECKIN_ARRIVAL_AHEAD_DAYS))) return 'arrival';
  const n = Number(f.guests);
  if (f.guests.trim() && !(Number.isInteger(n) && n >= 1 && n <= CHECKIN_MAX_GUESTS)) return 'guests';
  return null;
}
