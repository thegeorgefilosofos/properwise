// npx tsx lib/onboarding/tenantPreview.test.ts
import { startChoices, tenantPreview } from './tenantPreview';
let pass = 0, fail = 0;
const eq = (n: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.error(`✗ ${n}\n   πήρα ${JSON.stringify(a)}\n   ήθελα ${JSON.stringify(b)}`); } };
const today = '2026-12-29', p = (start: string, end = '', rent: number | null = 650) => tenantPreview({ start, end, rent, today });
eq('τρέχουσα μίσθωση: η 1η του επόμενου μήνα', p('2025-09-01', '2028-09-01'), { next: '2027-01-01', past: true });
eq('αρχίζει αργότερα: η πρώτη δόση της, τίποτα περασμένο', p('2027-02-01', '2030-02-01'), { next: '2027-02-01', past: false });
eq('αρχίζει στη μέση ενός επόμενου μήνα', p('2027-02-15'), { next: '2027-02-15', past: false });
eq('αρχίζει σήμερα: η δόση της σήμερα, καμία ερώτηση για περασμένα', p(today), { next: today, past: false });
eq('άρχισε αυτόν τον μήνα και η δόση του πέρασε: ρωτάμε', p('2026-12-01').past, true);
eq('χωρίς λήξη', p('2024-01-01'), { next: '2027-01-01', past: true });
eq('έληξε: καμία επόμενη', p('2020-01-01', '2023-01-01'), { next: null, past: true });
eq('χωρίς ποσό δεν βγαίνουν δόσεις', p('2025-09-01', '', null), { next: null, past: false });
eq('χωρίς έναρξη', p(''), { next: null, past: false });
eq('ημέρες έναρξης: αλλάζει και το έτος', startChoices(today), ['2026-12-01', '2026-12-29', '2027-01-01']);
eq('την 1η δεν γράφεται δύο φορές', startChoices('2026-05-01'), ['2026-05-01', '2026-06-01']);
console.log(`tenantPreview: ${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
