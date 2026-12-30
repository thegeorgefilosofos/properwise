// Τρέξε: npx tsx app/dashboard/components/sheetImportSave.test.ts
import { toTable } from '@/lib/sheetImport/table';
import { readSheet } from '@/lib/sheetImport/columns';
import { buildSheetDrafts } from '@/lib/sheetImport/rows';
import { undoImport, type ImportBatch } from '@/lib/myaade/commit';
import { tenantFormOf, propertyRowOf, hasPastRent, saveSheet, undoSheetTenant } from './sheetImportSave';
import { tenantFormProblem, tenantRow } from './TabTenantTypes';
import { SHEET_EL } from './sheetImportWords';
import { MYAADE_EN } from '@/lib/i18n/en/app/myaade';
import { athensToday } from '@/lib/core/time';
import type { TenantsRow } from '@/lib/supabase/tables';

/** Έγκυρο ΑΦΜ που φτιάχνεται τη στιγμή της δοκιμής (guard-fixture-identities). */
const AFM = (() => { const b = '09000004'; return b + String((([...b].reduce((a, c, i) => a + Number(c) * 2 ** (8 - i), 0)) % 11) % 10); })();

let pass = 0, fail = 0;
const eq = (n: string, a: unknown, b: unknown) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) pass++; else { fail++; console.error(`✗ ${n}\n   πήρα ${x}\n   ήθελα ${y}`); } };

const d = buildSheetDrafts(readSheet(toTable(`Ακίνητο;Ενοικιαστής;ΑΦΜ;Ενοίκιο;Εγγύηση;Έναρξη;Λήξη;Ημέρα πληρωμής\nΟδός Παραδείγματος 42/3;Μαρία Παπαδοπούλου;${AFM};540,50;1.081;1/9/2025;31/8/2028;5`)), [], 5).drafts[0];
const form = tenantFormOf(d);
eq('η φόρμα περνά τον έλεγχο της καρτέλας «Ενοικιαστές»', tenantFormProblem(form), null);
const row = tenantRow(form, { propertyId: 'p', userId: 'u' }, null);
eq('η γραμμή του ενοικιαστή', [row.full_name, row.afm, row.monthly_rent, row.deposit_amount, row.lease_start, row.lease_end, row.rent_due_day, row.lease_category], ['Μαρία Παπαδοπούλου', AFM, 540.5, 1081, '2025-09-01', '2028-08-31', 5, 'residential']);
eq('νέο ακίνητο με ενοικιαστή: μακροχρόνια', [propertyRowOf(d, true).existingId, propertyRowOf(d, true).status], [null, 'rent_long']);
eq('χωρίς ενοικιαστή: η προεπιλογή της βάσης', propertyRowOf(d, false).status, undefined);
eq('υπάρχον ακίνητο κρατά το id του', propertyRowOf({ ...d, match: { status: 'maybe', id: 'k1' }, same: true }, false).existingId, 'k1');
eq('ερώτηση για πληρωμές μόνο όταν η μίσθωση έχει αρχίσει', [hasPastRent(d, '2025-08-31'), hasPastRent(d, '2025-09-01')], [false, true]);
eq('τα αγγλικά έχουν κάθε λεκτικό', Object.keys(SHEET_EL).filter(k => !(k in MYAADE_EN.sheet)), []);

// Η ΑΝΑΙΡΕΣΗ: ενοικιαστής με πληρωμή που έγραψε ο χρήστης δεν σβήνεται.
const calls: string[] = [];
const fakeDb = (paidRows: number) => ({
  from: () => ({ select: () => ({ eq: () => ({ eq: async () => ({ count: paidRows, error: null }) }) }) }),
  rpc: async (n: string) => { calls.push(n); return { data: null, error: { message: 'stop' } }; },
}) as unknown as Parameters<typeof undoSheetTenant>[0];
// Η ΚΑΤΑΧΩΡΗΣΗ ΟΛΟΚΛΗΡΗ, σε ψεύτικη βάση που θυμάται τις εγγραφές.
type Write = { table: string; op: string; body: unknown };
function recorder() {
  const writes: Write[] = [];
  const kept: Record<string, Record<string, unknown>[]> = {};
  const from = (table: string) => {
    let op = 'select', one = false, unpaid = false, out: unknown = [];
    const add = (rows: unknown) => (Array.isArray(rows) ? rows : [rows]).map((r, i) => ({ id: `${table}-${(kept[table]?.length ?? 0) + i + 1}`, ...(r as object) }));
    const chain: Record<string, unknown> = new Proxy({}, { get: (_t, k: string) => {
      if (k === 'then') return (ok: (v: unknown) => void) => {
        const data = op === 'select' ? (kept[table] ?? []).filter(r => !unpaid || r.paid === false) : out;
        ok({ data: one ? (data as unknown[])[0] ?? null : data, error: null, count: (data as unknown[]).length });
      };
      return (...a: unknown[]) => {
        if (k === 'insert' || k === 'upsert') { op = k; writes.push({ table, op, body: a[0] }); const rows = add(a[0]); out = rows; if (k === 'insert' || !(kept[table]?.length)) kept[table] = [...(kept[table] ?? []), ...rows]; }
        else if (k === 'update' || k === 'delete') { op = k; writes.push({ table, op, body: a[0] }); out = []; }
        else if (k === 'single' || k === 'maybeSingle') one = true;
        else if (k === 'eq' && a[0] === 'paid') unpaid = a[1] === false;
        return chain;
      };
    } });
    return chain;
  };
  return { db: { from, rpc: async () => ({ data: null, error: null }) } as unknown as Parameters<typeof saveSheet>[0], writes };
}

const main = async () => {
  const past = buildSheetDrafts(readSheet(toTable('Ακίνητο;Ενοικιαστής;Ενοίκιο;Έναρξη\nΟδός Παραδείγματος 1;Μαρία Παπαδοπούλου;500;1/1/2025\nΟδός Παραδείγματος 2;;;')), [], 5).drafts;
  for (const paidSoFar of [true, false]) {
    const { db, writes } = recorder();
    const res = await saveSheet(db, { userId: 'u', drafts: past, found: 2, known: [], occupied: new Set(), paidSoFar });
    eq(`καταχώρηση (πληρωμένα: ${paidSoFar})`, res.ok && [res.created.length, res.tenants, res.failures], [2, 1, []]);
    eq('καταγραφή ως φύλλο', (writes.find(w => w.table === 'myaade_imports')?.body as { kind: string }).kind, 'sheet');
    const rent = writes.filter(w => w.table === 'rent_payments' && w.op === 'upsert').map(w => w.body as { paid: boolean; paid_date?: string; due_date: string }[]);
    const now = athensToday(), due = rent[0].filter(r => r.due_date <= now), later = rent[0].filter(r => r.due_date > now);
    eq('μία εγγραφή δόσεων, οι μελλοντικές απλήρωτες', [rent.length, due.length > 0, later.every(r => !r.paid)], [1, true, true]);
    eq('πληρωμένες στη λήξη τους μόνο αν το είπε ο χρήστης', due.every(r => r.paid && r.paid_date === r.due_date), paidSoFar);
    const log = writes.filter(w => w.table === 'myaade_imports' && w.op === 'update').pop()?.body as { replaced: { t: string; paid: number }[] };
    eq('η αναίρεση ξέρει τον ενοικιαστή και τις πληρωμές του', [log.replaced.length, log.replaced[0].t, log.replaced[0].paid > 0], [1, 'tenant', paidSoFar]);
  }
  // ΕΝΤΕΚΑ ΑΚΙΝΗΤΑ: λίγα αιτήματα, πρόοδος που φαίνεται (ήταν 26 ως 44 δευτερόλεπτα, ένα ένα).
  const eleven = buildSheetDrafts(readSheet(toTable('Ακίνητο;Ενοικιαστής;Ενοίκιο;Έναρξη;Χρήση\n' + Array.from({ length: 11 }, (_, i) => `Διαμέρισμα ${i + 1};Ενοικιαστής ${'ΑΒΓΔΕΖΗΘΙΚΛ'[i]}Α;500;1/1/2025;Κατάστημα`).join('\n'))), [], 20).drafts;
  {
    const { db, writes } = recorder();
    const steps: number[] = [];
    const res = await saveSheet(db, { userId: 'u', drafts: eleven, found: 11, known: [], occupied: new Set(), paidSoFar: true, onProgress: d => steps.push(d) });
    eq('έντεκα ακίνητα και ενοικιαστές', res.ok && [res.created.length, res.tenants, res.failures], [11, 11, []]);
    const n = (t: string, op: string) => writes.filter(w => w.table === t && w.op === op).length;
    eq('ένα αίτημα για τα ακίνητα, τρία για ενοικιαστές και δόσεις', [n('user_properties', 'insert'), n('tenants', 'insert'), n('rent_payments', 'upsert')], [1, 3, 3]);
    eq('η πρόοδος: 0, 5, 10, 11', steps, [0, 5, 10, 11]);
    eq('ο τύπος γράφεται', (writes.find(w => w.table === 'user_properties')?.body as { prop_type: string }[]).every(r => r.prop_type === 'shop'), true);
  }
  // Η ΕΙΣΑΓΩΓΗ ΚΟΠΗΚΕ: ο ενοικιαστής υπάρχει χωρίς δόσεις. Το ίδιο φύλλο τον συμπληρώνει, δεν τον παρακάμπτει.
  {
    const known = [{ id: 'p1', name: past[0].name, address: past[0].address, atak: null }];
    const again = buildSheetDrafts(readSheet(toTable('Ακίνητο;Ενοικιαστής;Ενοίκιο;Έναρξη\nΟδός Παραδείγματος 1;Μαρία Παπαδοπούλου;500;1/1/2025')), known, 5).drafts;
    const old = { id: 't-old', property_id: 'p1', full_name: 'Μαρία Παπαδοπούλου', monthly_rent: 500, lease_start: '2025-01-01', rent_due_day: 1 } as unknown as TenantsRow;
    for (const [unfinished, want] of [[[old], [0, 1, 0, true]], [[{ ...old, full_name: 'Άλλος Άνθρωπος' }], [0, 0, 0, false]]] as const) {
      const { db, writes } = recorder();
      const res = await saveSheet(db, { userId: 'u', drafts: again, found: 1, known, occupied: new Set(['p1']), unfinished, paidSoFar: false });
      const rent = writes.filter(w => w.table === 'rent_payments').flatMap(w => w.body as { tenant_id: string }[]);
      eq('μισή εισαγωγή: δόσεις στον ίδιο ενοικιαστή, ποτέ δεύτερος', res.ok && [res.tenants, res.resumed, writes.filter(w => w.table === 'tenants').length, rent.length > 0 && rent.every(r => r.tenant_id === 't-old')], want);
    }
  }
  eq('άλλες πληρωμές από όσες έγραψε η εισαγωγή: μένει', [await undoSheetTenant(fakeDb(3), 'u')({ t: 'tenant', id: 't', property_id: 'p', paid: 2 }), calls.length], [false, 0]);
  await undoSheetTenant(fakeDb(2), 'u')({ t: 'tenant', id: 't', property_id: 'p', paid: 2 });
  eq('ίδιες πληρωμές: σβήνεται με τη delete_tenant', calls, ['delete_tenant']);
  const old: ImportBatch = { id: 'b', created_at: '2026-01-01T00:00:00Z', undone_at: null, tax_year: null, created_property_ids: [], document_id: null, replaced: [{ t: 'tenant', id: 't', property_id: 'p', paid: 0 }] };
  const touched: string[] = [];
  eq('μετά τις 24 ώρες δεν σβήνεται τίποτα', [(await undoImport(fakeDb(0), 'u', old, new Date('2026-01-03T00:00:00Z'), async t => { touched.push(t.id); return true; })).ok, touched], [false, []]);
  console.log(`sheetImportSave: ${pass} πέρασαν, ${fail} απέτυχαν`);
  if (fail) process.exit(1);
};
void main();
