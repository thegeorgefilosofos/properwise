'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΜΙΚΡΑ ΚΟΜΜΑΤΙΑ ΤΗΣ ΚΑΡΤΕΛΑΣ ΔΑΝΕΙΟΥ: ΠΑΝΕΛ, ΕΝΟΤΗΤΕΣ, ΓΡΑΜΜΕΣ, ΣΥΝΔΕΣΜΟΙ,
// ΤΟ ΔΙΑΓΡΑΜΜΑ ΤΟΥ EURIBOR
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react'
import { fp, fpRate } from '@/lib/core/format'
import { T, Disclosure } from '@/components/Theme'
import { hy } from '@/components/Hyphen'
import { panelStyle } from '../LoanShared'
import { MONTHS_SHORT } from '@/lib/core/months'
import { useAppEn } from '@/lib/i18n/appEn'
import { Line } from '../charts/Line'

// Επικεφαλίδα ενεργού φακού — ο τίτλος τον οποίο το LensBar έχει επιλέξει.
// ══ Ο ΤΙΤΛΟΣ ΤΟΥ ΦΑΚΟΥ ΓΡΑΦΟΤΑΝ ΔΥΟ ΦΟΡΕΣ, ΣΕ ΑΠΟΣΤΑΣΗ ΔΕΚΑ ΕΙΚΟΝΟΣΤΟΙΧΕΙΩΝ
//
// Η μπάρα από πάνω δείχνει ΗΔΗ ποιος φακός είναι ανοιχτός: το κουμπί είναι
// φωτισμένο, με έντονα γράμματα και δικό του φόντο. Αμέσως από κάτω το πάνελ
// ξανάγραφε τις ίδιες λέξεις ως επικεφαλίδα — «Το δάνειό σου» πάνω από «Το
// δάνειό σου», «Οδηγός» πάνω από «Οδηγός δανείου». Η επιλογή που μόλις έκανε ο
// χρήστης δεν χρειάζεται επιβεβαίωση σε δεύτερη γραμμή.
//
// Ο ΥΠΟΤΙΤΛΟΣ ΜΕΝΕΙ, ΓΙΑΤΙ ΛΕΕΙ ΚΑΤΙ ΑΛΛΟ: «Βάσει 148.000,00€ / 25 χρόνια, από
// τον Υπολογιστή» ή «7 τράπεζες, επιβεβαιωμένα 08/07/2026». Αυτό δεν το λέει η
// μπάρα και είναι ο λόγος που ο αναγνώστης εμπιστεύεται ό,τι ακολουθεί.
//
// Ο τίτλος μένει στον τύπο και πηγαίνει στον αναγνώστη οθόνης: η μπάρα δίνει
// `aria-pressed`, όχι επικεφαλίδα, οπότε χωρίς αυτόν η περιοχή θα ήταν ανώνυμη
// στην πλοήγηση ανά επικεφαλίδα.
export function LensPanel({title,subtitle,right,children}:{title:string;subtitle?:string;right?:React.ReactNode;children:React.ReactNode}) {
  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}} aria-label={title} role="group">
      {(subtitle||right)&&(
      <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:12,flexWrap:'wrap',padding:'2px 2px 0'}}>
        {subtitle
          ? <p style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',fontFamily: T.font.sans,minWidth:0}}>{subtitle}</p>
          : <span/>}
        {right}
      </div>
      )}
      {children}
    </div>
  )
}

// Πτυσσόμενη υπο-ενότητα — premium, διακριτική· ο τίτλος και προαιρετικά
// badges/meta μένουν ορατά, οι λεπτομέρειες ανοίγουν με κλικ (όχι ατέρμονες λίστες).
// ΕΛΕΓΧΟΜΕΝΗ Η ΑΥΤΟΝΟΜΗ. Οι περισσότερες ενότητες κρατούν μόνες τους το άνοιγμά
// τους· μία όμως πρέπει να ανοίγει και απο ΑΛΛΟΥ (ο «Οδηγός» στέλνει στα
// «Απαραίτητα έγγραφα», που ζουν μέσα στον Υπολογιστή). Οταν δίνεται `open`,
// η κατάσταση ανήκει στον γονέα — ίδιο ιδίωμα με το Foldable του ΕΝΦΙΑ.
export function MiniSection({title,badges,meta,defaultOpen,order,flat,open:openProp,onToggle,children}:{title:string;badges?:React.ReactNode;meta?:React.ReactNode;defaultOpen?:boolean;order?:number;flat?:boolean;open?:boolean;onToggle?:(v:boolean)=>void;children:React.ReactNode}) {
  // ΤΟ ΚΟΙΝΟ `Disclosure` («πιο απλό», 29/11/2026): τίτλος, σήματα και σημείωση
  // στη γραμμή, βέλος δεξιά. Ελεγχόμενο όταν δίνεται `open` (ο «Οδηγός» ανοίγει
  // τα «Απαραίτητα έγγραφα» από αλλού), αλλιώς κρατά μόνο του την κατάστασή του.
  // flat: χωρίς περίγραμμα/φόντο, για ένθετες ενότητες.
  return (
    <Disclosure open={openProp} defaultOpen={!!defaultOpen} onToggle={onToggle} lazy
      className={flat ? 'po-disc-block po-disc-flat' : 'po-disc-block'}
      style={flat ? {order,borderTop:'1px solid var(--border-subtle)',padding:'2px 2px 0'} : {order,...panelStyle,padding:'6px 18px'}}
      summary={<>
        <span style={{fontSize:flat?13:15,fontWeight:600,color:'var(--text-primary)',fontFamily: T.font.sans,letterSpacing:'-0.01em'}}>{title}</span>
        {badges}
      </>}
      meta={meta}>
      <div style={{paddingBottom:flat?6:12}}>{children}</div>
    </Disclosure>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΓΡΑΜΜΗ ΕΥΡΗΜΑΤΟΣ ΚΑΙ ΤΟ ΤΕΤΑΡΤΟ ΠΛΑΙΣΙΟ ΦΕΥΓΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Τέσσερις λίστες αυτής της καρτέλας έλεγαν το ίδιο πράγμα με τέσσερα σχήματα:
// «Στρατηγική ανά προφίλ», «Τι βλέπω στο σενάριό σου», «Επιλεξιμότητα κρατικών
// προγραμμάτων» και «Τι μπορείς να βελτιώσεις». Καθεμιά έφτιαχνε ΔΙΚΟ ΤΗΣ κουτί
// μέσα στο κουτί της ενότητας, που ζει μέσα στο κουτί του φακού: τρία
// περιγράμματα για να διαβαστεί μία πρόταση.
//
// ΚΑΙ ΤΟ 3px ΑΡΙΣΤΕΡΟ ΠΕΡΙΘΩΡΙΟ ΔΕΝ ΣΗΜΑΙΝΕ ΤΙΠΟΤΑ. Ηταν στο ΙΔΙΟ χρώμα με το
// υπόλοιπο περίγραμμα, δηλαδή μια αριστερή ακμή λίγο πιο χοντρή — και μπήκε σε
// δύο από τις τέσσερις σειρές της ίδιας λίστας, όχι στις άλλες δύο. Οταν ένα
// στοιχείο ύφους εμφανίζεται άλλοτε ναι και άλλοτε όχι μέσα στην ίδια λίστα,
// δεν είναι έμφαση: είναι απροσεξία και τη βλέπει ο χρήστης.
//
// Μένει λεπτή γραμμή ανάμεσα, το ίδιο ιδίωμα με τα υπόλοιπα εργαλεία.
// ═══════════════════════════════════════════════════════════════════════════
export function FindingRow({lead,title,body,right,last}:{lead?:React.ReactNode;title:React.ReactNode;body?:React.ReactNode;right?:React.ReactNode;last?:boolean}) {
  return (
    <div style={{display:'flex',alignItems:'flex-start',gap:12,padding:'12px 0',borderBottom:last?'none':'1px solid var(--border-subtle)'}}>
      {lead}
      <div style={{flex:1,minWidth:0}}>
        <p style={{fontSize: 'var(--fs-base)',fontWeight:500,fontFamily: T.font.sans,color:'var(--text-primary)',lineHeight:1.45}}>{title}</p>
        {/* ΚΑΜΙΑ ΜΟΝΗ ΛΕΞΗ ΣΕ ΔΕΥΤΕΡΗ ΓΡΑΜΜΗ. Το κείμενο έσπαγε αφήνοντας το
            «τόκους.» ολομόναχο από κάτω: μια σχεδόν άδεια γραμμή που κάνει τη
            σειρά να φαίνεται δύο φορές ψηλότερη απ' όσο χρειάζεται. Το
            `pretty` μοιράζει τις τελευταίες δύο γραμμές ώστε να μη μένει
            ορφανή λέξη, χωρίς να κόψει τίποτα από το νόημα. */}
        {body&&<p className="po-prose po-just" style={{fontSize: 'var(--fs-note)',color:'var(--text-secondary)',fontFamily: T.font.sans,marginTop: 4}}>{hy(<>{body}</>)}</p>}
      </div>
      {right}
    </div>
  )
}

// Ατομικά πτυσσόμενη σειρά, το κοινό `Disclosure`: κλειστή δείχνει μόνο τον
// τίτλο με βέλος δεξιά· με κλικ αποκαλύπτεται η περιγραφή και ο σύνδεσμος.
export function CatRow({title,desc,url,linkLabel,last}:{title:string;desc:string;url?:string|null;linkLabel:string;last?:boolean}) {
  return (
    <Disclosure lazy className="po-disc-block po-disc-flat" style={{borderBottom:last?'none':'1px solid var(--border-subtle)',padding:'2px 2px 0'}}
      summary={<span style={{fontSize: 'var(--fs-base)',fontWeight:600,fontFamily: T.font.sans,color:'var(--text-primary)',minWidth:0}}>{title}</span>}>
      <p className="po-prose po-just" style={{fontSize: 'var(--fs-note)',color:'var(--text-secondary)',fontFamily: T.font.sans,padding:'0 2px 12px'}}>{hy(<>{desc}{url&&<> <InlineLink href={url}>{linkLabel}</InlineLink></>}</>)}</p>
    </Disclosure>
  )
}

// Διακριτικός σύνδεσμος μέσα σε κείμενο: ουδέτερος, αποκτά χρώμα μόνο στο πέρασμα
// του κέρσορα/δαχτύλου. Καθαρό, premium, χωρίς μόνιμο γαλάζιο.
export function InlineLink({href,children}:{href:string;children:React.ReactNode}) {
  const [h,setH] = useState(false)
  return (
    <a href={href} target="_blank" rel="noreferrer"
      onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} onFocus={()=>setH(true)} onBlur={()=>setH(false)}
      style={{color:h?'var(--accent)':'var(--text-secondary)',textDecoration:'none',fontWeight:500,borderBottom:`1px solid ${h?'var(--border-accent)':'var(--border-default)'}`,transition:'color 0.15s, border-color 0.15s'}}>{children}</a>
  )
}

// Κουμπί-σύνδεσμος επίσημης πηγής: ουδέτερο, αποκτά γαλάζιο μόνο στο πέρασμα του
// κέρσορα (ίδια λογική με τα υπόλοιπα· κανένα μόνιμο γαλάζιο).
export function SourceLinkPill({href,children}:{href:string;children:React.ReactNode}) {
  const [h,setH] = useState(false)
  return (
    <a href={href} target="_blank" rel="noreferrer"
      onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} onFocus={()=>setH(true)} onBlur={()=>setH(false)}
      style={{display:'inline-flex',alignItems:'center',gap:6,padding:'0 16px',height:T.h.md,borderRadius: T.radius.pill,
        background:h?'var(--accent-dim)':'var(--bg-surface)',border:`1px solid ${h?'var(--border-accent)':'var(--border-subtle)'}`,
        color:h?'var(--accent)':'var(--text-secondary)',fontSize: 'var(--fs-base)',fontFamily: T.font.sans,textDecoration:'none',fontWeight:600,
        transition:'color 0.15s, background 0.15s, border-color 0.15s'}}>{children}</a>
  )
}

// Τυποποιημένη κάρτα-σύνδεσμος για επίσημες πηγές: ενιαία στοίχιση, ήπιο βάθος,
// τίτλος και εικονίδιο αποκτούν χρώμα μόνο στο hover. Καμία «λίστα σούπερ μάρκετ».
/* ═══ Η ΚΑΡΤΑ ΠΗΓΗΣ ΕΚΟΒΕ ΤΑ ΔΙΚΑ ΤΗΣ ΛΟΓΙΑ ══════════════════════════════════
   Ο τίτλος και η επεξήγηση ήταν και οι δύο `nowrap` με αποσιωπητικά, μέσα σε
   πλέγμα που δίνει στήλη 300 εικονοστοιχείων. Μετρημένο στον σαρωτή διάταξης,
   σε είκοσι δύο πλάτη: «Κατάλογος αδειοδοτημένων ε…» με 157 εικονοστοιχεία
   κομμένα, «Ελληνική Αναπτυξιακή Τράπε…» με 13, «Ανεξάρτητη αρχή, εξωδικαστ…»
   με 7 — δεκαεπτά κάρτες συνολικά.

   ΤΑ ΑΠΟΣΙΩΠΗΤΙΚΑ ΕΙΝΑΙ ΓΙΑ ΔΕΔΟΜΕΝΑ ΤΟΥ ΧΡΗΣΤΗ, ΟΧΙ ΓΙΑ ΔΙΚΑ ΜΑΣ ΛΟΓΙΑ. Το
   όνομα ενός ανθρώπου ή ενός ακινήτου δεν έχει ταβάνι και κόβεται κομψά· αυτό
   το δηλώνει η κλάση `.po-elide`. Τα λεκτικά ΕΔΩ τα γράψαμε εμείς, ξέρουμε το
   μήκος τους και δεν έχουν λόγο να μη χωρούν: τυλίγονται σε δεύτερη γραμμή και
   διαβάζονται ολόκληρα. Οι κάρτες μιας σειράς τεντώνονται ήδη στο ίδιο ύψος.

   ΚΑΙ Η ΚΑΘΕΤΗ ΣΤΟΙΧΙΣΗ ΠΑΕΙ ΣΤΗΝ ΚΟΡΥΦΗ. Με κεντραρισμένη, μια κάρτα δύο
   γραμμών δίπλα σε μια κάρτα μιας γραμμής έβγαζε τους δύο τίτλους σε άλλο ύψος
   και η σειρά δεν διαβαζόταν οριζόντια. */
export function LinkCard({href,label,sub}:{href:string;label:string;sub?:string}) {
  const [h,setH] = useState(false)
  return (
    <a href={href} target="_blank" rel="noreferrer"
      onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} onFocus={()=>setH(true)} onBlur={()=>setH(false)}
      style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:12,padding:'11px 14px',background:'var(--bg-surface)',
        border:`1px solid ${h?'var(--border-default)':'var(--border-subtle)'}`,borderRadius:10,textDecoration:'none',
        transition:'border-color 0.15s, box-shadow 0.15s',boxShadow:h?'0 1px 2px color-mix(in srgb, var(--text-primary) 7%, transparent)':'none'}}>
      <div style={{minWidth:0}}>
        <p style={{fontSize: 'var(--fs-base)',color:h?'var(--accent)':'var(--text-primary)',fontWeight:500,fontFamily: T.font.sans,lineHeight:1.4,transition:'color 0.15s'}}>{label}</p>
        {sub&&<p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginTop:2,fontFamily: T.font.sans,lineHeight:1.45}}>{sub}</p>}
      </div>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={h?'var(--accent)':'var(--text-tertiary)'} strokeWidth="2" style={{flexShrink:0,marginTop:4,transition:'stroke 0.15s'}} aria-hidden="true"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
    </a>
  )
}

// ── Euribor τριμήνου, 2020 ως σήμερα ──────────────────────────────────────
// Στο κοινό σύστημα (charts/Line): μία γραμμή με αχνό πέπλο, οδηγοί-χάρακες,
// το υψηλό και το χαμηλό με τη λέξη τους, το «τώρα» στο τέλος. Η υπόδειξη
// λέει μήνα και τιμή· ανοίγει και με το πληκτρολόγιο.
const euFmtDate=(d:string)=>{ const [y,m]=d.split('-'); return `${MONTHS_SHORT[(Number(m)||1)-1]} ${y}` }
export function EuriborArea({data}:{data:{date:string;val:number}[]}) {
  const LN = useAppEn('loan');
  const vals=data.map(d=>d.val)
  const maxI=vals.indexOf(Math.max(...vals)), minI=vals.indexOf(Math.min(...vals))
  const firstOfYear=data.map((d,i)=>i===0||d.date.slice(0,4)!==data[i-1].date.slice(0,4)?i:-1).filter(i=>i>=0)
  return (
    <Line chart="euribor" area
      label={LN ? LN.n3MonthEuriborHistory : 'Ιστορική πορεία Euribor τριμήνου, διαδραστικό'}
      name="Euribor"
      points={data.map(d=>({ key:d.date, tick:d.date.slice(0,4), name:euFmtDate(d.date), value:d.val }))}
      format={fp} tick={fpRate}
      xTicks={firstOfYear}
      marks={data.length>1?[{index:maxI,text:fp(vals[maxI])},{index:minI,text:fp(vals[minI])}]:undefined}/>
  )
}
