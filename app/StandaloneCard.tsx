// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΥΤΟΤΕΛΗΣ ΚΑΡΤΑ: ΤΑΜΕΙΟ ΚΑΙ ΕΠΑΛΗΘΕΥΣΗ ΕΓΓΡΑΦΟΥ, ΜΙΑ ΠΡΟΔΙΑΓΡΑΦΗ
// ─────────────────────────────────────────────────────────────────────────
// Χωρίς `'use client'`, επίτηδες: τη χρησιμοποιούν σελίδες του διακομιστή
// (/tameio όταν η χρέωση δεν είναι ενεργή, /verify) και το CheckoutLanding.tsx
// στον περιηγητή.
//
// ΓΙΑΤΙ ΕΓΙΝΕ ΚΟΙΝΗ (01.10.2026). Το ταμείο και η επαλήθευση είναι οι δύο
// σελίδες με μία κάρτα στη μέση της οθόνης και ήταν δύο διαφορετικές κάρτες:
// 440 με γέμισμα 30/28 η μία, 460 με 30/30/26 η άλλη· τίτλος 24 στο ταμείο, 16
// στην επαλήθευση· σήμα 34 με λέξη 15 στη μία, σήμα 34 με δύο γραμμές κεφαλαίων
// στην άλλη. Και ο τίτλος του ταμείου, χωρίς δικό του ύψος γραμμής, έπαιρνε το
// 1,5 του σώματος και στα 360 έσπαγε σε δύο αραιές σειρές.
//
// Τώρα: πλάτος 440, γέμισμα 28 (24 στο τηλέφωνο), το λογότυπο της κεφαλίδας
// της βιτρίνας, τίτλος 24 με ύψος γραμμής 1,2 και σώμα 15 σε κάθε πλάτος.
// Με το σχήμα κουμπιού της βιτρίνας (`po-standalone`).
//
// ΕΝΑ ΘΕΜΑ ΣΕ ΟΛΗ ΤΗ ΔΗΜΟΣΙΑ ΠΛΕΥΡΑ (απόφαση 02.10.2026). Το ταμείο ακολουθούσε
// για μια μέρα το θέμα του χρήστη, μαζί με τη σύνδεση και την εγγραφή. Όποιος
// είχε διαλέξει φωτεινό στις Ρυθμίσεις περνούσε από σκούρο site σε λευκή
// εγγραφή, ξανά σε σκούρο ταμείο ή αρχική: τρεις αλλαγές φωτός σε μια
// διαδρομή αγοράς. Τώρα σκούρα είναι όλα έως την είσοδο στην εφαρμογή· μέσα
// στην εφαρμογή ισχύει ο διακόπτης των Ρυθμίσεων. Το `themed` μένει για
// σελίδα του λογαριασμού που θα χρειαστεί ποτέ κάρτα μέσα στο θέμα του χρήστη.
// ═══════════════════════════════════════════════════════════════════════════
import type { CSSProperties, ReactNode } from 'react';
import { BrandLogo } from '@/components/BrandMark';
import { T } from '@/components/tokens';

/** Ο τίτλος της κάρτας. */
export const CARD_TITLE: CSSProperties = {
  fontSize: 24, fontWeight: 700, lineHeight: 1.2, color: 'var(--text-primary)', letterSpacing: '-0.02em',
  margin: `${T.sp.xl}px 0 0`, textWrap: 'balance',
};

/** Το κείμενο της κάρτας: 15 σε κάθε πλάτος, ίδιο με το σώμα της βιτρίνας. */
export const CARD_BODY: CSSProperties = {
  fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '12px 0 0', textWrap: 'pretty',
};

/** Το ψιλό κείμενο της κάρτας, κάτω από ενέργειες και επιλογές. */
export const CARD_NOTE: CSSProperties = {
  fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.55, margin: '14px 0 0',
};

export function StandaloneCard({ children, themed = false, aside }: {
  children: ReactNode;
  /** Ό,τι κάθεται δεξιά από το σήμα (ο επιλογέας γλώσσας των σελίδων παραλήπτη). */
  aside?: ReactNode;
  /** Ακολουθεί το θέμα του χρήστη, όπως η σύνδεση και η εγγραφή (το ταμείο). */
  themed?: boolean;
}) {
  const shell: CSSProperties = { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(16px, 4vw, 24px)', fontFamily: T.font.sans, color: 'var(--text-primary)' };
  return (
    <main
      // Το χαρτί σχεδίου πίσω από την κάρτα, όπως στη σύνδεση (`.po-grid-stage`).
      className={themed ? 'auth-split po-standalone po-grid po-grid-stage' : 'pub-root po-standalone po-grid po-grid-stage'}
      data-mode={themed ? undefined : 'dark'}
      style={themed ? { ...shell, background: 'var(--bg-base)', color: 'var(--text-primary)' } : shell}>
      <div className="po-standalone-card">
        {/* Το σήμα με τη λέξη, όπως στην κεφαλίδα: όχι τίτλος, απλό στοιχείο. */}
        <div style={{ paddingBottom: T.sp.lg, borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-primary)', ...(aside ? { display: 'flex', alignItems: 'center', gap: 12 } : null) }}>
          <BrandLogo />
          {aside}
        </div>
        {children}
      </div>
    </main>
  );
}
