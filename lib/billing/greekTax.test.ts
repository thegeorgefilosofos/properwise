// Αυστηρά τεστ για την κλίμακα φόρου ενοικίων 2026 (greekTax.ts).
// Τρέξε: npx tsx lib/billing/greekTax.test.ts
import { fp } from '@/lib/core/format';
import {
  rentalIncomeTax, marginalRate, effectiveRentalRate,
  RENTAL_TAX_BRACKETS_2026, RENTAL_TAX_BRACKETS_2025, rentalRowsForYear,
  bracketRows, BUSINESS_INCOME_ROWS_2026, BUSINESS_INCOME_BRACKETS_2026, taxRateLabel,
  selfEmployedMinNetIncome, SELF_EMPLOYED_MIN_NET_INCOME, LAST_KNOWN_MIN_INCOME_YEAR,
  climateLevyForNights, isHighSeasonMonth, shortTermNet, CLIMATE_LEVY_FROM_2025,
  DEPOSIT_INTEREST_WITHHOLDING_RATE, isMunicipalTaxExempt,
  art15Brackets, art15BracketsForAge, ART15_ZERO_RATE_CHILDREN, ART15_FARMER_ZERO_FROM,
  YOUTH_26_30_BRACKETS_2026,
} from './greekTax';

let passed = 0, failed = 0;
const fails: string[] = [];
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; if (fails.length < 60) fails.push(name); } };
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;

// ── Γνωστές, χειροκίνητα υπολογισμένες τιμές ─────────────────────────────────
const KNOWN: [number, number][] = [
  [0, 0],
  [-100, 0],
  [1000, 150],
  [12000, 1800],                       // 12000*.15
  [14000, 1800 + 2000 * 0.25],         // 2300
  [20000, 1800 + 8000 * 0.25],         // 3800
  [24000, 1800 + 12000 * 0.25],        // 4800
  [30000, 4800 + 6000 * 0.35],         // 6900
  [35000, 4800 + 11000 * 0.35],        // 8650
  [50000, 9000 + 14000 * 0.45],        // 15300
  [100000, 9000 + 64000 * 0.45],       // 37800
];
for (const [inc, exp] of KNOWN) ok(`tax(${inc})=${exp}`, near(rentalIncomeTax(inc), exp));

// ── Όρια κλιμακίων: ο μέσος συντελεστής μένει μέσα στα λογικά όρια ────────────
ok('tax(12000) avg = 15%', near(effectiveRentalRate(12000), 0.15));
ok('tax(24000) avg = 20%', near(effectiveRentalRate(24000), 4800 / 24000));
ok('effective always in [0.15,0.45] for >0', (() => {
  for (let x = 1; x <= 200000; x += 137) { const e = effectiveRentalRate(x); if (e < 0.15 - 1e-9 || e > 0.45 + 1e-9) return false; }
  return true;
})());

// ── Οριακός συντελεστής στα σημεία-κλειδιά ───────────────────────────────────
ok('marginal(5000)=15%', marginalRate(5000) === 0.15);
ok('marginal(12000)=15%', marginalRate(12000) === 0.15);      // στο ακριβές όριο ακόμη 15%
ok('marginal(12001)=25%', marginalRate(12001) === 0.25);
ok('marginal(24001)=35%', marginalRate(24001) === 0.35);
ok('marginal(35999)=35%', marginalRate(35999) === 0.35);
ok('marginal(36001)=45%', marginalRate(36001) === 0.45);
ok('marginal(999999)=45%', marginalRate(999999) === 0.45);

// ── Ιδιότητες: μονοτονία, μη-αρνητικότητα, φράγματα (χιλιάδες assertions) ─────
let prev = -1;
for (let x = 0; x <= 300000; x++) {
  const t = rentalIncomeTax(x);
  ok(`nonneg ${x}`, t >= 0);
  ok(`monotone ${x}`, t >= prev - 1e-9);
  ok(`upper ${x}`, t <= x * 0.45 + 1e-6);
  ok(`lower ${x}`, x === 0 || t >= x * 0.15 - 1e-6);
  prev = t;
}

// ── Προσθετικότητα κατά κλιμάκιο (το άθροισμα των slices ισούται με τον φόρο) ─
for (let x = 0; x <= 60000; x += 1000) {
  let manual = 0;
  for (const b of RENTAL_TAX_BRACKETS_2026) { if (x <= b.from) break; manual += (Math.min(x, b.to) - b.from) * b.rate; }
  ok(`manual==fn ${x}`, near(manual, rentalIncomeTax(x)));
}

// ── Οι γραμμές UI ΒΓΑΙΝΟΥΝ από τα κλιμάκια, δεν γράφονται δίπλα τους ────────
{
  const rows = rentalRowsForYear(2026);
  ok('rows count == brackets', rows.length === RENTAL_TAX_BRACKETS_2026.length);
  ok('rows boundaries match', rows.every((r, i) => r.from === RENTAL_TAX_BRACKETS_2026[i].from && r.to === RENTAL_TAX_BRACKETS_2026[i].to));
  ok('rows include 25% band', rows.some(r => r.rate === '25,00%' && r.from === 12000 && r.to === 24000));
  // Η ΕΤΙΚΕΤΑ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟΝ ΑΡΙΘΜΟ ΠΟΥ ΧΡΕΩΝΕΙ. Οι ετικέτες ήταν χειρόγραφες
  // («rate: '15%'») δίπλα στα κλιμάκια που κάνουν τον υπολογισμό: ένα ορθογραφικό
  // θα έδειχνε άλλο ποσοστό απο αυτό που εφαρμόζεται και ο παλιός έλεγχος
  // επιβεβαίωνε μόνο τα ΟΡΙΑ, όχι τους συντελεστές.
  ok('κάθε ετικέτα συμφωνεί με τον συντελεστή της',
    rows.every((r, i) => r.rate === taxRateLabel(RENTAL_TAX_BRACKETS_2026[i].rate)));
  // ΤΑ ΟΡΙΑ ΓΡΑΦΟΝΤΑΙ ΟΠΩΣ ΤΑ ΔΙΑΒΑΖΕΙ ΦΟΡΟΛΟΓΟΥΜΕΝΟΣ: το ίδιο ευρώ δεν
  // μπορεί να φαίνεται σε δύο γραμμές, οπότε η επόμενη ξεκινά +1.
  // Δύο δεκαδικά ΚΑΙ στα όρια, με το σύμβολο μία φορά στο τέλος: ο φύλακας
  // `guard-euro-space` κόβει κάθε ποσό που δεν πέρασε από μορφοποιητή και οι
  // παλιές χειρόγραφες συμβολοσειρές τον γλίτωναν επειδή δεν περνούσαν καθόλου.
  ok('η πρώτη γραμμή ξεκινά στο μηδέν', rows[0].range === '0,00 – 12.000,00€');
  ok('η επόμενη ξεκινά ένα ευρώ πιο πάνω', rows[1].range === '12.001,00 – 24.000,00€');
  ok('η τελευταία δεν έχει οροφή', rows[3].range === 'Πάνω από 36.000,00€');
  ok('και κανένα όριο δεν κρατά κενό πριν το σύμβολο',
    rows.every(r => !/[\u0020\u00A0]€/.test(r.range)));
}
// ── ΚΑΙ Ο ΠΙΝΑΚΑΣ ΑΚΟΛΟΥΘΕΙ ΤΟ ΕΤΟΣ ────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΘΕΡΑΠΕΥΕΤΑΙ: με επιλεγμένο το 2025 η Λογιστική έγραφε «κλίμακα
// έως 2025 (15/35/45)» και τύπωνε από κάτω τέσσερις γραμμές με το ενδιάμεσο
// 25%. Ο υπολογισμός ήταν σωστός· η εξήγησή του ψεύτικη.
{
  const old = rentalRowsForYear(2025);
  ok('το 2025 δείχνει τρία κλιμάκια', old.length === 3 && old.length === RENTAL_TAX_BRACKETS_2025.length);
  ok('το 2025 ΔΕΝ έχει το ενδιάμεσο 25%', !old.some(r => r.rate === '25,00%'));
  ok('το 2026 έχει τέσσερα', rentalRowsForYear(2026).length === 4);
  ok('χωρίς έτος ισχύει η σημερινή κλίμακα', rentalRowsForYear(null).length === 4);
  ok('παλαιότερο έτος παίρνει την παλιά', rentalRowsForYear(2024).length === 3);
}
// Η επιχειρηματική κλίμακα είχε τους συντελεστές γραμμένους ΔΕΥΤΕΡΗ φορά και
// με τρίτη μορφή («9%» αντί «9,00%»).
ok('και η επιχειρηματική κλίμακα βγαίνει από τα κλιμάκια της',
  BUSINESS_INCOME_ROWS_2026.every((r, i) =>
    r.rate === taxRateLabel(BUSINESS_INCOME_BRACKETS_2026[i].rate)
    && r.from === BUSINESS_INCOME_BRACKETS_2026[i].from));
ok('κάθε ποσοστό περνά από τον έναν μορφοποιητή',
  BUSINESS_INCOME_ROWS_2026.every(r => /^\d{1,2},\d{2}%$/.test(r.rate)));
ok('ο κατασκευαστής δεν εφευρίσκει γραμμές', bracketRows([]).length === 0);
ok('η ετικέτα περνά από τον έναν μορφοποιητή', taxRateLabel(0.15) === fp(15));
ok('δεκαδικό ποσοστό παίρνει κόμμα', taxRateLabel(0.155) === '15,50%');

// ── Το τεκμαρτό ελάχιστο ακολουθεί το ΕΤΟΣ, όχι μια σταθερά ────────────────
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΘΕΡΑΠΕΥΕΤΑΙ: το ποσό ζούσε ως σταθερά ονομασμένη `_2026` ενώ
// το σχόλιό της έγραφε ότι αφορά εισοδήματα 2025 και η Λογιστική την
// περνούσε στον υπολογισμό ό,τι έτος κι αν είχε διαλέξει ο χρήστης. Στη χρήση
// 2024 αυτό είναι 700€ φανταστικό εισόδημα, με φόρο πάνω του.
ok('η χρήση 2024 παίρνει το ποσό του 2024', selfEmployedMinNetIncome(2024).amount === 11620);
ok('η χρήση 2025 παίρνει το ποσό του 2025', selfEmployedMinNetIncome(2025).amount === 12320);
ok('τα δύο ποσά όντως διαφέρουν', SELF_EMPLOYED_MIN_NET_INCOME[2024] !== SELF_EMPLOYED_MIN_NET_INCOME[2025]);
// ΓΙΑ ΕΤΟΣ ΠΟΥ ΔΕΝ ΞΕΡΟΥΜΕ ΔΕΝ ΕΦΕΥΡΙΣΚΟΥΜΕ ΠΟΣΟ: ισχύει το τελευταίο γνωστό,
// ΚΑΙ λέγεται από ποια χρονιά ήρθε, ώστε η οθόνη να μην το περάσει για βεβαιότητα.
{
  const future = selfEmployedMinNetIncome(2030);
  ok('άγνωστο έτος κρατά το τελευταίο γνωστό ποσό', future.amount === SELF_EMPLOYED_MIN_NET_INCOME[LAST_KNOWN_MIN_INCOME_YEAR]);
  ok('και ομολογεί από ποια χρονιά ήρθε', future.sourceYear === LAST_KNOWN_MIN_INCOME_YEAR && future.sourceYear !== 2030);
  ok('γνωστό έτος δεν χρειάζεται ομολογία', selfEmployedMinNetIncome(2025).sourceYear === 2025);
}
ok('χωρίς έτος ισχύει το τελευταίο γνωστό',
  selfEmployedMinNetIncome(null).sourceYear === LAST_KNOWN_MIN_INCOME_YEAR
  && selfEmployedMinNetIncome(undefined).amount === SELF_EMPLOYED_MIN_NET_INCOME[LAST_KNOWN_MIN_INCOME_YEAR]);
// Ετος πριν από κάθε τεκμηριωμένο: το παλαιότερο που ξέρουμε, όχι σφάλμα ούτε μηδέν.
ok('έτος πριν από τα τεκμηριωμένα παίρνει το παλαιότερο', selfEmployedMinNetIncome(2020).amount === 11620);

// ── Τέλος ανθεκτικότητας (ΤΑΚΚ) βραχυχρόνιας ─────────────────────────────────
ok('high season Απρ–Οκτ', [3,4,5,6,7,8,9].every(isHighSeasonMonth) && ![0,1,2,10,11].some(isHighSeasonMonth));
// 10 νύχτες Ιανουάριο (χαμηλή) = 20€· 10 νύχτες Ιούλιο (υψηλή) = 80€
ok('levy low month', climateLevyForNights([10,0,0,0,0,0,0,0,0,0,0,0]) === 20);
ok('levy high month', climateLevyForNights([0,0,0,0,0,0,10,0,0,0,0,0]) === 80);
ok('levy empty', climateLevyForNights(Array(12).fill(0)) === 0);
ok('levy rates', CLIMATE_LEVY_FROM_2025.small.high === 8 && CLIMATE_LEVY_FROM_2025.small.low === 2);
// καθαρά έσοδα: 100 νύχτες Ιούλιο × 100€ = 10.000 μεικτά· 15% προμήθεια=1.500·
// διαμονές=100/4=25 × 50 καθαρισμός=1.250· ΤΑΚΚ=100×8=800· καθαρά=10.000-1.500-1.250-800=6.450
{
  const nights = [0,0,0,0,0,0,100,0,0,0,0,0];
  const r = shortTermNet({ nightsByMonth: nights, nightlyRate: 100, platformFeePct: 15, cleaningPerStay: 50, avgNightsPerStay: 4 });
  ok('st gross', r.grossRevenue === 10000);
  ok('st platform', r.platformFees === 1500);
  ok('st cleaning', r.cleaningTotal === 1250);
  ok('st levy', r.levy === 800);
  ok('st net', r.net === 6450);
  ok('st stays', r.stays === 25);
}
// αντοχή σε μηδενικά/άκυρα
{
  const r = shortTermNet({ nightsByMonth: Array(12).fill(0), nightlyRate: 0, platformFeePct: 0, cleaningPerStay: 0, avgNightsPerStay: 0 });
  ok('st zero net', r.net === 0 && r.stays === 0 && r.levy === 0);
}

// ── ΤΟΚΟΙ ΚΑΤΑΘΕΣΕΩΝ: 15% ΣΤΗΝ ΠΗΓΗ ────────────────────────────────────────
// ΚΦΕ άρθρο 64 παρ. 1 περ. β΄ (άρθρο 25 ν.5193/2025): 15% στους τόκους· το 5%
// αφορά μόνο εισηγμένα εταιρικά ομόλογα, όχι καταθέσεις.
{
  ok('παρακράτηση στους τόκους καταθέσεων 15%', DEPOSIT_INTEREST_WITHHOLDING_RATE === 0.15);
  ok('2% μεικτό γίνεται 1,70% καθαρό', fp(0.02 * (1 - DEPOSIT_INTEREST_WITHHOLDING_RATE) * 100) === '1,70%');
}

// ── ΕΞΑΙΡΕΣΗ ΤΕΛΟΥΣ ΠΑΡΕΠΙΔΗΜΟΥΝΤΩΝ: ΤΟ ΟΡΙΟ ΕΧΕΙ ΟΝΟΜΑ ────────────────────
// Το όριο έγινε σταθερά για να το μοιραστεί η ειδοποίηση έναρξης· η συμπεριφορά
// μένει ίδια. Ως τώρα την κάλυπτε μόνο έμμεσα το shortTermTax.test.ts.
{
  ok('φυσικό πρόσωπο με 2 βραχυχρόνια: εξαίρεση', isMunicipalTaxExempt({ propertyCount: 2 }) === true);
  ok('φυσικό πρόσωπο με 3 βραχυχρόνια: χωρίς εξαίρεση', isMunicipalTaxExempt({ propertyCount: 3 }) === false);
  ok('νομικό πρόσωπο με 1: χωρίς εξαίρεση', isMunicipalTaxExempt({ propertyCount: 1, individual: false }) === false);
}


// ── ΑΡΘΡΟ 15 ΚΦΕ: ΤΕΚΝΑ ΚΑΙ ΑΓΡΟΤΕΣ (άρθρο 4 ν. 5355/2026) ─────────────────
// Παραδείγματα υπολογισμένα με το χέρι από το κείμενο του ΦΕΚ Α΄ 188/13.11.2026
// (σελ. 8899) και, για το 2026, του ΦΕΚ Α΄ 198/11.11.2025 (άρθρο 3 ν. 5246/2025).
// Βάση: φορολογητέο 30.000€ επιχειρηματικής δραστηριότητας.
//   χωρίς τέκνα:     10.000×9% + 10.000×20% + 10.000×26% = 900 + 2.000 + 2.600 = 5.500
{
  const T = (p: Parameters<typeof art15Brackets>[0]) => rentalIncomeTax(30000, art15Brackets(p));
  ok('art15: χωρίς τέκνα 30.000 → 5.500', near(T({ taxYear: 2027 }), 5500));
  // βα) 18% στο 2ο, δα) 24% στο 3ο: 900 + 1.800 + 2.400 = 5.100
  ok('art15: 1 τέκνο → 5.100', near(T({ taxYear: 2027, dependentChildren: 1 }), 5100));
  // ββ) 16%, δβ) 22%: 900 + 1.600 + 2.200 = 4.700
  ok('art15: 2 τέκνα → 4.700', near(T({ taxYear: 2027, dependentChildren: 2 }), 4700));
  // 2027: γ) «με τρία (3) ή περισσότερα» → 0 στα δύο πρώτα· δγ) 20%: 0 + 0 + 2.000
  ok('art15 2027: 3 τέκνα → 2.000', near(T({ taxYear: 2027, dependentChildren: 3 }), 2000));
  // 2026: βγ) 9% στο 2ο (ν. 5246/2025), 1ο μένει 9%· δγ) 20%: 900 + 900 + 2.000
  ok('art15 2026: 3 τέκνα → 3.800', near(T({ taxYear: 2026, dependentChildren: 3 }), 3800));
  // 2026: γ) «με τέσσερα (4) ή περισσότερα» → 0· δδ) 18%: 0 + 0 + 1.800
  ok('art15 2026: 4 τέκνα → 1.800', near(T({ taxYear: 2026, dependentChildren: 4 }), 1800));
  ok('art15 2027: 4 τέκνα → 1.800', near(T({ taxYear: 2027, dependentChildren: 4 }), 1800));
  // δε) −2 μονάδες ανά τέκνο πάνω από 4: 5 τέκνα → 16%: 1.600
  ok('art15: 5 τέκνα → 1.600', near(T({ taxYear: 2027, dependentChildren: 5 }), 1600));
  // Χωρίς έτος: οι κανόνες του 2026, όπως το advanceTaxRate.
  ok('art15 χωρίς έτος: 3 τέκνα = 2026', near(T({ dependentChildren: 3 }), 3800));
  ok('όριο μηδενικού: 4 ως το 2026, 3 από το 2027',
    ART15_ZERO_RATE_CHILDREN.until2026 === 4 && ART15_ZERO_RATE_CHILDREN.from.taxYear === 2027 && ART15_ZERO_RATE_CHILDREN.from.children === 3);

  // στ) κέρδη ατομικής αγροτικής επιχείρησης κατ' επάγγελμα αγρότη: 0 στα δύο
  // πρώτα, από το φορολογικό έτος 2026 (άρθρο 53 παρ. 3): 0 + 0 + 2.600
  ok('art15 2026: αγροτικά κέρδη → 2.600', near(T({ taxYear: 2026, farmerAgriculturalProfit: true }), 2600));
  ok('art15 2027: αγροτικά κέρδη → 2.600', near(T({ taxYear: 2027, farmerAgriculturalProfit: true }), 2600));
  ok('αγρότες από το 2026', ART15_FARMER_ZERO_FROM === 2026);
  // Πριν από το 2026 δεν ισχύει τίποτα από τα δύο: ίδια κλίμακα με σήμερα.
  ok('art15 2025: αγρότης → καμία αλλαγή', near(T({ taxYear: 2025, farmerAgriculturalProfit: true }), 5500));
  ok('art15 2025: 3 τέκνα → καμία αλλαγή', near(T({ taxYear: 2025, dependentChildren: 3 }), 5500));

  // ε) νέοι 26-30: 9% στα δύο πρώτα, «εκτός εάν εφαρμόζονται η περ. γ) ή η περ. στ)
  // οπότε … μηδέν». 28 ετών με 1 τέκνο: 900 + 900 + 2.400 (δα) = 4.200
  ok('art15: 28 ετών, 1 τέκνο → 4.200', near(T({ taxYear: 2027, age: 28, dependentChildren: 1 }), 4200));
  // 28 ετών με 3 τέκνα: 2027 μηδέν (γ) → 0 + 0 + 2.000· 2026 9% (εβ) → 900 + 900 + 2.000
  ok('art15 2027: 28 ετών, 3 τέκνα → 2.000', near(T({ taxYear: 2027, age: 28, dependentChildren: 3 }), 2000));
  ok('art15 2026: 28 ετών, 3 τέκνα → 3.800', near(T({ taxYear: 2026, age: 28, dependentChildren: 3 }), 3800));
  // 28 ετών αγρότης, αγροτικά κέρδη: στ) → 0 + 0 + 2.600
  ok('art15: 28 ετών αγρότης → 2.600', near(T({ taxYear: 2026, age: 28, farmerAgriculturalProfit: true }), 2600));
  // Νέος επαγγελματίας (1ο κλιμάκιο 4,5%) με 3 τέκνα το 2027: 0 + 0 + 2.000
  ok('art15 2027: πρώτη τριετία, 3 τέκνα → 2.000', near(T({ taxYear: 2027, firstThreeYears: true, dependentChildren: 3 }), 2000));

  // Χωρίς τέκνα και χωρίς αγροτικά κέρδη: ακριβώς οι κλίμακες που υπήρχαν.
  ok('art15 χωρίς τέκνα = art15BracketsForAge', art15Brackets({ age: 28 }) === YOUTH_26_30_BRACKETS_2026
    && art15Brackets({}) === art15BracketsForAge());
  ok('art15: 0 τέκνα = καμία αλλαγή', art15Brackets({ dependentChildren: 0, taxYear: 2027 }) === art15BracketsForAge());
  ok('art15: τα όρια των κλιμακίων δεν αλλάζουν', art15Brackets({ taxYear: 2027, dependentChildren: 3 })
    .every((b, i) => b.from === BUSINESS_INCOME_BRACKETS_2026[i].from && b.to === BUSINESS_INCOME_BRACKETS_2026[i].to));
  ok('art15: από 40.000 και πάνω ίδιοι συντελεστές', art15Brackets({ taxYear: 2027, dependentChildren: 6 })
    .slice(3).every((b, i) => b.rate === BUSINESS_INCOME_BRACKETS_2026[i + 3].rate));
}

// ── report ───────────────────────────────────────────────────────────────────
console.log(`\ngreekTax.ts — ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`);
if (failed) { console.log('FAILED:\n' + fails.map(f => '  ✗ ' + f).join('\n')); process.exit(1); }
console.log('όλα πέρασαν');
