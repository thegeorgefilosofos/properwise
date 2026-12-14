'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ ΕΠΙΒΕΒΑΙΩΣΗΣ: Η ΝΟΑ ΠΡΟΤΕΙΝΕΙ, Ο ΑΝΘΡΩΠΟΣ ΑΠΟΦΑΣΙΖΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Το μοντέλο δεν γράφει τίποτα. Η πρόταση (lib/assistant/tools.ts,
// `propose_action`) φτάνει εδώ υπογεγραμμένη· μόνο το «Επιβεβαίωση» τη στέλνει
// στο /api/noa/confirm. Κάθε τιμή της κάρτας έρχεται ΗΔΗ μορφοποιημένη από τον
// διακομιστή: εδώ δεν γράφεται ούτε ψηφίο.
// ═══════════════════════════════════════════════════════════════════════════
import { CONFIRM_WORDS } from '@/lib/assistant/confirmWords'
import { Btn } from '@/components/Theme'

/** Η κάρτα όπως ζει μέσα στο μήνυμα. */
export interface NoaProposalView {
  token: string
  summary: string
  fields: { label: string; value: string }[]
  /** `failed`: ο διακομιστής αρνήθηκε· `unknown`: το δίκτυο κόπηκε. Καμία από τις δύο δεν ξανανοίγει την κάρτα. */
  state: 'open' | 'busy' | 'done' | 'cancelled' | 'failed' | 'unknown'
}

export function NoaProposalCard({ p, en, onConfirm, onCancel }: {
  p: NoaProposalView; en: boolean; onConfirm: () => void; onCancel: () => void
}) {
  const closed = p.state !== 'open'
  return (
    <div className="pa-prop" role="group" aria-label={p.summary} data-state={p.state}>
      <div className="pa-prop-title">{p.summary}</div>
      {p.fields.length ? (
        <dl className="pa-sheet-grid">
          {p.fields.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
        </dl>
      ) : null}
      {p.state === 'open' || p.state === 'busy' ? (
        <div className="pa-prop-row">
          <Btn variant="primary" disabled={closed} onClick={onConfirm}>{en ? 'Confirm' : CONFIRM_WORDS.confirm}</Btn>
          <Btn variant="secondary" disabled={closed} onClick={onCancel}>{en ? 'Cancel' : CONFIRM_WORDS.cancel}</Btn>
        </div>
      ) : null}
    </div>
  )
}
