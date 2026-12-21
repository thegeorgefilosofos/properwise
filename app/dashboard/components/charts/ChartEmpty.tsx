'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΓΡΑΦΗΜΑ ΧΩΡΙΣ ΓΡΑΜΜΗ: ΦΟΡΤΩΝΕΙ, ΑΔΕΙΟ, ΣΦΑΛΜΑ, ΣΤΟ ΙΔΙΟ ΥΨΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Τα γραφήματα με λιγότερα από δύο σημεία επέστρεφαν `null`: η κάρτα
// μάζευε, ο τίτλος έμενε μόνος του και ό,τι ήταν από κάτω ανέβαινε. Εδώ η
// θέση κρατά το ύψος του γραφήματος (ενότητα 180, κεντρικό 320) με τους ίδιους
// οδηγούς-χάρακες και μία πρόταση στη μέση. Τίποτα δεν αναπηδά όταν έρθουν
// τα σημεία.
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import { CHART_H, type ChartSize } from './scale';

export function ChartEmpty({ state = 'empty', size = 'module', children }: {
  state?: 'loading' | 'empty' | 'error';
  size?: ChartSize;
  /** Η πρόταση στη μέση. Στο «φορτώνει» δεν γράφεται τίποτα. */
  children?: ReactNode;
}) {
  return (
    <div className="ch-empty" data-chart="empty" data-state={state} style={{ height: CHART_H[size] }}
      role={state === 'loading' ? undefined : 'status'} aria-busy={state === 'loading' || undefined}>
      <span className="ch-empty-rule" style={{ top: '25%' }} aria-hidden="true" />
      <span className="ch-empty-rule" style={{ top: '50%' }} aria-hidden="true" />
      <span className="ch-empty-rule" style={{ top: '75%' }} aria-hidden="true" />
      {state !== 'loading' && children != null && <p className="ch-empty-text">{children}</p>}
      <style>{EMPTY_CSS}</style>
    </div>
  );
}

const EMPTY_CSS = `
  .ch-empty { position: relative; display: grid; place-items: center; width: 100%; box-sizing: border-box; }
  .ch-empty-rule { position: absolute; left: 0; right: 0; height: 0; border-top: 1px solid var(--chart-grid); pointer-events: none; }
  .ch-empty[data-state='loading'] .ch-empty-rule { animation: ch-empty-pulse 1.4s ease-in-out infinite alternate; }
  .ch-empty-text {
    position: relative; margin: 0; padding: 4px 12px; max-width: 32ch; text-align: center; text-wrap: pretty;
    font-size: var(--fs-sm); line-height: 1.45; color: var(--text-tertiary); background: var(--bg-surface);
  }
  .ch-empty[data-state='error'] .ch-empty-text { color: var(--text-secondary); }
  @keyframes ch-empty-pulse { from { opacity: .35; } to { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .ch-empty[data-state='loading'] .ch-empty-rule { animation: none; } }
  :root[data-motion="reduce"] .ch-empty[data-state='loading'] .ch-empty-rule { animation: none; }
`;
