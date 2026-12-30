'use client'
// «Ιδιοκτήτης» στα επιλεγμένα ακίνητα του Χαρτοφυλακίου: υπάρχων ή νέος. Γράφει το
// `client_id`, με το οποίο ομαδοποιούν φόρος, ΕΝΦΙΑ και καταστάσεις, μαζί με το όνομα και
// το ΑΦΜ που διαβάζουν το Ε2 και το πακέτο του λογιστή (lib/data/owners.ts).
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { afmDigits } from '@/lib/core/greek'
import { assignOwner, existingOwner, ownerProblem, planOwner, saveOwner, type OwnerRow } from '@/lib/data/owners'
import { Btn, Modal, InfoBanner } from '@/components/Theme'
import { notifyOk } from '@/components/Toast'
import { failed } from '@/lib/core/dbError'
import { useAppEn } from '@/lib/i18n/appEn'
import { CustomSelect } from './UIComponents'
import { Field, inputStyle, numInputStyle, onBlur, onFocus } from './wizardFields'

const NEW = 'new', NONE = 'none'

export default function OwnerAssign({ userId, propertyIds, owners, current, onClose, onSaved }: {
  userId: string; propertyIds: string[]; owners: OwnerRow[];
  /** Ο ιδιοκτήτης που έχουν ήδη όλα τα επιλεγμένα, αν είναι ο ίδιος. */
  current: string | null;
  onClose: () => void; onSaved: () => void | Promise<unknown>;
}) {
  const [supabase] = useState(createClient)
  const O = useAppEn('portfolio')?.ownerAssign
  const ER = useAppEn('errors')
  const [pick, setPick] = useState(current && owners.some(o => o.id === current) ? current : owners[0]?.id ?? NEW)
  const [name, setName] = useState('')
  const [afm, setAfm] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  // Πόσα ακίνητα έχουν άλλο ΑΦΜ, γραμμένο με το χέρι: αλλάζει μόνο με δεύτερο πάτημα.
  const [clash, setClash] = useState(0)
  const n = propertyIds.length

  const edited = () => { setError(''); setClash(0) }

  const save = async () => {
    const bad = pick === NEW ? ownerProblem(name, afm) : null
    if (bad) {
      setError(bad === 'name' ? (O ? O.needsName : 'Γράψε το όνομα του ιδιοκτήτη.') : (O ? O.badAfm : 'Το ΑΦΜ του ιδιοκτήτη δεν είναι σωστό. Έλεγξε τα 9 ψηφία.'))
      return
    }
    setSaving(true); setError('')
    const fail = (e: unknown) => { setSaving(false); setError(O && ER ? ER.failed(O.notSaved, e) : failed('Ο ιδιοκτήτης δεν αποθηκεύτηκε', e)) }
    const known = pick === NEW ? existingOwner(owners, name, afm) : owners.find(o => o.id === pick) ?? null
    const next = pick === NONE ? null : { full_name: known?.full_name ?? name, afm: known?.afm || afmDigits(afm) || null }
    const plan = await planOwner(supabase, userId, propertyIds, next)
    if (plan.error) { fail(plan.error); return }
    if (plan.clashes.length > 0 && clash === 0) { setSaving(false); setClash(plan.clashes.length); return }
    let id: string | null = pick === NONE ? null : pick
    if (pick === NEW) {
      const w = await saveOwner(supabase, userId, owners, name, afm)
      if (!w.id) { fail(w.error); return }
      id = w.id
    }
    const { error: e } = await assignOwner(supabase, userId, propertyIds, id, plan.rows)
    if (e) { fail(e); return }
    await onSaved()
    notifyOk(O ? O.saved(n) : n === 1 ? 'Ο ιδιοκτήτης αποθηκεύτηκε στο ακίνητο' : `Ο ιδιοκτήτης αποθηκεύτηκε σε ${n}\u00a0ακίνητα`)
    onClose()
  }

  return (
    <Modal open onClose={() => { if (!saving) onClose() }} size="sm" title={O ? O.title : 'Ιδιοκτήτης'}
      subtitle={O ? O.sub(n) : n === 1 ? 'Για το ακίνητο που διάλεξες.' : `Για τα ${n}\u00a0ακίνητα που διάλεξες.`}
      footer={<>
        <Btn variant="secondary" onClick={onClose} disabled={saving}>{O ? O.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" onClick={() => void save()} disabled={saving}>{saving ? (O ? O.saving : 'Αποθήκευση…') : clash > 0 ? (O ? O.replace : 'Αντικατάσταση') : (O ? O.save : 'Αποθήκευση')}</Btn>
      </>}>
      <CustomSelect ariaLabel={O ? O.title : 'Ιδιοκτήτης'} value={pick} onChange={v => { setPick(v); edited() }}
        options={[
          ...owners.map(o => ({ value: o.id, label: o.full_name, ...(o.afm ? { description: `${O ? O.afmShort : 'ΑΦΜ'} ${o.afm}` } : {}) })),
          { value: NEW, label: O ? O.newOwner : 'Νέος ιδιοκτήτης' },
          { value: NONE, label: O ? O.none : 'Χωρίς ιδιοκτήτη' },
        ]} />
      {pick === NEW && <>
        <Field label={O ? O.name : 'Ονοματεπώνυμο ή επωνυμία'}>
          <input aria-label={O ? O.name : 'Ονοματεπώνυμο ή επωνυμία'} style={inputStyle} value={name} onChange={e => { setName(e.target.value); edited() }} onFocus={onFocus} onBlur={onBlur} autoComplete="off" />
        </Field>
        <Field label={O ? O.afm : 'ΑΦΜ (προαιρετικό)'}>
          <input aria-label={O ? O.afm : 'ΑΦΜ (προαιρετικό)'} style={numInputStyle} inputMode="numeric" value={afm} onChange={e => { setAfm(e.target.value); edited() }} onFocus={onFocus} onBlur={onBlur} autoComplete="off" />
        </Field>
      </>}
      {clash > 0 && <InfoBanner tone="warning">{O ? O.clash(clash) : clash === 1 ? 'Στα στοιχεία ενός ακινήτου είναι γραμμένο άλλο ΑΦΜ ιδιοκτήτη. Να αντικατασταθεί;' : `Στα στοιχεία ${clash}\u00a0ακινήτων είναι γραμμένο άλλο ΑΦΜ ιδιοκτήτη. Να αντικατασταθεί;`}</InfoBanner>}
      {error && <InfoBanner tone="warning">{error}</InfoBanner>}
    </Modal>
  )
}
