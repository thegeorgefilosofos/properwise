'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΤΡΙΑ ΓΡΑΦΗΜΑΤΑ ΤΗΣ ΑΠΟΔΟΣΗΣ: ΑΝΑΤΟΚΙΣΜΟΣ ΑΝΑ ΕΤΟΣ, ΙΣΤΟΡΙΚΗ ΔΙΑΔΡΟΜΗ,
// ΠΡΟΒΟΛΗ ΑΚΙΝΗΤΟΥ ΑΠΕΝΑΝΤΙ ΣΤΗΝ ΚΟΡΥΦΑΙΑ ΕΝΑΛΛΑΚΤΙΚΗ
// ─────────────────────────────────────────────────────────────────────────
// Χειροποίητα SVG, χωρίς βιβλιοθήκη γραφημάτων. Ζούσαν στο TabRentROI.tsx·
// δεν διαβάζουν τίποτα από την καρτέλα πέρα από τα σημεία που τους δίνει.
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { useChartWidth } from '@/app/hooks/useChartWidth';
import { fe } from '@/components/Theme';
import { HISTORY_ANCHORS } from '@/lib/market/greekMarket';
import { feC, roiGrow, toolNote } from './Bits';
import { useAppEn } from '@/lib/i18n/appEn';
import { AreaFill, INK } from '../charts/fills';
import { CHART_CSS, toneVar } from '../charts/marks';

export function CompoundBars({ perYear }: { perYear: { year: number; value: number; contributed: number }[] }) {
  const RO = useAppEn('returns');
  if (perYear.length === 0) return <div aria-hidden="true" style={roiGrow} />;
  const max = Math.max(...perYear.map(p => p.value), 1);
  const last = perYear[perYear.length - 1];
  const dot = (bg: string): React.CSSProperties => ({ width: 10, height: 10, background: bg, flexShrink: 0 });
  return (
    /* Η ΛΕΖΑΝΤΑ ΕΙΝΑΙ ΣΤΗ ΡΟΗ ΚΑΙ ΤΟ ΣΧΗΜΑ ΔΕΝ ΣΥΜΠΙΕΖΕΤΑΙ. Με `flex: 1 1 96px` και
       ύψος 96 το σχήμα κρατούσε σταθερό ύψος, οπότε όταν η λεζάντα τύλιγε σε
       τρεις σειρές στα 390 έβγαινε έξω από αυτό και καθόταν πάνω στη γραμμή
       στοιχείων από κάτω. Τώρα το σχήμα μεγαλώνει όσο το περιεχόμενό του
       (`1 0 auto`) και οι στήλες έχουν δικό τους ελάχιστο ύψος. */
    <figure data-chart="compound" style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', margin: '16px 0 12px' }}
      aria-label={(RO ? RO.valueByYearFrom(fe(perYear[0].value), fe(last.value)) : `Αξία ανά έτος, από ${fe(perYear[0].value)} ως ${fe(last.value)}`)}>
      {/* ΚΕΡΔΟΣ ΣΕ ΠΡΑΣΙΝΟ, ΚΕΦΑΛΑΙΟ ΣΕ ΟΥΔΕΤΕΡΟ: η ίδια ράβδος με κάθε γράφημα
          (charts/marks.ts), δύο κομμάτια με κενό 2 εικονοστοιχείων ανάμεσα. */}
      <div aria-hidden="true" style={{ flex: '1 0 auto', minHeight: 96, display: 'flex', alignItems: 'flex-end', gap: perYear.length > 12 ? 3 : 5, borderBottom: '1px solid var(--chart-axis)' }}>
        {perYear.map((p, i) => {
          const growth = Math.max(0, p.value - p.contributed);
          return (
            <div key={p.year} className="ch-stack" style={{ flex: 1, height: `${(p.value / max) * 100}%`, ['--ch-i' as string]: i }}>
              {growth > 0 && <div className="ch-seg" style={{ flex: growth, ...toneVar('pos') }} />}
              <div className="ch-seg" style={{ flex: p.contributed, ...toneVar('out') }} />
            </div>
          );
        })}
      </div>
      <style>{CHART_CSS}</style>
      <figcaption style={{ display: 'flex', justifyContent: 'space-between', gap: '4px 12px', flexWrap: 'wrap', marginTop: 8, ...toolNote, fontVariantNumeric: 'tabular-nums' }}>
        <span style={{ display: 'inline-flex', gap: '4px 12px', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={dot('var(--chart-out)')} />{RO ? RO.capitalAndContributions : 'Κεφάλαιο και εισφορές'}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={dot('var(--chart-pos)')} />{RO ? RO.compoundGain : 'Κέρδος ανατοκισμού'}</span>
        </span>
        <span>{RO ? RO.year1To : 'Έτος 1 ως '}{last.year}</span>
      </figcaption>
    </figure>
  );
}

// Έξυπνο γράφημα περιοχής — premium: ομαλή καμπύλη, βάθος, διαδραστικό tooltip ανά έτος.
export function AreaChart({ points }: { points: { year: number; value: number }[] }) {
  const RO = useAppEn('returns');
  const [svgRef, W] = useChartWidth();
  const H = 196, padX = 18, padTop = 16, padBottom = 26;
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return null;
  const vals = points.map(p => p.value);
  const min = Math.min(...vals), max = Math.max(...vals), range = max - min || 1;
  const n = points.length;
  const baseY = H - padBottom;
  const X = (i: number) => padX + (i / (n - 1)) * (W - 2 * padX);
  const Y = (v: number) => padTop + (1 - (v - min) / range) * (baseY - padTop);
  const pts = points.map((p, i) => [X(i), Y(p.value)] as [number, number]);
  // Ομαλή καμπύλη (Catmull-Rom → κυβικές Bézier) — δίνει το «ζωντανό», premium αίσθημα.
  const smooth = (P: [number, number][]) => {
    let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2, t = 0.16;
      const c1x = p1[0] + (p2[0] - p0[0]) * t, c1y = p1[1] + (p2[1] - p0[1]) * t;
      const c2x = p2[0] - (p3[0] - p1[0]) * t, c2y = p2[1] - (p3[1] - p1[1]) * t;
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  };
  const line = smooth(pts);
  const area = `${line} L${X(n - 1).toFixed(1)},${baseY} L${X(0).toFixed(1)},${baseY} Z`;
  const marks = points.map((p, i) => ({ ...p, i, kind: p.year === HISTORY_ANCHORS.peakYear ? 'peak' : p.year === HISTORY_ANCHORS.troughYear ? 'trough' : i === n - 1 ? 'now' : '' })).filter(m => m.kind);
  const mColor: Record<string, string> = { peak: 'var(--text-tertiary)', trough: 'var(--text-tertiary)', now: INK };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - r.left) / r.width) * W;
    let best = 0, bd = Infinity;
    for (let i = 0; i < n; i++) { const dx = Math.abs(X(i) - vx); if (dx < bd) { bd = dx; best = i; } }
    setHover(best);
  };
  const hp = hover != null ? points[hover] : null;
  const TW = 96, TH = 34;
  const tx = hp ? Math.max(2, Math.min(W - TW - 2, X(hover!) - TW / 2)) : 0;
  const belowTop = hp ? Y(hp.value) - TH - 12 : 0;
  const ty = belowTop < 2 ? (hp ? Y(hp.value) + 14 : 0) : belowTop;
  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: 'block', touchAction: 'none' }} role="img" aria-label={RO ? RO.historicalPathOfValue : 'Ιστορική διαδρομή αξίας'}
      onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
      <defs>
        <AreaFill id="roiArea" color={INK} />
      </defs>
      {/* Αχνοί οδηγοί, χωρίς θόρυβο· γραμμή 2px σε μελάνι χωρίς «λάμψη» (charts/fills). */}
      {[0, 0.25, 0.5, 0.75, 1].map(f => { const gy = padTop + f * (baseY - padTop); return <line key={f} x1={padX} y1={gy.toFixed(1)} x2={W - padX} y2={gy.toFixed(1)} stroke="var(--border-subtle)" strokeWidth="1" opacity="0.45" />; })}
      <path d={area} fill="url(#roiArea)" />
      <path d={line} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {marks.map(m => (
        <circle key={m.year} cx={X(m.i)} cy={Y(m.value)} r={m.kind === 'now' ? 4.4 : 3.4} fill={mColor[m.kind]} stroke="var(--bg-surface)" strokeWidth="1.8" />
      ))}
      {points.map((p, i) => (i === 0 || i === n - 1 || i === Math.floor((n - 1) / 2)) ? (
        <text key={'t' + p.year} x={X(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize="11" fill="var(--text-tertiary)" fontFamily="Inter, sans-serif">{p.year}</text>
      ) : null)}
      {/* Διαδραστικός δείκτης: κάθετη γραμμή, φωτεινό σημείο, tooltip έτους/τιμής */}
      {hp && (
        <g pointerEvents="none">
          <line x1={X(hover!)} y1={padTop - 4} x2={X(hover!)} y2={baseY} stroke="var(--border-default)" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={X(hover!)} cy={Y(hp.value)} r="7" fill={INK} opacity="0.12" />
          <circle cx={X(hover!)} cy={Y(hp.value)} r="4" fill={INK} stroke="var(--bg-surface)" strokeWidth="2" />
          <g transform={`translate(${tx.toFixed(1)},${ty.toFixed(1)})`}>
            <rect width={TW} height={TH} rx="8" fill="var(--bg-elevated)" stroke="var(--border-subtle)" strokeWidth="1" style={{ filter: 'drop-shadow(0 6px 16px rgba(0,0,0,0.28))' }} />
            <text x="10" y="14" fontSize="11" fill="var(--text-tertiary)" fontFamily="Inter, sans-serif" letterSpacing="0.2">{RO ? RO.year : 'Έτος '}{hp.year}</text>
            <text x="10" y="28" fontSize="12" fontWeight="600" fill="var(--text-primary)" fontFamily="Inter, sans-serif" style={{ fontVariantNumeric: 'tabular-nums' }}>{feC(hp.value)}</text>
          </g>
        </g>
      )}
    </svg>
  );
}
