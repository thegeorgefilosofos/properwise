'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΜΙΚΡΑ ΚΟΜΜΑΤΙΑ ΤΗΣ ΛΟΓΙΣΤΙΚΗΣ: ΚΑΡΤΑ, ΠΤΥΣΣΟΜΕΝΗ ΕΝΟΤΗΤΑ, ΚΟΥΤΑΚΙ,
// ΠΛΑΚΙΔΙΟ, ΣΥΝΔΕΣΜΟΣ ΠΡΟΣ ΤΑ ΕΞΩ
// ═══════════════════════════════════════════════════════════════════════════
import { T, TT, Disclosure } from '@/components/Theme'
import { ArrowUpRight } from 'lucide-react'
import { InfoHint } from '../InfoHint'

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΣΥΝΔΕΣΜΟΣ ΠΡΟΣ ΤΑ ΕΞΩ, ΓΡΑΜΜΕΝΟΣ ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// ΗΤΑΝ ΓΡΑΜΜΕΝΟΣ ΔΥΟ ΦΟΡΕΣ, ΠΕΝΗΝΤΑ ΓΡΑΜΜΕΣ ΜΑΚΡΙΑ: μία στις ενέργειες
// («Περισσότερα») και μία στις αλλαγές του έτους («Πηγή»), με πανομοιότυπο
// ενσώματο στυλ. Ο σαρωτής ανέφερε στόχο αφής 18 εικονοστοιχείων και η
// διόρθωση έμπαινε στο ΕΝΑ αντίγραφο: η μέτρηση συνέχιζε να κοκκινίζει και το
// σφάλμα έμοιαζε άλυτο, ενώ απλώς διορθωνόταν λάθος σημείο. Δύο αντίγραφα του
// ίδιου στοιχείου σημαίνουν ότι κάθε διόρθωση έχει πενήντα τοις εκατό να πιάσει.
//
// ΤΟ `.tap-link` ΕΙΝΑΙ ΤΟ ΙΔΙΩΜΑ ΤΟΥ ΕΡΓΟΥ ΓΙ' ΑΥΤΗ ΤΗΝ ΠΕΡΙΠΤΩΣΗ: σύνδεσμος
// που ΔΕΝ ζει μέσα σε πρόταση παίρνει κανονικό ύψος 44 και κεντράρει το κείμενό
// του, μόνο σε οθόνη αφής. Στο ποντίκι η γραμμή μένει όσο ήταν.
// ═══════════════════════════════════════════════════════════════════════════
export function OutLink({ href, label }: { href: string; label: string }) {
  return (
    <a className="tap-link" href={href} target="_blank" rel="noreferrer"
      style={{ display:'inline-flex', alignItems:'center', gap:4, fontSize:12, color:'var(--accent)', textDecoration:'none', fontFamily: T.font.sans }}>
      {label}<ArrowUpRight size={12}/>
    </a>
  )
}

// Κάρτα λογιστικής: καθαρή, ανασηκωμένη με σκιά (3D) αλλά ΧΩΡΙΣ λευκό περίγραμμα/
// γυαλάδα (highlight-inset). Ήσυχο, Stripe/Apple αίσθηση, ομοιόμορφο σε όλο το tab.
// Κάρτα: ΚΑΜΙΑ ορατή περίμετρος (το «λευκό γύρω γύρω»). Το βάθος/ζωντάνια έρχεται
// αποκλειστικά από την ανασηκωμένη επιφάνεια + τη σκιά, όπως σε Apple/Stripe.
export const card:React.CSSProperties = { position:'relative', background:'var(--surface-raised)', border:'none', borderRadius: T.radius.card, padding:16, boxShadow:'var(--elev-1)' }
// Τίτλος κάρτας, γραμμένος ως <p>: ζυγίζεται σαν τίτλος («Κόστος αγοράς / και
// πώλησης», όχι «Κόστος αγοράς και / πώλησης»). Με το longhand, όπως οι κανόνες
// του app/globals.css: αλλάζει μόνο πώς ζυγίζονται οι γραμμές.
export const cardTitle:React.CSSProperties = { fontSize: 'var(--fs-base)', fontWeight:700, color:'var(--text-primary)', margin:'0 0 14px', fontFamily: T.font.sans, letterSpacing:'0.1px', textWrapStyle: 'balance' }

/**
 * ΚΑΘΕ ΚΑΡΤΑ ΤΗΣ ΛΟΓΙΣΤΙΚΗΣ ΜΑΖΕΥΕΙ.
 *
 * ΤΙ ΕΛΕΙΠΕ, ΜΕΤΡΗΜΕΝΟ: δεκατρείς κάρτες στην οθόνη και μόνο ΤΕΣΣΕΡΙΣ με
 * χειριστήριο σύμπτυξης. Το Βιβλίο Εσόδων-Εξόδων, το Ισοζύγιο διπλογραφικής και
 * η Ενοποίηση χαρτοφυλακίου είναι πίνακες δεκάδων γραμμών ο καθένας: ο
 * ιδιοκτήτης που θέλει να δει τη Συμφωνία ενοικίων κυλούσε από πάνω τους κάθε
 * φορά, χωρίς τρόπο να τους κλείσει.
 *
 * ΚΑΙ ΤΑ ΤΕΣΣΕΡΑ ΠΟΥ ΥΠΗΡΧΑΝ ΗΤΑΝ ΓΡΑΜΜΕΝΑ ΤΕΣΣΕΡΙΣ ΦΟΡΕΣ, με το χέρι, με
 * μικρές διαφορές: δύο από αυτά ξέχασαν το `aria-expanded`, δηλαδή ο αναγνώστης
 * οθόνης δεν άκουγε αν η ενότητα είναι ανοιχτή ή κλειστή και καμία σάρωση δεν
 * μπορούσε να τα ανοίξει για να μετρήσει το περιεχόμενό τους.
 *
 * Εδώ γράφεται ΜΙΑ φορά: βελάκι που γυρίζει, τίτλος, προαιρετικό δεξί στοιχείο
 * που μένει ορατό και όταν η κάρτα είναι κλειστή (ένα σύνολο δεν χρειάζεται
 * άνοιγμα για να διαβαστεί).
 */
export function Fold({ open, onToggle, title, sub, right, children }: {
  open: boolean; onToggle: () => void; title: React.ReactNode;
  sub?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode;
}) {
  // ΛΕΠΤΟ ΠΕΡΙΤΥΛΙΓΜΑ ΤΟΥ `Disclosure` («πιο απλό», 29/11/2026): η κάρτα, ο
  // τίτλος και το δεξί στοιχείο μένουν· η γραμμή, το βέλος δεξιά και το
  // `aria-expanded` είναι τα κοινά. Το σώμα στήνεται μόνο ανοιχτό, όπως πριν.
  return (
    <Disclosure open={open} onToggle={onToggle} lazy className="po-disc-block" style={card}
      summary={<span style={{ display:'block', minWidth:0 }}>
        <span style={{ ...cardTitle, margin:0, display:'block' }}>{title}</span>
        {sub&&<span style={{ fontSize:12, color:'var(--text-tertiary)', fontFamily: T.font.sans, fontWeight:400, display:'block', marginTop: 4 }}>{sub}</span>}
        {right&&<span style={{ display:'block', marginTop: 4, fontWeight:400 }}>{right}</span>}
      </span>}>
      {children}
    </Disclosure>
  )
}

// Minimal, premium checkbox (Google-level): μικρό, καθαρό, με ήπιο animation.
export function Check({ checked, onChange, label, hint, align='center' }:{ checked:boolean; onChange:(v:boolean)=>void; label:React.ReactNode; hint?:string; align?:'center'|'start' }){
  // ΜΕΝΕΙ ΧΕΙΡΟΠΟΙΗΤΟ: `role="checkbox"` με `aria-checked`. Το μόνο πρωτογενές με
  // κατάσταση είναι το ChipToggle · λέει `aria-pressed`, δηλαδή «πατημένο» αντί για
  // «επιλεγμένο» · κι έχει δικό του κουτί αντί για το ζωγραφισμένο τετραγωνάκι.
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={()=>onChange(!checked)} title={hint}
      style={{ display:'inline-flex', alignItems:align==='start'?'flex-start':'center', gap: 8, background:'none', border:'none', padding:0, cursor:'pointer', fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily: T.font.sans, textAlign:'left', lineHeight:1.5 }}>
      <span style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:17, height:17, borderRadius: T.radius.xs, border:`1.5px solid ${checked?'var(--text-primary)':'var(--border-default)'}`, background:checked?'var(--text-primary)':'var(--bg-surface)', transition:'border-color 0.14s, background 0.14s', flexShrink:0, marginTop:align==='start'?1:0 }}>
        {checked&&<svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.3l2.2 2.2L9.5 3.6" stroke="var(--bg-surface)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg>}
      </span>
      <span>{label}</span>
    </button>
  )
}

// ═══ ΕΝΑΣ ΑΡΙΘΜΟΣ· Ο ΜΟΝΟΣ ΠΟΥ ΔΕΝ ΓΡΑΦΕΤΑΙ ΑΛΛΟΥ ═══════════════════════════
// ΠΕΝΤΕ, ΜΕΤΑ ΤΡΙΑ, ΜΕΤΑ ΔΥΟ, ΤΩΡΑ ΕΝΑΣ. Και κάθε φορά ο λόγος ήταν ο ίδιος:
// τα πλακίδια έγραφαν νούμερα που η Κατάσταση Αποτελεσμάτων γράφει από κάτω
// τους. «Μεικτά έσοδα», «Φόρος εισοδήματος», «Καθαρό αποτέλεσμα» και τελευταίο
// το «Ταμειακό υπόλοιπο»: ο ίδιος αριθμός, δύο φορές, σε απόσταση μιας ανάσας.
//
// Ο ΦΟΡΟΣ ΜΕΝΕΙ ΓΙΑΤΙ ΕΙΝΑΙ ΑΘΡΟΙΣΜΑ ΠΟΥ ΔΕΝ ΤΟ ΚΑΝΕΙ ΚΑΝΕΙΣ ΑΛΛΟΣ. Η Κατάσταση
// δείχνει φόρο εισοδήματος, ΕΝΦΙΑ και τέλη ως ΞΕΧΩΡΙΣΤΕΣ γραμμές και δεν τις
// αθροίζει ποτέ. Και είναι το μόνο νούμερο της οθόνης που κοιτάζει μπροστά.
//
// ΧΩΡΙΣ `tone`: το πλακίδιο ήταν χρωματιστό όταν το ταμείο έβγαινε αρνητικό.
// Ο φόρος δεν είναι ποτέ αρνητικός, οπότε η ιδιότητα δεν είχε πια καλούντα.
//
// ΤΟ `muted`: Ο ΑΡΙΘΜΟΣ ΠΟΥ ΔΕΝ ΕΙΝΑΙ ΟΛΟ ΤΟ ΚΟΣΤΟΣ ΔΕΝ ΦΩΝΑΖΕΙ (20/10/2026).
// Στη «Μέσω επιχείρησης» ο φόρος βγαίνει μικρότερος από των ενοικίων ιδιώτη
// (μετρημένο σε 30.000€: 2.700€ έναντι 6.375€), αλλά χωρίς εισφορές ΕΦΚΑ, ΦΠΑ,
// τήρηση βιβλίων και λογιστή, για τα οποία δεν έχουμε ποσό με επίσημη πηγή.
// Γραμμένος με το βάρος και το χρώμα του κανονικού, διαβαζόταν ως οικονομία.
// Εδώ μένει στο μέγεθος του TT.kpi, με το βάρος και το χρώμα του δευτερεύοντος
// κειμένου. Η σημείωση από κάτω λέει τι λείπει.
export function Kpi({ label, value, note, warn, hot, onHover, muted = false }:{
  label:string; value:string; note:React.ReactNode; hot:boolean; onHover:(v:boolean)=>void; muted?:boolean
  /** Ό,τι ΔΕΝ πάει πίσω από το ⓘ: μια επιφύλαξη που αλλάζει την ανάγνωση του αριθμού. */
  warn?:React.ReactNode
}){
  // ΓΕΜΙΣΜΑ 16, ΟΠΩΣ ΚΑΘΕ ΚΑΡΤΑ ΤΗΣ ΣΤΗΛΗΣ (έλεγχος στοίχισης M-4, 11/12/2026):
  // με 18/20 το «Φόροι και τέλη» ξεκινούσε 20 από την άκρη, οι γειτονικές 16.
  return (
    <div onMouseEnter={()=>onHover(true)} onMouseLeave={()=>onHover(false)}
      style={{ ...card, padding:T.sp.lg, minWidth:0, borderColor:hot?'var(--border-default)':undefined, transition:'border-color 0.15s' }}>
      {/* Η ΕΞΗΓΗΣΗ ΠΙΣΩ ΑΠΟ ΤΟ ⓘ (αξιολόγηση «πιο απλό», 29/11/2026). Ηταν
          παράγραφος τριών γραμμών κάτω από τον αριθμό, σε κάθε άνοιγμα. */}
      <p style={{ ...TT.label, color:'var(--text-tertiary)', margin:0 }}>{label}<InfoHint label={label}>{note}</InfoHint></p>
      <p style={muted
        ? { ...TT.kpi, fontWeight:500, color:'var(--text-secondary)', margin:'11px 0 0' }
        : { ...TT.kpi, fontSize:24, color:hot?'var(--accent)':'var(--text-primary)', margin:'11px 0 0', transition:'color 0.15s' }}>{value}</p>
      {warn && <p style={{ fontSize: 'var(--fs-note)', color:'var(--text-secondary)', fontWeight:600, margin:'9px 0 0', fontFamily: T.font.sans, lineHeight:1.5 }}>{warn}</p>}
    </div>
  )
}
