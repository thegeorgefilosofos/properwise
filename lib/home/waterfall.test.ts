// npx tsx lib/home/waterfall.test.ts
//
// Ο καταρράκτης «Από το ενοίκιο στο καθαρό»: κάθε αφαίρεση κρέμεται από το
// τέλος της προηγούμενης, το καθαρό είναι του καλούντα και κανένα NaN.
import { waterfall } from './waterfall';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

{
  const w = waterfall(1000, [200, 300], 500);
  ok('μηδέν στην αριστερή άκρη', w.zero === 0);
  ok('σειρά βημάτων', w.steps.map(s => s.kind).join() === 'start,minus,minus,total');
  ok('έσοδα από το μηδέν ως το τέλος', w.steps[0].left === 0 && w.steps[0].width === 100 && w.steps[0].end === 100);
  ok('πρώτη αφαίρεση από τα έσοδα', near(w.steps[1].left, 80) && near(w.steps[1].width, 20) && near(w.steps[1].end, 80));
  ok('δεύτερη αφαίρεση από την πρώτη', near(w.steps[2].left, 50) && near(w.steps[2].width, 30) && near(w.steps[2].end, 50));
  ok('καθαρό από το μηδέν', w.steps[3].left === 0 && near(w.steps[3].width, 50) && w.steps[3].amount === 500);
}
ok('το καθαρό είναι του καλούντα', waterfall(1000, [200], 799.99).steps[2].amount === 799.99);
{
  const w = waterfall(100, [150], -50);
  ok('αρνητικό: το μηδέν μετακινείται', near(w.zero, 100 / 3));
  ok('αρνητικό: η αφαίρεση περνά το μηδέν', near(w.steps[1].left, 0) && near(w.steps[1].width, 100));
  ok('αρνητικό: το καθαρό αριστερά του μηδενός', near(w.steps[2].left, 0) && near(w.steps[2].width, 100 / 3));
}
{
  const w = waterfall(0, [0, Number.NaN], 0);
  ok('χωρίς ποσά, κανένα NaN', w.steps.every(s => Number.isFinite(s.left) && Number.isFinite(s.width) && Number.isFinite(s.end)));
}

console.log(`waterfall: ${pass} ✓, ${fail} ✗`);
if (fail) process.exit(1);
