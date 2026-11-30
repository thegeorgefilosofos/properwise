'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΜΙΚΡΑ ΚΟΜΜΑΤΙΑ ΤΟΥ ΗΜΕΡΟΛΟΓΙΟΥ: ΣΥΜΒΟΥΛΗ ΚΑΙ ΤΕΛΕΙΑ ΚΑΤΑΣΤΑΣΗΣ
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { T } from '@/components/Theme'
import { type EventStatus, STATUSES } from './model'
import { cssRect, cssViewW } from '@/lib/core/cssZoom'

// Google-style tooltip — portal ώστε να ΜΗΝ κόβεται από overflow (π.χ. στα κελιά του μήνα).
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ `inline-flex` ΤΟΥ TOOLTIP ΕΙΝΑΙ ΠΟΥ ΕΣΠΑΣΕ ΤΙΣ ΜΠΑΡΕΣ ΔΙΑΜΟΝΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Το περιτύλιγμα είναι σωστό για ό,τι τυλίγει μέχρι σήμερα: ένα εικονίδιο, ένα
// σήμα, ένα κουμπί — πράγματα που ΠΡΕΠΕΙ να έχουν το πλάτος του περιεχομένου
// τους. Για κάτι που πρέπει να ΓΕΜΙΣΕΙ τον χώρο του όμως, το `inline-flex`
// είναι παγίδα: το παιδί γίνεται στοιχείο ευέλικτου δοχείου και ένα
// `width:'100%'` επάνω του μετρά το 100% ΤΟΥ ΙΔΙΟΥ του περιεχομένου. Δηλαδή
// κυκλικά: πλάτος όσο το κείμενο, όσο μεγάλο κι αν είναι το δοχείο.
//
// Γι' αυτό η κράτηση τεσσάρων νυχτών φαινόταν σαν ένα χάπι, τρία κενά κελιά και
// μια γραμμούλα. Το `fill` το λύνει ρητά, χωρίς να αλλάξει τίποτα στις
// υπόλοιπες τριάντα χρήσεις.
// ΜΕ `content` Η ΕΠΕΞΗΓΗΣΗ ΕΧΕΙ ΣΧΗΜΑ (EventDetails): πλατύτερη, με γραμμές
// αντί για ένα κομμάτι κείμενο. Ανοίγει και με την εστίαση του πληκτρολογίου.
export function Tooltip({ text, children, fill, content }: { text: string; children: React.ReactNode; fill?: boolean; content?: React.ReactNode }) {
  const [show, setShow] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left:number; top:number; below:boolean }>({ left:0, top:0, below:false })
  const W = content ? 320 : 280
  // Η ΤΟΠΟΘΕΤΗΣΗ ΖΕΙ ΜΕΣΑ ΣΤΟ EFFECT: εξαρτάται από το πλάτος, που αλλάζει με
  // το `content`, οπότε το πλάτος είναι δηλωμένη εξάρτηση και όχι κλειστή τιμή.
  useEffect(()=>{
    if(!show)return
    const place = () => { const el=ref.current; if(!el)return; const r=cssRect(el); const below=r.top<170; const cx=r.left+r.width/2; const left=Math.max(8+W/2, Math.min(cx, cssViewW()-8-W/2)); setPos({ left, top: below?r.bottom+8:r.top-8, below }) }
    place()
    window.addEventListener('scroll',place,true); window.addEventListener('resize',place)
    return ()=>{ window.removeEventListener('scroll',place,true); window.removeEventListener('resize',place) }
  },[show, W])
  return (
    <div ref={ref} style={fill?{ display:'flex', width:'100%', height:'100%' }:{ display:'inline-flex' }} onMouseEnter={()=>setShow(true)} onMouseLeave={()=>setShow(false)} onFocus={content?()=>setShow(true):undefined} onBlur={content?()=>setShow(false):undefined}>
      {children}
      {show && (content || text) && createPortal(
        <div role={content ? 'tooltip' : undefined} style={{ position:'fixed', left:pos.left, top:pos.top, transform:`translate(-50%, ${pos.below?'0':'-100%'})`, background:'var(--bg-elevated)', border:'1px solid var(--border-default)', borderRadius: content ? T.radius.popup : T.radius.chip, padding: content ? '12px 14px' : '9px 13px', fontSize:12, lineHeight:1.5, color:'var(--text-primary)', fontFamily: T.font.sans, zIndex:3000, pointerEvents:'none', width:W, maxWidth:'calc(calc(100vw / var(--zoom, 1)) - 16px)', whiteSpace: content ? undefined : 'pre-wrap' as const, boxShadow:'var(--elev-3)' }}>
          {content ?? text}
        </div>, document.body)}
    </div>
  )
}

export function StatusDot({ status }: { status: EventStatus }) {
  const s = STATUSES[status]
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4, fontSize:12, fontFamily: T.font.sans, color:s.color, letterSpacing:'0.25px' }}>
      <span style={{ width:6, height:6, borderRadius: T.radius.pill, background:s.color, display:'inline-block', flexShrink:0 }}/>
      {s.label}
    </span>
  )
}
