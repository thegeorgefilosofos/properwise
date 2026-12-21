'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΑΝΤΟΧΗ ΔΟΣΗΣ: ΣΤΗΛΕΣ ΜΕ ΟΡΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Ζούσε στο loan/calc/charts.tsx. Είναι το ένα γράφημα «πόσο το καθένα» με
// γραμμή ορίου: η στήλη ως το όριο ουδέτερη, το κομμάτι που το ξεπερνά στο
// --stress-over, με λέξη δίπλα στο χρώμα. Μετακόμισε στο κοινό σύστημα
// (21/12/2026) ώστε κάθε SVG γραφήματος να ζει σε έναν φάκελο: οι οδηγοί είναι
// πλέον η γραμμή-χάρακας (`HAIRLINE`) όπως σε κάθε άλλο γράφημα.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useRef } from 'react'
import { T, feWhole } from '@/components/Theme'
import { HAIRLINE } from '@/components/tokens'
import { niceTicks } from '../LoanShared'
import { useChartWidth } from '@/app/hooks/useChartWidth'
import { useAppEn } from '@/lib/i18n/appEn'

/** Σενάριο με ΣΥΝΟΛΙΚΟ επιτόκιο, όχι άνοδο: «6% συνολικό», ποτέ «+6%». */
export const absoluteRateLabel = (pct: string): string => `${pct} συνολικό`

// ── Bespoke SVG: αντοχή δόσης σε άνοδο επιτοκίου, διαδραστικό ──
export function StressBars({stress,limit,INC,fmt,fmtPct,fmtPct1}:{stress:{label:string;rate:number;monthly:number}[];limit:number;INC:number;fmt:(n:number)=>string;fmtPct:(n:number)=>string;fmtPct1:(n:number)=>string}) {
  const LN = useAppEn('loan');
  const [hi,setHi]=useState<number|null>(null)
  const wrapRef=useRef<HTMLDivElement>(null)
  const [svgRef,W]=useChartWidth(620)
  // ═══ ΤΟ ΓΡΑΦΗΜΑ ΜΕ ΤΟ ΣΥΣΤΗΜΑ ΤΗΣ ΑΡΧΙΚΗΣ (10/12/2026) ═══════════════════
  // Ο ιδιοκτήτης απέρριψε την πρώτη εκδοχή: ροζ διαβάθμιση, «Όριο δόσης» πάνω
  // σε στήλη, η τιμή της χειρότερης πάνω στην ετικέτα του άξονα. Τώρα:
  //   · επίπεδα χρώματα· ουδέτερο μέσα στο όριο, --negative πάνω από αυτό,
  //   · ο άξονας αριστερά, με στρογγυλά σκαλιά και χωρίς το σκαλί του μέγιστου
  //     (το λέει ήδη η ετικέτα της χειρότερης στήλης),
  //   · το όριο διακεκομμένο 1px με την ετικέτα του στη δεξιά άκρη, πάνω από
  //     τη γραμμή, σε δικό της περιθώριο έξω από τις στήλες,
  //   · ετικέτες τιμής στη σημερινή και στη χειρότερη στήλη, που δεν αγγίζουν
  //     ούτε στήλη ούτε γραμμή ούτε η μία την άλλη.
  const H0=184,padT=22,padB0=26
  const top=Math.max(...stress.map(s=>s.monthly), limit, 1)
  const ticks=niceTicks(top).ticks
  const tw=(t:string)=>t.length*6.6
  // ΚΑΘΕ ΣΤΗΛΗ ΜΕ ΤΗΝ ΕΤΙΚΕΤΑ ΤΗΣ (αξιολόγηση #745). Η κρυφή ετικέτα έκανε το γράφημα να
  // μοιάζει σπασμένο. Στον άξονα σύντομες: «Σήμερα», «+1» για άνοδο μονάδων, «6%» για
  // συνολικό επιτόκιο· το νόημα λέγεται μία φορά κάτω από το γράφημα και οι πλήρεις
  // ετικέτες μένουν στον πίνακα, στο πλαίσιο και στην περιγραφή. Αν δύο γειτονικές δεν
  // χωρούν στην ίδια σειρά, εναλλάσσονται σε δύο σειρές: καμία δεν κρύβεται. Η απόφαση
  // παίρνεται με το πλάτος του σχεδίου, που δεν εξαρτάται από το ύψος.
  const xText=(i:number)=>{ const l=stress[i].label; if(i===0) return LN ? LN.today : 'Σήμερα'; const up=/^\+([\d.,]+)\s*%$/.exec(l); if(up) return `+${up[1]}`; const abs=/^([\d.,]+\s*%)/.exec(l); return abs?abs[1].replace(/\s+/g,''):l }
  const limitTextW=limit>0?[LN ? LN.instalmentLimit : 'Όριο δόσης', feWhole(limit)]:[]
  const padLx=4+Math.ceil(Math.max(...ticks.map(v=>feWhole(v).length),1)*6.6)+10
  const padRx=limit>0?Math.ceil((W<480?Math.max(...limitTextW.map(t=>t.length)):limitTextW.join(' ').length)*6.4)+10:6
  const stepX=(W-padLx-padRx)/Math.max(1,stress.length)
  const xAt=(i:number)=>{ const w=tw(xText(i)); const c0=padLx+i*stepX+stepX/2; const c=Math.max(w/2,Math.min(W-w/2,c0)); return {c,l:c-w/2,r:c+w/2} }
  const stagger=stress.some((_,i)=>i>0&&xAt(i-1).r+6>xAt(i).l)
  const H=H0+(stagger?14:0), padB=padB0+(stagger?14:0)
  const maxV=Math.max(top*1.16, ticks[ticks.length-1] ?? top)
  const plotH=H-padT-padB, base=padT+plotH
  const Y=(v:number)=> padT+(1-v/maxV)*plotH
  // Το πολύ τρία σκαλιά (μηδέν και δύο ενδιάμεσα), κανένα κοντά στο όριο.
  const grid=ticks.filter(v=>v<=maxV&&(limit<=0||Math.abs(Y(v)-Y(limit))>=14)).filter((_,i,a)=>a.length<=3||i%Math.ceil(a.length/3)===0)
  // Οι ετικέτες του άξονα αρχίζουν 4 εικονοστοιχεία μέσα από την άκρη της κάρτας
  // (στα 320 το «1.000€» ακουμπούσε το περίγραμμα). Πλάτος ≈ 6,6 ανά χαρακτήρα.
  const AXIS_X=4
  const padL=AXIS_X+Math.ceil(Math.max(...grid.map(v=>feWhole(v).length),1)*6.6)+10
  const narrow=W<480
  const limitText=[LN ? LN.instalmentLimit : 'Όριο δόσης', feWhole(limit)]
  // Το περιθώριο του ορίου: όσο η ετικέτα του (σε δύο γραμμές όταν η οθόνη είναι στενή).
  const padR=limit>0 ? Math.ceil((narrow?Math.max(...limitText.map(t=>t.length)):limitText.join(' ').length)*6.4)+10 : 6
  const plotW=W-padL-padR
  const step=plotW/stress.length, bw=Math.min(40, step*0.56)
  const cx=(i:number)=> padL+i*step+step/2
  const anyOver=limit>0&&stress.some(s=>s.monthly>limit)
  const worst=stress.reduce((w,s,i)=>s.monthly>stress[w].monthly?i:w,0)
  // Ετικέτα τιμής: πάνω από τη στήλη, μέσα στο σχέδιο. Αν θα έκοβε τη γραμμή
  // του ορίου, ανεβαίνει πάνω από αυτήν· αν θα έπεφτε στην άλλη ετικέτα, ανεβαίνει μία σειρά.
  // Οι ετικέτες του άξονα πιάνουν ήδη θέση: καμία τιμή δεν πέφτει πάνω τους.
  const placed:{l:number;r:number;y:number}[]=grid.map(gv=>({l:AXIS_X,r:padL-6,y:Y(gv)+3.5}))
  const valueAt=(i:number)=>{
    const t=fmt(stress[i].monthly), w=tw(t), c=cx(i)
    let y=Y(stress[i].monthly)-6
    if(limit>0&&y>Y(limit)-3&&y-11<Y(limit)+3) y=Y(limit)-6
    // Κεντραρισμένη στη στήλη της· μόνο στην άκρη του σχεδίου μετακινείται για να χωρέσει.
    const l=Math.max(2,Math.min(c-w/2,W-w-2))
    for(const p of placed) if(l<p.r+6&&l+w>p.l-6&&Math.abs(y-p.y)<13) y=p.y-14
    y=Math.max(11,y)
    placed.push({l,r:l+w,y})
    return {x:l,y,textAnchor:'start' as const,t}
  }
  const labels=[0,...(worst!==0?[worst]:[])].map(valueAt)
  const locate=(clientX:number)=>{
    const el=wrapRef.current; if(!el)return
    const r=el.getBoundingClientRect()
    const xv=((clientX-r.left)/r.width)*W
    setHi(Math.max(0,Math.min(stress.length-1,Math.floor((xv-padL)/step))))
  }
  const leftPct=hi!=null?Math.max(15,Math.min(80,(cx(hi)/W)*100)):0
  const summary=`${LN ? LN.instalmentResilienceToA : 'Αντοχή δόσης σε άνοδο επιτοκίου'}: ${stress.map(s=>`${s.label} ${fmt(s.monthly)}`).join(', ')}${limit>0?`. ${limitText.join(' ')}`:''}`
  const neutral='color-mix(in srgb, var(--text-tertiary) 55%, transparent)'
  // Το χρώμα του «πάνω από το όριο» είναι μεταβλητή θέματος (app/globals.css): στο
  // σκοτεινό το ανοιχτό αρνητικό χανόταν δίπλα στις ουδέτερες στήλες.
  const overTint='var(--stress-over)'
  return (
    // ΤΟ ΣΧΕΔΙΟ ΩΣ ~640 ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ (αξιολόγηση #745): στα 1440 έξι στήλες
    // απλώνονταν σε όλη την κάρτα, σαράντα εικονοστοιχεία η καθεμία σε κενό διακοσίων.
    <div ref={wrapRef} data-chart="stress" style={{position:'relative',width:'100%',maxWidth:760,touchAction:'pan-y',cursor:'crosshair'}}
      onPointerMove={e=>locate(e.clientX)} onPointerDown={e=>locate(e.clientX)} onPointerLeave={e=>{ if(e.pointerType==='mouse') setHi(null) }}
      tabIndex={0} role="group" aria-label={LN ? LN.instalmentResilienceToA : 'Αντοχή δόσης σε άνοδο επιτοκίου'}
      onFocus={()=>setHi(h=>h??0)} onBlur={()=>setHi(null)}
      onKeyDown={e=>{ const k=e.key; const last=stress.length-1; const cur=hi??0
        const next=k==='ArrowRight'?Math.min(last,cur+1):k==='ArrowLeft'?Math.max(0,cur-1):k==='Home'?0:k==='End'?last:k==='Escape'?null:undefined
        if(next===undefined) return; e.preventDefault(); setHi(next) }}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{display:'block'}} role="img" aria-label={summary}>
        {grid.map((gv,i)=>(<g key={i}><line x1={padL} y1={Y(gv)} x2={padL+plotW} y2={Y(gv)} stroke={gv===0?'var(--chart-axis)':HAIRLINE} strokeWidth="1"/><text x={AXIS_X} y={Y(gv)+3.5} textAnchor="start" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.num,fill:'var(--text-tertiary)',fontVariantNumeric:'tabular-nums'}}>{feWhole(gv)}</text></g>))}
        {stress.map((s,i)=>{
          const over=limit>0&&s.monthly>limit
          const active=hi===i
          return (
            <g key={i}>
              {active&&<rect x={cx(i)-step/2} y={padT} width={step} height={plotH} fill="var(--text-primary)" fillOpacity="0.04"/>}
              {/* Πάνω από το όριο: ουδέτερη βάση ως το όριο και ανοιχτό αρνητικό μόνο
                  για το κομμάτι που το ξεπερνά. Με όλες τις στήλες πάνω από το όριο,
                  η γραμμή του διαβάζεται ακόμη: ό,τι είναι κάτω της μένει ουδέτερο. */}
              <rect x={cx(i)-bw/2} y={over?Y(limit):Y(s.monthly)} width={bw} height={base-(over?Y(limit):Y(s.monthly))} rx={!over&&bw>=16?2:0} fill={neutral}/>
              {over&&<rect x={cx(i)-bw/2} y={Y(s.monthly)} width={bw} height={Y(limit)-Y(s.monthly)} rx={bw>=16?2:0} fill={overTint} data-over=""/>}
              {/* Κάτω από τη στήλη του· μόνο όταν δεν χωρά μετακινείται ως την άκρη. */}
              <text x={Math.max(tw(xText(i))/2,Math.min(W-tw(xText(i))/2,cx(i)))} y={stagger&&i%2===0?H-22:H-8} data-x={i}
                textAnchor="middle"
                style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.sans,fill:active||i===0?'var(--text-primary)':'var(--text-tertiary)',fontWeight:active||i===0?600:400}}>{xText(i)}</text>
            </g>
          )
        })}
        {limit>0&&(<g>
          <line x1={padL} y1={Y(limit)} x2={W-2} y2={Y(limit)} stroke="var(--negative)" strokeWidth="1" strokeDasharray="4 3"/>
          <text x={W-2} y={narrow?Y(limit)-18:Y(limit)-6} textAnchor="end" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.sans,fill:'var(--negative)',fontWeight:600,fontVariantNumeric:'tabular-nums'}}>
            {narrow
              ? <><tspan x={W-2}>{limitText[0]}</tspan><tspan x={W-2} dy="12">{limitText[1]}</tspan></>
              : limitText.join(' ')}
          </text>
        </g>)}
        {labels.map((l,k)=>(
          <text key={k} x={l.x} y={l.y} textAnchor={l.textAnchor} style={{fontSize:'var(--fs-xs)',fontFamily:T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:600,fill:limit>0&&stress[k===0?0:worst].monthly>limit?'var(--negative)':'var(--text-primary)'}}>{l.t}</text>
        ))}
        <line x1={padL} y1={base} x2={padL+plotW} y2={base} stroke="var(--border-default)" strokeWidth="1"/>
      </svg>
      {/* ΤΟ ΥΠΟΜΝΗΜΑ ΜΕ ΤΑ ΧΡΩΜΑΤΑ ΤΩΝ ΣΤΗΛΩΝ: ουδέτερο μέσα στο όριο, --negative πάνω. */}
      {limit>0&&(
        <div style={{display:'flex',flexWrap:'wrap',gap:'4px 16px',marginTop:6,paddingLeft:padL,fontSize:'var(--fs-xs)',fontFamily:T.font.sans,color:'var(--text-secondary)'}}>
          <span style={{display:'inline-flex',alignItems:'center',gap:6}}><span aria-hidden style={{width:10,height:10,borderRadius:T.radius.hair,background:neutral}}/>{LN ? LN.withinTheInstalmentLimit : 'Μέσα στο όριο δόσης'}</span>
          {anyOver&&<span style={{display:'inline-flex',alignItems:'center',gap:6}}><span aria-hidden style={{width:10,height:10,borderRadius:T.radius.hair,background:overTint}}/>{LN ? LN.aboveTheInstalmentLimit : 'Πάνω από το όριο δόσης'}</span>}
        </div>
      )}
      {/* ΤΙ ΛΕΝΕ ΟΙ ΣΥΝΤΟΜΕΣ ΕΤΙΚΕΤΕΣ, ΜΙΑ ΦΟΡΑ. */}
      <p style={{margin:'6px 0 0',paddingLeft:padL,fontSize:'var(--fs-xs)',fontFamily:T.font.sans,color:'var(--text-tertiary)'}}>{LN ? LN.stressAxis : 'Επιτόκιο: «+1» είναι άνοδος μίας μονάδας, «6%» το συνολικό επιτόκιο.'}</p>
      {/* Η ΠΗΓΗ ΚΑΤΩ ΑΠΟ ΤΟ ΓΡΑΦΗΜΑ: από πού βγαίνει το όριο. */}
      {limit>0&&INC>0&&<p style={{margin:'6px 0 0',paddingLeft:padL,fontSize:'var(--fs-xs)',fontFamily:T.font.sans,color:'var(--text-tertiary)',fontVariantNumeric:'tabular-nums'}}>{LN ? LN.stressSource(fmtPct1(limit/INC*100), fmt(INC)) : `Όριο: ${fmtPct1(limit/INC*100)} του μηνιαίου εισοδήματος ${fmt(INC)}`}</p>}
      {hi!=null&&(()=>{
        const s=stress[hi], diff=s.monthly-stress[0].monthly, dti=INC>0?(s.monthly/INC)*100:0, over=limit>0&&s.monthly>limit
        return (
          <div style={{position:'absolute',top:0,left:`${leftPct}%`,transform:'translateX(-50%)',pointerEvents:'none',background:'var(--bg-surface)',border:'1px solid var(--border-default)',borderRadius:10,padding:'8px 11px',boxShadow:'var(--shadow-lg)',whiteSpace:'nowrap' as const,minWidth:150}}>
            <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginBottom: 4,fontFamily: T.font.sans,textAlign:'center' as const}}>{s.label} · {fmtPct(s.rate)}</p>
            <div style={{display:'flex',alignItems:'center',gap:14,marginBottom: 4}}>
              <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.instalmentAMonth : 'Δόση τον μήνα'}</span>
              <span style={{fontSize: 'var(--fs-base)',color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:700,marginLeft:'auto'}}>{fmt(s.monthly)}</span>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:14,marginBottom: 4}}>
              <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.increase : 'Αύξηση'}</span>
              <span style={{fontSize:12,color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:600,marginLeft:'auto'}}>{hi===0?fmt(0):diff>=0?`+${fmt(diff)}`:`-${fmt(-diff)}`}</span>
            </div>
            {/* ══ ΤΟ «ΠΑΝΩ ΑΠΟ ΤΟ ΟΡΙΟ» ΥΠΟΛΟΓΙΖΟΤΑΝ ΚΑΙ ΔΕΝ ΦΑΙΝΟΤΑΝ ═════════
                Το `over` (δόση > όριο αντοχής) υπολογιζόταν σε κάθε άγγιγμα και
                δεν το διάβαζε καμία γραμμή. Το γράφημα ζωγραφίζει διακεκομμένη
                «Όριο δόσης» — άρα το όριο ΕΧΕΙ νόημα — αλλά το πλαίσιο έδειχνε το
                σενάριο που το ξεπερνά με το ίδιο ακριβώς χρώμα με ένα που δεν
                το ξεπερνά. Ο χρήστης έσερνε το δάχτυλο πάνω σε τέσσερα σενάρια
                επιτοκίου για να δει ΑΚΡΙΒΩΣ αυτό: πού σπάει. */}
            <div style={{display:'flex',alignItems:'center',gap:14,paddingTop: 4,marginTop:2,borderTop:'1px solid var(--border-subtle)'}}>
              <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.instalmentToIncome : 'Δόση προς εισόδημα'}</span>
              <span style={{fontSize: 'var(--fs-base)',color:over?'var(--negative)':'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:700,marginLeft:'auto'}}>{fmtPct1(dti)}</span>
            </div>
            {over&&(
              <p style={{fontSize: 'var(--fs-xs)',color:'var(--negative)',fontFamily: T.font.sans,marginTop:6,fontWeight:600,textAlign:'center' as const}}>{LN ? LN.aboveTheInstalmentLimit : 'Πάνω από το όριο δόσης'}</p>
            )}
          </div>
        )
      })()}
    </div>
  )
}
