// npx tsx app/logistes/sample.test.ts
//
// Το παράδειγμα της σελίδας των λογιστών περνά από τον ΙΔΙΟ κώδικα με την πύλη:
// οι γραμμές και τα σύνολα από το app/accountant/statement.ts, η ετοιμότητα και οι
// εκκρεμότητες από το lib/data/accountant.ts. Η σελίδα δεν γράφει άθροισμα με το χέρι.
import { sampleStatement, sampleClient } from './sample';
import { propertyLines, statementTotals } from '@/app/accountant/statement';
import { gapsOf, readinessOf } from '@/lib/data/accountant';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

const s = sampleStatement(2025);
const t = statementTotals(propertyLines(s.props, 2025));
ok('μία γραμμή ανά ακίνητο του παραδείγματος', s.rows.length === s.props.length && s.rows.length >= 2);
ok('το σύνολο εσόδων είναι της κατάστασης', s.totals.income === t.income);
ok('το σύνολο δαπανών είναι της κατάστασης', s.totals.expenses === t.expenses);
ok('οι γραμμές αθροίζουν στο σύνολο', Math.abs(s.rows.reduce((a, r) => a + r.income, 0) - s.totals.income) < 0.005);
ok('η χρήση ακολουθεί το όρισμα', sampleStatement(2026).rows[1].shortGross === statementTotals(propertyLines(sampleStatement(2026).props, 2026)).income - sampleStatement(2026).rows[0].income);
ok('οι εκκρεμότητες είναι του κριτή της λίστας', JSON.stringify(sampleClient.gaps) === JSON.stringify(gapsOf(sampleClient.counts)));
ok('η ετοιμότητα είναι του κριτή της λίστας', sampleClient.ready.label === readinessOf(gapsOf(sampleClient.counts)).label);
ok('το παράδειγμα έχει τουλάχιστον μία εκκρεμότητα', sampleClient.gaps.length > 0);

console.log(`logistes sample: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
