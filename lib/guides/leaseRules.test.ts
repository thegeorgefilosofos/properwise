// npx tsx lib/guides/leaseRules.test.ts
//
// Η δήλωση πληροφοριακών στοιχείων μίσθωσης: ΠΟΛ.1162/2018 όπως τροποποιήθηκε
// με την Α.1139/2020. Η προθεσμία υπολογίζεται από το lib/tax/leaseDeclaration.ts.
import { LEASE_DECL, leaseDeadlineFor } from './leaseRules';
import { declarationDeadline } from '@/lib/tax/leaseDeclaration';
import { INFO_DECL_FINE } from './kfd';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

ok('αγροτικές εκτάσεις: εξαίρεση έως 80€ τον μήνα (ΠΟΛ.1162/2018, άρθρο 2 παρ. 1)', LEASE_DECL.agriExemptMonthly === 80);
ok('τρεις περιπτώσεις με την ίδια προθεσμία: έναρξη, τροποποίηση, λύση', LEASE_DECL.events.length === 3);
ok('η λύση είναι υποχρέωση από την Α.1139/2020', LEASE_DECL.events.find(e => e.kind === 'termination')?.mandatory === true);
ok('πρόστιμο 100€ ανά εκπρόθεσμη δήλωση πληροφοριακού χαρακτήρα (ΚΦΔ, άρθρο 53 παρ. 1)', INFO_DECL_FINE === 100);
// Ο ίδιος υπολογισμός με την εφαρμογή, όχι δεύτερος.
for (const d of ['2026-01-15', '2026-09-30', '2026-11-03', '2026-12-01']) {
  ok(`προθεσμία για ${d}: ίδια με το declarationDeadline`, leaseDeadlineFor(d) === declarationDeadline(d));
}
ok('μίσθωση Σεπτεμβρίου 2026: 31/10 είναι Σάββατο, άρα έως 02/11/2026', leaseDeadlineFor('2026-09-15') === '2026-11-02');

console.log(fail ? `✗ leaseRules: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ leaseRules: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);
