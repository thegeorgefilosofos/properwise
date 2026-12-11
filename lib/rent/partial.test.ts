// npx tsx lib/rent/partial.test.ts
//
// Μερική είσπραξη ενοικίου μέσα στο παράθυρο «Είσπραξη», χωρίς παράκαμψη στους
// Ενοικιαστές. Η δόση γράφεται με ό,τι ήρθε και το οφειλόμενο μένει στη σημείωση.
import { partialRent } from './partial';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

{
  const r = partialRent(400, '250');
  ok(r.ok && r.amount === 250, 'μερική: το ποσό που ήρθε');
  ok(r.ok && r.remaining === 150, 'μερική: το υπόλοιπο');
  ok(r.ok && r.note === 'Μερική πληρωμή 250,00€ από 400,00€· υπόλοιπο 150,00€', `μερική: η σημείωση (${r.ok ? r.note : ''})`);
}
{
  const r = partialRent(400, '250,50');
  ok(r.ok && r.amount === 250.5 && r.remaining === 149.5, 'με υποδιαστολή κόμμα');
}
ok(!partialRent(400, '').ok, 'κενό: όχι');
ok(!partialRent(400, '0').ok, 'μηδέν: όχι');
ok(!partialRent(400, '400').ok, 'ίσο με τη δόση: δεν είναι μερική');
ok(!partialRent(400, '500').ok, 'πάνω από τη δόση: όχι');
ok(!partialRent(400, 'abc').ok, 'όχι αριθμός: όχι');
{
  const r = partialRent(400, '400');
  ok(!r.ok && r.reason === 'full', 'ίσο: ο λόγος λέει «ολόκληρη»');
}

console.log(`\nrent/partial.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
