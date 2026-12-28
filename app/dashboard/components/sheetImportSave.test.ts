// Τρέξε: npx tsx app/dashboard/components/sheetImportSave.test.ts
import { toTable } from '@/lib/sheetImport/table';
import { readSheet } from '@/lib/sheetImport/columns';
import { buildSheetDrafts } from '@/lib/sheetImport/rows';
import { undoImport, type ImportBatch } from '@/lib/myaade/commit';
import { tenantFormOf, propertyRowOf, hasPastRent, undoSheetTenant } from './sheetImportSave';
import { tenantFormProblem, tenantRow } from './TabTenantTypes';
import { SHEET_EL } from './sheetImportWords';
import { MYAADE_EN } from '@/lib/i18n/en/app/myaade';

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
const main = async () => {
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
