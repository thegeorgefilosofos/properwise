// Η σελίδα του «Πλήρωσα» είναι προσωπική: δεν ευρετηριάζεται ποτέ.
import DocLang from '@/components/DocLang';

export { NOINDEX as metadata } from '@/lib/seo/noindex';

export default function Layout({ children }: { children: React.ReactNode }) {
  // Το `DocLang` πρώτο: γράφει τη γλώσσα του αιτήματος στο `<html lang>` πριν την ενυδάτωση.
  return <><DocLang />{children}</>;
}
