'use client'

// ═══════════════════════════════════════════════════════════════════════════
// «Ο ΚΩΔΙΚΟΣ ΕΙΝΑΙ ΣΤΟ EMAIL»: ΤΟ ΔΕΥΤΕΡΟ ΚΑΙ ΤΕΛΕΥΤΑΙΟ ΒΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
// Ένα πεδίο. Με το έκτο ψηφίο υποβάλλεται μόνο του: κανένα πάτημα. Το κουμπί μένει για
// όποιον διορθώνει. `one-time-code` ώστε το κινητό να προτείνει τον κωδικό πάνω από το
// πληκτρολόγιο. Κοινό στην εγγραφή και στη σύνδεση (lib/auth/emailCode.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Btn, LinkBtn } from '@/components/ThemeCore'
import { T } from '@/components/tokens'
import type { AuthEn } from '@/lib/i18n/authEn'

/** Ό,τι λένε με τις ίδιες λέξεις η εγγραφή και η σύνδεση γύρω από τον κωδικό. */
export const CODE_SAY = { ask: 'Σύνδεση με κωδικό στο email', wrong: 'Ο κωδικός δεν ταιριάζει ή έληξε.', notSent: 'Ο κωδικός δεν στάλθηκε', failed: 'Η σύνδεση δεν έγινε' } as const

/** Πόσα δευτερόλεπτα περνούν ως τη νέα αποστολή: το όριο του παρόχου. */
const RESEND_S = 60
/**
 * ΕΞΙ Ή ΟΚΤΩ ΨΗΦΙΑ: το μήκος είναι ρύθμιση του παρόχου και η σελίδα δεν το ξέρει (στο
 * staging είναι οκτώ, 01/01/2027). Στο έκτο γίνεται έλεγχος χωρίς να κλειδώσει το πεδίο·
 * αν ο χρήστης συνεχίσει, η απάντηση εκείνη αγνοείται και ελέγχεται το όγδοο.
 */
const LEN = 6, MAX = 8

export default function EmailCode({ email, onVerify, onResend, onBack, slot, en }: {
  email: string
  /** Ελέγχει τον κωδικό· επιστρέφει το μήνυμα αν δεν πέρασε. */
  onVerify: (code: string) => Promise<string | null>
  /** Νέα αποστολή· επιστρέφει το μήνυμα αν δεν έφυγε. */
  onResend: () => Promise<string | null>
  onBack: () => void
  /** Το πλαίσιο του captcha, για τη νέα αποστολή. */
  slot?: ReactNode
  en?: AuthEn['emailCode']
}) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [left, setLeft] = useState(RESEND_S)
  const running = useRef('')
  const latest = useRef('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { input.current?.focus({ preventScroll: true }) }, [])
  const waiting = left > 0
  useEffect(() => {
    if (!waiting) return
    const t = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [waiting])

  async function verify(value: string) {
    if (running.current === value || value.length < LEN) return
    running.current = value
    setBusy(true); setError('')
    const problem = await onVerify(value).catch(() => (en ? en.offline : 'Ο κωδικός δεν ελέγχθηκε. Δοκίμασε ξανά.'))
    if (problem && latest.current !== value) return
    running.current = ''
    setBusy(false)
    if (problem) { setError(problem); input.current?.focus() }
  }
  async function resend() {
    setSending(true); setError('')
    const problem = await onResend().catch(() => (en ? en.offline : 'Το email δεν στάλθηκε. Δοκίμασε ξανά.'))
    setSending(false)
    if (problem) setError(problem)
    else { latest.current = ''; setCode(''); setLeft(RESEND_S); input.current?.focus() }
  }

  return (
    <form method="post" noValidate onSubmit={e => { e.preventDefault(); void verify(code) }} style={{ display: 'grid', gap: 16, textAlign: 'center' }}>
      <div>
        <h1 style={{ fontSize: 28, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.035em', lineHeight: 1.2, margin: '0 0 8px' }}>{en ? en.title : 'Γράψε τον κωδικό'}</h1>
        <p role="status" style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' }}>
          {en ? en.sent : 'Τον στείλαμε στο '}<strong style={{ color: 'var(--text-primary)', fontWeight: 600, overflowWrap: 'anywhere' }}>{email}</strong>{en ? '.' : <>.<span style={{ display: 'block' }}>Δες και στα ανεπιθύμητα.</span></>}
        </p>
      </div>
      <input ref={input} id="email-code" name="one-time-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={MAX + 4}
        aria-label={en ? en.label : 'Κωδικός από το email'} aria-invalid={!!error || undefined} aria-describedby={error ? 'email-code-err' : undefined}
        value={code}
        onChange={e => {
          const v = e.target.value.replace(/\D/g, '').slice(0, MAX)
          if (v === code) return
          latest.current = v; running.current = ''
          setCode(v); setError(''); setBusy(false)
          if (v.length === LEN || v.length === MAX) void verify(v)
        }}
        style={{ width: '100%', boxSizing: 'border-box', minHeight: 56, padding: '10px 16px', textAlign: 'center',
          background: 'var(--bg-surface)', border: `1px solid ${error ? 'var(--negative-border)' : 'var(--border-default)'}`, borderRadius: T.radius.btn,
          color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontSize: 24, letterSpacing: '0.3em', textIndent: '0.3em' }} />
      {error && <p id="email-code-err" role="alert" style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--negative-on-container)' }}>{error}</p>}
      {slot}
      <Btn variant="primary" type="submit" field disabled={busy || code.length < LEN}>
        {busy ? (en ? en.checking : 'Έλεγχος…') : (en ? en.go : 'Συνέχεια')}
      </Btn>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--text-tertiary)', display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '4px 20px' }}>
        {waiting
          ? <span style={{ fontVariantNumeric: 'tabular-nums' }}>{en ? en.wait(left) : `Νέος κωδικός σε ${left}″`}</span>
          : <LinkBtn onClick={resend} disabled={sending}>{en ? en.resend : 'Νέος κωδικός'}</LinkBtn>}
        <LinkBtn onClick={onBack}>{en ? en.other : 'Άλλο email'}</LinkBtn>
      </p>
    </form>
  )
}
