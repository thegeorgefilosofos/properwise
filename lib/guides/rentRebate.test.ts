// npx tsx lib/guides/rentRebate.test.ts
//
// Η επιστροφή ενοικίου: άρθρο 70 ν. 5217/2025, με τα όρια του άρθρου 3
// ν. 5313/2026 και το άρθρο 70Α. Οι τιμές ελέγχονται εδώ απέναντι στο κείμενο
// του ΦΕΚ, λέξη προς λέξη στο σχόλιο κάθε ελέγχου.
import {
  REBATE, REBATE_2026_LATE, REBATE_INCOME, REBATE_PROPERTY, REGIONAL_REBATE,
  rebateIncomeLimit, rebatePropertyLimit, rebateAmount, rebateEligible,
} from './rentRebate';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

// ── Οι σταθερές, όπως τις γράφει ο νόμος ─────────────────────────────────
ok('ένα δωδέκατο του ετήσιου μισθώματος (παρ. 1)', REBATE.share === 1 / 12);
ok('έως 800€ για την κύρια κατοικία (παρ. 3α)', REBATE.cap === 800);
ok('προσαύξηση 50€ ανά εξαρτώμενο τέκνο (παρ. 3α)', REBATE.capPerChild === 50);
ok('έως 800€ ανά φοιτητή (παρ. 3β)', REBATE.studentCap === 800);
ok('δήλωση μίσθωσης έως 15 Ιουλίου (παρ. 6α)', REBATE.leaseDeclBy.month === 7 && REBATE.leaseDeclBy.day === 15);
ok('καταβολή έως τέλος Νοεμβρίου (παρ. 2)', REBATE.paidByMonth === 11);
ok('αποκλεισμός τριών ετών σε αχρεώστητη καταβολή (παρ. 7)', REBATE.exclusionYears === 3);
ok('άγαμος έως 25.000€ (ν. 5313/2026, άρθρο 3)', REBATE_INCOME.single === 25000);
ok('έγγαμος έως 35.000€', REBATE_INCOME.married === 35000);
ok('+5.000€ ανά τέκνο', REBATE_INCOME.perChild === 5000);
ok('μονογονεϊκή έως 39.000€', REBATE_INCOME.singleParent === 39000);
ok('μονογονεϊκή +5.000€ ανά τέκνο πέραν του πρώτου', REBATE_INCOME.singleParentPerExtraChild === 5000);
ok('ακίνητη περιουσία έως 120.000€ για τον άγαμο', REBATE_PROPERTY.single === 120000);
ok('+20.000€ για σύζυγο και κάθε επιπλέον τέκνο', REBATE_PROPERTY.step === 20000);
ok('70Α: δύο δωδέκατα', REGIONAL_REBATE.share === 2 / 12);
ok('οι λέξεις του κλάσματος ακολουθούν τον αριθμό', REBATE.shareText === 'ένα δωδέκατο' && REGIONAL_REBATE.shareText === 'δύο δωδέκατα');
ok('70Α: συνολικό όριο 1.600€', REGIONAL_REBATE.totalCap === 1600);
ok('70Α: +100€ ανά τέκνο', REGIONAL_REBATE.totalCapPerChild === 100);

// ── Τα όρια εισοδήματος ──────────────────────────────────────────────────
ok('άγαμος χωρίς τέκνα: 25.000', rebateIncomeLimit({ status: 'single', children: 0 }) === 25000);
ok('ζευγάρι με δύο τέκνα: 35.000 + 2 × 5.000 = 45.000', rebateIncomeLimit({ status: 'married', children: 2 }) === 45000);
ok('μονογονεϊκή με ένα τέκνο: 39.000', rebateIncomeLimit({ status: 'singleParent', children: 1 }) === 39000);
ok('μονογονεϊκή με τρία τέκνα: 39.000 + 2 × 5.000 = 49.000', rebateIncomeLimit({ status: 'singleParent', children: 3 }) === 49000);

// ── Το όριο περιουσίας ───────────────────────────────────────────────────
ok('άγαμος: 120.000', rebatePropertyLimit({ status: 'single', children: 0 }) === 120000);
ok('ζευγάρι χωρίς τέκνα: 140.000', rebatePropertyLimit({ status: 'married', children: 0 }) === 140000);

// ── Το ποσό ──────────────────────────────────────────────────────────────
ok('ενοίκιο 500€ τον μήνα: επιστρέφονται 500€', rebateAmount({ annualRent: 6000, children: 0 }) === 500);
ok('ενοίκιο 1.000€ τον μήνα χωρίς τέκνα: πλαφόν 800€', rebateAmount({ annualRent: 12000, children: 0 }) === 800);
ok('ενοίκιο 1.000€ με δύο τέκνα: 900€', rebateAmount({ annualRent: 12000, children: 2 }) === 900);
ok('ενοίκιο 1.200€ με δύο τέκνα: πλαφόν 900€', rebateAmount({ annualRent: 14400, children: 2 }) === 900);
ok('κανένα αρνητικό ποσό', rebateAmount({ annualRent: -10, children: 0 }) === 0);

// ── Η επιλεξιμότητα ──────────────────────────────────────────────────────
const fam = { status: 'married', children: 2 } as const;
ok('ζευγάρι, 2 τέκνα, 38.000€, περιουσία 0: δικαιούται', rebateEligible({ ...fam, income: 38000, propertyValue: 0 }).eligible);
ok('ζευγάρι, 2 τέκνα, 46.000€: όχι λόγω εισοδήματος', !rebateEligible({ ...fam, income: 46000, propertyValue: 0 }).income);
ok('άγαμος, περιουσία 130.000€: όχι λόγω περιουσίας', !rebateEligible({ status: 'single', children: 0, income: 15000, propertyValue: 130000 }).property);
ok('στο όριο ακριβώς: δικαιούται («έως»)', rebateEligible({ status: 'single', children: 0, income: 25000, propertyValue: 120000 }).eligible);

// ── Η επιστροφή του 2026 για δηλώσεις που διορθώθηκαν αργά ─────────────────
// κοινή απόφαση Α.1293/2026 (ΦΕΚ Β΄ 7753/21.12.2026, σελ. 83890), άρθρο 1: «από 1/10/2026
// έως 30/12/2026 … καταβάλλεται έως 31/01/2027», για το φορολογικό έτος 2025.
ok('2026: παράθυρο 01/10/2026 έως 30/12/2026', REBATE_2026_LATE.from === '2026-10-01' && REBATE_2026_LATE.to === '2026-12-30');
ok('2026: πληρωμή έως 31/01/2027', REBATE_2026_LATE.paidBy === '2027-01-31');
ok('2026: ενίσχυση του 2026, δήλωση του φορολογικού έτους 2025', REBATE_2026_LATE.year === 2026 && REBATE_2026_LATE.taxYear === 2025);

console.log(fail ? `✗ rentRebate: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ rentRebate: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);
