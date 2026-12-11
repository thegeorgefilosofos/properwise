// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΑΤΗΜΑ «ΕΠΙΒΕΒΑΙΩΣΗ»: ΞΑΝΑΕΛΕΓΧΟΣ, ΕΚΤΕΛΕΣΗ, ΑΝΑΙΡΕΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Η πρόταση της Νόας (lib/assistant/proposal.ts) εκτελείται ΜΟΝΟ εδώ και μόνο
// με πάτημα ανθρώπου. Η σειρά είναι αυστηρή:
//   1. υπογραφή, είδος, χρήστης, λήξη, αποτύπωμα — πριν αγγιχτεί η βάση·
//   2. τα πεδία της ενέργειας, ξανά·
//   3. ότι η εγγραφή ή το ακίνητο είναι του χρήστη (RLS ΚΑΙ ρητό `user_id`)·
//   4. η εγγραφή, μέσα από τα υπάρχοντα lib/data/*·
//   5. υπογεγραμμένη αναίρεση, που αναστρέφει ΑΚΡΙΒΩΣ ό,τι έγινε.
//
// ΤΙ ΔΕΝ ΓΙΝΕΤΑΙ ΠΟΤΕ ΑΠΟ ΕΔΩ: υποβολή στην ΑΑΔΕ, διαγραφή εγγραφής του
// χρήστη, πληρωμή, πρόσβαση λογιστή, συνδρομή. Η αναίρεση σβήνει μόνο τη γραμμή
// που μόλις έγραψε η ίδια επιβεβαίωση (το id είναι μέσα στην υπογραφή).
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import * as properties from '@/lib/data/properties';
import * as calendar from '@/lib/data/calendar';
import * as expenseStore from '@/lib/data/expenses';
import * as rentStore from '@/lib/data/rent';
import * as stayStore from '@/lib/data/stays';
import * as tenantStore from '@/lib/data/tenants';
import { classifyExpense } from '@/lib/expenses/classify';
import { computeRentAdjustment, adjustmentNoticeText, rentCapPct } from '@/lib/documents/rentAdjustment';
import { athensToday } from '@/lib/core/time';
import { grDate } from '@/lib/core/format';
import { sign, verify, validateAction, rowIdFor, recordFieldsHash, type NoaActionPayload, type VerifyFailure } from './proposal';
import { markRecord, isMark } from './markRecords';
import { CONFIRM_WORDS } from './confirmWords';
export { CONFIRM_WORDS };

/** Πώς αναστρέφεται κάθε εγγραφή. Υπογράφεται μαζί με το id. */
export type UndoBody =
  | { kind: 'remove_event'; id: string }
  /** `status`: η προηγούμενη κατάσταση· `set`: αυτή που έθεσε η ενέργεια. */
  | { kind: 'event_status'; id: string; status: calendar.EventStatus; set?: calendar.EventStatus }
  | { kind: 'remove_expense'; id: string }
  | { kind: 'stay_declared'; id: string; prev: string | null }
  | { kind: 'rent_unpaid'; id: string };

export interface ConfirmResult {
  status: number;
  ok: boolean;
  message: string;
  /** Η υπογεγραμμένη αναίρεση, όταν η ενέργεια έγραψε κάτι. */
  undo?: string;
  /** Το σχέδιο κειμένου (μόνο για draft_rent_adjustment). */
  draft?: string;
  /** Η καρτέλα όπου φαίνεται το αποτέλεσμα. */
  tab?: string;
  /** Για τα αρχεία καταγραφής, ποτέ για την οθόνη. */
  why?: VerifyFailure | 'invalid' | 'not-owner' | 'db' | 'changed';
}

const refuse = (why: VerifyFailure): ConfirmResult => ({
  status: why === 'expired' ? 410 : why === 'no-secret' ? 503 : 403, ok: false,
  message: why === 'expired' ? CONFIRM_WORDS.expired : why === 'no-secret' ? CONFIRM_WORDS.failed : CONFIRM_WORDS.noRecord, why,
});
const noRecord = (): ConfirmResult => ({ status: 404, ok: false, message: CONFIRM_WORDS.noRecord, why: 'not-owner' });
const dbFail = (): ConfirmResult => ({ status: 500, ok: false, message: CONFIRM_WORDS.failed, why: 'db' });

async function ownsProperty(db: SupabaseClient, userId: string, id: string | null): Promise<boolean> {
  if (!id) return false;
  return !!(await properties.one<{ id: string }>(db, id, 'id', userId));
}

/** Παραβίαση μοναδικότητας: η γραμμή με αυτό το id υπάρχει ήδη. */
const isDuplicate = (e: { code?: string } | null | undefined) => e?.code === '23505';

/** Η εγγραφή άλλαξε από τη στιγμή που φάνηκε στην κάρτα. */
const changed = (): ConfirmResult => ({ status: 409, ok: false, message: CONFIRM_WORDS.changed, why: 'changed' });

/**
 * Εκτελεί μια υπογεγραμμένη πρόταση. Καμία ανάγνωση της βάσης πριν από τον
 * έλεγχο της υπογραφής.
 *
 * ΜΙΑ ΦΟΡΑ, ΟΣΕΣ ΦΟΡΕΣ ΚΙ ΑΝ ΠΑΤΗΘΕΙ (αξιολόγηση #744: η ίδια κάρτα δαπάνης
 * τρεις φορές έγραφε τρεις γραμμές). Χωρίς πίνακα και χωρίς μετανάστευση:
 *   · οι εγγραφές που ΠΡΟΣΘΕΤΟΥΝ γραμμή παίρνουν id παραγμένο από το jti της
 *     πρότασης (`rowIdFor`). Δεύτερη επιβεβαίωση βρίσκει τη γραμμή ή πέφτει
 *     στο ίδιο κλειδί και απαντά 200 με το ίδιο αποτέλεσμα·
 *   · τα mark_* ΘΕΤΟΥΝ κατάσταση, δεν την εναλλάσσουν: αν είναι ήδη εκεί, 200
 *     χωρίς δεύτερη εγγραφή.
 */
export async function confirmProposal(db: SupabaseClient, userId: string, token: unknown, now = Date.now()): Promise<ConfirmResult> {
  const v = verify<NoaActionPayload>(token, 'proposal', userId, now);
  if (!v.ok) return refuse(v.why);
  const p = v.body;
  if (validateAction(p) || !p.jti) return { status: 400, ok: false, message: CONFIRM_WORDS.noRecord, why: 'invalid' };
  const today = athensToday(new Date(now));
  const undo = (b: UndoBody) => sign('undo', userId, b, now) ?? undefined;

  if (isMark(p.action)) {
    // Η εγγραφή ξαναδιαβάζεται: του χρήστη, ίδια με όσα έδειξε η κάρτα.
    let rec;
    try { rec = await markRecord(db, userId, p.action, p.record_id!); } catch { return dbFail(); }
    if (!rec) return noRecord();
    if (!p.fields_hash || recordFieldsHash(rec.fields) !== p.fields_hash) return changed();
    const tab = p.action === 'mark_tax_done' ? 'calendar' : p.action === 'mark_rent_paid' ? 'tenant' : 'clients';
    const message = CONFIRM_WORDS.done[p.action];
    if (rec.alreadyDone) return { status: 200, ok: true, message, tab };
    if (p.action === 'mark_tax_done') {
      const ev = await calendar.ofUserById<{ status: calendar.EventStatus | null }>(db, userId, p.record_id!, 'status');
      if (ev.error) return dbFail();
      const prev = ev.row?.status ?? 'pending';
      const w = await calendar.setStatusOfUser(db, userId, p.record_id!, 'paid');
      if (w.error) return dbFail();
      return { status: 200, ok: true, message, undo: undo({ kind: 'event_status', id: p.record_id!, status: prev, set: 'paid' }), tab };
    }
    if (p.action === 'mark_stays_declared') {
      const w = await stayStore.update(db, p.record_id!, { declared_at: new Date(now).toISOString() });
      if (w.error) return dbFail();
      return { status: 200, ok: true, message, undo: undo({ kind: 'stay_declared', id: p.record_id!, prev: null }), tab };
    }
    const r = await rentStore.oneOfUser<{ due_date: string | null }>(db, userId, p.record_id!, 'due_date');
    if (r.error) return dbFail();
    const w = await rentStore.markPaid(db, p.record_id!, r.row?.due_date, p.date ?? today, null);
    if (w.error) return dbFail();
    return { status: 200, ok: true, message, undo: undo({ kind: 'rent_unpaid', id: p.record_id! }), tab };
  }

  switch (p.action) {
    case 'add_reminder': {
      const id = rowIdFor(p.jti, 'calendar_events');
      if (!id) return refuse('no-secret');
      const done = (): ConfirmResult => ({ status: 200, ok: true, message: CONFIRM_WORDS.done.add_reminder, undo: undo({ kind: 'remove_event', id }), tab: 'calendar' });
      const seen = await calendar.ofUserById<{ id: string }>(db, userId, id, 'id');
      if (seen.error) return dbFail();
      if (seen.row) return done();
      if (!(await ownsProperty(db, userId, p.property_id))) return noRecord();
      const r = await calendar.addWithId(db, { propertyId: p.property_id!, userId }, 'noa', {
        title: p.title!.slice(0, 200), category: 'reminder', event_date: p.date!,
      }, id);
      // 23505: «έγινε» ΜΟΝΟ αν η γραμμή ΜΑΣ υπάρχει. Άλλος μοναδικός περιορισμός δεν είναι επιτυχία.
      if (isDuplicate(r.error)) {
        const again = await calendar.ofUserById<{ id: string }>(db, userId, id, 'id');
        return !again.error && again.row ? done() : dbFail();
      }
      if (r.error || !r.data) return dbFail();
      return done();
    }
    case 'add_expense': {
      const id = rowIdFor(p.jti, 'expenses');
      if (!id) return refuse('no-secret');
      const done = (): ConfirmResult => ({ status: 200, ok: true, message: CONFIRM_WORDS.done.add_expense, undo: undo({ kind: 'remove_expense', id }), tab: 'finances' });
      const seen = await expenseStore.oneOfUser<{ id: string }>(db, userId, id, 'id');
      if (seen.error) return dbFail();
      if (seen.row) return done();
      if (!(await ownsProperty(db, userId, p.property_id))) return noRecord();
      const { group, category } = classifyExpense(p.title!);
      // Ο τρόπος πληρωμής μένει κενός, όπως στη γρήγορη καταχώρηση της Νόας:
      // δεν τον είπε κανείς και έχει φορολογική σημασία.
      const r = await expenseStore.addWithId(db, { propertyId: p.property_id!, userId }, {
        description: p.title!.slice(0, 120), amount: p.amount!, category, expense_group: group,
        date: p.date ?? today, paid: true,
      }, id);
      // 23505: «έγινε» ΜΟΝΟ αν η γραμμή ΜΑΣ υπάρχει (π.χ. όχι το uq_expenses_dedup).
      if (isDuplicate(r.error)) {
        const again = await expenseStore.oneOfUser<{ id: string }>(db, userId, id, 'id');
        return !again.error && again.row ? done() : dbFail();
      }
      if (r.error || !r.data) return dbFail();
      return done();
    }
    case 'draft_rent_adjustment': {
      if (!(await ownsProperty(db, userId, p.property_id))) return noRecord();
      const t = await tenantStore.current<{ full_name: string | null; monthly_rent: number | null; lease_category: string | null; lease_start: string | null }>(
        db, p.property_id!, 'full_name,monthly_rent,lease_category,lease_start', userId);
      const prop = await properties.one<{ address: string | null }>(db, p.property_id!, 'address', userId);
      // Χωρίς μίσθωμα στη μίσθωση, η τελευταία καταχωρημένη δόση (ο ίδιος κανόνας με την οθόνη).
      const current = Number(t?.monthly_rent) > 0 ? Number(t!.monthly_rent) : (await rentStore.latestAmount(db, p.property_id!, userId)) ?? 0;
      if (!(current > 0)) return noRecord();
      const effective = p.date ?? today;
      const res = computeRentAdjustment({
        currentRent: current, method: 'percent', percent: p.percent!,
        capPct: rentCapPct({ leaseCategory: t?.lease_category, leaseStart: t?.lease_start, effectiveDate: effective }),
      });
      const draft = adjustmentNoticeText({
        tenantName: t?.full_name ?? undefined, address: prop?.address ?? undefined,
        effectiveDate: grDate(effective), method: 'percent', res,
      });
      return { status: 200, ok: true, message: CONFIRM_WORDS.done.draft_rent_adjustment, draft, tab: 'tenant' };
    }
  }
  return { status: 400, ok: false, message: CONFIRM_WORDS.noRecord, why: 'invalid' };
}

/** Αναστρέφει ό,τι έγραψε μία επιβεβαίωση. Ίδιοι έλεγχοι, ίδια σειρά. */
export async function undoAction(db: SupabaseClient, userId: string, token: unknown, now = Date.now()): Promise<ConfirmResult> {
  const v = verify<UndoBody>(token, 'undo', userId, now);
  if (!v.ok) return refuse(v.why);
  const b = v.body;
  let error: unknown = null;
  if (b.kind === 'remove_event') {
    const ev = await calendar.ofUserById<{ id: string }>(db, userId, b.id, 'id');
    if (ev.error) return dbFail();
    if (!ev.row) return noRecord();
    error = (await calendar.remove(db, b.id)).error;
  } else if (b.kind === 'event_status') {
    // ΣΥΓΚΡΙΣΗ ΚΑΙ ΑΛΛΑΓΗ: πίσω ΜΟΝΟ αν είναι ακόμη στην κατάσταση που έθεσε η ενέργεια.
    const w = await calendar.setStatusIfOfUser(db, userId, b.id, b.set ?? 'paid', b.status);
    if (w.error) return dbFail();
    if (!w.changed) return { status: 409, ok: false, message: CONFIRM_WORDS.changed, why: 'changed' };
  } else if (b.kind === 'remove_expense') {
    const ex = await expenseStore.oneOfUser<{ id: string }>(db, userId, b.id, 'id');
    if (ex.error) return dbFail();
    if (!ex.row) return noRecord();
    error = (await expenseStore.remove(db, b.id)).error;
  } else if (b.kind === 'stay_declared') {
    const st = await stayStore.oneOfUser<{ id: string }>(db, userId, b.id, 'id');
    if (st.error) return dbFail();
    if (!st.row) return noRecord();
    error = (await stayStore.update(db, b.id, { declared_at: b.prev })).error;
  } else if (b.kind === 'rent_unpaid') {
    const r = await rentStore.oneOfUser<{ id: string }>(db, userId, b.id, 'id');
    if (r.error) return dbFail();
    if (!r.row) return noRecord();
    error = (await rentStore.markUnpaid(db, b.id)).error;
  }
  if (error) return dbFail();
  return { status: 200, ok: true, message: CONFIRM_WORDS.undone };
}
