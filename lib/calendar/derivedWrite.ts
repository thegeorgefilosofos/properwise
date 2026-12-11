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

export function derivedRow(d: DerivedEvent, patch: Partial<EventDraft>): EventDraft & { source: string } {
  const { tag: _tag, ...base } = d
  const content = {
    title: base.title, event_date: base.event_date, category: base.category,
    priority: base.priority ?? 'medium', notes: base.notes ?? null, amount: base.amount ?? null,
  }
  const auto_hash = base.source.startsWith('tax:') ? taxStamp(content, String(base.status ?? 'pending')) : null
  return { ...base, status: base.status ?? 'pending', auto_hash, ...patch, source: base.source }
}
