// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟΔΕΙΞΗ ΕΙΣΠΡΑΞΗΣ ΜΕΣΩ ΤΡΑΠΕΖΑΣ, ΑΝΑ ΜΗΝΑ ΚΑΙ ΜΙΣΘΩΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Εκτυπώσιμο χαρτί με το ίδιο πρότυπο όλων των αναφορών (reportPdf). Λέει
// ποια δόση, πόσα, πότε πιστώθηκαν, από ποιον όπως το γράφει η τράπεζα και σε
// ποιον λογαριασμό. Και λέει καθαρά τι ΔΕΝ είναι: συντάσσεται από το αντίγραφο
// κίνησης που ανέβασε ο εκμισθωτής· την ίδια τη μεταφορά την αποδεικνύει το
// αντίγραφο της τράπεζας. Το PROPERWISE δεν μεσολάβησε στην πληρωμή.
// ═══════════════════════════════════════════════════════════════════════════
import { reportHead, reportHeader, reportSection, reportRow, reportDisclaimer, rEur, rEsc, rDate } from './reportPdf';
import { groupIban } from '@/lib/portal/view';
import type { ReportBranding } from '@/lib/reportBranding';

export interface ProofInput {
  beneficiary: string;
  iban: string;
  tenant: string;
  property: string;
  period: string;
  dueDate: string | null;
  amount: number;
  bookedOn: string;
  payer: string | null;
  reference: string | null;
  rf: string;
  matchedBy: string;
  /** Οι άλλοι μήνες που εξόφλησε η ίδια κίνηση (δύο μήνες σε μία μεταφορά). */
  alsoCovers?: string[];
}

/** Πώς βρέθηκε, με λέξεις του ιδιοκτήτη. */
export const MATCHED_BY: Record<string, string> = {
  rf: 'Από την αναφορά RF της δόσης',
  name: 'Από το ποσό και το όνομα του πληρωτή',
  amount: 'Από το ποσό, με επιβεβαίωση του εκμισθωτή',
  manual: 'Ανάθεση από τον εκμισθωτή',
};

export function proofHtml(p: ProofInput, branding?: ReportBranding | null): string {
  return reportHead(`Απόδειξη είσπραξης ${p.period}`)
    + `<body><div class="page">`
    + reportHeader(branding, 'Απόδειξη είσπραξης μέσω τράπεζας', { rightLabel: 'Περίοδος', rightValue: p.period, rightNote: `Έκδοση ${rDate()}` })
    + `<h1>Απόδειξη είσπραξης ενοικίου μέσω τράπεζας</h1>`
    + `<div class="sub">${rEsc(p.property)}</div>`
    + reportSection('Η δόση')
    + `<table><tbody>`
    + reportRow('Μισθωτής', p.tenant)
    + reportRow('Περίοδος', p.period)
    + (p.dueDate ? reportRow('Προθεσμία', rDate(p.dueDate)) : '')
    + (p.rf ? reportRow('Αναφορά πληρωμής (RF)', p.rf) : '')
    + `</tbody></table>`
    + reportSection('Η κίνηση της τράπεζας')
    + `<table><tbody>`
    + reportRow('Ημερομηνία πίστωσης', rDate(p.bookedOn))
    + reportRow('Πληρωτής, όπως στο αντίγραφο', p.payer || 'Δεν αναγράφεται')
    + (p.reference ? reportRow('Αιτιολογία, όπως στο αντίγραφο', p.reference) : '')
    + reportRow('Δικαιούχος', p.beneficiary)
    + reportRow('Λογαριασμός πίστωσης', groupIban(p.iban))
    + reportRow('Αντιστοίχιση', MATCHED_BY[p.matchedBy] ?? MATCHED_BY.manual)
    + (p.alsoCovers?.length ? reportRow('Η ίδια κίνηση εξόφλησε και', p.alsoCovers.join(', ')) : '')
    + reportRow('Ποσό που πιστώθηκε', rEur(p.amount), 'result')
    + `</tbody></table>`
    + reportDisclaimer('Συντάχθηκε από το αντίγραφο κίνησης λογαριασμού που ανέβασε ο εκμισθωτής. Τη μεταφορά την αποδεικνύει το αντίγραφο της τράπεζας· το PROPERWISE δεν μεσολαβεί στην πληρωμή και δεν κρατά χρήματα.', branding)
    + `</div></body></html>`;
}
