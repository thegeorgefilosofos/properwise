'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΕΙΜΕΝΟ ΜΙΑΣ ΑΠΑΝΤΗΣΗΣ, ΩΣ ΣΕΛΙΔΑ (16/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Παράγραφοι, λίστες, έντονα και μικροί πίνακες από το noaMarkdown.ts. Μόνο
// στοιχεία React: κανένα κομμάτι της απάντησης δεν μπαίνει ως HTML.
// ═══════════════════════════════════════════════════════════════════════════
import { parseAnswer, inlineParts } from './noaMarkdown'

function Inline({ text }: { text: string }) {
  return <>{inlineParts(text).map((p, k) => typeof p === 'string' ? p : 'b' in p ? <strong key={k}>{p.b}</strong> : <em key={k}>{p.i}</em>)}</>
}

export function NoaAnswerText({ text }: { text: string }) {
  return (
    <div className="pa-answer-text">
      {parseAnswer(text).map((b, i) => {
        if (b.t === 'p') return <p key={i}><Inline text={b.text} /></p>
        if (b.t === 'h') return <p key={i} className="pa-md-h"><Inline text={b.text} /></p>
        if (b.t === 'ul') return <ul key={i}>{b.items.map((x, k) => <li key={k}><Inline text={x} /></li>)}</ul>
        if (b.t === 'ol') return <ol key={i} start={b.start}>{b.items.map((x, k) => <li key={k}><Inline text={x} /></li>)}</ol>
        return (
          <div key={i} className="pa-md-table">
            <table>
              <thead><tr>{b.head.map((h, k) => <th key={k} scope="col" data-align={b.align[k]}><Inline text={h} /></th>)}</tr></thead>
              <tbody>{b.rows.map((r, k) => (
                <tr key={k} data-total={b.total[k] ? '' : undefined}>
                  {b.head.map((_, n) => n === 0
                    ? <th key={n} scope="row" data-align={b.align[n]}><Inline text={r[n] ?? ''} /></th>
                    : <td key={n} data-align={b.align[n]}><Inline text={r[n] ?? ''} /></td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )
      })}
    </div>
  )
}
