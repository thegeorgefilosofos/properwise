'use client'
// ═══════════════════════════════════════════════════════════════════════════
// «ΠΕΡΙΣΣΟΤΕΡΑ ΕΡΓΑΛΕΙΑ»: ΟΛΑ ΕΔΩ, ΕΝΑ ΠΑΤΗΜΑ ΜΑΚΡΙΑ, ΚΑΡΦΙΤΣΩΜΑ ΣΤΗ ΜΠΑΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Στον απλό χώρο (lib/nav/workspace.ts) η μπάρα κρατά τις πέντε δουλειές του
// ιδιοκτήτη. Τα υπόλοιπα εργαλεία ζουν εδώ, ολόκληρα: ίδια οθόνη, ίδιο πακέτο,
// ίδιο λουκέτο όπου υπάρχει. Κάθε γραμμή ανοίγει το εργαλείο· η πινέζα στα δεξιά
// το βάζει στη μπάρα και, ξαναπατημένη, το βγάζει. Η επιλογή μένει στον
// λογαριασμό (onboarding_progress.revealed_tabs), σε κάθε συσκευή.
// ═══════════════════════════════════════════════════════════════════════════
import { Modal } from '@/components/Theme'
import { LockBadge } from '../FeatureLock'
import { Toggle } from '../UIComponents'
import { ic, TOOLS_LABEL } from './nav'
import { useAppEn } from '@/lib/i18n/appEn'

export interface ToolRow {
  id: string
  label: string
  note: string
  icon: string
  /** Θέλει ανώτερο πακέτο: ανοίγει την ίδια κλειδωμένη οθόνη με πριν. */
  locked: boolean
  /** Το καρφίτσωσε ο χρήστης. */
  pinned: boolean
  /** Στη μπάρα από τα δεδομένα του (βραχυχρόνια): δεν ξεκαρφιτσώνεται, όπως οι βασικές. */
  auto: boolean
  /** Εχει θέση στη μπάρα (lib/nav/workspace.ts, `canPin`): χωρίς αυτήν, καμία πινέζα. */
  pinnable: boolean
}

const PIN = 'M12 17v5|M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z'
const SEARCH = 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z|m21 21-4.3-4.3'

export function ToolsSheet({ open, onClose, tools, onOpen, onPin, showAll, onShowAll, onSearch, kbdHint }: {
  open: boolean
  onClose: () => void
  tools: readonly ToolRow[]
  onOpen: (id: string) => void
  onPin: (id: string, pinned: boolean) => void
  showAll: boolean
  onShowAll: (v: boolean) => void
  onSearch: () => void
  kbdHint: string
}) {
  const E = useAppEn('shell')?.tools
  return (
    <Modal open={open} onClose={onClose} title={E ? E.label : TOOLS_LABEL} size="md"
      subtitle={E ? E.subtitle : 'Ανοίγουν από εδώ. Με την πινέζα μπαίνουν στη μπάρα και βγαίνουν ξανά.'}>
      <ul className="tools-list">
        {tools.map(t => (
          <li key={t.id} className="tools-row" data-tool={t.id}>
            <button type="button" className="tools-open po-hov-fill" onClick={() => onOpen(t.id)}>
              <span className="tools-ico" aria-hidden="true">{ic(t.icon)}</span>
              <span className="tools-txt">
                <span className="tools-name">{t.label}{t.locked && <LockBadge />}</span>
                <span className="tools-note">{t.auto ? `${E ? E.notes[t.id] ?? t.note : t.note} · ${E ? E.autoNote : 'στη μπάρα για τη βραχυχρόνια'}` : E ? E.notes[t.id] ?? t.note : t.note}</span>
              </span>
            </button>
            {!t.auto && t.pinnable && (
              <button type="button" className="tools-pin po-hov-fill" aria-pressed={t.pinned}
                aria-label={t.pinned ? (E ? E.unpin(t.label) : `Βγάλε από τη μπάρα: ${t.label}`) : (E ? E.pin(t.label) : `Βάλε στη μπάρα: ${t.label}`)}
                title={t.pinned ? (E ? E.unpinTitle : 'Στη μπάρα. Πάτα για να βγει.') : (E ? E.pinTitle : 'Βάλ’ το στη μπάρα')}
                onClick={() => onPin(t.id, !t.pinned)}>
                {ic(PIN)}
              </button>
            )}
          </li>
        ))}
        <li className="tools-row">
          <button type="button" className="tools-open po-hov-fill" onClick={onSearch}>
            <span className="tools-ico" aria-hidden="true">{ic(SEARCH)}</span>
            <span className="tools-txt">
              <span className="tools-name">{E ? E.search : 'Αναζήτηση'}</span>
              <span className="tools-note">{E ? E.searchNote : 'Ακίνητο, ενοικιαστής, έγγραφο ή εντολή'} · {kbdHint}</span>
            </span>
          </button>
        </li>
      </ul>
      <div className="tools-all">
        <Toggle on={showAll} onChange={onShowAll} label={E ? E.showAll : 'Όλα τα εργαλεία στη μπάρα'} />
      </div>
    </Modal>
  )
}
