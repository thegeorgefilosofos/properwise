import { athensToday } from '@/lib/core/time';
import { localHref } from '@/lib/i18n/paths';
import { AXO_BODY, AXO_VIEWBOX } from './HomeAxoSvg';
import type { HomeCopy } from './homeCopy';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΣΧΕΔΙΟ ΤΟΥ HERO (αρχική C, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το σχέδιο είναι SVG χωρίς χρώμα (app/HomeAxoSvg.ts): αλλάζει θέμα μαζί με τη
// σελίδα. Ως 26/12/2026 εδώ ζούσαν και δύο οθόνες της εφαρμογής ζωγραφισμένες σε
// HTML (ένα «παράθυρο» και ένα τηλέφωνο). Τη θέση τους πήραν πραγματικά
// στιγμιότυπα (app/HomePhones.tsx), οπότε η αρχική δεν υπόσχεται οθόνη που δεν
// υπάρχει. Οι λέξεις έρχονται από το `HomeCopy` (app/homeCopy.ts).
// ═══════════════════════════════════════════════════════════════════════════

/** Η χρονιά των ετικετών της αρχικής («ΕΝΦΙΑ 2026»), της Αθήνας, μία φορά ανά απόδοση. */
export function homeFigures() {
  return { year: Number(athensToday().slice(0, 4)) };
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΦΥΛΛΟ ΣΧΕΔΙΟΥ: ΤΟ ΑΞΟΝΟΜΕΤΡΙΚΟ
// ─────────────────────────────────────────────────────────────────────────
// ΜΟΝΟ ΤΟ ΣΧΕΔΙΟ (κριτική 10/12/2026). Το υπόμνημα με τον ΕΝΦΙΑ και την προθεσμία
// έφυγε: τα ίδια ποσά έδειχνε το πάνελ μία οθόνη πιο κάτω. Ούτε ετικέτα
// «Αξονομετρικό · οδός»: το σχέδιο εξηγεί τον εαυτό του.
// ═══════════════════════════════════════════════════════════════════════════
export function HeroSheet({ c }: { c: HomeCopy }) {
  return (
    <figure className="hc-sheet" aria-label={c.drawing.figure}>
      <div className="hc-draw" aria-hidden="true">
        <svg className="hc-axo" viewBox={AXO_VIEWBOX} preserveAspectRatio="xMidYMid meet" focusable="false" dangerouslySetInnerHTML={{ __html: AXO_BODY }} />
      </div>
    </figure>
  );
}

export const methodHref = (c: HomeCopy) => (c.locale === 'en' ? c.proof.link[0] : localHref('el', c.proof.link[0]));
