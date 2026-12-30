'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΙΣΠΡΑΞΗ ΜΙΑΣ ΔΟΣΗΣ, ΜΙΑ ΦΟΡΑ ΓΙΑ ΤΡΕΙΣ ΟΘΟΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Το παράθυρο «Είσπραξη ενοικίου» (RentReceived), το «Πληρώθηκε» της αρχικής
// και το «Πληρώθηκε» της κάρτας του ενοικιαστή γράφουν την ίδια πράξη: οι
// τέσσερις στήλες της είσπραξης (lib/data/rent `markPaid`) και η υπενθύμιση του
// ημερολογίου που κλείνει μαζί. Γραμμένη τρεις φορές, η μία θα ξεχνούσε την
// υπενθύμιση και το app θα θύμιζε ενοίκιο που μόλις εισπράχθηκε.
//
// Η ΑΝΑΙΡΕΣΗ ΓΥΡΙΖΕΙ ΚΑΙ ΤΑ ΔΥΟ: τη δόση στο απλήρωτο (`unpaidFields`) και την
// υπενθύμιση ανοιχτή, όπως η «Αναίρεση» του Ενοικιαστή.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import { teamSay } from '@/lib/core/dbError';
import * as rentStore from '@/lib/data/rent';
import * as calendar from '@/lib/data/calendar';
import { setRentDueOccurrencePaid } from './TabTenantHelpers';
import { notify, notifyError } from '@/components/Toast';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { leaseMethod, rentTapNote, type RentTap } from '@/lib/home/rentTap';

export interface PaidRef {
  id: string;
  due: string | null;
  year: number | null;
  month: number | null;
  /** Η μίσθωση και το ακίνητο της δόσης· κλείνουν την υπενθύμιση. */
  tenantId: string | null;
  propertyId: string | null;
}

type DbError = { message?: string; code?: string } | null;

/** Γράφει την είσπραξη. Η υπενθύμιση ακολουθεί best-effort και δεν μπλοκάρει. */
export async function recordRentPaid(
  db: SupabaseClient, ref: PaidRef, paidDate: string, method: string | null,
): Promise<{ error: DbError }> {
  const { error } = await rentStore.markPaid(db, ref.id, ref.due, paidDate, method);
  if (error) return { error };
  if (ref.tenantId && ref.propertyId && ref.year && ref.month) {
    await setRentDueOccurrencePaid(db, ref.tenantId, ref.propertyId, ref.year, ref.month, true);
  }
  return { error: null };
}

/** Πολλές δόσεις από το ίδιο παράθυρο: ίδιες εγγραφές με το `recordRentPaid`, σε δέσμες. */
export async function recordRentPaidMany(
  db: SupabaseClient, refs: readonly PaidRef[], paidDate: string, method: string | null,
): Promise<{ done: number; error: Awaited<ReturnType<typeof rentStore.markPaidMany>>['error'] }> {
  const { done, error } = await rentStore.markPaidMany(db, refs, paidDate, method);
  const paid = new Set(done);
  await calendar.setRentDuePaidMany(db, refs.flatMap(r => (paid.has(r.id) && r.tenantId && r.propertyId && r.year && r.month
    ? [{ tenantId: r.tenantId, propertyId: r.propertyId, year: r.year, month: r.month }] : []))).catch(() => ({ error: null }));
  return { done: done.length, error };
}

/** Η αναίρεση: η δόση ξανά απλήρωτη, η υπενθύμιση ξανά ανοιχτή. */
export async function undoRentPaid(db: SupabaseClient, ref: PaidRef): Promise<{ error: DbError }> {
  const { error } = await rentStore.markUnpaid(db, ref.id);
  if (error) return { error };
  if (ref.tenantId && ref.propertyId && ref.year && ref.month) {
    await setRentDueOccurrencePaid(db, ref.tenantId, ref.propertyId, ref.year, ref.month, false);
  }
  return { error: null };
}

/** Οσο μένει το μήνυμα με την αναίρεση: ίδιο με το «Πληρώθηκε» των Εκκρεμοτήτων. */
export const TAP_UNDO_MS = 6000;

/** Τα αγγλικά του μηνύματος (lib/i18n/en/app/overview `cash.tap`), ή `undefined` στα ελληνικά. */
export interface TapWords { note: (month0: number) => string; undo: string; failed: string; undoFailed: string }

const NET: DbError = { message: 'Σφάλμα δικτύου' };

/**
 * ΤΟ «ΠΛΗΡΩΘΗΚΕ» ΤΟΥ ΕΝΟΣ ΠΑΤΗΜΑΤΟΣ: γράφει, λέει τι έγραψε και δίνει την
 * αναίρεση στο ίδιο μήνυμα. Ιδιο στην αρχική και στην κάρτα του ενοικιαστή.
 * Ημερομηνία σήμερα (αλλάζει μετά), τρόπος αυτός της μίσθωσης.
 */
export async function payFromTap(db: SupabaseClient, tap: RentTap, o: {
  propertyId: string; viaBank: boolean; today: string; words?: TapWords;
  /** Μετά την αναίρεση: η οθόνη ξαναδιαβάζει. */
  onUndone: () => void;
}): Promise<boolean> {
  const ref: PaidRef = { id: tap.id, due: tap.due, year: tap.year, month: tap.month, tenantId: tap.tenantId, propertyId: o.propertyId };
  const W = o.words;
  const r = await recordRentPaid(db, ref, o.today, leaseMethod(o.viaBank)).catch(() => ({ error: NET }));
  if (r.error) { notifyError(teamSay(r.error) ?? (W ? W.failed : 'Η είσπραξη δεν καταχωρήθηκε. Δοκίμασε ξανά.')); return false; }
  // Μετριέται το ΠΛΗΘΟΣ των δόσεων, ποτέ τα ποσά τους (όπως στο παράθυρο).
  void track(db, PRODUCT_EVENTS.rent_recorded, { count: 1 });
  notify(W ? W.note(tap.month - 1) : rentTapNote(tap), {
    duration: TAP_UNDO_MS,
    action: { label: W ? W.undo : 'Αναίρεση', onClick: () => {
      void undoRentPaid(db, ref).catch(() => ({ error: NET })).then(u => {
        if (u.error) notifyError(W ? W.undoFailed : 'Η αναίρεση δεν έγινε. Δοκίμασε ξανά.'); else o.onUndone();
      });
    } },
  });
  return true;
}
