'use client'

// ═══════════════════════════════════════════════════════════════════════════
// Η ΦΩΝΗΤΙΚΗ ΟΘΟΝΗ ΤΗΣ ΝΟΑΣ (10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης: «να ανοίγει φουλ screen η μπάλα όπως στο ChatGPT». Η γραπτή
// συνομιλία μένει πάνελ· η φωνή παίρνει όλη την οθόνη, σε κάθε πλάτος. Τρία
// πράγματα και τίποτα άλλο: η μεγάλη σφαίρα στο κέντρο με τις καταστάσεις
// της, μία γραμμή ζωντανής λεζάντας και δύο στρογγυλά κουμπιά (μικρόφωνο,
// τέλος).
//
// Το κέλυφος (`useOverlayShell`) δίνει ό,τι και κάθε παράθυρο της εφαρμογής:
// εστίαση μέσα και επιστροφή μετά, Tab που δεν βγαίνει, Escape που κλείνει,
// κλείδωμα της κύλισης από κάτω.
//
// ΜΕΙΩΜΕΝΗ ΚΙΝΗΣΗ: καμία είσοδος με κίνηση, απλή εναλλαγή. Η σφαίρα μένει
// ακίνητη και η κατάσταση λέγεται με λέξη στη λεζάντα.
// ═══════════════════════════════════════════════════════════════════════════
import { useOverlayShell } from '@/components/ThemeCore'
import { NoaOrb, type NoaState } from '../NoaOrb'

export interface NoaVoiceText {
  view: string
  mute: string
  unmute: string
  end: string
  confirm: string
  cancel: string
}

export function NoaVoice({ state, pulse, caption, alert, muted, announce, text, onToggleMic, onEnd, confirm }: {
  state: NoaState
  pulse?: number | string
  /** Μία γραμμή: ό,τι ακούγεται, η κατάσταση ή η αρχή της απάντησης. */
  caption: string
  /** Μήνυμα σφάλματος: δεν κόβεται σε μία γραμμή, διαβάζεται ολόκληρο. */
  alert?: boolean
  muted: boolean
  announce: string
  text: NoaVoiceText
  onToggleMic: () => void
  /** Σταθερή ταυτότητα: το κέλυφος την έχει στις εξαρτήσεις του. */
  onEnd: () => void
  /**
   * Ενέργεια που γράφει και περιμένει πάτημα. Η Νόα έχει πει «Χρειάζεται
   * επιβεβαίωση στην οθόνη.» και σωπαίνει ώσπου να πατηθεί ένα από τα δύο.
   */
  confirm?: { label: string; onConfirm: () => void; onCancel: () => void }
}) {
  const { panelRef } = useOverlayShell(true, onEnd)
  return (
    <div ref={panelRef} tabIndex={-1} className="pa-voice" role="dialog" aria-modal="true" aria-label={text.view}>
      <div className="pa-voice-stage">
        <span className="pa-voice-orb"><NoaOrb size={220} state={state} pulse={pulse} announce={announce} /></span>
        <p className="pa-voice-caption" data-muted={muted && !alert ? '' : undefined} data-alert={alert ? '' : undefined}>{caption}</p>
        {confirm && (
          <div className="pa-voice-confirm" role="group" aria-label={confirm.label}>
            <p className="pa-voice-confirm-what">{confirm.label}</p>
            <div className="pa-voice-confirm-row">
              <button type="button" className="pa-voice-choice" onClick={confirm.onCancel}>{text.cancel}</button>
              <button type="button" className="pa-voice-choice" data-primary="" onClick={confirm.onConfirm}>{text.confirm}</button>
            </div>
          </div>
        )}
      </div>
      <div className="pa-voice-bar">
        <button type="button" className="pa-voice-btn" aria-label={text.mute} aria-pressed={muted}
          title={muted ? text.unmute : text.mute} onClick={onToggleMic}>
          {muted
            ? <svg aria-hidden="true" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l18 18" /><path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.7-1.3" /><path d="M19 10a7 7 0 0 1-1.2 3.9M5 10a7 7 0 0 0 11.4 5.4M12 17v4" /></svg>
            : <svg aria-hidden="true" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v4" /></svg>}
        </button>
        <button type="button" className="pa-voice-btn pa-voice-end" aria-label={text.end} title={text.end} onClick={onEnd}>
          <svg aria-hidden="true" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </div>
    </div>
  )
}
