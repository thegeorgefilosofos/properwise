// Σελίδα παραλήπτη: η γλώσσα της έρχεται από το αίτημα, όχι από τη διαδρομή
// (lib/i18n/locale.ts). Το `DocLang` τη γράφει στο `<html lang>` πριν την
// ενυδάτωση και, επειδή διαβάζει κεφαλίδες, κρατά τη σελίδα σε απόδοση ανά
// αίτημα, με το nonce της CSP (components/DocLang.tsx).
import type { ReactNode } from 'react';
import DocLang from '@/components/DocLang';

export default function Layout({ children }: { children: ReactNode }) {
  return <><DocLang />{children}</>;
}
