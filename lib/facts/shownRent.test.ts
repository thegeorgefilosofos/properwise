// npx tsx lib/facts/shownRent.test.ts
import { annualIncomeForTax, type TaxIncomeInput } from './taxIncome';
import { monthlyRentShown, yearIncomeShown } from './shownRent';
import { readFileSync } from 'node:fs';

let n = 0, fail = 0;
const eq = (name: string, got: unknown, want: unknown) => { n++; if (got !== want) { fail++; console.error(`✗ ${name}: βγήκε ${got}, ήθελε ${want}`); } };
const rent = (m: number, amount: number) => ({ amount, paid: true, period_year: 2026, period_month: m, due_date: `2026-${String(m).padStart(2, '0')}-01`, paid_date: `2026-${String(m).padStart(2, '0')}-01` });
const base: TaxIncomeInput = { status: 'rent_long', rents: [], stays: [], year: 2026, today: '2026-12-30' };

const december = annualIncomeForTax({ ...base, leaseMonthly: 900, leases: [{ monthly: 900, start: '2026-12-01' }] });
eq('μίσθωση από 01/12: έσοδα ενός μήνα', yearIncomeShown(december, 10800), 900);
const feb = annualIncomeForTax({ ...base, rents: Array.from({ length: 11 }, (_, i) => rent(i + 2, 425.5)), leaseMonthly: 425.5, leases: [{ monthly: 425.5, start: '2026-02-01' }] });
eq('από 01/02: έντεκα μήνες', yearIncomeShown(feb, 5106), 4680.5);
eq('το μηνιαίο μένει το μίσθωμα', monthlyRentShown(feb, 425.5), 425.5);
const target = annualIncomeForTax({ ...base, targetMonthly: 600 });
eq('χωρίς μίσθωση, ο ρυθμός της οθόνης', yearIncomeShown(target, 7200), 7200);
eq('χωρίς μίσθωση, το ένα δωδέκατο', monthlyRentShown(target, null), 600);

// Οι οθόνες τα χρησιμοποιούν: το καθαρό της Επισκόπησης δεν χτίζεται πάνω στο × 12.
const src = (f: string) => readFileSync(new URL(`../../app/dashboard/components/${f}`, import.meta.url), 'utf8');
eq('Επισκόπηση: το καθαρό πάνω στα έσοδα της χρονιάς', /income: yearIncome,/.test(src('OverviewTab.tsx')), true);
eq('Σύγκριση: μηνιαίο από τη μίσθωση', /monthlyRentShown\(/.test(src('TabComparison.tsx')), true);

console.log(`shownRent: ${n - fail} ok, ${fail} λάθος`);
if (fail) process.exit(1);
