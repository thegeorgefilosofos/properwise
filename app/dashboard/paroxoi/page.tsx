// ═══════════════════════════════════════════════════════════════════════════
// «ΠΑΡΟΧΟΙ»: Η ΟΘΟΝΗ ΤΟΥ «ΕΠΑΛΗΘΕΥΣΑ» (Γ1, απόφαση ιδιοκτήτη 29/11/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΜΟΝΟ ΔΙΑΧΕΙΡΙΣΤΗΣ, ΚΡΙΜΕΝΟ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ (lib/auth/adminGate.ts). Ο,τι
// δεν περνά παίρνει 404, ώστε να μη μαθαίνει κανείς ότι η οθόνη υπάρχει. Η
// βάση κρίνει ξανά με RLS κάθε ανάγνωση και εγγραφή. Χωρίς ευρετηρίαση: το
// layout του πίνακα δίνει ήδη το NOINDEX και το δηλώνουμε και εδώ ρητά.
// ═══════════════════════════════════════════════════════════════════════════
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { adminGate } from '@/lib/auth/adminGate';
import { PageTitle } from '@/components/Theme';
import ProvidersAdmin from './ProvidersAdmin';

export { NOINDEX as metadata } from '@/lib/seo/noindex';

export default async function Page() {
  const gate = await adminGate(await createClient());
  if (gate === 'signin') redirect('/login');
  if (gate !== 'ok') notFound();
  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '24px 16px' }}>
      <PageTitle title="Πάροχοι" />
      <ProvidersAdmin />
    </main>
  );
}
