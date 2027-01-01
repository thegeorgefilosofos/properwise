// npx tsx lib/tools/e2Odigos.test.ts
// Ο δημόσιος οδηγός του Ε2 λέει ό,τι η μηχανή Ε2 του λογιστή, για το ίδιο ακίνητο.
import { e2Guide } from './e2Odigos';
import { E2_COLUMNS, E2_USE } from '@/lib/billing/e2';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };
const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const col = (g: ReturnType<typeof e2Guide>, no: number) => g.cells.find(c => c.no === no)?.value;

// ── Κατοικία, από τον Μάρτιο, μισή ─────────────────────────────────────────
const home = e2Guide({ year: 2025, propType: 'apartment', use: 'lease', leaseCategory: 'residential', monthly: 600, from: '2025-03-01', ownershipPct: 50, sqm: 70 });
eq(home.cells.map(c => c.no), E2_COLUMNS.map(c => c.no), 'όλες οι στήλες, με τη σειρά του εντύπου');
eq(col(home, 17), E2_USE.homeLease, 'στ. 17: μακροχρόνια μίσθωση κατοικίας');
eq(col(home, 8), '01/03/2025', 'στ. 8: από');
eq(col(home, 9), '31/12/2025', 'στ. 9: έως');
eq(col(home, 10), '10', 'στ. 10: δέκα μήνες');
eq(col(home, 11), '600', 'στ. 11: το μηνιαίο μίσθωμα');
eq(col(home, 12), '50', 'στ. 12: το ποσοστό');
eq(home.gross, 3000, 'ακαθάριστο: 600 × 10 × 50%');
eq(col(home, 13), '3000', 'στ. 13: το ακαθάριστο του μεριδίου');
eq(home.e1.lines.map(l => [l.code, l.spouseCode]), [['103', '104']], 'Ε1: κατοικία στον 103/104');

// ── Κατάστημα, όλο τον χρόνο ────────────────────────────────────────────────
const shop = e2Guide({ year: 2025, propType: 'shop', use: 'lease', leaseCategory: 'commercial', monthly: 1000 });
eq(col(shop, 17), E2_USE.businessLease, 'στ. 17: επαγγελματικός χώρος');
eq(shop.gross, 12000, 'δώδεκα μήνες');
eq(shop.e1.lines.map(l => l.code), ['105'], 'Ε1: κατάστημα στον 105');

// ── Κενό και ιδιοχρησιμοποίηση: χωρίς ποσό, χωρίς κωδικό ───────────────────
const vac = e2Guide({ year: 2025, propType: 'apartment', use: 'vacant' });
eq(col(vac, 17), E2_USE.vacant, 'κενό: «ΚΕΝΟ»');
eq([vac.gross, vac.e1.lines.length], [0, 0], 'κενό: μηδέν, κανένας κωδικός');
const own = e2Guide({ year: 2025, propType: 'apartment', use: 'own_use' });
eq(col(own, 17), E2_USE.ownUse, 'ιδιοχρησιμοποίηση');
eq(own.e1.lines.length, 0, 'ιδιοχρησιμοποίηση: κανένας κωδικός');

// ── Αποθήκη και στάθμευση σε ιδιώτη: 741, όχι 105 (Α.1062/2026 παρ. 24 α΄) ──────
const park = (cat: 'residential' | 'commercial', t = 'parking') => e2Guide({ year: 2026, propType: t, use: 'lease', leaseCategory: cat, monthly: 80 }).e1.lines.map(l => [l.code, l.spouseCode]);
eq(park('residential'), [['741', '742']], 'στάθμευση σε ιδιώτη');
eq(park('residential', 'warehouse'), [['741', '742']], 'αποθήκη σε ιδιώτη');
eq(park('commercial'), [['105', '106']], 'στάθμευση σε επιχείρηση');
eq(e2Guide({ year: 2026, propType: 'shop', use: 'lease', leaseCategory: 'residential', monthly: 80 }).e1.lines[0].code, '105', 'κατάστημα: πάντα 105');

// ── Κατάστημα που χρησιμοποιεί ο ίδιος: 3% της αντικειμενικής στη στ. 15 (παρ. 24 δ΄) ──
const ownShop = e2Guide({ year: 2026, propType: 'shop', use: 'own_use', objectiveValue: 80_000, ownershipPct: 50 });
eq([ownShop.gross, col(ownShop, 13), col(ownShop, 15), col(ownShop, 17)], [1200, '', '1200', E2_USE.ownUse], '80.000 × 3% × 50%');
eq(ownShop.e1.lines.map(l => l.code), ['145'], 'Ε1: 145');
eq(e2Guide({ year: 2026, propType: 'apartment', use: 'own_use', objectiveValue: 80_000 }).gross, 0, 'κατοικία: χωρίς τεκμαρτό στο Ε2');

// ── Διάστημα έξω από το έτος ──────────────────────────────────────────────
const later = e2Guide({ year: 2025, propType: 'apartment', use: 'lease', monthly: 500, from: '2026-02-01' });
eq(later.gross, 0, 'μίσθωση που αρχίζει μετά το έτος: μηδέν ακαθάριστο');

// Έξι μισθώματα από 15/01 έως 14/07: έβγαιναν επτά, επειδή μετρούσαν οι μήνες που αγγίζει.
for (const [from, to, rents] of [['2026-01-15', '2026-07-14', 6], ['2026-06-15', '2026-12-14', 6], ['2026-03-01', '2026-08-31', 6], ['2026-01-15', '2026-07-15', 6], ['2026-01-15', '2026-07-16', 7], ['2026-03-20', '2027-03-19', 10]] as const)
  eq(e2Guide({ year: 2026, propType: 'apartment', use: 'lease', monthly: 600, from, to }).gross, 600 * rents, `${from} έως ${to}: ${rents} μισθώματα`);

console.log(`e2Odigos: ${p} ✓ · ${f} ✗`);
if (f) process.exit(1);
