// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΜΕΤΡΗΣΕΙΣ ΤΟΥ ΔΙΑΧΕΙΡΙΣΤΗ, ΓΙΑ ΣΤΙΓΜΙΟΤΥΠΑ ΚΑΙ ΣΑΡΩΣΕΙΣ (`?c=metrics`)
// ─────────────────────────────────────────────────────────────────────────
// Λογαριασμός → Ρυθμίσεις → Μετρήσεις, ανοιχτή, όπως τη στήνει το TabSettings
// για όποιον είναι στο app_admins. Η απάντηση της `metrics_admin` είναι
// πλασματική, στο μέγεθος της παραγωγής του Δεκεμβρίου 2026 (λίγες εγγραφές,
// κανείς πληρωμένος, οκτώ από Instagram μέσα στην εφαρμογή χωρίς Chrome), για
// να φαίνονται και οι άδειες ενότητες.
//
// `metricsError`: η άρνηση της βάσης (όχι διαχειριστής ή χωρίς δεύτερο βήμα).
// `metricsEmpty`: καμία κίνηση στο διάστημα.
// ═══════════════════════════════════════════════════════════════════════════
import { Paper, PaperHead, Section } from '@/components/Paper';
import { Disclosure } from '@/components/Theme';
import { ChartColumn } from 'lucide-react';
import AdminMetrics from '@/app/dashboard/components/metrics/AdminMetrics';
import { athensToday } from '@/lib/core/time';

const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
function mondays(n: number): string[] {
  const t = Date.parse(`${athensToday()}T12:00:00Z`);
  const dow = (new Date(t).getUTCDay() + 6) % 7;
  const m0 = t - dow * DAY;
  return Array.from({ length: n }, (_, i) => iso(m0 - i * 7 * DAY));
}

function fixture(empty: boolean) {
  const W = mondays(12);
  const signups = empty ? W.map(() => 0) : [1, 2, 0, 1, 3, 0, 1, 0, 0, 0, 0, 0];
  const views = empty ? W.map(() => 0) : [14, 22, 9, 17, 31, 12, 19, 16, 0, 0, 0, 0];
  const z = (w: string) => ({ week_start: w, d1_eligible: 0, d1_active: 0, d7_eligible: 0, d7_active: 0, d30_eligible: 0, d30_active: 0, scans: 0, new_paying: 0 });
  return {
    generated_on: athensToday(), weeks: 12,
    snapshot: { users: empty ? 0 : 15, activated: empty ? 0 : 6, active_7d: empty ? 0 : 3, active_30d: empty ? 0 : 7, paying_now: 0 },
    weekly: W.map((w, i) => ({ ...z(w), signups: signups[i], activated: Math.min(signups[i], i % 2), active_users: empty ? 0 : 2 + (i % 3) })),
    value_funnel: W.map((w, i) => ({ week_start: w, visits: views[i], signups: signups[i], with_property: Math.min(signups[i], i % 2), e2_exported: 0, asked_noa: i === 4 && !empty ? 1 : 0 })),
    signup: {
      weekly: W.flatMap((w, i) => [{ week_start: w, step: 'view', n: views[i] }, { week_start: w, step: 'sent', n: signups[i] }]),
      by_source: empty ? [] : [
        { source: 'direct', step: 'view', n: 61 }, { source: 'direct', step: 'submit', n: 6 }, { source: 'direct', step: 'sent', n: 5 }, { source: 'direct', step: 'invalid', n: 2 },
        { source: 'instagram', step: 'view', n: 34 }, { source: 'instagram', step: 'app_note', n: 6 },
        { source: 'facebook', step: 'view', n: 18 }, { source: 'facebook', step: 'app_note', n: 2 },
        { source: 'google', step: 'view', n: 15 }, { source: 'google', step: 'google', n: 2 }, { source: 'google', step: 'sent', n: 1 },
        { source: 'internal', step: 'view', n: 12 }, { source: 'internal', step: 'submit', n: 1 }, { source: 'internal', step: 'error', n: 1 },
      ],
      by_entry: empty ? [] : [
        { entry: 'home', step: 'view', n: 72 }, { entry: 'home', step: 'sent', n: 4 }, { entry: 'home', step: 'google', n: 1 },
        { entry: 'calculator', step: 'view', n: 41 }, { entry: 'calculator', step: 'sent', n: 2 }, { entry: 'calculator', step: 'google', n: 1 },
        { entry: 'pricing', step: 'view', n: 15 }, { entry: 'other', step: 'view', n: 12 },
      ],
    },
    billing: {
      by_plan: empty ? [] : [{ plan: 'free', n: 15 }],
      paid: 0, on_trial: 0, comp: 0, hold: 0, testers: empty ? 0 : 1, trial_ever: 0,
      weekly: W.map((w, i) => ({ week_start: w, checkout_started: !empty && i === 1 ? 1 : 0, trial_started: 0, subscription_started: 0 })),
    },
    referral: { weekly: W.map((w, i) => ({ week_start: w, invited: !empty && i === 4 ? 1 : 0, activated: !empty && i === 4 ? 1 : 0, paid: 0 })) },
  };
}

/** Η απάντηση της βάσης ανά σκηνή· `undefined` για κάθε άλλη συνάρτηση. */
export function metricsRpc(which: string, fn: string): { data: unknown; error: unknown } | undefined {
  if (fn !== 'metrics_admin') return undefined;
  if (which === 'metricsError') return { data: null, error: { message: 'μόνο για διαχειριστές', code: '42501' } };
  return { data: fixture(which === 'metricsEmpty'), error: null };
}

/** Όπως στις Ρυθμίσεις: η ενότητα ανοιχτή μέσα στον «Λογαριασμό». */
function MetricsScene() {
  return (
    <Paper measure="form">
      <PaperHead title="Λογαριασμός" />
      <Section label="Ρυθμίσεις" className="set-group">
        <Disclosure className="set-item" defaultOpen
          summary={<><span className="set-item-ico" aria-hidden="true"><ChartColumn size={16} /></span><span className="set-item-title">Μετρήσεις</span></>}>
          <AdminMetrics />
        </Disclosure>
      </Section>
    </Paper>
  );
}

export const METRICS_VIEWS: Record<string, () => React.ReactElement> = {
  metrics: () => <MetricsScene />,
  metricsEmpty: () => <MetricsScene />,
  metricsError: () => <MetricsScene />,
};
