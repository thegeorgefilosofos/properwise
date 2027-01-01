'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΠΗΓΕΣ ΚΑΙ ΥΠΟΛΟΓΙΣΜΟΣ ΜΙΑΣ ΑΠΑΝΤΗΣΗΣ (σχέδιο NP1/NP2, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ετικέτα πηγής κάτω από την απάντηση («Ε9 · Παγκράτι», «ν. 4223/2013, άρθρο 6»),
// μικρός πίνακας υπολογισμού και φύλλο που ανοίγει από κάτω με την εγγραφή που
// χρησιμοποίησε η Νόα.
//
// ΤΑ ΣΤΕΛΝΕΙ Ο ΔΙΑΚΟΜΙΣΤΗΣ, ΠΟΤΕ Η ΟΘΟΝΗ (10/12/2026). Το /api/anthropic τα
// βγάζει από τα εργαλεία της Νόας (lib/assistant/tools.ts) και τις παραπομπές
// της απάντησης. Μια ετικέτα πηγής που τη μαντεύει η οθόνη θα ήταν παραπομπή
// που δεν έγινε: τα συστατικά αποδίδονται μόνο όταν ένα μήνυμα φέρει `sources`
// ή `calc` από τον διακομιστή.
// Κάθε τιμή (ποσό, επιφάνεια, ημερομηνία) έρχεται ΗΔΗ μορφοποιημένη από τον
// κώδικα που την υπολόγισε· εδώ δεν γράφεται ούτε ψηφίο.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useRef } from 'react'
import { answerGuide, numberCitations } from '@/lib/assistant/citations'

/** Μία εγγραφή που χρησιμοποίησε η απάντηση. */
export interface NoaSource {
  /** Σταθερό id της εγγραφής (π.χ. το id της γραμμής Ε9). */
  id: string
  /** `record` για εγγραφή του χρήστη, `law` για διάταξη νόμου. */
  kind: 'record' | 'law'
  /** Το κείμενο της ετικέτας: «Ε9 · Παγκράτι». */
  label: string
  /** Ο τίτλος του φύλλου: «Ε9 · Διαμέρισμα, Παγκράτι». */
  title?: string
  /** Τα πεδία της εγγραφής, ήδη μορφοποιημένα. */
  fields?: { label: string; value: string }[]
  /** Τι βγήκε από εδώ: «Από εδώ βγήκε ο κύριος φόρος των …». */
  note?: string
  /** Πού ανοίγει η εγγραφή, με το κείμενο του κουμπιού. */
  open?: { tab: string; label: string }
  /** Η επίσημη πηγή (για νόμο): https, από το μητρώο ισχύος. */
  href?: string
}

/** Μία γραμμή του πίνακα υπολογισμού. `total` για τη γραμμή του αποτελέσματος. */
export interface NoaCalcRow { label: string; value: string; total?: boolean }

const DocIcon = () => (
  <svg aria-hidden="true" width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></svg>
)

/**
 * Οι πηγές μιας απάντησης ως αριθμημένες ετικέτες (16/12/2026): [1] νόμος που
 * ανοίγει την επίσημη πηγή σε νέα καρτέλα, [2] εγγραφή του χρήστη που ανοίγει
 * το φύλλο της, [3] σελίδα του properwise.gr (lib/assistant/citations.ts).
 */
export function NoaSourceChips({ sources, onOpen, label, guideLabel }: { sources: NoaSource[]; onOpen: (s: NoaSource) => void; label: string; guideLabel: string }) {
  const guide = answerGuide(sources)
  return (
    <ol className="pa-src-row" aria-label={label}>
      {numberCitations(sources).map(c => {
        const s = c.source
        const body = <><span className="pa-src-n" aria-hidden="true">{c.n}</span><span className="pa-src-t">{s.label}</span></>
        return (
          <li key={s.id}>
            {c.sheet
              ? <button type="button" className="pa-src" data-kind={s.kind} title={s.title || s.label} onClick={() => onOpen(s)} aria-haspopup="dialog">{body}</button>
              : c.href
                ? <a className="pa-src" data-kind={s.kind} title={s.title || s.label} href={c.href} {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{body}</a>
                : <span className="pa-src" data-kind={s.kind} title={s.title || s.label}>{body}</span>}
          </li>
        )
      })}
      {guide && <li><a className="pa-src" data-kind="guide" href={guide} target="_blank" rel="noopener">{guideLabel}</a></li>}
    </ol>
  )
}

/** Ο μικρός πίνακας υπολογισμού κάτω από την απάντηση. */
export function NoaCalcTable({ rows }: { rows: NoaCalcRow[] }) {
  return (
    <table className="pa-calc">
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} data-total={r.total ? '1' : undefined}>
            <th scope="row">{r.label}</th>
            <td>{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Το φύλλο της εγγραφής, από κάτω μέσα στο πάνελ. Escape ή «×» το κλείνει. */
export function NoaSourceSheet({ source, subtitle, closeLabel, onClose, onOpenRecord, guide }: {
  source: NoaSource; subtitle: string; closeLabel: string; onClose: () => void; onOpenRecord: (tab: string) => void
  /** Ο υπολογιστής ή η σελίδα του properwise.gr για το ίδιο θέμα. */
  guide?: { href: string; label: string } | null
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
  return (
    <>
      <div className="pa-sheet-scrim" aria-hidden="true" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="pa-sheet" role="dialog" aria-label={source.title || source.label}>
        <span className="pa-sheet-grip" aria-hidden="true" />
        <div className="pa-sheet-head">
          <span className="pa-sheet-ico" aria-hidden="true"><DocIcon /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="pa-sheet-title">{source.title || source.label}</div>
            <div className="pa-sheet-sub">{subtitle}</div>
          </div>
          <button type="button" className="pa-sheet-x" onClick={onClose} aria-label={closeLabel}>
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        {source.fields?.length ? (
          <dl className="pa-sheet-grid">
            {source.fields.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
          </dl>
        ) : null}
        {source.note ? <p className="pa-sheet-note">{source.note}</p> : null}
        {source.open ? <button type="button" className="pa-sheet-open" onClick={() => onOpenRecord(source.open!.tab)}><DocIcon />{source.open.label}</button> : null}
        {guide ? <a className="pa-sheet-guide" href={guide.href}>{guide.label}</a> : null}
      </div>
    </>
  )
}
