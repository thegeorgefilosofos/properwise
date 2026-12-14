'use client'
import { navLabel } from '@/lib/nav/labels';
import { useState, useEffect, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { createClient } from '@/lib/supabase/client'
import * as stayStore from '@/lib/data/stays';
import * as expenses from '@/lib/data/expenses'
// Ο πίνακας των γεγονότων έχει ένα σπίτι: lib/data/calendar.
import * as calendar from '@/lib/data/calendar'
import { payDedupHash } from '@/lib/reminders/payLink'
import { track, PRODUCT_EVENTS, paidProps } from '@/lib/analytics/events'
import * as feedStore from '@/lib/data/calendarFeed'
import * as properties from '@/lib/data/properties'
import * as tenantStore from '@/lib/data/tenants'
import * as billStore from '@/lib/data/bills'
import * as loanStore from '@/lib/data/loans'
import { loanInstalment } from '@/lib/loans/shape'
import { roundHalfUp } from '@/lib/core/money'
import { athensToday } from '@/lib/core/time'
import { derivedDeadlines, mergeDerived, completionRows, sourceTag, type DerivedEvent } from '@/lib/home/agenda'
import { derivedRow } from '@/lib/calendar/derivedWrite'
import { readTaxInputs } from '@/lib/calendar/taxSync'
import * as rentStore from '@/lib/data/rent'
import type { ClientStaysRow } from '@/lib/supabase/tables'
// Οι μπάρες διαμονής της προβολής Μήνα ζητούν ΛΙΓΟΤΕΡΕΣ στήλες από τον συγχρονισμό
// κρατήσεων (χωρίς nights/guests). Δηλώνονται ξεχωριστά, ακριβώς όσες λέει το
// select(), ώστε στήλη που δεν ζητήθηκε να μη διαβάζεται κατά λάθος ως υπαρκτή.
//
// ΤΟ `clients(full_name)` ΜΕΝΕΙ `unknown` ΚΑΙ ΟΧΙ ΑΠΟ ΤΕΜΠΕΛΙΑ. Το σχήμα του
// συνδεδεμένου πίνακα δεν είναι στήλη: το `client_stays.client_id` δείχνει σε ΕΝΑΝ
// πελάτη, άρα το PostgREST επιστρέφει αντικείμενο — αλλά ο τύπος που συμπεραίνει το
// postgrest-js χωρίς γεννημένους τύπους βάσης υποθέτει ΠΙΝΑΚΑ (`{full_name}[]`).
// Οι δύο διαφωνούν και κανείς δεν μπορεί να αποδειχθεί εδώ, οπότε το διαβάζουμε με
// φύλακα που δέχεται και τα δύο — αντί να δηλώσουμε τη μία εκδοχή και, αν είναι η
// λάθος, το `?.full_name` να δίνει σιωπηλά undefined σε ΚΑΘΕ κράτηση.
type StayBarRow = Pick<ClientStaysRow, 'id'|'check_in'|'check_out'|'total'|'channel'> & { clients?: unknown }
const joinedFullName = (v: unknown): string | null => {
  const one: unknown = Array.isArray(v) ? v[0] : v
  if (!one || typeof one !== 'object' || !('full_name' in one)) return null
  return typeof one.full_name === 'string' ? one.full_name : null
}
import { T, Btn, IconBtn, ChipToggle, Segmented, LinkBtn, Skeleton, EmptyState, fe, localDay } from '@/components/Theme'
import { Paper, PaperHead } from '@/components/Paper'
import type { XlsxSheet, XlsxCol } from './exportXlsx';
import { downloadXlsx } from './sheets';
import {
  X, ChevronLeft, ChevronRight,
  FileText,
  Filter, Download,
  RotateCcw,
  Printer, CheckSquare, CalendarDays, ArrowRight,
  MoreHorizontal, CalendarPlus, Plus,
} from 'lucide-react'
import { DatePicker } from './UIComponents'
import { expandRecurring } from '@/lib/calendar/recurrence'
import { findConflicts } from '@/lib/calendar/availability'
import { parseICS } from '@/lib/calendar/icsImport'
import { toStaySpan, type StaySpan } from '@/lib/calendar/stayBars'
import { PAST_LABEL } from '@/lib/calendar/pastState'
import {
  taxKindOfEventSource,
  TAX_EVENT_CATEGORY,
} from '@/lib/tax/greekTaxCalendar'
import { notify, notifyOk, notifyError } from '@/components/Toast';
import { saved } from '@/components/dbWrite';
import { confirmDialog } from '@/components/confirmBus';
import { MONTHS_NOM } from '@/lib/core/months';
import { INK, INK_MUTED } from '@/lib/print/ink';
import { reportHead, reportHeader, reportDisclaimer, openReport, rEsc, rEur } from './reportPdf';
import { downloadFile } from '@/lib/core/download'
import { toggleIn } from '@/lib/core/toggleSet'
import {
  type EventCategory, type EventStatus, type ViewMode, type CalEvent,
  type FormState, CATEGORIES, STATUSES, canonicalCategory,
  EMPTY_FORM,
  athensNow, daysUntil, isOverdue, isPastNotice, pastStateOf, isThisWeek, isThisMonth, isExpiring, todayStr, addDaysStr, cleanBank, MSG,
} from './calendar/model'
import { EventCard, Section } from './calendar/EventCard'
import { usePointerDrag, DaySheet, MonthView } from './calendar/MonthView'
import { EventModal, ScopeModal } from './calendar/EventModal'
import { SubscribeModal } from './calendar/SubscribeModal'
import { alertLine, dayTapOpensForm } from './calendar/alerts'
import { dueTextStart, incomeInstalmentsAfter } from '@/lib/facts/deadlines'
import { belowGrid } from '@/lib/calendar/belowGrid'
import { grDate } from '@/lib/core/format'
import { cssRect, cssViewW, cssViewH } from '@/lib/core/cssZoom'
import { useAppEn } from '@/lib/i18n/appEn'
import { useNarrow } from '@/components/useNarrow'

/** Τα παράγωγα που γράφονται αυτή τη στιγμή: ένα πάτημα, μία γραμμή. */
const PERSISTING=new Set<string>()

export default function TabCalendar({ propertyId, userId, openTasks = 0, onOpenTasks, focusDate, channelSlot }: {
  propertyId:string; userId:string;
  /** Η ημέρα που ζήτησε η αναζήτηση (⌘K): ο μήνας της ανοίγει με αυτήν επιλεγμένη. */
  focusDate?: string;
  /** Πόσες εκκρεμότητες είναι ανοιχτές. Δείχνεται δίπλα στον σύνδεσμο, όχι ως σήμα. */
  openTasks?: number;
  /** Άνοιγμα των Εκκρεμοτήτων. Έφυγαν από την πλαϊνή μπάρα και ανοίγουν από εδώ. */
  onOpenTasks?: () => void;
  /** «Σύνδεση Airbnb / Booking» όσο το βραχυχρόνιο δεν έχει ροή (str/ChannelConnectCard). */
  channelSlot?: React.ReactNode;
}) {
  const supabase=createClient()
  // Τα αγγλικά του Ημερολογίου, ή `null` στα ελληνικά. Ό,τι γράφεται στη βάση
  // (τίτλοι, κατηγορίες δαπανών) και τα αρχεία (.ics, Excel, εκτύπωση) μένουν ελληνικά.
  const C = useAppEn('calendar')
  const CX = useAppEn('errors')
  const onFail = (k: string) => (C && CX ? (e: unknown) => CX.failed(C.err[k] ?? k, e) : undefined)
  const [events,setEvents]=useState<CalEvent[]>([])
  const [loading,setLoading]=useState(true)
  // ΣΤΟ ΤΗΛΕΦΩΝΟ ΑΝΟΙΓΕΙ Η ΑΤΖΕΝΤΑ (κύμα 1). Στα 390 το πλέγμα είναι σαράντα
  // εικονοστοιχεία ανά ημέρα και οι τίτλοι δεν χωρούν· η λίστα λέει τι έρχεται.
  // Ο,τι διαλέξει ο χρήστης μετά μένει (`picked`).
  const narrow=useNarrow()
  const [picked,setViewMode]=useState<ViewMode|null>(null)
  const viewMode:ViewMode=picked ?? (narrow ? 'agenda' : 'month')
  // Η ημέρα που άνοιξε με δάχτυλο από το πλέγμα· κενή με ποντίκι.
  const [sheetDate,setSheetDate]=useState<string>('')
  const [currentDate,setCurrentDate]=useState(()=>focusDate ? new Date(focusDate+'T00:00:00') : athensNow())
  const [selectedDate,setSelectedDate]=useState<string>(focusDate ?? todayStr())
  // Η ημέρα που πάτησε ο χρήστης στο πλέγμα: η λίστα από κάτω δείχνει μόνο αυτή.
  // Κενή στην αρχή, οπότε η λίστα είναι του μήνα (lib/calendar/belowGrid.ts).
  const [pickedDay,setPickedDay]=useState<string|null>(focusDate ?? null)
  const [showModal,setShowModal]=useState(false)
  const [editingEvent,setEditingEvent]=useState<CalEvent|null>(null)
  const [editOccDate,setEditOccDate]=useState<string|null>(null)   // ημερομηνία της συγκεκριμένης εμφάνισης
  const [scopePrompt,setScopePrompt]=useState(false)                // επιλογή εμβέλειας επεξεργασίας
  const [deleteScope,setDeleteScope]=useState<{seriesId:string;occ:string}|null>(null)
  const [form,setForm]=useState<FormState>(EMPTY_FORM)
  const [saving,setSaving]=useState(false)
  const [filterCat,setFilterCat]=useState<EventCategory|'all'>('all')
  const [filterStatus,setFilterStatus]=useState<EventStatus|'all'>('all')
  const [dateFrom,setDateFrom]=useState('')
  const [dateTo,setDateTo]=useState('')
  const [showFilters,setShowFilters]=useState(false)
  // Η ΑΝΑΖΗΤΗΣΗ ΤΗΣ ΚΑΡΤΕΛΑΣ ΕΦΥΓΕ (κύμα 1): το ⌘K βρίσκει ήδη γεγονότα από
  // κάθε οθόνη και το πεδίο εδώ ήταν τρίτο σχήμα στη σειρά εργαλείων.
  /** Πότε διαβάστηκαν τελευταία φορά γεγονότα και παράγωγες προθεσμίες. */
  const [lastRead,setLastRead]=useState<string|null>(null)
  const [bulkMode,setBulkMode]=useState(false)
  const [selectedIds,setSelectedIds]=useState<Set<string>>(new Set())
  const [showMenu,setShowMenu]=useState(false)
  const [showSubscribe,setShowSubscribe]=useState(false)
  const [feedToken,setFeedToken]=useState<string|null>(null)

  useEffect(()=>{ let alive=true; void feedStore.feed(createClient(),userId).then(({ row })=>{ if(!alive) return; setFeedToken(row?.token||null) }); return ()=>{ alive=false } },[userId])
  const menuRef=useRef<HTMLDivElement>(null)
  const menuBtnRef=useRef<HTMLButtonElement>(null)
  const menuPopRef=useRef<HTMLDivElement>(null)
  const [menuCoords,setMenuCoords]=useState<{top:number;left:number;up:boolean}>({top:0,left:0,up:false})
  // Θέση του μενού «⋯»: portal + fixed, δεξιά-στοιχισμένο στο κουμπί αλλά πάντα
  // πλήρως ορατό (clamp στα άκρα της οθόνης), προς τα κάτω· πάνω μόνο αν δεν χωράει.
  const positionMenu=()=>{ const el=menuBtnRef.current; if(!el)return; const r=cssRect(el); const W=248, PANEL_H=392, M=8; const below=cssViewH()-r.bottom-M; const up=below<PANEL_H && r.top-M>below; const left=Math.max(M,Math.min(r.right-W,cssViewW()-W-M)); setMenuCoords({top:up?r.top-6:r.bottom+6,left,up}) }
  const importRef=useRef<HTMLInputElement>(null)
  const [stays,setStays]=useState<StaySpan[]>([])
  // Ενιαίο drag (ποντίκι + αφή) — μετακίνηση γεγονότος με σύρσιμο στο πλέγμα του μήνα.
  const drag=usePointerDrag((id,date,time)=>moveEvent(id,date,time))
  // Εισαγωγή γεγονότων από αρχείο .ics (Google/Apple/Outlook export).
  async function importIcs(file:File){
    setShowMenu(false)
    try{
      const text=await file.text()
      const evs=parseICS(text)
      if(!evs.length){ notify(C ? C.noneInFile : 'Δεν βρέθηκαν γεγονότα στο αρχείο.',{tone:'warning'}); return }
      const rows=evs.map(ev=>calendar.row({propertyId,userId},'import',{title:ev.title,category:'reminder',event_date:ev.date,event_time:ev.time,duration_minutes:ev.durationMinutes,notes:ev.notes}))
      // ΤΟ «ΕΙΣΗΧΘΗΣΑΝ N ΓΕΓΟΝΟΤΑ» ΛΕΓΟΤΑΝ ΚΑΙ ΟΤΑΝ ΔΕΝ ΕΙΣΗΧΘΗ ΚΑΝΕΝΑ. Η
      // απάντηση του γραψίματος πεταγόταν, οπότε ο χρήστης έβλεπε κόκκινο «Τα
      // γεγονότα δεν εισήχθησαν» και από πάνω πράσινο με νούμερο. Πιστεύει το
      // νούμερο: είναι συγκεκριμένο.
      if(!await saved('Τα γεγονότα δεν εισήχθησαν', calendar.insert(supabase,rows), onFail('imported'))) return
      await load()
      notifyOk(C ? C.imported(rows.length) : `Εισήχθησαν ${rows.length} γεγονότα.`)
    }catch{ notifyError(C ? C.fileUnread : 'Το αρχείο δεν διαβάστηκε.') }
  }
  // Η ΓΡΑΜΜΗ ΓΕΝΝΙΕΤΑΙ ΠΛΕΟΝ ΜΕ ΤΟΝ ΛΟΓΑΡΙΑΣΜΟ (20260821160000), ΟΠΟΤΕ ΕΔΩ
  // ΜΕΝΕΙ ΜΟΝΟ ΑΝΑΓΝΩΣΗ. Πριν, το κουπόνι δημιουργούνταν ΤΕΜΠΕΛΙΚΑ την πρώτη
  // φορά που άνοιγε αυτό το παράθυρο: όποιος δεν περνούσε από εδώ δεν είχε
  // διεύθυνση ημερολογίου και οι Ρυθμίσεις δεν είχαν τι να του δείξουν.
  async function openSubscribe(){
    setShowMenu(false)
    if(!feedToken){
      const { row } = await feedStore.feed(supabase, userId)
      setFeedToken(row?.token || null)
    }
    setShowSubscribe(true)
  }
  useEffect(()=>{ if(!showMenu)return; positionMenu(); const h=(ev:MouseEvent)=>{ const t=ev.target as Node; if((menuRef.current?.contains(t))||(menuPopRef.current?.contains(t)))return; setShowMenu(false) }; const rp=()=>positionMenu(); document.addEventListener('mousedown',h); window.addEventListener('scroll',rp,true); window.addEventListener('resize',rp); return ()=>{document.removeEventListener('mousedown',h); window.removeEventListener('scroll',rp,true); window.removeEventListener('resize',rp)} },[showMenu])

  // Η ΤΟΠΙΚΗ ΕΙΔΟΠΟΙΗΣΗ ~10' ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΡΑΝΤΕΒΟΥ ΔΕΝ ΖΕΙ ΠΙΑ ΕΔΩ (10/11/2026).
  // Μέσα στο ημερολόγιο χτυπούσε μόνο με ανοιχτή αυτή την καρτέλα, μόνο για το
  // επιλεγμένο ακίνητο και ποτέ για εμφάνιση σειράς. Τώρα τη στήνει η σελίδα του
  // πίνακα για όλα τα ακίνητα (useAppointmentReminders).
  useEffect(()=>{
    load()
    // Ζωντανό: κάθε αλλαγή στα γεγονότα (π.χ. συμφωνία πληρωμής, sync υποχρεώσεων
    // από άλλα tabs) ενημερώνει αμέσως το ημερολόγιο, χωρίς refresh.
    const ch=supabase.channel(`calendar_${propertyId}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'calendar_events',filter:`property_id=eq.${propertyId}`},()=>silentReload())
      .subscribe()
    return ()=>{ supabase.removeChannel(ch) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[propertyId])

  // Κάθε γεγονός περνά από ΜΙΑ κανονικοποίηση κατηγορίας: άλλες καρτέλες γράφουν
  // τιμές που το ημερολόγιο δεν γνώριζε ('rent_due', 'insurance_renewal', …) και
  // έσπαγαν την απόδοση. Μεταφράζονται εδώ, μία φορά, για όλες τις χρήσεις.
  // ΟΤΑΝ ΞΕΡΟΥΜΕ ΟΤΙ ΕΙΝΑΙ ΦΟΡΟΛΟΓΙΚΗ ΠΡΟΘΕΣΜΙΑ, ΤΟ ΛΕΜΕ. Παλιές εγγραφές
  // συγχρονισμού έχουν αποθηκευμένη κατηγορία «contract», οπότε το «Ε9, δήλωση
  // μεταβολών ακινήτων» και ο ΕΝΦΙΑ εμφανίζονταν ως «Συμβόλαιο» — ενώ η ίδια
  // κάρτα από δίπλα έδειχνε στοιχεία ΑΑΔΕ. Η πηγή του γεγονότος τα αναγνωρίζει
  // με βεβαιότητα (γι' αυτό εμφανίζονται τα στοιχεία), άρα η κατηγορία
  // διορθώνεται στην ανάγνωση και για τα παλιά δεδομένα, μία φορά, εδώ.
  const normalize=(rows:CalEvent[]|null)=>(rows||[]).map(e=>({
    ...e,
    category: taxKindOfEventSource(e.source) ? TAX_EVENT_CATEGORY : canonicalCategory(e.category),
  }))
  // ═══ ΜΙΑ ΠΗΓΗ ΠΡΟΘΕΣΜΙΩΝ (κύμα 1) ═══════════════════════════════════════
  // Το Ημερολόγιο διάβαζε ΜΟΝΟ τα αποθηκευμένα γεγονότα. Ο,τι δεν είχε
  // γράψει ο συγχρονισμός ή ένα από τα έξι κουμπιά «τράβα» δεν υπήρχε εδώ,
  // ενώ η Επισκόπηση το έδειχνε: η 9η δόση ΕΝΦΙΑ στην ατζέντα, κενό κελί
  // στις 30 Νοεμβρίου. Τώρα οι προθεσμίες που βγαίνουν από δεδομένα (φόροι,
  // ενοίκιο, δόσεις, απλήρωτοι λογαριασμοί) παράγονται από την ίδια μηχανή με
  // την ατζέντα (lib/home/agenda.ts, `derivedDeadlines`) και ενώνονται με τα
  // αποθηκευμένα ανά κλειδί `source`. Μένουν μόνο για ανάγνωση ώσπου να τα
  // αλλάξει κάποιος· τότε γράφονται.
  const toCal=(d:DerivedEvent):CalEvent=>{
    const id=`derived:${d.source}@${d.event_date}`
    return {
      id, property_id:propertyId, user_id:userId, title:d.title,
      category:taxKindOfEventSource(d.source) ? TAX_EVENT_CATEGORY : canonicalCategory(String(d.category)),
      event_date:d.event_date, amount:d.amount??null, priority:d.priority??'medium', status:d.status??'pending',
      recurring:!!d.recurring, recurring_interval:d.recurring_interval??null, recurrence_until:d.recurrence_until??null,
      recurrence_exdates:d.recurrence_exdates??null, notes:d.notes??null, source:d.source, created_at:'', _derived:true, _origin:d,
    }
  }
  async function readAll():Promise<CalEvent[]> {
    const stored=normalize(await calendar.all(supabase,propertyId) as CalEvent[])
    let derived:DerivedEvent[]=[]
    try{
      // Ο ΙΔΙΟΚΤΗΤΗΣ, ΟΧΙ ΟΠΟΙΟΣ ΒΛΕΠΕΙ: οι φορολογικές γραμμές και τα σύνολα ΕΝΦΙΑ
      // είναι του ιδιοκτήτη του ακινήτου, όπως στον συγχρονισμό (lib/calendar/taxSync).
      const owner=await properties.one<{ user_id: string }>(supabase,propertyId,'user_id')
      const [tax,tenants,bills,loans,maint,rents]=await Promise.all([
        readTaxInputs(supabase,owner?.user_id||userId,propertyId),
        tenantStore.currentAll<{ id: string; full_name: string | null; monthly_rent: number | null; rent_due_day: number | null; lease_end: string | null }>(supabase,propertyId,'id,full_name,monthly_rent,rent_due_day,lease_end',userId),
        billStore.ofProperty<{ id: string; name: string | null; type: string | null; category: string | null; amount: number | null; paid: boolean | null; due_date: string | null }>(supabase,propertyId,'id,name,type,category,amount,paid,due_date',userId),
        loanStore.ofProperty(supabase,propertyId,userId,{activeOnly:true}),
        supabase.from('maintenance_tasks').select('id,title,due_date,completed').eq('property_id',propertyId),
        rentStore.ofProperty<{ id: string; tenant_id: string | null; amount: number | null; due_date: string | null; paid: boolean | null; period_month: number | null; period_year: number | null }>(supabase,propertyId,'id,tenant_id,amount,due_date,paid,period_month,period_year',userId,{paid:false}),
      ])
      // Χωρίς τα δεδομένα του εκκαθαριστικού δεν ξέρουμε πόσες δόσεις ΕΝΦΙΑ ισχύουν:
      // καμία φορολογική προθεσμία δεν μαντεύεται (ίδιος κανόνας με τον συγχρονισμό).
      const all=derivedDeadlines({
        today:athensToday(), profile:tax.profile,
        tax:{ stored:stored.filter(e=>(e.source||'').startsWith('tax:')), enfiaInstalments:tax.enfiaInstalments, enfiaTotals:tax.enfiaTotals, incomeTaxNil:tax.incomeTaxNil },
        tenants:tenants||[], bills:bills||[], rentPeriods:rents||[],
        maintenance:((maint.data||[]) as { id: string; title: string | null; due_date: string | null; completed: boolean | null }[]),
        loans:loans.map(l=>({ bank:cleanBank(l.bank), start_date:l.start_date, years:l.years, monthly:roundHalfUp(loanInstalment(l),2) })),
      })
      derived=tax.error ? all.filter(d=>d.tag!=='aade') : all
    }catch{ /* Χωρίς τα παράγωγα μένει ό,τι είναι αποθηκευμένο, όπως πριν. */ }
    setLastRead(new Date().toLocaleTimeString('el-GR',{hour:'2-digit',minute:'2-digit'}))
    return mergeDerived(stored,derived).map(e=>('_derived' in e ? toCal(e as DerivedEvent) : e as CalEvent))
  }
  async function load() {
    setLoading(true)
    setEvents(await readAll()); setLoading(false)
    loadStays()
  }
  // Επαναφόρτωση χωρίς spinner (για live ενημερώσεις)
  async function silentReload() {
    setEvents(await readAll())
  }
  // ═══ ΤΟ ΠΑΡΑΓΩΓΟ ΓΙΝΕΤΑΙ ΑΠΟΘΗΚΕΥΜΕΝΟ ΜΙΑ ΦΟΡΑ (αξιολόγηση PR 747) ═══════════
  // Ενα κλείδωμα ανά γεγονός (διπλό πάτημα δεν γράφει δύο γραμμές) και έλεγχος
  // στη βάση πριν από το γράψιμο: αν η γραμμή γράφτηκε ήδη (άλλη καρτέλα, ο
  // συγχρονισμός), ενημερώνεται εκείνη. Οι φορολογικές παίρνουν το αποτύπωμα
  // του συγχρονισμού (lib/calendar/derivedWrite), ώστε να μη γυρίσει πίσω η αλλαγή.
  async function persistRows(key:string, drafts:calendar.EventDraft[]):Promise<boolean> {
    const lock=`${propertyId}|${key}`
    if(PERSISTING.has(lock)) return false
    PERSISTING.add(lock)
    try{
      const [first,...rest]=drafts
      const src=first.source||''
      // Οι σειρές με ένα κλειδί για πολλές ημέρες (δόσεις δανείου) κρίνονται από
      // πηγή ΚΑΙ ημέρα: μια δόση που γράφτηκε πριν ξαναδιαβαστεί η οθόνη δεν
      // ξαναγράφεται με δεύτερο πάτημα (επαναξιολόγηση PR 747).
      const series=src.startsWith('loan_schedule:')||src==='bills'
      const had=series
        ? {id:(await calendar.ids(supabase,propertyId,{source:src,eventDate:first.event_date}))[0]}
        : await calendar.bySource(supabase,propertyId,src,'id')
      if(had?.id){
        if(!await saved(MSG.notSaved, calendar.update(supabase,had.id,first), onFail('status'))) return false
        if(!rest.length) return true
        return saved(MSG.notSaved, calendar.insert(supabase,rest.map(d=>calendar.row({propertyId,userId},src,d))), onFail('status'))
      }
      return saved(MSG.notSaved, calendar.insert(supabase,drafts.map(d=>calendar.row({propertyId,userId},d.source||src,d))), onFail('status'))
    }finally{ PERSISTING.delete(lock) }
  }
  const derivedOf=(e:CalEvent):DerivedEvent|undefined=>(e._virtual&&e._seriesId ? events.find(x=>x.id===e._seriesId) : e)?._origin as DerivedEvent|undefined
  async function persistDerived(e:CalEvent, patch:Partial<calendar.EventDraft>):Promise<boolean> {
    const d=derivedOf(e); if(!d) return false
    return persistRows(e._seriesId||e.id,[derivedRow(d,patch)])
  }
  // Κρατήσεις βραχυχρόνιας (client_stays) → μπάρες διαμονής στην προβολή Μήνα.
  async function loadStays() {
    const data=await stayStore.withClientName<StayBarRow>(supabase,propertyId,'id,check_in,check_out,total,channel',userId)
    // ΤΟ check_in ΤΩΝ ΚΡΑΤΗΣΕΩΝ ΔΕΧΕΤΑΙ NULL. Το `(s:any)` το έκρυβε: η κράτηση χωρίς
    // άφιξη έμπαινε ολόκληρη στο `toStaySpan`, όπου το `regex.test(null)` δοκίμαζε τη
    // λέξη "null" και γύριζε null — σωστό αποτέλεσμα, αλλά κατά τύχη. Ο συγχρονισμός
    // κρατήσεων παραπάνω κόβει ήδη ρητά τις ίδιες γραμμές· εδώ γίνεται το ίδιο.
    const rows:StayBarRow[]=data??[]
    const spans=rows
      .filter((s):s is StayBarRow&{check_in:string}=>!!s.check_in)
      .map(s=>toStaySpan({id:s.id,check_in:s.check_in,check_out:s.check_out,total:s.total,channel:s.channel,guest_name:joinedFullName(s.clients)}))
      .filter((s):s is StaySpan=>s!==null)
    setStays(spans)
  }

  const filtered=useMemo(()=>events.filter(e=>{
    // Οι κρατήσεις εμφανίζονται ΜΟΝΟ ως ενιαία μπάρα διαμονής (από τα ζωντανά
    // client_stays) — κρύβουμε παντού τα booking:* events ώστε να μη διπλοφαίνονται
    // σε λίστες/ατζέντα/ημέρα/αναζήτηση. (Παραμένουν στη βάση για feed/υπενθυμίσεις.)
    if((e.source||'').startsWith('booking:'))return false
    // Ακυρωμένη προθεσμία που βγαίνει από τα δεδομένα: ο χρήστης τη διέγραψε, δεν φαίνεται.
    if(e.status==='cancelled'&&sourceTag(e.source))return false
    if(filterCat!=='all'&&e.category!==filterCat)return false
    if(filterStatus!=='all'&&e.status!==filterStatus)return false
    if(dateFrom&&e.event_date<dateFrom)return false
    if(dateTo&&e.event_date>dateTo)return false
    return true
  }),[events,filterCat,filterStatus,dateFrom,dateTo])

  const overdue=filtered.filter(isOverdue)
  // Η υπενθύμιση ΠΕΑ που πέρασε δεν είναι ληξιπρόθεσμη, αλλά δεν χάνεται κιόλας:
  // το «Έληξε» είναι πληροφορία για την επόμενη μίσθωση (lib/calendar/pastState.ts).
  const pastNotices=filtered.filter(isPastNotice)
  const thisWeek=filtered.filter(isThisWeek)
  const thisMonth=filtered.filter(isThisMonth)
  const expiring=filtered.filter(isExpiring)
  const calAlert=C ? C.alert(overdue.length, expiring.length) : alertLine(overdue.length, expiring.length)
  const later=filtered.filter(e=>{const d=daysUntil(e.event_date);return e.status==='pending'&&d>29})
  const done=filtered.filter(e=>e.status==='paid'||e.status==='cancelled')
  // Το εύρος της προβολής: ο μήνας, με επέκταση των επαναλαμβανόμενων ώστε να
  // φαίνονται σε ΟΛΕΣ τις εμφανίσεις τους.
  const monthEvents = useMemo(()=>{
    const p2=(n:number)=>String(n).padStart(2,'0')
    const _y=currentDate.getFullYear(), _mo=currentDate.getMonth()
    const monthStart=`${_y}-${p2(_mo+1)}-01`, monthEnd=`${_y}-${p2(_mo+1)}-${p2(new Date(_y,_mo+1,0).getDate())}`
    return expandRecurring(filtered, monthStart, monthEnd)
  },[filtered,currentDate])
  // Ζωντανός έλεγχος σύγκρουσης ώρας για τη φόρμα («έχεις ήδη κάτι τότε»).
  const formConflicts=useMemo(()=> (showModal&&form.event_time&&form.event_date)
    ? findConflicts({id:editingEvent?.id,date:form.event_date,time:form.event_time,durationMinutes:form.duration?parseInt(form.duration):60,status:form.status}, events.map(e=>({id:e.id,date:e.event_date,time:e.event_time,durationMinutes:e.duration_minutes,status:e.status}))).length
    : 0, [showModal,form.event_time,form.event_date,form.duration,form.status,editingEvent,events])

  // Το κλικ σε μέρα/ώρα ΜΟΝΟ επιλέγει (δεν ανοίγει φόρμα). Η φόρμα ανοίγει με «Νέο»,
  // προσυμπληρωμένη με την επιλεγμένη μέρα και (αν υπάρχει) την επιλεγμένη ώρα.
  function openNew(date?:string){setEditingEvent(null);setForm({...EMPTY_FORM,event_date:date||selectedDate||todayStr()});setShowModal(true)}
  function openEdit(ev:CalEvent){
    // Εικονική εμφάνιση επαναλαμβανόμενου → φόρτωσε τη ΣΕΙΡΑ (base) αλλά κράτα ποια μέρα άνοιξε.
    const e=ev._virtual&&ev._seriesId?(events.find(x=>x.id===ev._seriesId)||ev):ev
    setEditingEvent(e); setEditOccDate(ev.event_date)
    const endMode:FormState['recurrence_end_mode']=e.recurrence_until?'until':e.recurrence_count?'count':'none'
    setForm({title:e.title,category:e.category,event_date:e.event_date,event_time:e.event_time||'',duration:e.duration_minutes?String(e.duration_minutes):'',amount:e.amount?.toString()||'',priority:e.priority,status:e.status,recurring:e.recurring,recurring_interval:e.recurring_interval||'monthly',recurrence_end_mode:endMode,recurrence_until:e.recurrence_until||'',recurrence_count:e.recurrence_count?String(e.recurrence_count):'',notes:e.notes||'',attachment_url:e.attachment_url||'',phone:e.contact_phone||'',email:e.contact_email||'',add_expense:false});setShowModal(true)
  }
  function buildPayload():calendar.EventRow{
    return calendar.row({propertyId,userId},'manual',{title:form.title,category:form.category,event_date:form.event_date,event_time:form.event_time||null,duration_minutes:form.duration?parseInt(form.duration):null,amount:form.amount?parseFloat(form.amount):null,priority:form.priority,status:form.status,recurring:form.recurring,recurring_interval:form.recurring?form.recurring_interval:null,recurrence_until:form.recurring&&form.recurrence_end_mode==='until'&&form.recurrence_until?form.recurrence_until:null,recurrence_count:form.recurring&&form.recurrence_end_mode==='count'&&form.recurrence_count?parseInt(form.recurrence_count):null,notes:form.notes||null,attachment_url:form.attachment_url||null,contact_phone:form.phone||null,contact_email:form.email||null})
  }
  // Κύκλωμα: το κόστος ενός γεγονότος μπορεί να γίνει και εκκρεμής δαπάνη (προϋπολογισμός/δαπάνες).
  async function maybeCreateExpense(){
    const amt=parseFloat(form.amount)
    if(!form.add_expense||!(amt>0))return
    const catMap:Record<string,string>={maintenance:'Συντήρηση & Επισκευές',bills:'Λογαριασμοί',contract:'Ασφάλιση και Νομικά',financial:'Λοιπά έξοδα',tenant:'Λοιπά έξοδα',reminder:'Λοιπά έξοδα'}
    // ΤΟ `try{}catch{}` ΕΔΩ ΗΤΑΝ ΔΙΠΛΑ ΑΟΡΑΤΟ: ο Supabase δεν πετά, οπότε δεν
    // έπιανε τίποτα· και το κενό `catch` θα κατάπινε ό,τι έπιανε. Ο χρήστης
    // τσέκαρε ρητά «καταχώρησέ το και στις Δαπάνες» και δεν μάθαινε ποτέ αν έγινε.
    // Η ΟΜΑΔΑ ΠΑΡΑΓΟΤΑΝ ΑΠΟ ΤΗΝ ΚΑΤΗΓΟΡΙΑ ΤΟΥ ΓΕΓΟΝΟΤΟΣ, ΟΧΙ ΤΗΣ ΔΑΠΑΝΗΣ και
    // η τιμή 'general' δεν υπάρχει καν στην ταξινομία: ασφάλιστρο καταχωρημένο
    // από εδώ έπαυε να εκπίπτει. Την παράγει πλέον το στρώμα, από την κατηγορία.
    await saved('Η δαπάνη δεν καταχωρήθηκε στις δαπάνες',
      expenses.insert(supabase,[expenses.row({propertyId,userId},{amount:amt,description:form.title,date:form.event_date,category:catMap[form.category]||'Λοιπά έξοδα',paid:form.status==='paid'})]), onFail('expense'))
  }
  // Μετακίνηση με σύρσιμο (drag): αλλάζει ημερομηνία (και ώρα σε προβολή ωρών). Οι
  // εικονικές εμφανίσεις σειράς ΔΕΝ σύρονται (θα άλλαζαν όλη τη σειρά αμφίσημα).
  async function moveEvent(id:string, newDate:string, newTime?:string|null){
    if(id.includes('__'))return
    const dv=events.find(e=>e.id===id)
    if(dv?._derived){ if(await persistDerived(dv,{event_date:newDate,...(newTime!==undefined?{event_time:newTime}:{})})) await load(); return }
    const patch:{event_date:string;event_time?:string|null}={event_date:newDate}
    if(newTime!==undefined)patch.event_time=newTime
    setEvents(prev=>prev.map(e=>e.id===id?{...e,...patch}:e))
    // Αισιόδοξη μετακίνηση: η κάρτα πηγαίνει στη νέα ημέρα αμέσως. Αν η αποθήκευση
    // αποτύχει, ΠΡΕΠΕΙ να γυρίσει πίσω — αλλιώς ο χρήστης βλέπει το γεγονός στη
    // νέα θέση, κλείνει και το βρίσκει στην παλιά χωρίς να έχει καταλάβει γιατί.
    if(!await saved('Η μετακίνηση δεν αποθηκεύτηκε', calendar.update(supabase,id,patch), onFail('moved'))) await load()
  }
  async function saveEvent(){
    // ΕΝΑ ΓΕΓΟΝΟΣ ΑΝΑ ΠΑΤΗΜΑ, ΑΠΟ ΟΠΟΥ ΚΙ ΑΝ ΕΡΘΕΙ. Το κλείδωμα ζούσε μόνο στο
    // `disabled` του κουμπιού, οπότε η συντόμευση πληκτρολογίου το παρέκαμπτε.
    if(saving)return
    if(!form.title||!form.event_date)return
    // Επεξεργασία υπάρχουσας ΣΕΙΡΑΣ → ρώτα εμβέλεια (μόνο αυτό / επόμενα / όλα).
    if(editingEvent&&editingEvent.recurring&&!editingEvent._derived){ setScopePrompt(true); return }
    setSaving(true)
    // Το παράγωγο γράφεται με το ΔΙΚΟ ΤΟΥ κλειδί, ώστε από εδώ και πέρα να νικά
    // στη συγχώνευση και να μην ξαναεμφανιστεί δεύτερο.
    const payload=buildPayload()
    if(editingEvent?._derived){
      const { property_id:_p, user_id:_u, source:_s, ...fields }=payload
      const ok=await persistDerived(editingEvent,fields as Partial<calendar.EventDraft>)
      if(!ok){ setSaving(false); return }
      await load(); setShowModal(false); setSaving(false); return
    }
    // Το παράθυρο ΔΕΝ κλείνει αν δεν αποθηκεύτηκε. Πριν, το σφάλμα του Supabase
    // αγνοούνταν (δεν πετάει, επιστρέφει { error }) και το modal έκλεινε σαν να
    // πέτυχε — ο χρήστης έχανε τίτλο, ημερομηνία, ώρα, ποσό, επανάληψη και
    // σημειώσεις, χωρίς να του πει κανείς τίποτα.
    const { error } = editingEvent
      ? await calendar.update(supabase,editingEvent.id,calendar.editPatch(payload))
      : await calendar.insert(supabase,[payload])
    if(error){ notifyError(C ? C.notSaved : MSG.notSavedRetry); setSaving(false); return }
    if(!editingEvent) await maybeCreateExpense()
    await load(); setShowModal(false); setSaving(false)
  }
  // Εφαρμογή εμβέλειας επεξεργασίας σε επαναλαμβανόμενο.
  async function applyEditScope(scope:'this'|'following'|'all'){
    if(!editingEvent)return; setSaving(true)
    const base=editingEvent; const occ=editOccDate||base.event_date; const payload=buildPayload()
    // ΤΟ ΠΑΡΑΘΥΡΟ ΜΕΝΕΙ ΑΝΟΙΧΤΟ ΟΤΑΝ ΔΕΝ ΓΡΑΦΤΗΚΕ ΤΙΠΟΤΑ, όπως στο saveEvent.
    // Εκλεινε πάντα και ο χρήστης έχανε ό,τι διόρθωσε. `wrote` γίνεται true
    // μόλις περάσει το πρώτο βήμα: από εκεί και πέρα η βάση άλλαξε και μια
    // δεύτερη προσπάθεια θα έγραφε διπλό, οπότε κλείνει και ξαναφορτώνει.
    let wrote=false
    try{
      if(scope==='all'){
        wrote=await saved('Η σειρά δεν ενημερώθηκε', calendar.update(supabase,base.id,calendar.editPatch(payload)), onFail('series'))
      }else if(scope==='this'){
        // Απόσπαση μόνο αυτής: νέο μεμονωμένο με τις αλλαγές + εξαίρεση της ημέρας από τη σειρά.
        // Η ΣΕΙΡΑ ΤΩΝ ΔΥΟ ΕΧΕΙ ΣΗΜΑΣΙΑ: αν μπει η εξαίρεση χωρίς να έχει
        // δημιουργηθεί το μεμονωμένο, η εμφάνιση εξαφανίζεται εντελώς.
        wrote=await saved('Η εξαίρεση της ημέρας δεν αποθηκεύτηκε', calendar.insert(supabase,[{...payload,event_date:occ,recurring:false,recurring_interval:null,recurrence_until:null,recurrence_count:null}]), onFail('exception'))
        if(wrote){
          const ex=Array.from(new Set([...(base.recurrence_exdates||[]),occ]))
          await saved('Η ημέρα δεν αφαιρέθηκε από τη σειρά', calendar.update(supabase,base.id,{recurrence_exdates:ex}), onFail('dayRemoved'))
        }
      }else{
        // Αυτό και τα επόμενα: κόψε τη σειρά την προηγούμενη μέρα + νέα σειρά από την occ.
        wrote=await saved('Η σειρά δεν κόπηκε στη σωστή ημερομηνία', calendar.update(supabase,base.id,{recurrence_until:addDaysStr(occ,-1),recurrence_count:null}), onFail('cutDate'))
        if(wrote){
          await saved('Η νέα σειρά δεν δημιουργήθηκε', calendar.insert(supabase,[{...payload,event_date:occ,recurrence_exdates:((base.recurrence_exdates||[]) as string[]).filter(d=>d>=occ)}]), onFail('newSeries'))
        }
      }
    }catch{ notifyError(C ? C.notSaved : MSG.notSavedRetry) }
    setScopePrompt(false); setSaving(false)
    if(!wrote) return
    await load(); setShowModal(false); setEditOccDate(null)
  }

  async function toggleStatus(e:CalEvent){
    const d=derivedOf(e)
    if(d){
      const ns:EventStatus=e.status==='paid'?'pending':'paid'
      // ΛΟΓΑΡΙΑΣΜΟΣ: Η ΠΛΗΡΩΜΗ ΓΡΑΦΕΤΑΙ ΣΤΟΝ ΛΟΓΑΡΙΑΣΜΟ (αξιολόγηση PR 747). Αλλιώς
      // το ημερολόγιο θα έλεγε «πληρώθηκε» και οι Δαπάνες «απλήρωτος».
      if(d.source.startsWith('bill:')){
        const id=d.source.slice(5)
        if(!await saved(MSG.statusNotSaved, billStore.update(supabase,id,ns==='paid'?billStore.paidFields():{paid:false,paid_at:null}), onFail('status'))) return
      }else if(d.recurring){
        // ΜΙΑ ΗΜΕΡΑ ΤΗΣ ΣΕΙΡΑΣ: η σειρά γράφεται ολόκληρη με την ημέρα εξαιρεμένη
        // και η ημέρα χωριστά (lib/home/agenda.ts, `completionRows`). Ποτέ η
        // ημέρα μόνη με το κλειδί της σειράς: θα έσβηνε τους επόμενους μήνες.
        if(!await persistRows(d.source,completionRows(d,e.event_date,ns))) return
      }else if(!await persistDerived(e,{status:ns})) return
      if(ns==='paid') void track(supabase, PRODUCT_EVENTS.paid_marked, paidProps('app'))
      await load(); return
    }
    // Ολοκλήρωση εικονικής εμφάνισης → απόσπασέ την ως «πληρωμένη» + εξαίρεσέ την από τη σειρά.
    if(e._virtual&&e._seriesId){
      const base=events.find(x=>x.id===e._seriesId); if(!base)return
      if(!await saved('Η ολοκλήρωση δεν αποθηκεύτηκε', calendar.insert(supabase,[calendar.row({propertyId:base.property_id,userId:base.user_id},base.source||'manual',{title:base.title,category:base.category,event_date:e.event_date,event_time:base.event_time||null,duration_minutes:base.duration_minutes||null,amount:base.amount??null,priority:base.priority,status:'paid',notes:base.notes||null,attachment_url:base.attachment_url||null})]), onFail('completion'))) return
      const ex=Array.from(new Set([...(base.recurrence_exdates||[]),e.event_date]))
      await saved('Η ημέρα δεν αφαιρέθηκε από τη σειρά', calendar.update(supabase,base.id,{recurrence_exdates:ex}), onFail('dayRemoved'))
      void track(supabase, PRODUCT_EVENTS.paid_marked, paidProps('app'))
      await load(); return
    }
    const ns:EventStatus=e.status==='paid'?'pending':'paid'
    if(!await saved(MSG.statusNotSaved, calendar.update(supabase,e.id,{status:ns}), onFail('status'))) return
    if(ns==='paid') void track(supabase, PRODUCT_EVENTS.paid_marked, paidProps('app'))
    // ΕΦΑΠΑΞ ΕΞΟΦΛΗΣΗ ΤΟΥ ΦΟΡΟΥ ΕΙΣΟΔΗΜΑΤΟΣ: ρωτά, δεν υποθέτει. Οι δόσεις των
    // άλλων ακινήτων του ίδιου φορολογούμενου κλείνουν από τον συγχρονισμό.
    const rest=ns==='paid'?incomeInstalmentsAfter(events,e):[]
    if(rest.length&&await confirmDialog(C ? {title:C.allPaid[0],message:C.allPaid[1](rest.length),confirmLabel:C.allPaid[2],cancelLabel:C.allPaid[3]} : {title:'Εξοφλήθηκε όλος ο φόρος;',message:`Αν πλήρωσες εφάπαξ, κλείνουν και οι υπόλοιπες δόσεις της ίδιας δήλωσης (${rest.length}). Αν πληρώνεις σε δόσεις, άφησέ τες ανοιχτές.`,confirmLabel:'Κλείσιμο υπόλοιπων',cancelLabel:'Πληρώνω σε δόσεις'})
      &&await saved('Οι υπόλοιπες δόσεις δεν έκλεισαν', calendar.updateMany(supabase,rest.map(r=>r.id),{status:'paid'}), onFail('restClosed'))){
      const ids=new Set(rest.map(r=>r.id))
      setEvents(prev=>prev.map(ev=>ids.has(ev.id)?{...ev,status:'paid' as EventStatus}:ev))
    }
    // ΑΝΑΙΡΕΣΗ ΤΟΥ «ΠΛΗΡΩΣΑ» ΑΠΟ ΤΗΝ ΕΦΑΡΜΟΓΗ: αν η πληρωμή είχε γραφτεί και ως
    // δαπάνη από την υπενθύμιση (lib/reminders/payLink.ts), ρωτά πριν τη σβήσει.
    if(ns==='pending'&&await expenses.hasDedup(supabase,userId,payDedupHash(e.id))
      &&await confirmDialog({title:C ? C.delExpense[0] : 'Να σβηστεί και η δαπάνη;',message:C ? C.delExpense[1] : 'Η πληρωμή είχε καταχωρηθεί και στις δαπάνες του ακινήτου από την υπενθύμιση.',tone:'negative',confirmLabel:C ? C.delExpense[2] : 'Σβήσιμο δαπάνης'})){
      await saved('Η δαπάνη δεν σβήστηκε', expenses.removeByDedup(supabase,userId,payDedupHash(e.id)), onFail('expenseRemoved'))
    }
    setEvents(prev=>prev.map(ev=>ev.id===e.id?{...ev,status:ns}:ev))
  }
  // Έγινε async επειδή ο διάλογος επιβεβαίωσης δεν παγώνει πια τη σελίδα όπως το
  // native confirm. Διπλό κλικ στην ίδια κάρτα ΔΕΝ διπλοδιαγράφει: ο δίαυλος
  // κρατά έναν μόνο διάλογο ανοιχτό και απαντά «όχι» σε κάθε δεύτερη ερώτηση.
  // Οι δύο έλεγχοι επανάληψης μένουν ΠΑΝΩ από το await, ώστε το επαναλαμβανόμενο
  // γεγονός να ανοίγει το δικό του παράθυρο εμβέλειας χωρίς καμία αναμονή.
  async function deleteEvent(id:string){
    // Η ΣΕΙΡΑ ΠΡΩΤΑ (αξιολόγηση PR 747): η εικονική εμφάνιση παράγωγης σειράς
    // έχει id «derived:…__ημέρα» και πήγαινε στο σβήσιμο της βάσης.
    const seriesId=id.includes('__')?id.slice(0,id.indexOf('__')):id
    const der=events.find(e=>e.id===seriesId)
    if(der?._derived){
      if(der.recurring){ setDeleteScope({seriesId,occ:id.includes('__')?id.slice(id.indexOf('__')+2):der.event_date}); return }
      // Το παράγωγο δεν σβήνεται, θα ξαναγεννιόταν από τα δεδομένα: γράφεται ακυρωμένο και φεύγει από την όψη.
      if(!(await confirmDialog(C ? C.delOne : MSG.deleteAsk,{tone:'negative',confirmLabel:C ? C.del : 'Διαγραφή'})))return
      if(await persistDerived(der,{status:'cancelled'})) await load()
      return
    }
    if(id.includes('__')){ const i=id.indexOf('__'); setDeleteScope({seriesId:id.slice(0,i),occ:id.slice(i+2)}); return }
    const ev=events.find(e=>e.id===id)
    if(ev?.recurring){ setDeleteScope({seriesId:id,occ:ev.event_date}); return }
    if(!(await confirmDialog(C ? C.delOne : MSG.deleteAsk,{tone:'negative',confirmLabel:C ? C.del : 'Διαγραφή'})))return
    // Ήταν `.then(()=>{})`: η διαγραφή ξεκινούσε και κανείς δεν περίμενε ούτε
    // κοιτούσε το αποτέλεσμα, ενώ η γραμμή έφευγε ήδη από την οθόνη.
    if(!await saved('Το γεγονός δεν διαγράφηκε', calendar.remove(supabase,id), onFail('deleted'))) return
    setEvents(prev=>prev.filter(e=>e.id!==id))
  }
  async function applyDeleteScope(scope:'this'|'following'|'all'){
    if(!deleteScope)return; const {seriesId,occ}=deleteScope
    const base=events.find(e=>e.id===seriesId); if(!base){setDeleteScope(null);return}
    const d=derivedOf(base)
    if(d){
      // Παράγωγη σειρά: γράφεται ολόκληρη, με την ημέρα εξαιρεμένη, κομμένη ή ακυρωμένη.
      const patch:Partial<calendar.EventDraft>=scope==='this' ? {recurrence_exdates:[...(d.recurrence_exdates??[]),occ]}
        : scope==='following' ? {recurrence_until:addDaysStr(occ,-1)} : {status:'cancelled'}
      if(scope==='all'&&!(await confirmDialog(C ? C.delOne : MSG.deleteAsk,{tone:'negative',confirmLabel:C ? C.del : 'Διαγραφή'}))){ setDeleteScope(null); return }
      await persistRows(d.source,[derivedRow(d,patch)])
      await load(); setDeleteScope(null); return
    }
    if(scope==='all'){await saved('Η σειρά δεν διαγράφηκε', calendar.remove(supabase,seriesId), onFail('seriesDeleted'))}
    else if(scope==='this'){const ex=Array.from(new Set([...(base.recurrence_exdates||[]),occ]));await saved('Η ημέρα δεν αφαιρέθηκε από τη σειρά', calendar.update(supabase,seriesId,{recurrence_exdates:ex}), onFail('dayRemoved'))}
    else{await saved('Η σειρά δεν κόπηκε', calendar.update(supabase,seriesId,{recurrence_until:addDaysStr(occ,-1),recurrence_count:null}), onFail('cut'))}
    await load(); setDeleteScope(null)
  }

  function toggleSelect(id:string){setSelectedIds(prev=>{return toggleIn(prev, id)})}
  async function bulkMarkPaid(){
    if(!selectedIds.size)return
    const picked=events.filter(e=>selectedIds.has(e.id))
    let failed=0
    for(const d of picked.filter(e=>e._derived)) if(!await persistDerived(d,{status:'paid'})) failed++
    const ids=picked.filter(e=>!e._derived).map(e=>e.id)
    if(failed) notifyError(C ? C.notSaved : MSG.notSavedRetry)
    if(ids.length&&await saved('Τα γεγονότα δεν σημειώθηκαν ως πληρωμένα', calendar.updateMany(supabase,ids,{status:'paid'}), onFail('bulkPaid')))
      void track(supabase, PRODUCT_EVENTS.paid_marked, paidProps('app'))
    await load(); setSelectedIds(new Set()); setBulkMode(false)
  }
  async function bulkDelete(){
    // Ρητό στιγμιότυπο ΠΡΙΝ την ερώτηση: ο διάλογος δεν παγώνει πια τη σελίδα, άρα η
    // επιλογή μπορεί να αλλάξει όσο περιμένουμε απάντηση. Το πλήθος στο μήνυμα και
    // τα γεγονότα που σβήνουν προέρχονται πλέον από την ίδια, μία λίστα.
    const ids=[...selectedIds].filter(id=>!id.startsWith('derived:'))
    if(!ids.length||!(await confirmDialog(C ? C.delMany(ids.length) : ids.length===1?'Διαγραφή 1 γεγονότος;':`Διαγραφή ${ids.length} γεγονότων;`,{tone:'negative',confirmLabel:C ? C.del : 'Διαγραφή'})))return
    await saved('Τα γεγονότα δεν διαγράφηκαν', calendar.remove(supabase,ids), onFail('bulkDeleted'))
    await load(); setSelectedIds(new Set()); setBulkMode(false)
  }

  // Escaping κατά RFC 5545 + αναδίπλωση γραμμών στους 75 χαρακτήρες.
  function icsEsc(s:string){ return String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n') }
  function icsFold(line:string){ if(line.length<=75)return line; const out:string[]=[]; let s=line; while(s.length>75){ out.push(s.slice(0,75)); s=' '+s.slice(75) } out.push(s); return out.join('\r\n') }
  function exportICal(){
    const now=new Date(); const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PROPERWISE//Calendar 1.0//EL','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:PROPERWISE, Ημερολόγιο','X-WR-TIMEZONE:Europe/Athens']
    filtered.forEach(e=>{
      const d=e.event_date.replace(/-/g,''); const cat=CATEGORIES[e.category]
      const descParts=[e.notes||'', e.amount?`Ποσό: ${fe(e.amount)}`:''].filter(Boolean)
      lines.push('BEGIN:VEVENT',
        // ΤΟ ΕΠΙΘΕΜΑ ΤΟΥ UID ΕΙΝΑΙ ΑΝΑΓΝΩΡΙΣΤΙΚΟ, ΟΧΙ ΕΠΩΝΥΜΙΑ ΚΑΙ ΜΕΝΕΙ.
        // Το Google και το Apple ταυτίζουν τα γεγονότα του ημερολογίου με το
        // UID. Αν αλλάξει, κάθε ήδη κατεβασμένο γεγονός γίνεται ΞΕΝΟ: μένει ως
        // φάντασμα και δίπλα του εμφανίζεται διπλότυπο. Η μετονομασία δεν
        // επιτρέπεται να διπλασιάσει τις προθεσμίες κανενός.
        `UID:${e.id}@properwise`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${d}`,
        `DTEND;VALUE=DATE:${d}`,
        icsFold(`SUMMARY:${icsEsc((cat?`${cat.label}: `:'')+e.title)}`),
        descParts.length?icsFold(`DESCRIPTION:${icsEsc(descParts.join(', '))}`):'',
        `CATEGORIES:${icsEsc(cat?.label||'')}`,
        `STATUS:${e.status==='paid'?'CONFIRMED':'TENTATIVE'}`,
        `PRIORITY:${e.priority==='critical'||e.priority==='high'?1:e.priority==='medium'?5:9}`,
        'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY',icsFold(`DESCRIPTION:${icsEsc(e.title)}`),'END:VALARM',
        'END:VEVENT')
    })
    lines.push('END:VCALENDAR')
    downloadFile(lines.filter(Boolean).join('\r\n'), 'properwise.ics', 'text/calendar;charset=utf-8')
  }

  // ΕΚΤΥΠΩΣΗ ΕΠΕΡΧΟΜΕΝΩΝ. Ήταν χειρόγραφο έγγραφο δίπλα σε επτά που περνούν από
  // το `reportPdf.ts`: δική του επικεφαλίδα, δική του τυπογραφία, δικό του
  // γαλάζιο περίγραμμα, δικά του γκρι. Και μια γραμμή που δεν δούλευε καθόλου:
  //
  //     const col = d<0 ? '#c5221f' : d<=7 ? '#e37400' : '${INK_MUTED}'
  //
  // Το τρίτο σκέλος ήταν μέσα σε ΜΟΝΑ εισαγωγικά, δηλαδή η κυριολεκτική
  // συμβολοσειρά «${INK_MUTED}» και όχι η τιμή της: το CSS έβγαινε άκυρο και το
  // χρώμα έπεφτε σιωπηλά στο κληρονομημένο. Δηλαδή δύο από τις τρεις καταστάσεις
  // βάφονταν κόκκινη και πορτοκαλί και η τρίτη δεν βαφόταν καθόλου.
  //
  // ΚΑΙ Η ΣΤΗΛΗ ΕΧΕΙ ΑΦΕΤΗΡΙΑ, ΓΙΑΤΙ ΤΟ ΧΑΡΤΙ ΔΕΝ ΞΕΡΕΙ ΠΟΤΕ ΔΙΑΒΑΖΕΤΑΙ.
  // Ελεγε «Πότε» και από κάτω «σε 5 ημέρες»: σωστό τη στιγμή της εκτύπωσης,
  // λάθος από την επομένη, ενώ η διπλανή ημερομηνία μένει σωστή για πάντα. Η
  // κεφαλίδα του εγγράφου τυπώνει ήδη «Ημερομηνία έκδοσης»· η στήλη δείχνει
  // πλέον σε αυτήν και το νούμερο ξαναγίνεται αληθές όσο υπάρχει το χαρτί.
  //
  // Η ΕΠΕΙΓΟΥΣΑ ΚΑΤΑΣΤΑΣΗ ΔΕΝ ΛΕΓΕΤΑΙ ΜΕ ΧΡΩΜΑ. Η στήλη γράφει ήδη «3 ημέρες
  // πριν», «Σήμερα», «σε 5 ημέρες» — η πληροφορία είναι εκεί, σε λέξεις. Το
  // ληξιπρόθεσμο παίρνει βάρος, όχι κόκκινο: σε ασπρόμαυρη εκτύπωση το κόκκινο
  // γίνεται ούτως ή άλλως γκρι και σε έγχρωμη είναι σήμα που δεν έχει μάθει
  // κανείς. Καμία συντομογραφία: «ημ.» → «ημέρες».
  function printCalendar(){
    const up=[...filtered].filter(e=>e.status!=='paid').sort((a,b)=>a.event_date.localeCompare(b.event_date))
    const fmtD=(s:string)=>localDay(s).toLocaleDateString('el-GR',{weekday:'short',day:'2-digit',month:'long',year:'numeric'})
    const whenText=(d:number)=>dueTextStart(d)??''
    const rows=up.length?up.map(e=>{
      const cat=CATEGORIES[e.category]; const d=daysUntil(e.event_date)
      // Ληξιπρόθεσμο και σημερινό: έντονα. Τα υπόλοιπα: κανονικό βάρος.
      const weight=d<=0?700:400
      return `<tr>
      <td style="white-space:nowrap">${rEsc(fmtD(e.event_date))}</td>
      <td style="font-weight:600;color:${INK}">${rEsc(e.title)}${e.amount?` <span class="tnum" style="color:${INK_MUTED}">${rEsc(rEur(e.amount))}</span>`:''}</td>
      <td style="font-size:11px">${rEsc(cat?.label||'')}</td>
      <td class="n" style="font-weight:${weight};font-size:12px;white-space:nowrap">${rEsc(whenText(d))}</td></tr>`}).join('')
      :`<tr><td colspan="4" class="empty" style="text-align:center">Καμία εκκρεμότητα.</td></tr>`
    const html=reportHead('Ημερολόγιο ακινήτου')
      + `<body><div class="page">`
      + reportHeader(null, 'Επερχόμενα γεγονότα και προθεσμίες')
      + `
      <table style="margin-top:22px">
        <thead><tr><th>Ημερομηνία</th><th>Γεγονός</th><th>Κατηγορία</th><th class="n">Από την έκδοση</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${reportDisclaimer('Κατάσταση επερχόμενων γεγονότων και προθεσμιών, όπως καταγράφονται στο ημερολόγιο του ακινήτου.')}
      </div></body></html>`
    openReport(html)
  }

  const prevPeriod=()=>setCurrentDate(d=>new Date(d.getFullYear(),d.getMonth()-1,1))
  const nextPeriod=()=>setCurrentDate(d=>new Date(d.getFullYear(),d.getMonth()+1,1))
  const periodLabel=()=>C ? `${C.monthName(currentDate.getMonth())} ${currentDate.getFullYear()}` : `${MONTHS_NOM[currentDate.getMonth()]} ${currentDate.getFullYear()}`

  // Βάση κουμπιού σε ύφος Google

  // ═══ ΟΛΑ ΤΑ ΠΛΗΘΗ ΣΕ ΜΙΑ ΓΡΑΜΜΗ, ΠΑΝΩ ΑΠΟ ΤΟ ΠΛΕΓΜΑ (Feedback II, 29/11/2026) ═══
  // Η χρήστρια σχεδίασε βέλος: «Όλα εδώ». Οι «Εκκρεμότητες N» κάθονταν πάνω
  // δεξιά, το «N ληξιπρόθεσμα ›» κάτω από τον τίτλο και το «N γεγονότα» πάνω
  // από το πλέγμα. Τώρα και τα τρία ζουν στη γραμμή-κεφαλίδα του πλέγματος,
  // με το «⋯» στη γωνία του πίνακα, όχι δίπλα στο «Νέο γεγονός».
  // ═══ ΜΙΑ ΣΕΙΡΑ ΑΠΟ ΤΣΙΠ, ΟΧΙ ΤΡΕΙΣ ΓΡΑΜΜΕΣ (κύμα 1) ═════════════════════
  // Στα 390 τα «10 ληξιπρόθεσμα · 1 λήγει ›», «Εκκρεμότητες 3» και «1 γεγονός ·
  // 1 κράτηση» έπιαναν δύο σειρές με τρία διαφορετικά σχήματα (κουμπί-κείμενο,
  // σύνδεσμος, σκέτο κείμενο). Τώρα είναι μία σειρά από τσιπ που πατιούνται·
  // στο τηλέφωνο κυλά οριζόντια αντί να τυλίγει (`.cal-chips`).
  const statusNode = (<>
    {calAlert&&(
      <button type="button" className="cal-chip-btn" data-tone={overdue.length>0 ? 'late' : undefined} onClick={()=>setViewMode('agenda')}>
        {calAlert}<ChevronRight size={14} aria-hidden="true"/>
      </button>
    )}
    {onOpenTasks&&(
      <button type="button" className="cal-chip-btn" onClick={onOpenTasks}>
        {C ? C.tasks : 'Εκκρεμότητες'}{openTasks > 0 && <span className="cal-chip-n">{openTasks}</span>}
      </button>
    )}
  </>)
  // Στη σειρά των όψεων ΕΝΑ ύψος για όλα: T.h.lg, όσο το «⋯» και η ράγα των όψεων.
  const newBtn = <span className="cal-new"><Btn variant="primary" size={narrow ? 'lg' : undefined} onClick={()=>openNew()}><Plus size={15} aria-hidden="true"/><span className="cal-new-long">{C ? C.newEvent : 'Νέο γεγονός'}</span><span className="cal-new-short">{C ? C.newShort : 'Νέο'}</span></Btn></span>
  const menuNode = (
        <div ref={menuRef} style={{ position:'relative' }}>
          <button ref={menuBtnRef} aria-label={C ? C.more : 'Περισσότερα'} aria-haspopup="menu" aria-expanded={showMenu} title={C ? C.more : 'Περισσότερα'} onClick={()=>setShowMenu(m=>!m)} style={{ width:T.h.lg, height:T.h.lg, borderRadius: T.radius.pill, border:'1px solid '+(showMenu?'var(--border-default)':'var(--border-subtle)'), background:showMenu?'var(--bg-elevated)':'var(--bg-surface)', cursor:'pointer', color:'var(--text-secondary)', display:'flex', alignItems:'center', justifyContent:'center' }}><MoreHorizontal size={18}/></button>
          {showMenu&&createPortal(
            <div ref={menuPopRef} role="menu" style={{ position:'fixed', top:menuCoords.top, left:menuCoords.left, transform:menuCoords.up?'translateY(-100%)':'none', width:248, maxHeight:'min(392px, calc(80vh / var(--zoom, 1)))', overflowY:'auto', background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius: T.radius.popup, boxShadow:'var(--elev-3)', padding:6, zIndex:3000 }}>
              {([
                {label: C ? (bulkMode ? C.menu.bulkEnd : C.menu.bulk) : bulkMode?'Τέλος επιλογής':'Μαζική επιλογή', icon:<CheckSquare size={15}/>, on:()=>{setBulkMode(b=>!b);setSelectedIds(new Set());setShowMenu(false)}},
                {label: C ? (showFilters ? C.menu.hideFilters : C.filters) : showFilters?'Απόκρυψη φίλτρων':'Φίλτρα', icon:<Filter size={15}/>, on:()=>{setShowFilters(f=>!f);setShowMenu(false)}},
                {label:C ? C.menu.phone : 'Στο κινητό', icon:<CalendarPlus size={15}/>, on:openSubscribe},
                {label:C ? C.menu.ics : 'Λήψη .ics', icon:<Download size={15}/>, on:()=>{exportICal();setShowMenu(false)}},
                {label:C ? C.menu.importIcs : 'Εισαγωγή από .ics', icon:<CalendarDays size={15}/>, on:()=>{importRef.current?.click()}},
                {label:C ? C.menu.excel : 'Λήψη Excel', icon:<FileText size={15}/>, on:()=>{
                  // Καθαρός, φιλτραρίσιμος πίνακας: κάθε πεδίο σε δικό του κελί, αριθμοί
                  // ως αριθμοί (2 δεκαδικά), στήλες Έτος/Μήνας/Προθεσμία για φιλτράρισμα,
                  // και ξεχωριστά φύλλα «Εκπρόθεσμα»/«Επερχόμενα».
                  const prothesmia=(e:CalEvent)=>{ if(e.status==='paid'||e.status==='cancelled') return 'Ολοκληρωμένο'; const p=pastStateOf(e); return p?PAST_LABEL[p]:'Εντός προθεσμίας' }
                  const cols:XlsxCol[]=[
                    {header:'Ημερομηνία',kind:'date',width:13},
                    {header:'Ημέρα',width:11},
                    {header:'Μήνας',width:12},
                    {header:'Έτος',kind:'year',width:8},
                    {header:'Κατηγορία',width:18},
                    {header:'Τίτλος',width:44},
                    {header:'Ποσό',kind:'eur',width:14},
                    {header:'Κατάσταση',width:13},
                    {header:'Προθεσμία',width:16},
                  ]
                  const WD=['Κυριακή','Δευτέρα','Τρίτη','Τετάρτη','Πέμπτη','Παρασκευή','Σάββατο']
                  const toRow=(e:CalEvent)=>{ const d=new Date(e.event_date+'T00:00:00'); return [d,WD[d.getDay()],MONTHS_NOM[d.getMonth()],d.getFullYear(),CATEGORIES[e.category]?.label||e.category,e.title,(e.amount||null),STATUSES[e.status]?.label||e.status,prothesmia(e)] }
                  // Ταξινόμηση: χρονολογικά (κύριο) και δευτερευόντως με τη λογική σειρά
                  // κατηγοριών της εφαρμογής — καθαρή, προβλέψιμη ακολουθία.
                  const CAT_ORDER=Object.keys(CATEGORIES)
                  const catRank=(e:CalEvent)=>{ const i=CAT_ORDER.indexOf(e.category); return i<0?99:i }
                  const all=[...filtered].sort((a,b)=> a.event_date.localeCompare(b.event_date) || catRank(a)-catRank(b))
                  const curYear=athensNow().getFullYear()
                  const cur=all.filter(e=>new Date(e.event_date+'T00:00:00').getFullYear()===curYear)
                  const overdue=all.filter(e=>prothesmia(e)==='Ληξιπρόθεσμο'), upcoming=all.filter(e=>prothesmia(e)==='Εντός προθεσμίας')
                  // Πρώτο (προεπιλεγμένο) φύλλο: μόνο το τρέχον έτος. Ακολουθεί το πλήρες
                  // αρχείο και τα φύλλα εκπρόθεσμων/επερχόμενων.
                  const issued=athensNow().toLocaleDateString('el-GR')
                  const subFor=(scope:string)=>`${scope} · Έκδοση ${issued} · PROPERWISE`
                  const TOT=[6] // στήλη «Ποσό» → γραμμή ΣΥΝΟΛΟ
                  const sheets:XlsxSheet[]=[{name:`Ατζέντα ${curYear}`,title:`ΑΤΖΕΝΤΑ ΥΠΟΧΡΕΩΣΕΩΝ ${curYear}`,subtitle:subFor(`Έτος ${curYear}`),columns:cols,rows:cur.map(toRow),totalCols:TOT}]
                  if(all.length>cur.length) sheets.push({name:'Όλα τα έτη',title:'ΑΤΖΕΝΤΑ ΥΠΟΧΡΕΩΣΕΩΝ · ΟΛΑ ΤΑ ΕΤΗ',subtitle:subFor('Όλα τα έτη'),columns:cols,rows:all.map(toRow),totalCols:TOT})
                  if(overdue.length) sheets.push({name:'Ληξιπρόθεσμα',title:'ΛΗΞΙΠΡΟΘΕΣΜΕΣ ΥΠΟΧΡΕΩΣΕΙΣ',subtitle:subFor('Ληξιπρόθεσμες υποχρεώσεις'),columns:cols,rows:overdue.map(toRow),totalCols:TOT})
                  if(upcoming.length) sheets.push({name:'Επερχόμενα',title:'ΕΠΕΡΧΟΜΕΝΕΣ ΥΠΟΧΡΕΩΣΕΙΣ',subtitle:subFor('Επερχόμενες υποχρεώσεις'),columns:cols,rows:upcoming.map(toRow),totalCols:TOT})
                  downloadXlsx(`Ατζέντα υποχρεώσεων ${curYear}`,sheets)
                  setShowMenu(false)
                }},
                {label:C ? C.menu.print : 'Εκτύπωση', icon:<Printer size={15}/>, on:()=>{printCalendar();setShowMenu(false)}},
              ] as {label:string;icon:React.ReactNode;on:()=>void}[]).map(it=>(
                <button className="po-hov-fill" key={it.label} onClick={it.on} style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'9px 12px', border:'none', cursor:'pointer', textAlign:'left', color:'var(--text-primary)', fontSize: 'var(--fs-base)', fontFamily: T.font.sans, borderRadius: T.radius.chip, transition:'background 0.12s' }} >
                  <span style={{ color:'var(--text-tertiary)', display:'flex', flexShrink:0 }}>{it.icon}</span>{it.label}
                </button>
              ))}
            </div>,
            document.body
          )}
        </div>
  )

  // ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΣΤΟ ΣΥΣΤΗΜΑ «ΧΑΡΤΙ» (11/12/2026): ένα πλάτος με τη μπάρα, ο
  // τίτλος του συστήματος, η ατζέντα σε ενότητες με κανόνα. Η γραμμή εργαλείων
  // και το πλέγμα του μήνα μένουν μαζί με τον τίτλο, σε ρυθμό 16.
  return (
    <Paper>
    <div className="cal-root" style={{ display:'flex', flexDirection:'column', gap:16 }}>
      {/* ── Η ΟΘΟΝΗ ΕΧΕΙ ΟΝΟΜΑ, ΟΠΩΣ ΚΑΘΕ ΑΛΛΗ ΚΑΡΤΕΛΑ ────────────────────────
          Ηταν `h1` κρυφό οπτικά: ο αναγνώστης οθόνης είχε κορυφή, το μάτι όχι·
          το Ημερολόγιο ήταν η μόνη καρτέλα χωρίς ορατό τίτλο δίπλα στον
          Ενοικιαστή, τις Επαφές και τους Επισκέπτες. Το όνομα έρχεται από το
          `lib/nav/labels.ts`, την ίδια πηγή με το μενού και τη Νόα.

          ΟΙ ΕΚΚΡΕΜΟΤΗΤΕΣ ΑΝΟΙΓΟΥΝ ΑΠΟ ΕΔΩ. Ηταν δική τους γραμμή στην πλαϊνή
          μπάρα, στα «Εργαλεία». Είναι όμως προθεσμίες και τις προθεσμίες τις
          ψάχνει κανείς στο ημερολόγιο: μία λέξη με τον αριθμό των ανοιχτών,
          στη θέση της ενέργειας του τίτλου. Σύνδεσμος και όχι κουμπί: κάθεται
          ως λέξη, χωρίς κουτί. */}
      {/* ΔΕΞΙΑ, ΕΝΑ ΜΙΚΡΟ «ΠΡΟΣΘΕΣΕ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ» (Feedback II, χρήστρια,
          29/11/2026). Ηταν ολόκληρη σειρά με πρόταση και δύο κουμπιά. Ανοίγει την
          επιλογή Google ή Apple/Outlook, όπου ζει και η εξήγηση. Μόνο όσο δεν
          έχει συνδεθεί ημερολόγιο· μετά μένει στο «⋯ › Στο κινητό μου». Οι
          «Εκκρεμότητες» κατέβηκαν στη μία γραμμή πάνω από το πλέγμα.
          «ΣΤΟ ΚΙΝΗΤΟ», ΟΧΙ «ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ» (06/12/2026): στο κινητό το ρήμα κρύβεται
          και έμενε «Στο ημερολόγιο» δίπλα στον τίτλο «Ημερολόγιο». Ίδια λέξη με το «⋯». */}
      {/* «ΝΕΟ» ΣΤΗ ΣΕΙΡΑ ΤΟΥ ΤΙΤΛΟΥ, ΟΧΙ ΠΛΩΤΟ (αξιολόγηση PR 747). Το πλωτό κουμπί
          σκέπαζε κάρτες στη μέση της κύλισης· ο κανόνας του ιδιοκτήτη είναι ότι
          τίποτα δεν πέφτει πάνω σε τίποτα. Το «Στο κινητό» ζει στο «⋯». */}
      {/* ΣΤΟ ΤΗΛΕΦΩΝΟ ΤΟ «ΝΕΟ» ΚΑΙ ΤΟ «⋯» ΣΤΗ ΣΕΙΡΑ ΤΩΝ ΟΨΕΩΝ (επαναξιολόγηση PR 747).
          Κάτω από τον τίτλο το «+ Νέο» έπιανε μόνο του μια ολόκληρη σειρά και το
          «⋯» έμενε ξεκρέμαστο δίπλα στα τσιπ που τύλιγαν. Τώρα: όψεις, «Νέο», «⋯». */}
      <PaperHead title={navLabel('calendar')} actions={narrow ? undefined : newBtn} />
      {channelSlot}

      {/* Toolbar — καθαρή, ένα πρωτεύον κουμπί· τα δευτερεύοντα σε ένα ήσυχο μενού */}
      {/* Στο τηλέφωνο η γραμμή γίνεται τρεις ζυγισμένες σειρές: οι δύο όψεις σε
          όλο το πλάτος, ο μήνας κεντραρισμένος ανάμεσα στα βέλη με το «Σήμερα»
          στην άκρη και η εύρεση με τις δύο ενέργειες. Οι κανόνες ζουν στην
          `.cal-toolbar` του globals.css (02/11/2026). */}
      <div className="cal-toolbar" style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
        {/* ΤΟ ΕΝΙΑΙΟ `Segmented`, ΧΩΡΙΣ ΕΙΚΟΝΙΔΙΑ (αξιολόγηση σχεδίασης 3). Ηταν
            δική του ράγα με εικονίδιο σε κάθε όψη: τρίτο σχήμα «καρτέλας» δίπλα
            στις Δαπάνες και στον Φάκελο. Η λέξη λέει ήδη την όψη. */}
        <Segmented className="cal-seg" label={C ? C.view : 'Προβολή'} value={viewMode} onChange={setViewMode}
          options={[{ value: 'month', label: C ? C.month : 'Μήνας' }, { value: 'agenda', label: C ? C.agenda : 'Ατζέντα' }]} />
        {narrow&&newBtn}
        {narrow&&<span className="cal-tool-menu">{menuNode}</span>}

        {viewMode!=='agenda'&&(
          <div className="cal-nav" style={{ display:'flex', alignItems:'center', gap:4 }}>
            <IconBtn label={C ? C.prev : 'Προηγούμενο'} title={C ? C.prev : 'Προηγούμενο'} size="md" onClick={prevPeriod}><ChevronLeft size={18}/></IconBtn>
            <span aria-live="polite" className="cal-period" style={{ fontSize:15, fontWeight:600, fontFamily: T.font.sans, color:'var(--text-primary)', minWidth:150, textAlign:'center', letterSpacing:'0.1px', whiteSpace:'nowrap' }}>{periodLabel()}</span>
            <IconBtn label={C ? C.next : 'Επόμενο'} title={C ? C.next : 'Επόμενο'} size="md" onClick={nextPeriod}><ChevronRight size={18}/></IconBtn>
            {/* ΤΟ «ΣΗΜΕΡΑ» ΕΦΥΓΕ (Feedback II, χρήστρια, 29/11/2026): η σημερινή μέρα
                σημαδεύεται ήδη στο πλέγμα και τα βέλη φέρνουν πίσω τον μήνα. */}
          </div>
        )}

        {/* ═══ ΕΥΡΕΣΗ, «ΝΕΟ» ΚΑΙ «⋯» ΤΥΛΙΓΟΥΝ ΜΑΖΙ (16.11.2026) ═══════════════
            Ηταν τρία χωριστά παιδιά της γραμμής. Στα 768 δεν χωρούσαν όλα σε μία
            σειρά και το τύλιγμα έριχνε ΜΟΝΟ το «Νέο» και το «⋯» στη δεύτερη,
            αριστερά, κάτω από τις όψεις: η κύρια ενέργεια της οθόνης ορφανή,
            χωριστά από την εύρεση που είναι η αδελφή της. Τώρα είναι μία ομάδα
            με ελάχιστο πλάτος 360: όταν δεν χωρά, κατεβαίνει ολόκληρη και
            πιάνει τη σειρά, με την εύρεση να γεμίζει και τις ενέργειες δεξιά. */}
      </div>

      {bulkMode&&selectedIds.size>0&&(
        <div style={{ display:'flex', alignItems:'center', gap:12, background:'var(--accent-dim)', border:'1px solid var(--border-accent)', borderRadius: T.radius.chip, padding:'10px 16px' }}>
          <span style={{ fontSize:14, fontFamily: T.font.sans, fontWeight:500, color:'var(--accent)' }}>{C ? C.selected(selectedIds.size) : <>{selectedIds.size} επιλεγμένα</>}</span>
          <button onClick={bulkMarkPaid} style={{ height:T.h.sm, padding:'0 16px', background:'var(--accent-dim)', border:'1px solid var(--accent)', borderRadius: T.radius.card, cursor:'pointer', fontSize: 'var(--fs-base)', color:'var(--accent)', fontFamily: T.font.sans, fontWeight:500 }}>{C ? C.paidBtn : 'Πληρωμένα'}</button>
          <button onClick={bulkDelete} style={{ height:T.h.sm, padding:'0 16px', background:'var(--negative-dim)', border:'1px solid var(--negative)', borderRadius: T.radius.card, cursor:'pointer', fontSize: 'var(--fs-base)', color:'var(--negative)', fontFamily: T.font.sans, fontWeight:500 }}>{C ? C.del : 'Διαγραφή'}</button>
          <button onClick={()=>setSelectedIds(new Set(filtered.map(e=>e.id)))} style={{ height:T.h.sm, padding:'0 16px', background:'transparent', border:'1px solid var(--border-default)', borderRadius: T.radius.card, cursor:'pointer', fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily: T.font.sans }}>{C ? C.selectAll : 'Επιλογή όλων'}</button>
        </div>
      )}

      {/* Filters Panel — ζωντανά πλήθη ανά φίλτρο, χρωματικές τελείες, καθάρισμα */}
      {showFilters&&(()=>{
        const anyActive=filterCat!=='all'||filterStatus!=='all'||!!dateFrom||!!dateTo
        const inRange=(e:CalEvent)=>(!dateFrom||e.event_date>=dateFrom)&&(!dateTo||e.event_date<=dateTo)
        const base=events.filter(e=>!(e.source||'').startsWith('booking:'))
        const catBase=base.filter(e=>(filterStatus==='all'||e.status===filterStatus)&&inRange(e))
        const statBase=base.filter(e=>(filterCat==='all'||e.category===filterCat)&&inRange(e))
        const catCount=(k:string)=>catBase.filter(e=>e.category===k).length
        const statCount=(k:string)=>statBase.filter(e=>e.status===k).length
        // Σταθερές διαστάσεις σε active/inactive (ίδιο fontWeight & ίδιο badge box)
        // ώστε η επιλογή να ΜΗΝ αλλάζει το μέγεθος του chip και να μη «χοροπηδά» το κουτί.
        const Chip=({active,color,onClick,dot,label,count}:{active:boolean;color:string;onClick:()=>void;dot?:string;label:string;count:number})=>(
          <button onClick={onClick} style={{ display:'inline-flex', alignItems:'center', gap: 8, height:T.h.sm, padding:'0 13px', borderRadius: T.radius.modal, fontSize: 'var(--fs-base)', cursor:'pointer', border:`1px solid ${active?color:'var(--border-subtle)'}`, background:active?`color-mix(in srgb, ${color} 15%, var(--bg-surface))`:'var(--bg-surface)', color:active?color:'var(--text-secondary)', fontFamily: T.font.sans, fontWeight:600, opacity:count===0&&!active?0.5:1, transition:'background 0.13s, border-color 0.13s, color 0.13s' }} onMouseEnter={e=>{if(!active)e.currentTarget.style.borderColor='var(--border-default)'}} onMouseLeave={e=>{if(!active)e.currentTarget.style.borderColor='var(--border-subtle)'}}>
            {dot&&<span style={{ width:8, height:8, borderRadius:3, background:dot, flexShrink:0 }}/>}
            {label}
            <span style={{ fontSize: 'var(--fs-xs)', fontVariantNumeric:'tabular-nums', color:active?color:'var(--text-tertiary)', background:'var(--bg-elevated)', borderRadius: T.radius.chip, padding:'1px 6px', minWidth:16, boxSizing:'border-box', textAlign:'center' }}>{count}</span>
          </button>
        )
        const activeCount=(filterCat!=='all'?1:0)+(filterStatus!=='all'?1:0)+((dateFrom||dateTo)?1:0)
        return (
        <div style={{ position:'relative', background:'linear-gradient(180deg, var(--bg-elevated) 0%, var(--bg-surface) 100%)', border:'1px solid var(--border-subtle)', borderRadius: T.radius.card, padding:'16px 18px', boxShadow:'var(--highlight-inset), var(--elev-2)', display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:10 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <Filter size={14} style={{ color:'var(--accent)' }}/>
              <p style={{ fontSize: 'var(--fs-base)', fontFamily: T.font.sans, fontWeight:600, color:'var(--text-primary)', margin:0, letterSpacing:'0.1px' }}>{C ? C.filters : 'Φίλτρα'}</p>
              {activeCount>0&&<span style={{ fontSize: 'var(--fs-xs)', fontWeight:700, color:'var(--accent)', background:'var(--accent-soft)', border:'1px solid var(--accent-border)', borderRadius: T.radius.modal, padding:'1px 8px', fontFamily: T.font.sans }}>{C ? C.active(activeCount) : <>{activeCount} ενεργά</>}</span>}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              {/* Το κόκκινο της αιώρησης ήταν χειρόγραφο και δεν ήξερε ούτε εστίαση ούτε αφή. Το `disabled` λέει πλέον μόνο του ότι δεν υπάρχει ενεργό φίλτρο. */}
              <Btn onClick={()=>{setFilterCat('all');setFilterStatus('all');setDateFrom('');setDateTo('')}} disabled={!anyActive}><RotateCcw size={12}/>{C ? C.clear : 'Εκκαθάριση'}</Btn>
              <IconBtn label={C ? C.closeFilters : 'Κλείσιμο φίλτρων'} onClick={()=>setShowFilters(false)}><X size={16}/></IconBtn>
            </div>
          </div>
          <div>
            <p style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3, fontFamily: T.font.sans, fontWeight:600, color:'var(--text-secondary)', marginBottom: 8 }}>{C ? C.category : 'Κατηγορία'}</p>
            <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
              <Chip active={filterCat==='all'} color="var(--accent)" onClick={()=>setFilterCat('all')} label={C ? C.all : 'Όλες'} count={catBase.length}/>
              {Object.entries(CATEGORIES).map(([k,v])=>(
                <Chip key={k} active={filterCat===k} color={v.color==='var(--text-secondary)'?'var(--accent)':v.color} onClick={()=>setFilterCat(filterCat===k?'all':k as EventCategory)} dot={v.color} label={C ? C.cat[k] ?? v.label : v.label} count={catCount(k)}/>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3, fontFamily: T.font.sans, fontWeight:600, color:'var(--text-secondary)', marginBottom: 8 }}>{C ? C.statusLabel : 'Κατάσταση'}</p>
            <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
              <Chip active={filterStatus==='all'} color="var(--accent)" onClick={()=>setFilterStatus('all')} label={C ? C.all : 'Όλες'} count={statBase.length}/>
              {Object.entries(STATUSES).map(([k,v])=>(
                <Chip key={k} active={filterStatus===k} color={v.color} onClick={()=>setFilterStatus(filterStatus===k?'all':k as EventStatus)} dot={v.color} label={C ? C.status[k] ?? v.label : v.label} count={statCount(k)}/>
              ))}
            </div>
          </div>
          <div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, marginBottom:10 }}>
              <p style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3, fontFamily: T.font.sans, fontWeight:600, color:'var(--text-secondary)', margin:0 }}>{C ? C.range : 'Εύρος ημερομηνιών'}</p>
              {(dateFrom||dateTo)&&(()=>{ const f=(d:string)=>d?new Date(d+'T00:00:00').toLocaleDateString('el-GR',{day:'2-digit',month:'2-digit',year:'numeric'}):'…'; return (
                <span style={{ display:'inline-flex', alignItems:'center', gap:6, fontSize:12, fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', color:'var(--accent)', background:'var(--accent-soft)', border:'1px solid var(--accent-border)', borderRadius: T.radius.modal, padding:'2px 10px' }}>{f(dateFrom)}<ArrowRight size={11}/>{f(dateTo)}</span>
              )})()}
            </div>
            <div style={{ display:'flex', gap: 8, alignItems:'center' }}>
              <div style={{ flex:1, minWidth:0 }}><DatePicker value={dateFrom} onChange={setDateFrom} placeholder={C ? C.from : 'Από'}/></div>
              <ArrowRight size={14} style={{ color:'var(--text-tertiary)', flexShrink:0 }}/>
              <div style={{ flex:1, minWidth:0 }}><DatePicker value={dateTo} onChange={setDateTo} placeholder={C ? C.to : 'Έως'}/></div>
            </div>
            {(()=>{ const pad2=(n:number)=>String(n).padStart(2,'0'); const iso=(d:Date)=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; const an=athensNow(); const presets=[
              {label:C ? C.presets[0] : 'Αυτός ο μήνας', from:iso(new Date(an.getFullYear(),an.getMonth(),1)), to:iso(new Date(an.getFullYear(),an.getMonth()+1,0))},
              {label:C ? C.presets[1] : 'Επόμενες 30 ημέρες', from:todayStr(), to:iso(new Date(an.getFullYear(),an.getMonth(),an.getDate()+30))},
              {label:C ? C.presets[2] : 'Φέτος', from:`${an.getFullYear()}-01-01`, to:`${an.getFullYear()}-12-31`},
            ]; return (
              <div style={{ display:'flex', gap:6, alignItems:'center', flexWrap:'wrap', marginTop:10 }}>
                {/* Προεπιλογή εύρους: ξαναπατιέται για ακύρωση, άρα κατάσταση και όχι ενέργεια. */}
                {presets.map(p=>{ const on=dateFrom===p.from&&dateTo===p.to; return (
                  <ChipToggle key={p.label} on={on} onClick={()=>{setDateFrom(on?'':p.from);setDateTo(on?'':p.to)}}>{p.label}</ChipToggle>
                )})}
                {(dateFrom||dateTo)&&<Btn variant="ghost" onClick={()=>{setDateFrom('');setDateTo('')}}><X size={12}/>{C ? C.clear : 'Εκκαθάριση'}</Btn>}
              </div>
            )})()}
          </div>
        </div>
        )
      })()}

      {/* Το φύλλο της ημέρας ζει δίπλα στα υπόλοιπα παράθυρα, όχι μέσα στο
          πλέγμα: το πλέγμα ξαναζωγραφίζεται σε κάθε σύρσιμο και το παράθυρο
          δεν έχει λόγο να ακολουθεί. */}
      {sheetDate&&(
        <DaySheet date={sheetDate} events={monthEvents.filter(e=>e.event_date===sheetDate&&!(e.source||'').startsWith('booking:'))}
          onClose={()=>setSheetDate('')}
          onPick={e=>{setSheetDate('');openEdit(e)}}
          onNew={()=>{const d=sheetDate;setSheetDate('');openNew(d)}}/>
      )}

      {/* Σκελετός στο σχήμα του πλέγματος του μήνα: ο δείκτης φόρτωσης άφηνε τη
          σελίδα να «πηδά» σε ύψος μόλις έφταναν τα γεγονότα. */}
      {loading&&<Skeleton h={420} r={14} />}

      {!loading&&viewMode==='month'&&(
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {/* ΤΟ ΔΕΥΤΕΡΟ ΠΑΤΗΜΑ ΣΤΗΝ ΙΔΙΑ ΗΜΕΡΑ ΓΥΡΙΖΕΙ ΣΤΟΝ ΜΗΝΑ, όπως και το «Όλος ο μήνας». */}
          <MonthView events={monthEvents} currentDate={currentDate} selectedDate={selectedDate} onDayClick={d=>{ if(!bulkMode&&dayTapOpensForm(monthEvents.filter(e=>e.event_date===d&&!(e.source||'').startsWith('booking:')).length)){ setSelectedDate(d); openNew(d); return } setSelectedDate(d);setCurrentDate(new Date(d+'T00:00:00'));setPickedDay(p=>p===d?null:d)}} onDayOpen={d=>{setSelectedDate(d);setSheetDate(d)}} onEventClick={openEdit} drag={drag} stays={stays} head={statusNode} corner={narrow ? undefined : menuNode} onList={()=>setViewMode('agenda')}/>
          {(()=>{
            const pad=(n:number)=>String(n).padStart(2,'0')
            const list=belowGrid(monthEvents, pickedDay, `${currentDate.getFullYear()}-${pad(currentDate.getMonth()+1)}`)
            if(!list.day&&list.events.length===0) return null
            return (
              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                {/* Ο μήνας τον λέει ο επιλογέας από πάνω, μαζί με τη χρονιά του· η ημέρα λέγεται εδώ. */}
                <div style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between', gap:12 }}>
                  <p style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3, fontFamily: T.font.sans, fontWeight: 600, color:'var(--text-secondary)', margin:0, fontVariantNumeric:'tabular-nums' }}>{list.day?grDate(list.day):(C ? C.events : 'Γεγονότα')}</p>
                  {list.day&&<LinkBtn onClick={()=>setPickedDay(null)}>{C ? C.wholeMonth : 'Όλος ο μήνας'}</LinkBtn>}
                </div>
                {list.events.map(e=>(<EventCard key={e.id} event={e} onToggleStatus={toggleStatus} onEdit={openEdit} onDelete={deleteEvent} selected={selectedIds.has(e.id)} onSelect={toggleSelect} bulkMode={bulkMode} sameMonth/>))}
                {list.day&&list.events.length===0&&(
                  <p style={{ fontSize: 'var(--fs-base)', fontFamily: T.font.sans, color:'var(--text-tertiary)', margin:0 }}>
                    {C ? C.nothingToday : 'Τίποτα αυτή την ημέρα. '}<LinkBtn className="po-tap-inline" onClick={()=>openNew(list.day!)}>{C ? C.newEvent : 'Νέο γεγονός'}</LinkBtn>
                  </p>
                )}
              </div>
            )
          })()}
          {/* ═══ ΤΟ ΑΔΕΙΟ ΠΛΕΓΜΑ ΕΙΝΑΙ Η ΚΕΝΗ ΚΑΤΑΣΤΑΣΗ ══════════════════════
              Από κάτω του καθόταν ολόκληρο EmptyState με εικονίδιο, τίτλο «Δεν
              βρέθηκαν γεγονότα αυτόν τον μήνα» και υπόδειξη «Πάτησε σε μια ημέρα
              για να προσθέσεις». Το πλέγμα από πάνω είναι ήδη ολοφάνερα άδειο και
              ΗΔΗ δέχεται πάτημα σε μέρα: το μπλοκ περιέγραφε το κενό που φαίνεται
              και δίδασκε κίνηση που είναι ήδη διαθέσιμη.
              Και ανακάτευε δύο καταστάσεις σε μία: ο τίτλος είχε τη μορφή του
              φίλτρου («δεν βρέθηκαν») και η υπόδειξη τη μορφή της πρώτης
              καταχώρησης. Στην Ατζέντα, δώδεκα γραμμές πιο κάτω, οι δύο είναι
              σωστά χωρισμένες και εκεί χρειάζονται, γιατί εκεί δεν υπάρχει πλέγμα. */}
        </div>
      )}

      {/* Η ΣΥΝΔΡΟΜΗ ΣΤΟ ΚΙΝΗΤΟ ΖΕΙ ΣΤΟ «⋯ › Στο κινητό μου» («πιο απλό», 29/11/2026).
          Ηταν κάρτα με δύο κουμπιά κάτω από το πλέγμα, σε κάθε άνοιγμα, ώσπου να
          συνδεθεί ημερολόγιο. */}

      {!loading&&viewMode==='agenda'&&(
        <div className="cal-agenda">
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div className="cal-statusbar" style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', flex:'1 1 auto', minWidth:0 }}>
              {statusNode}
            </div>
            {!narrow&&<span style={{ flex:'none' }}>{menuNode}</span>}
          </div>
          {overdue.length>0&&<Section title={C ? C.sections[0] : 'Ληξιπρόθεσμα'} color="var(--negative)" events={overdue} onToggle={toggleStatus} onEdit={openEdit} onDelete={deleteEvent} bulkMode={bulkMode} selectedIds={selectedIds} onSelect={toggleSelect}/>}
          {pastNotices.length>0&&<Section title={C ? C.sections[1] : 'Περασμένες υπενθυμίσεις'} color="var(--text-secondary)" events={pastNotices} onToggle={toggleStatus} onEdit={openEdit} onDelete={deleteEvent} desc bulkMode={bulkMode} selectedIds={selectedIds} onSelect={toggleSelect}/>}
          {thisWeek.length>0&&<Section title={C ? C.sections[2] : 'Επόμενες 7 ημέρες'} color="var(--accent)" events={thisWeek} onToggle={toggleStatus} onEdit={openEdit} onDelete={deleteEvent} bulkMode={bulkMode} selectedIds={selectedIds} onSelect={toggleSelect}/>}
          {thisMonth.length>0&&<Section title={C ? C.sections[3] : 'Σε 8 ως 30 ημέρες'} color="var(--text-secondary)" events={thisMonth} onToggle={toggleStatus} onEdit={openEdit} onDelete={deleteEvent} bulkMode={bulkMode} selectedIds={selectedIds} onSelect={toggleSelect}/>}
          {later.length>0&&<Section title={C ? C.sections[4] : 'Αργότερα'} color="var(--text-secondary)" events={later} onToggle={toggleStatus} onEdit={openEdit} onDelete={deleteEvent} bulkMode={bulkMode} selectedIds={selectedIds} onSelect={toggleSelect}/>}
          {done.length>0&&<Section title={C ? C.sections[5] : 'Ολοκληρωμένα και ακυρωμένα'} color="var(--text-tertiary)" events={done} onToggle={toggleStatus} onEdit={openEdit} onDelete={deleteEvent} collapsed desc bulkMode={bulkMode} selectedIds={selectedIds} onSelect={toggleSelect}/>}
          {/* ΔΥΟ ΔΙΑΦΟΡΕΤΙΚΕΣ ΚΕΝΕΣ ΚΑΤΑΣΤΑΣΕΙΣ, ΟΧΙ ΜΙΑ. Το «άλλαξε φίλτρο» σε
              λογαριασμό χωρίς ούτε ένα γεγονός στέλνει τον χρήστη να ψάξει
              ρύθμιση που δεν φταίει· το «πρόσθεσε γεγονός» σε φιλτραρισμένη όψη
              κρύβει ότι τα γεγονότα υπάρχουν και απλώς δεν ταιριάζουν. */}
          {filtered.length===0&&(events.length===0
            ? <EmptyState icon={<CalendarDays size={20}/>} title={C ? C.emptyTitle : 'Κανένα γεγονός ακόμη'} hint={C ? C.emptyHint : 'Ραντεβού, πληρωμή ή υπενθύμιση προστίθεται με πάτημα σε μια ημέρα.'} />
            : <EmptyState icon={<CalendarDays size={20}/>} title={C ? C.noneTitle : 'Δεν βρέθηκαν γεγονότα'} hint={C ? C.noneHint : 'Τα υπόλοιπα φαίνονται με άλλο φίλτρο ή άλλη περίοδο.'} />)}
        </div>
      )}

      {/* ΜΙΑ ΓΡΑΜΜΗ ΑΝΤΙ ΓΙΑ ΕΞΙ ΚΟΥΜΠΙΑ «ΤΡΑΒΑ» (κύμα 1). Οι προθεσμίες της ΑΑΔΕ,
          το ενοίκιο, οι δόσεις και οι απλήρωτοι λογαριασμοί μπαίνουν μόνα τους σε
          κάθε άνοιγμα· η γραμμή λέει πότε. */}
      {!loading&&lastRead&&<p className="cal-updated">{C ? C.lastUpdated(lastRead) : `Τελευταία ενημέρωση ${lastRead}`}</p>}

      <style>{`
        .cal-chip-btn {
          display: inline-flex; align-items: center; gap: 6px; flex: none;
          min-height: var(--h-md); padding: 0 12px; border-radius: ${T.radius.pill}px;
          border: 1px solid var(--border-subtle); background: var(--bg-surface);
          color: var(--text-secondary); font-family: ${T.font.sans}; font-size: var(--fs-xs); font-weight: 500;
          font-variant-numeric: tabular-nums; white-space: nowrap; cursor: pointer;
        }
        .cal-chip-btn:hover { border-color: var(--border-default); color: var(--text-primary); }
        .cal-chip-btn[data-tone='late'] { color: var(--negative); border-color: color-mix(in srgb, var(--negative) 35%, var(--border-subtle)); }
        .cal-chip-btn svg { color: var(--text-tertiary); flex: none; }
        .cal-chip-n { font-family: ${T.font.num}; color: var(--text-tertiary); }
        .cal-updated { margin: 0; font-family: ${T.font.sans}; font-size: var(--fs-note); color: var(--text-tertiary); }
        .cal-new-short { display: none; }
        .cal-toolbar > .cal-new { margin-left: auto; }
        @media (max-width: 620px) { .cal-new-long { display: none; } .cal-new-short { display: inline; } }
        /* ΣΤΟ ΤΗΛΕΦΩΝΟ ΤΟ «⋯» ΤΗΣ ΚΑΡΤΑΣ ΠΑΕΙ ΑΡΙΣΤΕΡΑ, ΚΑΤΩ ΑΠΟ ΤΟΝ ΤΙΤΛΟ: στη δεξιά
           άκρη περνούσε κάτω από το κουμπί της Νόας στη μέση της κύλισης. */
        @media (max-width: 620px) {
          .cal-ev-side { margin-left: 0 !important; flex-basis: 100%; padding-left: 30px; flex-direction: row-reverse; justify-content: flex-end; align-items: center !important; }
          .cal-ev-when { flex-direction: row !important; align-items: baseline !important; gap: 8px !important; padding-top: 0 !important; }
        }
        @media (max-width: 620px) {
        }
      `}</style>

      <input ref={importRef} type="file" accept=".ics,text/calendar" style={{ display:'none' }} onChange={e=>{const f=e.target.files?.[0]; if(f)importIcs(f); e.currentTarget.value=''}}/>
      {/* Ένα παράθυρο κάθε φορά: όσο ρωτάμε εμβέλεια, η φόρμα παραμερίζεται
          (τα δεδομένα της ζουν στο `form` εδώ, δεν χάνεται τίποτα — με
          «Ακύρωση» στην εμβέλεια η φόρμα επιστρέφει συμπληρωμένη). */}
      {showModal&&!scopePrompt&&<EventModal form={form} setForm={setForm} onSave={saveEvent} onClose={()=>setShowModal(false)} editing={!!editingEvent} saving={saving} conflicts={formConflicts}/>}
      {showSubscribe&&<SubscribeModal token={feedToken} propertyId={propertyId} onClose={()=>setShowSubscribe(false)}/>}
      {scopePrompt&&<ScopeModal title={C ? C.scopeEdit[0] : 'Επεξεργασία επαναλαμβανόμενου'} hint={C ? C.scopeEdit[1] : 'Σε ποιες εμφανίσεις να εφαρμοστούν οι αλλαγές;'} onPick={applyEditScope} onClose={()=>setScopePrompt(false)}/>}
      {deleteScope&&<ScopeModal title={C ? C.scopeDelete[0] : 'Διαγραφή επαναλαμβανόμενου'} hint={C ? C.scopeDelete[1] : 'Ποιες εμφανίσεις διαγράφονται;'} danger onPick={applyDeleteScope} onClose={()=>setDeleteScope(null)}/>}
      {drag.ghost&&createPortal(
        <div style={{ position:'fixed', left:drag.ghost.x+14, top:drag.ghost.y+14, pointerEvents:'none', zIndex:3000, background:'var(--accent)', color:'var(--accent-text)', fontSize:12, fontWeight:600, padding:'5px 11px', borderRadius: T.radius.chip, boxShadow:'var(--elev-2)', maxWidth:220, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', fontFamily: T.font.sans }}>{drag.ghost.label}</div>,
        document.body
      )}
    </div>
    </Paper>
  )
}