// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΧΡΩΜΑΤΑ ΤΗΣ ΚΑΡΤΑΣ ΚΟΙΝΟΠΟΙΗΣΗΣ (/og/[slug])
// ─────────────────────────────────────────────────────────────────────────
// Το app/og/frame.tsx διάβαζε στην εκτέλεση ολόκληρο το app/globals.css
// (811 KB) για αυτά τα επτά χρώματα. Ο ανιχνευτής αρχείων του Next το έβαζε
// έτσι στο πακέτο της συνάρτησης σε κάθε ανάπτυξη (npm run perf:server, #730).
// Το Satori θέλει κυριολεκτικό χρώμα, όχι μεταβλητή CSS, όπως το meta του
// lib/core/themeColor.ts. Οι τιμές είναι τα --mkt-* του app/globals.css και το
// lib/core/ogColors.test.ts τις κρατά ίδιες με την πηγή.
// ═══════════════════════════════════════════════════════════════════════════
export const OG_COLORS = {
  bg: '#070b12',        // --mkt-bg-base
  mid: '#0a1120',       // --mkt-space-mid
  elevated: '#16202f',  // --mkt-bg-elevated
  text: '#eef2f7',      // --mkt-text-primary
  muted: '#bcc6d3',     // --mkt-text-secondary
  faint: '#9aa6b7',     // --mkt-text-tertiary
  accent: '#8ab4f8',    // --mkt-accent
} as const;

/**
 * ΤΟ ΦΩΤΕΙΝΟ ΧΑΡΤΙ ΤΗΣ ΑΡΧΙΚΗΣ, ΓΙΑ ΤΗΝ ΚΑΡΤΑ ΤΗΣ (/og/home, /og/en-home).
 * Το hero της αρχικής είναι μελάνι σε φωτεινό χαρτί με αξονομετρικό σχέδιο
 * (app/HomeStyles.tsx)· η κάρτα κοινοποίησής του φοράει τα ίδια tokens του
 * φωτεινού θέματος του app/globals.css. Το ogColors.test.ts τα κρατά ίδια.
 */
export const OG_LIGHT = {
  paper: '#f1f4f9',    // --bg-base
  surface: '#ffffff',  // --bg-surface
  ink: '#0f1b2e',      // --text-primary
  muted: '#3f4b60',    // --text-secondary
  faint: '#536075',    // --text-tertiary
  border: '#d3dae3',   // --border-default
  accent: '#1356c2',   // --accent
  onAccent: '#ffffff', // --on-tone
} as const;
