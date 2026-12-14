// npx tsx lib/stays/platformCsv.test.ts
//
// ΓΙΑΤΙ ΓΡΑΦΤΗΚΕ ΠΡΩΤΟ. Ό,τι διαβάσει λάθος αυτό το αρχείο γίνεται ακαθάριστο,
// προμήθεια και καθαρό στη βάση, δηλαδή δηλωτέο εισόδημα στο Ε2. Τα τρία αρχεία
// του `fixtures/` είναι ΣΥΝΘΕΤΙΚΑ: επινοημένοι κωδικοί, επινοημένα ονόματα.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePlatformCsv, summarizeStays } from './platformCsv';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}
const fx = (f: string) => readFileSync(join(__dirname, 'fixtures', f), 'utf8');

// ═══ AIRBNB, «ΟΛΟΚΛΗΡΩΜΕΝΕΣ ΠΛΗΡΩΜΕΣ», ΑΓΓΛΙΚΑ, ΜΜ/ΗΗ/ΕΕΕΕ ════════════════
{
  const r = parsePlatformCsv(fx('airbnb-payouts-en.csv'));
  eq('airbnb: μορφή', [r.format, r.variant], ['airbnb', 'payouts']);
  eq('airbnb: δύο κρατήσεις, η πληρωμή δεν είναι κράτηση', r.stays.length, 2);
  const a = r.stays[0];
  eq('airbnb: κωδικός και καταχώρηση', [a.code, a.listing], ['HMTEST0001', 'Σπίτι στην Πλάκα']);
  eq('airbnb: ημερομηνίες ως ISO (ΜΜ/ΗΗ)', [a.checkIn, a.checkOut, a.nights], ['2026-10-14', '2026-10-18', 4]);
  eq('airbnb: ακαθάριστο, προμήθεια, φόροι, καθαρό', [a.gross, a.fee, a.taxesWithheld, a.net], [604, 91.6, 32, 512.4]);
  const b = r.stays[1];
  eq('airbnb: η επιστροφή χρημάτων συμψηφίζεται στην ίδια κράτηση', [b.gross, b.fee, b.net], [1180, 180, 1000]);
  eq('airbnb: χιλιάδες με κόμμα', b.listing, 'Loft, Thessaloniki');
  eq('airbnb: κανένα όνομα επισκέπτη στο αποτέλεσμα', JSON.stringify(r).includes('Synthetic Guest'), false);
}

// ═══ AIRBNB, ΙΣΤΟΡΙΚΟ ΣΥΝΑΛΛΑΓΩΝ, ΕΛΛΗΝΙΚΑ, «;», ΗΗ/ΜΜ/ΕΕΕΕ, BOM ═════════════
{
  const r = parsePlatformCsv(fx('airbnb-transactions-el.csv'));
  eq('ελληνικά: μορφή', [r.format, r.variant], ['airbnb', 'transactions']);
  eq('ελληνικά: δύο κρατήσεις', r.stays.length, 2);
  const a = r.stays[0];
  eq('ελληνικά: ΗΗ/ΜΜ', [a.checkIn, a.checkOut, a.nights], ['2026-10-13', '2026-10-16', 3]);
  eq('ελληνικά: δεκαδικό κόμμα', [a.gross, a.fee, a.taxesWithheld, a.net], [300, 45, 24, 255]);
  eq('ελληνικά: τελεία χιλιάδων', [r.stays[1].gross, r.stays[1].net], [1500, 1275]);
  eq('ελληνικά: κανένα όνομα επισκέπτη', JSON.stringify(r).includes('Συνθετικ'), false);
}

// ═══ BOOKING.COM, ΠΛΗΡΩΜΕΣ ════════════════════════════════════════════════
{
  const r = parsePlatformCsv(fx('booking-payouts.csv'));
  eq('booking: μορφή', [r.format, r.variant], ['booking', 'payouts']);
  eq('booking: η ακυρωμένη χωρίς ποσό μένει έξω', [r.stays.length, r.skipped], [1, 1]);
  const a = r.stays[0];
  eq('booking: πεδία', [a.channel, a.code, a.listing, a.checkIn, a.checkOut, a.nights], ['booking', '4000000001', 'Σπίτι στην Πλάκα', '2026-11-02', '2026-11-05', 3]);
  eq('booking: προμήθεια = ό,τι κράτησε η πλατφόρμα', [a.gross, a.fee, a.net], [300, 48.3, 251.7]);
  eq('booking: κανένα όνομα επισκέπτη', JSON.stringify(r).includes('Synthetic Guest'), false);
}

// ═══ ΑΓΝΩΣΤΟ Ή ΑΔΕΙΟ ══════════════════════════════════════════════════════
eq('άδειο αρχείο', parsePlatformCsv('').error, 'empty');
eq('άγνωστη μορφή', parsePlatformCsv('a,b,c\n1,2,3\n').error, 'unknown-format');
eq('γνωστή κεφαλίδα χωρίς κρατήσεις', parsePlatformCsv('Type,Confirmation code,Start date,Nights,Listing,Amount\n').error, 'no-stays');
eq('ημερομηνία που δεν διαβάζεται: η γραμμή παραλείπεται, δεν μαντεύεται',
  parsePlatformCsv('Type,Confirmation code,Start date,Nights,Listing,Amount\nReservation,X1,soon,2,A,100\n').stays.length, 0);

// ═══ ΣΥΝΟΨΗ ΓΙΑ ΤΗΝ ΠΡΟΕΠΙΣΚΟΠΗΣΗ ═════════════════════════════════════════
{
  const r = parsePlatformCsv(fx('airbnb-payouts-en.csv'));
  eq('σύνοψη', summarizeStays(r.stays), { count: 2, nights: 7, gross: 1784, fee: 271.6, taxesWithheld: 56, net: 1512.4 });
}

console.log(`stays/platformCsv.test.ts: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
