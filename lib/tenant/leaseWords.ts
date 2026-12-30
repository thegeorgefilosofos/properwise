// Όσα λέει η φόρμα νέου ενοικιαστή αφού διαβάσει μισθωτήριο. Κάθε γραμμή λέει τι θα
// γίνει με το στοιχείο: αλλάζει μόνο του, γράφεται στις σημειώσεις ή δεν αποθηκεύεται.
// Τα αγγλικά ζουν στο λεξικό της οθόνης (lib/i18n/en/app/wizard.ts, `tenant.read`).
import { fe, grDate } from '@/lib/core/format'
import type { Person, RentStep } from './leaseDraft'

export const LEASE_READ_EL = {
  afm: 'ΑΦΜ ενοικιαστή', deposit: 'Εγγύηση', dueDay: 'Ημέρα πληρωμής',
  badAfm: 'Το ΑΦΜ δεν διαβάστηκε καθαρά. Γράψε το από το μισθωτήριο.',
  afmWrong: 'Το ΑΦΜ δεν είναι σωστό. Διόρθωσέ το ή άφησέ το κενό.',
  nextStep: (s: RentStep) => `Από ${grDate(s.from)} το ενοίκιο γίνεται ${fe(s.rent)}. Αλλάζει μόνο του.`,
  laterSteps: (l: readonly RentStep[]) => `Μετά: ${l.map(s => `${fe(s.rent)} από ${grDate(s.from)}`).join(', ')}. Γράφεται στις σημειώσεις του.`,
  others: (l: readonly Person[]) => `${l.length === 1 ? 'Δεύτερος ενοικιαστής' : 'Και οι ενοικιαστές'}: ${l.map(p => p.name).join(', ')}. Γράφεται στις σημειώσεις.`,
  otherProperty: (atak: string) => `Το μισθωτήριο γράφει ΑΤΑΚ ${atak}, διαφορετικό από του ακινήτου. Μήπως είναι άλλου ακινήτου;`,
  expired: (end: string) => `Η μίσθωση έληξε στις ${grDate(end)}. Αν συνεχίζεται, γράψε τη νέα λήξη.`,
  note: (n: string) => `Δεν αποθηκεύεται, αλλά το γράφει: ${n}`,
  page: 'Και άλλη σελίδα',
}
export type LeaseReadWords = typeof LEASE_READ_EL

/** Οι σημειώσεις του ενοικιαστή: ό,τι δεν έχει δικό του πεδίο. Πάντα ελληνικά, όπως το χαρτί. */
export function leaseNotes(others: readonly Person[], later: readonly RentStep[]): string {
  return [
    ...others.map(p => `Ενοικιαστής και: ${p.name}${p.afm ? `, ΑΦΜ ${p.afm}` : ''}`),
    ...later.map(s => `Ενοίκιο ${fe(s.rent)} από ${grDate(s.from)}`),
  ].join('\n').replace(/\u00A0/g, ' ')
}
