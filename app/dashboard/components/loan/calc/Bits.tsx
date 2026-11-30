'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΜΙΚΡΑ ΚΟΜΜΑΤΙΑ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ ΔΑΝΕΙΟΥ: ΕΤΙΚΕΤΑ ΟΜΑΔΑΣ, ΠΤΥΣΣΟΜΕΝΗ
// ΕΝΟΤΗΤΑ, ΥΠΟΛΟΓΙΣΜΕΝΟ ΜΕΓΕΘΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Τα μοιράζονται η καρτέλα και οι φακοί του loan/calc/. Η ενότητα κρατά τη
// δική της κατάσταση «ανοιχτό/κλειστό», όπως όταν ζούσε στο TabLoanCalculator.
// ═══════════════════════════════════════════════════════════════════════════
import { T, TT, Disclosure } from '@/components/Theme'
import { fieldLabelStyle } from '../../UIComponents'
import { panelStyle } from '../../LoanShared'

/** Ο setter μιας `useState` του υπολογιστή, όπως τον παίρνουν τα κομμάτια του loan/calc/. */
export type SetState<V> = React.Dispatch<React.SetStateAction<V>>

// ── MD3 tokens ────────────────────────────────────────────────────────────────
export const labelStyle: React.CSSProperties = { ...TT.label, display:'block', marginBottom:6 }
// ΤΟ ΔΕΞΙ ΚΟΜΜΑΤΙ ΚΑΤΕΒΑΙΝΕΙ ΟΤΑΝ ΔΕΝ ΧΩΡΑ (21/10/2026). Στα 320 το «Διαμέρισμα ·
// τ.μ. · περιοχή» δεξιά άφηνε στην ετικέτα 123 εικονοστοιχεία και το «Πλήρης
// ανάλυση κόστους απόκτησης» έβγαινε μία λέξη ανά γραμμή, κολλητά στο διπλανό.
export const SectionLabel = ({label,right}:{label:string;right?:React.ReactNode}) => (
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8,marginBottom:14}}>
    <p style={{fontSize: 'var(--fs-base)', lineHeight: 1.3,color:'var(--text-secondary)',fontWeight: 600,fontFamily: T.font.sans}}>{label}</p>
    {right}
  </div>
)

export function Section({title,sub,children,defaultOpen=false,badge}:{title:string;sub?:string;children:React.ReactNode;defaultOpen?:boolean;badge?:string}) {
  // ΤΟ ΚΟΙΝΟ `Disclosure` («πιο απλό», 29/11/2026): τίτλος και σήμα στη γραμμή,
  // ο υπότιτλος μέσα, μαζί με ό,τι εξηγεί.
  return (
    <Disclosure defaultOpen={defaultOpen} lazy className="po-disc-block" style={{...panelStyle,padding:'4px 16px'}}
      summary={<>
        <span style={{fontSize:14,color:'var(--text-primary)',fontFamily: T.font.sans,fontWeight:600}}>{title}</span>
        {badge&&<span style={{fontSize: 'var(--fs-xs)',padding:'2px 7px',borderRadius: T.radius.chip,background:'var(--bg-surface)',color:'var(--text-secondary)',border:'1px solid var(--border-subtle)',fontFamily: T.font.sans,fontWeight:500,marginLeft:4}}>{badge}</span>}
      </>}>
      <div style={{paddingBottom:12}}>
        {sub&&<p style={{fontSize: 'var(--fs-note)',color:'var(--text-secondary)',margin:'0 0 12px',lineHeight:1.4,fontFamily: T.font.sans}}>{sub}</p>}
        {children}
      </div>
    </Disclosure>
  )
}

// ═══ ΥΠΟΛΟΓΙΣΜΕΝΟ ΜΕΓΕΘΟΣ, ΟΧΙ ΠΕΔΙΟ ════════════════════════════════════════
// Η «Τιμή ανά τ.μ.» και η «Αμοιβή μεσίτη» ζωγραφίζονταν ως κουτιά πεδίου με
// δεξιά στοίχιση, ανάμεσα σε πραγματικά πεδία με αριστερή: έμοιαζαν με πεδίο
// που δεν πατιέται. Είναι αποτέλεσμα και φαίνονται ως αποτέλεσμα: ετικέτα και
// τιμή, στο ύψος των πεδίων ώστε η σειρά να μένει ευθεία.
export function ReadStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span style={fieldLabelStyle}>{label}</span>
      <div style={{height:T.h.lg,display:'flex',alignItems:'center'}}>
        <span style={{fontSize:14,fontFamily:T.font.sans,fontVariantNumeric:'tabular-nums',color:'var(--text-primary)',fontWeight:600}}>{value}</span>
      </div>
    </div>
  )
}
