// npx tsx lib/myaade/paper.test.ts
// Το ακίνητο από λογαριασμό ή μισθωτήριο. ΜΟΝΟ ΣΥΝΘΕΤΙΚΑ ΣΤΟΙΧΕΙΑ.
import { parsePaperReply, addressDraft } from './paper';
import { onboardRows } from './onboard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d?: unknown) => { if (c) pass++; else { fail++; console.error('✗ ' + n, d ?? ''); } };
const place = { street: 'Παραδείγματος', no: 12, area: 'Αθήνα', tk: '100 00', sqm: '84,5', floor: 2, atak: '99900000011' };
const read = (o: unknown) => parsePaperReply(o, 2027);

const b = read({ doc: 'bill', place });
ok('λογαριασμός: διεύθυνση, Τ.Κ., τ.μ.', b.status === 'paper' && b.paper.kind === 'bill' && b.paper.address === 'Παραδείγματος 12, Αθήνα' && b.paper.postcode === '10000' && b.paper.sqm === 84.5, b);
ok('χωρίς οδό δεν μαντεύεται ακίνητο', read({ doc: 'bill', place: { area: 'Αθήνα', sqm: 80 } }).status === 'unrecognized');
ok('χωρίς place: άρνηση', read({ doc: 'lease' }).status === 'unrecognized' && read(null).status === 'unrecognized');
for (const sqm of [0, 3, 250000, 'abc', '', null, -80]) {
  const r = read({ doc: 'bill', place: { ...place, sqm } });
  ok(`τ.μ. «${sqm}» εκτός ορίων: κενό`, r.status === 'paper' && r.paper.sqm === null, r);
}
const odd = read({ doc: 'bill', place: { ...place, tk: '123', atak: '12', floor: 'Α’', name: 'Κάποιος', afm: '000000000' } });
ok('άκυρα πεδία κενά, τίποτα παραπάνω δεν περνά', odd.status === 'paper' && odd.paper.postcode === null && odd.paper.atak === null && odd.paper.floor === null
  && Object.keys(odd.paper).sort().join() === 'address,atak,floor,kind,postcode,sqm', odd);
const e9 = read({ doc: 'e9', year: 2026, count: 1, rows: [{ atak: '99900000011', street: 'ΠΑΡΑΔΕΙΓΜΑΤΟΣ', no: '1', sqm: 70, pct: 100 }] });
ok('φωτογραφία Ε9: ο έλεγχος του Ε9', e9.status === 'doc' && e9.doc.kind === 'e9' && e9.doc.properties.length === 1, e9);
ok('άλλο έγγραφο: άρνηση', read({ doc: 'other', other: 'Συνταγή' }).status === 'unrecognized');

if (b.status === 'paper') {
  const same = onboardRows([addressDraft(' Παραδείγματος 12, Αθήνα ', '84,5', b.paper)], { 1: 'vacant' })[0];
  ok('η γραμμή γράφει ό,τι διαβάστηκε', same.sqm === 84.5 && same.postalCode === '10000' && same.floor === '2' && same.atak === '99900000011' && same.status === 'vacant', same);
  const other = onboardRows([addressDraft('Άλλης 5, Πάτρα', '', b.paper)], { 1: 'vacant' })[0];
  ok('άλλη διεύθυνση: κανένα στοιχείο του χαρτιού', other.postalCode === null && other.floor === null && other.atak === null && other.sqm === null, other);
}
ok('ο όροφος της φόρμας γράφεται και χωρίς χαρτί', onboardRows([addressDraft('Παραδείγματος 12', '', null, '3ος')], { 1: 'vacant' })[0].floor === '3ος');
if (b.status === 'paper') ok('ο όροφος της φόρμας υπερισχύει του χαρτιού ακόμη κι όταν σβήστηκε', onboardRows([addressDraft(b.paper.address, '', b.paper, '4ος')], { 1: 'vacant' })[0].floor === '4ος'
  && onboardRows([addressDraft(b.paper.address, '', b.paper, '')], { 1: 'vacant' })[0].floor === null);
console.log(`${pass} ok, ${fail} fail`);
if (fail) process.exit(1);
