'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΟΙΚΙΑΣΤΗΣ: ΤΑ ΜΙΚΡΑ ΚΟΜΜΑΤΙΑ ΠΟΥ ΞΑΝΑΧΡΗΣΙΜΟΠΟΙΟΥΝΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// Κεφαλίδα ενότητας, πλακίδιο, σήμα κατάστασης, γραμμή στοιχείου, μπάρα
// ειδοποίησης, οι μπάρες πληρωμών. Καθένα τους εμφανίζεται σε τρεις ως έξι από
// τις οθόνες της καρτέλας. Χωρίς δικό τους αρχείο, το «άλλαξε το πλακίδιο»
// σήμαινε άνοιγμα ενός αρχείου τριών χιλιάδων γραμμών.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { T, EmptyState, ChipToggle } from '@/components/Theme';
import { BarChart3, Check, Clock, X } from 'lucide-react';
import { statusColor } from '@/lib/core/status';
import { daysLeft, s as sty } from './TabTenantHelpers';
import { MONTHS_SHORT } from '@/lib/core/months';
import { fieldDecision, type FieldContext, type FieldDecision } from '@/lib/property/fields';
import { InfoDot, fieldLabelStyle } from './UIComponents';
import type { RentPayment, Tenant } from './TabTenantTypes';
import { days } from '@/lib/core/greek';
import { missingForDeclaration } from '@/lib/ui/countWords';
import { useAppEn } from '@/lib/i18n/appEn';
import type { TenantsEn } from '@/lib/i18n/en/app/tenants';

// ─── Micro components ─────────────────────────────────────────────────────────
// Κεφαλίδα ενότητας: ίδια οπτική με το κοινό SecHdr (χωρίς διακοσμητική τελεία),
// για ομοιομορφία με όλο το app.
// Πλαίσιο πληροφορίας με έγχρωμη κουκκίδα. ΣΕ MODULE SCOPE, δίπλα στο
// SectionTitle: ήταν ορισμένο μέσα στο component, οπότε τα έξι πλαίσια
// υποχρεώσεων ξαναγεννιούνταν σε κάθε render της καρτέλας ενοικιαστή.
export const InfoBlock = ({ title, children, tone }: { title: string; children: React.ReactNode; tone?: string }) => (
  <div style={{ padding:'14px 0', borderBottom:'1px solid var(--border-subtle)' }}>
    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
      <div style={{ width:5, height:5, borderRadius: T.radius.pill, background:tone||'var(--accent)' }}/>
      <span style={{ fontSize:12, fontWeight:600, color:'var(--text-primary)', fontFamily:T.font.sans }}>{title}</span>
    </div>
    <div style={{ fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.7, paddingLeft: 12 }}>{children}</div>
  </div>
);

// ΤΑ 10 ΗΤΑΝ ΚΑΤΩ ΑΠΟ ΤΟ ΔΑΠΕΔΟ ΤΟΥ ΕΡΓΟΥ ΚΑΙ ΚΑΝΕΙΣ ΔΕΝ ΤΟ ΕΙΧΕ ΔΕΙ. Οι έξι
// επικεφαλίδες της φόρμας ενοικιαστή («Ποιος είναι ο ενοικιαστής», «Το ενοίκιο»,
// «Εγγύηση», «Κατάσταση επίπλωσης», «Μισθωτήριο και λοιπά έγγραφα») γράφονταν σε
// δέκα στιγμές, κεφαλαία και με αραίωση, δηλαδή στο πιο δυσανάγνωστο συνδυασμό
// που υπάρχει. Δεν είχαν μετρηθεί ποτέ επειδή η φόρμα ζει πίσω από κουμπί και
// καμία σκηνή του πάγκου δεν την άνοιγε.
/** `flush`: δίπλα σε πεδίο, χωρίς κάτω περιθώριο, ώστε να ζυγίζουν στην ίδια ευθεία. */
export function SectionTitle({ children, info, flush }: { children: React.ReactNode; info?: string; flush?: boolean }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:flush?0:12 }}>
      <span style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3, color:'var(--text-secondary)', fontFamily:T.font.sans, fontWeight: 600 }}>{children}</span>
      {info&&<InfoDot text={info} label={typeof children==='string'?children:undefined}/>}
    </div>
  );
}

/**
 * Σειρά επιλογών με ετικέτα πεδίου, όπως κάθε άλλο πεδίο της φόρμας.
 *
 * ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Οι σειρές από κουμπάκια (διάρκεια, κατηγορία, επίπλωση) ήταν
 * τα ΜΟΝΑ χειριστήρια της φόρμας χωρίς ετικέτα: ο χρήστης έβλεπε επτά κουμπιά
 * και μάντευε τι διαλέγει, ενώ κάθε διπλανό πεδίο είχε ετικέτα από πάνω. Δύο
 * ιδιώματα για το ίδιο πράγμα, στην ίδια οθόνη.
 */
/**
 * ΤΟ ΚΟΥΜΠΑΚΙ ΕΠΙΛΟΓΗΣ, ΜΙΑ ΦΟΡΑ.
 *
 * ΤΙ ΜΕΤΡΗΘΗΚΕ ΣΤΗ ΦΟΡΜΑ ΕΝΟΙΚΙΑΣΤΗ. Τρεις σειρές κουμπιών, γραμμένες τρεις
 * φορές με το χέρι, με τρεις διαφορετικές ρυθμίσεις:
 *
 *   «Κατοικία / Επαγγελματική»   padding 8/18, 12px, βάρος 700  →  ύψος 32
 *   «Διάρκεια» (επτά κουμπιά)    padding 8/16, 11px, βάρος 600  →  ύψος 31
 *   «Κατάσταση επίπλωσης»        padding 8/16, 12px, βάρος 700  →  ύψος 32
 *
 * Ενα εικονοστοιχείο διαφορά ανάμεσα σε δύο σειρές που κάθονται η μία κάτω από
 * την άλλη· δύο μεγέθη γραμμάτων για την ίδια πράξη. Δεν το βλέπει κανείς
 * ονομαστικά· φαίνεται ως «κάτι δεν κάθεται καλά».
 *
 * Το ύψος έρχεται από την κοινή κλίμακα (T.h.sm), όχι από padding: με padding,
 * κάθε αλλαγή μεγέθους γραμμάτων μετακινεί σιωπηλά το ύψος.
 */
export function Chip({ on, onClick, children }: { on:boolean; onClick:()=>void; children:React.ReactNode }) {
  // shape="chip" (το προεπιλεγμένο): τα κουμπάκια στέκονται μόνα τους μέσα στη
  // <ChipRow>, χωρίς ράγα με δικό της περίγραμμα γύρω τους.
  return <ChipToggle on={on} onClick={onClick}>{children}</ChipToggle>;
}

export function ChipRow({ label, groupLabel, info, flush, children }: { label?:string; groupLabel?:string; info?:string; flush?:boolean; children:React.ReactNode }) {
  return (
    // ΜΕΣΑ ΣΕ ΚΕΛΙ ΠΛΕΓΜΑΤΟΣ ΤΟ ΠΕΡΙΘΩΡΙΟ ΕΙΝΑΙ ΛΑΘΟΣ. Το πλέγμα στοιχίζει τα
    // κελιά του στο κάτω άκρο· δώδεκα εικονοστοιχεία κάτω από τα κουμπάκια τα
    // σηκώνουν τόσο ψηλότερα από το πεδίο δίπλα τους. Το `flush` το αφαιρεί.
    <div style={flush ? undefined : { marginBottom:12 }}>
      {/* ΤΟ ΙΔΙΟ ΟΝΟΜΑ ΓΡΑΦΟΤΑΝ ΔΥΟ ΦΟΡΕΣ, ΣΕ ΑΠΟΣΤΑΣΗ ΕΞΗΝΤΑ ΕΙΚΟΝΟΣΤΟΙΧΕΙΩΝ.
          Η ενότητα έλεγε «ΚΑΤΑΣΤΑΣΗ ΕΠΙΠΛΩΣΗΣ» και το μοναδικό χειριστήριό της
          «Κατάσταση επίπλωσης»: ίδιες λέξεις, δύο μεγέθη, καμία νέα πληροφορία.
          Οπου η ενότητα έχει ΕΝΑ χειριστήριο με το όνομά της, ο τίτλος της
          ΕΙΝΑΙ η ετικέτα: η σειρά παραλείπει τη δική της και δηλώνει το όνομα
          στο `groupLabel`, ώστε ο αναγνώστης οθόνης να ακούει «Κατάσταση
          επίπλωσης, ομάδα» και να μη χάσει τίποτα. */}
      {label&&<div style={fieldLabelStyle}><span>{label}{info&&<InfoDot text={info} label={label}/>}</span></div>}
      {/* ══ ΤΑ ΚΟΥΜΠΑΚΙΑ ΚΑΘΟΝΤΑΙ ΣΕ ΚΟΥΤΙ ΥΨΟΥΣ ΠΕΔΙΟΥ ═══════════════════════
          Δίπλα σε πεδίο των 40, μια σειρά κουμπακιών των 32 είναι οκτώ
          εικονοστοιχεία κοντύτερη. Με στοίχιση στο κάτω άκρο, το κοντύτερο κελί
          ξεκινά χαμηλότερα και η ΕΤΙΚΕΤΑ του πέφτει οκτώ πιο κάτω από τη διπλανή:
          δύο ονόματα στην ίδια σειρά, σε δύο ύψη. Το ίδιο κόλπο με το
          `ToggleField`: το ύψος του πεδίου μπαίνει στο κουτί, το χειριστήριο
          κεντράρεται μέσα του. */}
      <div role="group" aria-label={label ?? groupLabel} style={{ display:'flex', gap:6, flexWrap:'wrap' as const, alignItems:'center', minHeight:T.h.lg }}>{children}</div>
    </div>
  );
}

/**
 * Το «γιατί το ζητάμε» του μητρώου, ΩΣ ΚΕΙΜΕΝΟ, για να μπει πίσω από κουκκίδα.
 *
 * ΗΤΑΝ COMPONENT ΚΑΙ ΤΥΠΩΝΕ ΠΑΡΑΓΡΑΦΟ ΚΑΤΩ ΑΠΟ ΚΑΘΕ ΠΕΔΙΟ. Είκοσι φορές στην
 * ίδια φόρμα: κάθε πεδίο κουβαλούσε δύο σειρές εξήγησης και ο υπότιτλος του
 * παραθύρου το διαφήμιζε («κάθε πεδίο λέει γιατί»). Το αποτέλεσμα ήταν φόρμα
 * που διαβάζεται σαν εγχειρίδιο, με τα ΧΕΙΡΙΣΤΗΡΙΑ να χάνονται μέσα στο κείμενο.
 *
 * Το ίδιο το UIComponents το έχει ήδη γραμμένο: «Κείμενο σημαίνει επεξήγηση,
 * και η επεξήγηση ζει πίσω από την κουκκίδα». Η φόρμα ακολουθεί πλέον τον
 * κανόνα του σπιτιού της. Καμία πληροφορία δεν χάθηκε: άλλαξε μόνο από
 * μονίμως ορατή σε ένα άγγιγμα μακριά.
 */
export const whyOf = (id:string):string|undefined => fieldDecision(id, tenantFieldCtx(true,1)).why || undefined;

/**
 * ΤΟ ΟΝΟΜΑ ΤΟΥ ΠΕΔΙΟΥ, ΑΠΟ ΤΗΝ ΙΔΙΑ ΠΗΓΗ ΜΕ ΤΟ «ΓΙΑΤΙ».
 *
 * ΕΝΑ ΠΡΑΓΜΑ ΕΙΧΕ ΔΥΟ ΟΝΟΜΑΤΑ ΚΑΙ ΤΑ ΔΥΟ ΣΤΗΝ ΙΔΙΑ ΟΘΟΝΗ. Το μητρώο έλεγε
 * «Μηνιαίο μίσθωμα», η φόρμα έγραφε «Μηνιαίο ενοίκιο»· το μητρώο «IBAN
 * είσπραξης», η φόρμα «IBAN Είσπραξης Ενοικίου»· το μητρώο «Τηλέφωνο», η φόρμα
 * «Κινητό τηλέφωνο»· το μητρώο «Εγγύηση», η φόρμα «Ποσό εγγύησης». Και η μπάρα
 * «τι λείπει» στην κορυφή διαβάζει ΤΟ ΜΗΤΡΩΟ: ο χρήστης έβλεπε «λείπει το
 * Μηνιαίο μίσθωμα» και έψαχνε πεδίο με αυτό το όνομα, που δεν υπήρχε.
 *
 * Πλέον η φόρμα δεν γράφει ονόματα: τα ζητά. Οποιο πεδίο έχει καταχώρηση στο
 * μητρώο παίρνει από εκεί και το όνομά του και την εξήγησή του, οπότε τα δύο
 * δεν μπορούν να αποκλίνουν.
 */
export const labelOf = (id:string):string => fieldDecision(id, tenantFieldCtx(true,1)).label;

// ΤΙ ΕΦΥΓΕ: το `SvcSection` (πέντε πτυσσόμενες ενότητες υπηρεσιών) και το
// `SplitBar` (συρόμενη κατανομή κόστους 0–100 ανά μηχάνημα). Υπήρχαν για να
// στεγάσουν 15 πεδία συντηρήσεων και 9 μετρητών· με ελεύθερες γραμμές δεν
// χρειάζονται. Το «ποιος πληρώνει» είναι πλέον τρεις επιλογές, όχι δρομέας.

/**
 * ΑΡΙΘΜΟΣ ΚΑΙ ΕΤΙΚΕΤΑ, ΣΤΟ ΚΕΝΤΡΟ ΤΟΥ ΚΟΥΤΙΟΥ (απόφαση ιδιοκτήτη, 27/12/2026). Ήταν
 * αριστερά και πάνω: μια γειτονική κάρτα με τρίτη γραμμή ψήλωνε τη σειρά και το
 * περιεχόμενο κρεμόταν. Δύο γραμμές σε κάθε κάρτα, ποτέ τρεις: το πλήθος μπαίνει στην
 * ετικέτα. Οι αριθμοί μιας σειράς κάθονται έτσι στην ίδια ευθεία.
 */
export function KpiCard({ label, value, color='var(--text-primary)' }: { label:string; value:string; color?:string }) {
  return (
    <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:'16px 8px', minHeight:84, minWidth:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center', gap:8 }}>
      <div style={{ fontSize:20, fontWeight:700, color, fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', letterSpacing:'-0.02em', lineHeight:1, whiteSpace:'nowrap' }}>{value}</div>
      <div style={{ fontWeight:600, fontSize:'var(--fs-sm)', lineHeight:1.25, color:'var(--text-secondary)', fontFamily:T.font.sans, textWrap:'balance' }}>{label}</div>
    </div>
  );
}

export function StatusBadge({ label, color, bg }: { label:string; color:string; bg:string }) {
  return (
    <span style={{ display:'inline-flex', alignItems:'center', padding:'3px 10px', borderRadius:T.radius.badge, fontSize:'10px', letterSpacing:'0.08em', textTransform:'uppercase' as const, color, background:bg, border:`1px solid color-mix(in srgb, ${color} 20%, transparent)`, fontFamily:T.font.sans, fontWeight:600 }}>
      {label}
    </span>
  );
}

export function DataRow({ label, value, mono=false }: { label:string; value:React.ReactNode; mono?:boolean }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'9px 0', borderBottom:'1px solid var(--border-subtle)' }}>
      <span style={{ fontSize:'12px', color:'var(--text-secondary)', fontFamily:T.font.sans }}>{label}</span>
      <span style={{ fontSize:'12px', color:'var(--text-primary)', fontFamily:mono?T.font.num:T.font.sans, fontVariantNumeric:(mono?'tabular-nums':'normal') as 'tabular-nums'|'normal', fontWeight:mono?600:400, textAlign:'right' as const, maxWidth:'55%' }}>{value}</span>
    </div>
  );
}

export function AlertBar({ text, level='warning' }: { text:string; level?:'critical'|'warning'|'info' }) {
  const color = level==='critical' ? 'var(--negative)' : level==='warning' ? 'var(--warning)' : 'var(--accent)';
  const bg    = level==='critical' ? 'var(--negative-dim)' : level==='warning' ? 'var(--warning-dim)' : 'var(--accent-dim)';
  return (
    <div style={{ background:bg, border:`1px solid color-mix(in srgb, ${color} 26%, transparent)`, borderLeft:`3px solid ${color}`, borderRadius:T.radius.inner, padding:'10px 16px', marginBottom:8, fontSize:'12px', color, fontFamily:T.font.sans, fontWeight:500, lineHeight:1.5 }}>
      {text}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ «ΣΚΟΡ ΕΝΟΙΚΙΑΣΤΗ» ΕΦΥΓΕ ΚΑΙ Η ΕΤΙΚΕΤΑ ΜΑΖΙ ΤΟΥ
//
// Ήταν: 100 − απλήρωτες×8 − καθυστερήσεις×4 − min(μέση×0,5 · 15) + προφίλ×10,
// με κατώφλια 85/70/50 και ετικέτες «Άριστος / Καλός / Μέτριος / Προβληματικός».
// Δύο ανεξάρτητα λάθη:
//   1. Το `profilePts` μέτραγε πόσα από email/τηλέφωνο/ΑΦΜ/IBAN/ταυτότητα είχε
//      πληκτρολογήσει Ο ΕΚΜΙΣΘΩΤΗΣ. Ο ενοικιαστής περνούσε από «Μέτριος» σε
//      «Καλός» επειδή ο ιδιοκτήτης βρήκε ένα IBAN. Ο άνθρωπος που αξιολογείται
//      δεν είχε καμία σχέση με τη μεταβολή της αξιολόγησής του.
//   2. Τα βάρη και τα κατώφλια δεν προέρχονταν από πουθενά και το αποτέλεσμα
//      ήταν ένας χαρακτηρισμός πάνω σε όνομα ανθρώπου.
// Μένουν τα γεγονότα: πόσες δόσεις πληρώθηκαν, πόσες λείπουν, μέση καθυστέρηση.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Οι ειδοποιήσεις που ΠΡΟΚΥΠΤΟΥΝ ΑΠΟ ΗΜΕΡΟΛΟΓΙΟ Ή ΑΠΟ ΑΠΛΗΡΩΤΕΣ ΔΟΣΕΙΣ.
 *
 * Έφυγαν τα «πρότυπα»: το παλιό «Πρότυπο καλοκαιριού» ενεργοποιούνταν με ΔΥΟ
 * καθυστερήσεις. Δύο σημεία δεν είναι πρότυπο και το app το παρουσίαζε ως
 * πρόβλεψη. Ό,τι μένει είναι μετρήσιμο σήμερα: μια ημερομηνία και ένα πλήθος.
 */
export function leaseAlerts(payments:RentPayment[], tenant:Tenant|null, en?:TenantsEn['alerts']):{text:string;level:'critical'|'warning'|'info'}[] {
  if (!tenant) return [];
  const alerts:{text:string;level:'critical'|'warning'|'info'}[]=[];
  const d=daysLeft(tenant.lease_end);
  // Τα αγγλικά: ίδια κατώφλια, ίδια σειρά, ίδια επίπεδα.
  if(en){
    if(d!==null){
      if(d<0) alerts.push({text:en.ended,level:'critical'});
      else if(d<=30) alerts.push({text:en.endsSoon(d),level:'critical'});
      else if(d<=60) alerts.push({text:en.endsTalk(d),level:'warning'});
      else if(d<=90) alerts.push({text:en.ends(d),level:'info'});
    }
    const open=payments.filter(p=>!p.paid).length;
    if(open>=2) alerts.push({text:en.unpaid(open),level:'critical'});
    return alerts;
  }
  if(d!==null){
    if(d<0) alerts.push({text:'Το μισθωτήριο έχει λήξει, ανανέωσε ή ξεκίνα διαδικασία αποχώρησης',level:'critical'});
    // Το «Κρίσιμο:» και το «απαιτείται άμεση ενέργεια» τα έλεγε ήδη το χρώμα·
    // η πρόταση λέει μόνο το γεγονός. Και το «σε 1 ημέρες» δεν γράφεται.
    else if(d<=30) alerts.push({text:`Το μισθωτήριο λήγει ${d===0?'σήμερα':d===1?'αύριο':`σε ${d} ημέρες`}`,level:'critical'});
    else if(d<=60) alerts.push({text:`Το μισθωτήριο λήγει σε ${d} ημέρες: ξεκίνα τη συζήτηση για ανανέωση`,level:'warning'});
    else if(d<=90) alerts.push({text:`Το μισθωτήριο λήγει σε ${d} ημέρες`,level:'info'});
  }
  const unpaid=payments.filter(p=>!p.paid);
  // Μόνο από δύο και πάνω, οπότε ο πληθυντικός είναι πάντα σωστός.
  if(unpaid.length>=2) alerts.push({text:`${unpaid.length} απλήρωτα ενοίκια`,level:'critical'});
  return alerts;
}

// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΑ ΠΕΔΙΑ ΒΛΕΠΕΙ ΑΥΤΟΣ Ο ΧΡΗΣΤΗΣ — μία πηγή: lib/property/fields.ts
//
// Η καρτέλα Ενοικιαστής υπάρχει ΜΟΝΟ σε μακροχρόνια μίσθωση (visibility.ts:
// `tenant: ['rent_long']`), οπότε η κατάσταση είναι σταθερή. Ό,τι αλλάζει μέσα
// στη φόρμα είναι η ΕΠΙΛΟΓΗ του χρήστη για την επίπλωση: γυμνό διαμέρισμα δεν
// έχει παρεχόμενες υπηρεσίες, άρα δεν έχει και τα πεδία τους.
// ═══════════════════════════════════════════════════════════════════════════

export const tenantFieldCtx = (furnished:boolean, propertyCount:number):FieldContext => ({
  status:'rent_long', business:false, doubleEntry:false, propertyCount, furnished,
});

/** Γραμμή συμμόρφωσης: τι λείπει για να κλείσει η δήλωση, με το γιατί. */
export function MissingCriticalBar({ missing, en }:{ missing:FieldDecision[];
  /** Τα αγγλικά: η αρχή της πρότασης και τα ονόματα των πεδίων. */
  en?:{ head:(n:number)=>string; fields:Record<string, readonly [string,string]> } }) {
  if(!missing.length) return null;
  return (
    /* ═══ ΕΛΕΓΕ ΔΥΟ ΦΟΡΕΣ ΤΟ ΙΔΙΟ, ΜΕ ΤΑ ΙΔΙΑ ΛΟΓΙΑ ══════════════════════════
       Η μπάρα τύπωνε για κάθε πεδίο που λείπει το «γιατί» του μητρώου, ΑΥΤΟΥΣΙΟ:
       «Το Ε2 ζητά ΑΦΜ μισθωτή. Χωρίς αυτό η δήλωση δεν κλείνει.» Και τριάντα
       εικονοστοιχεία πιο κάτω, το κυκλάκι δίπλα στο πεδίο ΑΦΜ τύπωνε την ίδια
       πρόταση, από την ίδια σταθερά. Με πέντε πεδία που λείπουν, αυτό είναι
       πέντε παράγραφοι πάνω από την πρώτη ερώτηση της φόρμας.

       Η μπάρα κρατά τη δουλειά που κάνει ΜΟΝΟ αυτή: λέει ΠΟΣΑ και ΠΟΙΑ. Το
       γιατί ζει δίπλα στο πεδίο, εκεί που χρησιμεύει. */
    <div style={{ background:'var(--warning-dim)', border:'1px solid color-mix(in srgb, var(--warning) 26%, transparent)', borderLeft:'3px solid var(--warning)', borderRadius:T.radius.inner, padding:'12px 16px', marginBottom:16, fontSize:12, fontFamily:T.font.sans, lineHeight:1.6 }}>
      <span style={{ fontWeight:600, color:'var(--warning)' }}>
        {en?en.head(missing.length):missingForDeclaration(missing.length)}
      </span>{' '}
      <span style={{ color:'var(--text-secondary)' }}>{missing.map(m=>en?.fields[m.id]?.[0]??m.label).join(', ')}</span>
    </div>
  );
}

/**
 * ΜΙΑ ΓΡΑΜΜΗ ΑΝΕΒΑΣΜΑΤΟΣ ΑΡΧΕΙΟΥ, ΓΡΑΜΜΕΝΗ ΜΙΑ ΦΟΡΑ.
 *
 * Η φόρμα του ενοικιαστή είχε ΔΥΟ: μία για το μισθωτήριο και μία για την
 * ταυτότητα. Ιδιο ένθετο πλαίσιο, ίδιο κρυφό `<input type=file>`, ίδια λίστα
 * ονομάτων με κουκκίδα, γραμμένα δύο φορές με διαφορετικά περιθώρια (20 και 16),
 * διαφορετική διάταξη (κουμπί κάτω από το κείμενο, κουμπί δίπλα στο κείμενο) και
 * διαφορετική σειρά κειμένου. Δύο σχήματα για την ίδια πράξη, στην ίδια οθόνη.
 *
 * Η ΚΟΥΚΚΙΔΑ ΗΤΑΝ ΠΡΑΣΙΝΗ ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΝΕΑ. Το όνομα ενός αρχείου που
 * ανέβηκε δεν είναι «καλά νέα» — είναι κατάσταση. Παίρνει το χρώμα του
 * κειμένου, όπως κάθε άλλη κατάσταση της εφαρμογής.
 */
export function FilePickRow({ label, hint, busy, docs, onPick, en }: {
  label: string; hint?: string; busy: boolean;
  /** Τα δύο λεκτικά του κουμπιού στα αγγλικά. */
  en?: TenantsEn['file'];
  docs: readonly { id: string; file_name: string }[];
  onPick: (f: File) => void;
}) {
  return (
    <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:'14px 16px', marginBottom:14 }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap' as const }}>
        <div style={{ minWidth:0 }}>
          <div style={{ fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans }}>{label}</div>
          {hint&&<div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, marginTop: 4 }}>{hint}</div>}
        </div>
        <label style={{ ...sty.btnSm, cursor:busy?'default':'pointer', opacity:busy?0.6:1, whiteSpace:'nowrap' as const }}>
          {en?(busy?en.uploading:en.pick):busy?'Ανέβασμα…':'Επιλογή αρχείου'}
          <input type="file" accept=".pdf,image/*" style={{ display:'none' }} disabled={busy}
            onChange={e=>{ const f=e.target.files?.[0]; if(f) onPick(f); e.currentTarget.value=''; }}/>
        </label>
      </div>
      {docs.length>0&&(
        <div style={{ marginTop:12, display:'flex', flexDirection:'column' as const, gap:6 }}>
          {docs.map(d=>(
            <div key={d.id} style={{ display:'flex', alignItems:'center', gap:8, fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans, minWidth:0 }}>
              <span style={{ width:5, height:5, borderRadius: T.radius.pill, background:'var(--text-tertiary)', flexShrink:0 }}/>
              <span style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' as const }}>{d.file_name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Ποια κρίσιμα πεδία είναι όντως συμπληρωμένα, για τον ίδιο ενοικιαστή. */
export const filledTenantIds = (t:{full_name?:string|null;afm?:string|null;lease_category?:string|null;lease_start?:string|null;monthly_rent?:number|null;rent_iban?:string|null}):Set<string> => {
  const set=new Set<string>();
  if(t.full_name) set.add('tenant.full_name');
  if(t.afm) set.add('tenant.afm');
  if(t.lease_category) set.add('tenant.lease_category');
  if(t.lease_start) set.add('tenant.lease_start');
  if(t.monthly_rent) set.add('tenant.rent');
  if(t.rent_iban) set.add('tenant.rent_iban');
  return set;
};

// ─── Payment Bar Chart ────────────────────────────────────────────────────────
// ── Η ΚΑΘΥΣΤΕΡΗΣΗ ΣΕ ΤΡΙΑ ΣΚΑΛΙΑ, ΜΕ ΣΧΗΜΑ ΚΑΙ ΛΕΞΗ ─────────────────────────────
// Ηταν τέσσερα χρώματα: πράσινο → ΜΠΛΕ → κίτρινο → κόκκινο. Το μπλε σε αυτή
// την εφαρμογή σημαίνει «πάτησέ με» και η «μικρή καθυστέρηση» το φορούσε σαν
// σύνδεσμο· και τα τέσσερα ξεχώριζαν ΜΟΝΟ με απόχρωση, άρα όχι για όποιον δεν
// βλέπει χρώματα. Τρία σκαλιά από το κοινό λεξιλόγιο (lib/core/status.ts),
// το καθένα με δικό του εικονίδιο μέσα στη μπάρα και λέξη στο υπόμνημα.
type Lateness = 'ontime' | 'late' | 'unpaid'
const LATENESS: Record<Lateness, { color: string; label: string; Icon: typeof Check }> = {
  ontime: { color: statusColor('paid'),    label: 'Εμπρόθεσμη',      Icon: Check },
  late:   { color: statusColor('partial'), label: 'Εκπρόθεσμη',     Icon: Clock },
  unpaid: { color: statusColor('overdue'), label: 'Απλήρωτη',        Icon: X },
}
const latenessOf = (p: RentPayment): Lateness => !p.paid ? 'unpaid' : (p.days_late || 0) > 0 ? 'late' : 'ontime'

export function PaymentBars({ payments }:{payments:RentPayment[]}) {
  // Τα αγγλικά του γραφήματος, ή `null` στα ελληνικά.
  const B=useAppEn('tenants');
  const W=B?.bars;
  const mon=(m:number)=>B?B.monthShort(m-1):MONTHS_SHORT[m-1];
  if(!payments.length) return (
    <EmptyState icon={<BarChart3 size={20}/>} title={W?W.empty[0]:'Καμία πληρωμή ακόμη'} hint={W?W.empty[1]:'Το γράφημα 12 μηνών ξεκινά με την πρώτη είσπραξη.'} />
  );
  const last12=[...payments].sort((a,b)=>b.period_year-a.period_year||b.period_month-a.period_month).slice(0,12).reverse();
  return (
    <div>
      <div style={{ display:'flex', alignItems:'flex-end', gap: 4, height:72, marginBottom:6 }}>
        {last12.map((p)=>{
          const late=p.days_late||0;
          const L=LATENESS[latenessOf(p)];
          const says=W
            ? `${mon(p.period_month)} ${p.period_year}: ${p.paid?W.paid:W.unpaid}${late>0?W.late_by(late):''}`
            : `${MONTHS_SHORT[p.period_month-1]} ${p.period_year}: ${p.paid?'Εξοφλήθη':'Απλήρωτη'}${late>0?` (καθυστέρηση ${days(late)})`:''}`;
          return (
            <div key={p.id} role="img" aria-label={says} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center' }}
              title={says}>
              <div style={{ width:'100%', height:p.paid?72:36, background:L.color, borderRadius:'3px 3px 0 0', transition:'height 0.4s ease', display:'flex', justifyContent:'center', paddingTop:4, color:'var(--on-tone)' }}>
                <L.Icon size={10} strokeWidth={3} aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display:'flex', gap: 4 }}>
        {last12.map((p,i)=>(
          <div key={i} style={{ flex:'1 1 0', minWidth:0, display:'flex', justifyContent:'center', fontSize:'clamp(11px, 2.5vw, var(--fs-xs))', color:'var(--text-tertiary)', textAlign:'center' as const, fontFamily:T.font.sans }}>
            {mon(p.period_month)}
          </div>
        ))}
      </div>
      {/* Μία γραμμή, στο κέντρο: στα 390 η τρίτη ετικέτα έπεφτε μόνη της από κάτω. */}
      <div style={{ display:'flex', flexWrap:'wrap' as const, justifyContent:'center', gap:'10px clamp(6px, 3vw - 3px, 20px)', marginTop:14 }}>
        {(Object.keys(LATENESS) as Lateness[]).map(k=>({ ...LATENESS[k], label:W?W[k]:LATENESS[k].label })).map(({color,label,Icon})=>(
          <div key={label} style={{ display:'flex', alignItems:'center', gap: 4 }}>
            <span style={{ width:14, height:14, borderRadius:3, background:color, flexShrink:0, display:'inline-flex', alignItems:'center', justifyContent:'center', color:'var(--on-tone)' }}>
              <Icon size={9} strokeWidth={3} aria-hidden="true" />
            </span>
            <span style={{ fontSize: 'var(--fs-xs)', color:'var(--text-secondary)', fontFamily:T.font.sans }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Dashboard View ────────────────────────────────────────────────────────────
