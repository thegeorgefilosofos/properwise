// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΧΡΩΜΑΤΑ ΤΗΣ ΚΑΡΤΑΣ ΚΟΙΝΟΠΟΙΗΣΗΣ (/og/[slug])
// ─────────────────────────────────────────────────────────────────────────
// Το app/og/frame.tsx διάβαζε στην εκτέλεση ολόκληρο το app/globals.css
// (811 KB) για λίγα χρώματα. Ο ανιχνευτής αρχείων του Next το έβαζε έτσι στο
// πακέτο της συνάρτησης σε κάθε ανάπτυξη (npm run perf:server, #730). Το Satori
// θέλει κυριολεκτικό χρώμα, όχι μεταβλητή CSS, όπως το meta του
// lib/core/themeColor.ts. Το lib/core/ogColors.test.ts κρατά κάθε τιμή ίδια με
// την πρώτη δήλωση του token της στο app/globals.css.
//
// ΦΩΤΕΙΝΗ, ΟΠΩΣ Η ΑΡΧΙΚΗ (20/12/2026). Η κάρτα ήταν στο σκούρο ναυτικό της
// παλιάς βιτρίνας (--mkt-*) ενώ το δημόσιο site ανοίγει φωτεινό από 06/12/2026
// (lib/core/pubMode.ts). Οποιος άνοιγε τον σύνδεσμο έβλεπε άλλη μάρκα από
// εκείνη της προεπισκόπησης. Οι τιμές είναι πια τα tokens του φωτεινού θέματος.
// ═══════════════════════════════════════════════════════════════════════════
export const OG_COLORS = {
  base: '#f1f4f9',      // --bg-base
  surface: '#ffffff',   // --bg-surface
  text: '#0f1b2e',      // --text-primary
  muted: '#3f4b60',     // --text-secondary
  faint: '#536075',     // --text-tertiary
  border: '#d3dae3',    // --border-default
  accent: '#1356c2',    // --accent
} as const;

/**
 * Το `color-mix(in srgb, a p%, b)` του CSS, για το Satori που δεν το ξέρει.
 * Καμία νέα απόχρωση: μόνο ανάμειξη δύο tokens, όπως κάνει η ίδια η σελίδα.
 */
export function mixHex(a: string, p: number, b: string): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map(i => Math.round(ch(a, i) * p + ch(b, i) * (1 - p)).toString(16).padStart(2, '0')).join('');
}
