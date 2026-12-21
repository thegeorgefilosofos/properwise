'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΑΡΙΘΜΟΣ ΠΡΙΝ ΑΠΟ ΤΟ ΓΡΑΦΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο χρήστης ρωτά «πόσο;» πριν ρωτήσει «πώς πήγε;». Η απάντηση μπαίνει πάνω από
// τη γραμμή, μεγάλη και με ψηφία ίσου πλάτους. Δίπλα της η διαφορά με το
// πρόσημό της («+4,2% vs πέρσι»). Το πράσινο και το κόκκινο λένε ΜΟΝΟ το
// πρόσημο· η λέξη δίπλα λέει με τι συγκρίνεται, ώστε το χρώμα να μη μένει
// ποτέ μόνο του.
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import { T } from '@/components/tokens';
import { deltaPct } from './scale';
import { Spark } from './Spark';

export function StatTile({ label, value, delta, vs, note, spark, sparkLabel }: {
  label: ReactNode;
  /** Το ποσό, ήδη μορφοποιημένο από τον μορφοποιητή του. */
  value: ReactNode;
  /** Η μεταβολή σε ποσοστό (4,2 σημαίνει +4,2%). */
  delta?: number | null;
  /** Με τι συγκρίνεται η μεταβολή: «πέρσι», «από το 2016». */
  vs?: string;
  /** Μία γραμμή κάτω από τον αριθμό. */
  note?: ReactNode;
  /** Μια γρήγορη τάση στα δεξιά, χωρίς άξονες. */
  spark?: readonly number[];
  sparkLabel?: string;
}) {
  const sign = delta == null || !Number.isFinite(delta) ? null : delta > 0 ? 'pos' : delta < 0 ? 'neg' : 'zero';
  return (
    <div className="ch-stat">
      <div className="ch-stat-main">
        <span className="ch-stat-label">{label}</span>
        <span className="ch-stat-row">
          <span className="ch-stat-value">{value}</span>
          {sign && (
            <span className="ch-stat-delta" data-sign={sign}>
              {deltaPct(delta!)}{vs ? <span className="ch-stat-vs">{` vs ${vs}`}</span> : null}
            </span>
          )}
        </span>
        {note != null && note !== false && <span className="ch-stat-note">{note}</span>}
      </div>
      {spark && spark.length > 1 && <Spark values={spark} label={sparkLabel} />}
      <style>{STAT_CSS}</style>
    </div>
  );
}

const STAT_CSS = `
  .ch-stat { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; min-width: 0; margin-bottom: 12px; }
  .ch-stat-main { display: grid; gap: 2px; min-width: 0; }
  .ch-stat-label { font-family: ${T.font.sans}; font-size: var(--fs-xs); line-height: 1.4; color: var(--text-tertiary); }
  .ch-stat-row { display: flex; align-items: baseline; flex-wrap: wrap; column-gap: 10px; row-gap: 2px; min-width: 0; }
  .ch-stat-value {
    font-family: ${T.font.num}; font-variant-numeric: tabular-nums; font-weight: 700; letter-spacing: -0.01em;
    font-size: 24px; line-height: 1.15; color: var(--text-primary); white-space: nowrap;
  }
  .ch-stat-delta { font-family: ${T.font.num}; font-variant-numeric: tabular-nums; font-size: var(--fs-sm); font-weight: 600; white-space: nowrap; }
  .ch-stat-delta[data-sign='pos'] { color: var(--positive); }
  .ch-stat-delta[data-sign='neg'] { color: var(--negative); }
  .ch-stat-delta[data-sign='zero'] { color: var(--text-secondary); }
  .ch-stat-vs { font-family: ${T.font.sans}; font-weight: 400; color: var(--text-tertiary); }
  .ch-stat-note { font-family: ${T.font.sans}; font-size: var(--fs-xs); line-height: 1.45; color: var(--text-tertiary); text-wrap: pretty; }
`;
