// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΑ ΚΑΤΑΧΩΡΙΣΗ ΠΑΕΙ ΣΕ ΠΟΙΟ ΑΚΙΝΗΤΟ
// ─────────────────────────────────────────────────────────────────────────
// Η σειρά: (1) ό,τι απάντησε ο ιδιοκτήτης την προηγούμενη φορά (πίνακας
// `stay_listing_links`)· (2) όνομα ακινήτου ίδιο με την καταχώρηση, ή το ένα
// μέσα στο άλλο, σε ΕΝΑ μόνο ακίνητο· (3) μία καταχώρηση και ένα βραχυχρόνιο
// ακίνητο. Οτιδήποτε άλλο ρωτιέται: λάθος ακίνητο σημαίνει λάθος Ε2.
// ═══════════════════════════════════════════════════════════════════════════
import { normHeader } from './platformCsv';

export interface ListingProperty { id: string; name: string; shortTerm: boolean }
export interface ListingMatch { propertyId: string | null; how: 'remembered' | 'name' | 'only' | null }

/** Το κλειδί της απάντησης που θυμόμαστε: κανάλι και όνομα, χωρίς τόνους και κενά. */
export const listingKey = (channel: string, listing: string): string => `${channel}:${normHeader(listing)}`;

export function matchListings(
  channel: string, listings: readonly string[], props: readonly ListingProperty[],
  remembered: Readonly<Record<string, string>>,
): Record<string, ListingMatch> {
  const out: Record<string, ListingMatch> = {};
  const ids = new Set(props.map(p => p.id));
  const short = props.filter(p => p.shortTerm);
  const unique = [...new Set(listings)];
  for (const l of unique) {
    const saved = remembered[listingKey(channel, l)];
    if (saved && ids.has(saved)) { out[l] = { propertyId: saved, how: 'remembered' }; continue; }
    const n = normHeader(l);
    const exact = props.filter(p => normHeader(p.name) === n);
    const partial = n ? props.filter(p => { const pn = normHeader(p.name); return !!pn && (pn.includes(n) || n.includes(pn)); }) : [];
    const hit = exact.length === 1 ? exact : exact.length === 0 && partial.length === 1 ? partial : [];
    if (hit.length === 1) { out[l] = { propertyId: hit[0].id, how: 'name' }; continue; }
    if (unique.length === 1 && short.length === 1) { out[l] = { propertyId: short[0].id, how: 'only' }; continue; }
    out[l] = { propertyId: null, how: null };
  }
  return out;
}
