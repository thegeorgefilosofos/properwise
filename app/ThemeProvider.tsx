'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { THEME_COLOR } from '@/lib/core/themeColor';
import { pubModeOf } from '@/lib/core/pubMode';

type Mode  = 'dark' | 'light';

// ΤΟ `data-theme` (midnight / obsidian / violet) ΕΦΥΓΕ. Γραφόταν στο <html> σε
// κάθε φόρτωση και αποθηκευόταν στο pos_theme, αλλά κανένας κανόνας CSS δεν
// το διάβαζε: τρεις «παλέτες» που ήταν η ίδια παλέτα. Το θέμα είναι ένα
// (ναυτικό) σε δύο καταστάσεις και αυτό είναι όλο το context.
interface ThemeContextType {
  mode:  Mode;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  mode: 'light', toggleMode: () => {},
});

// Η αρχική τιμή διαβάζεται από το ΙΔΙΟ το DOM, που το έχει ήδη γράψει το script
// του app/layout.tsx πριν το πρώτο paint.
//
// ΓΙΑΤΙ ΟΧΙ useState('dark') ΚΑΙ ΑΝΑΓΝΩΣΗ ΣΕ useEffect, ΟΠΩΣ ΠΡΙΝ: το useEffect
// τρέχει ΜΕΤΑ το paint. Όποιος είχε διαλέξει φωτεινό έβλεπε τη σειρά
//   σωστό (από το script) → σκούρο (αρχική τιμή React) → φωτεινό (μετά το effect)
// δηλαδή ένα σκούρο αναβοσβήσιμο σε κάθε φόρτωση. Με lazy initializer η React
// ξεκινά ήδη συμφωνημένη με την οθόνη και δεν υπάρχει ενδιάμεση κατάσταση.
//
// Ο server δεν έχει DOM· εκεί επιστρέφει το προεπιλεγμένο φωτεινό, όπως το
// `data-mode="light"` που γράφει το layout στο <html>, άρα το markup συμφωνεί με το πρώτο paint.
const readAttr = <V extends string>(attr: string, fallback: V, valid: readonly V[]): V => {
  if (typeof document === 'undefined') return fallback;
  const v = document.documentElement.getAttribute(attr) as V | null;
  return v && valid.includes(v) ? v : fallback;
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode,  setMode]       = useState<Mode>(() =>
    readAttr('data-mode', 'light', ['dark', 'light'] as const));

  useEffect(() => {
    document.documentElement.setAttribute('data-mode',  mode);
    // Η ΜΠΑΡΑ ΤΟΥ ΚΙΝΗΤΟΥ ΑΚΟΛΟΥΘΕΙ ΤΟ ΘΕΜΑ. Εμενε #070b12 και στο φωτεινό:
    // μαύρη λωρίδα πάνω από λευκή εφαρμογή. Το Next γράφει ένα meta από το
    // `viewport`· αν λείπει (σελίδα σφάλματος), το φτιάχνουμε. ΟΛΑ, όχι το
    // πρώτο: μετρημένο στον dev server, η σελίδα κρατούσε δύο meta theme-color
    // (#f5f7fa και #070b12) και ποιο διαβάζει ο περιηγητής δεν είναι εγγυημένο.
  }, [mode]);

  // Η ΜΠΑΡΑ ΑΚΟΛΟΥΘΕΙ ΤΗ ΣΕΛΙΔΑ, ΟΧΙ ΜΟΝΟ ΤΟ ΘΕΜΑ (02.10.2026). Η δημόσια πλευρά
  // (site, σύνδεση, εγγραφή, ταμείο) είναι πάντα σκούρα· με φωτεινό θέμα η
  // μπάρα του κινητού έμενε φωτεινή πάνω από σκούρη σελίδα. Ξανακοιτάζεται σε
  // κάθε αλλαγή διαδρομής, γιατί η πλοήγηση δεν ξαναφορτώνει τη σελίδα.
  const pathname = usePathname();
  useEffect(() => {
    // Η ΔΗΜΟΣΙΑ ΠΛΕΥΡΑ ΑΚΟΛΟΥΘΕΙ ΤΟ `data-pub` (06/12/2026): φωτεινή από
    // προεπιλογή, σκούρα αν τη διάλεξε ο επισκέπτης. Από 07/12/2026 και η
    // σύνδεση, η εγγραφή και η επαναφορά.
    const pub = document.querySelector('.lp-root, .pub-root, .po-tool-page, .auth-pub');
    const bar: 'dark' | 'light' = pub ? pubModeOf(document.documentElement.getAttribute('data-pub')) : mode;
    const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    if (!bars.length) { const m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); bars.push(m); }
    for (const b of bars) b.content = THEME_COLOR[bar];
  }, [mode, pathname]);

  // Η ΕΠΙΛΟΓΗ ΓΡΑΦΕΤΑΙ ΜΟΝΟ ΕΔΩ, από το κουμπί. Η εφαρμογή δεν γράφει πια το
  // θέμα σε κάθε επίσκεψη, ώστε το «σκούρο» στην αποθήκη να σημαίνει πάντα επιλογή.
  const toggleMode = () => setMode(m => {
    const next = m === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('pos_mode', next); localStorage.setItem('pos_mode_set', '1'); } catch { /* κλειστή αποθήκη */ }
    return next;
  });

  return (
    <ThemeContext.Provider value={{ mode, toggleMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

// ΣΗΜΕΙΩΣΗ: εδώ ζούσε και ένας ThemeSwitcher με τρεις χρωματικές παλέτες
// (midnight/obsidian/violet) κι ένα δεύτερο κουμπί εναλλαγής. Δεν τον απέδιδε
// καμία οθόνη και καμία από τις τρεις παλέτες δεν είχε κανόνα CSS. Η εναλλαγή
// γίνεται από ΕΝΑ σημείο, τις Ρυθμίσεις, μέσω του ThemeToggle.
