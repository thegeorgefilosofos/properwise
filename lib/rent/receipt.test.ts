// npx tsx lib/rent/receipt.test.ts
import { monthsSettled, receiptPart, type PeriodRow } from './receipt';
let pass = 0, fail = 0;
const eq = (n: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.error(`✗ ${n}\n   πήρα ${JSON.stringify(a)}\n   ήθελα ${JSON.stringify(b)}`); } };
const r = (month: number, amount: number, paid: boolean, part = 0): PeriodRow => ({ period_year: 2026, period_month: month, amount, paid, part });
const [oct, rest, nov] = [r(10, 400.5, true, 1), r(10, 299.5, false), r(11, 700, true)];
eq('ολόκληρη δόση: σκέτος αριθμός', receiptPart(nov, [oct, rest, nov]), { num: '2026-11', split: false, rest: 0 });
eq('μερική: λέει πόσα μένουν', receiptPart(oct, [oct, rest, nov]), { num: '2026-10/1', split: true, rest: 299.5 });
const paidRest = { ...rest, paid: true };
eq('το υπόλοιπο έχει δικό του αριθμό', receiptPart(paidRest, [oct, paidRest]), { num: '2026-10/2', split: true, rest: 0 });
eq('ο χωρισμένος μήνας είναι μία δόση', monthsSettled([oct, rest, nov, r(12, 700, false)]), { paid: 1, total: 3 });
eq('κλείνει όταν μπει και το υπόλοιπο', monthsSettled([oct, paidRest, nov]), { paid: 2, total: 2 });
eq('χωρίς δόσεις', monthsSettled([]), { paid: 0, total: 0 });
console.log(`receipt: ${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
