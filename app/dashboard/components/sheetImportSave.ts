'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΤΑΧΩΡΗΣΗ ΤΟΥ ΦΥΛΛΟΥ: ΑΚΙΝΗΤΑ, ΜΕΤΑ ΕΝΟΙΚΙΑΣΤΕΣ ΚΑΙ ΠΩΣ ΑΝΑΙΡΟΥΝΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// Τα ακίνητα γράφονται με την `commitImport` του myAADE: ίδιο όριο ημέρας, ίδιο όριο
// πακέτου, ίδια καταγραφή. Οι ενοικιαστές με τη γραμμή που γράφει και η φόρμα (`tenantRow`) και
// με το ίδιο ημερολόγιο και τις ίδιες δόσεις, σε δέσμες (`afterTenantsSaved`).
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
import { afterTenantDeleted } from './tenantSaved';
import { afterTenantsSaved, type BatchTenant } from './tenantBatch';
import type { TenantsRow } from '@/lib/supabase/tables';
import { key } from '@/lib/sheetImport/values';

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
  propType: d.propType, ...(withTenant ? { status: 'rent_long' as const } : {}),
});

/** Μίσθωση με δόσεις που έχουν ήδη λήξει: τότε ρωτάμε αν έχουν πληρωθεί. */
export const hasPastRent = (d: SheetDraft, today: string): boolean => !!d.tenant && !!d.lease.start && !!d.lease.rent && d.lease.start <= today;

export type SheetSaved = (Extract<CommitOutcome, { ok: true }> & { tenants: number; /** Ενοικιαστές προηγούμενης εισαγωγής που πήραν τώρα τις δόσεις τους. */ resumed: number }) | Extract<CommitOutcome, { ok: false }>;

/** Πόσοι ενοικιαστές ανά δέσμη: λίγα αιτήματα και, αν κλείσει η σελίδα, το πολύ μία δέσμη στη μέση. */
const CHUNK = 5;

/**
 * Ο ενοικιαστής που άφησε στη μέση μια προηγούμενη εισαγωγή: ίδιο ακίνητο, ίδιο πρόσωπο, καμία δόση
 * (`tenantStore.withoutInstalments`). `null` όταν το ακίνητο δεν είναι τέτοια περίπτωση.
 */
export function halfDone(d: SheetDraft, unfinished: readonly TenantsRow[]): TenantsRow | null {
  if (!d.tenant || !d.lease.rent || !d.lease.start || isNewDraft(d) || d.match.status === 'new') return null;
  const id = d.match.id, afm = d.tenant.afm, name = key(d.tenant.name);
  return unfinished.find(t => t.property_id === id && (key(t.full_name) === name || (!!afm && t.afm === afm))) ?? null;
}

/** Τα κατειλημμένα ακίνητα, χωρίς όσα θα συμπληρώσει αυτή η εισαγωγή: εκείνα δεν παρακάμπτονται. */
export function stillOccupied(drafts: readonly SheetDraft[], occupied: ReadonlySet<string>, unfinished: readonly TenantsRow[]): ReadonlySet<string> {
  const open = new Set(drafts.map(d => halfDone(d, unfinished)?.property_id).filter(Boolean));
  return open.size ? new Set([...occupied].filter(id => !open.has(id))) : occupied;
}

export async function saveSheet(db: SupabaseClient, p: {
  userId: string; drafts: readonly SheetDraft[]; found: number; known: readonly KnownProperty[]; occupied: ReadonlySet<string>; paidSoFar: boolean;
  unfinished?: readonly TenantsRow[];
  /** «3 από 11»: πόσα ακίνητα του φύλλου ολοκληρώθηκαν. */
  onProgress?: (done: number, all: number) => void;
}): Promise<SheetSaved> {
  const chosen = p.drafts.filter(d => d.include), today = athensToday(), unfinished = p.unfinished ?? [];
  const occupied = stillOccupied(chosen, p.occupied, unfinished);
  const res = await commitImport(db, {
    userId: p.userId, kind: 'sheet', year: null, total: null, foundCount: Math.min(p.found, 500),
    rows: chosen.map(d => propertyRowOf(d, writesTenant(d, occupied))), known: p.known, docDate: today,
  });
  if (!res.ok) return res;

  const work = chosen.flatMap((d, i) => {
    const propertyId = res.ids[i];
    return propertyId && d.tenant && writesTenant(d, occupied) ? [{ d, name: d.tenant.name, propertyId, form: tenantFormOf(d), old: halfDone(d, unfinished) }] : [];
  });
  let finished = chosen.length - work.length, resumed = 0;
  p.onProgress?.(finished, chosen.length);

  const added: ImportedTenant[] = [];
  for (let at = 0; at < work.length; at += CHUNK) {
    const part = work.slice(at, at + CHUNK), fresh = part.filter(w => !w.old);
    const rowOf = (w: (typeof part)[number]) => ({ ...tenantRow(w.form, { propertyId: w.propertyId, userId: p.userId }, null), property_id: w.propertyId });
    const batch: BatchTenant[] = [];
    const take = (w: (typeof part)[number], row: unknown, isNew: boolean) => batch.push({
      row: row as BatchTenant['row'], propertyId: w.propertyId, dueDay: formDueDay(w.form), pastPaid: p.paidSoFar && hasPastRent(w.d, today), fresh: isNew,
    });
    for (const w of part) if (w.old) { take(w, w.old, false); resumed++; }
    if (fresh.length) {
      // dpa-exempt: η σύμβαση ζητήθηκε ήδη στο SheetImport.tsx (ensureDpa), πριν από κάθε εγγραφή του φύλλου.
      const many = await tenantStore.addManyReturning(db, p.userId, fresh.map(rowOf));
      const got = [...((many.data ?? []) as TenantsRow[])];
      for (const w of fresh) {
        const i = got.findIndex(r => r.property_id === w.propertyId && r.full_name === rowOf(w).full_name);
        let row: TenantsRow | null = i >= 0 ? got.splice(i, 1)[0] : null;
        // Η δέσμη αρνήθηκε για έναν: οι υπόλοιποι μπαίνουν ένας ένας.
        // dpa-exempt: ίδια εγγραφή με την παραπάνω, η σύμβαση ζητήθηκε στο SheetImport.tsx.
        if (many.error) row = (await tenantStore.addReturning(db, w.propertyId, p.userId, tenantRow(w.form, { propertyId: w.propertyId, userId: p.userId }, null))).data as TenantsRow | null;
        if (!row?.id) { res.failures.push(`Ο ενοικιαστής «${w.name}» δεν προστέθηκε στο «${w.d.name}».`); continue; }
        added.push({ t: 'tenant', id: row.id, property_id: w.propertyId, paid: 0 });
        take(w, row, true);
      }
      // Γράφεται ΠΡΙΝ από τις δόσεις: αν κλείσει η σελίδα, η αναίρεση ξέρει ήδη τους ενοικιαστές.
      if (added.length) await recordUndoable(db, res.batchId, [...res.replaced, ...added]);
    }
    const paid = await afterTenantsSaved(db, batch, p.userId, today);
    for (const b of batch) {
      const n = paid.get(b.row.id);
      const mine = added.find(t => t.id === b.row.id);
      if (n == null) res.failures.push(`Οι δόσεις ενοικίου του «${b.row.full_name}» δεν δημιουργήθηκαν.`);
      else if (mine) mine.paid = n;
    }
    finished += part.length;
    p.onProgress?.(finished, chosen.length);
  }
  if (added.length && !(await recordUndoable(db, res.batchId, [...res.replaced, ...added]))) res.failures.push('Οι ενοικιαστές δεν καταγράφηκαν για αναίρεση· τα στοιχεία τους αποθηκεύτηκαν.');
  return { ...res, tenants: added.length, resumed };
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
