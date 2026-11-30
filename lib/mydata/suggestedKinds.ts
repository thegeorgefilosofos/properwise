// ═══════════════════════════════════════════════════════════════════════════
// ΠΡΟΤΕΙΝΟΜΕΝΑ ΕΙΔΗ ΓΙΑ ΤΗΝ ΟΘΟΝΗ «Πάροχοι» (Γ1, απόφαση ιδιοκτήτη 29/11/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΠΡΟΤΑΣΗ, ΟΧΙ ΣΦΡΑΓΙΔΑ. Τα chips της οθόνης ξεκινούν από εδώ και ο άνθρωπος
// τα διορθώνει πριν πατήσει «Επαλήθευσα». Τίποτα από εδώ δεν μετρά στην
// ταξινόμηση: μετρά μόνο ό,τι γράφτηκε στο provider_verifications.
// Κλειδί το όνομα του μητρώου (lib/mydata/providers.ts), ώστε να μη γράφονται
// ΑΦΜ με το χέρι· το providers.test.ts ελέγχει ότι κάθε όνομα βρίσκει πάροχο.
// ═══════════════════════════════════════════════════════════════════════════
import type { Provider, ProviderKind } from './providers';

const ENERGY: ProviderKind[] = ['electricity', 'gas'];

export const SUGGESTED_KINDS: Readonly<Record<string, readonly ProviderKind[]>> = {
  'ΔΕΗ': ENERGY, 'Ήρων': ENERGY, 'Protergia': ENERGY, 'Enerwave': ENERGY, 'ZeniΘ': ENERGY, 'NRG': ENERGY, 'Volton': ENERGY,
  'Telekom': ['telecom'], 'Vodafone': ['telecom'], 'Nova': ['telecom'], 'Inalan': ['telecom'],
  'ΕΥΔΑΠ': ['water'], 'ΕΥΑΘ': ['water'],
};

/** Το όνομα του μητρώου ξεκινά με το κλειδί («Protergia (METLEN)» → «Protergia»). */
export function suggestedKinds(p: Pick<Provider, 'name'>): ProviderKind[] {
  const key = Object.keys(SUGGESTED_KINDS).find(k => p.name === k || p.name.startsWith(`${k} `));
  return key ? [...SUGGESTED_KINDS[key]] : [];
}
