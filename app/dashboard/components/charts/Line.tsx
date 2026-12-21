'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΓΡΑΜΜΗ ΤΗΣ ΕΦΑΡΜΟΓΗΣ: ΤΑΣΗ ΣΤΟΝ ΧΡΟΝΟ, ΓΡΑΜΜΕΝΗ ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Πέντε γραφήματα (σωρευτικοί τόκοι, αγορά ή ενοικίαση, αποπληρωμή, Euribor,
// ιστορικό τιμών) είχαν πέντε γραφές: δικό τους άξονα δεξιά, δικό τους πλαίσιο
// υπόδειξης, δεύτερη σειρά σε γκρι, δείκτη μόνο με ποντίκι ή δάχτυλο. Εδώ ζει
// ένα σχήμα για όλα:
//
//   · ΕΝΑΣ ΤΟΝΟΣ (`--chart-accent`, μελάνι). Η δεύτερη σειρά, η σύγκριση,
//     είναι ΤΕΛΕΙΕΣ στον ίδιο τόνο, όχι δεύτερο χρώμα. Ενα κομμάτι που δεν
//     έκλεισε ακόμη (η τρέχουσα περίοδος) γράφεται με παύλες.
//   · ΟΔΗΓΟΙ-ΧΑΡΑΚΕΣ. Τρεις ως τέσσερις, οριζόντιοι, στη γραμμή-χάρακα
//     (`--hairline`). Ο αριθμός του άξονα κάθεται ΠΑΝΩ στον οδηγό του, στην
//     αριστερή άκρη, ώστε η γραμμή να πιάνει όλο το πλάτος και στα 320.
//   · ΣΤΑΘΕΡΟ ΥΨΟΣ: 180 η ενότητα, 320 το κεντρικό. Το ίδιο και όταν λείπουν
//     σημεία (`ChartEmpty`), οπότε τίποτα δεν αναπηδά.
//   · ΔΕΙΚΤΗΣ ΚΑΙ ΜΙΑ ΥΠΟΔΕΙΞΗ. Ποντίκι, δάχτυλο ή πληκτρολόγιο (Tab, ← →,
//     Home/End) δείχνουν κάθετο οδηγό στο κοντινότερο σημείο και ΕΝΑ πλαίσιο
//     με τις δύο σειρές. Ο αναγνώστης οθόνης ακούει το ίδιο κείμενο.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { T, HAIRLINE } from '@/components/tokens';
import { useChartWidth } from '@/app/hooks/useChartWidth';
import { AreaFill } from './fills';
import { ChartEmpty } from './ChartEmpty';
import { CHART_H, axisMoneyFor, gridScale, type ChartSize } from './scale';

export interface LinePoint {
  key: string;
  /** Η ετικέτα του άξονα, π.χ. «2027» ή «έτος 5». */
  tick: string;
  /** Το πλήρες όνομα στην υπόδειξη, π.χ. «Έτος 5». */
  name: string;
  value: number;
  /** Η τιμή της σύγκρισης στο ίδιο σημείο (τελείες). */
  compare?: number | null;
  /** Η θέση στον χρόνο, όταν τα σημεία δεν απέχουν ίσα (π.χ. 3, 5, 10 έτη). */
  at?: number;
}

const LEGEND_H = 24, PAD_T = 20, PAD_B = 22, PAD_X = 4;

export function Line({
  points, label, name, compareName, format, tick, size = 'module', area = false,
  partialFrom, marks, zero = true, extra, xTicks, empty, chart = 'line',
}: {
  points: readonly LinePoint[];
  /** Το όνομα του γραφήματος για τον αναγνώστη οθόνης. */
  label: string;
  /** Το όνομα της κύριας σειράς (υπόμνημα, υπόδειξη). */
  name: string;
  /** Το όνομα της σύγκρισης· χωρίς αυτό δεν ζωγραφίζεται δεύτερη σειρά. */
  compareName?: string;
  /** Ποσό σε κείμενο, πλήρες: υπόδειξη και αναγνώστης οθόνης. */
  format: (n: number) => string;
  /** Ο αριθμός του άξονα. Προεπιλογή: ποσό, με μία γραφή για όλα τα σκαλιά. */
  tick?: (n: number) => string;
  size?: ChartSize;
  /** Αχνό πέπλο κάτω από την κύρια γραμμή. */
  area?: boolean;
  /** Από αυτό το σημείο η περίοδος δεν έκλεισε: παύλες ως το τέλος. */
  partialFrom?: number;
  /** Σημεία με όνομα (π.χ. «ισοσκελισμός»): δαχτυλίδι και λέξη από πάνω. */
  marks?: readonly { index: number; text: string }[];
  /** Η κλίμακα ξεκινά από το μηδέν. Οχι για δείκτες που ζουν μακριά του. */
  zero?: boolean;
  /** Επιπλέον γραμμές στην υπόδειξη ενός σημείου. */
  extra?: (i: number) => ReactNode;
  /** Ποια σημεία γράφουν την ετικέτα τους. Προεπιλογή: πρώτο, μεσαίο, τελευταίο. */
  xTicks?: readonly number[];
  /** Η πρόταση όταν τα σημεία είναι λιγότερα από δύο. */
  empty?: ReactNode;
  chart?: string;
}) {
  const [svgRef, W] = useChartWidth(620);
  const [hi, setHi] = useState<number | null>(null);
  const uid = useId().replace(/:/g, '');
  const n = points.length;
  if (n < 2) return <ChartEmpty size={size}>{empty}</ChartEmpty>;

  const hasCmp = !!compareName && points.some(p => p.compare != null);
  const H = CHART_H[size] - (hasCmp ? LEGEND_H : 0);
  const vals = points.flatMap(p => (hasCmp && p.compare != null ? [p.value, p.compare] : [p.value]));
  const vMax = Math.max(...vals), vMin = Math.min(...vals);
  const scale = gridScale(vMax, zero ? Math.min(0, vMin) : vMin);
  const lo = scale.lo, span = scale.hi - lo || 1;
  const base = H - PAD_B;
  const timed = points.every(q => q.at != null && Number.isFinite(q.at));
  const t0 = timed ? points[0].at! : 0, tSpan = timed ? (points[n - 1].at! - t0) || 1 : n - 1;
  // Η ΣΤΗΛΗ ΤΩΝ ΑΡΙΘΜΩΝ ΕΙΝΑΙ ΔΙΚΗ ΤΟΥΣ (21/12/2026). Οι αριθμοί κάθονταν πάνω
  // στον οδηγό, μέσα στην περιοχή σχεδίου: η γραμμή περνούσε από πάνω τους
  // («5.000€» κάτω από τις τελείες των τόκων). Τώρα η περιοχή σχεδίου αρχίζει
  // δεξιά από το πλατύτερο σκαλί· καμία γραμμή δεν αγγίζει αριθμό.
  const fmtTick = tick ?? axisMoneyFor(scale.ticks);
  const tickText = scale.ticks.map(fmtTick);
  const GUT = Math.ceil(Math.max(...tickText.map(t => t.length)) * 7.2) + 12;
  const X = (i: number) => GUT + ((timed ? points[i].at! - t0 : i) / tSpan) * (W - GUT - PAD_X);
  const Y = (v: number) => PAD_T + (1 - (v - lo) / span) * (base - PAD_T);
  const seg = (from: number, to: number, pick: (p: LinePoint) => number | null | undefined) => {
    let d = '';
    for (let i = from; i <= to; i++) {
      const v = pick(points[i]);
      if (v == null) continue;
      d += `${d ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`;
    }
    return d;
  };
  const cut = partialFrom != null && partialFrom > 0 && partialFrom < n ? partialFrom : n;
  const solid = seg(0, cut - 1, p => p.value);
  const dashed = cut < n ? seg(cut - 1, n - 1, p => p.value) : '';
  const cmp = hasCmp ? seg(0, n - 1, p => p.compare) : '';
  const areaD = area ? `${seg(0, n - 1, p => p.value)}L${X(n - 1).toFixed(1)} ${base}L${X(0).toFixed(1)} ${base}Z` : '';
  // ΕΤΙΚΕΤΕΣ ΧΩΡΙΣ ΣΥΓΚΡΟΥΣΗ: μια ετικέτα που θα ακουμπούσε την προηγούμενη
  // σωπαίνει (στα 390 το «2020» έπεφτε πάνω στο «2021»). Η τελευταία μένει πάντα.
  const want = [...new Set(xTicks ?? [0, Math.floor((n - 1) / 2), n - 1])].filter(i => i >= 0 && i < n).sort((a, b) => a - b);
  const tickBox = (i: number) => {
    const w = points[i].tick.length * 6.6;
    const x = X(i);
    return i === 0 ? [x, x + w] : i === n - 1 ? [x - w, x] : [x - w / 2, x + w / 2];
  };
  const labelled = new Set<number>();
  {
    const lastI = want[want.length - 1];
    let edge = -Infinity;
    for (const i of want) {
      const [l, r] = tickBox(i);
      if (l < edge + 8) continue;
      if (i !== lastI && lastI != null && r + 8 > tickBox(lastI)[0]) continue;
      labelled.add(i); edge = r;
    }
  }

  const locate = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / (r.width || 1)) * W;
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(X(i) - x) < Math.abs(X(best) - x)) best = i;
    setHi(best);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const cur = hi ?? n - 1;
    const next = e.key === 'ArrowRight' ? Math.min(n - 1, cur + 1)
      : e.key === 'ArrowLeft' ? Math.max(0, cur - 1)
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1
      : e.key === 'Escape' ? null : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setHi(next);
  };

  const p = hi != null ? points[hi] : null;
  const say = (i: number) => {
    const q = points[i];
    return `${q.name}: ${name} ${format(q.value)}${hasCmp && q.compare != null ? `, ${compareName} ${format(q.compare)}` : ''}`;
  };
  const first = points[0], last = points[n - 1];
  const summary = `${name}: από ${format(first.value)} (${first.name}) σε ${format(last.value)} (${last.name})${hasCmp && last.compare != null ? `. ${compareName}: ${format(last.compare)}` : ''}`;
  // Η υπόδειξη κάθεται ΔΙΠΛΑ στον οδηγό, στην πλευρά με τον περισσότερο χώρο:
  // ποτέ πάνω στη γραμμή που διαβάζεται, ποτέ έξω από την κάρτα.
  const tipLeft = hi != null && X(hi) <= W / 2;

  return (
    <div className="chl" data-chart={chart} style={{ height: CHART_H[size] }}>
      {hasCmp && (
        <ul className="chl-legend" aria-hidden="true">
          <li><span className="chl-sw" />{name}</li>
          <li><span className="chl-sw" data-dot="" />{compareName}</li>
        </ul>
      )}
      <div className="chl-plot" tabIndex={0} role="group" aria-label={`${label}. Βέλη για τιμή ανά σημείο`}
        aria-describedby={`${uid}-sum`}
        onPointerMove={locate} onPointerDown={locate}
        onPointerLeave={e => { if (e.pointerType === 'mouse') setHi(null); }}
        onFocus={() => setHi(h => h ?? n - 1)} onBlur={() => setHi(null)} onKeyDown={onKey}>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height={H} aria-hidden="true" focusable="false" style={{ display: 'block' }}>
          {area && <defs><AreaFill id={`${uid}-a`} color="var(--chart-accent)" /></defs>}
          {scale.ticks.map((v, k) => (
            <g key={v}>
              <line x1={GUT - 4} x2={W} y1={Y(v)} y2={Y(v)} stroke={v === 0 ? 'var(--chart-axis)' : HAIRLINE} strokeWidth="1" shapeRendering="crispEdges" />
              <text x={GUT - 8} y={Y(v) + 4} textAnchor="end" className="chl-tick">{tickText[k]}</text>
            </g>
          ))}
          {area && <path d={areaD} fill={`url(#${uid}-a)`} />}
          {cmp && <path d={cmp} className="chl-cmp" fill="none" />}
          <path d={solid} className="chl-line" fill="none" />
          {dashed && <path d={dashed} className="chl-line" data-partial="" fill="none" />}
          {(marks ?? []).filter(m => m.index >= 0 && m.index < n).map(m => {
            const x = X(m.index), y = Y(points[m.index].value);
            // Κοντά στην αριστερή άκρη η λέξη πάει δεξιά του σημείου, ώστε να μην
            // πέσει στους αριθμούς του άξονα· κοντά στη δεξιά, αριστερά του.
            const anchor = x < W * 0.25 ? 'start' : x > W * 0.8 ? 'end' : 'middle';
            return (
              <g key={m.index} opacity={hi != null ? 0.35 : 1}>
                <circle cx={x} cy={y} r="4" fill="var(--bg-surface)" stroke="var(--chart-accent)" strokeWidth="2" />
                <text x={anchor === 'start' ? x + 7 : anchor === 'end' ? x - 7 : x} y={Math.max(12, y - 10)} textAnchor={anchor} className="chl-mark">{m.text}</text>
              </g>
            );
          })}
          {hi == null && <circle cx={X(n - 1)} cy={Y(last.value)} r="3.5" fill="var(--chart-accent)" />}
          {hi != null && (
            <g>
              <line x1={X(hi)} x2={X(hi)} y1={PAD_T - 6} y2={base} stroke="var(--chart-accent)" strokeOpacity="0.35" strokeWidth="1" />
              {hasCmp && points[hi].compare != null && (
                <circle cx={X(hi)} cy={Y(points[hi].compare!)} r="3.5" fill="var(--bg-surface)" stroke="var(--chart-accent)" strokeWidth="1.5" />
              )}
              <circle cx={X(hi)} cy={Y(points[hi].value)} r="4" fill="var(--chart-accent)" stroke="var(--bg-surface)" strokeWidth="2" />
            </g>
          )}
          {points.map((q, i) => labelled.has(i) ? (
            <text key={q.key} x={X(i)} y={H - 6} className="chl-x" data-on={hi === i ? '' : undefined}
              textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{q.tick}</text>
          ) : null)}
        </svg>
        {p && hi != null && (
          <div className="chl-tip" style={tipLeft ? { left: `calc(${(X(hi) / W) * 100}% + 12px)` } : { right: `calc(${100 - (X(hi) / W) * 100}% + 12px)` }}>
            <p className="chl-tip-h">{p.name}</p>
            <p className="chl-tip-r"><span className="chl-sw" aria-hidden="true" /><span>{name}</span><b>{format(p.value)}</b></p>
            {hasCmp && p.compare != null && (
              <p className="chl-tip-r"><span className="chl-sw" data-dot="" aria-hidden="true" /><span>{compareName}</span><b>{format(p.compare)}</b></p>
            )}
            {extra?.(hi)}
          </div>
        )}
        <p id={`${uid}-sum`} className="sr-only">{summary}</p>
        <p className="sr-only" aria-live="polite">{hi != null ? say(hi) : ''}</p>
      </div>
      <style>{LINE_CSS}</style>
    </div>
  );
}

/** Μια επιπλέον γραμμή στην υπόδειξη: λέξη αριστερά, ποσό δεξιά. */
export function TipRow({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return <p className="chl-tip-r" data-sum={strong ? '' : undefined}><span /><span>{label}</span><b>{value}</b></p>;
}

const LINE_CSS = `
  .chl { display: flex; flex-direction: column; min-width: 0; }
  .chl-legend {
    list-style: none; margin: 0; padding: 0; height: ${LEGEND_H}px; display: flex; align-items: flex-start; gap: 4px 16px;
    font-family: ${T.font.sans}; font-size: var(--fs-xs); color: var(--text-secondary); overflow: hidden;
  }
  .chl-legend li { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; line-height: 16px; }
  .chl-sw { display: inline-block; flex: none; width: 16px; height: 0; border-top: 2px solid var(--chart-accent); }
  .chl-sw[data-dot] { border-top-style: dotted; }
  .chl-plot { position: relative; outline: none; touch-action: pan-y; cursor: crosshair; border-radius: ${T.radius.xs}px; }
  .chl-plot:focus-visible { box-shadow: 0 0 0 2px var(--bg-surface), 0 0 0 4px var(--text-primary); }
  .chl-line { stroke: var(--chart-accent); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  .chl-line[data-partial] { stroke-dasharray: 5 4; }
  .chl-cmp { stroke: var(--chart-accent); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 0.1 5; opacity: .75; }
  /* Ο αριθμός του άξονα και η λέξη ενός σημείου φορούν ένα περίγραμμα στο
     χρώμα της κάρτας: όταν η γραμμή περνά από κάτω τους, διαβάζονται. */
  .chl-tick, .chl-mark { paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px; stroke-linejoin: round; }
  .chl-tick { font-family: ${T.font.num}; font-size: var(--fs-xs); font-variant-numeric: tabular-nums; fill: var(--text-tertiary); }
  .chl-x { font-family: ${T.font.sans}; font-size: var(--fs-xs); fill: var(--text-tertiary); }
  .chl-x[data-on] { fill: var(--text-primary); font-weight: 600; }
  .chl-mark { font-family: ${T.font.sans}; font-size: var(--fs-xs); font-weight: 600; fill: var(--text-secondary); }
  .chl-tip {
    position: absolute; top: ${PAD_T - 8}px; z-index: 2; pointer-events: none; min-width: 148px; max-width: min(260px, 70%);
    padding: 8px 10px; border-radius: ${T.radius.chip}px; background: var(--bg-surface);
    border: 1px solid var(--border-default); box-shadow: var(--shadow-lg);
  }
  .chl-tip-h { margin: 0 0 4px; font-family: ${T.font.sans}; font-size: var(--fs-xs); color: var(--text-tertiary); white-space: nowrap; }
  .chl-tip-r {
    display: grid; grid-template-columns: 16px minmax(0, 1fr) auto; align-items: center; column-gap: 8px; margin: 0;
    font-family: ${T.font.sans}; font-size: var(--fs-sm); line-height: 1.6; color: var(--text-secondary);
  }
  .chl-tip-r > b { font-family: ${T.font.num}; font-variant-numeric: tabular-nums; font-weight: 600; color: var(--text-primary); white-space: nowrap; }
  .chl-tip-r[data-sum] { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--chart-grid); }
  .chl-tip-r[data-sum] > b { font-weight: 700; }
  @media (forced-colors: active) {
    .chl-line, .chl-cmp { stroke: CanvasText; }
    .chl-sw { border-top-color: CanvasText; }
  }
`;
