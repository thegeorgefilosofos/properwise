// npx tsx lib/stays/airbnbExports.test.ts
//
// ΤΑ ΑΡΧΕΙΑ ΟΠΩΣ ΤΑ ΚΑΤΕΒΑΖΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ, ΟΧΙ ΟΠΩΣ ΘΑ ΘΕΛΑΜΕ. Κάθε fixture
// του `fixtures/` είναι ΣΥΝΘΕΤΙΚΟ (επινοημένοι κωδικοί, ονόματα, IBAN) αλλά με
// τη μορφή που δίνει το Airbnb: κεφαλίδες, σειρά (νεότερα πρώτα), BOM, CRLF,
// εισαγωγικά με κόμμα, χιλιάδες, γραμμές πληρωμής και προσαρμογής.
//   airbnb-earnings-current-en.csv     Κέρδη > Εξαγωγή CSV, 21 στήλες, αγγλικά
//   airbnb-transactions-legacy-en.csv  το παλιό «Transaction history», χωρίς End date
//   airbnb-earnings-el.csv             ελληνικός λογαριασμός: «;», ΗΗ/ΜΜ, 1.275,00
//   airbnb-earnings-el-excel-cp1253.csv το ίδιο ξανασωσμένο από το Excel (Windows-1253, «sep=;»)
//   airbnb-reservations-en.csv         Κρατήσεις > Εξαγωγή: χωρίς προμήθεια, δεν περνά
//   airbnb-earnings-usd.csv            λογαριασμός σε δολάρια: δεν περνά
//   empty.csv, bank-statement-el.csv   άδειο και λάθος αρχείο
// Οι κεφαλίδες στηρίζονται σε δευτερογενείς πηγές (βλ. platformCsv.ts): το
// airbnb.com δεν ήταν προσβάσιμο από το περιβάλλον δοκιμών.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePlatformCsv, parseMoney, decodeCsv, defaultDateOrder } from './platformCsv';
import { planImport } from './importPlan';
import { shortTermYearSummary } from '@/lib/tax/shortTermTax';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}
const bytes = (f: string) => readFileSync(join(__dirname, 'fixtures', f));
const fx = (f: string) => decodeCsv(bytes(f));
const money = (s: { code: string; checkIn: string; checkOut: string; nights: number; gross: number; fee: number; net: number }) =>
  [s.code, s.checkIn, s.checkOut, s.nights, s.gross, s.fee, s.net];

// ═══ ΚΕΡΔΗ > ΕΞΑΓΩΓΗ CSV (ΤΡΕΧΟΥΣΑ ΜΟΡΦΗ) ═════════════════════════════════
{
  const r = parsePlatformCsv(fx('airbnb-earnings-current-en.csv'));
  eq('τρέχον: μορφή', [r.format, r.variant, r.error ?? null], ['airbnb', 'payouts', null]);
  eq('τρέχον: τρεις διαμονές, με τη σειρά της άφιξης', r.stays.map(money), [
    ['HMLNG00001', '2026-10-19', '2026-10-22', 3, 1200, 180, 1020],
    // Η προσαρμογή ήρθε ΠΡΙΝ από την κράτηση (νεότερα πρώτα) και ΧΩΡΙΣ
    // ημερομηνίες: συμψηφίζεται με τον κωδικό της, δεν χάνεται.
    ['HMADJ00001', '2026-11-08', '2026-11-11', 3, 460, 75, 385],
    ['HMDEC00001', '2026-12-30', '2027-01-03', 4, 1300.24, 195.04, 1105.2],
  ]);
  eq('τρέχον: η ακύρωση με πλήρη επιστροφή δεν γίνεται διαμονή', r.skipped, 1);
  eq('τρέχον: φόροι πλατφόρμας χωριστά', r.stays.map(s => s.taxesWithheld), [24, 0, 0]);
  eq('τρέχον: δύο καταχωρήσεις, η μία με κόμμα', [...new Set(r.stays.map(s => s.listing))].sort(), ['Loft, Thessaloniki', 'Σπίτι στην Πλάκα']);
  const json = JSON.stringify(r);
  eq('τρέχον: κανένα όνομα επισκέπτη, κανένας λογαριασμός', [json.includes('Synthetic Guest'), json.includes('IBAN')], [false, false]);
}

// ═══ ΤΟ ΠΑΛΙΟ «TRANSACTION HISTORY» ══════════════════════════════════════
{
  const r = parsePlatformCsv(fx('airbnb-transactions-legacy-en.csv'));
  eq('παλιό: μορφή', [r.format, r.error ?? null], ['airbnb', null]);
  eq('παλιό: αναχώρηση από τις νύχτες, Host Fee ως προμήθεια, προσαρμογή χωρίς ημερομηνίες', r.stays.map(money), [
    ['HMOLD00001', '2026-07-09', '2026-07-14', 5, 2750, 412.5, 2337.5],
    ['HMOLD00002', '2026-07-31', '2026-08-02', 2, 190, 30, 160],
  ]);
}

// ═══ ΕΛΛΗΝΙΚΟΣ ΛΟΓΑΡΙΑΣΜΟΣ ═══════════════════════════════════════════════
{
  const r = parsePlatformCsv(fx('airbnb-earnings-el.csv'));
  eq('ελληνικά: μορφή', [r.format, r.error ?? null], ['airbnb', null]);
  eq('ελληνικά: «Πληρωμή» έξω, «Προσαρμογή επίλυσης» συμψηφίζεται', r.stays.map(money), [
    ['HMGRK00001', '2026-12-30', '2027-01-02', 3, 1474.5, 225, 1249.5],
  ]);
}
{
  // Ο ιδιοκτήτης το άνοιξε στο Excel και πάτησε «Αποθήκευση»: Windows-1253,
  // χωρίς BOM και με πρώτη γραμμή «sep=;».
  const r = parsePlatformCsv(fx('airbnb-earnings-el-excel-cp1253.csv'));
  eq('Excel: διαβάζεται', [r.format, r.error ?? null, r.stays.map(money)], ['airbnb', null, [
    ['HMGRK00001', '2026-12-30', '2027-01-02', 3, 1500, 225, 1275],
  ]]);
  eq('Excel: η καταχώρηση με σωστά ελληνικά', r.stays[0]?.listing, 'Σπίτι στην Πλάκα');
}

// ═══ ΑΡΧΕΙΑ ΠΟΥ ΔΕΝ ΠΕΡΝΟΥΝ, ΜΕ ΤΟΝ ΛΟΓΟ ΤΟΥΣ ══════════════════════════
{
  const r = parsePlatformCsv(fx('airbnb-reservations-en.csv'));
  eq('κρατήσεις: αναγνωρίζεται και δεν περνά (δεν έχει προμήθεια)', [r.format, r.error, r.stays.length], ['airbnb', 'reservations', 0]);
  eq('κρατήσεις: ούτε όνομα ούτε τηλέφωνο', [JSON.stringify(r).includes('Synthetic'), JSON.stringify(r).includes('690')], [false, false]);
}
eq('δολάρια: δεν γίνονται ευρώ', [parsePlatformCsv(fx('airbnb-earnings-usd.csv')).error, parsePlatformCsv(fx('airbnb-earnings-usd.csv')).stays.length], ['currency', 0]);
eq('άδειο αρχείο', parsePlatformCsv(fx('empty.csv')).error, 'empty');
eq('μόνο BOM και κενές γραμμές', parsePlatformCsv('﻿\r\n\r\n').error, 'empty');
eq('κίνηση τράπεζας', parsePlatformCsv(fx('bank-statement-el.csv')).error, 'unknown-format');

// ═══ ΠΟΣΑ ════════════════════════════════════════════════════════════════
eq('χιλιάδες χωρίς δεκαδικά, αγγλικά', parseMoney('1,020'), 1020);
eq('χιλιάδες χωρίς δεκαδικά, ελληνικά', parseMoney('1.275'), 1275);
eq('εκατομμύρια, αγγλικά', parseMoney('1,234,567.89'), 1234567.89);
eq('εκατομμύρια, ελληνικά', parseMoney('1.234.567,89'), 1234567.89);
eq('δεκαδικό κόμμα', parseMoney('45,5'), 45.5);
eq('δεκαδική τελεία', parseMoney('45.50'), 45.5);
eq('σύμβολο και κενό χιλιάδων', [parseMoney('€1,020.00'), parseMoney('1 020,00 €')], [1020, 1020]);
eq('μείον του Excel (U+2212)', parseMoney('−45,00'), -45);
eq('ό,τι δεν είναι ποσό: 0, όχι μισό ποσό', [parseMoney('12,34,5'), parseMoney('abc')], [0, 0]);

// ═══ Η ΔΙΑΜΟΝΗ ΠΟΥ ΠΕΡΝΑ ΤΗΝ ΠΡΩΤΟΧΡΟΝΙΑ ═════════════════════════════════
// Το Airbnb τη βάζει ολόκληρη στο «Earnings year» 2027. Ο κανόνας του κώδικα
// (lib/tax/shortTermTax.ts, yearShare) μοιράζει το έσοδο ανά νύχτα: 2 νύχτες
// στο 2026, 2 στο 2027. Η εισαγωγή γράφει την ημερομηνία, όχι το έτος.
{
  const r = parsePlatformCsv(fx('airbnb-earnings-current-en.csv'));
  const dec = r.stays.filter(s => s.code === 'HMDEC00001');
  const plan = planImport(dec, { 'Loft, Thessaloniki': 'P1' }, []);
  const rows = plan.inserts.map(i => ({ ...i, climate_levy: 0 }));
  eq('Δεκ→Ιαν: μία γραμμή, με τις δύο ημερομηνίες', rows.map(x => [x.check_in, x.check_out, x.nights]), [['2026-12-30', '2027-01-03', 4]]);
  eq('Δεκ→Ιαν: το έσοδο μοιράζεται ανά νύχτα', [shortTermYearSummary(rows, 2026).grossRevenue, shortTermYearSummary(rows, 2027).grossRevenue], [650.12, 650.12]);
}

// ═══ ΔΥΟ ΚΡΑΤΗΣΕΙΣ ΣΤΙΣ ΙΔΙΕΣ ΗΜΕΡΟΜΗΝΙΕΣ, ΙΔΙΟ ΑΚΙΝΗΤΟ ═══════════════════
// Δύο δωμάτια (δύο καταχωρήσεις) του ίδιου διαμερίσματος. Η δεύτερη δεν
// επιτρέπεται να σβήσει τα ποσά της πρώτης.
{
  const csv = [
    'Date,Type,Confirmation code,Start date,End date,Nights,Guest,Listing,Currency,Amount,Service fee,Gross earnings',
    '10/20/2026,Reservation,HMROOMA001,10/19/2026,10/22/2026,3,G,Room A,EUR,170.00,30.00,200.00',
    '10/20/2026,Reservation,HMROOMB001,10/19/2026,10/22/2026,3,G,Room B,EUR,255.00,45.00,300.00',
  ].join('\n');
  const r = parsePlatformCsv(csv);
  const ical = [{ id: 'S1', property_id: 'P1', check_in: '2026-10-19', check_out: '2026-10-22', notes: null }];
  const plan = planImport(r.stays, { 'Room A': 'P1', 'Room B': 'P1' }, ical);
  const gross = [...plan.updates.map(u => u.patch.gross_guest_paid), ...plan.inserts.map(i => i.gross_guest_paid)].sort();
  eq('δύο δωμάτια: και τα δύο ποσά φτάνουν στη βάση', gross, [200, 300]);
  // Ξανανέβασμα: οι γραμμές βρίσκονται από τον κωδικό τους, τίποτα δεν διπλασιάζεται.
  const after = [
    { id: 'S1', property_id: 'P1', check_in: '2026-10-19', check_out: '2026-10-22', notes: plan.updates[0] ? null : 'Εισαγωγή CSV Airbnb · HMROOMA001' },
    ...plan.inserts.map((x, i) => ({ id: `N${i}`, property_id: x.property_id, check_in: x.check_in, check_out: x.check_out, notes: x.notes })),
  ];
  const again = planImport(r.stays, { 'Room A': 'P1', 'Room B': 'P1' }, after);
  eq('δύο δωμάτια: ξανανέβασμα χωρίς διπλές', [again.inserts.length, again.updates.length], [0, 2]);
  eq('δύο δωμάτια: κάθε κωδικός στη δική του γραμμή', new Set(again.updates.map(u => u.id)).size, 2);
}

// ═══ ΜΑΚΡΙΑ ΔΙΑΜΟΝΗ ΣΕ ΜΗΝΙΑΙΕΣ ΓΡΑΜΜΕΣ ══════════════════════════════════
// Στις διαμονές 28+ νυχτών το Airbnb πληρώνει ανά μήνα: ίδιος κωδικός, πολλές
// γραμμές. Η διαμονή είναι ΜΙΑ, από την πρώτη άφιξη ως την τελευταία αναχώρηση.
{
  const csv = [
    'Date,Type,Confirmation code,Start date,End date,Nights,Guest,Listing,Currency,Amount,Service fee,Gross earnings',
    '02/27/2027,Reservation,HMMONTH001,01/29/2027,02/26/2027,28,G,Loft,EUR,840.00,0.00,840.00',
    '01/30/2027,Reservation,HMMONTH001,01/01/2027,01/29/2027,28,G,Loft,EUR,840.00,0.00,840.00',
  ].join('\n');
  const s = parsePlatformCsv(csv).stays;
  eq('μηνιαίες γραμμές: μία διαμονή 56 νυχτών', s.map(money), [['HMMONTH001', '2027-01-01', '2027-02-26', 56, 1680, 0, 1680]]);
}

// ═══ ΠΡΑΓΜΑΤΙΚΕΣ ΜΟΡΦΕΣ ΑΠΟ ΔΗΜΟΣΙΑ ΑΡΧΕΙΑ (ΣΥΝΘΕΤΙΚΕΣ ΤΙΜΕΣ) ═════════════════
// Σειρά ημερομηνιών, γραμμές «Pass Through Tot» και «Co-Host payout», ψευδώνυμα
// στηλών, ελληνικό αρχείο Κρατήσεων. Οι κεφαλίδες έχουν τη μορφή που βρέθηκε σε
// δημόσια αρχεία (έρευνα Airbnb CSV): η τοπική γλώσσα ΔΕΝ σημαίνει ΗΗ/ΜΜ.
{
  // Ελληνικές κεφαλίδες, «,», ΜΜ/ΗΗ, όλες οι ημέρες ≤12: 5–8 Μαρτίου, όχι 3 Μαΐου–3 Αυγούστου.
  const r = parsePlatformCsv(fx('airbnb-earnings-el-mdy.csv'));
  eq('ελληνικά ΜΜ/ΗΗ: 5–8 Μαρτίου, 3 νύχτες', [r.error ?? null, r.stays.map(money)], [null, [['HMGMD00001', '2026-03-05', '2026-03-08', 3, 300, 45, 255]]]);
}
{
  // Ελληνικές κεφαλίδες, ΗΗ/ΜΜ, όλες ≤12: οι νύχτες κρίνουν. 5–8 Μαρτίου γραμμένο 05/03 – 08/03.
  const csv = [
    'Ημερομηνία έναρξης,Ημερομηνία λήξης,Νύχτες,Κωδικός επιβεβαίωσης,Νόμισμα,Ποσό,Μικτά κέρδη',
    '05/03/2026,08/03/2026,3,HMDMY00001,EUR,255.00,300.00',
  ].join('\n');
  eq('οι νύχτες κρίνουν ΗΗ/ΜΜ όταν καμία ημέρα δεν ξεπερνά το 12', parsePlatformCsv(csv).stays.map(money), [['HMDMY00001', '2026-03-05', '2026-03-08', 3, 300, 45, 255]]);
}
{
  // Χωρίς νύχτες και χωρίς ημέρα >12: προεπιλογή ΜΜ/ΗΗ, ακόμη και με ελληνικές κεφαλίδες.
  const csv = [
    'Ημερομηνία έναρξης,Ημερομηνία λήξης,Κωδικός επιβεβαίωσης,Νόμισμα,Ποσό,Μικτά κέρδη',
    '03/05/2026,03/08/2026,HMDEF00001,EUR,255.00,300.00',
  ].join('\n');
  eq('χωρίς ένδειξη: ΜΜ/ΗΗ και στα ελληνικά', parsePlatformCsv(csv).stays.map(s => [s.checkIn, s.checkOut]), [['2026-03-05', '2026-03-08']]);
  eq('ημέρα >12 κρίνει ΗΗ/ΜΜ, σε όποια στήλη κι αν είναι', parsePlatformCsv(csv.replace('03/08/2026', '13/08/2026')).stays.map(s => [s.checkIn, s.checkOut]), [['2026-05-03', '2026-08-13']]);
  eq('προεπιλογή: κέρδη και συναλλαγές ΜΜ/ΗΗ, Κρατήσεις ΗΗ/ΜΜ', [defaultDateOrder('earnings'), defaultDateOrder('transactions'), defaultDateOrder('reservations')], ['mdy', 'mdy', 'dmy']);
}
{
  const r = parsePlatformCsv(fx('airbnb-earnings-passthrough-cohost-en.csv'));
  eq('Pass Through Tot και Co-Host payout: ούτε στο ακαθάριστο ούτε στο καθαρό', r.stays.map(money), [
    ['HMPTC00002', '2026-10-09', '2026-10-11', 2, 270, 20, 250],
    ['HMPTC00001', '2026-10-19', '2026-10-22', 3, 300, 30, 270],
  ]);
  eq('Pass Through Tot: στους φόρους της πλατφόρμας· αναγνωρίζεται και το «Airbnb remitted tax»', r.stays.map(s => s.taxesWithheld), [8, 12]);
  eq('Co-Host payout: μετριέται, δεν μπαίνει στο εισόδημα', [r.coHostPayouts, r.skipped], [1, 0]);
}
{
  const r = parsePlatformCsv(fx('airbnb-earnings-nl.csv'));
  eq('ολλανδικά: κεφαλίδες, «Doorloop totaal» έξω από το εισόδημα, Payout αγγλικά', [r.format, r.error ?? null, r.stays.map(money)], ['airbnb', null, [
    ['HMNLD00002', '2026-07-27', '2026-07-29', 2, 122, 21.9, 100.1],
    ['HMNLD00001', '2026-09-20', '2026-09-23', 3, 317.39, 42.59, 274.8],
  ]]);
  eq('ολλανδικά: φόρος από «Doorloop totaal»', r.stays.map(s => s.taxesWithheld), [0, 12]);
}
{
  const r = parsePlatformCsv(fx('airbnb-earnings-2024-ids-en.csv'));
  eq('2024: «Host service fee» χωρίς End date και χωρίς Gross', r.stays.map(money), [['HMIDS00001', '2024-04-02', '2024-04-05', 3, 450, 36, 414]]);
}
{
  const r = parsePlatformCsv(fx('airbnb-reservations-el.csv'));
  eq('ελληνικό αρχείο Κρατήσεων: αναγνωρίζεται από το «Έσοδα»', [r.format, r.error, r.stays.length], ['airbnb', 'reservations', 0]);
}

console.log(`stays/airbnbExports.test.ts: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
