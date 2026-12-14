// npx tsx lib/core/csvFile.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ (10/12/2026). Η «Εισαγωγή τραπεζικής κίνησης» διάβαζε το αρχείο
// με `FileReader.readAsText` και ο Προϋπολογισμός με `file.text()`: και τα δύο
// είναι μόνο UTF-8. Τα ελληνικά e-banking κατεβάζουν συχνά Windows-1253, οπότε
// το «Ενοίκιο» γινόταν «�������» και καμία κίνηση δεν ταίριαζε με μίσθωμα.
// Η Τράπεζα δεν δεχόταν καν .xlsx, ενώ ο Προϋπολογισμός ναι.
import { readFileSync } from 'node:fs';
import { csvFileText } from './csvFile';
import { readBankCsv } from '../accounting/bankImport';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, extra = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (extra ? ` (${extra})` : '')); } };

// Το αρχείο είναι γραμμένο σε cp1253 (lib/accounting/fixtures/kiniseis-1253.csv).
const bytes = readFileSync('lib/accounting/fixtures/kiniseis-1253.csv');
ok('το αρχείο του ελέγχου ΔΕΝ είναι UTF-8', (() => { try { new TextDecoder('utf-8', { fatal: true }).decode(bytes); return false; } catch { return true; } })());

(async () => {
const text = await csvFileText(new File([bytes], 'kiniseis.csv'));
ok('Windows-1253: το «Ενοίκιο» διαβάζεται', text.includes('Ενοίκιο Νοεμβρίου'), text.slice(0, 80));

const utf8 = await csvFileText(new File([new TextEncoder().encode('Περιγραφή;Ποσό\nΕνοίκιο;450,00\n')], 'k.csv'));
ok('UTF-8 μένει ως έχει', utf8.includes('Ενοίκιο'));

// Από το αρχείο ως την κίνηση: δύο γραμμές, ποσά από τη στήλη «Ποσό».
const read = readBankCsv(text);
ok('δύο κινήσεις', read.txns.length === 2, JSON.stringify(read));
ok('η πίστωση του ενοικίου είναι 450,00', read.txns[0]?.amount === 450 && /Ενοίκιο/.test(read.txns[0]?.description ?? ''), JSON.stringify(read.txns[0]));
ok('η χρέωση της ΔΕΗ είναι −84,50', read.txns[1]?.amount === -84.5, JSON.stringify(read.txns[1]));

// Οι δύο οθόνες διαβάζουν από την ίδια πόρτα.
for (const f of ['app/dashboard/components/BankImport.tsx', 'app/dashboard/components/BudgetImport.tsx']) {
  const src = readFileSync(f, 'utf8');
  ok(`${f}: διαβάζει με csvFileText`, src.includes('csvFileText('));
  ok(`${f}: χωρίς readAsText ή file.text()`, !/readAsText\(|\.text\(\)/.test(src));
}
ok('BankImport.tsx: δέχεται .xlsx και .xls', /accept="[^"]*\.xlsx[^"]*"/.test(readFileSync('app/dashboard/components/BankImport.tsx', 'utf8'))
  && /accept="[^"]*\.xls[,"]/.test(readFileSync('app/dashboard/components/BankImport.tsx', 'utf8')));

})().catch(e => { console.error(e); process.exit(1); }).then(() => {
console.log(fail === 0 ? `✓ core/csvFile: ${pass} έλεγχοι πέρασαν` : `✗ core/csvFile: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);
});
