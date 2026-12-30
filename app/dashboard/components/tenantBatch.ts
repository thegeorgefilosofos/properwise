'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΛΛΟΙ ΕΝΟΙΚΙΑΣΤΕΣ ΜΑΖΙ: ΟΙ ΙΔΙΕΣ ΕΓΓΡΑΦΕΣ ΜΕ ΤΟ tenantSaved.ts, ΣΕ ΔΕΣΜΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Το φύλλο περνούσε κάθε ενοικιαστή χωριστά, με δέκα αιτήματα στη σειρά: 26 ως 44 δευτερόλεπτα για
// πέντε ως έντεκα ακίνητα και όποιος έκλεινε τη σελίδα έμενε με «Μακροχρόνια» χωρίς
// ενοικιαστή (εικονικοί πελάτες, 30/12/2026). Οι γραμμές βγαίνουν από τις ίδιες συναρτήσεις.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import * as rentStore from '@/lib/data/rent';
import * as calendar from '@/lib/data/calendar';
import * as checklist from '@/lib/data/checklist';
import { saved } from '@/components/dbWrite';
import { leaseDeclDue } from '@/lib/calendar/leaseDeadlines';
import { instalmentRows } from './rentInstalments';
import { syncTenantSchedule, tenantScheduleRows, type TenantScheduleInput } from './TabTenantHelpers';
import { DECLARATION_NOT_SAVED, syncLeaseDeclaration } from './leaseReminders';
import type { Tenant } from './TabTenantTypes';

export interface BatchTenant {
  /** Η γραμμή όπως γύρισε από τη βάση. */
  row: Tenant & TenantScheduleInput;
  propertyId: string;
  dueDay: number;
  /** Οι δόσεις που έληξαν γράφονται πληρωμένες στη λήξη τους. */
  pastPaid: boolean;
  /** Μόλις γράφτηκε: δεν έχει τίποτα στο ημερολόγιο, άρα δεν χρειάζεται ανάγνωση. */
  fresh: boolean;
}

const rowsOf = (t: BatchTenant, userId: string, today: string): rentStore.RentPatch[] =>
  instalmentRows(t.row, t.propertyId, userId).map(r => (t.pastPaid && r.due_date && r.due_date <= today
    ? { ...r, ...rentStore.paidFields(r.due_date, r.due_date, null) } : r));

/**
 * Πρώτα οι δόσεις όλων, μετά ημερολόγιο και εκκρεμότητες, όπως στην `afterTenantSaved`. Επιστρέφει
 * πόσες πληρωμές γράφτηκαν ανά ενοικιαστή· `null` = οι δόσεις του δεν δημιουργήθηκαν.
 */
export async function afterTenantsSaved(db: SupabaseClient, list: readonly BatchTenant[], userId: string, today: string): Promise<Map<string, number | null>> {
  const out = new Map<string, number | null>();
  const parts = list.map(t => ({ t, rows: rowsOf(t, userId, today) }));
  const put = async (some: typeof parts): Promise<boolean> => {
    const rows = some.flatMap(p => p.rows);
    return !rows.length || !(await rentStore.upsertPeriods(db, rows, { ignoreDuplicates: true })).error;
  };
  const together = await put(parts);
  for (const p of parts) {
    // Αν η δέσμη αρνήθηκε, ένας ένας: φταίει ένας και οι υπόλοιποι δεν χάνουν τις δόσεις τους.
    const ok = together || (parts.length > 1 && await put([p]));
    out.set(p.t.row.id, ok ? p.rows.filter(r => r.paid).length : null);
  }

  const events: calendar.EventRow[] = [], tasks: checklist.ChecklistPatch[] = [];
  const fresh = list.filter(t => t.fresh);
  for (const t of fresh) {
    const s = tenantScheduleRows(t.row, t.propertyId, userId, { rentDueDay: t.dueDay });
    for (const e of s.events) events.push(calendar.row({ propertyId: t.propertyId, userId }, `tenant:${t.row.id}:`, e));
    tasks.push(...(s.tasks as checklist.ChecklistPatch[]));
  }
  if (events.length) await saved('Οι υπενθυμίσεις των ενοικιαστών δεν μπήκαν στο ημερολόγιο', calendar.insert(db, events));
  if (tasks.length) await saved('Οι εκκρεμότητες των ενοικιαστών δεν δημιουργήθηκαν', checklist.addMany(db, tasks));
  // Η δήλωση στην ΑΑΔΕ γράφεται μόνο όσο η προθεσμία της δεν έχει περάσει: στο φύλλο, σχεδόν ποτέ.
  for (const t of fresh) if ((leaseDeclDue(t.row) ?? '') >= today) await saved(DECLARATION_NOT_SAVED, syncLeaseDeclaration(db, t.row, { propertyId: t.propertyId, userId }, 'save'));
  for (const t of list) if (!t.fresh) await syncTenantSchedule(db, t.row, t.propertyId, userId, 'save', { rentDueDay: t.dueDay });
  return out;
}
