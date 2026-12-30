// npx tsx lib/accounting/journalShare.test.ts
import { readFileSync } from 'node:fs';
import { buildJournal, journalTotals } from './journal';
import { ownExpense, ownLoanPayment, ownPart } from './journalShare';

let n = 0, fail = 0;
const ok = (name: string, c: boolean) => { n++; if (!c) { fail++; console.error('✗ ' + name); } };

const lines = buildJournal({ incomes: Array.from({ length: 11 }, (_, i) => ({ date: `2026-${String(i + 2).padStart(2, '0')}-01`, amount: ownPart(425.5, 50) })), expenses: [], loanPayments: [] });
const t = journalTotals(lines);
ok('έντεκα δόσεις στο 50%: 2.340,25€, ισοσκελισμένο', t.debit === 2340.25 && t.credit === 2340.25);
ok('δαπάνη στο ποσοστό του ακινήτου', ownExpense({ amount: 124 }, 50) === 62);
ok('δαπάνη με δική της μοιρασιά', ownExpense({ amount: 100, paid_by: 'co_owner', share_percent: 30 }, 50) === 30);
ok('δαπάνη που πλήρωσε ο ενοικιαστής', ownExpense({ amount: 80, paid_by: 'tenant' }, 50) === 0);
const loan = ownLoanPayment({ amount: 700 }, 300, 50);
ok('δόση δανείου: και οι τόκοι στο μισό', loan.amount === 350 && loan.interest === 150);
ok('στο 100% τίποτα δεν αλλάζει', ownPart(425.5, 100) === 425.5 && ownPart(425.5, null) === 425.5);

// Το παράθυρο δίνει στο ημερολόγιο μόνο μερίδια.
const src = readFileSync(new URL('../../app/dashboard/components/JournalExport.tsx', import.meta.url), 'utf8');
ok('το παράθυρο διαβάζει το ποσοστό', src.includes("columns: 'id,name,ownership'"));
ok('ενοίκια, κρατήσεις, δαπάνες, δόσεις και προμήθειες στο μερίδιο', (src.match(/ownPart\(/g) ?? []).length === 3 && src.includes('ownExpense(') && src.includes('ownLoanPayment('));

console.log(`journalShare: ${n - fail} ok, ${fail} λάθος`);
if (fail) process.exit(1);
