'use client'
// ═══════════════════════════════════════════════════════════════════════════
// «ΕΤΟΙΜΗ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ»: ΜΙΑ ΓΡΑΜΜΗ, ΕΝΑΣ ΔΑΚΤΥΛΙΟΣ, ΤΟ ΠΟΛΥ ΤΡΙΑ ΒΗΜΑΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Η υπόσχεση του προϊόντος σε μία κάρτα: πόσο απέχει η χρονιά από τον λογιστή
// και τι την κλείνει. Η λογική ζει στο lib/accounting/yearReady.ts, η εικόνα
// στο YearReadyMeter.tsx (κοινή με την αρχική)· εδώ το αρχείο για τον λογιστή.
//
// ΤΟ ΑΡΧΕΙΟ ΒΓΑΙΝΕΙ ΣΤΗ ΜΟΡΦΗ ΤΟΥ ΛΟΓΙΣΤΗ. Ο ιδιοκτήτης δεν βλέπει επιλογή
// προγράμματος: τη μορφή τη διάλεξε ο λογιστής στον χώρο του
// (lib/data/exportPrefs.ts). Χωρίς λογιστή ή χωρίς επιλογή, το ουδέτερο CSV.
//
// ΗΣΥΧΗ. Κανένα κόκκινο: η χρονιά που δεν έκλεισε δεν είναι σφάλμα, είναι
// δουλειά που μένει.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Btn, TT } from '@/components/Theme'
import { notify, notifyError } from '@/components/Toast'
import type { ReadyItem } from '@/lib/accounting/yearReady'
import { buildExport, movementsFromBook, resolveFormat, type BookLine } from '@/lib/accounting/exportFormats'
import { ownerExportFormat } from '@/lib/data/exportPrefs'
import { track, PRODUCT_EVENTS, exportSentProps } from '@/lib/analytics/events'
import { downloadAccountantFile } from './sheets'
import { useYearReady, YearReadyMeter, type ReadyCardProperty } from './YearReadyMeter'
import type { ReadyRentRow } from '@/lib/accounting/yearReadyInputs'
import { useAppEn } from '@/lib/i18n/appEn'

export interface YearReadyCardProps {
  userId: string
  year: number
  /** Τα ακίνητα της χρήσης: όνομα, καταστάσεις της χρονιάς, ΑΤΑΚ. */
  properties: readonly ReadyCardProperty[]
  /** Οι περίοδοι ενοικίου όλου του χαρτοφυλακίου. */
  rent: readonly ReadyRentRow[]
  /** Τα δικαιολογητικά που μπλοκάρουν τη δήλωση και είναι δουλειά του ιδιοκτήτη. */
  docs: readonly { id: string; title: string; done: boolean }[]
  /** Το βιβλίο της χρήσης του ανοιχτού ακινήτου: από αυτό βγαίνει το αρχείο. */
  book: readonly BookLine[]
  ownerName?: string
  propName: string
  onFix: (item: ReadyItem) => void
}

export default function YearReadyCard({ userId, year, properties, rent, docs, book, ownerName, propName, onFix }: YearReadyCardProps) {
  const supabase = useMemo(() => createClient(), [])
  const r = useYearReady({ userId, year, properties, rent, docs })
  const [pref, setPref] = useState<{ format: string | null; hasAccountant: boolean }>({ format: null, hasAccountant: false })
  const [busy, setBusy] = useState(false)
  // Τα αγγλικά της κάρτας, ή `null` στα ελληνικά. Το ΑΡΧΕΙΟ μένει ελληνικό:
  // το διαβάζει το πρόγραμμα του λογιστή και η οθόνη το λέει δίπλα στο κουμπί.
  const A = useAppEn('accounting')
  const E = A?.file

  useEffect(() => {
    let alive = true
    void ownerExportFormat(supabase, userId).then(fmt => { if (alive) setPref(fmt) })
    return () => { alive = false }
  }, [supabase, userId])

  async function exportFile() {
    if (busy) return
    setBusy(true)
    try {
      const format = resolveFormat(pref.format)
      const file = buildExport(format.id, { year, owner: ownerName || propName, movements: movementsFromBook(book, { owner: ownerName }) })
      const ok = await downloadAccountantFile(file)
      if (!ok) { notifyError(E ? E.failed : 'Το αρχείο δεν κατέβηκε. Δοκίμασε ξανά.'); return }
      void track(supabase, PRODUCT_EVENTS.export_sent, exportSentProps({ format: format.id, byAccountant: !!pref.format, ready: r.ready }))
      notify(E ? (pref.format ? E.doneByAccountant : E.done) : pref.format ? 'Κατέβηκε στη μορφή που δουλεύει ο λογιστής σου.' : 'Κατέβηκε. Ανοίγει σε κάθε λογιστικό πρόγραμμα.')
    } catch { notifyError(E ? E.failed : 'Το αρχείο δεν κατέβηκε. Δοκίμασε ξανά.') }
    finally { setBusy(false) }
  }

  return (
    <YearReadyMeter r={r} onFix={onFix} aside={
      <div style={{ display: 'grid', gap: 4, justifyItems: 'start' }}>
        <Btn variant="secondary" onClick={() => void exportFile()} disabled={busy || book.length === 0}
          title={pref.hasAccountant ? (E ? E.title : 'Στη μορφή που διάλεξε ο λογιστής σου') : undefined}>
          {E ? (busy ? E.busy : E.button) : busy ? 'Ετοιμάζεται…' : 'Αρχείο για τον λογιστή'}
        </Btn>
        {/* ΤΟ ΑΡΧΕΙΟ ΤΑΞΙΔΕΥΕΙ ΜΕ ΤΟ ΠΑΚΕΤΟ (meetingPackExport.ts): ο λογιστής το
            βρίσκει μέσα στον φάκελο του ΑΦΜ, στη μορφή του. Μία ήσυχη γραμμή,
            μόνο όταν υπάρχει λογιστής να το πάρει. */}
        {pref.hasAccountant && <span style={{ ...TT.caption, margin: 0 }}>{E ? E.withPack : 'Ο λογιστής σου το παίρνει μαζί με το πακέτο.'}</span>}
        {/* Μόνο στα αγγλικά: το αρχείο είναι ελληνικό, όπως το θέλουν ΑΑΔΕ και λογιστής. */}
        {A && <span style={{ ...TT.caption, margin: 0 }}>{A.greekFile}</span>}
      </div>
    } />
  )
}
