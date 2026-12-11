'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΥΜΦΩΝΙΑ ΕΝΟΙΚΙΩΝ ΩΣ ΛΩΡΙΔΑ 12 ΜΗΝΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Η χρονιά με μια ματιά: ένα κελί ανά μήνα. Πληρωμένο σε --positive,
// ληξιπρόθεσμο σε --negative, μερικό με το ίδιο χρώμα σε μισή πλήρωση,
// εκκρεμές ουδέτερο, μήνας χωρίς δόση κενό περίγραμμα. Το χρώμα δεν είναι ο
// μόνος φορέας: κάθε κελί έχει γραμμένο μήνα και κατάσταση για τον αναγνώστη
// οθόνης και το υπόμνημα λέει τις λέξεις. Ο πίνακας μένει πίσω από τις
// «Λεπτομέρειες».
// ═══════════════════════════════════════════════════════════════════════════
import type { ReconRow, ReconStatus } from '@/lib/accounting/ledger'
import { T } from '@/components/Theme'

const FILL: Record<ReconStatus, string> = {
  paid: 'var(--positive)',
  partial: 'var(--positive)',
  overdue: 'var(--negative)',
  unpaid: 'color-mix(in srgb, var(--text-tertiary) 35%, transparent)',
}

export function RentStrip({ rows, year, monthShort, statusWord, source, noRent }: {
  rows: readonly ReconRow[]
  year: number
  monthShort: (m0: number) => string
  statusWord: (s: ReconStatus) => string
  /** Μήνας χωρίς δόση, για τον αναγνώστη οθόνης. */
  noRent: string
  /** Η γραμμή πηγής κάτω από τη λωρίδα. */
  source: string
}) {
  const byMonth = new Map<number, ReconRow>()
  for (const r of rows) {
    const [y, m] = r.expected.id.split('-').map(Number)
    if (y === year && m >= 1 && m <= 12) byMonth.set(m, r)
  }
  const cells = Array.from({ length: 12 }, (_, i) => ({ m0: i, row: byMonth.get(i + 1) ?? null }))
  const used = (['paid', 'partial', 'overdue', 'unpaid'] as ReconStatus[]).filter(s => rows.some(r => r.status === s))
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <ol className="rs-strip" aria-label={`${year}`}>
        {cells.map(c => {
          const s = c.row?.status ?? null
          const text = `${monthShort(c.m0)}: ${s ? statusWord(s) : noRent}`
          return (
            <li key={c.m0} className="rs-cell">
              <span className="rs-box" aria-hidden="true" style={{
                background: s && s !== 'partial' ? FILL[s] : 'transparent',
                border: s === 'partial' ? `1px solid ${FILL.partial}` : s ? 'none' : '1px dashed var(--border-default)',
              }}>{s === 'partial' && <span className="rs-half" />}</span>
              <span className="rs-m" aria-hidden="true">{monthShort(c.m0).slice(0, 1)}</span>
              <span className="sr-only">{text}</span>
            </li>
          )
        })}
      </ol>
      {used.length > 0 && (
        <ul className="rs-legend" aria-hidden="true">
          {used.map(s => (
            <li key={s}><span className="rs-key" style={{ background: s === 'partial' ? 'transparent' : FILL[s], border: s === 'partial' ? `1px solid ${FILL.partial}` : 'none' }}>{s === 'partial' && <span className="rs-half" />}</span>{statusWord(s)}</li>
          ))}
        </ul>
      )}
      <p className="rs-src">{source}</p>
      <style>{`
        .rs-strip { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; }
        .rs-cell { display: grid; gap: 4px; justify-items: center; min-width: 0; }
        .rs-box { position: relative; display: block; width: 100%; height: 24px; border-radius: 3px; box-sizing: border-box; overflow: hidden; }
        .rs-half { position: absolute; left: 0; right: 0; bottom: 0; height: 50%; background: var(--positive); }
        .rs-m { font-size: var(--fs-xs); color: var(--text-tertiary); font-family: ${T.font.sans}; line-height: 1; }
        .rs-legend { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: var(--fs-xs); color: var(--text-secondary); font-family: ${T.font.sans}; }
        .rs-legend li { display: inline-flex; align-items: center; gap: 6px; }
        .rs-key { position: relative; overflow: hidden; display: inline-block; width: 10px; height: 10px; border-radius: 2px; box-sizing: border-box; }
        .rs-src { margin: 0; font-size: var(--fs-xs); color: var(--text-tertiary); font-family: ${T.font.sans}; }
      `}</style>
    </div>
  )
}
