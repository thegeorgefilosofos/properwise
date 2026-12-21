'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΓΡΗΓΟΡΗ ΤΑΣΗ: ΜΙΑ ΓΡΑΜΜΗ, ΧΩΡΙΣ ΑΞΟΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Απαντά μόνο στο «ανεβαίνει ή πέφτει;». Δεν έχει οδηγούς, ετικέτες ή υπόδειξη:
// όποιος θέλει τιμές ανοίγει το κανονικό γράφημα. Ο ένας τόνος του γραφήματος
// και μια τελεία στο τελευταίο σημείο, το «τώρα».
// ═══════════════════════════════════════════════════════════════════════════

const W = 96, H = 28, PAD = 3;

export function Spark({ values, label }: { values: readonly number[]; label?: string }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const x = (i: number) => PAD + (i / (values.length - 1)) * (W - PAD * 2);
  const y = (v: number) => PAD + (1 - (v - lo) / span) * (H - PAD * 2);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const last = values.length - 1;
  return (
    <svg data-chart="spark" className="ch-spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <path d={d} fill="none" stroke="var(--chart-accent)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(values[last])} r="2.5" fill="var(--chart-accent)" />
    </svg>
  );
}
