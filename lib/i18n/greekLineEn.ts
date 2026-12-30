// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΛΛΗΝΙΚΕΣ ΓΡΑΜΜΕΣ ΠΟΥ ΦΤΙΑΧΝΕΙ Η ΕΦΑΡΜΟΓΗ, ΣΤΑ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Οι τίτλοι της μίσθωσης στο ημερολόγιο, οι αργίες και οι κινήσεις του βιβλίου
// γράφονται στα ελληνικά και έμεναν έτσι στην αγγλική εφαρμογή (εικονικοί πελάτες,
// 30/12/2026). Μεταφράζεται μόνο ό,τι έγραψε η ίδια η εφαρμογή: τίτλος που άλλαξε ο
// χρήστης επιστρέφει `null` και μένει όπως τον έγραψε.
// Εξω από το lib/i18n/en, που δεν δέχεται ελληνικό γράμμα (guard-en-copy).
// ═══════════════════════════════════════════════════════════════════════════
import { MONTHS_GEN, MONTHS_SHORT } from '@/lib/core/months';
import { MONTHS_EN } from '@/lib/i18n/en/dates';

/** Οι τίτλοι του tenantScheduleRows και της ατζέντας, πριν από το «, όνομα». */
const LEASE: Record<string, string> = {
  'Λήξη πληρωμής ενοικίου': 'Rent due',
  'Λήξη μίσθωσης': 'Lease ends',
  'Λήξη μίσθωσης σε 60 ημέρες': 'Lease ends in 60 days',
  'Λήξη μίσθωσης σε 30 ημέρες': 'Lease ends in 30 days',
  'Επιστροφή εγγύησης': 'Return the deposit',
  'Αναπροσαρμογή ενοικίου (ΔΤΚ)': 'Rent increase (CPI)',
  Ενοίκιο: 'Rent',
};
const NO_NAME = new Set(['ενοικιαστής', 'ενοικιαστή']);

export function leaseTitleEn(source: string | null | undefined, title: string): string | null {
  if (!/^(tenant|rent_payment):/.test(source ?? '')) return null;
  const cut = title.indexOf(', ');
  const head = (cut < 0 ? title : title.slice(0, cut)).replace(/\u00a0/g, ' '), name = cut < 0 ? '' : title.slice(cut + 2);
  const month = MONTHS_GEN.findIndex(m => head === `Ενοίκιο ${m}`);
  const en = month >= 0 ? `Rent for ${MONTHS_EN[month]}` : LEASE[head];
  if (!en) return null;
  return name ? `${en}, ${NO_NAME.has(name) ? 'tenant' : name}` : en;
}

const HOLIDAYS: Record<string, string> = {
  'Πρωτοχρονιά': 'New Year’s Day',
  'Θεοφάνεια': 'Epiphany',
  'Εθνική εορτή 25ης Μαρτίου': 'Greek Independence Day',
  'Εργατική Πρωτομαγιά': 'Labor Day',
  'Κοίμηση της Θεοτόκου': 'Assumption Day',
  'Επέτειος του «Όχι»': 'Ohi Day',
  'Χριστούγεννα': 'Christmas Day',
  'Σύναξη της Θεοτόκου': 'Day after Christmas',
  'Καθαρά Δευτέρα': 'Clean Monday',
  'Μεγάλη Παρασκευή': 'Good Friday',
  'Κυριακή του Πάσχα': 'Easter Sunday',
  'Δευτέρα του Πάσχα': 'Easter Monday',
  'Αγίου Πνεύματος': 'Whit Monday',
};
export const holidayEn = (name: string): string => HOLIDAYS[name] ?? name;

/** Η περιγραφή μιας κίνησης του βιβλίου (lib/accounting/bookEntries.ts), ή όπως είναι γραμμένη. */
export function bookLineEn(source: string | null | undefined, description: string): string {
  if (source === 'rent') {
    const m = /^Ενοίκιο (\S+) (\d{4})$/.exec(description);
    const i = m ? (MONTHS_SHORT as readonly string[]).indexOf(m[1]) : -1;
    return m && i >= 0 ? `Rent for ${MONTHS_EN[i]} ${m[2]}` : description;
  }
  if (source === 'stay') return description.replace(/^Κράτηση ?/, 'Stay ').trim();
  return description;
}
