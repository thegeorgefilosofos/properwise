'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΟΙΚΙΑΣΤΗΣ ΓΡΑΦΤΗΚΕ: ΗΜΕΡΟΛΟΓΙΟ, ΕΚΚΡΕΜΟΤΗΤΕΣ ΚΑΙ ΔΟΣΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// Η καρτέλα «Ενοικιαστές» (TabTenant) και ο οδηγός νέου ακινήτου («Ποιος το
// νοικιάζει;», AddPropertyWizard) περνούν από εδώ μετά την εγγραφή της γραμμής.
// Ενα βήμα που ξεχνιέται στη μία από τις δύο διαδρομές δεν βγάζει σφάλμα, βγάζει
// μηδενικό: ενοικιαστής χωρίς δόσεις και Επισκόπηση χωρίς ενοίκιο.
// ═══════════════════════════════════════════════════════════════════════════
import { saved } from '@/components/dbWrite';
import { isTeamProperty } from '@/lib/supabase/teamGuard';
import { syncTenantSchedule, type TenantScheduleInput } from './TabTenantHelpers';
import { athensToday } from '@/lib/core/time';
import { clearLeaseReminders, endLeaseReminders, moveDepositReturn, syncLeaseTermination, DEPOSIT_NOT_MOVED, REMINDERS_NOT_CLEARED, RENT_NOT_ENDED, TERMINATION_NOT_SAVED } from './leaseReminders';
import { syncInstalments } from './rentInstalments';
import * as rentStore from '@/lib/data/rent';
import * as tenantStore from '@/lib/data/tenants';
import { rentOn, stepsAfter, type RentStep } from '@/lib/tenant/leaseDraft';
import type { Tenant } from './TabTenantTypes';

type Db = Parameters<typeof syncTenantSchedule>[0];

/**
 * Μετά την εγγραφή: πρώτα οι ίδιες οι δόσεις (`syncInstalments`), μετά το
 * ημερολόγιο και οι εκκρεμότητες (`syncTenantSchedule`). Το δεύτερο γεμίζει
 * υπενθυμίσεις· το πρώτο τον πίνακα από τον οποίο βγαίνουν η
 * ταμειακή θέση, η οφειλή, η Πύλη ενοικιαστή και το Ε2. Επιστρέφει το σφάλμα
 * των δόσεων, κενό όταν δεν υπάρχει: λέγεται, αλλά δεν ακυρώνει την αποθήκευση.
 */
export async function afterTenantSaved(
  db: Db, row: unknown, propertyId: string, userId: string, dueDay: number,
): Promise<string> {
  if (!row) return '';
  const t = row as TenantScheduleInput & Tenant;
  // ΠΡΩΤΑ ΤΑ ΧΡΗΜΑΤΑ. Αν κλείσει ο περιηγητής στη μέση, λείπουν υπενθυμίσεις και όχι δόσεις:
  // με την ανάποδη σειρά έμενε ενοικιαστής χωρίς καμία (εικονικοί πελάτες, 30/12/2026).
  const { error } = await syncInstalments(db, t, propertyId, userId);
  if (t.id) await syncTenantSchedule(db, t, propertyId, userId, 'save', { rentDueDay: dueDay });
  return error;
}

/**
 * Ενοίκιο που αλλάζει μέσα στη μίσθωση. Οι περασμένες δόσεις γράφτηκαν με το
 * σημερινό ποσό· εδώ παίρνουν το δικό τους, αλλιώς το Ε2 της χρονιάς βγαίνει λάθος.
 * Η επόμενη αλλαγή γίνεται ραντεβού (`pending_rent`), που το τηρεί η νυχτερινή
 * `apply_due_rent_adjustments`, όπως στην αναπροσαρμογή. `false` αν κάτι δεν γράφτηκε.
 */
export async function applyRentSteps(db: Db, tenantId: string, steps: readonly RentStep[], today: string): Promise<boolean> {
  const next = stepsAfter(steps, today)[0];
  if (next) {
    const { error } = await tenantStore.update(db, tenantId, { pending_rent: next.rent, pending_rent_from: next.from });
    if (error) return false;
  }
  const now = rentOn(steps, today);
  const past = await rentStore.dueUnpaidOfTenant(db, tenantId, today);
  if (past.error) return false;
  const rows = past.rows.flatMap(r => {
    const rent = rentOn(steps, r.due_date ?? today);
    return rent === null || rent === now ? [] : [{ ...r, amount: rent, base_rent: rent }];
  });
  if (!rows.length) return true;
  return !(await rentStore.upsertPeriods(db, rows)).error;
}

/** Οι δόσεις που έληξαν ως σήμερα γίνονται πληρωμένες στη λήξη τους. Επιστρέφει πόσες ή `null`. */
export async function markPastPaid(db: Db, tenantId: string, today: string): Promise<number | null> {
  const due = await rentStore.dueUnpaidOfTenant(db, tenantId, today);
  if (due.error) return null;
  if (!due.rows.length) return 0;
  const res = await rentStore.upsertPeriods(db, due.rows.map(r => ({ ...r, ...rentStore.paidFields(r.due_date, r.due_date ?? today, null) })));
  return res.error ? null : due.rows.length;
}

/**
 * Μετά την αποχώρηση: η δήλωση λύσης μπαίνει στο ημερολόγιο, από όπου φεύγουν
 * οι υπενθυμίσεις· το ενοίκιο και η λήξη μίσθωσης σταματούν την ημέρα εκείνη
 * και η επιστροφή εγγύησης έρχεται εκεί. Την καλούν και τα δύο σημεία που σημειώνουν αποχώρηση (η
 * καρτέλα και το μισθωτήριο νέου ενοικιαστή). Η αποχώρηση έχει ήδη γραφτεί·
 * αποτυχία εδώ λέγεται και δεν την ακυρώνει.
 */
export async function afterTenantLeft(
  db: Db, t: { id: string; lease_end?: string | null; deposit_returned?: boolean | null }, moveOut: string, propertyId: string, userId: string,
): Promise<void> {
  if (isTeamProperty(propertyId)) return;
  await saved(TERMINATION_NOT_SAVED,
    syncLeaseTermination(db, { id: t.id, lease_end: t.lease_end, move_out_date: moveOut, status: 'past' }, { propertyId, userId }));
  await saved(RENT_NOT_ENDED, endLeaseReminders(db, t.id, { propertyId, userId }, moveOut));
  if (!t.deposit_returned) await saved(DEPOSIT_NOT_MOVED, moveDepositReturn(db, t.id, { propertyId, userId }, moveOut.slice(0, 10)));
}

/**
 * Μετά τη διαγραφή: οι δηλώσεις του δεν υπενθυμίζονται πια και το ενοίκιο
 * σταματά, από την αποχώρησή του ή από σήμερα αν έμενε ακόμη.
 */
export async function afterTenantDeleted(
  db: Db, t: { id: string; move_out_date?: string | null }, propertyId: string, userId: string,
): Promise<void> {
  if (isTeamProperty(propertyId)) return;
  const today = athensToday(), out = (t.move_out_date ?? '').slice(0, 10);
  const scope = { propertyId, userId };
  await saved(REMINDERS_NOT_CLEARED, clearLeaseReminders(db, t.id, scope));
  await saved(RENT_NOT_ENDED, endLeaseReminders(db, t.id, scope, out && out < today ? out : today));
}
