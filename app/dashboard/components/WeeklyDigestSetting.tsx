'use client'
// ═══════════════════════════════════════════════════════════════════════════
// «ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΜΕ EMAIL»: ΚΛΕΙΣΤΗ ΜΕΧΡΙ ΝΑ ΤΗΝ ΑΝΟΙΞΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// Ενα email τη Δευτέρα με ό,τι εκκρεμεί: βήματα ως τον λογιστή, ενοίκιο του
// μήνα που δεν σημειώθηκε, προθεσμίες των επόμενων ημερών, έγγραφα στα
// Εισερχόμενα. Αν δεν εκκρεμεί τίποτα, δεν φεύγει τίποτα.
//
// ΓΡΑΦΕΤΑΙ ΣΤΟΝ ΛΟΓΑΡΙΑΣΜΟ, ΟΧΙ ΣΤΟΝ ΠΙΝΑΚΑ ΤΩΝ ΥΠΕΝΘΥΜΙΣΕΩΝ. Οπως η «Γλώσσα
// μηνυμάτων και email» (MsgLanguageSetting): `user_metadata`, με τον χρόνο της
// αλλαγής (lib/digest/weeklyPref.ts). Γι' αυτό αποθηκεύεται μόνος του με το
// πάτημα. Δεν κρέμεται από τον διακόπτη «Υπενθυμίσεις με email»: είναι άλλο
// μήνυμα, στη διεύθυνση του λογαριασμού.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { notifyError } from '@/components/Toast'
import { failed } from '@/lib/core/dbError'
import { weeklyDigestOn, weeklyDigestPatch, WEEKLY_HORIZON_DAYS } from '@/lib/digest/weeklyPref'
import { Toggle } from './UIComponents'
import { SetRow } from './SettingsKit'
import { useAppEn } from '@/lib/i18n/appEn'

export default function WeeklyDigestSetting() {
  // Κλειστή ώσπου να διαβαστεί ο λογαριασμός: αυτή είναι και η προεπιλογή.
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const W = useAppEn('settings')?.digest
  const X = useAppEn('errors')

  useEffect(() => {
    let live = true
    void createClient().auth.getSession().then(({ data }) => {
      if (live) setOn(weeklyDigestOn(data.session?.user?.user_metadata))
    })
    return () => { live = false }
  }, [])

  async function change(next: boolean) {
    if (busy || next === on) return
    setBusy(true)
    const { error } = await createClient().auth.updateUser({ data: weeklyDigestPatch(next) })
    setBusy(false)
    if (error) {
      notifyError(W && X ? X.failed(next ? W.onFailed : W.offFailed, error) : failed(next ? 'Η εβδομαδιαία σύνοψη δεν άνοιξε' : 'Η εβδομαδιαία σύνοψη δεν έκλεισε', error))
      return
    }
    setOn(next)
  }

  return (
    <SetRow title={W ? W.title : 'Εβδομαδιαία σύνοψη με email'}
      desc={W ? W.desc(WEEKLY_HORIZON_DAYS) : `Κάθε Δευτέρα πρωί, ένα σύντομο μήνυμα στη διεύθυνση του λογαριασμού σου με ό,τι εκκρεμεί: πόσα βήματα μένουν ως τον λογιστή, ενοίκια του μήνα που δεν σημείωσες ως πληρωμένα, προθεσμίες των επόμενων ${WEEKLY_HORIZON_DAYS} ημερών και έγγραφα στα Εισερχόμενα. Αν δεν εκκρεμεί τίποτα, δεν σου στέλνουμε τίποτα. Το σταματάς από εδώ ή από τον σύνδεσμο σε κάθε μήνυμα.`}
      control={<Toggle ariaLabel={W ? W.title : 'Εβδομαδιαία σύνοψη με email'} on={on} onChange={v => { void change(v) }} />} />
  )
}
