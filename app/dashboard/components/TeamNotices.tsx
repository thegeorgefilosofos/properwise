'use client'
// Ό,τι λέει ο πίνακας στο μέλος μιας ομάδας: η πρόσκληση που περιμένει απάντηση και,
// πάνω από ακίνητο που δεν είναι δικό του, ποιανού είναι και τι μπορεί να αλλάξει.
// Η πρόσκληση γινόταν δεκτή μόνη της στην πρώτη σύνδεση (20261230238000).
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { TEAM_SAY } from '@/lib/core/teamSay'
import * as teamStore from '@/lib/data/team'
import { EyeOff } from 'lucide-react'
import { T, Btn, EmptyState } from '@/components/Theme'
import { navLabel } from '@/lib/nav/labels'
import { notifyError, notifyOk } from '@/components/Toast'
import { useAppEn } from '@/lib/i18n/appEn'

export const OWNER_ADDS = TEAM_SAY.team_no_insert

/** Δεν πιάνει χώρο όταν δεν υπάρχει πρόσκληση, όπως και τα αιτήματα λογιστή. */
export function TeamInvites({ onAccepted }: { onAccepted: () => Promise<unknown> }) {
  const supabase = useMemo(() => createClient(), [])
  const N = useAppEn('account')?.teamNotices
  const [invites, setInvites] = useState<teamStore.OrgInvite[]>([])
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    void teamStore.invites(supabase).then(xs => { if (live) setInvites(xs) })
    return () => { live = false }
  }, [supabase])

  const answer = async (inv: teamStore.OrgInvite, accept: boolean) => {
    setBusy(true)
    const ok = await teamStore.answer(supabase, inv.org_id, accept)
    setBusy(false)
    if (!ok) { notifyError(N ? N.failed : 'Η απάντηση δεν γράφτηκε. Δοκίμασε ξανά.'); return }
    setInvites(xs => xs.filter(x => x.org_id !== inv.org_id))
    if (!accept) return
    await onAccepted()
    notifyOk(N ? N.accepted : 'Μπήκες στην ομάδα. Τα ακίνητά της είναι στη λίστα.')
  }

  return <>{invites.map(inv => (
    <div key={inv.org_id} data-team-invite style={{ margin: '16px 0 0', paddingTop: 14, borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', textAlign: 'left' }}>
      <div style={{ flex: '1 1 260px', minWidth: 0 }}>
        <p style={{ fontWeight: 600, fontSize: 'var(--fs-base)', lineHeight: 1.4, color: 'var(--text-primary)', margin: 0, fontFamily: T.font.sans, overflowWrap: 'anywhere' }}>
          {N ? N.title(inv.org_name) : inv.org_name ? `Σε προσκάλεσαν στην ομάδα «${inv.org_name}»` : 'Σε προσκάλεσαν σε ομάδα'}
        </p>
        <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '4px 0 0', fontFamily: T.font.sans, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
          {N ? N.from(inv.inviter) : `Από ${inv.inviter}. Με την αποδοχή βλέπεις τα ακίνητα που σου αναθέτει.`}
        </p>
      </div>
      <span className="act-row" style={{ display: 'flex', gap: 8 }}>
        <Btn variant="secondary" onClick={() => void answer(inv, true)} disabled={busy}>{N ? N.accept : 'Αποδοχή'}</Btn>
        <Btn variant="ghost" onClick={() => void answer(inv, false)} disabled={busy}>{N ? N.no : 'Όχι'}</Btn>
      </span>
    </div>
  ))}</>
}

/** Οι καρτέλες που η βάση δείχνει μόνο στον ιδιοκτήτη: χωρίς τη φράση, το άδειο θα έμοιαζε με «δεν υπάρχει τίποτα». */
const OWNER_ONLY_TABS: ReadonlySet<string> = new Set(['calendar', 'pricing'])

/** Οθόνες που χωρίς οικονομικά γέμιζαν μηδενικά: «0,00€» και «Κανένας ενοικιαστής ακόμη» που δεν ισχύουν. */
const MONEY_TABS: ReadonlySet<string> = new Set(['overview', 'portfolio', 'tenant', 'finances', 'accounting', 'loan', 'roi'])
export const hidesMoney = (team: teamStore.TeamOrg | null, tab: string): boolean => !!team && !team.can_view_financials && MONEY_TABS.has(tab)

export function TeamNoMoney({ onOpenFile }: { onOpenFile: () => void }) {
  const N = useAppEn('account')?.teamNotices
  return <EmptyState page icon={<EyeOff size={20} />} title={N ? N.hiddenTitle : 'Δεν φαίνονται σε εσένα'}
    hint={N ? N.hiddenHint : 'Ο ιδιοκτήτης κρατά κρυφά τα οικονομικά και τους ενοικιαστές. Αν τα χρειάζεσαι, ζήτησέ του πρόσβαση.'}
    action={<Btn variant="secondary" onClick={onOpenFile}>{N ? N.openFile : navLabel('documents')}</Btn>} />
}

export function TeamBanner({ team, tab }: { team: teamStore.TeamOrg | null; tab: string }) {
  const N = useAppEn('account')?.teamNotices
  if (!team) return null
  const say = OWNER_ONLY_TABS.has(tab)
    ? (N ? N.ownerOnly : 'Τα στοιχεία αυτής της οθόνης τα βλέπει μόνο ο ιδιοκτήτης.')
    : team.can_edit
      ? (N ? N.edit : 'Αλλάζεις ό,τι υπάρχει. Νέες εγγραφές προσθέτει ο ιδιοκτήτης.')
      : (N ? N.read : 'Έχεις μόνο ανάγνωση.')
  return (
    <p data-team-banner style={{ margin: '0 0 16px', fontSize: 'var(--fs-note)', lineHeight: 1.5, color: 'var(--text-secondary)', fontFamily: T.font.sans }}>
      {N ? N.of(team.org_name) : team.org_name ? `Ακίνητο της ομάδας «${team.org_name}».` : 'Ακίνητο της ομάδας σου.'} {say}{' '}
      {!team.can_view_financials && !hidesMoney(team, tab) && (N ? N.noMoney : 'Τα οικονομικά και οι ενοικιαστές δεν φαίνονται σε εσένα.')}
    </p>
  )
}
