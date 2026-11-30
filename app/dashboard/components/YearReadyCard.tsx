'use client'
// ═══════════════════════════════════════════════════════════════════════════
// «ΕΤΟΙΜΗ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ»: ΜΙΑ ΓΡΑΜΜΗ, ΕΝΑΣ ΔΑΚΤΥΛΙΟΣ, ΤΟ ΠΟΛΥ ΤΡΙΑ ΒΗΜΑΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Η υπόσχεση του προϊόντος σε μία κάρτα: πόσο απέχει η χρονιά από τον λογιστή
// και τι την κλείνει. Η λογική ζει στο lib/accounting/yearReady.ts· εδώ μόνο
// η εικόνα και οι δρόμοι προς τη διόρθωση.
//
// ΤΟ ΑΡΧΕΙΟ ΒΓΑΙΝΕΙ ΣΤΗ ΜΟΡΦΗ ΤΟΥ ΛΟΓΙΣΤΗ. Ο ιδιοκτήτης δεν βλέπει επιλογή
// προγράμματος: τη μορφή τη διάλεξε ο λογιστής στον χώρο του
// (lib/data/exportPrefs.ts). Χωρίς λογιστή ή χωρίς επιλογή, το ουδέτερο CSV.
//
// ΗΣΥΧΗ. Κανένα κόκκινο: η χρονιά που δεν έκλεισε δεν είναι σφάλμα, είναι
// δουλειά που μένει.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { T, Btn } from '@/components/Theme'
import { notify, notifyError } from '@/components/Toast'
import { ChevronRight } from 'lucide-react'
import { yearReady, throughMonthFor, type ReadyItem, type ReadyProperty } from '@/lib/accounting/yearReady'
import { buildExport, movementsFromBook, resolveFormat, type BookLine } from '@/lib/accounting/exportFormats'
import { ownerExportFormat } from '@/lib/data/exportPrefs'
import * as expenseStore from '@/lib/data/expenses'
import { myConsent } from '@/lib/data/mydata'
import { MYDATA_ON } from '@/lib/mydata/flag'
import { athensToday } from '@/lib/core/time'
import { track, PRODUCT_EVENTS, yearReadyProps, exportSentProps } from '@/lib/analytics/events'
import { downloadAccountantFile } from './sheets'
import { card } from './accounting/Bits'

export interface YearReadyCardProps {
  userId: string
  year: number
  /** Τα ακίνητα της χρήσης: όνομα, καταστάσεις της χρονιάς, ΑΤΑΚ. */
  properties: readonly { id?: string; name: string; status: string; yearStatuses?: readonly string[]; atak?: string | null }[]
  /** Οι περίοδοι ενοικίου όλου του χαρτοφυλακίου. */
  rent: readonly { property_id: string | null; period_year: number | null; period_month: number | null; paid: boolean | null }[]
  /** Τα δικαιολογητικά που μπλοκάρουν τη δήλωση και είναι δουλειά του ιδιοκτήτη. */
  docs: readonly { id: string; title: string; done: boolean }[]
  /** Το βιβλίο της χρήσης του ανοιχτού ακινήτου: από αυτό βγαίνει το αρχείο. */
  book: readonly BookLine[]
  ownerName?: string
  propName: string
  onFix: (item: ReadyItem) => void
}

const RING = 40, STROKE = 4
const R = (RING - STROKE) / 2, C = 2 * Math.PI * R

function Ring({ ratio, ready }: { ratio: number; ready: boolean }) {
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

export default function YearReadyCard({ userId, year, properties, rent, docs, book, ownerName, propName, onFix }: YearReadyCardProps) {
  const supabase = useMemo(() => createClient(), [])
  const [expenses, setExpenses] = useState<{ category: string | null }[]>([])
  const [mydata, setMydata] = useState<boolean | undefined>(undefined)
  const [pref, setPref] = useState<{ format: string | null; hasAccountant: boolean }>({ format: null, hasAccountant: false })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const [ex, consent, fmt] = await Promise.all([
        expenseStore.ledgerOfUser<{ category: string | null; date: string }>(supabase, userId, `${year}-01-01`, 'category,date'),
        MYDATA_ON ? myConsent(supabase) : Promise.resolve(null),
        ownerExportFormat(supabase, userId),
      ])
      if (!alive) return
      setExpenses(ex.filter(e => String(e.date || '').slice(0, 4) === String(year)))
      if (consent) setMydata(consent.error ? undefined : !!consent.data && consent.data.status !== 'forbidden')
      setPref(fmt)
    })()
    return () => { alive = false }
  }, [supabase, userId, year])

  const r = useMemo(() => {
    const props: ReadyProperty[] = properties.filter(p => p.id).map(p => ({
      id: p.id as string, name: p.name,
      longTerm: (p.yearStatuses && p.yearStatuses.length ? p.yearStatuses : [p.status]).includes('rent_long'),
      rent: rent.filter(x => x.property_id === p.id && x.period_year === year && x.period_month)
        .map(x => ({ month: x.period_month as number, paid: x.paid === true })),
      atak: p.atak,
    }))
    return yearReady({ year, throughMonth: throughMonthFor(year, athensToday()), properties: props, expenses, mydata, docs })
  }, [properties, rent, year, expenses, mydata, docs])

  // Ο ΒΟΡΕΙΟΣ ΑΣΤΕΡΑΣ: μία φορά ανά χρονιά και περιηγητή.
  const sent = useRef(false)
  useEffect(() => {
    if (!r.ready || sent.current) return
    sent.current = true
    const key = `pw:year-ready:${userId}:${year}`
    try { if (window.localStorage.getItem(key)) return; window.localStorage.setItem(key, '1') } catch { /* ιδιωτικό παράθυρο: μετριέται ανά συνεδρία */ }
    void track(supabase, PRODUCT_EVENTS.year_ready, yearReadyProps({ year, properties: properties.length }))
  }, [r.ready, supabase, userId, year, properties.length])

  async function exportFile() {
    if (busy) return
    setBusy(true)
    try {
      const format = resolveFormat(pref.format)
      const file = buildExport(format.id, { year, owner: ownerName || propName, movements: movementsFromBook(book, { owner: ownerName }) })
      const ok = await downloadAccountantFile(file)
      if (!ok) { notifyError('Το αρχείο δεν κατέβηκε. Δοκίμασε ξανά.'); return }
      void track(supabase, PRODUCT_EVENTS.export_sent, exportSentProps({ format: format.id, byAccountant: !!pref.format, ready: r.ready }))
      notify(pref.format ? 'Κατέβηκε στη μορφή που δουλεύει ο λογιστής σου.' : 'Κατέβηκε. Ανοίγει σε κάθε λογιστικό πρόγραμμα.')
    } catch { notifyError('Το αρχείο δεν κατέβηκε. Δοκίμασε ξανά.') }
    finally { setBusy(false) }
  }

  return (
    <section className="yr-card" style={{ ...card, display: 'grid', gap: T.sp.md }} aria-label="Έτοιμη για τον λογιστή">
      <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md, flexWrap: 'wrap' }}>
        <div role="img" aria-label={`${r.done} από ${r.total} έτοιμα`} style={{ display: 'inline-flex' }}><Ring ratio={r.ratio} ready={r.ready} /></div>
        <p style={{ flex: '1 1 180px', margin: 0, fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.35 }}>
          {r.headline}
        </p>
        <Btn variant="secondary" onClick={() => void exportFile()} disabled={busy || book.length === 0}
          title={pref.hasAccountant ? 'Στη μορφή που διάλεξε ο λογιστής σου' : undefined}>
          {busy ? 'Ετοιμάζεται…' : 'Αρχείο για τον λογιστή'}
        </Btn>
      </div>
      {r.items.length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid' }}>
          {r.items.map(i => (
            <li key={i.key}>
              <button type="button" className="po-row-btn yr-fix" onClick={() => onFix(i)}>
                <span className="po-disclosure-title">{i.label}</span>
                <ChevronRight size={16} aria-hidden="true" className="po-disclosure-chev" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
