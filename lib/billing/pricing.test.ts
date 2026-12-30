// npx tsx lib/billing/pricing.test.ts
// Η ΤΙΜΗ ΑΝΑ ΑΚΙΝΗΤΟ (απόφαση ιδιοκτήτη A4): βάση + χρέωση για κάθε επιπλέον ακίνητο.
// Κάθε ποσό εδώ βγαίνει από το PLANS μέσω των σταθερών του τεστ, ποτέ γραμμένο
// ξανά με το χέρι σε κείμενο· οι αριθμοί του πίνακα ελέγχουν ότι οι σταθερές
// ΑΚΟΛΟΥΘΟΥΝ τη δεδομένη απόφαση.
import { PLANS } from './plans';
import { extraPropertyCharge, priceForProperties } from './pricing';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };
const eq = (a: number | null, b: number | null, m: string) => ok(a === b, `${m}: ${a} ≠ ${b}`);

// ── Οι τιμές της απόφασης A4 ────────────────────────────────────────────────
eq(PLANS.owner.priceMonthly, 4.99, 'Ιδιοκτήτης+ βάση');
eq(PLANS.owner.extraPropertyMonthly, 2.5, 'Ιδιοκτήτης+ επιπλέον');
eq(PLANS.agency.priceMonthly, 29.9, 'Επαγγελματίας βάση');
eq(PLANS.agency.extraPropertyMonthly, 1.25, 'Επαγγελματίας επιπλέον');
eq(PLANS.office.priceMonthly, 79.9, 'Επαγγελματίας+ βάση');
eq(PLANS.office.extraPropertyMonthly, 0.9, 'Επαγγελματίας+ επιπλέον');
eq(PLANS.owner.includedProperties, 1, 'Ιδιοκτήτης+ περιλαμβάνει');
eq(PLANS.agency.includedProperties, 10, 'Επαγγελματίας περιλαμβάνει');
eq(PLANS.office.includedProperties, 50, 'Επαγγελματίας+ περιλαμβάνει');
eq(PLANS.owner.propertyCap, 10, 'όριο Ιδιοκτήτη+');
eq(PLANS.agency.propertyCap, 50, 'όριο Επαγγελματία');
ok(PLANS.office.propertyCap === Infinity, 'Επαγγελματίας+ χωρίς όριο');

// Ο ΜΗΧΑΝΙΣΜΟΣ, με τη χρέωση ανά ακίνητο ρητά ανοιχτή (`perProperty = true`):
// ο διακόπτης PER_PROPERTY_BILLING_LIVE ελέγχεται στο app/perPropertyPrice.test.ts.
// ── Μηνιαία ─────────────────────────────────────────────────────────────────
eq(priceForProperties('owner', 1, 'monthly', true), 4.99, 'owner 1');
eq(priceForProperties('owner', 2, 'monthly', true), 7.49, 'owner 2');
eq(priceForProperties('owner', 10, 'monthly', true), 27.49, 'owner 10');
eq(priceForProperties('owner', 11, 'monthly', true), null, 'owner 11 πάνω από το όριο');
eq(priceForProperties('agency', 1, 'monthly', true), 29.9, 'agency 1 (περιλαμβάνονται 10)');
eq(priceForProperties('agency', 10, 'monthly', true), 29.9, 'agency 10');
eq(priceForProperties('agency', 11, 'monthly', true), 31.15, 'agency 11');
eq(priceForProperties('agency', 50, 'monthly', true), 79.9, 'agency 50');
eq(priceForProperties('agency', 51, 'monthly', true), null, 'agency 51 πάνω από το όριο');
eq(priceForProperties('office', 50, 'monthly', true), 79.9, 'office 50');
eq(priceForProperties('office', 51, 'monthly', true), 80.8, 'office 51');
eq(priceForProperties('office', 100, 'monthly', true), 124.9, 'office 100');

// ── Ετήσια = 10 × μηνιαία (δύο μήνες λιγότερο) ─────────────────────────────
eq(priceForProperties('owner', 1, 'annual', true), 49.9, 'owner 1 ετήσια');
eq(priceForProperties('owner', 10, 'annual', true), 274.9, 'owner 10 ετήσια');
eq(priceForProperties('agency', 10, 'annual', true), 299, 'agency 10 ετήσια');
eq(priceForProperties('agency', 11, 'annual', true), 311.5, 'agency 11 ετήσια');
eq(priceForProperties('office', 50, 'annual', true), 799, 'office 50 ετήσια');
eq(priceForProperties('office', 100, 'annual', true), 1249, 'office 100 ετήσια');
for (const id of ['owner', 'agency', 'office'] as const) {
  for (const n of [1, 7, 10, 11, 49, 50]) {
    const m = priceForProperties(id, n, 'monthly', true), a = priceForProperties(id, n, 'annual', true);
    if (m !== null && a !== null) ok(Math.abs(a - m * 10) < 0.005, `${id} ${n}: ετήσια = 10 × μηνιαία`);
  }
}

// ── Τι λέγεται πριν από το επιπλέον ακίνητο ─────────────────────────────────
{
  const a = { plan: 'agency' as const, status: 'active', cycle: 'monthly' as const, freeSlots: 0 };
  const inc = PLANS.agency.includedProperties;
  eq(extraPropertyCharge({ ...a, count: inc }, true), null, 'μέσα στα περιλαμβανόμενα: τίποτα');
  eq(extraPropertyCharge({ ...a, count: inc + 1 }, true), PLANS.agency.extraPropertyMonthly, 'το επόμενο: η τιμή του πακέτου');
  eq(extraPropertyCharge({ ...a, count: inc + 1, cycle: 'annual' }, true), PLANS.agency.extraPropertyMonthly * 10, 'ετήσια: δέκα μήνες');
  eq(extraPropertyCharge({ ...a, count: inc + 1, freeSlots: 1 }, true), null, 'θέση δώρου: τίποτα');
  eq(extraPropertyCharge({ ...a, count: inc + 1, status: 'cancelled' }, true), null, 'χωρίς ανανέωση: τίποτα');
  eq(extraPropertyCharge({ ...a, count: inc + 1, status: null }, true), null, 'χωρίς συνδρομή: τίποτα');
  eq(extraPropertyCharge({ ...a, count: inc + 1 }, false), null, 'κλειστός διακόπτης: τίποτα');
}

// ── Δωρεάν και άκυρες εισόδους ──────────────────────────────────────────────
eq(priceForProperties('free', 1, 'monthly', true), 0, 'free 1');
eq(priceForProperties('free', 2, 'monthly', true), null, 'free 2 δεν πουλιέται');
eq(priceForProperties('owner', 0, 'monthly', true), null, 'μηδέν ακίνητα');
eq(priceForProperties('owner', 1.5, 'monthly', true), null, 'κλασματικό πλήθος');
eq(priceForProperties('owner', NaN, 'monthly', true), null, 'NaN');

console.log(`pricing: ${p} ✓ · ${f} ✗`);
if (f) process.exit(1);
