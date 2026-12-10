// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΦΑΙΡΑ ΤΗΣ ΝΟΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Γυαλί με ζωντανό εσωτερικό: το σχέδιο N1–N4 (10/12/2026) με την κατεύθυνση
// του ιδιοκτήτη για ρευστό φως μέσα στη σφαίρα. Τρία θολά νέφη από τα token του
// θέματος και μία σκοτεινή τσέπη κινούνται αργά κάτω από τη γυάλινη σκίαση (φως από πάνω αριστερά,
// specular, rim, σκιά επαφής). Ολο το σχήμα και όλη η κίνηση είναι CSS στο
// app/globals.css (`.noa-orb`), μόνο με transform και opacity: καμία τιμή
// χρώματος εδώ, κανένας βρόχος JavaScript, κανένας καμβάς.
//
// Η ΚΑΤΑΣΤΑΣΗ ΕΙΝΑΙ ΜΙΑ ΚΛΑΣΗ. Τα στρώματα είναι πάντα τα ίδια· η κλάση
// `noa-orb--{state}` αλλάζει ταχύτητα και συμπεριφορά της ροής. Ετσι η αλλαγή
// κατάστασης δεν ξαναχτίζει το δέντρο και η μετάβαση μένει στο CSS.
//
//   idle        πολύ αργή ροή (13–19″) και ανάσα 1 → 1,02 σε 4″
//   listening   το εσωτερικό φουσκώνει με τη φωνή (`--noa-level`, 0 ως 1)
//   thinking    γρήγορη στροβιλιστική ροή
//   responding  άνθιση από μέσα σε κάθε κομμάτι της απάντησης (`pulse` αλλάζει)
//
// ΜΕΙΩΜΕΝΗ ΚΙΝΗΣΗ: η σφαίρα μένει ακίνητη και το `NoaStateLabel` δείχνει
// εικονίδιο και λέξη. Η σφαίρα από μόνη της δεν λέει τίποτα στον αναγνώστη
// οθόνης· την κατάσταση την ανακοινώνει όποιος τη χρειάζεται (`announce`).
// ═══════════════════════════════════════════════════════════════════════════
import type { CSSProperties } from 'react'
import type { NoaState } from '@/lib/assistant/identity'

export type { NoaState }

/** Κάτω από αυτό το μέγεθος η σφαίρα κρατά μόνο τα στρώματα που διαβάζονται. */
const SMALL_MAX = 64

export function NoaOrb({ size = 40, state = 'idle', pulse, level, announce, className }: {
  size?: number
  state?: NoaState
  /** Αλλάζει σε κάθε κομμάτι της απάντησης: ξαναξεκινά τον παλμό. */
  pulse?: number | string
  /** Η ένταση της φωνής, 0 ως 1, όταν την ξέρει ο καλών. */
  level?: number
  /**
   * Κείμενο για αναγνώστη οθόνης, μόνο εκεί που η σφαίρα είναι η ένδειξη. Η
   * περιοχή `status` υπάρχει από την αρχή (κενή στην αναμονή), ώστε κάθε αλλαγή
   * της να ανακοινώνεται.
   */
  announce?: string
  className?: string
}) {
  const style = { '--s': `${size}px`, ...(level != null ? { '--noa-level': Math.max(0, Math.min(1, level)) } : {}) } as CSSProperties
  return (
    <span className={`noa-orb noa-orb--${state}${size <= SMALL_MAX ? ' noa-orb--sm' : ''}${className ? ` ${className}` : ''}`} style={style}>
      <span aria-hidden="true" className="noa-orb__layers">
        <i className="noa-orb__glow" /><i className="noa-orb__shadow" />
        <i className="noa-orb__ring" /><i key={`p${pulse ?? 0}`} className="noa-orb__pulse" />
        <i className="noa-orb__body" />
        <span className="noa-orb__fluid">
          <span className="noa-orb__flow">
            <i className="noa-orb__cloud noa-orb__cloud--a" /><i className="noa-orb__cloud noa-orb__cloud--b" /><i className="noa-orb__cloud noa-orb__cloud--c" /><i className="noa-orb__cloud noa-orb__cloud--d" />
            <i key={`b${pulse ?? 0}`} className="noa-orb__bloom" />
          </span>
        </span>
        <i className="noa-orb__core" /><i className="noa-orb__rim" /><i className="noa-orb__spec" /><i className="noa-orb__spec2" />
      </span>
      {announce !== undefined ? <span className="sr-only" role="status">{announce}</span> : null}
    </span>
  )
}

/** Εικονίδιο και λέξη ανά κατάσταση. Φαίνεται ΜΟΝΟ με μειωμένη κίνηση. */
export function NoaStateLabel({ state, text }: { state: NoaState; text: string }) {
  return (
    <span className="noa-orb-state" data-state={state} aria-hidden="true">
      <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {state === 'listening' ? <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v4" /></>
          : state === 'thinking' ? <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>
          : state === 'responding' ? <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          : <circle cx="12" cy="12" r="4" />}
      </svg>
      {text}
    </span>
  )
}
