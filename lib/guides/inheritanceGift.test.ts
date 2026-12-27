// npx tsx lib/guides/inheritanceGift.test.ts
//
// Φόρος κληρονομιάς, δωρεάς και γονικής παροχής: Κώδικας Φορολογίας
// Περιουσίας, ν. 5219/2025 (ΦΕΚ Α΄ 130/18.07.2025). Οι κλίμακες του άρθρου 79
// ελέγχονται απέναντι στις στήλες «Φορολογητέα περιουσία» και «Φόρος που
// αναλογεί» του ίδιου του πίνακα του ΦΕΚ (σελ. 3263).
import {
  INHERITANCE_SCALES, scaleTax, inheritanceTax, parentalGiftTax, cashGiftTax,
  PARENTAL_A, CASH_GIFT_RATES, FIRST_HOME, firstHomeExemption, INHERITANCE_DEADLINES,
  TAX_PAYMENT, DISABILITY_REDUCTION, RENUNCIATION, GIFT_DECL, NEW_SUCCESSION_LAW_FROM, SUCCESSION_ARTICLES,
} from './inheritanceGift';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const eq = (n: string, a: number, b: number) => ok(`${n} (${a} = ${b})`, Math.abs(a - b) < 0.005);

// ── Οι κλίμακες, σημείο προς σημείο με τον πίνακα του ΦΕΚ ─────────────────
eq('Α΄: 150.000 → 0', scaleTax('A', 150000), 0);
eq('Α΄: 300.000 → 1.500', scaleTax('A', 300000), 1500);
eq('Α΄: 600.000 → 16.500', scaleTax('A', 600000), 16500);
eq('Α΄: 700.000 → 16.500 + 10% × 100.000', scaleTax('A', 700000), 26500);
eq('Β΄: 30.000 → 0', scaleTax('B', 30000), 0);
eq('Β΄: 100.000 → 3.500', scaleTax('B', 100000), 3500);
eq('Β΄: 300.000 → 23.500', scaleTax('B', 300000), 23500);
eq('Γ΄: 6.000 → 0', scaleTax('C', 6000), 0);
eq('Γ΄: 72.000 → 13.200', scaleTax('C', 72000), 13200);
eq('Γ΄: 267.000 → 71.700', scaleTax('C', 267000), 71700);
eq('Γ΄: 300.000 → 71.700 + 40% × 33.000', scaleTax('C', 300000), 84900);
ok('τρεις κατηγορίες, τέσσερα κλιμάκια η καθεμία', (['A', 'B', 'C'] as const).every(c => INHERITANCE_SCALES[c].length === 4));
ok('το τελευταίο κλιμάκιο είναι ανοιχτό', (['A', 'B', 'C'] as const).every(c => INHERITANCE_SCALES[c].at(-1)!.width === Infinity));
eq('αρνητική βάση → 0', scaleTax('A', -5), 0);

// ── Κληρονομιά με αναπηρία: −10% στον φόρο (άρθρο 79 παρ. 2) ─────────────
ok('αναπηρία από 67%', DISABILITY_REDUCTION.minPct === 67 && DISABILITY_REDUCTION.cut === 0.1);
eq('Β΄ 300.000 με αναπηρία: 23.500 × 0,9', inheritanceTax({ category: 'B', taxable: 300000, disabled: true }), 21150);
eq('Β΄ 300.000 χωρίς: 23.500', inheritanceTax({ category: 'B', taxable: 300000 }), 23500);

// ── Γονική παροχή και δωρεά στην Α΄ κατηγορία (άρθρο 98 παρ. 1) ──────────
ok('αφορολόγητο 800.000 εφάπαξ, μετά 10%', PARENTAL_A.taxFree === 800000 && PARENTAL_A.rate === 0.1);
eq('γονική παροχή 250.000 → 0', parentalGiftTax({ value: 250000 }), 0);
eq('γονική παροχή 900.000 → 10.000', parentalGiftTax({ value: 900000 }), 10000);
eq('με προηγούμενη 700.000 από τον ίδιο γονέα: 200.000 τώρα → 10.000', parentalGiftTax({ value: 200000, prior: 700000 }), 10000);
eq('με προηγούμενη 900.000: 100.000 τώρα → 10.000', parentalGiftTax({ value: 100000, prior: 900000 }), 10000);

// ── Χρηματική δωρεά εκτός τραπεζικής μεταφοράς στην Α΄ και σε Β΄, Γ΄ (άρθρο 98 παρ. 2) ──
ok('10% / 20% / 40%', CASH_GIFT_RATES.A === 0.1 && CASH_GIFT_RATES.B === 0.2 && CASH_GIFT_RATES.C === 0.4);
eq('Β΄ 10.000 μετρητά → 2.000', cashGiftTax({ category: 'B', amount: 10000 }), 2000);

// ── Πρώτη κατοικία (άρθρα 76 και 96) ─────────────────────────────────────
ok('κατοικία: 200.000 άγαμος, 250.000 έγγαμος', FIRST_HOME.home.unmarried === 200000 && FIRST_HOME.home.married === 250000);
ok('κατοικία: +25.000 για καθένα από τα δύο πρώτα τέκνα, +30.000 από το τρίτο', FIRST_HOME.home.firstTwoChildren === 25000 && FIRST_HOME.home.thirdOnward === 30000);
ok('οικόπεδο: 50.000 / 100.000, +10.000 / +15.000', FIRST_HOME.plot.unmarried === 50000 && FIRST_HOME.plot.married === 100000 && FIRST_HOME.plot.firstTwoChildren === 10000 && FIRST_HOME.plot.thirdOnward === 15000);
ok('πέντε χρόνια χωρίς μεταβίβαση', FIRST_HOME.holdYears === 5);
ok('στεγαστικές ανάγκες 70 τ.μ., 90 με αναπηρία 67%', FIRST_HOME.needs.base === 70 && FIRST_HOME.needs.disabled === 90);
ok('οικισμός άνω των 3.000 κατοίκων', FIRST_HOME.settlementAbove === 3000);
eq('έγγαμος με 3 τέκνα, κατοικία: 250.000 + 25.000 + 25.000 + 30.000', firstHomeExemption({ kind: 'home', married: true, children: 3 }), 330000);
eq('άγαμος, οικόπεδο: 50.000', firstHomeExemption({ kind: 'plot', married: false, children: 0 }), 50000);

// ── Προθεσμίες και πληρωμή ───────────────────────────────────────────────
ok('δήλωση κληρονομιάς: 9 μήνες, 1 έτος αν ο θάνατος ή ο κληρονόμος στο εξωτερικό (άρθρο 85)', INHERITANCE_DEADLINES.domesticMonths === 9 && INHERITANCE_DEADLINES.abroadMonths === 12);
ok('αποποίηση: 4 μήνες, 1 έτος στο εξωτερικό (ΑΚ 1845· για θανάτους έως 15/09/2026, ΑΚ 1847)', RENUNCIATION.months === 4 && RENUNCIATION.abroadMonths === 12);
ok('νέο κληρονομικό δίκαιο για θανάτους από 16/09/2026 (άρθρο 41 ν. 5303/2026)', NEW_SUCCESSION_LAW_FROM === '2026-09-16');
ok('νέα αρίθμηση: κτήση 1844, προθεσμία 1845, δήλωση 1846, αποδοχή 1847, πάροδος 1848', Object.values(SUCCESSION_ARTICLES.current).join(',') === '1844,1845,1846,1847,1848,1892,1895');
ok('παλιά αρίθμηση: 1846 έως 1850', Object.values(SUCCESSION_ARTICLES.former).join(',') === '1846,1847,1848,1849,1850');
ok('12 διμηνιαίες δόσεις, τουλάχιστον 500€, 5% έκπτωση εφάπαξ (άρθρο 87)', TAX_PAYMENT.instalments === 12 && TAX_PAYMENT.minInstalment === 500 && TAX_PAYMENT.lumpSumDiscount === 0.05);
ok('δωρεά: το συμβόλαιο μέσα σε 3 μήνες από τη δήλωση (άρθρο 100 παρ. 6)', GIFT_DECL.contractWithinMonths === 3);

console.log(fail ? `✗ inheritanceGift: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ inheritanceGift: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);
