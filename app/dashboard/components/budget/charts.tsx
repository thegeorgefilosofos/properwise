'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΔΙΑΓΡΑΜΜΑΤΑ ΤΟΥ ΠΡΟΫΠΟΛΟΓΙΣΜΟΥ: Ο ΜΗΝΑΣ ΚΑΙ Η ΚΑΤΑΝΟΜΗ
// ─────────────────────────────────────────────────────────────────────────
// ΟΡΙΖΟΝΤΙΕΣ ΡΑΒΔΟΙ, ΜΙΑ ΣΕΙΡΑ ΑΝΑ ΜΗΝΑ. Οι κάθετες στήλες των 12 μηνών είχαν
// στα 320 είκοσι εικονοστοιχεία η καθεμία: ούτε όνομα μήνα τριών γραμμάτων
// χωρούσε, ούτε ποσό. Σε σειρές, κάθε μήνας έχει το όνομά του αριστερά και το
// ποσό του δεξιά, γραμμένα πάνω στο διάγραμμα· τίποτα δεν πέφτει πάνω σε άλλο
// σε κανένα πλάτος.
//
// ΧΡΩΜΑ: οι μήνες που πέρασαν στο ουδέτερο των εξόδων, ο τρέχων σε μελάνι
// (charts/marks.ts: ίδια ράβδος, γωνία και κίνηση με κάθε γράφημα), γεμάτο ό,τι έχει
// μπει, διακεκομμένο το υπόλοιπο που αναμένεται, οι μήνες που έρχονται
// διακεκομμένο περίγραμμα με το αναμενόμενο ποσό. Ο στόχος είναι κάθετη
// διακεκομμένη γραμμή με την ετικέτα της σε δική της σειρά, πάνω από τις ράβδους.
//
// ΠΡΟΣΒΑΣΙΜΟΤΗΤΑ: `role="img"` με όλες τις τιμές στο `aria-label`, εστίαση με
// Tab και βέλη από μήνα σε μήνα, με ανακοίνωση της τιμής.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, type CSSProperties, type KeyboardEvent } from 'react'
import { T, feAuto } from '@/components/Theme'
import { fpRate } from '@/lib/core/format'
import { percentShares } from '@/lib/billing/budget'
import { CHART_CSS, toneVar } from '../charts/marks'

export interface MonthBar { ym: string; label: string; value: number; future?: boolean; expected?: number }

export interface MonthBarsWords {
  chart: (year: string) => string; expected: string; target: string; none: string
  max?: string; dashed?: string; source?: (year: string, date: string) => string
}

export function MonthBars({ data, activeYm, target, words, asOf }: {
  data: MonthBar[]; activeYm: string; target?: number | null
  words?: MonthBarsWords
  /** Η ημερομηνία ενημέρωσης για τη γραμμή πηγής (ΗΗ/ΜΜ/ΕΕΕΕ). */
  asOf?: string
}) {
  const [hi, setHi] = useState<number | null>(null)
  const [focused, setFocused] = useState(false)
  const top = (d: MonthBar) => Math.max(d.value, d.expected ?? 0)
  const tgt = target != null && target > 0 ? target : null
  const max = Math.max(1, ...data.map(top), tgt ?? 0)
  // Το μήκος ως κλάσμα 0…1 σε μεταβλητή CSS· το CSS το κάνει πλάτος.
  const at = (v: number) => ({ '--mb-w': Math.min(1, v / max) } as CSSProperties)
  const year = activeYm.slice(0, 4)
  const W = {
    chart: (yy: string) => `Δαπάνες ανά μήνα, ${yy}`, expected: 'αναμένονται', target: 'Στόχος', none: 'καμία δαπάνη',
    max: 'μέγιστο', dashed: 'Διακεκομμένα: αναμένονται.',
    source: (yy: string, d: string) => `Πηγή: δαπάνες και λογαριασμοί ${yy}${d ? ` · ενημέρωση ${d}` : ''}`,
    ...words,
  }
  const shownOf = (d: MonthBar) => (d.future ? d.expected ?? 0 : d.ym === activeYm ? top(d) : d.value)
  const say = (d: MonthBar) => {
    const v = shownOf(d)
    return `${d.label} ${v > 0 ? `${d.future ? `${W.expected} ` : ''}${feAuto(v)}` : W.none}`
  }
  const label = `${W.chart(year)}: ${data.map(say).join(', ')}${tgt ? `. ${W.target} ${feAuto(tgt)}` : ''}`
  const activeIdx = Math.max(0, data.findIndex(d => d.ym === activeYm))
  const maxIdx = data.reduce((m, d, i) => (!d.future && d.value > (m < 0 ? 0 : data[m].value) ? i : m), -1)
  const lastFuture = data.reduce((m, d, i) => (d.future && (d.expected ?? 0) > 0 ? i : m), -1)
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = data.length
    const cur = hi ?? activeIdx
    const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? Math.min(n - 1, cur + 1)
      : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? Math.max(0, cur - 1)
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null
    if (next == null) return
    e.preventDefault()
    setHi(next)
  }
  const tgtRight = tgt != null && tgt / max > 0.6
  return (
    <figure className="mb" data-chart="budget" style={{ margin: 0, display: 'grid', gap: 8 }}>
      <div role="img" aria-label={label} tabIndex={0} className="mb-plot" onKeyDown={onKey}
        onFocus={() => { setFocused(true); if (hi == null) setHi(activeIdx) }}
        onBlur={() => { setFocused(false); setHi(null) }}>
        {tgt != null && (
          // Η ΕΤΙΚΕΤΑ ΤΟΥ ΣΤΟΧΟΥ ΣΕ ΔΙΚΗ ΤΗΣ ΣΕΙΡΑ: ποτέ πάνω σε ράβδο ή ποσό.
          <div className="mb-row mb-tgt-row" aria-hidden="true">
            <span />
            <span className="mb-track mb-track-bare">
              <span className="mb-tgt-label bud-num" style={at(tgt)} data-right={tgtRight ? '' : undefined}>{W.target} {feAuto(tgt)}</span>
            </span>
            <span />
          </div>
        )}
        {data.map((d, i) => {
          const active = d.ym === activeYm
          const on = hi === i
          const v = shownOf(d)
          const strong = active || i === maxIdx || i === lastFuture || on
          return (
            <div key={d.ym} className="mb-row" data-on={on && focused ? '' : undefined} onMouseEnter={() => setHi(i)} onMouseLeave={() => { if (!focused) setHi(null) }} aria-hidden="true">
              <span className="mb-m" style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: active ? 600 : 400 }}>{d.label}</span>
              <span className="mb-track">
                {tgt != null && <span className="mb-tgt" style={at(tgt)} />}
                {d.future ? (
                  (d.expected ?? 0) > 0 && <span className="mb-bar mb-dash" style={at(d.expected ?? 0)} />
                ) : (
                  <>
                    {active && (d.expected ?? 0) > d.value && <span className="mb-bar mb-dash" style={at(d.expected ?? 0)} />}
                    {d.value > 0 && <span className="mb-bar ch-hbar" style={{ ...at(d.value), ...toneVar(active ? 'ink' : 'out'), ['--ch-i' as string]: i }} />}
                  </>
                )}
              </span>
              <span className="mb-v bud-num" style={{ color: strong ? 'var(--text-primary)' : 'var(--text-tertiary)', fontWeight: strong ? 600 : 400 }}>
                {v > 0 ? feAuto(v) : ''}
              </span>
            </div>
          )
        })}
      </div>
      <span className="sr-only" aria-live="polite">{focused && hi != null ? say(data[hi]) : ''}</span>
      <figcaption className="mb-src">
        {maxIdx >= 0 && <span>{data[maxIdx].label}: {W.max}. </span>}
        {(lastFuture >= 0 || (data[activeIdx]?.expected ?? 0) > (data[activeIdx]?.value ?? 0)) && <span>{W.dashed} </span>}
        {W.source(year, asOf ?? '')}
      </figcaption>
      <style>{CHART_CSS}</style>
      <style>{`
        .mb-plot { display: grid; gap: 4px; border-radius: 6px; }
        .mb-plot:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
        .mb-row { display: grid; grid-template-columns: 2.6em minmax(0, 1fr) 6.4em; align-items: center; column-gap: 10px; min-height: 22px; }
        .mb-row[data-on] .mb-track { box-shadow: 0 0 0 2px var(--text-primary); }
        .mb-m { font-size: var(--fs-xs); font-family: ${T.font.sans}; white-space: nowrap; }
        .mb-v { font-size: var(--fs-xs); text-align: right; white-space: nowrap; }
        .mb-track { position: relative; display: block; height: 12px; border-radius: ${T.radius.xs}px; background: var(--chart-grid); }
        .mb-track-bare { background: transparent; height: 16px; }
        .mb-bar { position: absolute; left: 0; top: 0; bottom: 0; display: block; width: calc(var(--mb-w, 0) * 100%); }
        .mb-dash { border: 1px dashed var(--text-tertiary); border-radius: ${T.radius.xs}px; box-sizing: border-box; background: transparent; }
        .mb-tgt { position: absolute; left: calc(var(--mb-w, 0) * 100%); top: -3px; bottom: -3px; border-left: 1px dashed var(--text-secondary); z-index: 1; }
        .mb-tgt-label { position: absolute; bottom: 0; left: calc(var(--mb-w, 0) * 100%); }
        .mb-tgt-label[data-right] { left: auto; right: calc(100% - var(--mb-w, 0) * 100%); }
        .mb-tgt-label { font-size: var(--fs-xs); color: var(--text-secondary); white-space: nowrap; }
        .mb-src { font-size: var(--fs-xs); color: var(--text-tertiary); font-family: ${T.font.sans}; }
      `}</style>
    </figure>
  )
}

/**
 * Η ΚΑΤΑΝΟΜΗ ΩΣ ΠΙΝΑΚΑΣ, ΟΧΙ ΔΕΥΤΕΡΟ ΔΙΑΓΡΑΜΜΑ (αξιολόγηση #748). Ο δακτύλιος
 * δίπλα στις ράβδους ήταν δεύτερο διάγραμμα στην ίδια κάρτα και στα τηλέφωνα
 * έκοβε τα ονόματα των κατηγοριών. Ο πίνακας τα τυλίγει σε δύο γραμμές και
 * τα ποσοστά αθροίζουν 100 (`percentShares`). Πίσω από το «Δεδομένα».
 */
export function SplitTable({ slices, words }: {
  slices: { label: string; value: number }[]
  words?: { data: string; category: string; amount: string; share: string; total: string }
}) {
  const [open, setOpen] = useState(false)
  const rows = slices.filter(s => s.value > 0).sort((a, b) => b.value - a.value)
  if (!rows.length) return null
  const shares = percentShares(rows.map(r => r.value))
  const total = rows.reduce((s, r) => s + r.value, 0)
  const W = { data: 'Δεδομένα ανά κατηγορία', category: 'Κατηγορία', amount: 'Ποσό', share: 'Μερίδιο', total: 'Σύνολο', ...words }
  return (
    <div className="st">
      <button type="button" className="st-toggle" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span>{W.data}</span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .18s' }}><polyline points="9 18 15 12 9 6" /></svg>
      </button>
      {open && (
        <table className="st-table">
          <thead><tr><th scope="col">{W.category}</th><th scope="col">{W.amount}</th><th scope="col">{W.share}</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.label}><th scope="row">{r.label}</th><td className="bud-num">{feAuto(r.value)}</td><td className="bud-num">{fpRate(shares[i])}</td></tr>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">{W.total}</th><td className="bud-num">{feAuto(total)}</td><td className="bud-num">{fpRate(100)}</td></tr></tfoot>
        </table>
      )}
      <style>{`
        .st-toggle { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; margin-left: -14px; border: 0; border-radius: 10px; background: transparent; color: var(--text-primary); font-family: ${T.font.sans}; font-size: var(--fs-note); font-weight: 600; cursor: pointer; }
        .st-toggle:hover { background: var(--bg-hover); }
        .st-toggle:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
        .st-table { width: 100%; border-collapse: collapse; font-family: ${T.font.sans}; font-size: var(--fs-note); table-layout: fixed; }
        .st-table th, .st-table td { padding: 8px 0; text-align: right; vertical-align: top; border-top: 1px solid var(--border-subtle); font-weight: 400; color: var(--text-secondary); }
        .st-table th:first-child { text-align: left; color: var(--text-primary); overflow-wrap: anywhere; padding-right: 8px; }
        .st-table thead th { font-size: var(--fs-xs); color: var(--text-tertiary); border-top: 0; }
        .st-table thead th:nth-child(2) { width: 34%; }
        .st-table thead th:nth-child(3) { width: 22%; }
        .st-table tfoot th, .st-table tfoot td { font-weight: 600; color: var(--text-primary); }
      `}</style>
    </div>
  )
}
