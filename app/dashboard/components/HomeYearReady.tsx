'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΟΡΥΦΗ ΤΗΣ ΑΡΧΙΚΗΣ: «Η ΧΡΟΝΙΑ ΣΟΥ: N ΒΗΜΑΤΑ ΩΣ ΤΟΝ ΛΟΓΙΣΤΗ»
// ─────────────────────────────────────────────────────────────────────────
// «Πιο απλό, 3» (30/11/2026): η πρώτη οθόνη λέει ένα πράγμα. Ο ίδιος μετρητής
// με τη Λογιστική (YearReadyMeter), με τα ίδια δεδομένα, από τις ίδιες
// συναρτήσεις (lib/accounting/yearReadyInputs.ts). Το επόμενο βήμα είναι το
// μόνο κύριο κουμπί της οθόνης· τα άλλα δύο το πολύ μένουν ήσυχες γραμμές.
//
// Η ΧΡΟΝΙΑ ΕΙΝΑΙ ΑΥΤΗ ΠΟΥ ΑΝΟΙΓΕΙ Η ΛΟΓΙΣΤΙΚΗ (`declarationYear`): όποιος
// πατήσει το βήμα και πάει εκεί βλέπει την ίδια χρονιά και τον ίδιο αριθμό.
// Φορτώνεται χωριστά (next/dynamic στο OverviewTab): ο φάκελος του λογιστή
// δεν μπαίνει στο πρώτο πακέτο της αρχικής.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import * as rentStore from '@/lib/data/rent'
import * as stayStore from '@/lib/data/stays'
import { declarationYear } from '@/lib/core/declarationYear'
import { athensToday } from '@/lib/core/time'
import { withPaid } from '@/lib/home/rentTap'
import { defaultBookkeeping, type LegalForm } from '@/lib/accounting/dossier'
import type { ReadyItem } from '@/lib/accounting/yearReady'
import {
  readyDossierProps, readyDocsOf, dossierSeedForm, defaultBusinessMode, type ReadyPropRow, type ReadyRentRow, type ReadyStayRow,
} from '@/lib/accounting/yearReadyInputs'
import { useAccountantDossier } from './AccountantDossier'
import { useYearReady, YearReadyMeter, YearReadySkeleton } from './YearReadyMeter'
import { useAppEn } from '@/lib/i18n/appEn'

export default function HomeYearReady({ userId, properties, profileType = 'individual', legalForm = 'individual', hasLoan = false, onFix, refreshKey = 0, justPaid = null, currentId, attention = true }: {
  /** Η γραμμή προσοχής του μετρητή (YearReadyMeter). Ο απλός χώρος την αφήνει στο «Επόμενο βήμα». */
  attention?: boolean
  userId: string
  /** Το ακίνητο της οθόνης: τα βήματα των άλλων μαζεύονται σε μία γραμμή. */
  currentId?: string
  /** Όλο το χαρτοφυλάκιο, όπως το διάβασε η σελίδα (`*`, άρα και ΑΤΑΚ και ΑΜΑ). */
  properties: readonly ReadyPropRow[]
  profileType?: 'individual' | 'professional'
  legalForm?: LegalForm
  /** Η αφετηρία του φακέλου για όποιον δεν τον έχει ανοίξει ποτέ, όπως στη Λογιστική. */
  hasLoan?: boolean
  onFix: (item: ReadyItem) => void
  /** Αλλάζει μετά από κάθε είσπραξη ή αναίρεση: τα ενοίκια ξαναδιαβάζονται. */
  refreshKey?: number
  /**
   * Ο μήνας που μόλις πατήθηκε «Πληρώθηκε». Φεύγει από τα βήματα αμέσως
   * (`withPaid`), πριν γυρίσει η νέα ανάγνωση· η βάση λέει το ίδιο μετά.
   */
  justPaid?: { propertyId: string; year: number; month: number } | null
}) {
  const supabase = useMemo(() => createClient(), [])
  const year = useMemo(() => declarationYear(athensToday()), [])
  const [rent, setRent] = useState<ReadyRentRow[]>([])
  const [stays, setStays] = useState<ReadyStayRow[]>([])
  const [loaded, setLoaded] = useState(false)
  // Ανάγνωση που απέτυχε δεν γίνεται «κανένα ενοίκιο»: ο μετρητής δεν φαίνεται.
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const [rR, sR] = await Promise.all([
        rentStore.ofUserWithError<ReadyRentRow>(supabase, userId, 'property_id,period_year,period_month,paid'),
        stayStore.ofUserWithError<ReadyStayRow>(supabase, userId, `property_id,${stayStore.DECLARABLE_COLUMNS}`),
      ])
      if (!alive) return
      setRent(rR.rows); setStays(sR.rows); setFailed(!!rR.error || !!sR.error); setLoaded(true)
    })()
    return () => { alive = false }
  }, [supabase, userId, refreshKey])

  const seed = useMemo(() => {
    const form = dossierSeedForm(defaultBusinessMode(profileType === 'professional', legalForm), legalForm)
    return { form, books: defaultBookkeeping(form), hasLoan }
  }, [profileType, legalForm, hasLoan])
  const dossier = useAccountantDossier(userId, year, seed)
  const rentNow = useMemo(() => (justPaid ? withPaid(rent, justPaid) : rent), [rent, justPaid])
  const props = useMemo(() => readyDossierProps(properties, rentNow, stays, year), [properties, rentNow, stays, year])
  const docs = useMemo(() => readyDocsOf(dossier, props), [dossier, props])
  const r = useYearReady({ userId, year, properties: props, rent: rentNow, docs, business: profileType === 'professional' })
  const E = useAppEn('accounting')

  // Ως να διαβαστούν ενοίκια, φάκελος, δαπάνες και myDATA, ο αριθμός θα ήταν
  // λάθος για ένα καρέ. Αν κάτι δεν διαβάστηκε, η κορυφή μένει ήσυχη: ένας
  // σίγουρος αλλά λάθος αριθμός είναι χειρότερος από κανέναν.
  if (failed || r.failed || dossier.errorKind === 'load') return null
  if (!loaded || !dossier.loaded || !r.loaded) return <YearReadySkeleton compact />
  return <YearReadyMeter r={r} onFix={onFix} compact year={year} currentId={currentId} attention={attention} label={E ? E.meter.yours : 'Φορολογική χρονιά'} />
}
