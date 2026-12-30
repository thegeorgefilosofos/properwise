'use client'
// «Ιδιοκτήτης» στα επιλεγμένα ακίνητα του Χαρτοφυλακίου: υπάρχων ή νέος. Γράφει το
// `client_id`, με το οποίο ομαδοποιούν φόρος, ΕΝΦΙΑ και καταστάσεις (lib/data/owners.ts).
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import * as propertyStore from '@/lib/data/properties'
import { ownerProblem, saveOwner, type OwnerRow } from '@/lib/data/owners'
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
  const n = propertyIds.length

  const save = async () => {
    const bad = pick === NEW ? ownerProblem(name, afm) : null
    if (bad) {
      setError(bad === 'name' ? (O ? O.needsName : 'Γράψε το όνομα του ιδιοκτήτη.') : (O ? O.badAfm : 'Το ΑΦΜ του ιδιοκτήτη δεν είναι σωστό. Έλεγξε τα 9 ψηφία.'))
      return
    }
    setSaving(true); setError('')
    const fail = (e: unknown) => { setSaving(false); setError(O && ER ? ER.failed(O.notSaved, e) : failed('Ο ιδιοκτήτης δεν αποθηκεύτηκε', e)) }
    let id: string | null = pick === NONE ? null : pick
    if (pick === NEW) {
      const w = await saveOwner(supabase, userId, owners, name, afm)
      if (!w.id) { fail(w.error); return }
      id = w.id
    }
    const { error: e } = await propertyStore.setOwner(supabase, userId, propertyIds, id)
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
        <Btn variant="primary" onClick={() => void save()} disabled={saving}>{saving ? (O ? O.saving : 'Αποθήκευση…') : (O ? O.save : 'Αποθήκευση')}</Btn>
      </>}>
      <CustomSelect ariaLabel={O ? O.title : 'Ιδιοκτήτης'} value={pick} onChange={v => { setPick(v); setError('') }}
        options={[
          ...owners.map(o => ({ value: o.id, label: o.full_name, ...(o.afm ? { description: `${O ? O.afmShort : 'ΑΦΜ'} ${o.afm}` } : {}) })),
          { value: NEW, label: O ? O.newOwner : 'Νέος ιδιοκτήτης' },
          { value: NONE, label: O ? O.none : 'Χωρίς ιδιοκτήτη' },
        ]} />
      {pick === NEW && <>
        <Field label={O ? O.name : 'Ονοματεπώνυμο ή επωνυμία'}>
          <input aria-label={O ? O.name : 'Ονοματεπώνυμο ή επωνυμία'} style={inputStyle} value={name} onChange={e => { setName(e.target.value); setError('') }} onFocus={onFocus} onBlur={onBlur} autoComplete="off" />
        </Field>
        <Field label={O ? O.afm : 'ΑΦΜ (προαιρετικό)'}>
          <input aria-label={O ? O.afm : 'ΑΦΜ (προαιρετικό)'} style={numInputStyle} inputMode="numeric" value={afm} onChange={e => { setAfm(e.target.value); setError('') }} onFocus={onFocus} onBlur={onBlur} autoComplete="off" />
        </Field>
      </>}
      {error && <InfoBanner tone="warning">{error}</InfoBanner>}
    </Modal>
  )
}
