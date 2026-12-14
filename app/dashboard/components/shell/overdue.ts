// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΑ ΑΚΙΝΗΤΑ ΕΧΟΥΝ ΛΗΞΙΠΡΟΘΕΣΜΟ: Ο ΚΑΝΟΝΑΣ ΤΟΥ ΗΜΕΡΟΛΟΓΙΟΥ, ΟΧΙ ΔΙΚΟΣ ΜΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Η κουκκίδα του επιλογέα ανάβει μόνο για ό,τι το Ημερολόγιο γράφει
// «Ληξιπρόθεσμο» (lib/calendar/pastState.ts): ούτε η λήξη του ΠΕΑ, ούτε η δόση
// φόρου που απλώς πέρασε, ούτε ό,τι είναι σε εξέλιξη (shell/overdue.test.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { pastState } from '@/lib/calendar/pastState'

export interface PastRow { property_id: string | null; status: string | null; event_date: string; source: string | null }

export function overdueIdsOf(rows: readonly PastRow[], today: string): Set<string> {
  return new Set(rows
    .filter(r => r.property_id && r.status && pastState({ status: r.status, event_date: r.event_date, source: r.source }, today) === 'overdue')
    .map(r => r.property_id as string))
}
