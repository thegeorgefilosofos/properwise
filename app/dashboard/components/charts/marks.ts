// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΗΜΑΔΙΑ ΤΩΝ ΓΡΑΦΗΜΑΤΩΝ, ΓΡΑΜΜΕΝΑ ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Κάθε γράφημα της εφαρμογής έγραφε δικό του χρώμα, δική του γωνία και δική
// του διαβάθμιση: η πρόβλεψη σε μελάνι με γραμμή καθαρού πάνω στις στήλες, οι
// επισκέπτες σε μπλε του σήματος, η απόδοση με «λάμψη» κάτω από τη γραμμή, το
// δάνειο με τρεις διαφορετικές διαβαθμίσεις. Εδώ ζουν ΜΙΑ φορά:
//
//   · ΤΟΝΟΙ. Έσοδο πράσινο, έξοδο ουδέτερο, εστίαση σε μελάνι. Κανένα μπλε
//     (μένει στην κύρια ενέργεια) και κανένα κόκκινο πανικού.
//   · ΒΑΘΟΣ ΧΩΡΙΣ 3D. Η ράβδος έχει στρογγυλή κορυφή, μια ήπια διαβάθμιση
//     ΜΕΣΑ στο σημάδι και μια μαλακή σκιά στο χρώμα της. Το πραγματικό 3D
//     δυσκολεύει την ανάγνωση (η πλάγια έδρα μοιάζει με δεύτερη ράβδο).
//   · ΚΙΝΗΣΗ. Οι ράβδοι μεγαλώνουν από τη βάση, μία μία. Με λιγότερη κίνηση,
//     από τη συσκευή ή από τις Ρυθμίσεις, εμφανίζονται κατευθείαν.
//
// Η ΔΙΑΒΑΘΜΙΣΗ ΖΕΙ ΜΟΝΟ ΕΔΩ. Η εξαίρεση του ιδιοκτήτη (14/12/2026) επιτρέπει
// ήπια διαβάθμιση μέσα στα σημάδια των γραφημάτων και πουθενά αλλού· ο φύλακας
// scripts/guard-gradients.mjs αφήνει μόνο αυτό το αρχείο και το fills.tsx.
// ═══════════════════════════════════════════════════════════════════════════
import { T } from '@/components/tokens'

/** Ο ρόλος ενός σημαδιού, όχι το χρώμα του. */
export type ChartTone = 'pos' | 'out' | 'ink' | 'soft'

/** Το χρώμα κάθε ρόλου, από τα tokens του `[data-chart]` (app/globals.css). */
export const TONE: Record<ChartTone, string> = {
  pos: 'var(--chart-pos)',
  out: 'var(--chart-out)',
  ink: 'var(--chart-ink)',
  soft: 'var(--chart-soft)',
}

/**
 * Τα κοινά φύλλα στυλ: ράβδος, υπόμνημα, πλέγμα, κίνηση. Κάθε γράφημα τα
 * φέρνει μαζί του (`<style>{CHART_CSS}</style>`)· οι κανόνες είναι ίδιοι, οπότε
 * δύο γραφήματα στην ίδια οθόνη δεν διαφωνούν ποτέ.
 */
export const CHART_CSS = `
  [data-chart] .ch-sw { display: inline-block; width: 10px; height: 10px; border-radius: ${T.radius.hair}px; flex-shrink: 0; background: var(--ch-c); }
  [data-chart] .ch-sw-line { display: inline-block; width: 14px; height: 2px; border-radius: 1px; flex-shrink: 0; background: var(--ch-c); }
  [data-chart] .ch-legend {
    list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 16px;
    font-family: ${T.font.sans}; font-size: var(--fs-xs); color: var(--text-secondary);
  }
  [data-chart] .ch-legend li { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }

  [data-chart] .ch-bar {
    position: relative; display: block; width: 100%; min-height: 2px;
    border-radius: ${T.radius.xs}px ${T.radius.xs}px ${T.radius.hair}px ${T.radius.hair}px;
    background: linear-gradient(180deg, var(--ch-c) 0%, color-mix(in srgb, var(--ch-c) 76%, var(--bg-surface)) 100%);
    box-shadow: 0 1px 1px color-mix(in srgb, var(--shadow-ink) 8%, transparent), 0 6px 14px -8px var(--ch-c);
    transform-origin: 50% 100%;
    transition: height .45s ${T.ease.standard}, opacity .2s ${T.ease.standard}, filter .2s ${T.ease.standard};
    animation: ch-grow .6s ${T.ease.emphasized} both;
    animation-delay: calc(var(--ch-i, 0) * 28ms);
  }
  [data-chart] .ch-hbar {
    position: absolute; left: 0; top: 0; bottom: 0; display: block; min-width: 2px;
    border-radius: ${T.radius.hair}px ${T.radius.xs}px ${T.radius.xs}px ${T.radius.hair}px;
    background: linear-gradient(90deg, color-mix(in srgb, var(--ch-c) 76%, var(--bg-surface)) 0%, var(--ch-c) 100%);
    box-shadow: 0 1px 1px color-mix(in srgb, var(--shadow-ink) 8%, transparent), 6px 0 14px -10px var(--ch-c);
    transform-origin: 0 50%;
    transition: width .45s ${T.ease.standard}, opacity .2s ${T.ease.standard};
    animation: ch-grow-x .6s ${T.ease.emphasized} both;
    animation-delay: calc(var(--ch-i, 0) * 28ms);
  }
  [data-chart] .ch-stack {
    display: flex; flex-direction: column; gap: 2px; min-height: 2px; overflow: hidden;
    border-radius: ${T.radius.xs}px ${T.radius.xs}px ${T.radius.hair}px ${T.radius.hair}px;
    box-shadow: 0 1px 1px color-mix(in srgb, var(--shadow-ink) 8%, transparent);
    transform-origin: 50% 100%;
    animation: ch-grow .6s ${T.ease.emphasized} both;
    animation-delay: calc(var(--ch-i, 0) * 28ms);
  }
  [data-chart] .ch-seg { min-height: 0; background: linear-gradient(180deg, var(--ch-c) 0%, color-mix(in srgb, var(--ch-c) 84%, var(--bg-surface)) 100%); }
  @keyframes ch-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
  @keyframes ch-grow-x { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @media (prefers-reduced-motion: reduce) {
    [data-chart] .ch-bar, [data-chart] .ch-hbar, [data-chart] .ch-stack { animation: none; transition: none; }
  }
  :root[data-motion="reduce"] [data-chart] .ch-bar, :root[data-motion="reduce"] [data-chart] .ch-hbar, :root[data-motion="reduce"] [data-chart] .ch-stack { animation: none; transition: none; }
  @media (forced-colors: active) {
    [data-chart] .ch-bar, [data-chart] .ch-hbar, [data-chart] .ch-seg, [data-chart] .ch-sw { background: CanvasText; box-shadow: none; }
  }
`

/** Η μεταβλητή χρώματος ενός σημαδιού, για `style`. */
export const toneVar = (t: ChartTone) => ({ ['--ch-c' as string]: TONE[t] })
