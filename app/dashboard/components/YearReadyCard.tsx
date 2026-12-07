'use client'
// ═══════════════════════════════════════════════════════════════════════════
// «ΕΤΟΙΜΗ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ»: ΤΟ ΑΡΧΕΙΟ ΤΗΣ ΧΡΟΝΙΑΣ
// ─────────────────────────────────────────────────────────────────────────
// ΕΝΑΣ ΜΕΤΡΗΤΗΣ, ΟΧΙ ΔΥΟ (06/12/2026). Η Λογιστική είχε εδώ δική της κάρτα
// («9 βήματα ως τον λογιστή») και ακριβώς από κάτω την κάρτα του φακέλου («η
// δήλωση χρειάζεται ακόμη 6 στοιχεία») με δεύτερη μπάρα: δύο αριθμοί για τον
// ίδιο στόχο. Ο μετρητής μπήκε στην κεφαλή του φακέλου (AccountantDossier,
// `ready`) και το αρχείο της χρονιάς έγινε γραμμή του «⋯» του (useYearFile).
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
import { Download } from 'lucide-react'
import type { ActionMenuItem } from '@/components/ActionMenu'
import { createClient } from '@/lib/supabase/client'
import { notify, notifyError } from '@/components/Toast'
import { buildExport, movementsFromBook, resolveFormat, type BookLine } from '@/lib/accounting/exportFormats'
import { ownerExportFormat } from '@/lib/data/exportPrefs'
import { track, PRODUCT_EVENTS, exportSentProps } from '@/lib/analytics/events'
import { downloadAccountantFile } from './sheets'
import { useAppEn } from '@/lib/i18n/appEn'

/**
 * Το αρχείο της χρονιάς στη μορφή του λογιστή, ως γραμμή του «⋯» του φακέλου.
 * `ready`: αν ο μετρητής λέει ότι η χρονιά είναι έτοιμη (για τη μέτρηση).
 */
export function useYearFile({ userId, year, book, ownerName, propName, ready }: {
  userId: string
  year: number
  /** Το βιβλίο της χρήσης του ανοιχτού ακινήτου: από αυτό βγαίνει το αρχείο. */
  book: readonly BookLine[]
  ownerName?: string
  propName: string
  ready: boolean
}): ActionMenuItem | null {
  const supabase = useMemo(() => createClient(), [])
  const [pref, setPref] = useState<{ format: string | null; hasAccountant: boolean }>({ format: null, hasAccountant: false })
  const [busy, setBusy] = useState(false)
  // Τα αγγλικά, ή `null` στα ελληνικά. Το ΑΡΧΕΙΟ μένει ελληνικό: το διαβάζει
  // το πρόγραμμα του λογιστή.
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
      void track(supabase, PRODUCT_EVENTS.export_sent, exportSentProps({ format: format.id, byAccountant: !!pref.format, ready }))
      notify(E ? (pref.format ? E.doneByAccountant : E.done) : pref.format ? 'Κατέβηκε στη μορφή που δουλεύει ο λογιστής σου.' : 'Κατέβηκε. Ανοίγει σε κάθε λογιστικό πρόγραμμα.')
    } catch { notifyError(E ? E.failed : 'Το αρχείο δεν κατέβηκε. Δοκίμασε ξανά.') }
    finally { setBusy(false) }
  }

  if (book.length === 0) return null
  return {
    key: 'year-file', label: E ? E.button : 'Αρχείο για τον λογιστή', icon: <Download size={14} aria-hidden="true" />,
    onClick: () => { void exportFile() }, busy, busyLabel: E ? E.busy : 'Ετοιμάζεται',
    // ΤΟ ΑΡΧΕΙΟ ΤΑΞΙΔΕΥΕΙ ΜΕ ΤΟ ΠΑΚΕΤΟ (meetingPackExport.ts): με λογιστή, το λέμε.
    // Στα αγγλικά λέει και ότι το αρχείο είναι ελληνικό, όπως το θέλουν ΑΑΔΕ και λογιστής.
    description: A && E ? `${pref.hasAccountant ? E.withPack : E.desc} ${A.greekFile}` : pref.hasAccountant ? 'Ο λογιστής σου το παίρνει μαζί με το πακέτο.' : 'Οι κινήσεις της χρονιάς. Ανοίγει σε κάθε λογιστικό πρόγραμμα.',
  }
}
