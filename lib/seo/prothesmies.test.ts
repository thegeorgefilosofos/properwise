// npx tsx lib/seo/prothesmies.test.ts
// Οι σελίδες των προθεσμιών λένε μόνο ό,τι έχει το φορολογικό ημερολόγιο.
import {
  parseMonthKey, monthKey, shiftMonth, monthLabel, monthLabelAcc, deadlinesOfMonth, upcomingMonths, monthPath, deadlinesCaption,
  hasMonthPage, lastUpcomingMonth, firstMonthPage, isIndexedMonth,
} from './prothesmies';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };
const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

// ── Κλειδιά μήνα ───────────────────────────────────────────────────────────
eq(parseMonthKey('2026-10'), { year: 2026, month: 10 }, 'μήνας');
for (const bad of ['2026-13', '2026-1', '26-10', '2026-10-01', '', 'abcd-ef', '../etc']) ok(parseMonthKey(bad) === null, `όχι μήνας: «${bad}»`);
eq(monthKey(2027, 1), '2027-01', 'μηδενικό μπροστά');
eq(shiftMonth('2026-12', 1), '2027-01', 'αλλαγή χρονιάς προς τα μπρος');
eq(shiftMonth('2027-01', -1), '2026-12', 'και προς τα πίσω');
eq(monthLabel('2026-10'), 'Οκτώβριος 2026', 'ονομαστική');
eq(monthLabelAcc('2026-10'), 'Οκτώβριο 2026', 'αιτιατική');
eq(monthLabelAcc('2026-05'), 'Μάιο 2026', 'αιτιατική του Μαΐου');
eq(monthPath('2026-10'), '/prothesmies/2026-10', 'διαδρομή');

// ── Μόνο ό,τι έχει το ημερολόγιο ─────────────────────────────────────────────
const oct = deadlinesOfMonth('2026-10');
ok(oct.length > 0, 'ο Οκτώβριος έχει προθεσμίες');
ok(oct.every(d => d.obligation.date.startsWith('2026-10')), 'όλες μέσα στον μήνα');
ok(oct.every(d => /^https:\/\//.test(d.obligation.official_url)), 'όλες με επίσημη πηγή');
ok(oct.every((d, i) => i === 0 || oct[i - 1].obligation.date <= d.obligation.date), 'με σειρά ημερομηνίας');
eq(new Set(oct.map(d => d.obligation.id)).size, oct.length, 'καμία προθεσμία δύο φορές');
const cal = [...greekPropertyTaxObligations(2026, 'owner'), ...greekPropertyTaxObligations(2026, 'long_term'), ...greekPropertyTaxObligations(2026, 'short_term')]
  .filter(o => o.date.startsWith('2026-10'));
eq([...new Set(cal.map(o => o.id))].sort(), oct.map(d => d.obligation.id).sort(), 'ακριβώς οι προθεσμίες του ημερολογίου');
const ownerIds = new Set(greekPropertyTaxObligations(2026, 'owner').map(o => o.id));
ok(oct.every(d => (d.audience === 'all') === ownerIds.has(d.obligation.id)), 'σωστή σήμανση «για κάθε ιδιοκτήτη»');
// ── D2 (έλεγχος υπολογιστών, 10/12/2026): οι δόσεις φόρου εισοδήματος δεν
// είναι «μόνο για βραχυχρόνια». Αφορούν κάθε εκμισθωτή· το προφίλ `long_term`
// δεν ρωτιόταν ποτέ και έμεναν με τη σήμανση της βραχυχρόνιας.
for (const key of ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']) {
  for (const d of deadlinesOfMonth(key).filter(x => x.obligation.kind === 'income-instalment')) {
    ok(!d.shortTermOnly, `${key}: η δόση φόρου εισοδήματος δεν είναι «μόνο για βραχυχρόνια»`);
    ok(d.audience === 'rent', `${key}: η δόση φόρου εισοδήματος είναι «για όσους νοικιάζουν» (βρέθηκε ${d.audience})`);
  }
}
ok(deadlinesOfMonth('2026-10').some(d => d.obligation.kind === 'income-instalment'), 'ο Οκτώβριος έχει δόση φόρου εισοδήματος');
ok(deadlinesOfMonth('2026-10').filter(d => /^str-/.test(d.obligation.kind)).every(d => d.audience === 'short'), 'οι υποχρεώσεις μητρώου είναι «μόνο για βραχυχρόνια»');
// Ιανουάριος: η δόση ΕΝΦΙΑ του περσινού εκκαθαριστικού.
ok(deadlinesOfMonth('2027-01').some(d => /^enfia-/.test(d.obligation.kind)), 'ο Ιανουάριος έχει τη δόση του περσινού ΕΝΦΙΑ');
eq(deadlinesOfMonth('δεν-είναι'), [], 'κακό κλειδί, καμία γραμμή');

// ── Οι μήνες του χάρτη ────────────────────────────────────────────────────
const up = upcomingMonths('2026-10-29');
eq(up[0], '2026-10', 'ξεκινά από τον τρέχοντα');
ok(up.length <= 12 && up.every(m => deadlinesOfMonth(m).length > 0), 'έως δώδεκα, όλοι με προθεσμία');

// ── Το όριο μπροστά (έλεγχος SEO 22/12/2026): καμία σελίδα μετά τον χάρτη ────
// Στις 29/10/2026 ο τρέχων είναι ο 2026-10 και ο ενδέκατος μετά από αυτόν ο 2027-09.
eq(lastUpcomingMonth('2026-10-29'), '2027-09', 'τελευταίος μήνας του ορίου');
ok(up.every(m => m <= '2027-09'), 'ο χάρτης μένει μέσα στο όριο');
ok(up.every(m => hasMonthPage(m, '2026-10-29')), 'κάθε μήνας του χάρτη έχει σελίδα');
ok(!hasMonthPage('2027-10', '2026-10-29'), 'ο πρώτος μήνας μετά το όριο δεν έχει σελίδα');
ok(deadlinesOfMonth('2027-10').length > 0, '(ο 2027-10 έχει προθεσμίες: ο έλεγχος από πάνω μετρά)');
ok(!hasMonthPage('2099-12', '2026-10-29'), 'ο 2099-12 δεν έχει σελίδα');
ok(hasMonthPage('2025-10', '2026-10-29'), 'ο περασμένος μήνας κρατά τη σελίδα του');
ok(!hasMonthPage('δεν-είναι', '2026-10-29'), 'κακό κλειδί, καμία σελίδα');

// ── Το όριο πίσω (έλεγχος SEO 22/12/2026): δώδεκα μήνες, συμμετρικό με το μπροστά ──
// Στις 29/10/2026 ο δωδέκατος μήνας πριν από τον 2026-10 είναι ο 2025-10.
eq(firstMonthPage('2026-10-29'), '2025-10', 'πρώτος μήνας του ορίου');
eq(firstMonthPage('2027-01-01'), '2026-01', 'πρώτος μήνας, με αλλαγή χρονιάς');
ok(!hasMonthPage('2025-09', '2026-10-29'), 'ο μήνας πριν από το όριο δεν έχει σελίδα');
ok(deadlinesOfMonth('2025-09').length > 0, '(ο 2025-09 έχει προθεσμίες: ο έλεγχος από πάνω μετρά)');
ok(!hasMonthPage('2000-01', '2026-10-29'), 'ο 2000-01 δεν έχει σελίδα');
ok(!hasMonthPage('2024-10', '2026-10-29'), 'ούτε ο ίδιος μήνας δύο χρόνια πριν');
// Είκοσι τέσσερις μήνες με σελίδα: δώδεκα πίσω, ο τρέχων και έντεκα μπροστά.
let pages = 0;
for (let i = -40; i <= 40; i++) if (hasMonthPage(shiftMonth('2026-10', i), '2026-10-29')) pages++;
eq(pages, 24, 'μήνες με σελίδα γύρω από τον 2026-10');

// ── Ευρετήριο: μόνο οι μήνες του χάρτη (μία λίστα, το upcomingMonths) ──────────
ok(!isIndexedMonth('2025-10', '2026-10-29'), 'περασμένος μήνας του ορίου: εκτός ευρετηρίου');
ok(!isIndexedMonth('2026-09', '2026-10-29'), 'ο προηγούμενος μήνας: εκτός ευρετηρίου');
ok(isIndexedMonth('2026-10', '2026-10-29'), 'ο τρέχων: στο ευρετήριο');
ok(isIndexedMonth('2027-09', '2026-10-29'), 'ο τελευταίος του χάρτη: στο ευρετήριο');
ok(!isIndexedMonth('2027-10', '2026-10-29'), 'μετά τον χάρτη: όχι');
for (let i = -14; i <= 14; i++) {
  const k = shiftMonth('2026-10', i);
  ok(isIndexedMonth(k, '2026-10-29') === up.includes(k), `${k}: στο ευρετήριο όσο είναι στον χάρτη`);
}

// ── Η λεζάντα του πίνακα σε γενική (έλεγχος βαθμολόγησης, 16/12/2026) ──────
// «Προθεσμίες Δεκέμβριος 2026» ήταν ονομαστική· οι προθεσμίες είναι ΤΟΥ μήνα.
eq(deadlinesCaption('2026-12'), 'Προθεσμίες Δεκεμβρίου 2026', 'λεζάντα Δεκεμβρίου');
eq(deadlinesCaption('2027-05'), 'Προθεσμίες Μαΐου 2027', 'λεζάντα Μαΐου');
eq(deadlinesCaption('κάτι'), 'Προθεσμίες κάτι', 'άγνωστο κλειδί μένει αυτούσιο');

console.log(`prothesmies: ${p} ✓ · ${f} ✗`);
if (f) process.exit(1);
