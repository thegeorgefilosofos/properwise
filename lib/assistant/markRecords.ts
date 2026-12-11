// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΑΚΡΙΒΩΣ ΘΑ ΑΛΛΑΞΕΙ ΕΝΑ mark_*: ΤΑ ΠΕΔΙΑ ΤΗΣ ΚΑΡΤΑΣ ΑΠΟ ΤΗ ΒΑΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Η κάρτα του `mark_rent_paid` έγραφε μόνο «Η δόση σημειώνεται εισπραγμένη»,
// χωρίς ποια δόση· του `mark_tax_done` έδειχνε τίτλο και ακίνητο που διάλεξε
// το μοντέλο, άσχετα με την εγγραφή (αξιολόγηση #744). Τώρα η εγγραφή
// διαβάζεται με τον πελάτη της συνεδρίας ΚΑΙ ρητό `user_id`, και τα πεδία της
// κάρτας (ετικέτα, περίοδος ή ημερομηνία, ποσό, ακίνητο) βγαίνουν από τη γραμμή.
// Το ίδιο τρέχει στην επιβεβαίωση: αν τα πεδία άλλαξαν, δεν εκτελείται.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import * as properties from '@/lib/data/properties';
import * as calendar from '@/lib/data/calendar';
import * as rentStore from '@/lib/data/rent';
import * as stayStore from '@/lib/data/stays';
import { fe, grDate } from '@/lib/core/format';
import { MONTHS_GEN } from '@/lib/core/months';
import type { NoaActionKind } from './proposal';

export type MarkKind = Extract<NoaActionKind, 'mark_tax_done' | 'mark_stays_declared' | 'mark_rent_paid'>;
export const isMark = (a: NoaActionKind): a is MarkKind => a === 'mark_tax_done' || a === 'mark_stays_declared' || a === 'mark_rent_paid';

export interface MarkRecord {
  fields: { label: string; value: string }[];
  /** Η εγγραφή είναι ήδη στην κατάσταση που ζητά η ενέργεια. */
  alreadyDone: boolean;
}

async function propertyName(db: SupabaseClient, userId: string, id: unknown): Promise<string | null> {
  if (typeof id !== 'string' || !id) return null;
  return (await properties.one<{ name: string }>(db, id, 'name', userId))?.name ?? null;
}

/** `null` όταν η εγγραφή δεν υπάρχει ή δεν είναι του χρήστη (ή είναι λάθος είδους). */
export async function markRecord(db: SupabaseClient, userId: string, action: MarkKind, recordId: string): Promise<MarkRecord | null> {
  if (action === 'mark_rent_paid') {
    const r = await rentStore.oneOfUser<{ id: string; property_id: string; period_year: number; period_month: number; amount: number | null; paid: boolean | null; due_date: string | null }>(
      db, userId, recordId, 'id,property_id,period_year,period_month,amount,paid,due_date');
    if (r.error) throw r.error;
    if (!r.row) return null;
    const prop = await propertyName(db, userId, r.row.property_id);
    return {
      alreadyDone: r.row.paid === true,
      fields: [
        { label: 'Δόση', value: `Ενοίκιο ${MONTHS_GEN[(r.row.period_month || 1) - 1]} ${r.row.period_year}` },
        ...(r.row.due_date ? [{ label: 'Λήξη', value: grDate(r.row.due_date) }] : []),
        { label: 'Ποσό', value: fe(Number(r.row.amount) || 0) },
        ...(prop ? [{ label: 'Ακίνητο', value: prop }] : []),
      ],
    };
  }
  if (action === 'mark_tax_done') {
    const ev = await calendar.ofUserById<{ id: string; title: string; event_date: string; amount: number | null; category: string; status: string | null; property_id: string | null }>(
      db, userId, recordId, 'id,title,event_date,amount,category,status,property_id');
    if (ev.error) throw ev.error;
    if (!ev.row || calendar.canonicalCategory(ev.row.category) !== 'tax') return null;
    const prop = await propertyName(db, userId, ev.row.property_id);
    return {
      alreadyDone: ev.row.status === 'paid',
      fields: [
        { label: 'Προθεσμία', value: ev.row.title },
        { label: 'Ημερομηνία', value: grDate(ev.row.event_date) },
        ...(ev.row.amount != null ? [{ label: 'Ποσό', value: fe(Number(ev.row.amount)) }] : []),
        ...(prop ? [{ label: 'Ακίνητο', value: prop }] : []),
      ],
    };
  }
  const st = await stayStore.oneOfUser<{ id: string; property_id: string | null; check_in: string; check_out: string | null; total: number | null; declared_at: string | null }>(
    db, userId, recordId, 'id,property_id,check_in,check_out,total,declared_at');
  if (st.error) throw st.error;
  if (!st.row) return null;
  const prop = await propertyName(db, userId, st.row.property_id);
  return {
    alreadyDone: !!st.row.declared_at,
    fields: [
      { label: 'Διαμονή', value: `${grDate(st.row.check_in)}${st.row.check_out ? ` έως ${grDate(st.row.check_out)}` : ''}` },
      { label: 'Ποσό', value: fe(Number(st.row.total) || 0) },
      ...(prop ? [{ label: 'Ακίνητο', value: prop }] : []),
    ],
  };
}
