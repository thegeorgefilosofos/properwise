// npx tsx lib/rent/leasePath.test.ts
//
// Η λίστα «Από την αγγελία στο μισθωτήριο»: πότε φαίνεται και τι κλείνει κάθε βήμα.
// Οι ημερομηνίες είναι γραμμένες με το χέρι επίτηδες.
import { FRESH_DAYS, hasLeaseDoc, isFreshLease, leasePath, nextLeaseStep, LEASE_PATH_WORDS, type LeasePathInput } from './leasePath';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}

const today = '2027-01-02';
const tenant = { lease_start: '2027-01-01', deposit_amount: 1300, deposit_paid_on: '2026-12-28' };
const full: LeasePathInput = {
  today, property: { prop_type: 'apartment', pea_expiry: '2033-05-10' }, tenant, hasLeaseDoc: true, declared: true, rentPaid: true,
};
const done = (i: LeasePathInput) => leasePath(i)?.filter(s => s.done).map(s => s.key) ?? null;
const step = (i: LeasePathInput, k: string) => leasePath(i)?.find(s => s.key === k);

// ── Πότε φαίνεται ───────────────────────────────────────────────────────────
eq('όλα έγιναν: η λίστα φεύγει', leasePath(full), null);
eq('οικόπεδο: καμία λίστα', leasePath({ ...full, property: { prop_type: 'land' }, tenant: null }), null);
eq('παλιά μίσθωση: καμία λίστα', leasePath({ ...full, declared: false, tenant: { ...tenant, lease_start: '2024-09-01' } }), null);
eq('η 90ή ημέρα μετρά ακόμη', isFreshLease('2026-10-04', today), true);
eq('η 91η όχι', isFreshLease('2026-10-03', today), false);
eq('χωρίς έναρξη: νέα', isFreshLease(null, today), true);
eq('το όριο', FRESH_DAYS, 90);

// ── Χωρίς ενοικιαστή ────────────────────────────────────────────────────────
const empty: LeasePathInput = { ...full, property: { prop_type: 'apartment', pea_expiry: null }, tenant: null, hasLeaseDoc: false, declared: false, rentPaid: false };
eq('πέντε βήματα, με τη σειρά τους', leasePath(empty)?.map(s => s.key), ['pea', 'lease', 'declaration', 'deposit', 'rent']);
eq('χωρίς ενοικιαστή περιμένουν τρία', leasePath(empty)?.filter(s => s.blocked).map(s => s.key), ['declaration', 'deposit', 'rent']);
eq('πρώτα το ΠΕΑ', nextLeaseStep(leasePath(empty)!), 'pea');
eq('με ΠΕΑ σε ισχύ, μετά το μισθωτήριο', nextLeaseStep(leasePath({ ...empty, property: full.property })!), 'lease');
eq('ό,τι έμεινε από άλλον δεν κλείνει βήμα', done({ ...empty, hasLeaseDoc: true, declared: true, rentPaid: true }), []);

// ── ΠΕΑ ─────────────────────────────────────────────────────────────────────
eq('ΠΕΑ που λήγει πριν από την έναρξη', step({ ...full, property: { prop_type: 'apartment', pea_expiry: '2027-02-01' }, tenant: { ...tenant, lease_start: '2027-03-01' } }, 'pea'),
  { key: 'pea', done: false, blocked: false, date: '2027-02-01', late: true });
eq('ΠΕΑ που λήγει την ημέρα της έναρξης ισχύει', step({ ...full, declared: false, property: { prop_type: 'apartment', pea_expiry: '2027-01-01' } }, 'pea')?.done, true);

// ── Δήλωση: τέλος του επόμενου μήνα, με μετάθεση σε εργάσιμη ─────────────────
eq('έναρξη 01/01/2027: η 28/02 είναι Κυριακή', step({ ...full, declared: false }, 'declaration')?.date, '2027-03-01');
eq('η προθεσμία πέρασε', step({ ...full, declared: false, tenant: { ...tenant, lease_start: '2026-10-20' } }, 'declaration')?.late, true);

// ── Εγγύηση ─────────────────────────────────────────────────────────────────
const dep = (a: number | null, on: string | null) => step({ ...full, rentPaid: false, tenant: { ...tenant, deposit_amount: a, deposit_paid_on: on } }, 'deposit')?.done;
eq('ποσό και ημέρα', dep(1300, '2026-12-28'), true);
eq('ποσό χωρίς ημέρα', dep(1300, null), false);
eq('μηδέν: χωρίς εγγύηση', dep(0, null), true);
eq('κενό: δεν γράφτηκε', dep(null, null), false);

// ── Ποιο έγγραφο είναι το μισθωτήριο ────────────────────────────────────────
const t = { id: 't1', full_name: 'Μαρία Παπαδοπούλου', lease_start: '2027-01-01' };
const row = (r: Partial<Parameters<typeof hasLeaseDoc>[0][number]>) => [{ category: null, supplier: null, title: null, doc_date: null, ...r }];
eq('από τη σύνταξη: όνομα', hasLeaseDoc(row({ category: 'lease', supplier: 'Μαρία Παπαδοπούλου' }), t), true);
eq('από τη σάρωση: ημερομηνία έναρξης', hasLeaseDoc(row({ category: 'lease', doc_date: '2027-01-01' }), t), true);
eq('από τη φόρμα', hasLeaseDoc(row({ category: 'tenant', supplier: 'tenant:t1', title: 'Μισθωτήριο / έγγραφο · Μαρία' }), t), true);
eq('η ταυτότητα δεν είναι μισθωτήριο', hasLeaseDoc(row({ category: 'tenant', supplier: 'tenant:t1', title: 'Έγγραφο ταυτοποίησης · Μαρία' }), t), false);
eq('του προηγούμενου ενοικιαστή', hasLeaseDoc(row({ category: 'lease', supplier: 'Νίκος Νικολάου', doc_date: '2023-01-01' }), t), false);

// ── Λέξεις ──────────────────────────────────────────────────────────────────
for (const s of leasePath(empty)!) eq(`[${s.key}] έχει γραμμή`, LEASE_PATH_WORDS.note(s, '').length > 0, true);
// Μία γραμμή σε κινητό 360: ανοιχτό, εκπρόθεσμο και κλειστό, με και χωρίς ημερομηνία.
for (const s of leasePath(empty)!) for (const done of [false, true]) for (const late of [false, true]) for (const d of ['', '31/12/2027'])
  eq(`[${s.key}] χωρά σε μία γραμμή`, LEASE_PATH_WORDS.note({ ...s, done, late }, d).length <= 26, true);

console.log(fail ? `✗ ${fail} αποτυχίες` : `✓ leasePath: ${pass} έλεγχοι`);
if (fail) process.exit(1);
