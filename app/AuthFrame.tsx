import type { ReactNode } from 'react';
import type { Locale } from '@/lib/i18n/locale';
import { T } from '@/components/tokens';
import { AuthNav } from './HomeNav';
import { TRUST_LINE } from './trustLine';
import { glue } from './glue';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΛΑΙΣΙΟ ΤΗΣ ΣΥΝΔΕΣΗΣ, ΤΗΣ ΕΓΓΡΑΦΗΣ ΚΑΙ ΤΗΣ ΕΠΑΝΑΦΟΡΑΣ (10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Στη γλώσσα της αρχικής C: η κεφαλίδα B (μόνο λέξη, γλώσσα και θέμα), το
// αχνό χαρτί σχεδίου, η φόρμα στο κέντρο σε ήρεμη κάρτα και από κάτω η ίδια
// γραμμή εμπιστοσύνης με το hero. Ίδιο στα ελληνικά και στα αγγλικά· αλλάζουν
// μόνο τα λόγια.
//
// ΕΦΥΓΕ ΤΟ ΣΚΟΥΡΟ ΠΑΝΕΛ ΑΡΙΣΤΕΡΑ (AuthAside). Επικεφαλίδα, υπότιτλος και τρία
// σημεία με εικονίδια ελέγχου, με σέλας και πλέγμα κουκκίδων πίσω τους: το πιο
// «προτυποποιημένο» κομμάτι του ιστότοπου, δίπλα σε μια φόρμα που ζητά
// email και κωδικό. Όποιος φτάνει εδώ έχει ήδη αποφασίσει· χρειάζεται τη φόρμα
// και έναν λόγο να εμπιστευτεί, όχι δεύτερη διαφήμιση.
//
// ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ. Δεν έχει κατάσταση: το αποδίδουν τα layout, οπότε δεν
// κατεβαίνει ως JS σε καμία από τις τρεις φόρμες. Οι φόρμες (σελίδες `'use
// client'`) κρατούν μόνο το <main>.
//
// Οι κλάσεις `auth-split auth-pub` μένουν: σε αυτές πατά το φωτεινό και το
// σκούρο θέμα της δημόσιας πλευράς (globals.css). Το στυλ του πλαισίου είναι
// τα `.af*` στο globals.css («ΤΟ ΔΗΜΟΣΙΟ ΠΛΑΙΣΙΟ»).
// ═══════════════════════════════════════════════════════════════════════════
const SKIP = { el: 'Μετάβαση στη φόρμα', en: 'Skip to the form' } as const;

export default function AuthFrame({ locale, note, children }: {
  locale: Locale;
  /** Μία ήσυχη γραμμή πάνω από τη γραμμή εμπιστοσύνης, μόνο όπου λέει κάτι αληθινό (επαναφορά). */
  note?: string;
  children: ReactNode;
}) {
  return (
    <div data-mode="dark" className="auth-split auth-pub af" style={{ fontFamily: T.font.sans }}>
      <a href="#main" className="skip-link">{SKIP[locale]}</a>
      <AuthNav locale={locale} />
      <div className="af-body">
        <div className="pf-paper" aria-hidden="true" />
        {children}
        {note && <p className="af-note">{glue(note, locale)}</p>}
        <p className="af-trust">{glue(TRUST_LINE[locale].join(' '), locale)}</p>
      </div>
    </div>
  );
}
