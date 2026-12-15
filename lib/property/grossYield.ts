// ═══ Η ΜΕΙΚΤΗ ΑΠΟΔΟΣΗ ΤΗΣ ΦΟΡΜΑΣ ΤΟΥ ΑΚΙΝΗΤΟΥ ══════════════════════════════
// Δώδεκα μισθώματα επί την αξία· η εμπορική όταν υπάρχει, αλλιώς η
// αντικειμενική (καθρέφτης του resolveValue). Επιστρέφει και ΠΟΙΑ αξία
// μέτρησε, γιατί η ίδια απόδοση λέει άλλο πράγμα επί της μιας ή της άλλης.
//
// ΚΑΜΙΑ ΕΞΑΡΤΗΣΗ ΑΠΟ ΚΑΤΑΣΤΑΣΗ Ή ΦΟΡΟ: η γραμμή της απόδοσης φαίνεται και
// όταν η κάρτα του φόρου δεν βγαίνει.
// ═══════════════════════════════════════════════════════════════════════════

export type YieldBasis = 'market' | 'objective';

export function grossYieldOf(p: { rent: number | null; value: number | null; objValue: number | null }):
  { pct: number; basis: YieldBasis; annualRent: number; base: number } | null {
  if (p.rent == null) return null;
  const basis: YieldBasis = p.value != null ? 'market' : 'objective';
  const base = p.value ?? p.objValue;
  if (base == null || !(base > 0)) return null;
  const annualRent = p.rent * 12;
  return { pct: (annualRent / base) * 100, basis, annualRent, base };
}
