'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΤΑΧΩΡΗΣΗ ΤΟΥ ΦΥΛΛΟΥ: ΑΚΙΝΗΤΑ, ΜΕΤΑ ΕΝΟΙΚΙΑΣΤΕΣ ΚΑΙ ΠΩΣ ΑΝΑΙΡΟΥΝΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// Τα ακίνητα γράφονται με την `commitImport` του myAADE: ίδιο όριο ημέρας, ίδιο όριο
// πακέτου, ίδια καταγραφή. Οι ενοικιαστές με τη γραμμή που γράφει και η φόρμα (`tenantRow`) και
// με το ίδιο ημερολόγιο και τις ίδιες δόσεις (`afterTenantSaved`).
//
// ΟΙ ΠΕΡΑΣΜΕΝΕΣ ΔΟΣΕΙΣ. Μίσθωση του 2023 γεννά όλες τις δόσεις από τότε. Αν ο χρήστης είπε ότι
// τα ενοίκια έχουν πληρωθεί, όσες έληξαν ως σήμερα γράφονται πληρωμένες στη λήξη τους. Αν είπε
// όχι, μένουν ανοιχτές και σημειώνει ο ίδιος ποιες εισέπραξε. Η εφαρμογή δεν το μαντεύει.
//
// Η ΑΝΑΙΡΕΣΗ ΔΕΝ ΣΒΗΝΕΙ ΔΟΥΛΕΙΑ ΤΟΥ ΧΡΗΣΤΗ. Ενοικιαστής με άλλες πληρωμές από όσες έγραψε η
// εισαγωγή ή με φθορές μένει και μαζί του το ακίνητο.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import * as tenantStore from '@/lib/data/tenants';
import * as rentStore from '@/lib/data/rent';
import { commitImport, recordUndoable, type CommitOutcome, type CommitRow } from '@/lib/myaade/commit';
import type { ImportedTenant } from '@/lib/myaade/statement';
import type { KnownProperty } from '@/lib/myaade/match';
import { isNewDraft, writesTenant, type SheetDraft } from '@/lib/sheetImport/rows';
import { athensToday } from '@/lib/core/time';
import { blank, tenantRow, formDueDay } from './TabTenantTypes';
import { afterTenantDeleted, afterTenantSaved } from './tenantSaved';

/** Ο ενοικιαστής του προσχεδίου στη φόρμα της καρτέλας «Ενοικιαστές». */
export function tenantFormOf(d: SheetDraft): ReturnType<typeof blank> {
  const n = (v: number | null) => (v === null ? '' : String(v));
  return {
    ...blank(),
    full_name: d.tenant?.name ?? '', afm: d.tenant?.afm ?? '', phone: d.tenant?.phone ?? '', email: d.tenant?.email ?? '',
    lease_category: d.commercial ? 'commercial' : 'residential',
    lease_start: d.lease.start ?? '', lease_end: d.lease.end ?? '',
    monthly_rent: n(d.lease.rent), deposit_amount: n(d.lease.deposit), rent_due_day: String(d.lease.dueDay ?? 1),
  };
}

/** Το προσχέδιο στη γραμμή ακινήτου της `commitImport`. Με ενοικιαστή το ακίνητο είναι σε μακροχρόνια μίσθωση. */
export const propertyRowOf = (d: SheetDraft, withTenant: boolean): CommitRow => ({
  existingId: isNewDraft(d) || d.match.status === 'new' ? null : d.match.id,
  name: d.name, address: d.address, atak: d.atak, sqm: d.sqm, ownershipPct: null, floor: d.floor, postalCode: d.postcode,
  ...(withTenant ? { status: 'rent_long' as const } : {}),
});

/** Μίσθωση με δόσεις που έχουν ήδη λήξει: τότε ρωτάμε αν έχουν πληρωθεί. */
export const hasPastRent = (d: SheetDraft, today: string): boolean => !!d.tenant && !!d.lease.start && !!d.lease.rent && d.lease.start <= today;

export type SheetSaved = (Extract<CommitOutcome, { ok: true }> & { tenants: number }) | Extract<CommitOutcome, { ok: false }>;

export async function saveSheet(db: SupabaseClient, p: {
  userId: string; drafts: readonly SheetDraft[]; found: number; known: readonly KnownProperty[]; occupied: ReadonlySet<string>; paidSoFar: boolean;
}): Promise<SheetSaved> {
  const chosen = p.drafts.filter(d => d.include), today = athensToday();
  const res = await commitImport(db, {
    userId: p.userId, kind: 'sheet', year: null, total: null, foundCount: Math.min(p.found, 500),
    rows: chosen.map(d => propertyRowOf(d, writesTenant(d, p.occupied))), known: p.known, docDate: today,
  });
  if (!res.ok) return res;

  const added: ImportedTenant[] = [];
  for (const [i, d] of chosen.entries()) {
    const propertyId = res.ids[i];
    if (!propertyId || !writesTenant(d, p.occupied) || !d.tenant) continue;
    const form = tenantFormOf(d);
    // dpa-exempt: η σύμβαση ζητήθηκε ήδη στο SheetImport.tsx (ensureDpa), πριν από κάθε εγγραφή του φύλλου.
    const { data, error } = await tenantStore.addReturning(db, propertyId, p.userId, tenantRow(form, { propertyId, userId: p.userId }, null));
    const id = (data as { id?: string } | null)?.id;
    if (error || !id) { res.failures.push(`Ο ενοικιαστής «${d.tenant.name}» δεν προστέθηκε στο «${d.name}».`); continue; }
    const t: ImportedTenant = { t: 'tenant', id, property_id: propertyId, paid: 0 };
    added.push(t);
    // Γράφεται ΠΡΙΝ από τις δόσεις: αν κλείσει η σελίδα, η αναίρεση ξέρει ήδη τον ενοικιαστή.
    await recordUndoable(db, res.batchId, [...res.replaced, ...added]);
    const late = await afterTenantSaved(db, data, propertyId, p.userId, formDueDay(form));
    if (late) { res.failures.push(`Οι δόσεις ενοικίου του «${d.tenant.name}» δεν δημιουργήθηκαν.`); continue; }
    if (!p.paidSoFar || !hasPastRent(d, today)) continue;
    const paid = await markPastPaid(db, id, today);
    if (paid === null) res.failures.push(`Οι πληρωμές του «${d.tenant.name}» δεν σημειώθηκαν.`);
    else t.paid = paid;
  }
  if (added.length && !(await recordUndoable(db, res.batchId, [...res.replaced, ...added]))) res.failures.push('Οι ενοικιαστές δεν καταγράφηκαν για αναίρεση· τα στοιχεία τους αποθηκεύτηκαν.');
  return { ...res, tenants: added.length };
}

/** Οι δόσεις που έληξαν ως σήμερα γίνονται πληρωμένες στη λήξη τους. Επιστρέφει πόσες ή `null`. */
async function markPastPaid(db: SupabaseClient, tenantId: string, today: string): Promise<number | null> {
  const due = await rentStore.dueUnpaidOfTenant(db, tenantId, today);
  if (due.error) return null;
  if (!due.rows.length) return 0;
  const res = await rentStore.upsertPeriods(db, due.rows.map(r => ({ ...r, ...rentStore.paidFields(r.due_date, r.due_date ?? today, null) })));
  return res.error ? null : due.rows.length;
}

/** Η αναίρεση ενός ενοικιαστή του φύλλου. `false` = έμεινε, γιατί ο χρήστης έχει γράψει πάνω του. */
export const undoSheetTenant = (db: SupabaseClient, userId: string) => async (t: ImportedTenant): Promise<boolean> => {
  const paid = await rentStore.paidCountOfTenant(db, t.id);
  if (paid === null || paid !== t.paid) return false;
  const res = await db.rpc('delete_tenant', { p_tenant_id: t.id });
  if (res.error) return false;
  const paths = (res.data as { paths?: string[] } | null)?.paths ?? [];
  if (paths.length) await db.storage.from('lease-documents').remove(paths);
  await afterTenantDeleted(db, { id: t.id }, t.property_id, userId);
  return true;
};
