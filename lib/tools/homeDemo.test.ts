// npx tsx lib/tools/homeDemo.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΖΩΝΤΑΝΟΣ ΥΠΟΛΟΓΙΣΜΟΣ ΤΗΣ ΑΡΧΙΚΗΣ ΒΓΑΖΕΙ ΤΟΥΣ ΑΡΙΘΜΟΥΣ ΤΩΝ ΥΠΟΛΟΓΙΣΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Το hero δείχνει ΕΝΦΙΑ, φόρο ενοικίων και καθαρά πριν από την εγγραφή. Κανένα
// από τα τρία δεν επιτρέπεται να διαφέρει από τη σελίδα στην οποία οδηγεί η
// γραμμή του: ίδιες συναρτήσεις, ίδια στοιχεία, ίδιο ποσό στο λεπτό.
// ═══════════════════════════════════════════════════════════════════════════
import { homeDemo, HOME_DEMO_SPEC, homeDemoLinks } from './homeDemo';
import { enfiaInputs, enfiaPublicEstimate } from './enfiaCarry';
import { SPEC as ENFIA_SPEC } from './enfiaSpec';
import { rentTaxFigures } from './rentTax';
import { propertyYield } from './apodosi';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean, extra = '') => { if (cond) passed++; else { failed++; console.error('✗ ' + name + (extra ? ' — ' + extra : '')); } };

const YEAR = 2026;

// Τα προεπιλεγμένα είναι τα παραδείγματα των ίδιων των υπολογιστών.
ok('τ.μ. και ζώνη από το παράδειγμα του ΕΝΦΙΑ', HOME_DEMO_SPEC.tm === ENFIA_SPEC.tm && HOME_DEMO_SPEC.zoni === ENFIA_SPEC.zoni);

for (const [tm, zoni, enoikio] of [['85', '1400', '600'], ['120', '3.200', '1.250'], ['55,5', '900', '0'], ['300', '3000', '2500']]) {
  const d = homeDemo({ tm, zoni, enoikio }, YEAR);
  const e = enfiaPublicEstimate(enfiaInputs({ ...ENFIA_SPEC, tm, zoni })!)!;
  const monthly = Number(enoikio.replace(/\./g, '').replace(',', '.'));
  const r = rentTaxFigures(monthly, 12, YEAR, true);
  const y = propertyYield({ value: 0, monthlyRent: monthly, monthsRented: 12, enfia: e.annual, expenses: 0, otherRentalIncome: 0, year: YEAR, viaBank: true });
  const at = `${tm} τ.μ. × ${zoni} · ${enoikio}/μήνα`;
  ok(`ΕΝΦΙΑ ίδιος με /ypologismos-enfia (${at})`, d.enfia === e.annual, `${d.enfia} ≠ ${e.annual}`);
  ok(`φόρος ίδιος με /ypologismos-forou-enoikion (${at})`, d.tax === r.tax, `${d.tax} ≠ ${r.tax}`);
  ok(`ο ίδιος φόρος και στο /kathari-apodosi (${at})`, Math.abs(y.tax - r.tax) < 0.005, `${y.tax} ≠ ${r.tax}`);
  ok(`καθαρά ίδια με /kathari-apodosi (${at})`, d.net === y.net, `${d.net} ≠ ${y.net}`);
  ok(`καθαρά = ενοίκια − φόρος − ΕΝΦΙΑ στο λεπτό (${at})`, Math.round(d.net! * 100) === Math.round((d.gross - d.tax! - d.enfia!) * 100));
}

// Χωρίς ζώνη δεν υπάρχει ΕΝΦΙΑ· ο φόρος υπάρχει, τα καθαρά όχι (λείπει ένα σκέλος).
const noZone = homeDemo({ tm: '85', zoni: '', enoikio: '600' }, YEAR);
ok('χωρίς ζώνη: κανένας ΕΝΦΙΑ', noZone.enfia === null);
ok('χωρίς ζώνη: φόρος ενοικίων ακόμη', noZone.tax !== null && noZone.tax > 0);
ok('χωρίς ζώνη: κανένα καθαρό', noZone.net === null);
const noRent = homeDemo({ tm: '85', zoni: '1400', enoikio: '' }, YEAR);
ok('χωρίς ενοίκιο: μηδέν φόρος, καθαρά αρνητικά κατά τον ΕΝΦΙΑ', noRent.tax === 0 && noRent.net === -(noRent.enfia ?? 0));

// Οι σύνδεσμοι ανοίγουν τον ίδιο υπολογισμό με τα ίδια πεδία.
const l = homeDemoLinks({ tm: '120', zoni: '3200', enoikio: '1250' }, YEAR);
ok('σύνδεσμος ΕΝΦΙΑ με τ.μ. και ζώνη', l.enfia.startsWith('/ypologismos-enfia?') && l.enfia.includes('tm=120') && l.enfia.includes('zoni=3200'), l.enfia);
ok('σύνδεσμος φόρου με ενοίκιο και έτος', l.tax.includes('enoikio=1250') && l.tax.includes(`etos=${YEAR}`), l.tax);
ok('σύνδεσμος απόδοσης με ενοίκιο και ΕΝΦΙΑ', l.net.startsWith('/kathari-apodosi?') && l.net.includes('enoikio=1250') && /enfia=\d/.test(l.net), l.net);

// Η γραφή του πεδίου («3.200») δεν περνά στη διεύθυνση: περνά ο αριθμός.
const g = homeDemoLinks({ tm: '120', zoni: '3.200', enoikio: '1.250' }, YEAR);
ok('η διεύθυνση γράφει 3200, όχι 3.200', g.enfia.includes('zoni=3200') && g.tax.includes('enoikio=1250'), `${g.enfia} · ${g.tax}`);

console.log(`homeDemo: ${passed} πέρασαν, ${failed} απέτυχαν`);
if (failed) process.exit(1);
