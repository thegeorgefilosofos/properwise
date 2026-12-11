// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΤΗΣ ΣΕΛΙΔΑΣ ΤΩΝ ΛΟΓΙΣΤΩΝ (/logistes, /en/for-accountants)
// ─────────────────────────────────────────────────────────────────────────
// Ενας πελάτης με δύο ακίνητα: εισροές του παραδείγματος, όχι μετρήσεις. Κάθε
// άθροισμα, κάθε στήλη και η ετοιμότητα βγαίνουν από τον ΙΔΙΟ κώδικα με την
// πύλη του λογιστή (app/accountant/statement.ts, app/accountant/portalView.ts,
// lib/data/accountant.ts). Αν αλλάξει ο κανόνας εκεί, αλλάζει και εδώ. Φόρος
// δεν δείχνεται: η σελίδα δεν υπολογίζει φόρο για κανέναν.
// ═══════════════════════════════════════════════════════════════════════════
import { propertyLines, statementTotals, type PortalProperty } from '@/app/accountant/statement';
import { propertyRows } from '@/app/accountant/portalView';
import { gapsOf, readinessOf, type ClientCounts } from '@/lib/data/accountant';

/** Τα δύο ακίνητα του παραδείγματος για τη χρήση `year`. */
function sampleProps(year: number, names: readonly [string, string]): PortalProperty[] {
  const stay = (m: string, d1: string, d2: string, gross: number) => ({
    check_in: `${year}-${m}-${d1}`, check_out: `${year}-${m}-${d2}`, nights: Number(d2) - Number(d1),
    total: gross, gross_guest_paid: gross, climate_levy: 0, platform_fee: null, amount_basis: 'gross',
  });
  return [
    { name: names[0], atak: 'example', address: null, prop_type: 'apartment', sqm: 78, ownership: 50,
      rent_due: 9600, rent_collected: 8800, rent_months: 12, rent_monthly: 800,
      expenses: [{ category: 'Συντήρηση', amount: 640, date: `${year}-03-14` }, { category: 'Ασφάλιστρα', amount: 212.4, date: `${year}-05-02` }],
      stays: [] },
    { name: names[1], atak: null, address: null, prop_type: 'studio', sqm: 32, ownership: 100,
      rent_due: 0, rent_collected: 0, rent_months: 0, rent_monthly: null,
      expenses: [{ category: 'Καθαριότητα', amount: 420, date: `${year}-07-20` }],
      stays: [stay('06', '03', '10', 812), stay('07', '12', '19', 945), stay('08', '21', '28', 1015)] },
  ];
}

/** Η κατάσταση της χρήσης του παραδείγματος, όπως θα την έβλεπε η πύλη. */
export function sampleStatement(year: number, names: readonly [string, string] = ['Διαμέρισμα', 'Στούντιο']) {
  const props = sampleProps(year, names);
  const lines = propertyLines(props, year);
  return { props, rows: propertyRows(lines), totals: statementTotals(lines) };
}

// Η κάρτα της λίστας: τα πλήθη του παραδείγματος, ο κριτής της αληθινής λίστας.
const counts: ClientCounts = {
  ownerId: 'example', name: 'example', afm: 'example', linkedAt: '',
  lastActivity: null, requests: [], properties: 2, expenses: 18, uncategorised: 2,
  noSupplierAfm: 3, rentsUnpaid: 1, stays: 3, staysNoFee: 1, openRequests: 0,
  e2: { aadeRows: 0, aadeChangedAt: null, packs: [] },
};
const gaps = gapsOf(counts);
export const sampleClient = { counts, gaps, ready: readinessOf(gaps) };
