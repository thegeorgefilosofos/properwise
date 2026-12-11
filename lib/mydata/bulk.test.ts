// npx tsx lib/mydata/bulk.test.ts
//
// «Καταχώρηση όλων (N)» στο myDATA: μόνο ό,τι έχει γνωστό πάροχο, βέβαιη
// κατηγορία και βέβαιο ακίνητο. Ο,τι θέλει απάντηση (πληρωμή, προειδοποίηση,
// πιστωτικό) μένει για ένα ένα.
import { bulkFileable, bulkFileLabel, expiryNotice, type BulkDoc } from './bulk';
import { providerByAfm } from './providers';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const DEI = providerByAfm('090000045')!.afm;
const P1 = 'p1', P2 = 'p2';
const doc = (o: Partial<BulkDoc> = {}): BulkDoc => ({
  id: 'd1', counterpart_afm: DEI, counterpart_name: 'ΔΕΗ', category: 'electricity', is_credit: false,
  net_cents: 10000, gross_cents: 12400, review_reasons: [], fetched_at: '2026-11-02T10:00:00Z', tier: 'auto', ...o,
});
const one = [{ id: P1, name: 'Σπίτι' }];
const two = [{ id: P1, name: 'Σπίτι' }, { id: P2, name: 'Γραφείο' }];

{
  const r = bulkFileable([doc()], one, []);
  ok(r.length === 1 && r[0].slug === 'electricity' && r[0].propertyId === P1, 'γνωστός πάροχος, ένα ακίνητο: μπαίνει');
}
ok(bulkFileable([doc({ counterpart_afm: '099000061', counterpart_name: 'Ρεύμα Παράδειγμα' })], one, []).length === 0, 'άγνωστος πάροχος: όχι, ακόμη κι αν το όνομα μοιάζει');
ok(bulkFileable([doc({ category: null })], one, []).length === 0, 'πάροχος χωρίς είδος και χωρίς επιλογή του χρήστη: όχι (καμία μαντεψιά)');
ok(bulkFileable([doc({ is_credit: true })], one, []).length === 0, 'πιστωτικό: όχι');
ok(bulkFileable([doc({ review_reasons: ['unusual_amount'] })], one, []).length === 0, 'ασυνήθιστο ποσό: όχι');
ok(bulkFileable([doc({ net_cents: 60000 })], one, []).length === 0, 'θέλει απάντηση πληρωμής: όχι');
ok(bulkFileable([doc()], two, []).length === 0, 'δύο ακίνητα χωρίς ιστορικό: όχι');
ok(bulkFileable([doc()], two, [{ afm: DEI, propertyId: P2 }]).length === 0, 'δύο ακίνητα, μία μόνο καταχώρηση στο ιστορικό: όχι');
ok(bulkFileable([doc()], two, [{ afm: DEI, propertyId: P2 }, { afm: DEI, propertyId: P2 }]).length === 0, 'δύο καταχωρήσεις στο ιστορικό: όχι');
{
  const three = [1, 2, 3].map(() => ({ afm: DEI, propertyId: P2 }));
  const r = bulkFileable([doc()], two, three);
  ok(r.length === 1 && r[0].propertyId === P2, 'δύο ακίνητα, τρεις καταχωρήσεις του χρήστη στο ίδιο: μπαίνει εκεί');
  ok(bulkFileable([doc()], two, [...three, { afm: DEI, propertyId: P1 }]).length === 0, 'ιστορικό σε δύο ακίνητα: όχι');
}
for (const reason of ['provider_unchecked', 'new_provider', 'doc_type']) {
  ok(bulkFileable([doc({ review_reasons: [reason] })], one, []).length === 0, `λόγος ελέγχου «${reason}»: όχι`);
}
ok(bulkFileable([doc({ category: 'water' })], one, [])[0]?.slug === 'water', 'η επιλογή του χρήστη για τον πάροχο μετρά πρώτη');

ok(bulkFileLabel(0) === null && bulkFileLabel(1) === null, 'με λιγότερα από δύο: κανένα κουμπί');
ok(bulkFileLabel(3) === 'Καταχώρηση όλων (3)', 'το κουμπί λέει πόσα');

{
  const now = new Date('2026-11-30T10:00:00Z');
  const n = expiryNotice([doc({ fetched_at: '2026-09-15T10:00:00Z' }), doc({ id: 'd2', fetched_at: '2026-11-29T10:00:00Z' })], now, d => d.counterpart_name ?? '');
  ok(n !== null && n.includes('ΔΕΗ') && n.includes('124,00€'), `η ειδοποίηση λέει πάροχο και ποσό (${n})`);
  ok(n !== null && !/σου|μου|αποφασίσεις/.test(n), 'ουδέτερη φωνή');
  ok(expiryNotice([doc({ fetched_at: '2026-11-29T10:00:00Z' })], now, () => 'x') === null, 'τίποτα κοντά στη λήξη: καμία ειδοποίηση');
  const many = expiryNotice([doc({ fetched_at: '2026-09-10T10:00:00Z' }), doc({ id: 'd3', fetched_at: '2026-09-11T10:00:00Z', gross_cents: 500 })], now, d => d.counterpart_name ?? '');
  ok(many !== null && many.startsWith('2 παραστατικά'), `πολλά: πλήθος πρώτα (${many})`);
}

// Αξιολόγηση #748 (R4): το κενό review_reasons είναι και η προεπιλογή της
// στήλης. Χωρίς βαθμίδα που έβαλε ο ταξινομητής δεν υπάρχει απόδειξη ελέγχου.
ok(bulkFileable([doc({ tier: null })], one, []).length === 0, 'παλιό εκκρεμές χωρίς βαθμίδα: όχι');
ok(bulkFileable([doc({ tier: undefined })], one, []).length === 0, 'χωρίς πεδίο βαθμίδας: όχι');
ok(bulkFileable([doc({ tier: 'review' })], one, []).length === 0, 'βαθμίδα «review» χωρίς λόγο (π.χ. αναίρεση αυτόματης): όχι');
ok(bulkFileable([doc({ tier: 'auto' })], one, []).length === 1, 'βαθμίδα «auto» από τον ταξινομητή: ναι');

console.log(`\nmydata/bulk.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
