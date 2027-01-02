// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΟΘΟΝΕΣ ΤΗΣ ΑΡΧΙΚΗΣ ΔΕΙΧΝΟΥΝ ΤΟ ΑΚΙΝΗΤΟ ΠΟΥ ΔΕΙΧΝΟΥΝ ΤΑ ΒΗΜΑΤΑ ΤΗΣ (02/01/2027)
// ─────────────────────────────────────────────────────────────────────────
// Το τηλέφωνο έγραφε «Διαμέρισμα Παγκράτι, βραχυχρόνια, ΕΝΦΙΑ 428,00€» και το βήμα
// λίγο πιο κάτω «Διαμέρισμα, Παγκράτι, ΕΝΦΙΑ 179,66€»: ίδιο όνομα, άλλο ακίνητο. Ο
// φόρος ήταν μοιρασμένος από έξι ακίνητα και διαβαζόταν σαν λάθος κλίμακα. Εδώ το p0
// παίρνει τα στοιχεία του παραδείγματος (lib/demo/sample.ts), τα ίδια με τα βήματα.
// ═══════════════════════════════════════════════════════════════════════════
import { DEMO_PROPERTY, demoEnfia, demoExpenses, demoRents } from '@/lib/demo/sample';
import { YEAR, type Bench } from './data';

/** Η τελευταία μέρα που έχει «συμβεί» στο ρολόι του πάγκου (build-mobile.mjs, BENCH_NOW). */
const TODAY = `${YEAR}-11-24`;

export function asDemo(bench: Bench): void {
  const r = bench.rows;
  const p0 = r.user_properties[0] as Record<string, unknown>;
  const { monthlyRent, objValue, yearBuilt, sqm, floor, bedrooms } = DEMO_PROPERTY;
  Object.assign(p0, {
    rental_mode: 'long_term', status_detail: 'rented', client_id: null, prop_type: 'apartment',
    obj_value: objValue, target_rent: monthlyRent, sqm, year_built: yearBuilt, floor, bedrooms, atak: '01234567890', ownership: '100',
  });
  r.user_properties = [p0];
  r.tenants = [{ id: 't0', property_id: 'p0', user_id: 'u1', full_name: 'Μισθωτής 1', monthly_rent: monthlyRent, active: true, e_payment: true,
    afm: '000000012', lease_start: `${YEAR - 1}-09-01`, lease_end: `${YEAR + 2}-08-31`, updated_at: `${YEAR}-01-01` }];
  r.rent_payments = demoRents(YEAR).map(x => ({
    id: `r0-${x.month}`, property_id: 'p0', user_id: 'u1', tenant_id: 't0', amount: x.amount, period_year: YEAR, period_month: x.month,
    paid: x.paidDate <= TODAY, paid_date: x.paidDate <= TODAY ? x.paidDate : null, due_date: `${YEAR}-${String(x.month).padStart(2, '0')}-05`,
  }));
  // Ο ΕΝΦΙΑ μένει στη δική του γραμμή (ρυθμίσεις), όχι και στις δαπάνες.
  r.expenses = demoExpenses(YEAR).filter(e => e.category !== 'enfia' && e.date <= TODAY)
    .map((e, i) => ({ id: `e0-${i}`, property_id: 'p0', user_id: 'u1', ...e, paid: true, paid_by: 'owner', deductible: true }));
  r.rent_config = [{ property_id: 'p0', actual_rent: monthlyRent, target_rent: monthlyRent }];
  r.bills_settings = [{ id: 'bs0', property_id: 'p0', user_id: 'u1', section: 'services', updated_at: TODAY,
    data: { enfiaLastAnnual: String(demoEnfia(YEAR).result.annual), enfiaOwnership: '100', enfiaSqm: String(sqm) } }];
  for (const t of ['client_stays', 'bills', 'loans', 'calendar_events', 'checklist_items']) r[t] = [];
}
