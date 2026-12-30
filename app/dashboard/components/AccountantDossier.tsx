'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΠΑΕΙ ΣΤΟΝ ΛΟΓΙΣΤΗ.
//
// Η ΟΘΟΝΗ ΕΧΕΙ ΕΝΑ ΜΟΝΟ ΚΑΘΗΚΟΝ: να κάνει ορατό μέσα σε δύο δευτερόλεπτα ότι
// από τα έντεκα πράγματα, τα έξι τα βγάζει το εργαλείο, τα τρία τα κάνει ο
// λογιστής και μόνο δύο είναι δικά σου. Γι' αυτό η ομαδοποίηση είναι κατά
// ΠΟΙΟΝ και όχι κατά θέμα και γι' αυτό η ομάδα «Χρειάζεται από εσένα» είναι
// πρώτη: είναι η μόνη που ζητά ενέργεια.
//
// ΚΑΘΕ ΓΡΑΜΜΗ ΛΕΕΙ ΤΟ ΓΙΑΤΙ ΤΗΣ. Ο χρήστης που δεν καταλαβαίνει γιατί ζητάμε
// ένα χαρτί, δεν το φέρνει. Το `why` δεν είναι διακόσμηση, είναι ο λόγος που
// θα σηκωθεί να ψάξει στο myAADE.
//
// ΤΑ ΜΠΛΟΚΑΡΙΣΤΙΚΑ ΞΕΧΩΡΙΖΟΥΝ ΧΩΡΙΣ ΝΑ ΟΥΡΛΙΑΖΟΥΝ. Μια ήσυχη ετικέτα, όχι
// κόκκινο. Οι παγίδες είναι συμβουλή, όχι κατηγορία: ο χρήστης δεν έφταιξε που
// δεν ήξερε ότι το τέλος ανθεκτικότητας δεν είναι έσοδό του.
//
// Η ΛΟΓΙΚΗ ΔΕΝ ΖΕΙ ΕΔΩ. Ποιος φέρνει τι, τι μπλοκάρει, ποιος βλέπει ισολογισμό:
// όλα στο lib/accounting/dossier.ts, δοκιμασμένα. Εδώ μόνο η εικόνα τους.
// ═══════════════════════════════════════════════════════════════════════════

import { glueDots } from '@/lib/ui/metaLine';
import { ACCOUNTANT_SEND_ID } from './accountantSend'
import dynamic from 'next/dynamic'
import { useState, useEffect, useMemo, useRef, useCallback, useId } from 'react'
import { createClient } from '@/lib/supabase/client'
import { T, TT, SelectBox, Bar, Btn, ChipToggle, Disclosure } from '@/components/Theme'
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu'
import { ChevronDown, ChevronRight, Download, FileSpreadsheet } from 'lucide-react'
import { InfoHint } from './InfoHint'
import { CustomSelect } from './UIComponents'
import {
  groupByWho, traps, defaultBookkeeping, effectiveBookkeeping, returnCounts,
  yearStatusLabel, LEGAL_FORM_LABEL,
  type LegalForm, type BookKeeping, type Requirement,
} from '@/lib/accounting/dossier'
import { dossierCompleteness, type CompletenessProperty, type YearData } from '@/lib/facts/completeness'
import type { DossierAttachment } from './accountantExport';
import type { AccountantStatementLine, AccountantMovement } from './accountantTypes';
import { exportAccountantDossier } from './sheets';
import type { FixedAsset } from '@/lib/accounting/fixedAssets'
import type { VatDeduction } from '@/lib/tax/myData'
import { failed } from '@/lib/core/dbError';
import { askForClient, ANSWER_SAY } from '@/lib/accountant/askClient';
import { TAP_UNDO_MS } from './rentPaid';
import { notify, notifyError } from '@/components/Toast';
import { FIRMS_CHANGED } from '@/lib/data/accountantLink';
import { openRequests, answerRequest, type OpenRequest } from '@/lib/data/accountant';
import { aadeTitle } from '@/components/AadeLink';
import { aadePath, AADE_DESTINATIONS } from '@/lib/tax/aade';
import MeetingPackCard, { PACK_CONTENTS } from './MeetingPackCard';
import AccountantInvites from './AccountantInvites';
import { ReadyList } from './YearReadyMeter';
import { Ring } from './charts/Meter';
import { groupRentGaps, type ReadyItem, type ReadyFix, type YearReady } from '@/lib/accounting/yearReady';
import { useAppEn } from '@/lib/i18n/appEn';

/** Το αρχείο ενός ακινήτου. «Φάκελος» λέγεται μόνο η καρτέλα των αρχείων (Μ3). */
const BOOK_LABEL = 'Βιβλίο εργασίας ακινήτου'


// Φαίνεται μόνο σε όποιον έχει δώσει πρόσβαση σε γραφείο· φορτώνεται στον περιηγητή.
const FirmDaySummary = dynamic(() => import('./FirmAccess').then(m => m.FirmDaySummary), { ssr: false })

// ── Οι παραδοχές που ορίζουν τη λίστα ──────────────────────────────────────
export interface DossierProfile {
  form: LegalForm
  books: BookKeeping
  hasRenovation: boolean
  hasLoan: boolean
  ownershipChanged: boolean
}

export interface DossierState {
  profile: DossierProfile
  setProfile: (patch: Partial<DossierProfile>) => void
  /** Τα δικαιολογητικά που ο χρήστης δήλωσε ότι έχει ήδη. */
  have: string[]
  toggle: (id: string) => void
  loaded: boolean
  /** Μήνυμα αποτυχίας αποθήκευσης — δεν κρύβεται, αλλά δεν σταματά τη δουλειά. */
  error: string | null
  /** Τι απέτυχε: η φόρτωση ή η αποθήκευση. Το «Δοκίμασε ξανά» κάνει το ίδιο. */
  errorKind: 'load' | 'save' | null
  /**
   * Ξαναδοκιμάζει ό,τι απέτυχε. ΜΕΤΑ ΑΠΟ ΑΠΟΤΥΧΗΜΕΝΗ ΦΟΡΤΩΣΗ ΞΑΝΑΔΙΑΒΑΖΕΙ, δεν
   * γράφει: η οθόνη κρατά τότε τις προεπιλογές και μια αποθήκευση θα τις έγραφε
   * πάνω στις σημειώσεις που ο χρήστης έχει ήδη στη βάση.
   */
  retry: () => void
}

const BOOKS_LABEL: Record<BookKeeping, string> = {
  none: 'Χωρίς βιβλία',
  single_entry: 'Απλογραφικά',
  double_entry: 'Διπλογραφικά',
}

const DEFAULTS: DossierProfile = { form: 'individual', books: 'none', hasRenovation: false, hasLoan: false, ownershipChanged: false }

/**
 * Η κατάσταση του φακέλου, μόνιμη ανά χρήστη και ΑΝΑ ΕΤΟΣ.
 *
 * Ζει σε hook και όχι μέσα στο component, γιατί την ίδια απάντηση («απλογραφικά
 * ή διπλογραφικά;») τη χρειάζεται και η καρτέλα Λογιστικής για να κρύψει τον
 * ισολογισμό από όποιον δεν τον έχει. Μία πηγή, δύο καταναλωτές.
 */
export function useAccountantDossier(userId: string, year: number, seed?: Partial<DossierProfile>): DossierState {
  const supabase = useMemo(() => createClient(), [])
  // Τα μηνύματα σφάλματος στα αγγλικά, ή `null` στα ελληνικά (φάση 5β).
  const L = useAppEn('accounting')?.dossier
  const LX = useAppEn('errors')
  const [profile, setProfileState] = useState<DossierProfile>({ ...DEFAULTS, ...seed })
  const [have, setHave] = useState<string[]>([])
  const [loaded, setLoaded] = useState(false)
  // Το σφάλμα κρατιέται ως αιτία· το μήνυμα γράφεται στην απόδοση, στη γλώσσα της.
  const [errorSrc, setErrorSrc] = useState<unknown>(null)
  const [errorKind, setErrorKind] = useState<'load' | 'save' | null>(null)
  // Κάθε αύξηση ξαναδιαβάζει τον φάκελο (το «Δοκίμασε ξανά» μετά από φόρτωση).
  const [attempt, setAttempt] = useState(0)
  // Το seed αλλάζει ταυτότητα σε κάθε render· κρατιέται σε ref ώστε να μην
  // ξαναφορτώνει ο φάκελος σε κάθε πληκτρολόγηση αλλού στην οθόνη.
  const seedRef = useRef(seed)
  useEffect(() => { seedRef.current = seed })

  // Γράφουμε ΜΟΝΟ μετά από πραγματική ενέργεια του χρήστη: η φόρτωση δεν πρέπει
  // να δημιουργεί γραμμή, αλλιώς κάθε άνοιγμα της καρτέλας θα «αποφάσιζε» για
  // λογαριασμό του χρήστη ότι είναι φυσικό πρόσωπο χωρίς βιβλία.
  const dirty = useRef(false)

  useEffect(() => {
    let alive = true
    dirty.current = false
    ;(async () => {
      setLoaded(false)
      const { data, error: err } = await supabase
        .from('accountant_dossier')
        .select('have_ids,legal_form,bookkeeping,has_renovation,has_loan,ownership_changed')
        .eq('user_id', userId).eq('year', year).maybeSingle()
      if (!alive) return
      if (data) {
        const row = data as Record<string, unknown>
        const form = (row.legal_form as LegalForm) || 'individual'
        setProfileState({
          form,
          // Ο ιδιώτης δεν έχει βιβλία, όποια κι αν είναι η στήλη (lib/accounting/dossier.ts).
          books: effectiveBookkeeping(form, (row.bookkeeping as BookKeeping) || 'none'),
          hasRenovation: !!row.has_renovation,
          hasLoan: !!row.has_loan,
          ownershipChanged: !!row.ownership_changed,
        })
        setHave(Array.isArray(row.have_ids) ? (row.have_ids as string[]) : [])
      } else {
        // Καμία γραμμή ακόμη: ξεκινάμε από ό,τι ξέρει ήδη η εφαρμογή (π.χ. έχει
        // δάνειο), χωρίς να γράψουμε τίποτα πριν αγγίξει ο χρήστης κάτι.
        setProfileState({ ...DEFAULTS, ...seedRef.current })
        setHave([])
        if (err) console.warn('accountant_dossier: αν ο πίνακας λείπει, δεν έχει εφαρμοστεί το migration του', err)
      }
      setErrorSrc(err ?? null)
      setErrorKind(err ? 'load' : null)
      setLoaded(true)
    })()
    return () => { alive = false }
  }, [supabase, userId, year, attempt])

  const persist = useCallback(async (next: DossierProfile, nextHave: string[]) => {
    const { error: err } = await supabase.from('accountant_dossier').upsert({
      user_id: userId, year,
      have_ids: nextHave,
      legal_form: next.form, bookkeeping: next.books,
      has_renovation: next.hasRenovation, has_loan: next.hasLoan, ownership_changed: next.ownershipChanged,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,year' })
    // ΤΟ ΡΗΜΑ ΕΙΝΑΙ ΤΟΥ ΣΦΑΛΜΑΤΟΣ. Η αποτυχία ΑΠΟΘΗΚΕΥΣΗΣ έγραφε «Τα στοιχεία
    // δεν φορτώθηκαν» και η οθόνη το κολλούσε πίσω από «Οι σημειώσεις δεν
    // αποθηκεύτηκαν:». Η ορολογία του προγραμματιστή (ποιο migration λείπει)
    // πηγαίνει στην κονσόλα, όχι στον ιδιοκτήτη.
    if (err) console.warn('accountant_dossier: αν ο πίνακας λείπει, δεν έχει εφαρμοστεί το migration του', err)
    // Η συνέπεια μπαίνει στην ίδια πρόταση, πριν από το «Δοκίμασε ξανά.» που
    // προσθέτει η `failed`: αλλιώς η οθόνη έγραφε δύο φορές την προτροπή.
    setErrorSrc(err ?? null)
    setErrorKind(err ? 'save' : null)
  }, [supabase, userId, year])

  useEffect(() => {
    if (!loaded || !dirty.current) return
    void persist(profile, have)
  }, [loaded, profile, have, persist])

  const setProfile = useCallback((patch: Partial<DossierProfile>) => {
    dirty.current = true
    setProfileState(prev => {
      // Η αλλαγή νομικής μορφής παρασύρει τα βιβλία στην προεπιλογή της, εκτός
      // αν ο χρήστης δηλώνει ρητά βιβλία στην ίδια κίνηση.
      const next: DossierProfile = { ...prev, ...patch }
      if (patch.form && patch.books === undefined) next.books = defaultBookkeeping(patch.form)
      return next
    })
  }, [])

  const toggle = useCallback((id: string) => {
    dirty.current = true
    setHave(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }, [])

  const retry = useCallback(() => {
    if (errorKind === 'load') setAttempt(a => a + 1)
    else void persist(profile, have)
  }, [errorKind, persist, profile, have])

  const error = errorSrc == null ? null : errorKind === 'save'
    ? (L && LX ? LX.failed(L.notesNotSaved, errorSrc) : failed('Οι σημειώσεις δεν αποθηκεύτηκαν και θα χαθούν αν κλείσεις τη σελίδα', errorSrc))
    : (L && LX ? LX.failed(L.notesNotLoaded, errorSrc) : failed('Οι σημειώσεις του φακέλου δεν φορτώθηκαν', errorSrc))
  return { profile, setProfile, have, toggle, loaded, error, errorKind, retry }
}

// ═══ Εικόνα ════════════════════════════════════════════════════════════════

const card: React.CSSProperties = { position: 'relative', background: 'var(--surface-raised)', border: 'none', borderRadius: T.radius.card, padding: T.sp.lg, boxShadow: 'var(--elev-1)' }
const eyebrow: React.CSSProperties = { fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', fontFamily: T.font.sans, margin: 0 }
const num: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', fontFamily: T.font.sans }

/** Μία γραμμή καταλόγου: τι και γιατί· το πού και το από πού πίσω από ένα πάτημα. */
// ΧΩΡΙΣ `interactive`: ΔΕΝ ΥΠΑΡΧΕΙ ΠΙΑ ΜΗ ΠΑΤΗΣΙΜΗ ΓΡΑΜΜΗ. Η ιδιότητα υπήρχε
// για τη μία ομάδα που ετοίμαζε το ίδιο το εργαλείο, όπου το τετραγωνάκι ήταν
// σφραγίδα και όχι επιλογή. Εκείνη η ομάδα δεν αποδίδεται πλέον ως κάρτα, οπότε
// οι δύο κλάδοι έγιναν ένας.
// ΟΤΑΝ ΚΡΙΝΟΥΝ ΤΑ ΣΤΟΙΧΕΙΑ, ΤΟ ΚΟΥΤΑΚΙ ΔΕΝ ΠΑΤΙΕΤΑΙ ΚΑΙ ΤΟ ΛΕΕΙ. Το ΑΤΑΚ και ο ΑΜΑ
// είναι γραμμένα (ή όχι) στα στοιχεία κάθε ακινήτου· ένα τσεκ εδώ θα έλεγε
// «το έχω» ενώ ο λογιστής θα έβλεπε «Λείπει» στον πίνακα των ακινήτων.
//
// ΤΟ «ΑΠΑΡΑΙΤΗΤΟ» ΑΝΤΙΣΤΡΑΦΗΚΕ (14/11/2026). Η πιλούλα με κεφαλαία καθόταν σχεδόν
// σε κάθε γραμμή και στο κινητό έπεφτε μόνη της σε δική της σειρά: ένδειξη που
// είναι παντού δεν ξεχωρίζει τίποτα. Σημειώνεται πλέον μόνο η εξαίρεση, ως ήσυχο
// «Μπορεί να περιμένει» στη σειρά του τίτλου. ΟΧΙ «Προαιρετικό»: το μη
// μπλοκαριστικό σημαίνει «δεν σταματά τη δήλωση», όχι «δεν χρειάζεται». Η
// δημοσίευση στο ΓΕΜΗ και οι περιοδικές δηλώσεις ΦΠΑ είναι υποχρεωτικές και θα
// έγραφαν «Προαιρετικό» δίπλα σε «Υποχρεωτική για τα νομικά πρόσωπα». Το πού (διαδρομή myAADE και σύνδεσμος), το
// για ποιο ακίνητο και τι λείπει από τα στοιχεία ανοίγουν κάτω από τη γραμμή.
function Row({ r, checked, onToggle, attribute, fromData, inWait = false }: {
  r: Requirement; checked: boolean; onToggle: () => void; attribute: boolean
  fromData?: { missingFor?: string[] }
  /** Μέσα στο «Μπορούν να περιμένουν»: η ένδειξη το λέει ήδη η κεφαλίδα. */
  inWait?: boolean
}) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  // Τίτλος, εξήγηση και πηγή από το αναγνωριστικό της γραμμής, ή τα ελληνικά της.
  const A = useAppEn('accounting')
  const D = A?.dossier
  const k = r.id === 'e2_prefilled' && r.trap?.startsWith('Η πλατφόρμα') ? 'e2_prefilled_str' : r.id
  const title = (A && A.docs[r.id]) || r.title
  const why = r.why && D ? D.why[k] ?? r.why : r.why
  const hasDetails = !!fromData || (attribute && !!r.forProperties?.length) || !!(r.aade || r.source)
  return (
    <div className="acd-row">
      {fromData
        ? <span role="img" aria-label={D ? (checked ? D.inData : D.notInData) : checked ? 'Υπάρχει στα στοιχεία' : 'Λείπει από τα στοιχεία'} className="acd-row-box"
            style={{ width: 18, height: 18, flexShrink: 0, borderRadius: T.radius.xs, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              border: `1.5px dashed ${checked ? 'var(--accent)' : 'var(--border-control)'}`, background: checked ? 'var(--accent)' : 'transparent', color: 'var(--accent-text)' }}>
            {checked && <svg width={11} height={11} viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6.3l2.2 2.2L9.5 3.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          </span>
        : <span className="acd-row-box"><SelectBox checked={checked} onChange={onToggle} label={title} /></span>}
      <div className="acd-row-text">
        <p className="acd-row-title" style={{ color: checked ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
          {title}{why && <InfoHint label={title}>{why}</InfoHint>}
          {!r.blocking && !inWait && <span className="acd-row-opt"><span className="acd-row-dot" aria-hidden="true">{' · '}</span>{D ? D.canWait : 'Μπορεί να περιμένει'}</span>}
        </p>
        {/* Η ΕΞΗΓΗΣΗ ΚΑΘΕ ΓΡΑΜΜΗΣ ΣΤΟ ⓘ (αξιολόγηση «πιο απλό»): έξι γραμμές, έξι
            προτάσεις από κάτω, όλες ανοιχτές. Μένει ο τίτλος. */}
        {open && (
          <div id={detailsId} className="acd-row-details">
            {/* ΑΠΟ ΠΟΙΟ ΑΚΙΝΗΤΟ. Ο φάκελος είναι ένας για όλο το χαρτοφυλάκιο και ζει
                στη σελίδα ενός ακινήτου· χωρίς το όνομα, η δήλωση μίσθωσης ενός
                άλλου διαμερίσματος διαβαζόταν ως δική του. */}
            {fromData && (
              <p>{D ? (checked ? D.fromData : D.missingFrom((fromData.missingFor ?? []).join(', '))) : checked
                ? 'Από τα στοιχεία των ακινήτων.'
                : `Λείπει από τα στοιχεία: ${(fromData.missingFor ?? []).join(', ')}. Συμπλήρωσέ το στα στοιχεία του ακινήτου.`}</p>
            )}
            {attribute && r.forProperties && r.forProperties.length > 0 && <p>{D ? D.forProps(r.forProperties.join(', ')) : <>Για: {r.forProperties.map(n => n.replace(/ (?=\d+$)/, '\u00a0')).join(', ')}</>}</p>}
            {/* ΤΟ «ΠΟΥ» ΕΙΝΑΙ ΔΡΟΜΟΣ ΚΑΙ ΓΡΑΦΕΤΑΙ ΙΔΙΑ ΠΑΝΤΟΥ: η διαδρομή ως κείμενο και
                ο σύνδεσμος ως ενέργεια στο τέλος της. */}
            {(r.aade || r.source) && (
              <p>
                {D ? <>{D.where}{r.aade ? <span lang="el">{glueDots(aadePath(r.aade))}</span> : D.source[r.id] ?? r.source}</> : <>Πού: {glueDots((r.aade ? aadePath(r.aade) : r.source) ?? '')}</>}
                {r.aade && (
                  // Αδιάσπαστο κενό ΠΡΙΝ από την τελεία: αν ο σύνδεσμος πέσει στην
                  // επόμενη σειρά, η τελεία μένει στο τέλος της προηγούμενης.
                  <>{'\u00a0·\u00a0'}<a className="po-tap-inline" href={AADE_DESTINATIONS[r.aade].url} target="_blank" rel="noopener noreferrer" title={aadeTitle(r.aade)}
                    style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}>{D ? D.openMyaade : 'Άνοιξε στο myAADE'}</a></>
                )}
              </p>
            )}
          </div>
        )}
      </div>
      {/* ΙΔΙΑ ΣΤΗΛΗ ΣΕ ΚΑΘΕ ΓΡΑΜΜΗ. Γραμμή χωρίς λεπτομέρειες κρατά τον χώρο
          του βέλους κενό, ώστε η δεξιά ακμή του κειμένου να είναι ίδια παντού. */}
      {!hasDetails && <span className="acd-row-more acd-row-more-empty" aria-hidden="true" />}
      {hasDetails && (
        <button type="button" className="acd-row-more acc-toggle" aria-expanded={open} aria-controls={open ? detailsId : undefined}
          aria-label={D ? D.details(title) : `Λεπτομέρειες: ${r.title}`} onClick={() => setOpen(o => !o)}>
          <ChevronDown size={16} aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s' }} />
        </button>
      )}
    </div>
  )
}

// ═══ ΟΙ ΟΜΑΔΕΣ ΔΙΠΛΩΝΟΥΝ ΚΑΙ ΘΥΜΟΥΝΤΑΙ ═══════════════════════════════════════
// (14/11/2026) Είκοσι γραμμές ανοιχτές η μία κάτω από την άλλη
// έκαναν την καρτέλα τοίχο. Κάθε ομάδα είναι πλέον μία σειρά: τίτλος, μετρητής,
// βέλος. Ανοιχτή εξ αρχής μόνο η ομάδα που ζητά ενέργεια από τον χρήστη· η
// επιλογή του μένει στον περιηγητή του, ανά χρήστη (όχι στη βάση: είναι
// προτίμηση προβολής, όχι δεδομένο του φακέλου).
const SECTIONS_KEY = (userId?: string) => `pw:acct-sections:${userId || 'anon'}`
const SECTION_DEFAULT: Record<string, boolean> = { owner: true, accountant: false, traps: false }

function readSections(userId?: string): Record<string, boolean> {
  try {
    const raw = typeof window === 'undefined' ? null : window.localStorage.getItem(SECTIONS_KEY(userId))
    const saved = raw ? JSON.parse(raw) as Record<string, unknown> : {}
    const out: Record<string, boolean> = { ...SECTION_DEFAULT }
    for (const [k, v] of Object.entries(saved)) if (typeof v === 'boolean') out[k] = v
    return out
  } catch { return { ...SECTION_DEFAULT } }
}

function useSections(userId?: string) {
  // Η ΚΑΡΤΕΛΑ ΜΠΟΡΕΙ ΝΑ ΑΠΟΔΟΘΕΙ ΠΡΙΝ ΦΤΑΣΕΙ Ο ΧΡΗΣΤΗΣ. Το κλειδί είναι ανά
  // χρήστη· αν το `userId` έρθει μετά την πρώτη απόδοση, ξαναδιαβάζεται το δικό
  // του κλειδί αντί να μείνει η επιλογή του «anon» (προσαρμογή κατάστασης στην
  // απόδοση, χωρίς effect).
  const [state, setState] = useState(() => ({ uid: userId, open: readSections(userId) }))
  if (state.uid !== userId) setState({ uid: userId, open: readSections(userId) })
  const toggle = useCallback((key: string) => {
    setState(prev => {
      const next = { ...prev.open, [key]: !prev.open[key] }
      try { window.localStorage.setItem(SECTIONS_KEY(prev.uid), JSON.stringify(next)) } catch { /* ιδιωτικό παράθυρο: μένει για τη συνεδρία */ }
      return { uid: prev.uid, open: next }
    })
  }, [])
  return [state.uid === userId ? state.open : readSections(userId), toggle] as const
}

/**
 * Η κάρτα μιας ομάδας: το κοινό `Disclosure` ως επικεφαλίδα h2 («πιο απλό»,
 * 29/11/2026). Το άνοιγμα το θυμάται ο γονέας (`useSections`).
 */
function Section({ title, count, open, onToggle, children }: {
  title: string; count?: string; open: boolean; onToggle: () => void; children: React.ReactNode
}) {
  return (
    <Disclosure heading={2} open={open} onToggle={onToggle} lazy className="acd-sec po-disc-block" style={card}
      summary={<span className="acd-sec-title">{title}</span>} meta={count ? <span style={num}>{count}</span> : undefined}>
      {children}
    </Disclosure>
  )
}

/** Υποομάδα μέσα σε ομάδα: μία σειρά με αριθμό, κλειστή εξ αρχής (το κοινό `Disclosure`). */
function Fold({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Disclosure lazy className="acd-done po-disc-block" summary={label}>
      {children}
    </Disclosure>
  )
}

/**
 * Οι γραμμές μιας ομάδας: ανοιχτά μόνο όσα μπλοκάρουν τη δήλωση και λείπουν.
 * Από κάτω, κλειστά: «Μπορούν να περιμένουν (n)» (όσα δεν σταματούν τη δήλωση·
 * το n μετρά όσα μένουν ανοιχτά, τα τσεκαρισμένα κάθονται μέσα στο τέλος) και «Ολοκληρωμένα (n)» (όσα μπλοκάρουν και έγιναν). Το
 * «Ολοκληρωμένα» είναι έτσι ακριβώς ο αριθμητής του «x/y» της κεφαλίδας.
 */
function GroupRows({ items, isDone, render }: {
  items: readonly Requirement[]; isDone: (id: string) => boolean; render: (r: Requirement, inWait?: boolean) => React.ReactNode
}) {
  const D = useAppEn('accounting')?.dossier
  const left = items.filter(r => r.blocking && !isDone(r.id))
  const wait = items.filter(r => !r.blocking)
  const waitOpen = wait.filter(r => !isDone(r.id)).length
  const done = items.filter(r => r.blocking && isDone(r.id))
  return (
    <>
      {left.map(r => render(r))}
      {/* Ο αριθμός είναι όσα μένουν ανοιχτά, ίδιος με τη φράση της κεφαλίδας
          (`waitOpen`, `canWaitPhrase`)· τα τσεκαρισμένα μένουν μέσα, σημειωμένα. */}
      {wait.length > 0 && <Fold label={D ? (waitOpen > 0 ? D.waitOpen(waitOpen) : D.waitDone) : waitOpen > 0 ? `Μπορούν να περιμένουν (${waitOpen})` : 'Μπορούν να περιμένουν · όλα έτοιμα'}>{[...wait.filter(r => !isDone(r.id)), ...wait.filter(r => isDone(r.id))].map(r => render(r, true))}</Fold>}
      {done.length > 0 && <Fold label={D ? D.done(done.length) : `Ολοκληρωμένα (${done.length})`}>{done.map(r => render(r))}</Fold>}
    </>
  )
}

// ═══ ΤΟ ΚΥΡΙΟ ΚΟΥΜΠΙ ΕΙΝΑΙ ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ (αξιολόγηση Φόροι/Ε2, 16/12/2026) ═══
// Το μπλε κουμπί ήταν το «Κατέβασε πακέτο» ακόμη κι όταν έλειπαν εννιά βήματα:
// η οθόνη έσπρωχνε τον χρήστη να στείλει στον λογιστή κάτι ελλιπές. Τώρα το
// μπλε είναι ό,τι λείπει πρώτο, με ρήμα· το πακέτο γίνεται κύριο μόλις η
// χρονιά είναι έτοιμη. Η περιγραφή του βήματος κάθεται κάτω από τον αριθμό,
// το ρήμα πάνω στο κουμπί, ώστε να μη λέγεται το ίδιο δύο φορές.
const NEXT_VERB: Record<ReadyFix, string> = {
  rent: 'Συμπλήρωσε τα ενοίκια',
  expenses: 'Βάλε κατηγορίες',
  documents: 'Δες τι λείπει',
  property: 'Άνοιξε τα στοιχεία',
  mydata: 'Σύνδεσε το myDATA',
}

export interface DossierExportSource {
  propName: string
  /** Το ανοιχτό ακίνητο: ο φάκελός του κρατά μόνο τα δικά του δικαιολογητικά. */
  propertyId?: string
  /** Ο άνθρωπος, όχι το ακίνητο: το πεδίο «Φορολογούμενος» του φακέλου. */
  ownerName?: string
  ownerAfm?: string
  /** Κάτω από 100, τα ποσά είναι στο μερίδιο και το βιβλίο το γράφει. */
  ownershipPct?: number
  statementLines: AccountantStatementLine[]
  provisionMonthly: number
  strBusinessNote?: string
  book: AccountantMovement[]
  /** Παρόν μόνο για όποιον όντως χαρακτηρίζει έξοδα στο myDATA. */
  myData?: { vat: VatDeduction }
  /** Κενά στα δεδομένα, γραμμένα από την καρτέλα (π.χ. «καμία δαπάνη για το 2026»). */
  gaps?: string[]
  /** Το μητρώο παγίων — παρόν μόνο για όποιον τηρεί βιβλία. */
  assets?: readonly FixedAsset[]
  /** Η αναλογία της αξίας που αφορά το κτίσμα· το υπόλοιπο είναι το οικόπεδο. */
  buildingFraction?: number
  /**
   * ΤΑ ΙΔΙΑ ΤΑ ΧΑΡΤΙΑ, ΚΑΤΕΒΑΣΜΕΝΑ ΤΗ ΣΤΙΓΜΗ ΤΟΥ ΚΟΥΜΠΙΟΥ.
   *
   * Συνάρτηση και όχι πίνακας: τα αρχεία είναι μεγαβάιτ και δεν έχουν λόγο να
   * κατεβαίνουν όσο ο χρήστης απλώς κοιτάζει την οθόνη. Η καρτέλα ξέρει από πού
   * κατεβαίνουν· αυτό το αρχείο δεν πρέπει να μάθει ποτέ.
   *
   * Τα `notes` είναι όσα ΔΕΝ χώρεσαν ή δεν κατέβηκαν, με τον λόγο τους. Δεν
   * σιωπούμε ποτέ για χαρτί που έμεινε πίσω: γράφεται στο «05 Τι λείπει».
   */
  attachments?: () => Promise<{ files: DossierAttachment[]; notes: string[] }>
}

export default function AccountantDossier({
  state, year, properties, exportSource, actions, more = [], send, compact = false, yearData, userId, onEditProperty, canShareLink = true, meter, bookRef,
}: {
  /**
   * ΕΝΑΣ ΜΕΤΡΗΤΗΣ (06/12/2026). Ο μετρητής της χρονιάς (lib/accounting/yearReady,
   * ο ίδιος με την αρχική) μπαίνει στην κεφαλή στη θέση της επικεφαλίδας και
   * της μπάρας του φακέλου: ένας αριθμός, ένα κύριο κουμπί, τα βήματα από κάτω.
   */
  meter?: { r: YearReady; onFix: (item: ReadyItem) => void }
  /**
   * Το πακέτο επιτρέπει σύνδεσμο λογιστή (`e2_export`). Χωρίς αυτό, η πρόσκληση
   * λογιστή φαίνεται αλλά η αποδοχή περιμένει την αναβάθμιση: αλλιώς ο λογιστής
   * θα έβρισκε κλειδωμένο φάκελο και ο πελάτης θα το μάθαινε από εκείνον.
   */
  canShareLink?: boolean
  /** Ανοίγει τον οδηγό του ακινήτου στο ΑΦΜ του ιδιοκτήτη. */
  onEditProperty?: (propertyId: string) => void
  /** Ο ιδιοκτήτης: ο φάκελος ανά ΑΦΜ φορτώνεται με το δικό του αναγνωριστικό. */
  userId?: string
  state: DossierState
  year: number
  properties: readonly CompletenessProperty[]
  exportSource: DossierExportSource
  /**
   * ΟΣΑ ΑΛΛΑ ΦΕΥΓΟΥΝ ΠΡΟΣ ΤΟΝ ΛΟΓΙΣΤΗ, ΣΤΟ ΙΔΙΟ ΣΗΜΕΙΟ.
   *
   * Ζούσαν στο τέλος της Λογιστικής, μέσα σε διπλωμένα «Προχωρημένα εργαλεία»:
   * το Excel των κινήσεων και η ζωντανή πύλη. Δηλαδή η ίδια ερώτηση —«τι δίνω
   * στον λογιστή μου;»— απαντιόταν σε δύο σημεία της οθόνης, με τον φάκελο
   * πρώτο και το Excel του ΙΔΙΟΥ φακέλου εννιακόσια εικονοστοιχεία πιο κάτω.
   */
  actions?: React.ReactNode
  /**
   * ΟΙ ΔΕΥΤΕΡΕΥΟΥΣΕΣ ΕΞΑΓΩΓΕΣ, ΣΕ ΕΝΑ ΜΕΝΟΥ (14/11/2026). Ηταν τρία κουμπιά με
   * περίγραμμα, άνισου πλάτους, στοιβαγμένα κάτω από το κύριο: στο κινητό η
   * κάρτα είχε τέσσερις ενέργειες ίδιου βάρους. Μένει ένα κύριο κουμπί (ο
   * φάκελος) και ένα «Περισσότερα» για όσα δεν είναι ο φάκελος.
   */
  more?: ActionMenuItem[]
  /**
   * ΕΝΑ «⋯» ΣΤΗΝ ΟΘΟΝΗ. Με αυτό, το μενού του φακέλου δεν αποδίδεται: τα
   * στοιχεία του ζουν στο «⋯» της κεφαλίδας και το βιβλίο εργασίας ακινήτου
   * δίνεται εδώ, για να το καλέσει εκείνο. `null` όταν το βιβλίο είναι ορατό κουμπί.
   */
  bookRef?: { current: (() => void) | null }
  /** Ο σύνδεσμος για τον λογιστή, ως ορατό κουμπί δίπλα στον φάκελο (accountantSend.ts). */
  send?: { label: string; onClick: () => void; busy?: boolean; title?: string }
  /** Χωρίς καμία κίνηση στη χρονιά: μόνο η κάρτα, ο κατάλογος πίσω από ένα πάτημα. */
  compact?: boolean
  /** Τι κατέγραψε η χρήση: από αυτό κρίνονται οι γραμμές που βγάζει η εφαρμογή. */
  yearData?: YearData
}) {
  const { profile, setProfile, have, toggle, error, retry } = state
  const [listOpen, setListOpen] = useState(false)
  const [sections, toggleSection] = useSections(userId)
  const [downloaded, setDownloaded] = useState(false)
  // Πόσα ΑΦΜ βρήκε το πακέτο: 'some' όσο φορτώνει, για να μη χοροπηδά η κάρτα.
  // Χωρίς ΑΦΜ (ή χωρίς ανάγνωση) το βιβλίο εργασίας μένει ορατό κουμπί.
  const [packOwners, setPackOwners] = useState<'some' | 'none'>('some')

  // ══ ΕΝΑΣ ΜΕΤΡΗΤΗΣ, ΙΔΙΟΣ ΜΕ ΤΟ ΑΡΧΕΙΟ ΚΑΙ ΤΗ ΣΥΝΑΝΤΗΣΗ (lib/facts/completeness) ══
  // Το ΑΤΑΚ και ο ΑΜΑ κρίνονται από τα στοιχεία των ακινήτων, όχι από το κουτάκι·
  // ό,τι φτιάχνει η εφαρμογή μετράει έτοιμο ΜΟΝΟ όταν υπάρχουν τα δεδομένα του.
  // Πριν, χωρίς κανόνα δεδομένων, μετρούσε «έτοιμο» εξ ορισμού.
  const data = useMemo<YearData>(() => yearData ?? { rent: false, stays: false, costs: false }, [yearData])
  const comp = useMemo(() => dossierCompleteness({
    form: profile.form, books: profile.books, properties,
    hasRenovation: profile.hasRenovation, hasLoan: profile.hasLoan, ownershipChanged: profile.ownershipChanged,
    ticked: have, data, gaps: exportSource.gaps,
  }), [profile, properties, have, data, exportSource.gaps])
  const reqs = comp.items
  const ready = comp
  const A = useAppEn('accounting')
  const D = A?.dossier
  const byId = useMemo(() => new Map(comp.items.map(i => [i.id, i])), [comp])
  // ΕΝΑ ΣΥΝΟΛΟ ΝΟΥΜΕΡΩΝ (lib/accounting/dossier.ts, `returnCounts`): μπάρα,
  // σύνοψη και μετρητές ομάδων μετρούν ό,τι μπλοκάρει τη δήλωση, όπως η φράση
  // της κεφαλίδας. Τα υπόλοιπα διπλώνουν στο «Μπορούν να περιμένουν».
  const counts = useMemo(() => returnCounts(comp.items), [comp])
  const appReturnDone = useMemo(() => comp.items.filter(i => i.by === 'app' && i.blocking && i.done).length, [comp])
  const appReturnWaiting = counts.byWho.app.remaining
  const groups = useMemo(() => groupByWho(reqs), [reqs])
  const warnings = useMemo(() => traps(reqs), [reqs])

  // ΤΟ ΚΟΥΜΠΙ ΠΕΡΙΜΕΝΕΙ ΤΑ ΧΑΡΤΙΑ ΚΑΙ ΤΟ ΛΕΕΙ. Το κατέβασμα των παραστατικών
  // παίρνει δευτερόλεπτα· χωρίς ένδειξη ο χρήστης πατά δεύτερη φορά και παίρνει
  // δύο φακέλους. Το κουμπί κλειδώνει όσο ετοιμάζεται.
  const [preparing, setPreparing] = useState(false)

  async function download() {
    if (preparing) return
    let attachments: DossierAttachment[] = []
    let notes: string[] = []
    if (exportSource.attachments) {
      setPreparing(true)
      try {
        const got = await exportSource.attachments()
        attachments = got.files
        notes = got.notes
      } finally {
        setPreparing(false)
      }
    }
    // ══ Ο ΦΑΚΕΛΟΣ ΤΟΥ ΑΚΙΝΗΤΟΥ ΛΕΕΙ ΜΟΝΟ ΤΑ ΔΙΚΑ ΤΟΥ ═══════════════════════
    // Το βιβλίο έχει τα νούμερα ΤΟΥ ΑΝΟΙΧΤΟΥ ακινήτου. Ο κατάλογος όμως έβγαινε
    // από ΟΛΟ το χαρτοφυλάκιο: η δήλωση μίσθωσης και τα ΑΜΑ των άλλων ακινήτων
    // έμπαιναν στο «Τι λείπει» δίπλα σε ποσά που δεν τα αφορούν και ο λογιστής
    // διάβαζε έναν φάκελο που αυτοαναιρείται. Ο φάκελος ολόκληρου του ΑΦΜ είναι
    // πλέον ο φάκελος της συνάντησης (MeetingPackCard).
    const own = properties.filter(p => exportSource.propertyId && p.id === exportSource.propertyId)
    const ownProps = own.length ? own : properties.slice(0, 1)
    // Ο ΙΔΙΟΣ ΜΕΤΡΗΤΗΣ, για ένα ακίνητο και με τα κενά που βρήκε το κατέβασμα.
    // Η κεφαλίδα του αρχείου δεν λέει πια «πλήρης» πάνω από κενά δεδομένων.
    const ownComp = dossierCompleteness({
      form: profile.form, books: profile.books, properties: ownProps,
      hasRenovation: profile.hasRenovation, hasLoan: profile.hasLoan, ownershipChanged: profile.ownershipChanged,
      ticked: have, data, gaps: [...(exportSource.gaps || []), ...notes],
    })
    const ownReqs = ownComp.items
    const ownReady = ownComp
    exportAccountantDossier({
      year,
      propName: exportSource.propName,
      ownerName: exportSource.ownerName,
      ownerAfm: exportSource.ownerAfm,
      ownershipPct: exportSource.ownershipPct,
      statementLines: exportSource.statementLines,
      provisionMonthly: exportSource.provisionMonthly,
      strBusinessNote: exportSource.strBusinessNote,
      book: exportSource.book,
      myData: exportSource.myData,
      assets: exportSource.assets,
      buildingFraction: exportSource.buildingFraction,
      dossier: {
        requirements: ownReqs,
        haveIds: ownComp.doneIds,
        readinessMessage: ownReady.message,
        properties: ownProps.map(p => ({ name: p.name, status: yearStatusLabel(p) })),
        formLabel: LEGAL_FORM_LABEL[profile.form],
        booksLabel: BOOKS_LABEL[profile.books],
        gaps: [...(exportSource.gaps || []), ...notes],
      },
      attachments,
    })
    setDownloaded(true)
    setTimeout(() => setDownloaded(false), 2600)
  }

  const pct = counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0

  // Τα βήματα του μετρητή, με τα κενά ενοικίων σε μία γραμμή όπως στη λίστα·
  // το πρώτο γίνεται το κύριο κουμπί και τα υπόλοιπα μένουν ήσυχες γραμμές.
  const M = A?.meter
  const steps = meter ? groupRentGaps(meter.r.items, n => (M ? M.rentGroup(n) : `${n}\u00a0ακίνητα με μήνες χωρίς είσπραξη`)) : []
  const next = meter && !meter.r.ready ? steps[0] : undefined
  // ΚΑΘΕ ΧΑΡΤΙ ΜΙΑ ΦΟΡΑ (29/12/2026). Τα δικαιολογητικά που ζητά η ανοιχτή ομάδα «Χρειάζεται
  // από εσένα» γράφονταν και ως βήματα λίγο πιο πάνω: ίδια λόγια, δύο σειρές, δύο κινήσεις.
  const asked = new Set((!compact || listOpen) && sections.owner ? groups.filter(g => g.who === 'owner').flatMap(g => g.items.map(i => `doc:${i.id}`)) : [])
  const otherSteps = (next ? steps.slice(1) : steps).filter(i => !asked.has(i.key))
  // Το myDATA και η προσθήκη ακινήτου λέγονται ήδη με ρήμα: το κουμπί είναι η
  // ίδια η φράση και η γραμμή από πάνω δεν την επαναλαμβάνει.
  const nextSelf = !!next && (next.fix === 'mydata' || next.key === 'no_properties')
  const nextVerb = next ? (nextSelf ? next.label : D ? D.nextVerb[next.fix] : NEXT_VERB[next.fix]) : ''

  // Το βιβλίο εργασίας του ανοιχτού ακινήτου: ορατό μόνο όταν δεν υπάρχει πακέτο
  // ανά ΑΦΜ να κατέβει, αλλιώς πρώτη γραμμή του «⋯».
  const bookVisible = !userId || packOwners === 'none'
  // Το βιβλίο στο «⋯» της κεφαλίδας, όταν δεν είναι ορατό κουμπί εδώ.
  useEffect(() => {
    if (!bookRef) return
    bookRef.current = bookVisible ? null : () => { void download() }
    return () => { bookRef.current = null }
  })
  const menu: ActionMenuItem[] = bookVisible ? more : [
    { key: 'book', label: D ? D.book : BOOK_LABEL, icon: <FileSpreadsheet size={14} aria-hidden="true" />, onClick: () => { void download() },
      busy: preparing, busyLabel: D ? D.preparing : 'Ετοιμάζεται',
      description: D ? D.bookDesc : 'Τα λογιστικά του ανοιχτού ακινήτου σε ένα αρχείο Excel, με τα παραστατικά του αριθμημένα.' },
    ...more,
  ]

  // Η επικεφαλίδα βγαίνει από τη μηχανή (lib/accounting/dossier.ts), ίδια
  // στην οθόνη και στο αρχείο που κατεβαίνει.
  const headline = D ? D.message({
    missing: ready.blocking.length + ready.pending.length, blocking: ready.blocking.length,
    bYours: ready.blocking.filter(r => r.who === 'owner').length, yours: ready.yours,
    waitOwner: counts.byWho.owner.waitOpen, waitAcc: counts.byWho.accountant.waitOpen, gaps: ready.gaps.length,
  }) : ready.message

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* ── Ο αριθμός που ηρεμεί ─────────────────────────────────────────── */}
      {/* ΜΙΑ ΚΑΡΤΑ, ΜΙΑ ΚΥΡΙΑ ΕΝΕΡΓΕΙΑ (14/11/2026). Πριν: κουμπί όλου του πλάτους,
          πρόοδος, δύο παράγραφοι εξήγησης και τρία κουμπιά με περίγραμμα σε
          τρία πλάτη. Τώρα: τίτλος, πρόοδος, μία γραμμή με την εξήγηση πίσω από
          το ⓘ και από κάτω ο φάκελος δίπλα στο «Περισσότερα», ίδιο ύψος. */}
      <div className="acd-head" style={{ ...card, padding: '20px 22px' }}>
        {/* Ο ΦΑΚΕΛΟΣ ΕΙΝΑΙ ΟΛΟΥ ΤΟΥ ΧΑΡΤΟΦΥΛΑΚΙΟΥ ΚΑΙ ΤΟ ΛΕΕΙ. Στη σελίδα
            ενός ακινήτου, το «Λείπουν 6 πράγματα» διαβαζόταν ως δικό του. */}
        <p style={eyebrow}>{D ? D.eyebrow(year, properties.length) : <>Για τον λογιστή · {year}{properties.length > 1 ? ` · ${properties.length}\u00a0ακίνητα` : ''}</>}</p>
        {/* Η ΕΞΗΓΗΣΗ ΠΙΣΩ ΑΠΟ ΤΟ ⓘ ΤΟΥ ΤΙΤΛΟΥ (αξιολόγηση «πιο απλό», 29/11/2026).
            «Τα 2 από τα 8 τα βγάζουμε ήδη…» ήταν δική του παράγραφος κάτω από τη
            μπάρα, σε κάθε άνοιγμα. Τα ίδια λόγια, ίδια πηγή, ένα πάτημα μακριά. */}
        {/* Η ΠΡΟΟΔΟΣ ΚΑΙ ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ ΣΤΗΝ ΙΔΙΑ ΣΕΙΡΑ (24/12/2026). Το κουμπί
            καθόταν κάτω από τη φράση, με εσοχή 54: τρεις σειρές για μία
            απόφαση. Τώρα δακτύλιος και φράση αριστερά, το κουμπί δεξιά, στο
            κέντρο τους· στο τηλέφωνο από κάτω, σε όλο το πλάτος. */}
        <div className="acd-lead">
        {(() => {
          const summary = D ? D.summary(appReturnDone, appReturnWaiting, counts.total) : [
            appReturnDone > 0 ? `${appReturnDone === 1 ? `Το ένα από τα ${counts.total} το βγάζουμε` : `Τα ${appReturnDone} από τα ${counts.total} τα βγάζουμε`} ήδη από τα δεδομένα.` : '',
            appReturnWaiting > 0 ? `${appReturnDone > 0
              ? (appReturnWaiting === 1 ? 'Ένα ακόμη θα βγει' : `Άλλα ${appReturnWaiting} θα βγουν`)
              : (appReturnWaiting === 1 ? `Το ένα από τα ${counts.total} θα το βγάλουμε` : `Τα ${appReturnWaiting} από τα ${counts.total} θα τα βγάλουμε`)} μόλις καταχωρήσεις έσοδα και έξοδα.` : '',
          ].filter(Boolean).join(' ')
          return (
            <div className="acd-progress" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {meter && <div role="img" aria-label={M ? M.ring(meter.r.done, meter.r.total) : `${meter.r.done} από ${meter.r.total} έτοιμα`} style={{ display: 'inline-flex' }}><Ring ratio={meter.r.ratio} ready={meter.r.ready} /></div>}
            <p style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans, letterSpacing: '-0.01em', lineHeight: 1.45, margin: 0 }}>
              {/* ΕΝΑΣ ΑΡΙΘΜΟΣ: πόσα μένουν. Το «για τον λογιστή» το λέει ήδη η γραμμή
                  από πάνω· από κάτω, ήσυχα, πόσα είναι έτοιμα. */}
              {meter ? (meter.r.ready ? meter.r.headline : (() => { const n = meter.r.total - meter.r.done; return D ? D.stepsLeft(n) : n === 1 ? 'Μένει 1 βήμα' : `Μένουν ${n} βήματα` })()) : headline}{'\u00a0'}<InfoHint label={D ? D.packLabel : 'Τι περιέχει το πακέτο'}>
                {D && A ? `${summary ? `${summary} ` : ''}${A.pack.contents} ${D.bookNote}` : <>{summary ? `${summary} ` : ''}{PACK_CONTENTS} Το βιβλίο εργασίας ακινήτου, στο «⋯», έχει μόνο το ανοιχτό ακίνητο, με τα παραστατικά του αριθμημένα.</>}
              </InfoHint>
              {/* ΕΝΑ ΜΕΤΡΟ ΠΡΟΟΔΟΥ: ο δακτύλιος και η φράση. Το «1 από 10 έτοιμα»
                  έλεγε τον ίδιο αριθμό ανάποδα· το ακούει ο αναγνώστης οθόνης
                  στον δακτύλιο. Στη θέση του, τι λείπει πρώτο. */}
              {next && !nextSelf && <span className="acd-next-what">{next.label}</span>}
            </p>
            </div>
          )
        })()}

        {next && (
          <div className="acd-next">
            <Btn variant="primary" onClick={() => meter?.onFix(next)} label={nextSelf ? undefined : `${nextVerb}: ${next.aria ?? next.label}`}>
              {nextVerb}<ChevronRight size={16} aria-hidden="true" />
            </Btn>
          </div>
        )}
        </div>

        {/* Η ΜΠΑΡΑ ΜΕΝΕΙ ΜΟΝΟ ΧΩΡΙΣ ΜΕΤΡΗΤΗ: με μετρητή ο δακτύλιος λέει την πρόοδο. */}
        {!meter && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0 0' }}>
          <Bar pct={pct} height={4} track="var(--bg-elevated)" label={D ? D.bar(counts.done, counts.total) : `Έτοιμα για τη δήλωση: ${counts.done} από ${counts.total}`} style={{ flex: 1 }} />
        </div>
        )}

        {userId && (
          <MeetingPackCard bare quiet={compact || !!next} userId={userId} year={year} ownerName={exportSource.ownerName ?? null} onEditProperty={onEditProperty}
            onOwners={n => setPackOwners(n ? 'some' : 'none')}
            dossier={{
              form: profile.form, books: profile.books, hasRenovation: profile.hasRenovation,
              hasLoan: profile.hasLoan, ownershipChanged: profile.ownershipChanged, have, properties, data,
            }} />
        )}

        <div className="acd-head-actions">
          {bookVisible && (
            <Btn variant={compact || next ? 'secondary' : 'primary'} onClick={download} disabled={preparing}>
              <Download size={14} aria-hidden="true" />{D ? (preparing ? D.preparing : downloaded ? D.downloaded : D.book) : preparing ? 'Ετοιμάζεται' : downloaded ? 'Κατέβηκε' : BOOK_LABEL}
            </Btn>
          )}
          {send && <span id={ACCOUNTANT_SEND_ID} className="acd-link-btn"><Btn variant="ghost" onClick={send.onClick} disabled={send.busy} title={send.title}>{send.busy ? (D ? D.creating : 'Δημιουργία…') : send.label}</Btn></span>}
          {/* «⋯» ΚΑΙ ΟΧΙ ΛΕΞΗ: με λεκτικό τα δύο δεν χωρούσαν σε μία σειρά στα 375 και
              το «Περισσότερα» έπεφτε μόνο του από κάτω. Το όνομα το ακούει ο
              αναγνώστης οθόνης και το δείχνει το `title`. */}
          {!bookRef && menu.length > 0 && <ActionMenu iconOnly label={D ? D.more : 'Περισσότερα'} title={D ? D.moreTitle : 'Περισσότερα: άλλες εξαγωγές για τον λογιστή'} items={menu} align="right" />}
        </div>

        {/* ΤΑ ΒΗΜΑΤΑ ΠΟΥ ΜΕΝΟΥΝ, ΣΥΜΠΑΓΗ, ΚΑΤΩ ΑΠΟ ΤΟ ΚΥΡΙΟ ΚΟΥΜΠΙ. Το πολύ τρία,
            ό,τι κοστίζει περισσότερο πρώτο· ένα πάτημα πάει στη διόρθωση. */}
        {meter && otherSteps.length > 0 && (
          <div className="acd-steps" style={{ margin: '14px 0 0', borderTop: '1px solid var(--border-subtle)' }}>
            <ReadyList items={otherSteps} onFix={meter.onFix} />
          </div>
        )}

        {/* Η κάρτα του συνδέσμου, όταν υπάρχει (TabAccounting). */}
        {actions && <div className="acd-actions">{actions}</div>}

        {/* ── ΤΙ ΣΟΥ ΖΗΤΗΣΕ Ο ΛΟΓΙΣΤΗΣ ────────────────────────────────────
            Η αντίστροφη κατεύθυνση. Μέχρι τώρα η πληροφορία πήγαινε μόνο προς
            τον λογιστή· η επιστροφή ήταν τηλεφώνημα. Κάθεται ΕΔΩ και όχι σε
            δική της καρτέλα, γιατί εδώ βρίσκεται ήδη ο χρήστης όταν σκέφτεται
            «τι θέλει από μένα ο λογιστής μου». */}
        {userId && <AccountantInvites userId={userId} canShare={canShareLink} />}
        <AccountantAsks />
        <FirmDaySummary />

        {error && (
          <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', margin: '12px 0 0' }}>
            <p style={{ flex: 1, minWidth: 220, fontSize: 'var(--fs-note)', color: 'var(--negative)', margin: 0, fontFamily: T.font.sans, lineHeight: 1.5 }}>
              {error}
            </p>
            <Btn variant="secondary" onClick={retry}>{D ? D.retry : 'Δοκίμασε ξανά'}</Btn>
          </div>
        )}

        {/* ΧΩΡΙΣ ΚΙΝΗΣΗ ΣΤΗ ΧΡΟΝΙΑ, Ο ΚΑΤΑΛΟΓΟΣ ΠΕΡΙΜΕΝΕΙ. Είναι χρήσιμος για να
            ξέρει κανείς τι θα χρειαστεί, όχι για να τον διαβάσει πριν γράψει
            την πρώτη του καταχώρηση. */}
        {compact && (
          <div style={{ margin: '14px 0 0' }}>
            <Btn variant="ghost" className="acd-list-toggle" onClick={() => setListOpen(o => !o)} expanded={listOpen}>
              <ChevronRight size={14} style={{ transform: listOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.18s' }} />
              {D ? (listOpen ? D.close : D.open) : listOpen ? 'Κλείσιμο καταλόγου' : 'Τι θα χρειαστεί ο λογιστής'}
            </Btn>
          </div>
        )}
      </div>

      {(!compact || listOpen) && (<>

      {/* ── Οι ομάδες: πρώτα τα δικά σου ──────────────────────────────────── */}
      {groups.filter(g => g.who !== 'app').map(g => {
        return (
          <Section key={g.who} title={D ? D.who[g.who] : g.label} open={!!sections[g.who]} onToggle={() => toggleSection(g.who)}>
            {/* ΧΩΡΙΣ «ΣΗΜΕΙΩΣΕ Ο,ΤΙ ΕΧΕΙΣ ΗΔΗ ΒΡΕΙ» (αξιολόγηση «πιο απλό»): το
                κουτάκι δίπλα σε κάθε γραμμή το λέει. */}
            {g.who !== 'owner' && <p className="acd-sec-sub">{D ? D.accountantPrepares : 'Τα ετοιμάζει ο λογιστής από όσα του δίνεις.'}</p>}
            <GroupRows items={g.items} isDone={id => !!byId.get(id)?.done} render={(r, inWait) => (
              <Row key={r.id} r={r} inWait={inWait} checked={!!byId.get(r.id)?.done} onToggle={() => toggle(r.id)} attribute={properties.length > 1}
                fromData={byId.get(r.id)?.by === 'data' ? { missingFor: byId.get(r.id)?.missingFor } : undefined} />
            )} />
          </Section>
        )
      })}

      {/* ── Παγίδες: συμβουλή, όχι κατηγορία ──────────────────────────────── */}
      {warnings.length > 0 && (
        <Section title={D ? D.traps : 'Πριν τον στείλεις'} open={!!sections.traps} onToggle={() => toggleSection('traps')}>
          <p className="acd-sec-sub">
            {D ? D.trapIntro(warnings.length) : warnings.length === 1 ? 'Ένα σημείο που κοστίζει όταν πάει στραβά.' : `${warnings.length} σημεία που κοστίζουν όταν πάνε στραβά.`}
          </p>
          {/* ΤΡΕΙΣ ΣΤΗΛΕΣ, ΣΤΑΘΕΡΑ. Το ελάχιστο 360 δίνει τρεις στήλες σε κάθε
              οθόνη υπολογιστή και μία σε στενή. */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: '18px 24px', alignItems: 'start', marginTop: 12 }}>
            {(D && A ? reqs.filter(r => r.trap).map(r => { const k = r.id === 'e2_prefilled' && r.trap?.startsWith('Η πλατφόρμα') ? 'e2_prefilled_str' : r.id; return { title: A.docs[r.id] || r.title, trap: D.trap[k] ?? r.trap as string } }) : warnings).map(t => (
              <div key={t.title} style={{ paddingLeft: 12, borderLeft: '2px solid var(--border-default)' }}>
                <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', margin: 0, fontFamily: T.font.sans, lineHeight: 1.4 }}>{t.title}</p>
                <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-secondary)', margin: '4px 0 0', fontFamily: T.font.sans, lineHeight: 1.55 }}>{t.trap}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* ── Οι παραδοχές: κλειστές, γιατί σπάνια αλλάζουν ─────────────────── */}
      <div>
        {/* ΒΕΛΟΣ ΔΕΞΙΑ, ΟΠΩΣ ΚΑΘΕ ΑΝΟΙΓΟΚΛΕΙΣΤΟ ΤΗΣ ΚΑΡΤΕΛΑΣ (αξιολόγηση 2, Χ2).
            Η ΚΑΡΤΑ ΕΙΝΑΙ ΤΟ ΙΔΙΟ ΤΟ ΑΝΟΙΓΟΚΛΕΙΣΤΟ (16/12/2026), όπως στις ομάδες:
            τυλιγμένο σε δεύτερη κάρτα έβγαινε ψηλότερο από τις γειτονικές. */}
        {/* ΚΛΕΙΣΤΟ, ΧΩΡΙΣ ΥΠΟΤΙΤΛΟ (αξιολόγηση «πιο απλό»): η μορφή, τα βιβλία
            και το πλήθος ακινήτων λέγονται μέσα, εκεί όπου αλλάζουν. */}
        <Disclosure className="acd-basis po-disc-block" style={card} summary={D ? D.basis : 'Από τι βγαίνει αυτή η λίστα'}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <p style={{ fontSize: 'var(--fs-note)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 8px', fontFamily: T.font.sans }}>{D ? D.form : 'Νομική μορφή'}</p>
              {/* ΤΕΣΣΕΡΙΣ ΜΟΡΦΕΣ, ΜΙΑ ΑΠΑΝΤΗΣΗ: ΕΠΙΛΟΓΕΑΣ (14/11/2026). Ως πιλούλες
                  τύλιγαν σε δύο σειρές άνισου πλάτους, «Ατομική επιχείρηση» μόνη
                  της στη δεύτερη. Ίδιες τιμές, ίδιο `setProfile`. */}
              <div className="choice-select">
                <CustomSelect ariaLabel={D ? D.form : 'Νομική μορφή'} value={profile.form}
                  onChange={v => setProfile({ form: v as LegalForm })}
                  options={(Object.keys(LEGAL_FORM_LABEL) as LegalForm[]).map(f => ({ value: f, label: D ? D.forms[f] : LEGAL_FORM_LABEL[f] }))} />
              </div>
            </div>

            {/* Τα βιβλία υπάρχουν μόνο όπου υπάρχουν. Ο ιδιώτης δεν βλέπει τη λέξη. */}
            {profile.form !== 'individual' && (
              <div>
                <p style={{ fontSize: 'var(--fs-note)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 8px', fontFamily: T.font.sans }}>{D ? D.booksLabel : 'Βιβλία'}</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(['single_entry', 'double_entry'] as BookKeeping[]).map(b => (
                    <ChipToggle key={b} on={profile.books === b} onClick={() => setProfile({ books: b })}>{D ? D.books[b] : BOOKS_LABEL[b]}</ChipToggle>
                  ))}
                </div>
                <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', margin: '8px 0 0', fontFamily: T.font.sans, lineHeight: 1.5 }}>
                  {D ? D.booksNote : 'Ο ισολογισμός και το προσάρτημα υπάρχουν μόνο στα διπλογραφικά. Οι ΟΕ/ΕΕ περνούν σε διπλογραφικά πάνω από όριο τζίρου.'}
                </p>
              </div>
            )}

            <div>
              <p style={{ fontSize: 'var(--fs-note)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 8px', fontFamily: T.font.sans }}>{D ? D.within(year) : <>Μέσα στο {year}</>}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {([
                  ['hasRenovation', 'Έγιναν εργασίες ανακαίνισης ή βελτίωσης', 'Προσθέτει τα τιμολόγια και τις άδειες που ζητά ο λογιστής.'],
                  ['hasLoan', 'Υπάρχει δάνειο για το ακίνητο', 'Χρειάζεται η ετήσια βεβαίωση τόκων από την τράπεζα.'],
                  ['ownershipChanged', 'Άλλαξε κάτι στην ιδιοκτησία (αγορά, πώληση, κληρονομιά)', 'Τότε και μόνο τότε υποβάλλεται Ε9.'],
                ] as [keyof DossierProfile, string, string][]).map(([key, labelEl, hintEl]) => { const label = D ? D.flags[key][0] : labelEl; const hint = D ? D.flags[key][1] : hintEl; return (
                  <div key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <SelectBox checked={!!profile[key]} onChange={() => setProfile({ [key]: !profile[key] } as Partial<DossierProfile>)} label={label} />
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', margin: 0, fontFamily: T.font.sans, lineHeight: 1.4 }}>{label}</p>
                      <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', margin: '2px 0 0', fontFamily: T.font.sans, lineHeight: 1.45 }}>{hint}</p>
                    </div>
                  </div>
                ) })}
              </div>
            </div>

            {properties.length > 0 && (
              <div>
                <p style={{ fontSize: 'var(--fs-note)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 8px', fontFamily: T.font.sans }}>{D ? D.yourProps : 'Τα ακίνητα'}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {properties.map((p, i) => (
                    <div key={`${p.name}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 'var(--fs-base)', fontFamily: T.font.sans }}>
                      <span style={{ flex: 1, minWidth: 0, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                      <span style={{ color: 'var(--text-tertiary)' }}>{D ? D.yearStatus(D.status[p.status], (p.yearStatuses?.length ? p.yearStatuses : [p.status]).filter(s => s !== p.status).map(s => D.status[s])) : yearStatusLabel(p)}</span>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', margin: '8px 0 0', fontFamily: T.font.sans, lineHeight: 1.5 }}>
                  {D ? D.propsNote : 'Η κατάσταση κάθε ακινήτου ορίζει τι ζητά ο λογιστής. Αλλάζει από την Επισκόπηση του ακινήτου.'}
                </p>
              </div>
            )}

            <p style={{ ...TT.caption, margin: 0, lineHeight: 1.55 }}>
              {D ? D.disclaimer : 'Ο κατάλογος λέει ποια παραστατικά χρειάζονται και ποιος τα φέρνει. Δεν υποκαθιστά τη φορολογική συμβουλή του λογιστή.'}
            </p>
          </div>
        </Disclosure>
      </div>
      </>)}
    </div>
  )
}

/**
 * ΟΣΑ ΖΗΤΗΣΕ Ο ΛΟΓΙΣΤΗΣ ΚΑΙ ΤΟ ΚΟΥΜΠΙ ΠΟΥ ΤΑ ΚΛΕΙΝΕΙ.
 *
 * ΔΕΝ ΚΑΤΑΛΑΜΒΑΝΕΙ ΧΩΡΟ ΟΤΑΝ ΔΕΝ ΕΧΕΙ ΝΑ ΠΕΙ ΤΙΠΟΤΑ. Μια ενότητα «Αιτήματα (0)»
 * είναι θόρυβος που ο χρήστης μαθαίνει να προσπερνά και μαζί της προσπερνά και
 * τη φορά που θα έχει περιεχόμενο.
 *
 * ΤΟ «ΔΕΝ ΙΣΧΥΕΙ» ΥΠΑΡΧΕΙ ΕΠΙΤΗΔΕΣ. Χωρίς αυτό, ένα αίτημα που δεν έχει νόημα
 * μένει ανοιχτό για πάντα και ο κατάλογος γεμίζει ψέματα.
 */
function AccountantAsks() {
  const supabase = useMemo(() => createClient(), [])
  const D = useAppEn('accounting')?.dossier
  const askEn = useAppEn('overview')?.agenda.ask.item
  const say: Record<keyof typeof ANSWER_SAY, string> = D?.answer ?? ANSWER_SAY
  const [asks, setAsks] = useState<OpenRequest[]>([])

  // Με την ανάκληση του γραφείου φεύγει και το αίτημά του (20261230237000).
  useEffect(() => {
    let live = true
    const read = () => { void openRequests(supabase).then(r => { if (live) setAsks(r) }) }
    read()
    window.addEventListener(FIRMS_CHANGED, read)
    return () => { live = false; window.removeEventListener(FIRMS_CHANGED, read) }
  }, [supabase])

  const answer = useCallback(async (id: string, status: 'done' | 'dismissed') => {
    if (!await answerRequest(supabase, id, status)) { notifyError(say.failed); return }
    setAsks(a => a.filter(x => x.id !== id))
    // ΕΝΑ ΠΑΤΗΜΑ, ΜΕ ΔΡΟΜΟ ΠΙΣΩ, όπως το «Πληρώθηκε»: η γραμμή έφευγε χωρίς λέξη και χωρίς επιστροφή.
    notify(say[status], { duration: TAP_UNDO_MS, action: { label: say.undo, onClick: () => {
      void answerRequest(supabase, id, 'open').then(ok => { if (!ok) { notifyError(say.failed); return } void openRequests(supabase).then(setAsks) })
    } } })
  }, [supabase, say])

  if (asks.length === 0) return null

  return (
    <div style={{ margin: '16px 0 0', paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
      <p style={{ fontWeight: 600, fontSize: 'var(--fs-base)', lineHeight: 1.3, color: 'var(--text-tertiary)', margin: 0, fontFamily: T.font.sans }}>
        {D ? D.asked(asks.length) : asks.length === 1 ? 'Ο λογιστής ζήτησε' : `Ο λογιστής ζήτησε ${asks.length} πράγματα`}
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0', display: 'grid', gap: 0 }}>
        {asks.map(a => (
          <li key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 12px', padding: '9px 0', borderTop: '1px solid var(--border-subtle)' }}>
            <span style={{ flex: '1 1 220px', fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.5 }}>
              {askForClient(a, askEn)}
              {a.note ? <span style={{ color: 'var(--text-tertiary)' }}>{` · ${a.note}`}</span> : null}
            </span>
            <span style={{ display: 'flex', flexShrink: 0, gap: 8 }}>
              <Btn variant="secondary" onClick={() => void answer(a.id, 'done')}>{D ? D.sent : 'Το έστειλα'}</Btn>
              {/* ghost για το «Δεν ισχύει»: ήταν επίτηδες πιο ήσυχο από το «Το έστειλα» δίπλα του */}
              <Btn variant="ghost" onClick={() => void answer(a.id, 'dismissed')}>{D ? D.notApplicable : 'Δεν ισχύει'}</Btn>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
