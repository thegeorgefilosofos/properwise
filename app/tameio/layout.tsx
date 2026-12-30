// Ενδιάμεσος σταθμός προς τον έμπορο, με πακέτο και κύκλο στη διεύθυνση:
// τίποτα να ευρετηριαστεί. Ο λόγος και η μία δήλωση ζουν στο lib/seo/noindex.
import { perRequest } from '@/lib/security/perRequest';
import { noindexPage } from '@/lib/seo/noindex';

// Με σκέτο NOINDEX η καρτέλα έγραφε μόνο «PROPERWISE», χωρίς να λέει πού είσαι.
export const metadata = noindexPage('Ταμείο', 'Ενεργοποίηση συνδρομής στο PROPERWISE.');

export default async function Layout({ children }: { children: React.ReactNode }) {
  // Απόδοση ανά αίτημα, για το nonce της CSP (lib/security/perRequest.ts).
  await perRequest();
  return children;
}
