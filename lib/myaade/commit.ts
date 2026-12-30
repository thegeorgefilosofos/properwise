// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΤΑΧΩΡΗΣΗ ΚΑΙ Η ΑΝΑΙΡΕΣΗ ΜΙΑΣ ΕΙΣΑΓΩΓΗΣ ΑΠΟ ΤΟ myAADE
// ─────────────────────────────────────────────────────────────────────────
// Η ΣΕΙΡΑ ΤΗΣ ΚΑΤΑΧΩΡΗΣΗΣ:
//   1. Μία γραμμή στο `myaade_imports`. Εδώ μετρά το όριο των 10 σε 24 ώρες, ΣΤΗ
//      ΒΑΣΗ: αν έχει εξαντληθεί, δεν γράφεται τίποτα άλλο.
//   2. Τα ακίνητα: νέα με `properties.add`, υπάρχοντα μόνο στα κενά πεδία.
//   3. Το σύνολο της πράξης: ΑΝΤΙΚΑΘΙΣΤΑ το ποσό του ίδιου έτους (statement.ts).
//   4. Τι δημιουργήθηκε και τι αντικαταστάθηκε, στη γραμμή του βήματος 1.
//   5. `syncOwnerTaxDeadlines`, με αναμονή: δόσεις, υπενθυμίσεις και «Πλήρωσα»
//      βγαίνουν από την υπάρχουσα μηχανή. Η εισαγωγή ΔΕΝ γράφει γεγονότα
//      ημερολογίου· ένας γραφέας, ένα κλειδί, κανένα διπλότυπο.
//
// ΚΑΘΕ ΒΗΜΑ ΠΟΥ ΑΠΟΤΥΓΧΑΝΕΙ ΛΕΓΕΤΑΙ ΜΕ ΤΟ ΟΝΟΜΑ ΤΟΥ. Τίποτα από όσα γράφτηκαν
// πριν δεν σβήνεται αυτόματα: η αναίρεση είναι επιλογή του χρήστη.
//
// ΔΥΟ ΠΟΣΑ ΕΝΦΙΑ, ΔΥΟ ΘΕΣΕΙΣ, ΚΑΝΕΝΑ ΑΘΡΟΙΣΜΑ (απόφαση 12/11/2026, «ανά ακίνητο»).
//   · Το ΣΥΝΟΛΟ της πράξης (ένα ανά ΑΦΜ) πηγαίνει ΜΟΝΟ στο βήμα 3. Από εκεί το
//     διαβάζει το lib/calendar/enfiaTotals.ts για πλήθος και ποσό δόσεων.
//   · Ο ΦΟΡΟΣ ΚΑΘΕ ΓΡΑΜΜΗΣ, όπως τον τυπώνει η πράξη, πηγαίνει στο
//     `user_properties.enfia` του ακινήτου του («ΕΝΦΙΑ που πληρώνεις»). Δεν
//     υπολογίζεται, δεν μοιράζεται, δεν στρογγυλεύεται εδώ. Το enfiaTotals.ts δεν
//     διαβάζει αυτή τη στήλη, οπότε το σύνολο δεν μετριέται δεύτερη φορά. Το
//     φυλάει το bulk.test.ts (§9).
//
// ΤΟ PDF ΔΕΝ ΑΓΓΙΖΕΙ ΤΗ ΒΑΣΗ. Εδώ φτάνουν μόνο οι τιμές που επιβεβαίωσε ο
// χρήστης. Το ΑΦΜ της πράξης δεν περνά καν από αυτό το αρχείο.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import * as properties from '@/lib/data/properties';
import * as documents from '@/lib/data/documents';
import * as settings from '@/lib/data/settings';
import * as billing from '@/lib/data/billing';
import * as expenses from '@/lib/data/expenses';
import * as tenants from '@/lib/data/tenants';
import * as bills from '@/lib/data/bills';
import { ownerOnNewProperties } from '@/lib/data/owners';
import { read } from '@/lib/data/read';
import { ENFIA_TITLE, archiveCategoryFor } from '@/lib/billing/documents';
import { syncOwnerTaxDeadlines } from '@/lib/calendar/taxSync';
import { sameTaxpayer, taxpayerScope } from '@/lib/facts/taxpayer';
import { PAY_UNDO_HOURS } from '@/lib/reminders/payLink';
import { atakDigits, isAtak } from '@/lib/property/atak';
import { grDate } from '@/lib/core/format';
import { athensToday, athensTime } from '@/lib/core/time';
import { fillOnlyEmpty, type KnownProperty } from './match';
import { planStatement, type ImportedTenant, type Replaced, type SettingsTotal } from './statement';
import { writeStatus, type PropertyStatus } from '@/lib/property/status';
import type { PropertyType } from '@/lib/property/types';
import { isOwnKeyTaken, type DbError } from '@/lib/supabase/writeResult';

const TABLE = 'myaade_imports';

/** Πόσες εισαγωγές χωρούν σε 24 ώρες. Το ίδιο νούμερο φυλάει η βάση (20261030150000). */
export const MYAADE_DAILY_IMPORTS = 10;
/** Πόσες ώρες ισχύει η αναίρεση: όσο και στο «Πλήρωσα». */
export const IMPORT_UNDO_HOURS = PAY_UNDO_HOURS;

/** Μια γραμμή που επιβεβαίωσε ο χρήστης. */
export interface CommitRow {
  /** `null` = νέο ακίνητο· αλλιώς το υπάρχον, όπου συμπληρώνονται μόνο τα κενά. */
  existingId: string | null;
  name: string;
  address: string | null;
  atak: string | null;
  sqm: number | null;
  ownershipPct: number | null;
  floor: string | null;
  /** Από το Ε9 ή την πράξη του 2026. Προαιρετικά: η παλιά πράξη δεν τα δίνει. */
  postalCode?: string | null;
  yearBuilt?: number | null;
  /** Βοηθητικοί χώροι του Ε9 → `storage_sqm`. */
  storageSqm?: number | null;
  /** Ο φόρος της γραμμής της πράξης, αυτούσιος → `user_properties.enfia`. Ποτέ το σύνολο. */
  enfia?: number | null;
  /**
   * Τι κάνει το ακίνητο, όπως το διάλεξε ο χρήστης (lib/myaade/onboard.ts). Μόνο
   * στο νέο ακίνητο, με το `writeStatus`. Λείπει = η προεπιλογή της βάσης.
   */
  status?: PropertyStatus | null;
  /** Ο τύπος που διάλεξε ο χρήστης. Χωρίς αυτόν η βάση γράφει «Κατοικία», ακόμη και σε κατάστημα. */
  propType?: PropertyType | null;
}

/** Τα πεδία που η αναίρεση ξαναδειάζει στο υπάρχον ακίνητο, αν τα συμπλήρωσε η εισαγωγή. */
export const UNDOABLE_FIELDS = ['enfia', 'storage_sqm'] as const;

export interface CommitInput {
  userId: string;
  /** Από πού ήρθε: γράφεται στην καταγραφή της εισαγωγής. Λείπει = πράξη ΕΝΦΙΑ. `sheet` = φύλλο Excel (lib/sheetImport). */
  kind?: 'enfia_act' | 'e9' | 'sheet';
  year: number | null;
  total: number | null;
  foundCount: number;
  rows: readonly CommitRow[];
  known: readonly KnownProperty[];
  docDate: string;
  /** Επαγγελματικός λογαριασμός: η καρτέλα «Ιδιοκτήτης» στην οποία ανήκει η πράξη. */
  clientId?: string | null;
}

export type CommitOutcome =
  | { ok: true; batchId: string; created: string[]; /** Το ακίνητο κάθε γραμμής, με τη σειρά τους· `null` = δεν γράφτηκε. */ ids: (string | null)[]; replaced: Replaced[]; filled: number; statement: 'inserted' | 'updated' | 'same' | 'none'; failures: string[] }
  | { ok: false; reason: 'daily_limit' | 'failed' };

type Err = { message?: string | null; code?: string | null } | null;
const isPropertyLimit = (e: Err) => /PROPERTY_LIMIT/.test(e?.message ?? '');

/** Η γραμμή του ακινήτου, μόνο με ό,τι υπάρχει. Το κενό αφήνεται στην προεπιλογή της βάσης. */
export function newPropertyRow(userId: string, r: CommitRow, clientId: string | null = null): Record<string, unknown> {
  const row: Record<string, unknown> = { user_id: userId, name: r.name.trim().slice(0, 120) };
  // Ο ιδιοκτήτης της πράξης: έτσι το σύνολο πηγαίνει στον σωστό φορολογούμενο (taxpayerOf).
  if (clientId) row.client_id = clientId;
  if (r.address?.trim()) row.address = r.address.trim();
  if (isAtak(r.atak)) row.atak = atakDigits(r.atak);
  if (r.sqm && r.sqm > 0) row.sqm = r.sqm;
  if (r.ownershipPct && r.ownershipPct > 0 && r.ownershipPct <= 100) row.ownership = r.ownershipPct;
  if (r.floor?.trim()) row.floor = r.floor.trim();
  if (r.postalCode && /^\d{5}$/.test(r.postalCode)) row.postal_code = r.postalCode;
  if (r.yearBuilt && Number.isInteger(r.yearBuilt) && r.yearBuilt >= 1800 && r.yearBuilt <= 2100) row.year_built = r.yearBuilt;
  if (r.storageSqm && r.storageSqm > 0) row.storage_sqm = r.storageSqm;
  if (r.enfia && r.enfia > 0) row.enfia = r.enfia;
  if (r.propType) row.prop_type = r.propType;
  // ΟΧΙ ΣΙΩΠΗΛΑ «ΚΕΝΟ»: η επιλογή του χρήστη με τις δύο στήλες μαζί.
  if (r.status) Object.assign(row, writeStatus(r.status));
  return row;
}

/** Η γραμμή «ΕΝΦΙΑ YYYY» του Αρχείου, όπως τη γράφει και η σάρωση, χωρίς αρχείο. */
export function statementDocRow(year: number, total: number, docDate: string): Record<string, unknown> {
  return {
    kind: 'document',
    category: archiveCategoryFor({ doc_type: 'tax', subtype: 'enfia' } as Parameters<typeof archiveCategoryFor>[0]),
    title: `${ENFIA_TITLE} ${year}`,
    amount: total,
    statement_total: true,
    doc_date: docDate,
    // ΤΟ PDF ΔΕΝ ΑΠΟΘΗΚΕΥΕΤΑΙ: η γραμμή κρατά μόνο το σύνολο. Το Αρχείο τη
    // δείχνει χωρίς «Άνοιγμα», όπως κάθε στοιχείο χωρίς αρχείο.
    file_path: '',
    notes: 'Από την εισαγωγή myAADE',
  };
}

/** Τα ακίνητα του ίδιου φορολογούμενου με το `target` (ο κανόνας του enfiaTotals.ts). */
async function taxpayerProperties(db: SupabaseClient, userId: string, target: string): Promise<{ ids: string[]; error: Err }> {
  const [list, prof] = await Promise.all([
    properties.listWithError<{ id: string; client_id: string | null }>(db, userId, { columns: 'id,client_id' }),
    billing.profileOutcome<{ profile_type: string | null }>(db, userId, 'profile_type'),
  ]);
  if (list.error) return { ids: [], error: list.error };
  if (prof.error) return { ids: [], error: prof.error };
  let owners: Set<string> | null = null;
  if (prof.data?.profile_type === 'professional') {
    const res = await read<{ id: string }>(db.from('clients').select('id').eq('user_id', userId).eq('type', 'owner'));
    if (res.error) return { ids: [], error: res.error };
    owners = new Set(res.rows.map(r => r.id));
  }
  const scope = taxpayerScope(prof.data?.profile_type ?? null, owners);
  return { ids: sameTaxpayer(list.rows, target, scope).map(p => p.id), error: null };
}

async function writeStatement(
  db: SupabaseClient, userId: string, year: number, total: number, target: string, docDate: string,
): Promise<{ result: 'inserted' | 'updated' | 'same'; documentId: string | null; replaced: Replaced[]; error: string | null }> {
  const fail = (error: string) => ({ result: 'same' as const, documentId: null, replaced: [], error });
  const scope = await taxpayerProperties(db, userId, target);
  if (scope.error) return fail('Το σύνολο του ΕΝΦΙΑ δεν γράφτηκε: τα ακίνητα του φορολογούμενου δεν διαβάστηκαν.');
  const ids = scope.ids.includes(target) ? scope.ids : [...scope.ids, target];
  const [rowsRes, conf] = await Promise.all([
    documents.enfiaStatementRowsOfYear(db, ids, userId, year),
    settings.acrossPropertiesWithError<Record<string, unknown>>(db, ids, 'services', userId),
  ]);
  if (rowsRes.error || conf.error) return fail('Το σύνολο του ΕΝΦΙΑ δεν γράφτηκε: τα υπάρχοντα ποσά δεν διαβάστηκαν.');

  const sets: SettingsTotal[] = Object.entries(conf.data).map(([propertyId, data]) => ({ propertyId, data: data ?? {} }));
  const plan = planStatement(year, total, rowsRes.rows, sets, target);
  let documentId: string | null = null;
  if (plan.insertOn) {
    const ins = await documents.add(db, plan.insertOn, userId, statementDocRow(year, total, docDate));
    if (ins.error) return fail('Το σύνολο του ΕΝΦΙΑ δεν γράφτηκε στο Αρχείο.');
    documentId = ins.id;
  }
  for (const u of plan.docUpdates) {
    const res = await documents.update(db, [u.id], { amount: u.amount });
    if (res.error) return { result: 'updated', documentId, replaced: plan.replaced, error: 'Ένα παλιό σύνολο ΕΝΦΙΑ του ίδιου έτους δεν αντικαταστάθηκε.' };
  }
  for (const s of plan.settingsUpdates) {
    const res = await settings.put(db, s.propertyId, userId, 'services', s.data);
    if (res.error) return { result: 'updated', documentId, replaced: plan.replaced, error: 'Το «Σύνολο εκκαθαριστικού» του Υπολογισμού ΕΝΦΙΑ δεν ενημερώθηκε.' };
  }
  const result = plan.insertOn ? 'inserted' : plan.replaced.length ? 'updated' : 'same';
  return { result, documentId, replaced: plan.replaced, error: null };
}

/**
 * Οι τρέχουσες τιμές των `UNDOABLE_FIELDS` στα υπάρχοντα ακίνητα, διαβασμένες
 * τη στιγμή της καταχώρησης: η οθόνη δεν τις φορτώνει. Σφάλμα ανάγνωσης = κενός
 * χάρτης, δηλαδή «δεν ξέρουμε» και το `fillOnlyEmpty` δεν τις αγγίζει.
 */
async function undoableValues(
  db: SupabaseClient, userId: string, rows: readonly CommitRow[],
): Promise<Map<string, Pick<KnownProperty, 'enfia' | 'storage_sqm'>>> {
  const out = new Map<string, Pick<KnownProperty, 'enfia' | 'storage_sqm'>>();
  if (!rows.some(r => r.existingId && ((r.enfia ?? 0) > 0 || (r.storageSqm ?? 0) > 0))) return out;
  const res = await properties.listWithError<{ id: string; enfia: number | null; storage_sqm: number | null }>(db, userId, { columns: 'id,enfia,storage_sqm' });
  if (res.error) return out;
  for (const p of res.rows) {
    // Στήλη που δεν ήρθε (π.χ. παλιό σχήμα) μένει `undefined`: δεν αγγίζεται.
    if (p && typeof p.id === 'string') out.set(p.id, { ...('enfia' in p ? { enfia: p.enfia } : {}), ...('storage_sqm' in p ? { storage_sqm: p.storage_sqm } : {}) });
  }
  return out;
}

/**
 * ΕΝΑ ΑΚΙΝΗΤΟ ΑΠΟ ΜΙΑ ΔΙΕΥΘΥΝΣΗ (πρώτη είσοδος χωρίς Ε9, 10/12/2026). Δεν είναι
 * εισαγωγή εγγράφου, άρα δεν κρατά θέση στο `myaade_imports`: μόνο το ακίνητο με
 * την κατάσταση που διάλεξε ο χρήστης και ο συγχρονισμός των προθεσμιών, όπως
 * στο τέλος της `commitImport`.
 */
export async function commitManual(db: SupabaseClient, userId: string, row: CommitRow): Promise<{ id: string | null; limit: boolean }> {
  const res = await properties.add(db, newPropertyRow(userId, row));
  if (res.error || !res.data) return { id: null, limit: isPropertyLimit(res.error) };
  await syncOwnerTaxDeadlines(db, userId);
  return { id: res.data.id, limit: false };
}

/** Γράφει όσα επιβεβαίωσε ο χρήστης. */
export async function commitImport(db: SupabaseClient, input: CommitInput): Promise<CommitOutcome> {
  const reserved = await db.from(TABLE)
    .insert({ user_id: input.userId, kind: input.kind ?? 'enfia_act', tax_year: input.year, found_count: input.foundCount })
    .select('id').single();
  if (reserved.error) return { ok: false, reason: reserved.error.code === '54000' || /MYAADE_DAILY_LIMIT/.test(reserved.error.message ?? '') ? 'daily_limit' : 'failed' };
  const batchId = (reserved.data as { id?: string } | null)?.id;
  if (!batchId) return { ok: false, reason: 'failed' };

  const failures: string[] = [];
  const created: string[] = [];
  const ids: (string | null)[] = [];
  let filled = 0;
  let firstId: string | null = null;
  let limitHit = false;
  const filledProps: Replaced[] = [];
  const extra = await undoableValues(db, input.userId, input.rows);
  const patched = new Set<string>();
  // ΤΟ ΦΥΛΛΟ ΓΡΑΦΕΙ ΤΑ ΑΚΙΝΗΤΑ ΤΟΥ ΜΕ ΕΝΑ ΑΙΤΗΜΑ. Ένα ένα ήθελαν δεκάδες δευτερόλεπτα και όποιος
  // έκλεινε τη σελίδα έμενε με τα μισά. Τα `id` είναι δικά μας: αν η απάντηση χαθεί και
  // ξαναγραφούν ένα ένα, η βάση αναγνωρίζει όσα υπάρχουν ήδη.
  const fresh = new Map<CommitRow, string>();
  if (input.kind === 'sheet' && typeof globalThis.crypto?.randomUUID === 'function') {
    for (const r of input.rows) if (!r.existingId) fresh.set(r, crypto.randomUUID());
  }
  const together = fresh.size > 1
    && !(await properties.addMany(db, [...fresh].map(([r, id]) => ({ ...newPropertyRow(input.userId, r, input.clientId ?? null), id })))).error;
  for (const r of input.rows) {
    ids.push(r.existingId ?? null);
    if (r.existingId) {
      const known = input.known.find(k => k.id === r.existingId);
      firstId ??= r.existingId;
      if (!known) continue;
      // Δεύτερη γραμμή στο ίδιο ακίνητο: το εμποδίζει ήδη η προεπισκόπηση (deriveReview, «same»).
      if (patched.has(r.existingId)) { failures.push(`Δύο γραμμές έδειχναν στο «${known.name}»· κρατήθηκε η πρώτη.`); continue; }
      patched.add(r.existingId);
      const cur = { ...known, ...extra.get(r.existingId) };
      const patch = fillOnlyEmpty(cur, r);
      if (!Object.keys(patch).length) continue;
      const res = await properties.update(db, r.existingId, patch, input.userId);
      if (res.error) { failures.push(`Τα κενά του «${cur.name}» δεν συμπληρώθηκαν.`); continue; }
      filled++;
      for (const field of UNDOABLE_FIELDS) {
        const value = patch[field];
        if (typeof value === 'number') filledProps.push({ t: 'prop', id: r.existingId, field, value });
      }
      continue;
    }
    const own = fresh.get(r);
    if (together && own) { created.push(own); ids[ids.length - 1] = own; firstId ??= own; continue; }
    if (limitHit) { failures.push(`Το «${r.name}» δεν προστέθηκε: το πακέτο δεν χωρά άλλο ακίνητο.`); continue; }
    let res = await properties.add(db, { ...newPropertyRow(input.userId, r, input.clientId ?? null), ...(own ? { id: own } : {}) });
    if (own && isOwnKeyTaken(res.error as DbError | null)) res = { data: { id: own }, error: null };
    if (res.error || !res.data) {
      limitHit = isPropertyLimit(res.error);
      failures.push(limitHit ? `Το «${r.name}» δεν προστέθηκε: το πακέτο δεν χωρά άλλο ακίνητο.` : `Το «${r.name}» δεν προστέθηκε.`);
      continue;
    }
    created.push(res.data.id);
    ids[ids.length - 1] = res.data.id;
    firstId ??= res.data.id;
  }

  // Ο ιδιοκτήτης της πράξης και στα στοιχεία του ακινήτου: από εκεί τον διαβάζουν Ε2 και πακέτο.
  if (input.clientId && created.length && (await ownerOnNewProperties(db, input.userId, created, input.clientId)).error) failures.push('Το ΑΦΜ του ιδιοκτήτη δεν γράφτηκε στα νέα ακίνητα.');

  let statement: 'inserted' | 'updated' | 'same' | 'none' = 'none';
  let documentId: string | null = null;
  let replaced: Replaced[] = [];
  if (input.year && input.total && input.total > 0 && firstId) {
    const s = await writeStatement(db, input.userId, input.year, input.total, firstId, input.docDate);
    statement = s.result; documentId = s.documentId; replaced = s.replaced;
    if (s.error) failures.push(s.error);
  }

  const undoable = [...replaced, ...filledProps];
  const rec = await db.from(TABLE).update({ created_property_ids: created, document_id: documentId, replaced: undoable }).eq('id', batchId);
  if (rec.error) failures.push('Η εισαγωγή δεν καταγράφηκε για αναίρεση· τα στοιχεία της αποθηκεύτηκαν.');

  // Με αναμονή: η επόμενη οθόνη δείχνει ήδη τις δόσεις με τα ποσά τους.
  const sync = await syncOwnerTaxDeadlines(db, input.userId);
  if (sync.error) failures.push('Οι προθεσμίες θα ενημερωθούν στον επόμενο συγχρονισμό.');

  return { ok: true, batchId, created, ids, replaced: undoable, filled, statement, failures };
}

/** Γράφει στην καταγραφή όσα προστέθηκαν μετά τα ακίνητα (ενοικιαστές φύλλου), ώστε η αναίρεση να τα ξέρει. */
export async function recordUndoable(db: SupabaseClient, batchId: string, replaced: readonly Replaced[]): Promise<boolean> {
  const res = await db.from(TABLE).update({ replaced }).eq('id', batchId);
  return !res.error;
}

// ── Η ΑΝΑΙΡΕΣΗ ──────────────────────────────────────────────────────────────

export interface ImportBatch {
  id: string;
  created_at: string;
  undone_at: string | null;
  tax_year: number | null;
  created_property_ids: string[];
  document_id: string | null;
  replaced: Replaced[];
}

const BATCH_COLUMNS = 'id,created_at,undone_at,tax_year,created_property_ids,document_id,replaced';

/** Μέσα στο παράθυρο αναίρεσης; Καθαρή συνάρτηση· η βάση το ξαναελέγχει. */
export const canUndoImport = (createdAt: string, undoneAt: string | null, now: Date = new Date()): boolean =>
  !undoneAt && now.getTime() - new Date(createdAt).getTime() <= IMPORT_UNDO_HOURS * 3_600_000;

/** Ως πότε αναιρείται μια εισαγωγή, σε ώρα Ελλάδας: «dd/mm/yyyy HH:MM». */
export function undoUntilLabel(createdAt: string): string {
  const end = new Date(new Date(createdAt).getTime() + IMPORT_UNDO_HOURS * 3_600_000);
  return `${grDate(athensToday(end))} ${athensTime(end)}`;
}

/** Η τελευταία εισαγωγή που αναιρείται ακόμη, αν υπάρχει. */
export async function lastUndoable(db: SupabaseClient, userId: string, now: Date = new Date()): Promise<ImportBatch | null> {
  const since = new Date(now.getTime() - IMPORT_UNDO_HOURS * 3_600_000).toISOString();
  const res = await read<ImportBatch>(db.from(TABLE).select(BATCH_COLUMNS).eq('user_id', userId)
    .is('undone_at', null).gt('created_at', since).order('created_at', { ascending: false }).limit(1));
  const b = res.rows[0];
  return b && (b.created_property_ids.length || b.document_id || b.replaced.length) ? b : null;
}

/** Πόσες εισαγωγές μένουν στις τρέχουσες 24 ώρες. `null` όταν η μέτρηση απέτυχε. */
export async function importsLeft(db: SupabaseClient, userId: string, now: Date = new Date()): Promise<number | null> {
  const since = new Date(now.getTime() - 24 * 3_600_000).toISOString();
  const { count, error } = await db.from(TABLE).select('id', { count: 'exact', head: true }).eq('user_id', userId).gt('created_at', since);
  return error ? null : Math.max(0, MYAADE_DAILY_IMPORTS - (count ?? 0));
}

/** Ακίνητο που ο χρήστης έχει ήδη δουλέψει: δεν σβήνεται στην αναίρεση. */
async function touched(db: SupabaseClient, propertyId: string, ownDoc: string | null): Promise<boolean> {
  const counts = await Promise.all([
    expenses.countOfProperty(db, propertyId), tenants.countOfProperty(db, propertyId),
    bills.countOfProperty(db, propertyId), documents.countExcept(db, propertyId, ownDoc),
  ]);
  // Αμφιβολία = το ακίνητο μένει. Μια μέτρηση που απέτυχε δεν σημαίνει «άδειο».
  return counts.some(n => n === null || n > 0);
}

export type UndoOutcome =
  | { ok: true; removed: number; kept: number }
  | { ok: false; reason: 'expired' | 'failed' };

/** Αναιρεί μια εισαγωγή: σβήνει ό,τι δημιούργησε και δεν άγγιξε κανείς, επιστρέφει τα ποσά. */
export async function undoImport(
  db: SupabaseClient, userId: string, batch: ImportBatch, now: Date = new Date(),
  /** Σβήνει ενοικιαστή που έφερε η εισαγωγή. Χωρίς αυτήν ο ενοικιαστής μένει και μαζί του το ακίνητο. */
  removeTenant?: (t: ImportedTenant) => Promise<boolean>,
): Promise<UndoOutcome> {
  if (!canUndoImport(batch.created_at, batch.undone_at, now)) return { ok: false, reason: 'expired' };
  // ΠΡΩΤΑ η σήμανση: η πολιτική της βάσης κλείνει στις 24 ώρες, οπότε αν δεν
  // περάσει εδώ δεν σβήνεται τίποτα.
  const mark = await db.from(TABLE).update({ undone_at: now.toISOString() }).eq('id', batch.id).is('undone_at', null).select('id');
  if (mark.error) return { ok: false, reason: 'failed' };
  if (!(mark.data as unknown[] | null)?.length) return { ok: false, reason: 'expired' };

  // Πρώτα οι ενοικιαστές: ακίνητο με ενοικιαστή θεωρείται δουλεμένο και δεν σβήνεται.
  if (removeTenant) for (const r of batch.replaced) if (r.t === 'tenant') await removeTenant(r);

  let removed = 0, kept = 0;
  for (const id of batch.created_property_ids) {
    if (await touched(db, id, batch.document_id)) { kept++; continue; }
    const res = await properties.remove(db, id, userId);
    if (res.error) kept++; else removed++;
  }
  if (batch.document_id) await documents.remove(db, batch.document_id);
  for (const r of batch.replaced) {
    if (r.t === 'tenant') continue;
    if (r.t === 'doc') await documents.update(db, [r.id], { amount: r.amount });
    else if (r.t === 'prop') {
      // Μόνο τα γνωστά πεδία: η γραμμή διαβάζεται από τη βάση, δεν της χαρίζεται στήλη.
      if (!(UNDOABLE_FIELDS as readonly string[]).includes(r.field) || typeof r.id !== 'string' || typeof r.value !== 'number') continue;
      // Ήταν κενό πριν την εισαγωγή. Αν ο χρήστης το άλλαξε στο μεταξύ, μένει το δικό του.
      const cur = await properties.oneWithError<Record<string, unknown>>(db, r.id, r.field, userId);
      if (!cur.error && cur.row && Math.round(Number(cur.row[r.field]) * 100) === Math.round(r.value * 100)) {
        await properties.update(db, r.id, { [r.field]: null }, userId);
      }
    } else {
      const cur = await settings.sectionWithError<Record<string, unknown>>(db, r.property_id, 'services', userId);
      if (!cur.error && cur.data) await settings.put(db, r.property_id, userId, 'services', { ...cur.data, enfiaStatementTotal: r.total, enfiaStatementYear: r.year });
    }
  }
  await syncOwnerTaxDeadlines(db, userId);
  return { ok: true, removed, kept };
}
