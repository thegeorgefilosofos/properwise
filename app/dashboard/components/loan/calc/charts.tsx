'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΓΡΑΦΗΜΑΤΑ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ ΔΑΝΕΙΟΥ: DONUT ΚΕΦΑΛΑΙΟΥ, ΣΤΗΛΕΣ ΑΠΟΣΒΕΣΗΣ,
// ΣΩΡΕΥΤΙΚΟΙ ΤΟΚΟΙ, ΑΓΟΡΑ Η ΕΝΟΙΚΙΑΣΗ, ΑΝΤΟΧΗ ΔΟΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Χειροποίητα SVG με δικό τους δείκτη (ποντίκι ή δάχτυλο). Ζούσαν στο
// TabLoanCalculator.tsx· παίρνουν μόνο τα σημεία και τον μορφοποιητή τους.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useRef } from 'react'
import { T, feWhole } from '@/components/Theme'
import { fpRate } from '@/lib/core/format'
import { axisGutter, niceTicks } from '../../LoanShared'
import { useChartWidth } from '@/app/hooks/useChartWidth'
import { useAppEn } from '@/lib/i18n/appEn'

// ── Bespoke SVG: donut κατανομής κεφαλαίου/τόκων (αισθητική «2050», μονόχρωμη) ──
// ΤΟ viewBox ΗΤΑΝ 136 ΚΑΙ ΤΟ ΠΛΑΤΟΣ 128: συντελεστής 0,94 χωρίς κανέναν λόγο,
// που έγραφε τη λέξη «ΚΕΦΑΛΑΙΟ» στα 10,3 αντί για 11. Οι δύο αριθμοί λένε τώρα
// το ίδιο πράγμα, οπότε κάθε μέγεθος μέσα στο donut είναι αυτό που γράφεται.
export function AmortDonut({principal,interest}:{principal:number;interest:number}) {
  const LN = useAppEn('loan');
  const total = Math.max(1, principal+interest)
  const pFrac = principal/total
  const R=52, sw=15, C=2*Math.PI*R
  const pLen = C*pFrac
  return (
    <svg viewBox="0 0 136 136" width="136" height="136" role="img" aria-label={(LN ? LN.splitPrincipalInterest(fpRate(Math.round(pFrac*100)), fpRate(Math.round((1-pFrac)*100))) : `Κατανομή: ${fpRate(Math.round(pFrac*100))} κεφάλαιο, ${fpRate(Math.round((1-pFrac)*100))} τόκοι`)} style={{flexShrink:0}}>
      <defs>
        <linearGradient id="donutCap" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.95"/>
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.6"/>
        </linearGradient>
        <filter id="donutShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="var(--text-primary)" floodOpacity="0.15"/>
        </filter>
      </defs>
      <circle cx="68" cy="68" r={R} fill="none" stroke="var(--text-tertiary)" strokeOpacity="0.22" strokeWidth={sw}/>
      <circle cx="68" cy="68" r={R} fill="none" stroke="url(#donutCap)" strokeWidth={sw} strokeLinecap="round"
        strokeDasharray={`${pLen} ${C-pLen}`} transform="rotate(-90 68 68)" filter="url(#donutShadow)"/>
      <text x="68" y="63" textAnchor="middle" style={{fontSize:22,fontWeight:700,fontFamily: T.font.sans,fill:'var(--text-primary)',fontVariantNumeric:'tabular-nums'}}>{fpRate(Math.round(pFrac*100))}</text>
      <text x="68" y="80" textAnchor="middle" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.sans,fill:'var(--text-tertiary)'}}>{LN ? LN.principal3 : 'Κεφάλαιο'}</text>
    </svg>
  )
}

// ── Bespoke SVG: στοιβαγμένες στήλες ανά έτος — κεφάλαιο (κάτω) / τόκοι (πάνω) ──
// Κάθε στήλη είναι η ετήσια δόση. Η αναλογία μετατοπίζεται σταδιακά από «κυρίως
// τόκοι» σε «κυρίως κεφάλαιο». Καθαρός διαχωρισμός, χωρίς αλληλοκαλύψεις.
export function AmortArea({data,fmt}:{data:{year:string;cap:number;int:number}[];fmt:(n:number)=>string}) {
  const LN = useAppEn('loan');
  const [hi,setHi]=useState<number|null>(null)
  const wrapRef=useRef<HTMLDivElement>(null)
  const [svgRef,W]=useChartWidth(620)
  const H=228,padL=6,padT=16,padB=26
  const n=data.length
  if(n<1) return null
  // Η κλίμακα ως το πρώτο στρογγυλό σκαλί πάνω από τη μεγαλύτερη δόση
  // (LoanShared: `niceTicks`). Ο άξονας γράφει ακέραια ευρώ· τα λεπτά μένουν
  // στο πλαίσιο του δείκτη, όπου διαβάζεται μία συγκεκριμένη στήλη.
  const scale=niceTicks(Math.max(...data.map(d=>d.cap+d.int),1))
  const maxTotal=scale.hi
  const gridLabels=scale.ticks.map(v=>feWhole(v))
  const padR=axisGutter(gridLabels)
  const plotW=W-padL-padR, plotH=H-padT-padB
  const step=plotW/n
  const bw=Math.min(26, step*0.58)
  const cx=(i:number)=> padL + i*step + step/2
  const Y=(v:number)=> padT + (1 - v/maxTotal)*plotH
  const base=padT+plotH
  const r=Math.min(3, bw/2)
  const crossIdx=data.findIndex(d=>d.cap>=d.int)
  const grid=scale.ticks.map((v,i)=>({ y:Y(v), label:gridLabels[i] }))
  const tickEvery=Math.max(1, Math.ceil(n/8))
  const locate=(clientX:number)=>{
    const el=wrapRef.current; if(!el)return
    const r2=el.getBoundingClientRect()
    const xv=((clientX-r2.left)/r2.width)*W
    const i=Math.floor((xv-padL)/step)
    setHi(Math.max(0,Math.min(n-1,i)))
  }
  const leftPct=hi!=null?Math.max(13,Math.min(87,(cx(hi)/W)*100)):0
  return (
    <div ref={wrapRef} style={{position:'relative',width:'100%',touchAction:'pan-y',cursor:'crosshair'}}
      onMouseMove={e=>locate(e.clientX)} onMouseLeave={()=>setHi(null)}
      onTouchStart={e=>locate(e.touches[0].clientX)} onTouchMove={e=>locate(e.touches[0].clientX)} onTouchEnd={()=>setHi(null)}>
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{display:'block'}} role="img" aria-label={LN ? LN.principalAndInterestBy : 'Κατανομή κεφαλαίου και τόκων ανά έτος'}>
      <defs>
        <linearGradient id="barCap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="1"/>
          <stop offset="100%" stopColor="color-mix(in srgb, var(--accent) 78%, transparent)" stopOpacity="1"/>
        </linearGradient>
        <filter id="barLift" x="-30%" y="-20%" width="160%" height="140%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="var(--text-primary)" floodOpacity="0.12"/></filter>
      </defs>
      {/* Γραμμές αναφοράς + ετικέτες αξόνων */}
      {grid.map((g,i)=>(
        <g key={i}>
          <line x1={padL} y1={g.y} x2={W-padR} y2={g.y} stroke="var(--border-subtle)" strokeWidth="1" strokeOpacity={i===0?0.9:0.45}/>
          <text x={W-2} y={g.y+3} textAnchor="end" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.num,fill:'var(--text-tertiary)',fontVariantNumeric:'tabular-nums'}}>{g.label}</text>
        </g>
      ))}
      {/* Στοιβαγμένες στήλες — η δόση ανάβει μπλε στο πέρασμα του δείκτη/δαχτύλου */}
      {data.map((d,i)=>{
        const x=cx(i)-bw/2
        const yTot=Y(d.cap+d.int), yCap=Y(d.cap)
        const capH=Math.max(0,base-yCap)
        const active=hi===i
        return (
          <g key={i}>
            {active&&<rect x={cx(i)-step/2} y={padT} width={step} height={plotH} fill="var(--accent)" fillOpacity="0.06"/>}
            {/* τόκοι (πάνω· στο hover γίνονται πιο έντονο accent) */}
            <path d={`M ${x} ${yCap} L ${x} ${yTot+r} Q ${x} ${yTot} ${x+r} ${yTot} L ${x+bw-r} ${yTot} Q ${x+bw} ${yTot} ${x+bw} ${yTot+r} L ${x+bw} ${yCap} Z`} fill={active?'var(--accent)':'var(--text-tertiary)'} fillOpacity={active?0.4:0.26}/>
            {/* κεφάλαιο (κάτω, accent — πιο φωτεινό στο hover) */}
            {capH>0 && <rect x={x} y={yCap} width={bw} height={capH} fill={active?'var(--accent)':'url(#barCap)'} filter={(active||i===n-1)?'url(#barLift)':undefined}/>}
          </g>
        )
      })}
      <line x1={padL} y1={base} x2={W-padR} y2={base} stroke="var(--border-default)" strokeWidth="1"/>
      {/* Έτος τομής — όπου το κεφάλαιο ξεπερνά τους τόκους */}
      {crossIdx>0&&hi==null&&(
        <g>
          <line x1={cx(crossIdx)} y1={padT} x2={cx(crossIdx)} y2={base} stroke="var(--accent)" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.55"/>
          <text x={cx(crossIdx)} y={padT-4} textAnchor="middle" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.sans,fill:'var(--accent)',fontWeight:600}}>{LN ? LN.year : 'έτος '}{data[crossIdx].year}</text>
        </g>
      )}
      {/* Άξονας x */}
      {data.map((d,i)=> (i%tickEvery===0 || i===n-1) ? (
        <text key={i} x={cx(i)} y={H-8} textAnchor="middle" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.sans,fill:hi===i?'var(--accent)':'var(--text-secondary)',fontWeight:hi===i?700:400}}>{d.year}</text>
      ) : null)}
    </svg>
    {hi!=null&&(
      <div style={{position:'absolute',top:0,left:`${leftPct}%`,transform:'translateX(-50%)',pointerEvents:'none',background:'var(--bg-surface)',border:'1px solid var(--border-default)',borderRadius:10,padding:'8px 11px',boxShadow:'var(--shadow-lg)',whiteSpace:'nowrap' as const}}>
        <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginBottom: 4,fontFamily: T.font.sans,textAlign:'center' as const}}>{LN ? LN.year2 : 'Έτος '}{data[hi].year}</p>
        <div style={{display:'flex',alignItems:'center',gap: 8,marginBottom: 4}}>
          <span style={{width:9,height:9,borderRadius:3,background:'var(--accent)',display:'inline-block'}}/>
          <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.principal3 : 'Κεφάλαιο'}</span>
          <span style={{fontSize:12,color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:600,marginLeft:'auto'}}>{fmt(data[hi].cap)}</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap: 8,marginBottom: 4}}>
          <span style={{width:9,height:9,borderRadius:3,background:'var(--text-tertiary)',opacity:0.5,display:'inline-block'}}/>
          <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.interest3 : 'Τόκοι'}</span>
          <span style={{fontSize:12,color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:600,marginLeft:'auto'}}>{fmt(data[hi].int)}</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:14,paddingTop: 4,marginTop:2,borderTop:'1px solid var(--border-subtle)'}}>
          <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.yearlyInstalment : 'Ετήσια δόση'}</span>
          <span style={{fontSize: 'var(--fs-base)',color:'var(--accent)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:700,marginLeft:'auto'}}>{fmt(data[hi].cap+data[hi].int)}</span>
        </div>
      </div>
    )}
    </div>
  )
}

// ── Bespoke SVG: δύο σωρευτικές γραμμές, διαδραστικές (δείκτης ή άγγιγμα) ──
// Περιηγήσου πάνω στο γράφημα με τον κέρσορα ή το δάχτυλο για να δεις κάθε έτος.
// Σημείο γραφήματος: ένα κλειδί άξονα και δύο αριθμητικές σειρές με ονόματα που
// δίνει ο καλών. Ήταν `any[]`, δηλαδή ένα λάθος `keyA` δεν θα φαινόταν ποτέ.
export type SeriesPoint = Record<string, string | number>;
export function DualLine({data,keyA,keyB,fmt}:{data:SeriesPoint[];keyA:string;keyB:string;fmt:(n:number)=>string}) {
  const LN = useAppEn('loan');
  const [hi,setHi]=useState<number|null>(null)
  const wrapRef=useRef<HTMLDivElement>(null)
  const [svgRef,W]=useChartWidth(620)
  const H=200,padL=8,padT=18,padB=28
  const n=data.length
  if(n<2) return null
  // Οι δύο σειρές είναι αριθμητικές· η ετικέτα του άξονα είναι κείμενο. Η
  // ανάγνωση περνά από εδώ ώστε το συμβόλαιο να λέγεται μία φορά.
  const v=(d:SeriesPoint,k:string)=>Number(d[k])||0
  const vals=data.flatMap(d=>[v(d,keyA),v(d,keyB)])
  const scale=niceTicks(Math.max(...vals,1))
  const maxV=scale.hi
  const padR=axisGutter(scale.ticks.map(t=>feWhole(t)))
  const X=(i:number)=> padL + (i/(n-1))*(W-padL-padR)
  const Y=(v:number)=> padT + (1 - v/maxV)*(H-padT-padB)
  const path=(k:string)=> data.map((d,i)=>`${i===0?'M':'L'} ${X(i)} ${Y(v(d,k))}`).join(' ')
  const areaA=`M ${X(0)} ${Y(0)} `+data.map((d,i)=>`L ${X(i)} ${Y(v(d,keyA))}`).join(' ')+` L ${X(n-1)} ${Y(0)} Z`
  const grid=scale.ticks.map(t=>({y:Y(t),label:feWhole(t)}))
  const locate=(clientX:number)=>{
    const el=wrapRef.current; if(!el)return
    const r=el.getBoundingClientRect()
    const xv=((clientX-r.left)/r.width)*W
    const i=Math.round((xv-padL)/((W-padL-padR)/(n-1)))
    setHi(Math.max(0,Math.min(n-1,i)))
  }
  const leftPct=hi!=null?Math.max(11,Math.min(89,(X(hi)/W)*100)):0
  return (
    <div ref={wrapRef} style={{position:'relative',width:'100%',touchAction:'pan-y',cursor:'crosshair'}}
      onMouseMove={e=>locate(e.clientX)} onMouseLeave={()=>setHi(null)}
      onTouchStart={e=>locate(e.touches[0].clientX)} onTouchMove={e=>locate(e.touches[0].clientX)} onTouchEnd={()=>setHi(null)}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{display:'block'}} role="img" aria-label={LN ? LN.cumulativeInterestComparedOver : 'Σύγκριση σωρευτικών τόκων στη διάρκεια'}>
        <defs>
          <linearGradient id="dualAreaA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.16"/>
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0"/>
          </linearGradient>
        </defs>
        {grid.map((g,i)=>(<g key={i}><line x1={padL} y1={g.y} x2={W-padR} y2={g.y} stroke="var(--border-subtle)" strokeWidth="1" strokeOpacity={i===0?0.9:0.4}/><text x={W-2} y={g.y+3} textAnchor="end" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.num,fill:'var(--text-tertiary)',fontVariantNumeric:'tabular-nums'}}>{g.label}</text></g>))}
        <path d={areaA} fill="url(#dualAreaA)"/>
        <path d={path(keyB)} fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" strokeLinecap="round" strokeOpacity="0.85"/>
        <path d={path(keyA)} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
        {hi!=null&&(
          <g>
            <line x1={X(hi)} y1={padT-4} x2={X(hi)} y2={Y(0)} stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.5"/>
            <circle cx={X(hi)} cy={Y(v(data[hi],keyB))} r="4" fill="var(--bg-surface)" stroke="var(--text-tertiary)" strokeWidth="2"/>
            <circle cx={X(hi)} cy={Y(v(data[hi],keyA))} r="4.5" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2"/>
          </g>
        )}
        {hi==null&&<circle cx={X(n-1)} cy={Y(v(data[n-1],keyA))} r="4" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2"/>}
        {data.map((d,i)=> (i===0||i===n-1||i===Math.floor(n/2)) ? (<text key={i} x={X(i)} y={H-8} textAnchor={i===0?'start':i===n-1?'end':'middle'} style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.sans,fill:'var(--text-secondary)'}}>{d.year}</text>) : null)}
      </svg>
      {hi!=null&&(
        <div style={{position:'absolute',top:0,left:`${leftPct}%`,transform:'translateX(-50%)',pointerEvents:'none',
          background:'var(--bg-surface)',border:'1px solid var(--border-default)',borderRadius:10,padding:'8px 11px',boxShadow:'var(--shadow-lg)',whiteSpace:'nowrap' as const}}>
          <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginBottom: 4,fontFamily: T.font.sans,textAlign:'center' as const}}>{data[hi].year}</p>
          <div style={{display:'flex',alignItems:'center',gap: 8,marginBottom: 4}}>
            <span style={{width:12,height:2.4,borderRadius:3,background:'var(--accent)',display:'inline-block'}}/>
            <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.fixed : 'Σταθερό'}</span>
            <span style={{fontSize:12,color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:600,marginLeft:'auto'}}>{fmt(v(data[hi],keyA))}</span>
          </div>
          <div style={{display:'flex',alignItems:'center',gap: 8}}>
            <span style={{width:12,height:0,borderTop:'2px dashed var(--text-tertiary)',display:'inline-block'}}/>
            <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.variable : 'Κυμαινόμενο'}</span>
            <span style={{fontSize:12,color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:600,marginLeft:'auto'}}>{fmt(v(data[hi],keyB))}</span>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Bespoke SVG: αγορά vs ενοικίαση, διαδραστικό (δείκτης ή άγγιγμα) ──
// Περιηγήσου πάνω στη γραμμή για να δεις το καθαρό κόστος κάθε έτους.
export function RentBuyChart({buy,rent,horizon,breakEvenYear,fmt}:{buy:number[];rent:number[];horizon:number;breakEvenYear?:number|null;fmt:(n:number)=>string}) {
  const LN = useAppEn('loan');
  const [hi,setHi]=useState<number|null>(null)
  const wrapRef=useRef<HTMLDivElement>(null)
  const [svgRef,W]=useChartWidth(560)
  const H=170,padL=6,padT=14,padB=22, n=horizon+1
  if(n<2) return null
  const scale=niceTicks(Math.max(...buy,...rent,1),Math.min(...buy,0))
  const maxV=scale.hi, minV=scale.lo
  const padR=axisGutter(scale.ticks.map(t=>feWhole(t)))
  const X=(i:number)=>padL+(i/(n-1))*(W-padL-padR)
  const Yv=(v:number)=>padT+(1-(v-minV)/(maxV-minV||1))*(H-padT-padB)
  const buyLine=buy.map((v,i)=>`${i===0?'M':'L'} ${X(i)} ${Yv(v)}`).join(' ')
  const rentLine=rent.map((v,i)=>`${i===0?'M':'L'} ${X(i)} ${Yv(v)}`).join(' ')
  const grid=scale.ticks.map(v=>({y:Yv(v),label:feWhole(v)}))
  const locate=(clientX:number)=>{
    const el=wrapRef.current; if(!el)return
    const r=el.getBoundingClientRect()
    const xv=((clientX-r.left)/r.width)*W
    setHi(Math.max(0,Math.min(n-1,Math.round((xv-padL)/((W-padL-padR)/(n-1))))))
  }
  const leftPct=hi!=null?Math.max(13,Math.min(87,(X(hi)/W)*100)):0
  const diff=hi!=null?buy[hi]-rent[hi]:0
  return (
    <div ref={wrapRef} style={{position:'relative',width:'100%',touchAction:'pan-y',cursor:'crosshair'}}
      onMouseMove={e=>locate(e.clientX)} onMouseLeave={()=>setHi(null)}
      onTouchStart={e=>locate(e.touches[0].clientX)} onTouchMove={e=>locate(e.touches[0].clientX)} onTouchEnd={()=>setHi(null)}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{display:'block'}} role="img" aria-label={LN ? LN.costOfBuyingAnd : 'Σύγκριση κόστους αγοράς και ενοικίασης, διαδραστικό'}>
        {grid.map((g,i)=>(<g key={i}><line x1={padL} y1={g.y} x2={W-padR} y2={g.y} stroke="var(--border-subtle)" strokeWidth="1" strokeOpacity={i===0?0.9:0.4}/><text x={W-2} y={g.y+3} textAnchor="end" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.num,fill:'var(--text-tertiary)',fontVariantNumeric:'tabular-nums'}}>{g.label}</text></g>))}
        <line x1={padL} y1={H-padB} x2={W-padR} y2={H-padB} stroke="var(--border-default)" strokeWidth="1"/>
        <path d={rentLine} fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeDasharray="4 3" strokeLinejoin="round"/>
        <path d={buyLine} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinejoin="round"/>
        {breakEvenYear!=null&&hi==null&&<line x1={X(breakEvenYear)} y1={padT} x2={X(breakEvenYear)} y2={H-padB} stroke="var(--border-accent)" strokeWidth="1" strokeDasharray="3 3"/>}
        {hi!=null&&(<g>
          <line x1={X(hi)} y1={padT-4} x2={X(hi)} y2={H-padB} stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.5"/>
          <circle cx={X(hi)} cy={Yv(rent[hi])} r="3.5" fill="var(--text-tertiary)" stroke="var(--bg-surface)" strokeWidth="1.5"/>
          <circle cx={X(hi)} cy={Yv(buy[hi])} r="4.5" fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth="2"/>
        </g>)}
        {[0,Math.round(horizon/2),horizon].map(i=><text key={i} x={X(i)} y={H-6} textAnchor={i===0?'start':i===horizon?'end':'middle'} style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.sans,fill:hi===i?'var(--accent)':'var(--text-secondary)',fontWeight:hi===i?700:400}}>{LN ? LN.year : 'έτος '}{i}</text>)}
      </svg>
      {hi!=null&&(
        <div style={{position:'absolute',top:0,left:`${leftPct}%`,transform:'translateX(-50%)',pointerEvents:'none',background:'var(--bg-surface)',border:'1px solid var(--border-default)',borderRadius:10,padding:'8px 11px',boxShadow:'var(--shadow-lg)',whiteSpace:'nowrap' as const,minWidth:150}}>
          <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginBottom: 4,fontFamily: T.font.sans,textAlign:'center' as const}}>{LN ? LN.year2 : 'Έτος '}{hi}</p>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom: 4}}>
            <span style={{width:9,height:9,borderRadius:3,background:'var(--accent)',display:'inline-block'}}/>
            <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.buy : 'Αγορά'}</span>
            <span style={{fontSize:12,color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:600,marginLeft:'auto'}}>{fmt(buy[hi])}</span>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <span style={{width:9,height:2.5,background:'var(--text-tertiary)',display:'inline-block'}}/>
            <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{LN ? LN.rent : 'Ενοικίαση'}</span>
            <span style={{fontSize:12,color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:600,marginLeft:'auto'}}>{fmt(rent[hi])}</span>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:14,paddingTop: 4,marginTop: 4,borderTop:'1px solid var(--border-subtle)'}}>
            <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{diff<0?(LN ? LN.favoursBuying : 'Υπέρ αγοράς'):(LN ? LN.favoursRenting : 'Υπέρ ενοικίασης')}</span>
            <span style={{fontSize: 'var(--fs-base)',color:'var(--accent)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',fontWeight:700,marginLeft:'auto'}}>{fmt(Math.abs(diff))}</span>
          </div>
        </div>
      )}
    </div>
  )
}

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
    <div ref={wrapRef} style={{position:'relative',width:'100%',maxWidth:760,touchAction:'pan-y',cursor:'crosshair'}}
      onMouseMove={e=>locate(e.clientX)} onMouseLeave={()=>setHi(null)}
      onTouchStart={e=>locate(e.touches[0].clientX)} onTouchMove={e=>locate(e.touches[0].clientX)} onTouchEnd={()=>setHi(null)}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{display:'block'}} role="img" aria-label={summary}>
        {grid.map((gv,i)=>(<g key={i}><line x1={padL} y1={Y(gv)} x2={padL+plotW} y2={Y(gv)} stroke="var(--border-subtle)" strokeWidth="1" strokeOpacity={gv===0?0.9:0.45}/><text x={AXIS_X} y={Y(gv)+3.5} textAnchor="start" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.num,fill:'var(--text-tertiary)',fontVariantNumeric:'tabular-nums'}}>{feWhole(gv)}</text></g>))}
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
