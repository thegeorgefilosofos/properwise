// npx tsx lib/facts/enfiaSplit.test.ts
// Η Νόα έγραψε «έχεις πληρώσει περίπου ....»: έπρεπε να αθροίσει μόνη της τις
// δόσεις που έληξαν. Το άθροισμα βγαίνει πια εδώ, σε λεπτά, χωρίς υπόλοιπα.
import { enfiaSplit } from './enfia';
import { enfiaInstalments } from '@/lib/tools/enfiaSchedule';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const rows = enfiaInstalments(340, 2026);
const s = enfiaSplit(rows, '2026-12-16');
ok(s.past + s.left === rows.length, 'όλες οι δόσεις μετράνε μία φορά');
ok(Math.round((s.pastSum + s.leftSum) * 100) === 34000, 'τα δύο αθροίσματα κάνουν το σύνολο, ακριβώς');
ok(rows.filter(r => r.date < '2026-12-16').length === s.past, 'έληξαν μόνο όσες έχουν ημερομηνία πριν από σήμερα');
const none = enfiaSplit(rows, '2026-01-01');
ok(none.past === 0 && none.pastSum === 0, 'πριν από την πρώτη δόση δεν έχει λήξει καμία');
ok(enfiaSplit([], '2026-12-16').leftSum === 0, 'χωρίς δόσεις, μηδέν');

console.log(`enfiaSplit: ${p} ✓ · ${f} ✗`);
if (f) process.exit(1);
