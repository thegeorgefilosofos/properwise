'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ ΤΟΥ ΓΕΓΟΝΟΤΟΣ ΚΑΙ ΟΙ ΕΝΟΤΗΤΕΣ ΤΗΣ ΑΤΖΕΝΤΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Η κάρτα ενός γεγονότος, το μενού «Πρόσθεσε στο ημερολόγιό σου», η κάρτα
// μιας επαναλαμβανόμενης σειράς και η ενότητα που τις ομαδοποιεί.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useEffect, useRef } from 'react'
import { metaLine } from '@/lib/ui/metaLine';
import { createPortal } from 'react-dom'
import { T, Chip, feAuto, fe } from '@/components/Theme'
import {
  Calendar, Check, Download, ChevronDown, Edit2, Trash2, RotateCcw, ArrowRight, MoreHorizontal,
  Share2, Repeat,
} from 'lucide-react'
import { allCalendarLinks, buildICS } from '@/lib/calendar/externalLinks'
import { groupSeries, rowCount, type SeriesRow } from '@/lib/calendar/series'
import { taxKindOfEventSource, taxObligationOfEventSource, CONFIDENCE_LABEL, CONFIDENCE_HINT } from '@/lib/tax/greekTaxCalendar'
import { WHO_LABEL } from '@/lib/accounting/dossier'
import { downloadFile } from '@/lib/core/download'
import { type CalEvent, type EventStatus, CATEGORIES, STATUSES, TAX_META, fmt, daysUntil, pastStateOf } from './model'
import { PAST_LABEL } from '@/lib/calendar/pastState'
import { enfiaNeedsAmount, ENFIA_IMPORT_LABEL } from '@/lib/home/agenda'
import { openMyaadeImport } from '../myaadeOpen'
import { useAppEn } from '@/lib/i18n/appEn'
import { Tooltip, StatusDot } from './Bits'
import { dueTextStart } from '@/lib/facts/deadlines'
import { cssRect, cssViewW, cssViewH } from '@/lib/core/cssZoom'

// Μετατροπή γεγονότος σε είσοδο για τους συνδέσμους εξωτερικών ημερολογίων.
function toCalInput(e: CalEvent) {
  const cat = CATEGORIES[e.category]?.label || ''
  const details = [e.notes||'', e.amount?`Ποσό: ${fe(e.amount)}`:''].filter(Boolean).join(' · ')
  return { title: (cat?`${cat}: `:'')+e.title, date: e.event_date, time: e.event_time||undefined, durationMinutes: e.duration_minutes||undefined, details }
}
function downloadEventIcs(e: CalEvent) {
  downloadFile(buildICS(toCalInput(e)), `${e.title.slice(0,40)||'γεγονός'}.ics`, 'text/calendar;charset=utf-8')
}

// «Πρόσθεσε σε ημερολόγιο» + «Κοινοποίηση» — ένα διακριτικό μενού, portal ώστε να
// μη κόβεται. Καλύπτει Google / Outlook / Office 365 / Apple(.ics) / Yahoo και
// κοινοποίηση σε WhatsApp / Viber. Καθαροί σύνδεσμοι, χωρίς backend.
/** Μια ενέργεια του γεγονότος που μπαίνει πρώτη στο μενού (ολοκλήρωση, ποσό ΕΝΦΙΑ, σύνδεσμος). */
type MenuItem = { label: string; onClick: () => void; icon: React.ReactNode }
// ═══ ΣΤΟ ΤΗΛΕΦΩΝΟ ΤΟ ΜΕΝΟΥ ΤΟ ΑΝΟΙΓΕΙ Ο ΤΙΤΛΟΣ (16/12/2026) ══════════════════
// Η γραμμή της ατζέντας στο τηλέφωνο είναι ΜΙΑ σειρά: ημερομηνία, τίτλος, ποσό.
// Το «⋯» και ο κύκλος ολοκλήρωσης έτρωγαν 70 εικονοστοιχεία από τον τίτλο στα
// 320, δίπλα στη λωρίδα της Νόας. Ο τίτλος γίνεται το κουμπί του ίδιου μενού
// (`trigger`) και το μενού παίρνει μπροστά τις ενέργειες της γραμμής (`lead`):
// «Ολοκλήρωση», «Ποσό από το εκκαθαριστικό», «Σύνδεσμος».
function AddToCalendarMenu({ event, onEdit, onDelete, onOpenChange, trigger, lead }: { event: CalEvent; onEdit?:(e:CalEvent)=>void; onDelete?:(id:string)=>void; onOpenChange?:(open:boolean)=>void; trigger?: React.ReactNode; lead?: MenuItem[] }) {
  const C = useAppEn('calendar')
  const [open,setOpen]=useState(false)
  const btnRef=useRef<HTMLButtonElement>(null)
  const popRef=useRef<HTMLDivElement>(null)
  const [pos,setPos]=useState({top:0,left:0,maxH:440,up:false})
  const setOpenX=setOpen
  // Ειδοποίηση γονέα εκτός φάσης render (όχι μέσα στον updater) — αποφυγή warning/StrictMode διπλο-κλήσης.
  useEffect(()=>{ onOpenChange?.(open) },[open,onOpenChange])
  // Τοποθέτηση με επίγνωση viewport: διάλεξε την πλευρά (κάτω/πάνω) με τον
  // περισσότερο χώρο και όρισε maxHeight ίσο με τον διαθέσιμο χώρο, ώστε το μενού
  // να ΧΩΡΑΕΙ ΠΑΝΤΑ στην οθόνη και να κάνει εσωτερικό scroll αν δεν φτάνει.
  const reposition=()=>{
    if(!btnRef.current)return;
    const r=cssRect(btnRef.current);
    const W=232, M=8, GAP=6, DESIRED=440;
    const left=Math.max(M, Math.min(r.left, cssViewW()-W-M));
    const spaceBelow=cssViewH() - r.bottom - M;
    const spaceAbove=r.top - M;
    const up = spaceBelow < DESIRED && spaceAbove > spaceBelow;
    const avail = up ? spaceAbove : spaceBelow;
    const maxH = Math.max(140, Math.min(avail - GAP, DESIRED));
    setPos({ top: up ? r.top - GAP : r.bottom + GAP, left, maxH, up });
  }
  useEffect(()=>{ if(!open)return; reposition(); const h=(ev:MouseEvent)=>{const t=ev.target as Node; if(btnRef.current&&!btnRef.current.contains(t)&&popRef.current&&!popRef.current.contains(t))setOpenX(false)}; const s=()=>reposition(); document.addEventListener('mousedown',h); window.addEventListener('scroll',s,true); window.addEventListener('resize',s); return ()=>{document.removeEventListener('mousedown',h); window.removeEventListener('scroll',s,true); window.removeEventListener('resize',s)} },[open,setOpenX])
  const links=allCalendarLinks(toCalInput(event))
  const row=(label:string,onClick:()=>void,icon:React.ReactNode,danger?:boolean)=>(
    <button key={label} type="button" onClick={()=>{onClick();setOpenX(false)}} style={{ display:'flex',alignItems:'center',gap:10,width:'100%',padding:'9px 12px',border:'none',background:'transparent',cursor:'pointer',textAlign:'left',color:'var(--text-primary)',fontSize: 'var(--fs-base)',fontFamily: T.font.sans,borderRadius: T.radius.chip,transition:'background 0.12s, color 0.12s' }} onMouseEnter={e=>{e.currentTarget.style.background=danger?'var(--negative-dim)':'var(--bg-hover)';if(danger)e.currentTarget.style.color='var(--negative)'}} onMouseLeave={e=>{e.currentTarget.style.background='transparent';if(danger)e.currentTarget.style.color='var(--text-primary)'}}>
      <span style={{ color:danger?'inherit':'var(--text-tertiary)',display:'flex',flexShrink:0 }}>{icon}</span>{label}
    </button>
  )
  const openExt=(href:string)=>window.open(href,'_blank','noopener,noreferrer')
  return (
    <>
      {trigger ? (
        <button ref={btnRef} type="button" className="cal-ev-ttl-btn" aria-haspopup="menu" aria-expanded={open} onClick={e=>{e.stopPropagation();setOpenX(o=>!o)}}>
          {trigger}
        </button>
      ) : (
      <button ref={btnRef} type="button" aria-label={C ? C.card.actions : 'Ενέργειες'} title={C ? C.card.actions : 'Ενέργειες'} onClick={e=>{e.stopPropagation();setOpenX(o=>!o)}}
        style={{ display:'flex',alignItems:'center',justifyContent:'center',width:30,height:30,borderRadius: T.radius.pill,border:'1px solid '+(open?'var(--border-default)':'transparent'),background:open?'var(--bg-elevated)':'transparent',cursor:'pointer',color:'var(--text-secondary)',flexShrink:0,transition: 'background-color 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s, transform 0.15s, opacity 0.15s' }}>
        <MoreHorizontal size={16}/>
      </button>
      )}
      {open&&createPortal(
        <div ref={popRef} style={{ position:'fixed',top:pos.top,left:pos.left,transform:pos.up?'translateY(-100%)':'none',width:232,maxHeight:pos.maxH,overflowY:'auto',overscrollBehavior:'contain',background:'var(--bg-elevated)',border:'1px solid var(--border-subtle)',borderRadius: T.radius.popup,boxShadow:'var(--elev-3)',padding:6,zIndex:2000 }}>
          {/* Ο ΤΙΤΛΟΣ ΟΛΟΚΛΗΡΟΣ: στη γραμμή του τηλεφώνου κόβεται με «…», εδώ διαβάζεται. */}
          {trigger&&<div className="cal-ev-menu-title" style={{ fontSize: 'var(--fs-base)', lineHeight: 1.4, fontWeight: 600, color:'var(--text-primary)', padding:'6px 12px', fontFamily: T.font.sans, overflowWrap:'break-word' }}>{C ? C.eventTitle(event) : event.title}</div>}
          {lead&&lead.length>0&&<>
            {lead.map(it=>row(it.label,it.onClick,it.icon))}
            <div style={{ height:1,background:'var(--border-subtle)',margin:'6px 8px' }}/>
          </>}
          <div style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3,fontWeight: 600,color:'var(--text-tertiary)',padding:'6px 12px 4px',fontFamily: T.font.sans }}>{C ? C.card.addTo : 'Προσθήκη σε ημερολόγιο'}</div>
          {row('Google Calendar',()=>openExt(links.google),<Calendar size={15}/>)}
          {row('Outlook',()=>openExt(links.outlook),<Calendar size={15}/>)}
          {row('Office 365',()=>openExt(links.office),<Calendar size={15}/>)}
          {row(C ? C.card.apple : 'Apple / λήψη .ics',()=>downloadEventIcs(event),<Download size={15}/>)}
          {row('Yahoo',()=>openExt(links.yahoo),<Calendar size={15}/>)}
          <div style={{ height:1,background:'var(--border-subtle)',margin:'6px 8px' }}/>
          <div style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3,fontWeight: 600,color:'var(--text-tertiary)',padding:'2px 12px 4px',fontFamily: T.font.sans }}>{C ? C.card.share : 'Κοινοποίηση'}</div>
          {row('WhatsApp',()=>openExt(links.whatsapp),<Share2 size={15}/>)}
          {row('Viber',()=>openExt(links.viber),<Share2 size={15}/>)}
          {(onEdit||onDelete)&&<div style={{ height:1,background:'var(--border-subtle)',margin:'6px 8px' }}/>}
          {onEdit&&row(C ? C.card.edit : 'Επεξεργασία',()=>onEdit(event),<Edit2 size={15}/>)}
          {onDelete&&row(C ? C.del : 'Διαγραφή',()=>onDelete(event.id),<Trash2 size={15}/>,true)}
        </div>, document.body)}
    </>
  )
}

// ═══ Η ΧΡΟΝΙΑ ΓΡΑΦΕΤΑΙ ΜΙΑ ΦΟΡΑ, ΟΧΙ ΔΕΚΑΕΞΙ ══════════════════════════════════
// ΜΙΑ ΓΡΑΦΗ ΗΜΕΡΟΜΗΝΙΑΣ ΚΑΙ ΣΤΗΝ ΠΡΟΒΟΛΗ ΜΗΝΑ. Η κάρτα έγραφε «25 Νοε» όταν
// ο κατάλογος ήταν κλεισμένος σε έναν μήνα, για να μην επαναλαμβάνεται η
// χρονιά. Στην ίδια οθόνη όμως η ράγα «Επόμενα» γράφει «25/11/2026» για το ίδιο
// γεγονός και ο οπτικός έλεγχος το βρήκε ως δύο γραφές της μίας μέρας. Η
// ημερομηνία γράφεται πια παντού ηη/μμ/εεεε (`fmt` → `grDate`). Το `sameMonth`
// μένει στην υπογραφή ώστε να μην αλλάξουν οι καλούντες.
export function EventCard({ event, onToggleStatus, onEdit, onDelete, selected, onSelect, bulkMode, inOverdue }: {
  event: CalEvent; onToggleStatus:(e:CalEvent)=>void; onEdit:(e:CalEvent)=>void
  onDelete:(id:string)=>void; selected?:boolean; onSelect?:(id:string)=>void; bulkMode?:boolean
  /** Δεν αλλάζει πια τη γραφή της ημερομηνίας· βλ. το σχόλιο πάνω από την κάρτα. */
  sameMonth?:boolean
  /** Μέσα στην ενότητα «Ληξιπρόθεσμα»: η λέξη το λέει ήδη η κεφαλίδα, μένει η απόσταση. */
  inOverdue?:boolean
}) {
  const C = useAppEn('calendar')
  // Ληξιπρόθεσμο μόνο ό,τι οφείλεται. Η ημέρα λήξης του ΠΕΑ που πέρασε λέει
  // «Έληξε»· οι υπενθυμίσεις 90 και 30 ημερών που πέρασαν, τίποτα (lib/calendar/pastState.ts).
  const past    = pastStateOf(event)
  const overdue = past==='overdue'
  const pastWord = past&&past!=='passed'&&!(inOverdue&&overdue) ? (C ? C.past[past] : PAST_LABEL[past]) : null
  const done    = event.status==='paid'||event.status==='cancelled'
  const O = useAppEn('overview')
  const cat     = CATEGORIES[event.category]
  const isAuto  = event.source!=='manual'
  // Φορολογική προθεσμία: το ημερολόγιο ξέρει ΠΟΙΟΣ την κάνει και ΠΟΣΟ σίγουρη
  // είναι η ημερομηνία. Δεν τα κρατά για τον εαυτό του.
  const taxKind = taxKindOfEventSource(event.source)
  // Το έτος του γεγονότος, όχι το τρέχον: η δόση ενός εκδοθέντος ΕΝΦΙΑ είναι «του νόμου».
  const taxInfo = taxKind ? (taxObligationOfEventSource(event.source) ?? TAX_META[taxKind]) : null
  const due     = daysUntil(event.event_date)
  const [menuOpen,setMenuOpen]=useState(false)
  // ═══ ΤΟ ΕΚΠΡΟΘΕΣΜΟ ΔΕΝ ΧΡΕΙΑΖΕΤΑΙ ΚΟΚΚΙΝΟ ══════════════════════════════════
  // Η κάρτα βαφόταν κόκκινη σε περίγραμμα και σε λωρίδα. Με τέσσερα εκπρόθεσμα
  // στη σειρά, η οθόνη γινόταν ένα κόκκινο μπλοκ όπου τίποτα δεν ξεχωρίζει από
  // τίποτα — και το κόκκινο σταματά να σημαίνει κάτι όταν το φοράνε όλοι.
  // Η ίδια οθόνη το λύνει ήδη αλλού με ιεραρχία: πιο έντονη λωρίδα και πιο βαρύ
  // νούμερο ημερών. Ίδια γλώσσα με τη λίστα «τι χρειάζεται τώρα» της Επισκόπησης.

  // ═══ Η ΓΡΑΜΜΗ ΣΤΟ ΤΗΛΕΦΩΝΟ: ΚΟΥΚΚΙΔΑ, ΗΜΕΡΟΜΗΝΙΑ, ΤΙΤΛΟΣ, ΠΟΣΟ ═══════════
  // Στα 390 κάθε γεγονός έπιανε τρεις σειρές (τίτλος, κατηγορία με ποσό, «⋯» με
  // απόσταση) και η σειρά «Λογαριασμός ΔΕΗ» τέσσερις. Η ατζέντα διαβαζόταν ως
  // τοίχος κειμένου, με τα ποσά σε άλλη θέση σε κάθε γραμμή. Τώρα στο τηλέφωνο
  // (≤640, globals.css «.cal-ev») η γραμμή είναι ένα πλέγμα τεσσάρων στηλών:
  // κουκκίδα κατάστασης, ημερομηνία σταθερού πλάτους, τίτλος που κόβεται με
  // «…», ποσό δεξιά σε ψηφία ίδιου πλάτους. Οι στήλες στοιχίζονται από γραμμή
  // σε γραμμή γιατί η κουκκίδα και η ημερομηνία έχουν σταθερό πλάτος.
  // Στον υπολογιστή μένει η πλήρης γραμμή: κύκλος, τίτλος με κατηγορία, ποσό
  // σε δική του στήλη, ημερομηνία και «⋯».
  const dotKind: 'overdue'|EventStatus = overdue ? 'overdue' : event.status
  const dotLabel = overdue ? (C ? C.past.overdue : PAST_LABEL.overdue) : (C ? C.status[event.status] ?? STATUSES[event.status].label : STATUSES[event.status].label)
  const dotColor = dotKind==='overdue' ? 'var(--negative)' : event.status==='pending' && due>=0 && due<=6 ? 'var(--warning)' : STATUSES[event.status].color
  const needsEnfia = !done&&enfiaNeedsAmount(event.source,event.amount)
  const shortDate = due===0||due===1 ? (C ? C.dueStart(due) : dueTextStart(due)) : fmt(event.event_date)
  const lead = [
    { label: C ? (done ? C.card.undo : C.card.complete) : done?'Αναίρεση':'Ολοκλήρωση', onClick: ()=>onToggleStatus(event), icon: <Check size={15}/> },
    ...(needsEnfia ? [{ label: O ? O.agenda.actions['enfia-import'] : ENFIA_IMPORT_LABEL, onClick: ()=>openMyaadeImport(), icon: <Download size={15}/> }] : []),
    ...(event.attachment_url ? [{ label: C ? C.card.link : 'Σύνδεσμος', onClick: ()=>window.open(event.attachment_url!,'_blank','noopener,noreferrer'), icon: <ArrowRight size={15}/> }] : []),
  ]

  return (
    // ΓΡΑΜΜΗ, ΟΧΙ ΚΑΡΤΑ (σύστημα «Χαρτί», 11/12/2026). Ηταν κάρτα με σκιά και
    // χρωματιστή αριστερή μπάρα· τώρα γραμμή λίστας κάτω από τον κανόνα της
    // ενότητας. Το εκπρόθεσμο λέγεται με τον τίτλο σε αρνητικό μελάνι.
    <div className="cal-ev" data-overdue={overdue || undefined} data-done={done || undefined} data-bulk={bulkMode || undefined} style={{
      background: selected?'var(--accent-dim)':'transparent', opacity:done?0.62:1,
    }}>
      {bulkMode&&onSelect&&(
        <button className="cal-ev-lead" aria-label={C ? C.card.select : 'Επιλογή'} aria-pressed={selected} onClick={()=>onSelect(event.id)} style={{ background:'none', border:'none', cursor:'pointer', padding:0, display:'flex', flexShrink:0, marginTop:2 }}>
          <span style={{ width:18, height:18, borderRadius: T.radius.xs, border:`2px solid ${selected?'var(--accent)':'var(--border-default)'}`, background:selected?'var(--accent)':'transparent', display:'flex', alignItems:'center', justifyContent:'center', transition: 'background-color 0.13s, border-color 0.13s, color 0.13s, box-shadow 0.13s, transform 0.13s, opacity 0.13s' }}>
            {selected&&<Check size={12} color="var(--accent-text)" strokeWidth={3}/>}
          </span>
        </button>
      )}
      {/* ΤΟ ΙΔΙΟ ΣΤΡΟΓΓΥΛΟ ΚΟΥΤΑΚΙ, ΔΥΟ ΧΡΩΜΑΤΑ, ΔΥΟ ΚΑΡΤΕΛΕΣ. Στις Εκκρεμότητες
          το κουμπί ολοκλήρωσης άλλαξε από πράσινο σε μπλε, με τον λόγο γραμμένο
          δίπλα του: το πράσινο γινόταν το πιο δυνατό χρώμα της οθόνης και
          μετέτρεπε μια μέτρηση σε επιβράβευση. Το ημερολόγιο δεν πήρε ποτέ την
          ίδια διόρθωση. Το μπλε μένει το χρώμα της πράξης, εδώ και εκεί.
          Στο τηλέφωνο η ολοκλήρωση ζει στο μενού του τίτλου. */}
      {!bulkMode&&(
        <button className="po-box po-lead-ico cal-ev-tog" aria-label={C ? (done ? C.card.undo : C.card.complete) : done?'Αναίρεση':'Ολοκλήρωση'} onClick={()=>onToggleStatus(event)} style={{ width:18, height:18, borderRadius: T.radius.pill, border:`2px solid ${done?'var(--accent)':'var(--border-default)'}`, background:done?'var(--accent)':'transparent', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', transition: 'background-color 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s, transform 0.15s, opacity 0.15s' }}>
          {done&&<Check size={9} color="var(--accent-text)"/>}
        </button>
      )}
      {!bulkMode&&<span className="cal-ev-dot" role="img" aria-label={dotLabel} title={dotLabel}><span style={{ background: dotColor }}/></span>}
      <span className="cal-ev-date" data-today={due===0 || undefined}>{shortDate}</span>
      <div className="cal-ev-main">
        <div className="cal-ev-head">
          {/* Η ΑΠΟΚΟΠΗ ΕΙΝΑΙ ΑΠΟΦΑΣΗ ΚΑΙ ΓΡΑΦΕΤΑΙ ΩΣ ΤΕΤΟΙΑ: `.po-elide`, ώστε ο
              σαρωτής διάταξης να ξεχωρίζει το όνομα χωρίς ταβάνι μήκους από την
              ετικέτα που απλώς δεν χώρεσε. Ο τίτλος ανοίγει το μενού ενεργειών. */}
          {bulkMode
            ? <span className="po-elide cal-ev-ttl">{C ? C.eventTitle(event) : event.title}</span>
            : <AddToCalendarMenu event={event} onEdit={isAuto?undefined:onEdit} onDelete={onDelete} lead={lead}
                trigger={<span className="po-elide cal-ev-ttl">{C ? C.eventTitle(event) : event.title}</span>}/>}
          {event.recurring&&<span className="cal-ev-rec"><Tooltip text={C ? C.card.recurring : 'Επαναλαμβανόμενο'}><RotateCcw size={11} color="var(--text-tertiary)" style={{ flexShrink:0 }}/></Tooltip></span>}
        </div>
        {/* Κατηγορία, κατάσταση και οι σύνδεσμοι της γραμμής: μόνο στον υπολογιστή.
            Στο τηλέφωνο τα λέει η κουκκίδα και το μενού του τίτλου. */}
        <div className="cal-ev-meta">
          <span style={{ display:'inline-flex', alignItems:'center', gap: 4 }}>
            <span style={{ width:7, height:7, borderRadius:3, background:cat.color, flexShrink:0 }}/>
            <span style={{ fontSize:12, fontFamily: T.font.sans, color:'var(--text-tertiary)', letterSpacing:'0.3px' }}>{C ? C.cat[event.category] ?? cat.label : cat.label}</span>
          </span>
          {event.status!=='pending'&&<StatusDot status={event.status}/>}
          {/* Η ΔΟΣΗ ΕΝΦΙΑ ΧΩΡΙΣ ΠΟΣΟ ΛΕΕΙ ΠΟΥ ΒΡΙΣΚΕΤΑΙ ΤΟ ΠΟΣΟ (17/11/2026):
              στην πράξη προσδιορισμού. Το πάτημα ανοίγει την εισαγωγή της. */}
          {!done&&enfiaNeedsAmount(event.source,event.amount)&&(
            <button type="button" className="po-link" onClick={()=>openMyaadeImport()}>
              {O ? O.agenda.actions['enfia-import'] : ENFIA_IMPORT_LABEL}
            </button>
          )}
          {event.attachment_url&&(
            <a href={event.attachment_url} target="_blank" rel="noreferrer" style={{ fontSize:12, color:'var(--accent)', display:'flex', alignItems:'center', gap:2, fontFamily: T.font.sans }}>
              {C ? C.card.link : 'Σύνδεσμος'} <ArrowRight size={9}/>
            </a>
          )}
        </div>
        {/* ΤΟ ΣΥΝΗΘΕΣ ΔΕΝ ΓΡΑΦΕΤΑΙ, ΜΟΝΟ Η ΕΞΑΙΡΕΣΗ (minimal, 15/12/2026): ο
            λογιστής ή η εφαρμογή, η περυσινή ημερομηνία που θέλει επιβεβαίωση. */}
        {taxInfo&&(taxInfo.who!=='owner'||taxInfo.confidence!=='statutory')&&(
          <div className="cal-ev-chips" style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap', marginTop: 8 }}>
            {taxInfo.who!=='owner'&&<Chip tone="neutral" title={C ? C.card.whoTitle : 'Ποιος κάνει αυτή τη δουλειά'}>{C ? C.whoLabel[taxInfo.who] : WHO_LABEL[taxInfo.who]}</Chip>}
            {taxInfo.confidence!=='statutory'&&<Chip tone="neutral" title={C ? C.confidenceHint[taxInfo.confidence] : CONFIDENCE_HINT[taxInfo.confidence]}>
              {C ? C.confidence[taxInfo.confidence] : CONFIDENCE_LABEL[taxInfo.confidence]}
            </Chip>}
          </div>
        )}
      </div>
      {/* ΤΟ ΠΟΣΟ ΣΕ ΔΙΚΗ ΤΟΥ ΣΤΗΛΗ, ΔΕΞΙΑ. Ζούσε μέσα στη γραμμή της κατηγορίας και
          άλλαζε θέση με το μήκος της λέξης. Η δόση ΕΝΦΙΑ χωρίς ποσό μένει κενή· την
          εισαγωγή του ποσού τη δίνει ο σύνδεσμος της γραμμής ή το μενού του τίτλου. */}
      <span className="cal-ev-amt">{event.amount!=null ? feAuto(event.amount) : null}</span>
      {/* ═══ ΤΟ «⋯» ΔΙΠΛΑ ΣΤΗΝ ΗΜΕΡΟΜΗΝΙΑ, ΟΧΙ ΚΑΤΩ ΑΠΟ ΑΥΤΗΝ (16.11.2026) ════
          Τα αρνητικά περιθώρια κρατούν τη ζώνη αφής χωρίς να μεγαλώνουν τη
          γραμμή. Στο τηλέφωνο η στήλη κρύβεται: ημερομηνία και μενού είναι ήδη
          στη σειρά (αριστερά και στον τίτλο). */}
      <div className="cal-ev-side">
      <div className="cal-ev-when">
        {/* Το βάρος κάνει τη δουλειά που έκανε το χρώμα: εκπρόθεσμο και σημερινό
            διαβάζονται πιο έντονα, τα υπόλοιπα υποχωρούν. ΤΟ ΕΚΠΡΟΘΕΣΜΟ ΛΕΓΕΤΑΙ
            ΜΕ ΤΗ ΛΕΞΗ ΤΟΥ, η απόσταση από κάτω. */}
        {pastWord && <span style={{ fontSize:12, fontFamily: T.font.sans, fontWeight:600, color:'var(--text-primary)' }}>{pastWord}</span>}
        <span style={{ fontSize:12, fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', fontWeight:due===0?600:400, color:due===0?'var(--text-primary)':'var(--text-secondary)' }}>
          {pastWord||overdue||due===0||due===1?(C ? C.dueStart(due) : dueTextStart(due)):fmt(event.event_date)}{event.event_time?` · ${event.event_time}`:''}
        </span>
      </div>
        {!bulkMode&&(
          /* ΚΡΥΒΕΤΑΙ Η ΟΨΗ, ΟΧΙ Η ΕΝΕΡΓΕΙΑ: ο κανόνας ζει στην `.cal-ev-act`
             (globals.css): αιώρηση, εστίαση πληκτρολογίου, ανοιχτό μενού, πάντα σε αφή. */
          <div className="cal-ev-act" data-open={menuOpen||undefined} style={{ display:'flex', gap:2, alignItems:'center', margin:'-8px 0' }}>
            <AddToCalendarMenu event={event} onEdit={isAuto?undefined:onEdit} onDelete={onDelete} onOpenChange={setMenuOpen} lead={lead}/>
          </div>
        )}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΣΕΙΡΑ, ΜΙΑ ΓΡΑΜΜΗ
// ─────────────────────────────────────────────────────────────────────────
// Η καρτέλα που εκπροσωπεί ολόκληρο πρόγραμμα δόσεων. Λέει ό,τι θέλει να ξέρει
// κανείς με μια ματιά — τι είναι, πότε είναι η επόμενη, με τι ρυθμό, πόσες
// μένουν και πόσο κάνουν συνολικά — και ανοίγει σε πλήρη ανάλυση με ένα κλικ.
//
// Το ποσό στα δεξιά είναι της ΕΠΟΜΕΝΗΣ δόσης, όχι το σύνολο: αυτό είναι που θα
// φύγει από τον λογαριασμό. Το σύνολο λέγεται με λέξεις από κάτω, ώστε να μη
// μπερδεύεται με το ποσό της γραμμής.
/** Η συχνότητα της σειράς (lib/calendar/series.ts) ως κλειδί του αγγλικού λεξικού. */
const CADENCE_KEY: Record<string, string> = {
  'κάθε μήνα': 'm1', 'κάθε δίμηνο': 'm2', 'κάθε τρίμηνο': 'm3', 'κάθε τετράμηνο': 'm4', 'κάθε εξάμηνο': 'm6', 'κάθε χρόνο': 'm12',
  'κάθε ημέρα': 'd1', 'κάθε εβδομάδα': 'd7', 'κάθε δεύτερη εβδομάδα': 'd14',
}

function SeriesCard({ group, onToggle, onEdit, onDelete, bulkMode, selectedIds, onSelect }: {
  group: SeriesRow<CalEvent> & { kind:'series' }
  onToggle:(e:CalEvent)=>void; onEdit:(e:CalEvent)=>void; onDelete:(id:string)=>void
  bulkMode?:boolean; selectedIds?:Set<string>; onSelect?:(id:string)=>void
}) {
  const C = useAppEn('calendar')
  const [open,setOpen]=useState(false)
  const { lead, rest, count, cadence, lastDate, totalAmount } = group
  return (
    <div style={{ display:'flex', flexDirection:'column', gap: 8 }}>
      {/* Στο τηλέφωνο η σειρά μπαίνει στο ίδιο πλέγμα με τα γεγονότα: σύμβολο
          επανάληψης στη θέση της κουκκίδας, η επόμενη ημερομηνία, ο τίτλος (που
          ανοίγει την ανάλυση) και το ποσό της επόμενης δόσης. */}
      <div className="cal-ev cal-ev--series">
        <span className="cal-ev-lead cal-ev-ser" title={C ? C.card.series : 'Επαναλαμβανόμενη σειρά'}>
          <Repeat size={9}/>
        </span>
        <span className="cal-ev-date">{fmt(lead.event_date)}</span>
        <div className="cal-ev-main">
          {/* ΙΔΙΑ ΑΠΟΦΑΣΗ ΜΕ ΤΗΝ EventCard: η αποκοπή δηλώνεται με `.po-elide`. */}
          <button type="button" className="cal-ev-ttl-btn" onClick={()=>setOpen(o=>!o)} aria-expanded={open}>
            <span className="po-elide cal-ev-ttl">{C ? C.eventTitle(lead) : lead.title}</span>
          </button>
          <p className="cal-ev-meta" style={{ fontSize: 'var(--fs-note)', fontFamily: T.font.sans, color:'var(--text-tertiary)', margin:'3px 0 0' }}>
            {metaLine(...(C ? [cadence ? C.cadence[CADENCE_KEY[cadence] ?? ''] ?? cadence : null, C.card.next(fmt(lead.event_date)), C.card.until(count, fmt(lastDate))] : [cadence, `επόμενη ${fmt(lead.event_date)}`, `${count} συνολικά έως ${fmt(lastDate)}`]))}
            {/* Η «·» δεν μένει στην άκρη της γραμμής (lib/ui/metaLine.ts). */}
            {totalAmount!=null&&<>{C ? C.card.total : '\u00a0·\u00a0σύνολο '}<span style={{ fontVariantNumeric:'tabular-nums' }}>{fe(totalAmount)}</span></>}
          </p>
        </div>
        <span className="cal-ev-amt">{lead.amount!=null ? fe(lead.amount) : ''}</span>
        <div className="cal-ev-side">
          <button onClick={()=>setOpen(o=>!o)} aria-expanded={open}
            style={{ flexShrink:0, display:'flex', alignItems:'center', gap:6, height:T.h.sm, padding:'0 11px', borderRadius:T.radius.pill, border:'1px solid var(--border-subtle)', background:'var(--bg-elevated)', color:'var(--text-secondary)', fontSize:12, fontFamily: T.font.sans, cursor:'pointer', whiteSpace:'nowrap' }}>
            {C ? (open ? C.card.collapse : C.card.expand) : open?'Σύμπτυξη':'Ανάλυση'}
            <ChevronDown size={12} style={{ transform:open?'rotate(180deg)':'none', transition:'transform 0.2s' }}/>
          </button>
        </div>
      </div>
      {open&&(
        <div style={{ display:'flex', flexDirection:'column', gap: 8, paddingLeft: T.sp.lg, borderLeft:'1px solid var(--border-subtle)', marginLeft: 8 }}>
          {[lead,...rest].map(e=>(
            <EventCard key={e.id} event={e} onToggleStatus={onToggle} onEdit={onEdit} onDelete={onDelete}
              selected={selectedIds?.has(e.id)} onSelect={onSelect} bulkMode={bulkMode}/>
          ))}
        </div>
      )}
    </div>
  )
}

export function Section({ title, color, events, onToggle, onEdit, onDelete, collapsed=false, desc=false, bulkMode, selectedIds, onSelect }: {
  title:string; color:string; events:CalEvent[]; onToggle:(e:CalEvent)=>void; onEdit:(e:CalEvent)=>void; onDelete:(id:string)=>void
  collapsed?:boolean; desc?:boolean; bulkMode?:boolean; selectedIds?:Set<string>; onSelect?:(id:string)=>void
}) {
  const [open,setOpen]=useState(!collapsed)
  const sorted=[...events].sort((a,b)=>desc?b.event_date.localeCompare(a.event_date):a.event_date.localeCompare(b.event_date))
  // ═══ ΕΚΑΤΟΝ ΔΕΚΑΕΝΝΕΑ ΓΡΑΜΜΕΣ ΠΟΥ ΕΛΕΓΑΝ ΤΟ ΙΔΙΟ ══════════════════════════
  // Ένα δάνειο εικοσαετίας γράφει μία εγγραφή ανά δόση. Στην «Αργότερα» αυτό
  // γινόταν εκατόν δεκαεννέα διαδοχικές, πανομοιότυπες γραμμές «Δόση δανείου ·
  // 751,00€» και ό,τι άλλο είχε το ημερολόγιο —μια λήξη μίσθωσης, ένας
  // έλεγχος λέβητα— θαβόταν από κάτω. Στη μαζική επιλογή, το πρώτο πράγμα που
  // έβλεπε ο χρήστης ήταν εκατό κουτάκια για το ίδιο δάνειο.
  //
  // Οι εγγραφές μένουν στη βάση μία-μία, γιατί καθεμιά πληρώνεται χωριστά. Εδώ
  // εμφανίζονται σαν αυτό που είναι: μία σειρά, με «Ανάλυση» για όποιον τη θέλει.
  const rows=groupSeries(sorted)
  const shown=rows.reduce((n,r)=>n+rowCount(r),0)
  // ΕΝΟΤΗΤΑ ΤΟΥ ΣΥΣΤΗΜΑΤΟΣ «ΧΑΡΤΙ»: κανόνας μελανιού, ετικέτα 11px σε κεφαλαία με
  // το πλήθος της, οι γραμμές από κάτω. Το «Ληξιπρόθεσμα» κρατά το αρνητικό
  // μελάνι στην ετικέτα του· οι υπόλοιπες ομάδες δεν χρειάζονται χρώμα.
  return (
    <section className="ds-sec cal-sec">
      <button type="button" className="ds-sec-head cal-sec-head" aria-expanded={open} onClick={()=>setOpen(o=>!o)}>
        <span className="ds-label" style={{ color: color==='var(--negative)' ? color : undefined }}>{title} <span className="ds-count">{shown}</span></span>
        <ChevronDown size={14} aria-hidden="true" className="cal-sec-chev" style={{ transform:open?'rotate(180deg)':'none' }}/>
      </button>
      {open&&(
        <div className="cal-sec-list">
          {rows.map(r=>r.kind==='series'
            ?<SeriesCard key={r.key} group={r} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete}
               bulkMode={bulkMode} selectedIds={selectedIds} onSelect={onSelect}/>
            :<EventCard key={r.event.id} event={r.event} onToggleStatus={onToggle} onEdit={onEdit} onDelete={onDelete}
               selected={selectedIds?.has(r.event.id)} onSelect={onSelect} bulkMode={bulkMode} inOverdue={color==='var(--negative)'}/>
          )}
        </div>
      )}
    </section>
  )
}
