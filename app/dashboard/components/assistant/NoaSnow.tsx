'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΧΙΟΝΙ ΓΥΡΩ ΑΠΟ ΤΗ ΣΦΑΙΡΑ, ΜΟΝΟ ΤΙΣ ΓΙΟΡΤΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Το ίδιο πνεύμα με το εορταστικό reel: λίγες νιφάδες, μερικές χρυσές και
// τρία-τέσσερα μικρά χρυσά αστέρια, που πέφτουν αργά ΠΙΣΩ από τη σφαίρα.
//
// ΤΑ ΟΡΙΑ ΤΟΥ, ΓΡΑΜΜΕΝΑ ΣΤΗ ΔΙΑΤΑΞΗ ΚΑΙ ΟΧΙ ΣΤΗΝ ΠΡΟΣΟΧΗ:
//  · Το στρώμα τελειώνει ΑΚΡΙΒΩΣ στην κάτω ακμή της σφαίρας και κόβει ό,τι
//    βγαίνει έξω του (`overflow: hidden`). Ο χαιρετισμός, οι ερωτήσεις και το
//    πεδίο γραφής είναι από κάτω: καμία νιφάδα δεν φτάνει ποτέ σε κείμενο.
//  · `pointer-events: none` και `aria-hidden`: δεν πατιέται, δεν διαβάζεται.
//  · Κανένα z-index: το στρώμα γράφεται πρώτο και η σφαίρα από πάνω του.
//  · Μόνο `transform` και `opacity` κινούνται, είκοσι μικρά στοιχεία: ο
//    συνθέτης του περιηγητή τα κάνει χωρίς νέα διάταξη ή ζωγραφική.
//  · Χωρίς διαβαθμίσεις: η μόνη διαβάθμιση της Νόας είναι η ίδια η σφαίρα.
//    Οι νιφάδες είναι κύκλοι και αστέρια σε ένα χρώμα το καθένα.
//  · Με «λιγότερη κίνηση» οι νιφάδες στέκονται, σκόρπιες, χωρίς να πέφτουν.
//  · Μόνο από 15/12 ως 7/1, με ημερομηνία Αθήνας (lib/seasonal/christmas.ts).
//
// ΣΤΑΘΕΡΕΣ ΘΕΣΕΙΣ, ΟΧΙ Math.random. Ιδια εικόνα σε κάθε άνοιγμα, σε διακομιστή
// και περιηγητή· και ντετερμινιστικά στιγμιότυπα για τους σαρωτές.
// ═══════════════════════════════════════════════════════════════════════════
import type { CSSProperties } from 'react';
import { isChristmasSeason } from '@/lib/seasonal/christmas';

type Kind = 'snow' | 'gold' | 'star';
/** x: θέση στο πλάτος (%) · y: θέση όταν στέκεται (%) · s: μέγεθος · d: διάρκεια (s) · t: καθυστέρηση (s) · dx: πλάγια μετατόπιση · o: αδιαφάνεια */
interface Flake { k: Kind; x: number; y: number; s: number; d: number; t: number; dx: number; o: number }

const FLAKES: readonly Flake[] = [
  { k: 'snow', x: 4, y: 22, s: 4, d: 11, t: -2, dx: 10, o: 0.7 },
  { k: 'gold', x: 10, y: 64, s: 3, d: 13, t: -9, dx: -8, o: 0.9 },
  { k: 'star', x: 16, y: 30, s: 12, d: 15, t: -5, dx: 6, o: 0.96 },
  { k: 'snow', x: 22, y: 82, s: 3, d: 9, t: -6, dx: -6, o: 0.6 },
  { k: 'snow', x: 28, y: 12, s: 5, d: 12, t: -11, dx: 8, o: 0.55 },
  { k: 'gold', x: 33, y: 48, s: 4, d: 10, t: -3, dx: 6, o: 0.85 },
  { k: 'snow', x: 38, y: 92, s: 2, d: 8, t: -4, dx: -4, o: 0.6 },
  { k: 'snow', x: 44, y: 6, s: 3, d: 14, t: -8, dx: -10, o: 0.55 },
  { k: 'star', x: 50, y: 2, s: 9, d: 16, t: -12, dx: -4, o: 0.9 },
  { k: 'gold', x: 56, y: 36, s: 2, d: 11, t: -10, dx: 4, o: 0.8 },
  { k: 'snow', x: 61, y: 58, s: 3, d: 10, t: -1, dx: 8, o: 0.65 },
  { k: 'gold', x: 67, y: 18, s: 3, d: 12, t: -7, dx: -6, o: 0.9 },
  { k: 'snow', x: 72, y: 86, s: 4, d: 11, t: -4, dx: 10, o: 0.6 },
  { k: 'star', x: 78, y: 50, s: 13, d: 17, t: -10, dx: -6, o: 0.96 },
  { k: 'snow', x: 84, y: 26, s: 5, d: 13, t: -2, dx: -8, o: 0.55 },
  { k: 'gold', x: 89, y: 72, s: 3, d: 9, t: -5, dx: 6, o: 0.85 },
  { k: 'snow', x: 94, y: 10, s: 3, d: 12, t: -9, dx: -6, o: 0.6 },
  { k: 'star', x: 7, y: 88, s: 8, d: 14, t: -13, dx: 4, o: 0.85 },
  { k: 'snow', x: 98, y: 46, s: 2, d: 10, t: -7, dx: -4, o: 0.6 },
  { k: 'star', x: 92, y: 4, s: 7, d: 15, t: -3, dx: -6, o: 0.85 },
];

/** Αστέρι τεσσάρων ακτίνων, σαν τη λάμψη του reel. */
const Star = () => (
  <svg viewBox="0 0 10 10" width="100%" height="100%" aria-hidden="true">
    <path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4Z" fill="currentColor" />
  </svg>
);

/**
 * Το στρώμα του χιονιού. Μπαίνει ΜΕΣΑ στη σκηνή της σφαίρας (`.pa-orb-stage`)
 * και ΠΡΙΝ από τη σφαίρα, ώστε εκείνη να ζωγραφίζεται από πάνω.
 */
export function NoaSnow({ now }: { now?: Date }) {
  if (!isChristmasSeason(now)) return null;
  return (
    <span className="pa-snow" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <span key={i} className="pa-flake" data-k={f.k}
          style={{ left: `${f.x}%`, width: f.s, height: f.s, '--snow-y': `${f.y}%`, '--snow-d': `${f.d}s`, '--snow-t': `${f.t}s`, '--snow-dx': `${f.dx}px`, '--snow-o': f.o } as CSSProperties}>
          {f.k === 'star' && <Star />}
        </span>
      ))}
    </span>
  );
}

/**
 * Το φύλλο του χιονιού. Καθολικό, με πρόθεμα `pa-` όπως όλη η Νόα.
 *
 * Η σκηνή (`.pa-orb-stage`) είναι ως 160 πλατύτερη από τη σφαίρα σε κάθε
 * πλευρά, ποτέ πλατύτερη από τη στήλη· το στρώμα πιάνει τη σκηνή και 48 ακόμη
 * από πάνω, με την κάτω ακμή του πάνω στην κάτω ακμή της σφαίρας. Κάθε νιφάδα ξεκινά πάνω
 * από το στρώμα και πέφτει ως κάτω, όσο το ύψος του, ενώ σβήνει στο τελευταίο
 * πέμπτο. Η καθυστέρηση είναι αρνητική: με το άνοιγμα, το χιόνι ήδη πέφτει.
 */
export const NOA_SNOW_CSS = `
  .pa-orb-stage{position:relative;display:flex;justify-content:center;width:min(100%,calc(var(--noa-orb, 200px) + 320px))}
  .pa-orb-stage > .pa-hero-orb{position:relative}
  .pa-snow{position:absolute;left:0;right:0;bottom:0;top:-48px;overflow:hidden;pointer-events:none;contain:strict;--snow-fall:calc(var(--noa-orb, 200px) + 64px);--snow-ink:var(--text-primary);--snow-gold:color-mix(in srgb,var(--warning) 78%,var(--bg-surface))}
  :root[data-mode="light"] .pa-snow{--snow-ink:var(--text-tertiary);--snow-gold:color-mix(in srgb,var(--warning) 88%,var(--text-primary))}
  .pa-flake{position:absolute;top:-12px;display:block;border-radius:50%;background:var(--snow-ink, var(--text-primary));opacity:0;will-change:transform,opacity;animation:pa-snow-fall var(--snow-d, 12s) linear var(--snow-t, 0s) infinite}
  .pa-flake[data-k="gold"]{background:var(--snow-gold, var(--warning))}
  .pa-flake[data-k="star"]{border-radius:0;background:none;color:var(--snow-gold, var(--warning));animation-name:pa-snow-star}
  .pa-flake > svg{display:block}
  @keyframes pa-snow-fall{
    0%{transform:translate3d(0,0,0);opacity:0}
    12%{opacity:var(--snow-o, 0.7)}
    78%{opacity:var(--snow-o, 0.7)}
    100%{transform:translate3d(var(--snow-dx, 0px),var(--snow-fall, 264px),0);opacity:0}
  }
  @keyframes pa-snow-star{
    0%{transform:translate3d(0,0,0) rotate(0deg) scale(.7);opacity:0}
    15%{opacity:var(--snow-o, 0.7)}
    50%{transform:translate3d(calc(var(--snow-dx, 0px) / 2),calc(var(--snow-fall, 264px) / 2),0) rotate(90deg) scale(1)}
    78%{opacity:var(--snow-o, 0.7)}
    100%{transform:translate3d(var(--snow-dx, 0px),var(--snow-fall, 264px),0) rotate(180deg) scale(.7);opacity:0}
  }
  /* ΛΙΓΟΤΕΡΗ ΚΙΝΗΣΗ: στέκονται σκόρπιες, στη θέση \`--snow-y\` της καθεμιάς. */
  @media (prefers-reduced-motion:reduce){.pa-flake{top:var(--snow-y, 50%);animation:none;opacity:var(--snow-o, 0.7)}}
`;
