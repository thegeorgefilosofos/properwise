'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΔΙΑΓΡΑΜΜΑΤΑ ΤΟΥ ΠΡΟΫΠΟΛΟΓΙΣΜΟΥ: ΜΗΝΙΑΙΕΣ ΜΠΑΡΕΣ ΚΑΙ ΔΑΚΤΥΛΙΟΣ
// ─────────────────────────────────────────────────────────────────────────
// ΕΠΙΠΕΔΑ ΧΡΩΜΑΤΑ, ΕΝΑ ΤΟΝΙΣΜΕΝΟ ΣΗΜΕΙΟ. Η διαβάθμιση σε κάθε ράβδο έκανε
// και τους δώδεκα μήνες να μοιάζουν σημαντικοί. Τώρα οι μήνες που πέρασαν
// είναι ουδέτεροι, ο μήνας που βλέπεις στο accent και οι μήνες που έρχονται
// διακεκομμένο περίγραμμα με το αναμενόμενο ποσό (πάγια και ανεξόφλητα).
//
// ΠΡΟΣΒΑΣΙΜΟΤΗΤΑ. Το διάγραμμα είναι `role="img"` με όλες τις δώδεκα τιμές στο
// `aria-label` και παίρνει εστίαση: τα βέλη μετακινούν την επιλογή από ράβδο σε
// ράβδο και η τιμή ανακοινώνεται. Οι ράβδοι δεν είναι χωριστά κουμπιά μέσα στην
// εικόνα, γιατί τα παιδιά μιας εικόνας είναι διακοσμητικά για τον αναγνώστη.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, type KeyboardEvent } from 'react'
import { T, feAuto, grUpper } from '@/components/Theme'
import { feWhole, fpRate } from '@/lib/core/format'
import { percentShares } from '@/lib/billing/budget'

export interface MonthBar { ym: string; label: string; value: number; future?: boolean; expected?: number }

export interface MonthBarsWords {
  chart: (year: string) => string; expected: string; target: string; none: string
  current?: string; max?: string; data?: string; month?: string; amount?: string; source?: (year: string, date: string) => string
}

const NEUTRAL = 'color-mix(in srgb, var(--text-tertiary) 55%, transparent)'
const GRID = 'var(--border-subtle)'

/** Ολόκληρα ευρώ με διαχωριστικό χιλιάδων, για τους άξονες. */
const wholeEur = feWhole
/** Στρογγυλή κορυφή άξονα: 1, 2, 2,5 ή 5 × 10^k. */
function niceCeil(n: number): number {
  if (!(n > 0)) return 1
  const k = Math.pow(10, Math.floor(Math.log10(n)))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * k >= n) return m * k
  return 10 * k
}

export function MonthBars({ data, activeYm, target, words, asOf }: {
  data: MonthBar[]; activeYm: string; target?: number | null
  words?: MonthBarsWords
  /** Η ημερομηνία ενημέρωσης για τη γραμμή πηγής (ΗΗ/ΜΜ/ΕΕΕΕ). */
  asOf?: string
}) {
  const [hi, setHi] = useState<number | null>(null)
  const [focused, setFocused] = useState(false)
  const shown = (d: MonthBar) => (d.future ? d.expected ?? 0 : d.value)
  const tgt = target != null && target > 0 ? target : null
  const top = niceCeil(Math.max(1, ...data.map(shown), tgt ?? 0))
  const H = 120
  const y = (v: number) => (v / top) * H
  const year = activeYm.slice(0, 4)
  const W = {
    chart: (yy: string) => `Δαπάνες ανά μήνα, ${yy}`, expected: 'αναμένονται', target: 'Στόχος', none: 'καμία δαπάνη',
    current: 'Μήνας', max: 'Μέγιστο', data: 'Δεδομένα', month: 'Μήνας', amount: 'Ποσό',
    source: (yy: string, d: string) => `Πηγή: δαπάνες και λογαριασμοί ${yy}${d ? ` · ενημέρωση ${d}` : ''}`,
    ...words,
  }
  const say = (d: MonthBar) => {
    const v = shown(d)
    return `${d.label} ${v > 0 ? `${d.future ? `${W.expected} ` : ''}${feAuto(v)}` : W.none}`
  }
  const label = `${W.chart(year)}: ${data.map(say).join(', ')}${tgt ? `. ${W.target} ${feAuto(tgt)}` : ''}`
  const activeIdx = Math.max(0, data.findIndex(d => d.ym === activeYm))
  const maxIdx = data.reduce((m, d, i) => (!d.future && d.value > (m < 0 ? 0 : data[m].value) ? i : m), -1)
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = data.length
    const cur = hi ?? activeIdx
    const next = e.key === 'ArrowRight' ? Math.min(n - 1, cur + 1) : e.key === 'ArrowLeft' ? Math.max(0, cur - 1)
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null
    if (next == null) return
    e.preventDefault()
    setHi(next)
  }
  // ΟΙ ΤΙΜΕΣ ΓΡΑΦΟΝΤΑΙ ΠΑΝΩ ΑΠΟ ΤΟ ΔΙΑΓΡΑΜΜΑ, ΟΧΙ ΠΑΝΩ ΣΤΙΣ ΡΑΒΔΟΥΣ. Στα 390
  // μια στήλη έχει είκοσι εικονοστοιχεία και ένα ποσό θέλει πενήντα: πάνω στη
  // ράβδο θα έπεφτε στις διπλανές. Αριστερά ο μήνας που βλέπεις (ή αυτός που
  // δείχνει ο κέρσορας και το πληκτρολόγιο), δεξιά το μέγιστο.
  const focusIdx = hi ?? activeIdx
  const fd = data[focusIdx]
  const ticks = [0, top / 2, top]
  return (
    <figure style={{ margin: 0, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontFamily: T.font.sans }}>
        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)' }}>
          {fd.label} {fd.future ? W.expected : ''}{' '}
          <strong className="bud-num" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{feAuto(shown(fd))}</strong>
        </span>
        {maxIdx >= 0 && maxIdx !== focusIdx && (
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}>
            {W.max} {data[maxIdx].label} <span className="bud-num" style={{ color: 'var(--text-secondary)' }}>{feAuto(data[maxIdx].value)}</span>
          </span>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `auto minmax(0, 1fr)${tgt ? ' auto' : ''}`, columnGap: 6 }}>
        {/* Ο άξονας: τρεις ετικέτες, αριστερά, σε ολόκληρα ευρώ. */}
        <div aria-hidden="true" style={{ position: 'relative', height: H, minWidth: 34 }}>
          {ticks.map(t => (
            <span key={t} className="bud-num" style={{ position: 'absolute', right: 0, bottom: Math.max(0, Math.min(H - 12, y(t) - 6)), fontSize: 'var(--fs-xs)', lineHeight: '14px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>{wholeEur(t)}</span>
          ))}
        </div>
        <div role="img" aria-label={label} tabIndex={0} className="bud-bars" onKeyDown={onKey}
          onFocus={() => { setFocused(true); if (hi == null) setHi(activeIdx) }}
          onBlur={() => { setFocused(false); setHi(null) }}
          onMouseLeave={() => { if (!focused) setHi(null) }}
          style={{ position: 'relative', height: H, display: 'flex', alignItems: 'flex-end', gap: 4, borderBottom: '1px solid var(--border-default)' }}>
          {ticks.slice(1).map(t => (
            <span key={t} aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: y(t), borderTop: `1px solid ${GRID}`, pointerEvents: 'none' }} />
          ))}
          {tgt != null && <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: y(tgt), borderTop: '1px dashed var(--text-secondary)', pointerEvents: 'none', zIndex: 1 }} />}
          {data.map((d, i) => {
            const v = shown(d)
            const h = v > 0 ? Math.max(2, y(v)) : 0
            const active = d.ym === activeYm
            const on = hi === i
            return (
              <div key={d.ym} onMouseEnter={() => setHi(i)} style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', minWidth: 0 }}>
                <div style={{
                  width: '100%', maxWidth: 24, height: h,
                  background: d.future ? 'transparent' : active ? 'var(--accent)' : NEUTRAL,
                  border: d.future && v > 0 ? '1px dashed var(--text-tertiary)' : 'none', borderBottom: 'none', boxSizing: 'border-box',
                  outline: on && focused ? '2px solid var(--accent)' : 'none', outlineOffset: 2,
                  opacity: on || hi == null || active ? 1 : 0.75,
                }} />
              </div>
            )
          })}
        </div>
        {tgt != null && (
          <div aria-hidden="true" style={{ position: 'relative', height: H, minWidth: 40 }}>
            <span className="bud-num" style={{ position: 'absolute', left: 0, bottom: Math.min(H - 12, y(tgt) + 2), fontSize: 'var(--fs-xs)', lineHeight: '14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{W.target}</span>
          </div>
        )}
        <span aria-hidden="true" />
        <div aria-hidden="true" style={{ display: 'flex', gap: 4, marginTop: 6 }}>
          {data.map(d => (
            <span key={d.ym} style={{ flex: 1, minWidth: 0, textAlign: 'center', fontSize: 'var(--fs-xs)', lineHeight: '14px', color: d.ym === activeYm ? 'var(--text-primary)' : 'var(--text-tertiary)', fontWeight: d.ym === activeYm ? 600 : 400, fontFamily: T.font.sans, overflow: 'hidden' }}>{d.label.slice(0, 1)}</span>
          ))}
        </div>
      </div>
      <span className="sr-only" aria-live="polite">{focused && hi != null ? say(data[hi]) : ''}</span>
      <figcaption style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{W.source(year, asOf ?? '')}</figcaption>
      <details className="bud-data">
        <summary style={{ display: 'flex', alignItems: 'center', minHeight: 44, width: 'fit-content', fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: T.font.sans }}>{W.data}</summary>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 6, fontSize: 'var(--fs-xs)', fontFamily: T.font.sans }}>
          <thead><tr><th scope="col" style={{ textAlign: 'left', fontWeight: 600, padding: '4px 0' }}>{W.month}</th><th scope="col" style={{ textAlign: 'right', fontWeight: 600, padding: '4px 0' }}>{W.amount}</th></tr></thead>
          <tbody>
            {data.map(d => (
              <tr key={d.ym} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '4px 0' }}>{d.label}{d.future ? ` (${W.expected})` : ''}</td>
                <td className="bud-num" style={{ padding: '4px 0', textAlign: 'right' }}>{feAuto(shown(d))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

// Δαχτυλίδι (donut) κατανομής: πέντε αδιαφανή σκαλιά (--chart-cat-1…5, το
// «Λοιπά» στον ουδέτερο σχιστόλιθο). ΤΑ ΠΟΣΟΣΤΑ ΑΘΡΟΙΖΟΥΝ 100: μέθοδος
// μεγαλύτερου υπολοίπου (`percentShares`), όχι στρογγυλοποίηση ανά κομμάτι.
// Οι γραμμές του υπομνήματος είναι κουμπιά: εστίαση με Tab φωτίζει το τόξο.
// Τα ονόματα γράφονται ολόκληρα, όχι συναρμολογημένα: ο φύλακας των token
// (scripts/guard-tokens.mjs) ελέγχει ότι το καθένα ορίζεται.
const CHART_CAT = ['var(--chart-cat-1)', 'var(--chart-cat-2)', 'var(--chart-cat-3)', 'var(--chart-cat-4)', 'var(--chart-cat-5)'] as const;

export function Donut({ slices, words }: { slices: { label: string; value: number }[]; words?: { other: string; total: string } }) {
  const [hi, setHi] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (total <= 0) return null;
  const sorted = slices.filter(s => s.value > 0).sort((a, b) => b.value - a.value);
  const MAX = 5;
  let segs = sorted;
  if (sorted.length > MAX) {
    const head = sorted.slice(0, MAX - 1);
    const rest = sorted.slice(MAX - 1).reduce((s, x) => s + x.value, 0);
    segs = [...head, { label: words ? words.other : 'Άλλες κατηγορίες', value: rest }];
  }
  const pct = percentShares(segs.map(s => s.value));
  const r = 56, sw = 14, C = 2 * Math.PI * r;
  const GAP = segs.length > 1 ? 6 : 0;
  const shade = (i: number) => CHART_CAT[Math.min(i, CHART_CAT.length - 1)];
  const active = hi != null ? segs[hi] : null;
  // ΤΑ ΞΕΚΙΝΗΜΑΤΑ ΤΩΝ ΤΟΞΩΝ ΥΠΟΛΟΓΙΖΟΝΤΑΙ ΠΡΙΝ ΤΗΝ ΑΠΟΔΟΣΗ (καμία μεταβλητή
  // που αλλάζει μέσα στο .map()).
  const starts = segs.reduce<number[]>((acc, _sgm, i) =>
    [...acc, i === 0 ? 0 : acc[i - 1] + (segs[i - 1].value / total) * C], []);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.xxl, flexWrap: 'wrap' }}>
      <svg aria-hidden="true" width="152" height="152" viewBox="0 0 152 152" style={{ flexShrink: 0, overflow: 'visible' }}>
        <circle cx="76" cy="76" r={r} fill="none" stroke="color-mix(in srgb, var(--text-primary) 8%, transparent)" strokeWidth={sw} />
        <g transform="rotate(-90 76 76)">
          {segs.map((s, i) => {
            const on = hi === i;
            const raw = (s.value / total) * C;
            const len = Math.max(0.5, raw - GAP);
            return (
              <circle key={i} cx="76" cy="76" r={r} fill="none" stroke={shade(i)} strokeWidth={on ? sw + 3 : sw} strokeLinecap="butt"
                strokeDasharray={`${len.toFixed(2)} ${(C - len).toFixed(2)}`} strokeDashoffset={(-starts[i]).toFixed(2)}
                onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)}
                style={{ transition: 'stroke-width 0.18s ease', cursor: 'default' }} />
            );
          })}
        </g>
        <text x="76" y="70" textAnchor="middle" style={{ fontSize: 'var(--fs-xs)', fill: 'var(--text-tertiary)', fontFamily: T.font.sans, letterSpacing: '0.04em' }}>{active ? grUpper(active.label.slice(0, 16)) : (words ? words.total : 'ΣΥΝΟΛΟ')}</text>
        <text x="76" y="87" textAnchor="middle" style={{ fontSize: 16, fontWeight: 700, fill: 'var(--text-primary)', fontFamily: T.font.num }}>{feAuto(active ? active.value : total)}</text>
        {active && hi != null && <text x="76" y="101" textAnchor="middle" style={{ fontSize: 'var(--fs-xs)', fill: 'var(--text-tertiary)', fontFamily: T.font.num }}>{fpRate(pct[hi])}</text>}
      </svg>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 150 }}>
        {segs.map((s, i) => {
          const on = hi === i;
          return (
            <li key={i}>
              <button type="button" className="bud-legend" data-on={on ? '' : undefined} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} onFocus={() => setHi(i)} onBlur={() => setHi(null)}
                aria-label={`${s.label}: ${feAuto(s.value)}, ${fpRate(pct[i])}`}>
                <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: shade(i), flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: 0, color: on ? 'var(--text-primary)' : 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.label}</span>
                <span style={{ color: 'var(--text-tertiary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontSize: 'var(--fs-xs)' }}>{feAuto(s.value)}</span>
                <span style={{ width: 34, textAlign: 'right', color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{fpRate(pct[i])}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
