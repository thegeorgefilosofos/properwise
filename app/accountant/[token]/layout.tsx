// Σελίδα που ανοίγει με κρυπτογραφικό σύνδεσμο: εκτός ευρετηρίου, πάντα.
// Ο λόγος και η μία δήλωση ζουν στο lib/seo/noindex.ts.
import { perRequest } from '@/lib/security/perRequest';
export { NOINDEX as metadata } from '@/lib/seo/noindex';

export default async function Layout({ children }: { children: React.ReactNode }) {
  // Απόδοση ανά αίτημα, για το nonce της CSP (lib/security/perRequest.ts).
  await perRequest();
  return children;
}
