// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΠΟΥ ΔΙΑΒΑΖΕΤΑΙ Η ΜΕΤΡΗΣΗ: ΤΟ ΚΛΕΙΔΙ ΥΠΗΡΕΣΙΑΣ, ΑΠΟ ΤΟ ΕΝΑ ΣΗΜΕΙΟ ΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Οι συναρτήσεις metrics_weekly και metrics_snapshot εκτελούνται μόνο από τον
// service_role (μετανάστευση 20261020150000). Ο πελάτης υπηρεσίας φτιάχνεται
// μόνο από το lib/supabase/service.ts, όπως ορίζει ο guard-service-role: εδώ
// δεν γράφεται ούτε το όνομα της μεταβλητής.
//
// Τρέχει μόνο σε διακομιστή ή τερματικό (scripts/metrics-report.ts). Κανένα
// αρχείο του περιηγητή δεν το εισάγει.
// ═══════════════════════════════════════════════════════════════════════════
import { createServiceClient, serviceClientError } from '@/lib/supabase/service';
import { parseWeeklyRows, parseSnapshot, type WeeklyRow, type Snapshot } from './weekly';
import { parseFunnelRows, type FunnelRow } from './funnel';
import { parseValueFunnelRows, type ValueFunnelRow } from './valueFunnel';

type Env = Record<string, string | undefined>;

/** Τι λείπει για να διαβαστεί η μέτρηση· κενό όταν δεν λείπει τίποτα. */
export function metricsUnavailable(env: Env): string {
  return serviceClientError(env);
}

/** Οι εβδομάδες και η σημερινή εικόνα. Πετά με τον κωδικό της βάσης, ποτέ με το κλειδί. */
export async function loadMetrics(weeks: number, env: Env): Promise<{ rows: WeeklyRow[]; snapshot: Snapshot | null; funnel: FunnelRow[]; valueFunnel: ValueFunnelRow[] | string }> {
  const db = createServiceClient(env);
  const [w, s, f, v] = await Promise.all([
    db.rpc('metrics_weekly', { p_weeks: weeks }),
    db.rpc('metrics_snapshot'),
    db.rpc('metrics_funnel', { p_weeks: weeks }),
    db.rpc('metrics_value_funnel', { p_weeks: weeks }),
  ]);
  if (w.error) throw new Error(`metrics_weekly: ${w.error.code ?? ''} ${w.error.message}`.trim());
  if (s.error) throw new Error(`metrics_snapshot: ${s.error.code ?? ''} ${s.error.message}`.trim());
  if (f.error) throw new Error(`metrics_funnel: ${f.error.code ?? ''} ${f.error.message}`.trim());
  // Το χωνί της αξίας (20261214120000) ΔΕΝ ρίχνει την αναφορά: ως να εφαρμοστεί
  // η μετανάστευση, η αναφορά βγαίνει με τα υπόλοιπα και λέει τι λείπει.
  const valueFunnel = v.error
    ? `ΔΕΝ ΜΕΤΡΗΘΗΚΕ το χωνί της αξίας: metrics_value_funnel ${v.error.code ?? ''} (μετανάστευση 20261214120000).`
    : parseValueFunnelRows(v.data);
  return { rows: parseWeeklyRows(w.data), snapshot: parseSnapshot(s.data), funnel: parseFunnelRows(f.data), valueFunnel };
}
