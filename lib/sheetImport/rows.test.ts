// Τρέξε: npx tsx lib/sheetImport/rows.test.ts
import { toTable } from './table';
import { readSheet, openQuestions, answer } from './columns';
import { buildSheetDrafts, countDrafts } from './rows';
import { fakeAtak } from '@/lib/myaade/fixtures';
import type { KnownProperty } from '@/lib/myaade/match';
/** Έγκυρο ΑΦΜ που φτιάχνεται τη στιγμή της δοκιμής (guard-fixture-identities). */
const AFM = (() => { const b = '09000004'; return b + String((([...b].reduce((a, c, i) => a + Number(c) * 2 ** (8 - i), 0)) % 11) % 10); })();
const ATAK = fakeAtak(7);
let pass = 0, fail = 0;
const eq = (n: string, a: unknown, b: unknown) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) pass++; else { fail++; console.error(`✗ ${n}\n   πήρα ${x}\n   ήθελα ${y}`); } };
const fields = (t: string) => readSheet(toTable(t)).columns.map(c => c.field + (c.sure ? '' : '?'));
const run = (t: string, known: KnownProperty[] = [], slots = 20) => buildSheetDrafts(readSheet(toTable(t)), known, slots);

// ── Οι στήλες ──
eq('συνηθισμένες επικεφαλίδες', fields(`Ακίνητο;Ενοικιαστής;ΑΦΜ ενοικιαστή;Κινητό;Ενοίκιο;Εγγύηση;Έναρξη μίσθωσης;Λήξη\nΑ;Μαρία Π;${AFM};6900000000;650;1300;1/9/2025;31/8/2028`),
  ['name', 'tenant', 'afm', 'phone', 'rent', 'deposit', 'start', 'end']);
eq('αγγλικές επικεφαλίδες', fields('Property\tTenant\tMonthly rent\tDeposit\tLease start\tLease end\tEmail\nA\tJohn S\t650\t650\t1/9/2025\t31/8/2028\ta@example.com'),
  ['name', 'tenant', 'rent', 'deposit', 'start', 'end', 'email']);
eq('ποσό χωρίς όνομα: ερώτηση', fields('Διεύθυνση;Ποσό\nΚυψέλης 42;650'), ['address', 'rent?']);
eq('ποσό δίπλα σε ενοίκιο: εγγύηση χωρίς ερώτηση', fields('Διεύθυνση;Ενοίκιο;Ποσό\nΚυψέλης 42;650;1300'), ['address', 'rent', 'deposit']);
eq('Επώνυμο και Όνομα', fields('Ακίνητο;Επώνυμο;Όνομα;Ενοίκιο\nΑ;Παπαδοπούλου;Μαρία;650'), ['name', 'surname', 'firstname', 'rent']);
eq('Όνομα με διευθύνσεις είναι το ακίνητο', fields('Όνομα;Ενοικιαστής;Ενοίκιο\nΚυψέλης 42;Μαρία Π;650'), ['name', 'tenant', 'rent']);
eq('Όνομα δίπλα σε διεύθυνση είναι ο ενοικιαστής', fields('Διεύθυνση;Όνομα;Ενοίκιο\nΚυψέλης 42;Μαρία Παπαδοπούλου;650'), ['address', 'tenant', 'rent']);
eq('ιδιοκτήτης, σύνολο και σχόλια δεν διαβάζονται', fields('Ακίνητο;Ιδιοκτήτης;Ενοίκιο;Σύνολο;Σχόλια\nΑ;Εγώ;650;7800;ok'), ['name', null, 'rent', null, null].map(String));
eq('χωρίς επικεφαλίδα, από τα κελιά', fields('Κυψέλης 42;Μαρία Παπαδοπούλου;6900000000;1/9/2025;31/8/2028\nΠατησίων 10;Νίκος Νικολάου;6911111111;1/1/2024;31/12/2026'), ['address', 'tenant?', 'phone', 'start', 'end']);
eq('τίτλος πάνω από τον πίνακα', readSheet(toTable('Τα ακίνητά μου\n\nΑκίνητο;Ενοίκιο;Ενοικιαστής\nΑ;650;Μ Π')).header, 2);
eq('Ονοματεπώνυμο είναι ο ενοικιαστής', fields('Ακίνητο;Ονοματεπώνυμο;Ενοίκιο\nΑ;Μαρία Παπαδοπούλου;650'), ['name', 'tenant', 'rent']);
eq('Αριθμός χωρίς οδό δεν διαβάζεται', fields('Αριθμός;Ακίνητο;Ενοίκιο\n1;Α;650'), ['null', 'name', 'rent']);
eq('οδός, αριθμός, πόλη και νομός σε μία διεύθυνση', run('Ακίνητο;Οδός;Αριθμός;Πόλη;Νομός\nΑ;Ερμού;3β;Λιβαδειά;Βοιωτία\nΒ;Ερμού 5;5;Χανιά;Χανιά').drafts.map(d => d.address), ['Ερμού 3β, Λιβαδειά, Βοιωτία', 'Ερμού 5, Χανιά']);
const q = readSheet(toTable('Διεύθυνση;Ποσό\nΚυψέλης 42;650'));
eq('η ερώτηση έχει δύο απαντήσεις', openQuestions(q).map(c => [c.title, c.options, c.sample]), [['Ποσό', ['rent', 'deposit'], '650']]);
eq('η απάντηση κλείνει την ερώτηση', openQuestions(answer(q, 1, 'deposit')).length, 0);

// Εικονικοί πελάτες 30/12/2026: η «Ονομασία» έπαιρνε τη θέση της «Οδός» και γραφόταν λάθος διεύθυνση.
eq('Ονομασία είναι το ακίνητο, Οδός η διεύθυνση', fields('Ονομασία;Οδός;Ενοίκιο\nΜαρούσι 2;Κηφισίας 100;650\nΚυψέλη 3;Πατησίων 10;700'), ['name', 'address', 'rent']);
eq('ο τίτλος νικά τη μαντεψιά, όποια στήλη κι αν είναι πρώτη', fields('Κάτι δικό μου;Οδός;Ενοίκιο\nΜαρούσι 2;Κηφισίας 100;650'), ['null', 'address', 'rent']);
eq('χωρίς τίτλο διεύθυνσης η μαντεψιά μένει', fields('Κάτι δικό μου;Ενοίκιο\nΜαρούσι 2;650'), ['address', 'rent']);

// ── Ο τύπος του ακινήτου ──
eq('η χρήση γίνεται τύπος', run('Ακίνητο;Χρήση\n' + ['Διαμέρισμα', 'κατάστημα', 'Γραφείο', 'Αποθήκη', 'Επαγγελματική αποθήκη', 'Θέση στάθμευσης', 'Μονοκατοικία', 'μεζονέτα', 'Στούντιο', 'Οικόπεδο', 'Κατοικία', 'Επαγγελματική'].map((u, i) => `Α${i};${u}`).join('\n')).drafts.map(d => d.propType),
  ['apartment', 'shop', 'office', 'storage', 'warehouse', 'parking', 'house', 'maisonette', 'studio', 'land', null, 'other']);
eq('χωρίς στήλη κρίνει η πρώτη λέξη του ονόματος', run('Ακίνητο;Ενοίκιο\nΚατάστημα Πατησίων 10;650\nΠάνω από το μαγαζί;700').drafts.map(d => d.propType), ['shop', null]);

// ── Οι γραμμές ──
const H = 'Ακίνητο;Ενοικιαστής;ΑΦΜ;Ενοίκιο;Έναρξη;Λήξη\n';
const three = run(H + `Κυψέλης 42/3;Μαρία Παπαδοπούλου;${AFM};650;1/9/2025;31/8/2028\nΚυψέλης 42/4;Νίκος Νικολάου;;700;1/1/2026;31/12/2028\nΚατάστημα Πατησίων 10;Καφέ ΟΕ;;1.200,50;1/1/2024;`);
eq('τρία ακίνητα, τρεις ενοικιαστές, τρεις μισθώσεις', countDrafts(three.drafts, new Set()), { properties: 3, existing: 0, asked: 0, tenants: 3, leases: 3 });
eq('το όνομα μένει όπως γράφτηκε', three.drafts[0].name, 'Κυψέλης 42/3');
eq('κατάστημα: επαγγελματική', three.drafts.map(d => d.commercial), [false, false, true]);
eq('ποσό με δεκαδικά', three.drafts[2].lease.rent, 1200.5);
const months = run('Ακίνητο;Μήνας;Ενοικιαστής;Ενοίκιο\nΚυψέλης 42;Ιαν;Μαρία Π;650\nΚυψέλης 42;Φεβ;Μαρία Π;650\nΚυψέλης 42;Μαρ;Μαρία Π;670\nΣύνολο;;;1970');
eq('μία γραμμή τον μήνα γίνεται ένα ακίνητο', [months.drafts.length, months.drafts[0].lines, months.drafts[0].lease.rent, months.drafts[0].rentChanged], [1, [2, 3, 4], 670, true]);
const merged = run('Ακίνητο;Ενοικιαστής;Ενοίκιο\nΚυψέλης 42;Μαρία Π;650\n;;650\nΠατησίων 10;Νίκος Ν;700');
eq('συγχωνευμένα κελιά', merged.drafts.map(d => d.lines), [[2, 3], [4]]);
const two = run('Ακίνητο;Ενοικιαστής;Ενοίκιο;Έναρξη\nΚυψέλης 42;Μαρία Π;600;1/1/2020\nΚυψέλης 42;Νίκος Ν;700;1/1/2025');
eq('δύο ενοικιαστές: ο νεότερος μένει, ο άλλος φαίνεται', [two.drafts[0].tenant?.name, two.drafts[0].lease.rent, two.drafts[0].others], ['Νίκος Ν', 700, ['Μαρία Π']]);
const bad = run(H + 'Κυψέλης 42;Μαρία Π;123456789;650 + 50;1/9/2025;1/9/2024');
eq('ό,τι δεν διαβάστηκε φαίνεται', bad.drafts[0].unread, [{ field: 'afm', raw: '123456789' }, { field: 'end', raw: '1/9/2024' }, { field: 'rent', raw: '650 + 50' }]);
eq('διεύθυνση με περιοχή', run('Διεύθυνση;Περιοχή;Ενοίκιο\nΚυψέλης 42;Αθήνα;650').drafts[0].address, 'Κυψέλης 42, Αθήνα');
eq('φύλλο χωρίς ακίνητο', run('Ενοικιαστής;Ενοίκιο\nΜαρία Π;650').noProperty, true);

// ── Όσα υπάρχουν ήδη ──
const known: KnownProperty[] = [{ id: 'k1', name: 'Κυψέλης 42/3', address: 'Κυψέλης 42/3, Αθήνα', atak: null }, { id: 'k2', name: 'Εξοχικό', address: 'Πατησίων 10', atak: ATAK }];
const st = (t: string) => run(t, known).drafts.map(d => d.match.status + ('id' in d.match ? `:${d.match.id}` : ''));
eq('ίδια γραφή υπάρχει, άλλο διαμέρισμα είναι νέο', st('Ακίνητο;Ενοίκιο\nκυψελης 42/3;650\nΚυψέλης 42/4;700'), ['exists:k1', 'new']);
eq('ίδια οδός χωρίς διαμέρισμα: ίσως', st('Ακίνητο;Ενοίκιο\nΚυψέλης 42;650'), ['maybe:k1']);
const flats: KnownProperty[] = [{ id: 'a1', name: 'Α1', address: 'Ερμού 5, Αθήνα', atak: null }, { id: 'a2', name: 'Α2', address: 'Ερμού 5, Αθήνα', atak: null }];
eq('δύο διαμερίσματα στην ίδια διεύθυνση: ίδιο όνομα και διεύθυνση υπάρχει', run('Ονομασία;Οδός\nΑ1;Ερμού 5, Αθήνα\nΑ2;Ερμού 5, Αθήνα\nΑ3;Ερμού 5, Αθήνα', flats).drafts.map(d => d.match), [{ status: 'exists', id: 'a1' }, { status: 'exists', id: 'a2' }, { status: 'maybe', id: 'a1' }]);
eq('τρίτο διαμέρισμα με άλλο όνομα δεν ενώνεται σιωπηλά με το ένα που υπάρχει', run('Ονομασία;Οδός\nΑ3;Ερμού 5, Αθήνα', [flats[0]]).drafts[0].match, { status: 'maybe', id: 'a1' });
eq('ΑΤΑΚ υπάρχει', st(`ΑΤΑΚ;Ακίνητο;Ενοίκιο\n${ATAK};Άλλο όνομα;650`), ['exists:k2']);
eq('σε ακίνητο με ενοικιαστή δεν γράφεται δεύτερος', countDrafts(run('Ακίνητο;Ενοικιαστής;Ενοίκιο\nΚυψέλης 42/3;Μαρία Π;650', known).drafts, new Set(['k1'])), { properties: 0, existing: 1, asked: 0, tenants: 0, leases: 0 });
eq('«ίσως υπάρχει» χωρίς απάντηση δεν μετρά ως γνωστό', countDrafts(run('Ακίνητο;Ενοίκιο\nΚυψέλης 42;650', known).drafts, new Set()), { properties: 0, existing: 0, asked: 1, tenants: 0, leases: 0 });
eq('το πακέτο χωρά ένα: φαίνονται όλα, επιλέγεται ένα', run('Ακίνητο;Ενοίκιο\nΑ1;1\nΒ1;2\nΓ1;3', [], 1).drafts.map(d => d.include), [true, false, false]);
const many = run('Ακίνητο;Ενοίκιο\n' + Array.from({ length: 25 }, (_, i) => `Διαμέρισμα ${i + 1};500`).join('\n'), [], Infinity);
eq('πάνω από 20: τα πρώτα 20 και το σύνολο', [many.drafts.length, many.total], [20, 25]);

console.log(`sheetImport/rows: ${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
