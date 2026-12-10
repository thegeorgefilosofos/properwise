'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΠΗΓΕΣ ΚΑΙ ΥΠΟΛΟΓΙΣΜΟΣ ΜΙΑΣ ΑΠΑΝΤΗΣΗΣ (σχέδιο NP1/NP2, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ετικέτα πηγής κάτω από την απάντηση («Ε9 · Παγκράτι», «ν. 4223/2013, άρθρο 6»),
// μικρός πίνακας υπολογισμού και φύλλο που ανοίγει από κάτω με την εγγραφή που
// χρησιμοποίησε η Νόα.
//
// ΣΗΜΕΡΑ ΔΕΝ ΕΜΦΑΝΙΖΕΤΑΙ ΠΟΥΘΕΝΑ, ΕΠΙΤΗΔΕΣ. Το /api/anthropic επιστρέφει μόνο
// κείμενο: καμία απάντηση δεν λέει ποια εγγραφή ή ποιο ποσό χρησιμοποίησε. Μια
// ετικέτα πηγής που τη μαντεύει η οθόνη θα ήταν παραπομπή που δεν έγινε. Τα
// συστατικά αποδίδονται μόνο όταν ένα μήνυμα φέρει `sources` ή `calc` από τον
// διακομιστή· ως τότε τα πεδία μένουν άδεια και δεν φαίνεται τίποτα.
// Κάθε τιμή (ποσό, επιφάνεια, ημερομηνία) έρχεται ΗΔΗ μορφοποιημένη από τον
// κώδικα που την υπολόγισε· εδώ δεν γράφεται ούτε ψηφίο.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useRef } from 'react'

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
}

/** Μία γραμμή του πίνακα υπολογισμού. `total` για τη γραμμή του αποτελέσματος. */
export interface NoaCalcRow { label: string; value: string; total?: boolean }

const DocIcon = () => (
  <svg aria-hidden="true" width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></svg>
)
const LawIcon = () => (
  <svg aria-hidden="true" width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v18M5 21h14M3 8h18" /><path d="m6 8-3 7a3 3 0 0 0 6 0zM18 8l-3 7a3 3 0 0 0 6 0z" /></svg>
)

/** Οι ετικέτες πηγής μιας απάντησης. Η εγγραφή με πεδία ανοίγει φύλλο. */
export function NoaSourceChips({ sources, onOpen }: { sources: NoaSource[]; onOpen: (s: NoaSource) => void }) {
  return (
    <div className="pa-src-row">
      {sources.map(s => s.kind === 'record' && s.fields?.length
        ? <button key={s.id} type="button" className="pa-src" data-kind={s.kind} onClick={() => onOpen(s)} aria-haspopup="dialog"><DocIcon />{s.label}</button>
        : <span key={s.id} className="pa-src" data-kind={s.kind}>{s.kind === 'law' ? <LawIcon /> : <DocIcon />}{s.label}</span>)}
    </div>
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
export function NoaSourceSheet({ source, subtitle, closeLabel, onClose, onOpenRecord }: {
  source: NoaSource; subtitle: string; closeLabel: string; onClose: () => void; onOpenRecord: (tab: string) => void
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
      </div>
    </>
  )
}
