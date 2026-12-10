// Η σελίδα είναι `'use client'` και δεν μπορεί να δηλώσει μεταδεδομένα· το
// layout του διακομιστή τα δίνει. Εκτός ευρετηρίου: είναι φόρμα, όχι περιεχόμενο.
import { noindexPage } from '@/lib/seo/noindex';
import AuthFrame from '../AuthFrame';

export const metadata = noindexPage('Επαναφορά κωδικού', 'Όρισε νέο κωδικό για τον λογαριασμό σου στο PROPERWISE.');

// ═══ ΣΤΗΝ ΕΠΑΝΑΦΟΡΑ Η ΓΡΑΜΜΗ ΛΕΕΙ ΤΙ ΠΡΟΣΤΑΤΕΥΕΙ, ΟΧΙ ΤΙ ΠΟΥΛΑΕΙ ═══════════
// Όσα κάνει πράγματι η φόρμα: το signOut({ scope: 'others' }) του
// updatePassword και το ότι αλλάζει μόνο ο κωδικός. Το «κωδικός που έχει
// διαρρεύσει δεν περνά» έφυγε (28.09.2026): το Leaked Password Protection του
// παρόχου είναι κλειστό, άρα η υπόσχεση δεν ίσχυε. Ως 10/12/2026 τα δύο ζούσαν
// ως σημεία στο σκούρο πάνελ· τώρα είναι μία γραμμή κάτω από τη φόρμα
// (app/AuthFrame.tsx), ίδια με το αγγλικό (RESET_NOTE_EN).
const RESET_NOTE = 'Με τον νέο κωδικό αποσυνδέονται όλες οι άλλες συσκευές του λογαριασμού. Ακίνητα, έγγραφα και κινήσεις μένουν όπως τα άφησες.';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AuthFrame locale="el" note={RESET_NOTE}>{children}</AuthFrame>;
}
