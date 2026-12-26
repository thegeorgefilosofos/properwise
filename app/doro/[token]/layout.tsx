// Σελίδα με διακριτικό: ποτέ σε ευρετήριο (ίδιο με το /plirosa).
import { perRequest } from '@/lib/security/perRequest';
export { NOINDEX as metadata } from '@/lib/seo/noindex';

export default async function Layout({ children }: { children: React.ReactNode }) {
  // Απόδοση ανά αίτημα, για το nonce της CSP (lib/security/perRequest.ts).
  await perRequest();
  return children;
}
