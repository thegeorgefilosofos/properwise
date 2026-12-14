// ═══════════════════════════════════════════════════════════════════════════
// myDATA: ΣΕ ΠΟΙΟ ΑΚΙΝΗΤΟ ΠΑΕΙ ΕΝΑ ΠΑΡΑΣΤΑΤΙΚΟ
// ─────────────────────────────────────────────────────────────────────────
// Το RequestDocs της ΑΑΔΕ δεν φέρνει διεύθυνση παροχής ούτε αριθμό μετρητή
// (requestedInvoicesDoc-v2.0.2.xsd, βλ. supabase/functions/_shared/mydata.ts),
// άρα το ακίνητο ΔΕΝ διαβάζεται από το παραστατικό. Μαθαίνεται από όσα έκανε ήδη
// ο χρήστης με τον ίδιο εκδότη:
//   · ένα ακίνητο: εκεί·
//   · ο ίδιος εκδότης πάντα στο ίδιο ακίνητο: εκεί·
//   · αλλιώς τίποτα. Η ίδια ΔΕΗ μπορεί να είναι δύο σπίτια· δεν μαντεύουμε.
// Η πρόταση είναι μόνο προεπιλογή στην κάρτα. Τίποτα δεν καταχωρείται χωρίς
// πάτημα (εκτός από τον κανόνα «αυτόματα» της βάσης, που θέλει ένα ακίνητο).
//
// ΧΩΡΙΣ ΕΙΣΑΓΩΓΕΣ: καθαρή συνάρτηση, ίδια σε οθόνη και δοκιμή.
// ═══════════════════════════════════════════════════════════════════════════

/** Μία δαπάνη που έχει ήδη περάσει ο χρήστης: ΑΦΜ εκδότη και ακίνητο. */
export interface PastFiling { afm: string | null; propertyId: string | null }

export interface PropertySuggestion { propertyId: string | null; why: 'only' | 'history' | null }

const norm = (afm: string | null | undefined): string => String(afm ?? '').replace(/\s+/g, '').replace(/^EL/i, '');

export function suggestProperty(afm: string, properties: readonly { id: string }[], past: readonly PastFiling[]): PropertySuggestion {
  if (properties.length === 1) return { propertyId: properties[0].id, why: 'only' };
  const key = norm(afm);
  if (!key || properties.length === 0) return { propertyId: null, why: null };
  const live = new Set(properties.map(p => p.id));
  const seen = new Set<string>();
  for (const f of past) {
    if (f.propertyId && live.has(f.propertyId) && norm(f.afm) === key) seen.add(f.propertyId);
  }
  return seen.size === 1 ? { propertyId: [...seen][0], why: 'history' } : { propertyId: null, why: null };
}
