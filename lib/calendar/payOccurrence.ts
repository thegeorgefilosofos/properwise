// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΗΜΕΡΑ ΜΙΑΣ ΣΕΙΡΑΣ ΚΛΕΙΝΕΙ ΚΑΙ ΞΑΝΑΝΟΙΓΕΙ ΜΟΝΗ ΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Μια σειρά (ενοίκιο κάθε μήνα) είναι ΜΙΑ γραμμή. Το «Πλήρωσα» του email και το
// Ημερολόγιο έγραφαν `status: 'paid'` πάνω της όταν η ημέρα ήταν η πρώτη: μαζί
// έκλειναν όλοι οι επόμενοι μήνες και δεν έφευγε ποτέ ξανά υπενθύμιση.
//
// Η ημέρα γράφεται χωριστά, πληρωμένη, με την πηγή της σειράς. Η σειρά την
// εξαιρεί (`recurrence_exdates`). Τα στοιχεία της ημέρας είναι της σειράς.
//
// ΕΝΑ `id` ΑΝΑ ΣΕΙΡΑ ΚΑΙ ΗΜΕΡΑ. Βγαίνει από τα δύο τους, οπότε δεύτερο πάτημα,
// δεύτερος σύνδεσμος ή δύο συσκευές μαζί πέφτουν στο ίδιο πρωτεύον κλειδί. Από
// αυτό το `id` βγαίνει και το αποτύπωμα της δαπάνης (payDedupHash): ο δεύτερος
// μήνας έχει δική του δαπάνη.
// ═══════════════════════════════════════════════════════════════════════════
import * as calendar from '@/lib/data/calendar';
import type { DbError } from '@/lib/supabase/writeResult';
import type { CalendarEventsRow } from '@/lib/supabase/tables';

/** Ό,τι χρειάζεται από τη γραμμή της σειράς. */
export type SeriesEvent = Pick<CalendarEventsRow, 'id' | 'user_id' | 'title' | 'event_date'>
  & Partial<Pick<CalendarEventsRow, 'category' | 'priority' | 'notes' | 'event_time' | 'duration_minutes' | 'attachment_url' | 'recurring' | 'recurring_interval' | 'amount' | 'source' | 'property_id' | 'status'>>
  & { recurrence_exdates?: unknown };

/** Οι στήλες του `SeriesEvent`, για όποιον τη διαβάζει από τη βάση. */
export const SERIES_COLUMNS = 'id,user_id,property_id,title,category,priority,event_date,event_time,duration_minutes,amount,notes,attachment_url,source,status,recurring,recurring_interval,recurrence_exdates';

/** Επαναλαμβάνεται πραγματικά; Χωρίς συχνότητα υπάρχει μόνο η μία ημέρα. */
export const isSeries = (e: { recurring?: boolean | null; recurring_interval?: string | null }): boolean =>
  !!e.recurring && !!e.recurring_interval;

const exdates = (e: SeriesEvent): string[] =>
  Array.isArray(e.recurrence_exdates) ? e.recurrence_exdates.filter((d): d is string => typeof d === 'string') : [];

export const isExcluded = (e: SeriesEvent, date: string): boolean => exdates(e).includes(date);

/** Το `id` της χωριστής ημέρας, σε μορφή uuid. */
export async function occurrenceRowId(seriesId: string, date: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`occurrence:${seriesId}:${date}`))).slice(0, 16);
  d[6] = (d[6] & 0x0f) | 0x80;   // uuid έκδοσης 8: περιεχόμενο που ορίζει η εφαρμογή
  d[8] = (d[8] & 0x3f) | 0x80;
  const h = [...d].map(b => b.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * Η ήδη χωριστή ημέρα: με το δικό μας `id`, ή όπως την έγραφε το Ημερολόγιο ως
 * τις 27/12/2026, με τυχαίο `id` και την πηγή, τον τίτλο και την ημέρα της σειράς.
 * Εκείνη μετρά μόνο αν η σειρά εξαιρεί την ημέρα: αλλιώς είναι ανεξάρτητο γεγονός.
 */
async function findDay(db: calendar.Db, s: SeriesEvent, date: string): Promise<{ row: { id: string; status: string | null } | null; error: DbError | null }> {
  const id = await occurrenceRowId(s.id, date);
  const { rows, error } = await calendar.dayRowsOfUser(db, s.user_id, s.property_id ?? null, date);
  if (error) return { row: null, error };
  const row = rows.find(r => r.id === id)
    ?? rows.find(r => isExcluded(s, date) && r.id !== s.id && !r.recurring && (r.source ?? 'manual') === (s.source ?? 'manual') && r.title === s.title) ?? null;
  return { row, error: null };
}

/** `already`: η ημέρα ήταν ήδη κλειστή, δεν άλλαξε τίποτα. */
export type PayDayResult = { error: DbError | null; already: boolean; rowId: string | null };

/** Κλείνει ΜΟΝΟ την ημέρα `date` της σειράς. */
export async function payOccurrence(db: calendar.Db, s: SeriesEvent, date: string): Promise<PayDayResult> {
  const failed = (error: unknown): PayDayResult => ({ error: error as DbError, already: false, rowId: null });
  if (!s.property_id) return failed({ message: 'Το γεγονός δεν έχει ακίνητο' });

  const found = await findDay(db, s, date);
  if (found.error) return failed(found.error);
  // Εξαιρεμένη χωρίς δική της γραμμή: τη διέγραψε ο χρήστης ή εισπράχθηκε στις
  // «Πληρωμές» (setRentDueOccurrencePaid). Σε καμία περίπτωση δεν εκκρεμεί.
  if (!found.row && isExcluded(s, date)) return { error: null, already: true, rowId: null };

  let rowId = found.row?.id ?? null, inserted = false;
  const already = !!found.row && found.row.status === 'paid' && isExcluded(s, date);
  if (already) return { error: null, already, rowId };
  if (!rowId) {
    const id = await occurrenceRowId(s.id, date);
    const { error } = await calendar.addWithId(db, { propertyId: s.property_id, userId: s.user_id }, s.source || 'manual', {
      title: s.title, category: (s.category ?? 'reminder') as calendar.EventCategory, event_date: date, amount: s.amount ?? null,
      priority: calendar.eventPriority(s.priority), status: 'paid', notes: s.notes ?? null, event_time: s.event_time ?? null,
      duration_minutes: s.duration_minutes ?? null, attachment_url: s.attachment_url ?? null,
    }, id);
    // 23505: το ίδιο πάτημα από αλλού πρόλαβε. Η γραμμή είναι ήδη εκεί, πληρωμένη.
    if (error && error.code !== '23505') return failed(error);
    inserted = !error;
    rowId = id;
  } else if (found.row?.status !== 'paid') {
    const { error } = await calendar.setStatusOfUser(db, s.user_id, rowId, 'paid');
    if (error) return failed(error);
  }
  if (!isExcluded(s, date)) {
    const { error } = await calendar.setExdatesOfUser(db, s.user_id, s.id, [...exdates(s), date]);
    if (error) {
      // Χωρίς την εξαίρεση η ημέρα θα υπήρχε δύο φορές, πληρωμένη και ανοιχτή.
      if (inserted) await calendar.remove(db, rowId);
      return failed(error);
    }
  }
  return { error: null, already: false, rowId };
}

/**
 * Ξανανοίγει ΜΟΝΟ την ημέρα `date`. Γυρίζει στη σειρά όταν η σειρά την καλύπτει
 * ακόμη και τη γραμμή τη γράψαμε εμείς· αλλιώς η χωριστή γραμμή γίνεται ανοιχτή,
 * γιατί η σειρά έχει προχωρήσει και η ημέρα θα χανόταν.
 */
export async function reopenOccurrence(db: calendar.Db, s: SeriesEvent, date: string): Promise<{ error: DbError | null; rowId: string | null }> {
  const { row, error } = await findDay(db, s, date);
  if (error || !row) return { error, rowId: null };
  const ours = row.id === await occurrenceRowId(s.id, date);
  if (!ours || s.event_date.slice(0, 10) > date) {
    const { error: e } = await calendar.setStatusOfUser(db, s.user_id, row.id, 'pending');
    return { error: e, rowId: row.id };
  }
  // Πρώτα η σειρά και μετά το σβήσιμο: μια διακοπή στη μέση αφήνει την ημέρα δύο
  // φορές, ποτέ καμία.
  const { error: back } = await calendar.setExdatesOfUser(db, s.user_id, s.id, exdates(s).filter(d => d !== date));
  if (back) return { error: back, rowId: row.id };
  const { error: gone } = await calendar.remove(db, row.id);
  return { error: gone, rowId: row.id };
}
