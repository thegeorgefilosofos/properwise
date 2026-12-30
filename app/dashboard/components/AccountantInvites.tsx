'use client'
// Τα αιτήματα πρόσβασης λογιστή προς εμένα. Ζουν σε δικό τους αρχείο γιατί
// φαίνονται σε δύο σημεία: μέσα στη Λογιστική και στην πρώτη οθόνη όποιου δεν
// έχει ακόμη ακίνητο. Το email της πρόσκλησης στέλνει στη Λογιστική και η
// Λογιστική ανοίγει μόνο με επιλεγμένο ακίνητο· χωρίς τη δεύτερη θέση ο πελάτης
// χωρίς ακίνητο δεν έβρισκε πουθενά το «Αποδοχή» ή το «Όχι».

import { useAppEn } from '@/lib/i18n/appEn'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { T, Btn } from '@/components/Theme'
import { invitesForMe, answerInvite, inviteSender, firmInviteForMe, acceptFirmInvite, closeFirmInvite, REFERRAL_SAVED_EVENT, type ReceivedInvite, type FirmInvite } from '@/lib/data/accountantInvites'
import { confirmDialog } from '@/components/confirmBus'
import * as accountantLink from '@/lib/data/accountantLink'
import { MFA_REQUIRED } from '@/lib/auth/mfa'
import { notify, notifyError } from '@/components/Toast'
import { FEATURE_MIN_PLAN } from '@/lib/billing/entitlements'
import { PLANS } from '@/lib/billing/plans'

/**
 * Ο ΛΟΓΙΣΤΗΣ ΖΗΤΑ ΠΡΟΣΒΑΣΗ ΚΑΙ ΑΠΟΦΑΣΙΖΕΙ Ο ΠΕΛΑΤΗΣ.
 *
 * Η μαζική πρόσκληση του λογιστή φτάνει εδώ ως μία γραμμή ανά λογιστή. Μέχρι το
 * «Αποδοχή» ο λογιστής δεν βλέπει τίποτα· με το «Αποδοχή» βγαίνει (ή ανανεώνεται)
 * ο ίδιος σύνδεσμος που θα έστελνε ο πελάτης με το χέρι και η σύνδεση γράφεται
 * με αυτόν. Ανακαλείται όπως κάθε άλλη, από τις Ρυθμίσεις.
 *
 * ΠΟΙΟΣ ΡΩΤΑ ΕΙΝΑΙ Η ΔΙΕΥΘΥΝΣΗ ΤΟΥ, ΟΧΙ ΤΟ ΟΝΟΜΑ ΠΟΥ ΕΓΡΑΨΕ (20261021120000).
 * Το όνομα το γράφει ελεύθερα ο αποστολέας· η διεύθυνση είναι επιβεβαιωμένη
 * από τον λογαριασμό του. Η οθόνη δεν λέει «ο λογιστής σου»: δεν το ξέρει. Και
 * το «Αποδοχή» ρωτά ξανά, με τη διεύθυνση γραμμένη, πριν ανοίξει ο φάκελος.
 *
 * ΔΕΝ ΚΑΤΑΛΑΜΒΑΝΕΙ ΧΩΡΟ ΟΤΑΝ ΔΕΝ ΕΧΕΙ ΝΑ ΠΕΙ ΤΙΠΟΤΑ, όπως και τα αιτήματα.
 */
export default function AccountantInvites({ userId, canShare }: { userId: string; canShare: boolean }) {
  const supabase = useMemo(() => createClient(), [])
  const [invites, setInvites] = useState<ReceivedInvite[]>([])
  const [firm, setFirm] = useState<FirmInvite | null>(null)
  const [busy, setBusy] = useState('')
  // Τα αγγλικά της πρόσκλησης, ή `null` στα ελληνικά (φάση 5β).
  const I = useAppEn('accounting')?.invites

  useEffect(() => { void invitesForMe(supabase).then(setInvites) }, [supabase])

  // ΤΟ ΓΡΑΦΕΙΟ ΑΠΟ ΤΟΝ ΣΥΝΔΕΣΜΟ ΤΟΥ ΟΠΟΙΟΥ ΓΡΑΦΤΗΚΕ (30/12/2026). Ο πελάτης έπρεπε
  // να βρει τη Λογιστική, να βγάλει σύνδεσμο και να τον στείλει πίσω. Τώρα αρκεί
  // το «Αποδοχή». Η βάση δίνει μόνο το όνομα του γραφείου και γράφει μόνο με αυτό.
  useEffect(() => {
    let live = true
    const read = () => { void firmInviteForMe(supabase).then(f => { if (live) setFirm(f) }) }
    read()
    window.addEventListener(REFERRAL_SAVED_EVENT, read)
    return () => { live = false; window.removeEventListener(REFERRAL_SAVED_EVENT, read) }
  }, [supabase])

  const answerFirm = async (f: FirmInvite, accept: boolean) => {
    if (accept && !await confirmDialog({
      title: I ? I.firmConfirmTitle(f.firm) : `Δίνεις πρόσβαση σε «${f.firm}»;`,
      message: I ? I.firmConfirmBody : 'Θα βλέπει, μόνο για ανάγνωση, ό,τι έχει ο φάκελος: ΑΦΜ, ακίνητα, μισθωτήρια, ενοίκια, δαπάνες και τα στοιχεία των ενοικιαστών.\nΔέξου μόνο αν είναι ο λογιστής σου. Την πρόσβαση την ανακαλείς όποτε θέλεις από τις Ρυθμίσεις.',
      confirmLabel: I ? I.confirm : 'Ναι, δώσε πρόσβαση',
    })) return
    setBusy(f.id)
    try {
      if (accept) {
        const link = await accountantLink.issue(supabase, userId)
        if (link === MFA_REQUIRED) { notifyError(I ? I.mfa : accountantLink.MFA_LINK_SAY); return }
        if (!link?.live) { notifyError(I ? I.linkNotCreated : 'Ο σύνδεσμος για τον λογιστή δεν δημιουργήθηκε'); return }
        if (!await acceptFirmInvite(supabase, f.id)) { notifyError(I ? I.acceptFailed : 'Η αποδοχή δεν ολοκληρώθηκε'); return }
        // Αν ανακαλέσει αργότερα, η ίδια κάρτα δεν ξαναρωτά.
        await closeFirmInvite(supabase, f.id)
      } else if (!await closeFirmInvite(supabase, f.id)) { notifyError(I ? I.replyFailed : 'Η απάντηση δεν στάλθηκε'); return }
      setFirm(null)
      if (accept) notify(I ? I.firmAccepted : 'Η πρόσβαση δόθηκε, μόνο για ανάγνωση')
    } finally { setBusy('') }
  }

  const answer = useCallback(async (inv: ReceivedInvite, accept: boolean) => {
    const { who } = inviteSender(inv)
    if (accept && !await confirmDialog({
      title: I ? I.confirmTitle(who) : `Να βλέπει ο λογαριασμός ${who} τον φάκελο;`,
      message: I ? I.confirmBody : `Θα βλέπει, μόνο για ανάγνωση, ό,τι έχει ο φάκελος: ΑΦΜ, ακίνητα, μισθωτήρια, ενοίκια, δαπάνες και τα στοιχεία των ενοικιαστών.\nΔέξου μόνο αν γνωρίζεις τον αποστολέα. Την πρόσβαση την ανακαλείς όποτε θέλεις από τις Ρυθμίσεις.`,
      confirmLabel: I ? I.confirm : 'Ναι, δώσε πρόσβαση',
    })) return
    setBusy(inv.id)
    try {
      if (accept) {
        // Ο ΣΥΝΔΕΣΜΟΣ ΠΡΩΤΑ. Η σύνδεση γράφεται με τον ζωντανό σύνδεσμο του
        // πελάτη· η `issue` τον φτιάχνει ή ανανεώνει τη λήξη του υπάρχοντος.
        const link = await accountantLink.issue(supabase, userId)
        if (link === MFA_REQUIRED) { notifyError(I ? I.mfa : accountantLink.MFA_LINK_SAY); return }
        if (!link?.live) { notifyError(I ? I.linkNotCreated : 'Ο σύνδεσμος για τον λογιστή δεν δημιουργήθηκε'); return }
      }
      const r = await answerInvite(supabase, inv.id, accept)
      if (!r.ok) { notifyError(I ? (accept ? I.acceptFailed : I.replyFailed) : accept ? 'Η αποδοχή δεν ολοκληρώθηκε' : 'Η απάντηση δεν στάλθηκε'); return }
      setInvites(xs => xs.filter(x => x.id !== inv.id))
      if (accept) notify(I ? I.accepted(who) : `Ο λογαριασμός ${who} βλέπει πλέον τον φάκελο, μόνο για ανάγνωση`)
    } finally { setBusy('') }
  }, [supabase, userId, I])

  if (invites.length === 0 && !firm) return null

  return (
    <>
    {firm && (
      <div style={{ margin: '16px 0 0', paddingTop: 14, borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', textAlign: 'left' }}>
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <p style={{ fontWeight: 600, fontSize: 'var(--fs-base)', lineHeight: 1.4, color: 'var(--text-primary)', margin: 0, fontFamily: T.font.sans, overflowWrap: 'anywhere' }}>
            {I ? I.firmTitle(firm.firm) : `Πρόσκληση από «${firm.firm}»`}
          </p>
          <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '4px 0 0', fontFamily: T.font.sans, lineHeight: 1.5 }}>
            {I ? I.firmNote : 'Με την αποδοχή βλέπει τον φάκελο, μόνο για ανάγνωση.'}
          </p>
        </div>
        <span className="act-row" style={{ display: 'flex', gap: 8 }}>
          <Btn variant="secondary" onClick={() => void answerFirm(firm, true)} disabled={!canShare || busy === firm.id}>{I ? I.accept : 'Αποδοχή'}</Btn>
          <Btn variant="ghost" onClick={() => void answerFirm(firm, false)} disabled={busy === firm.id}>{I ? I.no : 'Όχι'}</Btn>
        </span>
      </div>
    )}
    {invites.length > 0 && <div style={{ margin: '16px 0 0', paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
      <p style={{ fontWeight: 600, fontSize: 'var(--fs-base)', lineHeight: 1.3, color: 'var(--text-tertiary)', margin: 0, fontFamily: T.font.sans }}>
        {I ? I.heading(invites.length) : invites.length === 1 ? 'Αίτημα πρόσβασης στον φάκελο' : `${invites.length} αιτήματα πρόσβασης στον φάκελο`}
      </p>
      <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '6px 0 0', fontFamily: T.font.sans, lineHeight: 1.5 }}>
        {I ? I.only : 'Δέξου μόνο αν γνωρίζεις τον αποστολέα. Η διεύθυνση είναι του λογαριασμού που ρωτά· το όνομα το έγραψε ο ίδιος.'}
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0', display: 'grid', gap: 0 }}>
        {invites.map(inv => { const { who, claimed } = inviteSender(inv); return (
          <li key={inv.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '9px 0', borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.5, minWidth: 0, overflowWrap: 'anywhere' }}>
              {who}
              <span style={{ color: 'var(--text-tertiary)' }}>{I ? I.asks(claimed || null) : `${claimed ? ` · δηλώνει «${claimed}»` : ''} · ζητά να βλέπει τον φάκελο, μόνο για ανάγνωση`}</span>
              {!canShare && (
                <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: 'var(--fs-xs)' }}>
                  {I ? I.locked(FEATURE_MIN_PLAN.e2_export) : `Ο σύνδεσμος για τον λογιστή περιλαμβάνεται από το πακέτο «${PLANS[FEATURE_MIN_PLAN.e2_export].name}» και πάνω.`}
                </span>
              )}
            </span>
            <span style={{ display: 'flex', gap: 8 }}>
              <Btn variant="secondary" onClick={() => void answer(inv, true)} disabled={!canShare || busy === inv.id}>{I ? I.accept : 'Αποδοχή'}</Btn>
              <Btn variant="ghost" onClick={() => void answer(inv, false)} disabled={busy === inv.id}>{I ? I.no : 'Όχι'}</Btn>
            </span>
          </li>
        ) })}
      </ul>
    </div>}
    </>
  )
}
