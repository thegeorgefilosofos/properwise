'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΔΩΔΕΚΑ ΜΗΝΕΣ, ΕΝΑ ΠΟΣΟ Ο ΚΑΘΕΝΑΣ: Η ΓΡΑΜΜΗ ΑΝΑΓΝΩΣΗΣ ΠΑΝΩ ΑΠΟ ΤΟ ColumnChart
// ─────────────────────────────────────────────────────────────────────────
// Ηταν το components/MonthBars.tsx, με δικές του ράβδους. Τώρα οι ράβδοι, η
// κλίμακα και η εστίαση είναι του κοινού `ColumnChart`· εδώ μένει μόνο η
// κεφαλίδα που γίνεται οθόνη του γραφήματος: σε ηρεμία λέει τι δείχνει, με τον
// δείκτη ή την εστίαση πάνω σε στήλη λέει τον μήνα και το ποσό της. Η θέση
// και το ύψος δεν αλλάζουν, οπότε τίποτα δεν αναπηδά.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, type ReactNode } from 'react';
import { T, TT } from '@/components/tokens';
import { MONTHS_SHORT } from '@/lib/core/months';
import { feWhole } from '@/lib/core/format';
import { ColumnChart } from './ColumnChart';
import type { ChartTone } from './marks';

export interface MonthPoint {
  /** «2026-07» */
  key: string;
  /** «Ιούλιος 2026» */
  label: string;
  total: number;
}

export default function MonthColumns({
  points, currentKey, restLabel, right, readout, format, height = 116,
  avg, avgLabel = 'μέσος όρος', avgTail, valueKeys, tone = 'out', shortOf, name,
}: {
  points: readonly MonthPoint[];
  /** Ο μήνας της εστίασης: γεμάτος τόνος, οι άλλοι πιο ήπια. */
  currentKey?: string;
  /** Τι γράφει η γραμμή ανάγνωσης όσο δεν δείχνει κανείς τίποτα. */
  restLabel: ReactNode;
  /** Ο,τι κάθεται στο δεξί άκρο της κεφαλίδας. */
  right?: ReactNode;
  /** Τι γράφει η γραμμή ανάγνωσης πάνω από μια στήλη. Προεπιλογή: μήνας και ποσό. */
  readout?: (p: MonthPoint) => ReactNode;
  format: (n: number) => string;
  height?: number;
  /** Μέσος όρος: διακεκομμένη γραμμή στο ύψος του και το ποσό στο υπόμνημα. */
  avg?: number;
  avgLabel?: ReactNode;
  /** Ο,τι ακολουθεί το ποσό του μέσου όρου, π.χ. «σε 7 μήνες με δαπάνες». */
  avgTail?: ReactNode;
  /** Οι μήνες που γράφουν το ποσό τους πάνω από τη ράβδο. */
  valueKeys?: readonly string[];
  /** Ο ρόλος της σειράς: έσοδα σε πράσινο (`pos`), δαπάνες σε ουδέτερο (`out`). */
  tone?: ChartTone;
  /** Η σύντομη ετικέτα ενός μήνα (0 = Ιανουάριος). Προεπιλογή: ελληνικά. */
  shortOf?: (m: number) => string;
  /** Το όνομα του γραφήματος για τον αναγνώστη οθόνης. */
  name?: string;
}) {
  const [act, setAct] = useState<number | null>(null);
  const sel = act != null ? points[act] : null;
  const showAvg = avg != null && avg > 0;
  const cur = points.findIndex(p => p.key === currentKey);
  // Ο τρέχων μήνας σε μελάνι όταν η σειρά είναι ουδέτερη (δαπάνες). Στα
  // έσοδα όλες οι στήλες μένουν πράσινες και ο μήνας λέγεται με την τελεία.
  const focusTone: ChartTone = tone === 'out' ? 'ink' : tone;
  const labelled = (valueKeys ?? []).map(k => points.findIndex(p => p.key === k)).filter(i => i >= 0 && points[i].total > 0);
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12, minHeight: 20 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0 }} aria-live="polite">
          {sel
            ? (readout
              ? readout(sel)
              : <>
                  <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', fontFamily: T.font.sans, whiteSpace: 'nowrap' }}>{sel.label}</span>
                  <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{format(sel.total)}</span>
                </>)
            : <span style={TT.label}>{restLabel}</span>}
        </div>
        {(showAvg || right) && (
          <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            {showAvg && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>
                <span aria-hidden style={{ width: 16, flex: 'none', borderTop: '1.5px dashed var(--text-secondary)' }} />
                <span>{avgLabel} <span style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: 'var(--text-secondary)' }}>{format(avg!)}</span>{avgTail}</span>
              </span>
            )}
            {right}
          </span>
        )}
      </div>
      <ColumnChart chart="months" label={name ?? (typeof restLabel === 'string' ? restLabel : '')}
        series={[{ name: '', tone }]}
        columns={points.map((p, i) => {
          const m = Number(p.key.slice(5, 7)) - 1;
          const t: ChartTone = i === cur ? focusTone : tone;
          return { key: p.key, short: shortOf ? shortOf(m) : MONTHS_SHORT[m], name: p.label, values: [p.total], tones: [t] };
        })}
        format={format} tick={feWhole} height={height}
        reference={showAvg ? avg : undefined}
        marker={cur >= 0 ? { index: cur, label: '' } : undefined}
        valueAt={labelled.map(i => ({ index: i, text: format(points[i].total), strong: i === cur }))}
        onActive={setAct} />
    </div>
  );
}
