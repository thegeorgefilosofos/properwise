// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΓΕΜΙΣΕΙΣ ΤΩΝ SVG ΓΡΑΦΗΜΑΤΩΝ: ΜΙΑ ΗΠΙΑ ΔΙΑΒΑΘΜΙΣΗ ΜΕΣΑ ΣΤΟ ΣΗΜΑΔΙ
// ─────────────────────────────────────────────────────────────────────────
// Τα γραφήματα του δανείου και της απόδοσης έγραφαν δικές τους διαβαθμίσεις
// (`roiArea`, `donutCap`, `barCap`, `dualAreaA`, `euriborFill`), σε μπλε του
// σήματος και με «λάμψη» κάτω από τη γραμμή. Εδώ ζουν δύο, σε μελάνι: η ράβδος
// (από τον τόνο της σε λίγο πιο ήπιο) και η περιοχή κάτω από μια γραμμή (από
// ~12% σε διάφανο). Η εξαίρεση του ιδιοκτήτη (14/12/2026) επιτρέπει διαβάθμιση
// ΜΟΝΟ μέσα σε σημάδια γραφήματος· ο φύλακας scripts/guard-gradients.mjs
// αφήνει μόνο αυτό το αρχείο και το marks.ts.
//
// Το `id` το δίνει ο καλών (με `useId`), ώστε δύο γραφήματα στην ίδια οθόνη
// να μη μοιράζονται όνομα.
// ═══════════════════════════════════════════════════════════════════════════

/** Κάθετη γέμιση ράβδου: ο τόνος πάνω, λίγο πιο ήπιος στη βάση. */
export function BarFill({ id, color }: { id: string; color: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={color} />
      <stop offset="100%" stopColor={`color-mix(in srgb, ${color} 76%, var(--bg-surface))`} />
    </linearGradient>
  );
}

/** Περιοχή κάτω από γραμμή: αχνό πέπλο του τόνου που σβήνει προς τη βάση. */
export function AreaFill({ id, color }: { id: string; color: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={color} stopOpacity="0.12" />
      <stop offset="100%" stopColor={color} stopOpacity="0" />
    </linearGradient>
  );
}

/** Διαγώνια γέμιση τόξου (το δαχτυλίδι κεφαλαίου/τόκων). */
export function ArcFill({ id, color }: { id: string; color: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor={color} />
      <stop offset="100%" stopColor={`color-mix(in srgb, ${color} 78%, var(--bg-surface))`} />
    </linearGradient>
  );
}

/** Το μελάνι της εστίασης στα SVG γραφήματα (ίδιο με το --chart-ink). */
export const INK = 'var(--text-primary)';
/** Το ουδέτερο πλαίσιο στα SVG γραφήματα (ίδιο με το --chart-out). */
export const OUT = 'var(--series-out)';
