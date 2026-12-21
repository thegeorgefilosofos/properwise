'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΓΡΑΦΗΜΑΤΑ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ ΔΑΝΕΙΟΥ: ΑΠΟΠΛΗΡΩΜΗ, ΣΩΡΕΥΤΙΚΟΙ ΤΟΚΟΙ,
// ΑΓΟΡΑ Η ΕΝΟΙΚΙΑΣΗ, ΑΝΤΟΧΗ ΔΟΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Ηταν τέσσερα χειροποίητα SVG με δικό τους άξονα, δικό τους πλαίσιο υπόδειξης
// και δείκτη μόνο με ποντίκι ή δάχτυλο. Τώρα παίρνουν τα σημεία τους και τα
// δίνουν στο κοινό σύστημα (app/dashboard/components/charts): μία γραμμή στον
// τόνο του γραφήματος, η δεύτερη σειρά σε τελείες στον ίδιο τόνο, οδηγοί-
// χάρακες, ένα πλαίσιο υπόδειξης και πληκτρολόγιο. Οι αριθμοί έρχονται όπως
// ήταν από τον υπολογιστή· εδώ δεν υπολογίζεται τίποτα.
// ═══════════════════════════════════════════════════════════════════════════
import { useAppEn } from '@/lib/i18n/appEn'
import { Line, TipRow } from '../../charts/Line'
export { StressBars, absoluteRateLabel } from '../../charts/StressBars'

// ── Αποπληρωμή: κεφάλαιο και τόκοι κάθε έτους ──────────────────────────────
// ΓΡΑΜΜΗ, ΟΧΙ ΣΤΟΙΒΑΓΜΕΝΕΣ ΣΤΗΛΕΣ (21/12/2026). Η ερώτηση του χρήστη είναι «από
// πότε πληρώνω περισσότερο κεφάλαιο από τόκους;». Στις στοίβες η απάντηση ήταν
// μια διακεκομμένη πάνω σε τριάντα στήλες· στις δύο γραμμές είναι το σημείο
// όπου τέμνονται, με το «έτος N» γραμμένο πάνω του. Η ετήσια δόση, το άθροισμα,
// μένει στην υπόδειξη κάθε έτους.
export function AmortArea({data,fmt}:{data:{year:string;cap:number;int:number}[];fmt:(n:number)=>string}) {
  const LN = useAppEn('loan')
  const n=data.length
  const crossIdx=data.findIndex(d=>d.cap>=d.int)
  const every=Math.max(1, Math.ceil(n/6))
  return (
    <Line chart="amort" size="featured"
      label={LN ? LN.principalAndInterestBy : 'Κατανομή κεφαλαίου και τόκων ανά έτος'}
      name={LN ? LN.principal3 : 'Κεφάλαιο'} compareName={LN ? LN.interest3 : 'Τόκοι'}
      points={data.map(d=>({ key:d.year, tick:d.year, name:`${LN ? LN.year2 : 'Έτος '}${d.year}`, value:d.cap, compare:d.int }))}
      format={fmt}
      xTicks={data.map((_,i)=>i).filter(i=>i%every===0||i===n-1)}
      marks={crossIdx>0?[{index:crossIdx,text:`${LN ? LN.year : 'έτος '}${data[crossIdx].year}`}]:undefined}
      extra={i=><TipRow strong label={LN ? LN.yearlyInstalment : 'Ετήσια δόση'} value={fmt(data[i].cap+data[i].int)}/>}/>
  )
}

/** Σημείο γραφήματος: ένα κλειδί άξονα και αριθμητικές σειρές με ονόματα που δίνει ο καλών. */
export type SeriesPoint = Record<string, string | number>;

// ── Σωρευτικοί τόκοι: σταθερό και κυμαινόμενο στη διάρκεια ────────────────
// Τα σημεία δεν απέχουν ίσα (3, 5, 7, 10, 15… έτη): το `at` τα βάζει στη θέση
// του χρόνου τους, ώστε η κλίση να λέει την αλήθεια.
export function DualLine({data,keyA,keyB,fmt}:{data:SeriesPoint[];keyA:string;keyB:string;fmt:(n:number)=>string}) {
  const LN = useAppEn('loan')
  const v=(d:SeriesPoint,k:string)=>Number(d[k])||0
  return (
    <Line chart="cumulative"
      label={LN ? LN.cumulativeInterestComparedOver : 'Σύγκριση σωρευτικών τόκων στη διάρκεια'}
      name={keyA} compareName={keyB}
      points={data.map(d=>({ key:String(d.year), tick:String(d.year), name:String(d.year), value:v(d,keyA), compare:v(d,keyB), at:Number(d.yr)||undefined }))}
      format={fmt}/>
  )
}

// ── Αγορά ή ενοικίαση: καθαρό κόστος κάθε έτους ────────────────────────────
export function RentBuyChart({buy,rent,horizon,breakEvenYear,fmt}:{buy:number[];rent:number[];horizon:number;breakEvenYear?:number|null;fmt:(n:number)=>string}) {
  const LN = useAppEn('loan')
  const n=horizon+1
  const yr=(i:number)=>`${LN ? LN.year : 'έτος '}${i}`
  return (
    <Line chart="rentbuy"
      label={LN ? LN.costOfBuyingAnd : 'Σύγκριση κόστους αγοράς και ενοικίασης, διαδραστικό'}
      name={LN ? LN.buyNet : 'Αγορά (καθαρό)'} compareName={LN ? LN.rent : 'Ενοικίαση'}
      points={Array.from({length:n},(_,i)=>({ key:String(i), tick:yr(i), name:`${LN ? LN.year2 : 'Έτος '}${i}`, value:buy[i]??0, compare:rent[i]??0 }))}
      format={fmt}
      marks={breakEvenYear!=null&&breakEvenYear>0&&breakEvenYear<n?[{index:breakEvenYear,text:yr(breakEvenYear)}]:undefined}
      extra={i=>{ const diff=(buy[i]??0)-(rent[i]??0)
        return <TipRow strong label={diff<0?(LN ? LN.favoursBuying : 'Υπέρ αγοράς'):(LN ? LN.favoursRenting : 'Υπέρ ενοικίασης')} value={fmt(Math.abs(diff))}/> }}/>
  )
}
