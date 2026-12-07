'use client'
// ═══════════════════════════════════════════════════════════════════════════
// «Η ΧΡΟΝΙΑ ΣΟΥ»: Ο ΜΕΤΡΗΤΗΣ ΚΑΙ Η ΕΙΚΟΝΑ ΤΟΥ, ΓΙΑ ΔΥΟ ΟΘΟΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Ζούσε μέσα στο YearReadyCard της Λογιστικής. Από το «Πιο απλό, 3»
// (30/11/2026) είναι και η κορυφή της αρχικής (HomeYearReady): ένα πράγμα
// λέει η πρώτη οθόνη (πόσο απέχει η χρονιά από τον λογιστή) και το επόμενο
// βήμα είναι το μόνο κύριο κουμπί της. Χωριστό αρχείο ώστε η αρχική να μην
// κατεβάζει τα αρχεία εξαγωγής της κάρτας.
//
// ΗΣΥΧΗ. Κανένα κόκκινο: η χρονιά που δεν έκλεισε δεν είναι σφάλμα, είναι
// δουλειά που μένει.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { T, TT, Btn, Skeleton, Disclosure } from '@/components/Theme'
import { ChevronRight } from 'lucide-react'
import { yearReady, throughMonthFor, type ReadyItem, type YearReady } from '@/lib/accounting/yearReady'
import { readyPropertiesOf, type ReadyRentRow } from '@/lib/accounting/yearReadyInputs'
import * as expenseStore from '@/lib/data/expenses'
import { myConsent } from '@/lib/data/mydata'
import { MYDATA_ON } from '@/lib/mydata/flag'
import { athensToday } from '@/lib/core/time'
import { track, PRODUCT_EVENTS, yearReadyProps } from '@/lib/analytics/events'
import { card } from './accounting/Bits'
import { useAppEn } from '@/lib/i18n/appEn'

/** Ενα ακίνητο της χρήσης, όπως το δίνουν και οι δύο οθόνες. */
export interface ReadyCardProperty { id?: string; name: string; status: string; yearStatuses?: readonly string[]; atak?: string | null }

const RING = 40, STROKE = 4
const R = (RING - STROKE) / 2, C = 2 * Math.PI * R

export function Ring({ ratio, ready }: { ratio: number; ready: boolean }) {
  return (
    <svg width={RING} height={RING} viewBox={`0 0 ${RING} ${RING}`} aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx={RING / 2} cy={RING / 2} r={R} fill="none" stroke="var(--border-subtle)" strokeWidth={STROKE} />
      <circle cx={RING / 2} cy={RING / 2} r={R} fill="none" stroke={ready ? 'var(--positive)' : 'var(--accent)'} strokeWidth={STROKE}
        strokeLinecap="round" strokeDasharray={`${C * ratio} ${C}`} transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
        style={{ transition: 'stroke-dasharray 0.4s ease' }} />
      {ready && <path d="M14 20.5l4 4 8-8.5" fill="none" stroke="var(--positive)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}

/**
 * Ο ΜΕΤΡΗΤΗΣ ΚΑΙ ΟΣΑ ΦΕΡΝΕΙ ΜΟΝΟΣ ΤΟΥ: δαπάνες της χρήσης και myDATA. Τον
 * χρησιμοποιούν η κάρτα της Λογιστικής και η κορυφή της αρχικής
 * (HomeYearReady), ώστε οι δύο να λένε τον ίδιο αριθμό.
 */
export function useYearReady({ userId, year, properties, rent, docs }: {
  userId: string
  year: number
  properties: readonly ReadyCardProperty[]
  rent: readonly ReadyRentRow[]
  docs: readonly { id: string; title: string; done: boolean }[]
}): YearReady & { loaded: boolean; failed: boolean } {
  const supabase = useMemo(() => createClient(), [])
  // Τα αγγλικά των βημάτων, ή `null` στα ελληνικά: ίδιος αριθμός, άλλο κείμενο.
  const en = useAppEn('accounting')?.ready
  const [expenses, setExpenses] = useState<{ category: string | null }[]>([])
  const [mydata, setMydata] = useState<boolean | undefined>(undefined)
  // Ως να έρθουν δαπάνες και myDATA, το «έτοιμη» μπορεί να είναι ψεύτικο: λείπει
  // ακόμη ο έλεγχος του myDATA από το σύνολο. Τίποτα δεν μετριέται πριν.
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const [ex, consent] = await Promise.all([
        expenseStore.ledgerOfUser<{ category: string | null; date: string }>(supabase, userId, `${year}-01-01`, 'category,date'),
        MYDATA_ON ? myConsent(supabase) : Promise.resolve(null),
      ])
      if (!alive) return
      setExpenses(ex.filter(e => String(e.date || '').slice(0, 4) === String(year)))
      if (consent) setMydata(consent.error ? undefined : !!consent.data && consent.data.status !== 'forbidden')
      setLoaded(true)
    })().catch(() => { if (alive) { setFailed(true); setLoaded(true) } })
    return () => { alive = false }
  }, [supabase, userId, year])

  const r = useMemo(() => yearReady({
    year, throughMonth: throughMonthFor(year, athensToday()),
    properties: readyPropertiesOf(properties, rent, year), expenses, mydata, docs,
  }, en), [properties, rent, year, expenses, mydata, docs, en])

  // Ο ΒΟΡΕΙΟΣ ΑΣΤΕΡΑΣ: μία φορά ανά χρονιά και περιηγητή, από όποια οθόνη το δει πρώτη.
  const sent = useRef(false)
  useEffect(() => {
    if (!loaded || failed || !r.ready || sent.current) return
    sent.current = true
    const key = `pw:year-ready:${userId}:${year}`
    try { if (window.localStorage.getItem(key)) return; window.localStorage.setItem(key, '1') } catch { /* ιδιωτικό παράθυρο: μετριέται ανά συνεδρία */ }
    void track(supabase, PRODUCT_EVENTS.year_ready, yearReadyProps({ year, properties: properties.length }))
  }, [loaded, failed, r.ready, supabase, userId, year, properties.length])
  return { ...r, loaded, failed }
}

/**
 * Η ΕΙΚΟΝΑ, ΧΩΡΙΣ ΔΕΔΟΜΕΝΑ: δακτύλιος, μία γραμμή, τα βήματα. Με `primary`
 * το πρώτο βήμα γίνεται το κύριο κουμπί της οθόνης και τα υπόλοιπα μένουν
 * ήσυχες γραμμές (η αρχική). Χωρίς αυτό, όλα γραμμές (η Λογιστική, που έχει
 * δικό της κύριο κουμπί). Το `aside` κάθεται δεξιά από τη γραμμή.
 */
export function YearReadyMeter({ r, onFix, primary = false, aside, framed = true, label: labelIn }: {
  r: YearReady
  onFix: (item: ReadyItem) => void
  primary?: boolean
  aside?: ReactNode
  /** Με κάρτα (Λογιστική) ή σκέτη τυπογραφία (κορυφή της αρχικής). */
  framed?: boolean
  label?: string
}) {
  const E = useAppEn('accounting')?.meter
  const label = labelIn ?? (E ? E.label : 'Έτοιμη για τον λογιστή')
  const [first, ...rest] = r.items
  const rows = primary ? rest : r.items
  const list = <ReadyList items={rows} onFix={onFix} />
  return (
    <section className="yr-card" style={{ ...(framed ? card : { maxWidth: 640 }), display: 'grid', gap: T.sp.md }} aria-label={label}>
      <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md, flexWrap: 'wrap' }}>
        <div role="img" aria-label={E ? E.ring(r.done, r.total) : `${r.done} από ${r.total} έτοιμα`} style={{ display: 'inline-flex' }}><Ring ratio={r.ratio} ready={r.ready} /></div>
        <p style={framed
          ? { flex: '1 1 180px', margin: 0, fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.35 }
          : { ...TT.h1, flex: '1 1 180px', margin: 0 }}>
          {/* Στην αρχική η φράση στέκεται μόνη της, χωρίς τον τίτλο «Λογιστική» από
              πάνω: «Η χρονιά σου: 3 βήματα ως τον λογιστή». */}
          {primary && !r.ready ? (E ? E.yourYear(r.headline) : `Η χρονιά σου: ${r.headline}`) : r.headline}
        </p>
        {aside}
      </div>
      {primary && first && (
        <div><Btn variant="primary" onClick={() => onFix(first)}>{first.label}</Btn></div>
      )}
      {/* Στην αρχική τα υπόλοιπα βήματα κλειστά, πίσω από ένα «Ακόμη N»: η οθόνη
          λέει ένα πράγμα και δίνει μία κίνηση. Στη Λογιστική φαίνονται όλα. */}
      {rows.length > 0 && (primary
        ? <Disclosure summary={E ? E.more(rows.length) : `Ακόμη ${rows.length}`}>{list}</Disclosure>
        : list)}
    </section>
  )
}

/** Τα βήματα, ένα πάτημα το καθένα: η αρχική και η κεφαλή του φακέλου (AccountantDossier). */
export function ReadyList({ items, onFix }: { items: readonly ReadyItem[]; onFix: (item: ReadyItem) => void }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid' }}>
      {items.map(i => (
        <li key={i.key}>
          <button type="button" className="po-row-btn yr-fix" onClick={() => onFix(i)}>
            <span className="po-disclosure-title">{i.label}</span>
            <ChevronRight size={16} aria-hidden="true" className="po-disclosure-chev" />
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Το σχήμα του μετρητή, ώσπου να έρθουν τα δεδομένα: δακτύλιος, γραμμή, κουμπί. */
export function YearReadySkeleton() {
  const E = useAppEn('accounting')?.meter
  return (
    <div role="status" aria-label={E ? E.yours : 'Η χρονιά σου'} style={{ display: 'grid', gap: T.sp.md }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md }}>
        <Skeleton w={40} h={40} r={T.radius.pill} />
        <Skeleton w="min(260px, 60%)" h={18} />
      </div>
      <Skeleton w={180} h="var(--h-md)" r={T.radius.btn} />
    </div>
  )
}
