// npx tsx lib/guides/rebateLate.test.ts
//
// Το πλαίσιο της επιστροφής του 2026 αλλάζει μόνο του: ανοιχτό έως και 30/12/2026,
// «έκλεισε» από 31/12/2026, τίποτα μετά την πληρωμή (Α.1293/2026, ΦΕΚ Β΄ 7753/21.12.2026).
import { lateRebateText } from './rentRebate';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const at = (d: string) => lateRebateText(d);

ok('27/12: ανοιχτή, σε 3 ημέρες', at('2026-12-27')?.open === true && at('2026-12-27')!.title.includes('30/12/2026, σε 3\u00a0ημέρες'));
ok('29/12: αύριο', at('2026-12-29')!.title.endsWith('αύριο.'));
ok('30/12: ακόμη ανοιχτή, σήμερα', at('2026-12-30')?.open === true && at('2026-12-30')!.title.endsWith('σήμερα.'));
ok('31/12: έκλεισε', at('2026-12-31')?.open === false && at('2026-12-31')!.title.includes('έκλεισε στις 30/12/2026'));
ok('κλειστή: κανένα «προλαβαίνεις» ή «υποβάλλεται»', !/προλαβαίνεις|υποβάλλεται|υπόβαλ/i.test(JSON.stringify(at('2027-01-01'))));
ok('31/01/2027: λέει ακόμη την πληρωμή', at('2027-01-31')!.body.includes('31/01/2027'));
ok('01/02/2027: το πλαίσιο φεύγει', at('2027-02-01') === null);

console.log(`rebateLate: ${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
