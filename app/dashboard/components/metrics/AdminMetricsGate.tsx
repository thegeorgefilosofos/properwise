'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΝΟΤΗΤΑ «ΜΕΤΡΗΣΕΙΣ» ΥΠΑΡΧΕΙ ΜΟΝΟ ΓΙΑ ΤΟΝ ΔΙΑΧΕΙΡΙΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο ίδιος έλεγχος με τα εργαλεία των επιτοκίων (`useIsAdmin`): η γραμμή του
// χρήστη στο app_admins, όπως τη δείχνουν οι πολιτικές `app_admins_self` και
// `mfa_app_admins`. Για κάθε άλλον η απάντηση είναι κενή και η ενότητα δεν
// αποδίδεται καθόλου. Αυτό κρύβει μόνο το κουμπί· την πόρτα την κρατά η
// `metrics_admin` στη βάση.
//
// Η οθόνη των μετρήσεων κατεβαίνει όταν ανοίξει η ενότητα: το `render` του
// TabSettings τη βάζει σε `Disclosure lazy`.
// ═══════════════════════════════════════════════════════════════════════════
import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { useIsAdmin } from '@/app/hooks/useMarketData';

const AdminMetrics = dynamic(() => import('./AdminMetrics'), { ssr: false });

export default function AdminMetricsGate({ render }: { render: (label: string, body: ReactNode) => ReactNode }) {
  const { isAdmin } = useIsAdmin();
  return isAdmin ? <>{render('Μετρήσεις', <AdminMetrics />)}</> : null;
}
