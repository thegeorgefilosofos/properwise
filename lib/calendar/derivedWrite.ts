// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΑΡΑΓΩΓΟ ΓΕΓΟΝΟΣ ΓΙΝΕΤΑΙ ΑΠΟΘΗΚΕΥΜΕΝΟ
// ─────────────────────────────────────────────────────────────────────────
// Το Ημερολόγιο δείχνει προθεσμίες που παράγονται από τα δεδομένα
// (lib/home/agenda.ts, `derivedDeadlines`). Με την πρώτη αλλαγή του χρήστη
// γράφονται, με το ΙΔΙΟ κλειδί `source`. Οι φορολογικές (`tax:`) παίρνουν το
// αποτύπωμα που θα έγραφε ο συγχρονισμός για το ΠΑΡΑΓΩΓΟ περιεχόμενο και μετά
// εφαρμόζεται η αλλαγή: ο συγχρονισμός βλέπει ότι κάτι άλλαξε από τον χρήστη
// (lib/calendar/taxSync.ts, `contentEdited`, `statusTouched`) και το κρατά.
// ═══════════════════════════════════════════════════════════════════════════
import type { DerivedEvent } from '@/lib/home/agenda'
import type { EventDraft } from '@/lib/data/calendar'
import { taxStamp } from './taxSync'

// ΜΟΝΟ ΣΤΗΛΕΣ ΤΟΥ ΠΙΝΑΚΑ (επαναξιολόγηση PR 747): το γεγονός του Ημερολογίου
// κουβαλά και βοηθητικές ιδιότητες (`tag`, `series`, `_derived`). Στην
// ενημέρωση πήγαιναν όπως ήταν στο PostgREST, που απορρίπτει άγνωστη στήλη.
const COLUMNS = [
  'title', 'category', 'event_date', 'amount', 'priority', 'status', 'recurring', 'recurring_interval',
  'recurrence_until', 'recurrence_count', 'recurrence_exdates', 'notes', 'event_time', 'duration_minutes',
  'attachment_url', 'contact_phone', 'contact_email', 'color', 'bill_id', 'auto_hash', 'source',
] as const satisfies readonly (keyof EventDraft)[]

export function derivedRow(d: DerivedEvent, patch: Partial<EventDraft>): EventDraft & { source: string } {
  const cols: Partial<EventDraft> = {}
  for (const k of COLUMNS) if (d[k] !== undefined) Object.assign(cols, { [k]: d[k] })
  const base = { ...cols, title: d.title, category: d.category, event_date: d.event_date, source: d.source }
  const content = {
    title: base.title, event_date: base.event_date, category: base.category,
    priority: base.priority ?? 'medium', notes: base.notes ?? null, amount: base.amount ?? null,
  }
  const auto_hash = base.source.startsWith('tax:') ? taxStamp(content, String(base.status ?? 'pending')) : null
  return { ...base, status: base.status ?? 'pending', auto_hash, ...patch, source: base.source }
}
