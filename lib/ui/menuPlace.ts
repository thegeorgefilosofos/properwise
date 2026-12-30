// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΥ ΑΝΟΙΓΕΙ ΕΝΑ ΜΕΝΟΥ: ΚΑΤΩ ΑΝ ΧΩΡΑ, ΑΛΛΙΩΣ ΕΠΑΝΩ
// ─────────────────────────────────────────────────────────────────────────
// ΜΕΤΡΗΜΕΝΟ στα 390 (εικονικοί πελάτες, 30/12/2026): το «⋯» μιας δαπάνης χαμηλά στη
// λίστα άνοιγε πίσω από την κάτω μπάρα και το «Επεξεργασία» έπεφτε κάτω από τη
// «Σάρωση». Στη Λογιστική το τελευταίο από τα δέκα δεν φαινόταν ούτε με κύλιση.
// Ο χώρος μετριέται ανάμεσα στις δύο μπάρες, όχι ανάμεσα στις άκρες της οθόνης.
// ═══════════════════════════════════════════════════════════════════════════

export interface MenuSpace {
  /** Το κουμπί που ανοίγει το μενού. */
  button: { top: number; bottom: number };
  /** Το φυσικό ύψος του μενού. */
  height: number;
  /** Από πού ως πού φαίνεται κάτι: κάτω από την πάνω μπάρα, πάνω από την κάτω. */
  from: number;
  to: number;
  gap: number;
  edge: number;
}

export function menuPlace(s: MenuSpace): { top: number; maxHeight: number; up: boolean } {
  const below = s.to - s.edge - (s.button.bottom + s.gap);
  const above = s.button.top - s.gap - (s.from + s.edge);
  const up = s.height > below && above > below;
  const maxHeight = Math.max(0, up ? above : below);
  return { up, maxHeight, top: up ? s.button.top - s.gap - Math.min(s.height, maxHeight) : s.button.bottom + s.gap };
}

/** Τα όρια της οθόνης χωρίς τις μπάρες που κάθονται πάνω στο περιεχόμενο. */
export function visibleBand(viewH: number, bars: { top?: { bottom: number; height: number } | null; bottom?: { top: number; height: number } | null }): { from: number; to: number } {
  return {
    from: bars.top && bars.top.height > 0 ? Math.max(0, bars.top.bottom) : 0,
    to: bars.bottom && bars.bottom.height > 0 ? Math.min(viewH, bars.bottom.top) : viewH,
  };
}
