'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΠΡΩΤΟΚΟΛΛΟ ΠΑΡΑΔΟΣΗΣ ΚΑΙ ΠΑΡΑΛΑΒΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Ό,τι καταγράφεται εδώ κρίνεται μήνες αργότερα, όταν ο μισθωτής φύγει και
// διαφωνήσετε για την εγγύηση. Γι' αυτό η κατάσταση κάθε αντικειμένου
// παγιώνεται σε στιγμιότυπο με ημερομηνία και το έντυπο τυπώνεται με θέσεις
// υπογραφής: δεν είναι λογιστική κατάσταση, είναι έγγραφο που υπογράφεται.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useId, useMemo } from 'react'
import { createClient as createSupabaseClient } from '@/lib/supabase/client'
import { T, Btn, ChipToggle, EmptyState, ABSENT, formGrid, fieldRow, RuntimeImg } from '@/components/Theme'
import { CustomSelect, TextInput, DatePicker } from '../UIComponents'
import { ClipboardCheck } from 'lucide-react'
import { notifyError } from '@/components/Toast'
import { uploadPath } from '@/lib/core/uploadPath'
import { uploadUserScoped } from '@/lib/storage/scopedUpload'
import { INVENTORY_PHOTOS_BUCKET, signInventoryPhotos, useInventoryPhotoUrls } from '@/lib/storage/inventoryPhotos'
import { reportHead, reportHeader, reportDisclaimer, openReportAsync, rEsc, rDate } from '../reportPdf'
import { INK, INK_FAINT, INK_MUTED, PAPER_ALT, RULE } from '@/lib/print/ink'
import { athensToday } from '@/lib/core/time'
import { CONDITIONS, CONDITION_COLOR, conditionLabel, type InventoryItem, type InventoryHandover, type HandoverIntent } from './model'
import { fmtDate, handoverNotes } from './calc'
import { itemsWord } from '@/lib/ui/countWords'
import { Badge, SectionLabel, labelStyle } from './Bits'
import { MSG, SAY, failed } from '@/lib/core/dbError'
import { useAppEn } from '@/lib/i18n/appEn'
import { useInventoryShow } from './useInventoryShow'

const supabase = createSupabaseClient()


// Πλέγμα με περιγράμματα και θέσεις υπογραφής: ένα πρωτόκολλο παράδοσης είναι
// έντυπο που συμπληρώνεται και υπογράφεται, όχι λογιστική κατάσταση.
const HANDOVER_CSS = `
  table.grid{margin-top:18px}
  table.grid th{background:${PAPER_ALT};padding:8px;border:1px solid ${RULE};font-size: 11px}
  table.grid td{padding:8px;border:1px solid ${RULE};color:${INK_MUTED};font-size:12px}
  .shot{width:64px;height:64px;object-fit:cover;border-radius:6px;border:1px solid ${RULE}}
  .shot-at{font-size: 11px;color:${INK_FAINT}}
  .hnotes{margin-top:18px;font-size:12px;line-height:1.6;color:${INK_MUTED};white-space:pre-line}
  .sig{margin-top:48px;display:flex;gap:60px;break-inside:avoid}
  .sig-box{flex:1;border-top:2px solid ${INK};padding-top:8px;font-size:11px;color:${INK_MUTED}}
`

// Στα 390 το όνομα έδειχνε «Κλι…» και οι παρατηρήσεις είχαν 28 εικονοστοιχεία: τέσσερις
// στήλες σε πλάτος για δύο. Στο τηλέφωνο κατάσταση και παρατηρήσεις παίρνουν δική τους σειρά.
const ROW_CSS = `
  .hov-row{display:grid;grid-template-columns:44px minmax(0,1.4fr) 150px minmax(0,1.6fr);gap:14px;align-items:center}
  @media (max-width:640px){.hov-row{grid-template-columns:44px minmax(0,1fr);gap:10px 12px}.hov-row>:nth-child(n+3){grid-column:1/-1;min-width:0}}
`

// Πλέγμα καρτών με φωτογραφία: η έκθεση προς τον ασφαλιστή είναι φωτογραφική
// τεκμηρίωση, όχι πίνακας. Οι τρεις μετρικές από πάνω χρησιμοποιούν το κοινό
// `.kpis`/`.kpi`, οπότε δεν ξαναγράφονται εδώ.

export function HandoverTab({items,handovers,propertyId,userId,onSaved,seed}:{items:InventoryItem[];handovers:InventoryHandover[];propertyId:string;userId:string;onSaved:()=>void;seed?:(HandoverIntent&{n:number})|null}) {
  const IV = useAppEn('inventory');
  const X = useAppEn('errors');
  const show = useInventoryShow();
  const [mode,setMode] = useState<'list'|'new'|'compare'>('list')
  const [type,setType] = useState<'check_in'|'check_out'>('check_in')
  const [tenantName,setTenantName] = useState(''); const [tenantPhone,setTenantPhone] = useState('')
  const [handoverDate,setHandoverDate] = useState(''); const [notes,setNotes] = useState('')
  const [meters,setMeters] = useState(''); const [keys,setKeys] = useState('')
  const nameId = useId(); const phoneId = useId(); const notesId = useId(); const metersId = useId(); const keysId = useId()
  const [itemConds,setItemConds] = useState<Record<string,{condition:string;notes:string;photo?:string}>>({})
  const [saving,setSaving] = useState(false)
  const [uploadingId,setUploadingId] = useState<string|null>(null)
  const [cmpA,setCmpA] = useState(''); const [cmpB,setCmpB] = useState('')
  const [fromTenant,setFromTenant] = useState('')
  const uploadCondPhoto = async(itemId:string,file:File) => {
    setUploadingId(itemId)
    const {path,error}=await uploadUserScoped(supabase,INVENTORY_PHOTOS_BUCKET,uploadPath(file.name,`${propertyId}/handover`),file,{upsert:true})
    if(error){notifyError(failed(MSG.upload));setUploadingId(null);return}
    // Ιδιωτικό bucket: στο πρωτόκολλο γράφεται η ΔΙΑΔΡΟΜΗ «<uid>/<ακίνητο>/handover/…».
    // Το ακίνητο στη διαδρομή κρίνει ποιος βλέπει (private.inventory_photo_visible).
    setItemConds(p=>({...p,[itemId]:{...p[itemId],photo:path}}))
    setUploadingId(null)
  }
  // Μία υπογραφή για ό,τι δείχνει η καρτέλα: φωτογραφίες αντικειμένων, φωτογραφίες
  // κατάστασης του πρωτοκόλλου που γράφεται και των αποθηκευμένων. Η εκτύπωση
  // ανοίγει συγχρονικά (φύλακας αναδυόμενων), οπότε παίρνει έτοιμους συνδέσμους.
  const photoUrls = useInventoryPhotoUrls(supabase, useMemo(()=>[
    ...items.map(i=>i.photo_url),
    ...Object.values(itemConds).map(c=>c.photo||''),
    ...handovers.flatMap(h=>(h.items_snapshot||[]).flatMap(x=>[x.condition_photo||'',x.photo_url||''])),
  ].filter(Boolean),[items,itemConds,handovers])).urls
  // ΤΡΕΙΣ ΠΡΟΣΑΡΜΟΓΕΣ ΚΑΤΑ ΤΗΝ ΑΠΟΔΟΣΗ, ΟΧΙ ΤΡΙΑ EFFECT. Ολες ήταν «όταν αλλάξει
  // αυτό, γράψε εκείνο»: ως effect, η οθόνη ζωγραφιζόταν πρώτα με τα ΠΑΛΙΑ και
  // μετά με τα νέα. Σε πρωτόκολλο παράδοσης, το ενδιάμεσο καρέ δείχνει
  // καταστάσεις αντικειμένων από άλλη παράδοση. Η React το ονομάζει «adjusting
  // state when a prop changes».
  //
  // Reset ΜΟΝΟ όταν μπαίνουμε σε νέο πρωτόκολλο (αλλαγή mode), όχι σε κάθε
  // refetch των items.
  const [modeSeen,setModeSeen]=useState(mode)
  if(mode!==modeSeen){
    setModeSeen(mode)
    if(mode==='new'){const init:Record<string,{condition:string;notes:string;photo?:string}>={};items.forEach(i=>{init[i.id]={condition:i.condition,notes:''}});setItemConds(init)}
    if(mode==='list')setFromTenant('')
  }
  // Αν αλλάξουν τα items ενώ συμπληρώνουμε, πρόσθεσε μόνο τα νέα — διατήρησε
  // κατάσταση, σημειώσεις και φωτογραφίες σε εξέλιξη.
  const [itemsSeen,setItemsSeen]=useState(items)
  if(items!==itemsSeen){
    setItemsSeen(items)
    if(mode==='new') setItemConds(prev=>{const next={...prev};items.forEach(i=>{if(!next[i.id])next[i.id]={condition:i.condition,notes:''}});return next})
  }
  // Prefill από deep-link (καρτέλα ενοικιαστή): άνοιξε νέο πρωτόκολλο με το
  // όνομα, το τηλέφωνο και τον τύπο έτοιμα.
  // Ξεκινά κενό: η καρτέλα προσαρτάται μαζί με τα στοιχεία και με `seed.n` εδώ η
  // προσυμπλήρωση δεν έτρεχε ποτέ.
  const [seedSeen,setSeedSeen]=useState<number|null>(null)
  if(seed&&seed.n!==seedSeen){
    setSeedSeen(seed.n)
    setMode('new')
    if(seed.tenantName){setTenantName(seed.tenantName);setFromTenant(seed.tenantName)}
    if(seed.tenantPhone)setTenantPhone(seed.tenantPhone)
    if(seed.type)setType(seed.type)
  }
  const handleSave = async() => {
    if(!tenantName.trim()){notifyError(SAY.nameRequired);return}
    setSaving(true)
    const nowIso=new Date().toISOString()
    const snap = items.map(i=>({item_id:i.id,name:i.name,category:i.category,condition_at_handover:itemConds[i.id]?.condition||i.condition,condition_notes:itemConds[i.id]?.notes||'',photo_url:i.photo_url||'',condition_photo:itemConds[i.id]?.photo||'',captured_at:itemConds[i.id]?.photo?nowIso:''}))
    const {error} = await supabase.from('inventory_handovers').insert({property_id:propertyId,user_id:userId,handover_type:type,tenant_name:tenantName,tenant_phone:tenantPhone,handover_date:handoverDate||athensToday(),notes:handoverNotes({meters,keys,notes}),items_snapshot:snap})
    if(error){notifyError((IV && X ? X.failed(IV.theHandoverRecordWasn, error) : failed('Το πρωτόκολλο δεν αποθηκεύτηκε', error)));setSaving(false);return}
    setNotes('');setMeters('');setKeys('');setMode('list');onSaved();setSaving(false)
  }
  // ΤΟ ΠΡΩΤΟΚΟΛΛΟ ΕΙΝΑΙ ΕΝΤΥΠΟ ΠΟΥ ΥΠΟΓΡΑΦΕΤΑΙ, άρα κρατά πλέγμα με περιγράμματα
  // αντί για το ύφος λογιστικής κατάστασης — αυτό είναι πραγματική διαφορά
  // εγγράφου. Ό,τι ΔΕΝ ήταν διαφορά έφυγε: η χειρόγραφη επικεφαλίδα, η
  // διακοσμητική έγχρωμη λωρίδα στην κορυφή, ένα ακόμη γκρι (#6b7280) και το
  // κουμπί «Εκτύπωση» μέσα στη σελίδα — τα άλλα οκτώ έγγραφα τυπώνονται μόνα
  // τους, αυτό περίμενε κλικ σε ένα κουμπί που το ίδιο του το CSS έκρυβε στην
  // εκτύπωση.
  const printHandover = (h:InventoryHandover) => {
    const snap=h.items_snapshot||[]
    // Φρέσκες υπογραφές ακριβώς πριν την εκτύπωση: της οθόνης μπορεί να έχουν λήξει.
    openReportAsync(async()=>{
    const urls=(await signInventoryPhotos(supabase, snap.map(x=>x.condition_photo||''))).urls
    const html = reportHead('Πρωτόκολλο παράδοσης και παραλαβής', HANDOVER_CSS)
      + `<body><div class="page">`
      + reportHeader(null, `Πρωτόκολλο ${h.handover_type==='check_in'?'παράδοσης':'παραλαβής'}`, {
          rightLabel: 'Ημερομηνία', rightValue: rDate(h.handover_date),
        })
      + `
    <h1>${rEsc(h.tenant_name)}</h1>
    <div class="sub">${[h.tenant_phone, fmtDate(h.handover_date)].filter(Boolean).map(x=>rEsc(String(x))).join(' · ')}</div>
    ${snap.length?`<table class="grid"><thead><tr><th>Αντικείμενο</th><th>Κατηγορία</th><th>Κατάσταση</th><th>Παρατηρήσεις</th><th>Φωτογραφία κατάστασης</th></tr></thead><tbody>
    ${snap.map(s=>`<tr><td>${rEsc(s.name)}</td><td>${rEsc(s.category)}</td><td>${rEsc(conditionLabel(s.condition_at_handover))}</td><td>${rEsc(s.condition_notes||ABSENT)}</td><td>${s.condition_photo&&urls[s.condition_photo]?`<img src="${rEsc(urls[s.condition_photo])}" class="shot"/>${s.captured_at?`<br><span class="shot-at">${rEsc(fmtDate(s.captured_at))}</span>`:''}`:s.condition_photo?'Η φωτογραφία δεν φορτώθηκε· άνοιξε ξανά την εκτύπωση':rEsc(ABSENT)}</td></tr>`).join('')}
    </tbody></table>`:''}
    ${h.notes?`<div class="hnotes">${rEsc(h.notes)}</div>`:''}
    <div class="sig"><div class="sig-box">Υπογραφή ιδιοκτήτη</div><div class="sig-box">Υπογραφή ενοικιαστή</div><div class="sig-box">Ημερομηνία</div></div>
    ${reportDisclaimer('Πρωτόκολλο παράδοσης και παραλαβής εξοπλισμού. Ισχύει με τις υπογραφές και των δύο μερών.')}
    </div></body></html>`
    return html
    })
  }
  if(mode==='compare') {
    const hA=handovers.find(h=>h.id===cmpA); const hB=handovers.find(h=>h.id===cmpB)
    const condOrder=['Άριστη','Καλή','Μέτρια','Κακή','Εκτός Λειτουργίας']
    const allNames=[...new Set([...(hA?.items_snapshot||[]).map(s=>s.name),...(hB?.items_snapshot||[]).map(s=>s.name)])]
    return (
      <div style={{display:'flex',flexDirection:'column',gap:16}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <p style={{fontSize:18,fontWeight:400,fontFamily:T.font.sans,color:'var(--text-primary)'}}>{IV ? IV.compareHandoverRecords : 'Σύγκριση πρωτοκόλλων'}</p>
          <Btn variant="secondary" onClick={()=>setMode('list')}>{IV ? IV.back2 : 'Πίσω'}</Btn>
        </div>
        <div style={{...formGrid(200, 270),gap:12}}>
          {[{v:cmpA,sv:setCmpA},{v:cmpB,sv:setCmpB}].map(({v,sv},i)=>(
            <div key={i}>
              <label style={labelStyle}>{IV ? IV.record : 'Πρωτόκολλο '}{i===0?(IV ? IV.a : 'Α'):(IV ? IV.b : 'Β')}</label>
              <CustomSelect ariaLabel={(IV ? IV.recordAB(i) : `Πρωτόκολλο ${i===0?'Α':'Β'}`)} value={v} onChange={sv} options={[{value:'',label:(IV ? IV.pickARecord : 'Επιλογή πρωτοκόλλου')},...handovers.filter(h=>i===0||h.id!==cmpA).map(h=>({value:h.id,label:(IV ? IV.recordOption(h.handover_type==='check_in', h.tenant_name, fmtDate(h.handover_date)) : `${h.handover_type==='check_in'?'Είσοδος':'Έξοδος'} · ${h.tenant_name} · ${fmtDate(h.handover_date)}`)}))]}/>
            </div>
          ))}
        </div>
        {hA&&hB&&(
          /* ═══ ΠΙΝΑΚΑΣ, ΟΧΙ ΠΛΕΓΜΑ ΑΠΟ divs ══════════════════════════════════
             ΤΙ ΗΤΑΝ. Η κεφαλίδα και κάθε σειρά ήταν ξεχωριστό `display:grid` με
             το ΙΔΙΟ `repeat(auto-fit, minmax(min(100%,150px),1fr))` γραμμένο δύο
             φορές. Το `auto-fit` μετρά ΚΑΘΕ πλέγμα χωριστά: στα 390 του
             τηλεφώνου, με 332 ωφέλιμα μετά τα γεμίσματα, χωρούσαν δύο στήλες των
             150 — η σειρά έσπαγε 2+1 και η κεφαλίδα από πάνω το ίδιο, οπότε το
             όνομα του δεύτερου πρωτοκόλλου κάθισε πάνω από την κατάσταση του
             πρώτου. ΤΩΡΑ οι στήλες δηλώνονται μία φορά για όλες τις γραμμές —
             δεν μπορούν να ξεσυμφωνήσουν — και με `th scope` κάθε κατάσταση
             ανακοινώνεται με το αντικείμενό της μαζί με το πρωτόκολλό της: τα 36
             κελιά ενός μέτριου εξοπλισμού διαβάζονταν ως ασύνδετα κείμενα. */
          <div className="po-table-box">
            {/* ΤΟ ΕΛΑΧΙΣΤΟ ΠΛΑΤΟΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟ ΣΗΜΑ. Το «Εκτός Λειτουργίας»
                έχει `white-space: nowrap`: 105 το λεκτικό στα 11, 16 το γέμισμά
                του, 2 το περίγραμμα — 123, δηλαδή 151 η στήλη με τα 28 του
                κελιού. Οι τρεις στήλες μένουν ίσες όπως πριν, άρα το ελάχιστο
                είναι 3 × 180 = 540: τα 180 αφήνουν αέρα ώστε ένα όνομα δύο
                λέξεων να στέκει δίπλα στο βελάκι της υποβάθμισης. */}
            <div className="po-scroll-x">
              <table className="po-table tbl-fixed" style={{'--tbl-min':'540px','--tbl-fs':'var(--fs-sm)'}}>
                {/* Ο τίτλος της οθόνης μένει πάνω από τα δύο πεδία επιλογής —
                    τα τιτλοφορεί ΚΑΙ πριν διαλεγεί δεύτερο πρωτόκολλο, όταν
                    πίνακας δεν υπάρχει. Η λεζάντα είναι το όνομα ΤΟΥ ΠΙΝΑΚΑ:
                    χωρίς αυτήν ο αναγνώστης οθόνης τον ανακοινώνει ως «πίνακας
                    τριών στηλών» χωρίς να πει τίνος. */}
                <caption>{IV ? IV.compareHandoverRecords : 'Σύγκριση πρωτοκόλλων'}</caption>
                {/* Τα τρία ίσα `1fr` του πλέγματος ζουν πια εδώ. Το `tbl-fixed`
                    είναι απαραίτητο: χωρίς αυτό το `<colgroup>` είναι πρόταση
                    και τα πλάτη τα αποφασίζει το μακρύτερο λεκτικό. */}
                <colgroup><col style={{width:'34%'}}/><col style={{width:'33%'}}/><col style={{width:'33%'}}/></colgroup>
                <thead><tr>{[(IV ? IV.item3 : 'Αντικείμενο'),(IV ? IV.recordHead(hA.handover_type==='check_in', hA.tenant_name) : `${hA.handover_type==='check_in'?'Είσοδος':'Έξοδος'} · ${hA.tenant_name}`),(IV ? IV.recordHead2(hB.handover_type==='check_in', hB.tenant_name) : `${hB.handover_type==='check_in'?'Είσοδος':'Έξοδος'} · ${hB.tenant_name}`)].map((h,i)=><th key={i} scope="col" style={{color:'var(--text-secondary)'}}>{h}</th>)}</tr></thead>
                <tbody>
                  {allNames.map(name=>{
                    const sA=hA.items_snapshot?.find(s=>s.name===name); const sB=hB.items_snapshot?.find(s=>s.name===name)
                    const cA=sA?.condition_at_handover||null; const cB=sB?.condition_at_handover||null
                    const degraded=cA!==cB&&cA!=null&&cB!=null&&condOrder.indexOf(cB)>condOrder.indexOf(cA)
                    return (
                      /* Η υποβαθμισμένη γραμμή κρατά το χρώμα της. Το περίγραμμα
                         και η στρογγυλή γωνία κάθε σειράς έφυγαν: το πλαίσιο το
                         δίνει τώρα το κουτί του πίνακα μία φορά για όλες. */
                      <tr key={name} style={degraded?{background:'var(--negative-dim)'}:undefined}>
                        <th scope="row" style={{fontWeight:500,color:'var(--text-primary)'}}>{name}{degraded&&<span title={IV ? IV.conditionGotWorse : 'Υποβαθμισμένη κατάσταση'} style={{display:'inline-flex',color:'var(--negative)',marginLeft:6,verticalAlign:'middle'}}><svg aria-hidden="true" width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg></span>}</th>
                        <td>{cA!=null?<Badge label={show.cond(cA)} color={CONDITION_COLOR[cA]||'var(--text-tertiary)'}/>:<span style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)'}}>{IV ? IV.wasnTThere : 'Δεν υπήρχε'}</span>}</td>
                        <td>{cB!=null?<Badge label={show.cond(cB)} color={CONDITION_COLOR[cB]||'var(--text-tertiary)'}/>:<span style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)'}}>{IV ? IV.wasnTThere : 'Δεν υπήρχε'}</span>}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )
  }
  if(mode==='new') return (
    <div style={{display:'flex',flexDirection:'column',gap:20}}>
      <style>{`@keyframes invSpin{to{transform:rotate(360deg)}}${ROW_CSS}`}</style>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <p style={{fontSize:18,fontWeight:400,fontFamily:T.font.sans,color:'var(--text-primary)'}}>{IV ? IV.newHandoverRecord2 : 'Νέο πρωτόκολλο παράδοσης'}</p>
        <Btn variant="secondary" onClick={()=>setMode('list')}>{IV ? IV.back2 : 'Πίσω'}</Btn>
      </div>
      {fromTenant&&(
        <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 14px',background:'var(--accent-soft)',border:'1px solid var(--accent-border)',borderRadius:T.radius.inner}}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <p style={{fontSize: 'var(--fs-note)',color:'var(--text-secondary)',fontFamily:T.font.sans}}>{IV ? IV.prefilledFromTheTenant : 'Προσυμπληρώθηκε από την καρτέλα ενοικιαστή για '}<strong style={{color:'var(--text-primary)'}}>{fromTenant}</strong>{IV ? IV.checkEachItemS : '. Έλεγξε την κατάσταση κάθε αντικειμένου πριν αποθηκεύσεις.'}</p>
        </div>
      )}
      <div style={{...formGrid(200, 270),gap:10}}>
        {(['check_in','check_out'] as const).map(t=>(
          // shape «chip» και όχι «seg»: τα δύο πλακίδια κάθονται σε πλέγμα φόρμας
          // χωρίς δική του ράγα, οπότε το καθένα κρατά το δικό του περίγραμμα.
          <ChipToggle key={t} on={type===t} onClick={()=>setType(t)}>
            {t==='check_in'?(IV ? IV.tenantMovesIn : 'Είσοδος ενοικιαστή'):(IV ? IV.tenantMovesOut : 'Έξοδος ενοικιαστή')}
          </ChipToggle>
        ))}
      </div>
      <div {...fieldRow(180, 12)}>
        <div><label htmlFor={nameId} style={labelStyle}>{IV ? IV.fullName : 'Ονοματεπώνυμο *'}</label><TextInput id={nameId} value={tenantName} onChange={setTenantName} placeholder={IV ? IV.exampleIoannisPapadopoulos : 'Παράδειγμα: Ιωάννης Παπαδόπουλος'}/></div>
        <div><label htmlFor={phoneId} style={labelStyle}>{IV ? IV.phone : 'Τηλέφωνο'}</label><TextInput id={phoneId} value={tenantPhone} onChange={setTenantPhone} placeholder="6912345678"/></div>
        <div><label style={labelStyle}>{IV ? IV.date2 : 'Ημερομηνία'}</label><DatePicker value={handoverDate} onChange={setHandoverDate}/></div>
        <div><label htmlFor={metersId} style={labelStyle}>{IV ? IV.meterReadings : 'Ενδείξεις μετρητών'}</label><TextInput id={metersId} value={meters} onChange={setMeters} placeholder={IV ? IV.meterExample : 'Ρεύμα 12345, νερό 678'}/></div>
        <div><label htmlFor={keysId} style={labelStyle}>{IV ? IV.keys : 'Κλειδιά'}</label><TextInput id={keysId} value={keys} onChange={setKeys} placeholder={IV ? IV.keysExample : '2 εισόδου, 1 αποθήκης'}/></div>
        <div><label htmlFor={notesId} style={labelStyle}>{IV ? IV.notes : 'Σημειώσεις'}</label><TextInput dictation id={notesId} value={notes} onChange={setNotes} placeholder={IV ? IV.generalRemarks : 'Γενικές παρατηρήσεις…'}/></div>
      </div>
      {/* Ακίνητο χωρίς έπιπλα: το πρωτόκολλο γράφει μετρητές, κλειδιά και σημειώσεις. */}
      {items.length>0&&<div>
        <SectionLabel label={IV ? IV.conditionOfItems : 'Κατάσταση αντικειμένων'} right={<span style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',fontFamily:T.font.sans}}>{items.length}{IV ? IV.items5(items.length) : ` ${itemsWord(items.length)}`}</span>}/>
        <p style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',fontFamily:T.font.sans,margin:'-4px 0 10px',lineHeight:1.5}}>{IV ? IV.tapTheThumbnailTo : 'Πάτησε τη μικρογραφία για να τραβήξεις '}<strong style={{color:'var(--text-secondary)'}}>{IV ? IV.photoOfTheCurrent : 'φωτογραφία της τρέχουσας κατάστασης'}</strong>{IV ? IV.itSTimeStamped : ', χρονοσφραγίζεται και μπαίνει στο εκτυπώσιμο πρωτόκολλο ως απόδειξη.'}</p>
        <div style={{display:'flex',flexDirection:'column',gap:8}}>
          {items.map(item=>(
            <div key={item.id} className="hov-row" style={{padding:'10px 14px',background:'var(--bg-elevated)',borderRadius:T.radius.inner,border:'1px solid var(--border-subtle)'}}>
              {(()=>{const cp=itemConds[item.id]?.photo;const busy=uploadingId===item.id;return (
                <label title={cp?(IV ? IV.conditionPhotoTapTo : 'Φωτογραφία κατάστασης (πάτησε για αλλαγή)'):(IV ? IV.takeAPhotoOf : 'Τράβα φωτογραφία της τρέχουσας κατάστασης')} style={{position:'relative',width:44,height:44,borderRadius:10,overflow:'hidden',flexShrink:0,cursor:'pointer',display:'block',border:cp?'2px solid var(--accent)':'1px solid var(--border-subtle)'}}>
                  {cp
                    ?(photoUrls[cp]?<RuntimeImg src={photoUrls[cp]} style={{width:'100%',height:'100%',objectFit:'cover'}} alt=""/>:null)
                    :item.photo_url
                      ?(photoUrls[item.photo_url]?<RuntimeImg src={photoUrls[item.photo_url]} style={{width:'100%',height:'100%',objectFit:'cover',opacity:0.5}} alt=""/>:null)
                      :<div style={{width:'100%',height:'100%',background:'var(--accent-soft)',color:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center'}}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20 7H4a2 2 0 00-2 2v6a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg></div>}
                  <span style={{position:'absolute',right:2,bottom:2,width:16,height:16,borderRadius: T.radius.xs,background:cp?'var(--accent)':'rgba(0,0,0,0.55)',display:'flex',alignItems:'center',justifyContent:'center'}}>
                    {busy?<span style={{width:9,height:9,border:`1.5px solid ${cp?'var(--accent-text)':'#fff'}`,borderTopColor:'transparent',borderRadius: T.radius.pill,animation:'invSpin 0.7s linear infinite'}}/>:<svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={cp?'var(--accent-text)':'#fff'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 00-2 2v9a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>}
                  </span>
                  <input type="file" accept="image/*" capture="environment" style={{display:'none'}} onChange={e=>{const f=e.target.files?.[0];if(f)uploadCondPhoto(item.id,f)}}/>
                </label>
              )})()}
              <div style={{minWidth:0}}>
                <p style={{fontSize: 'var(--fs-base)',fontWeight:500,fontFamily:T.font.sans,color:'var(--text-primary)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{item.name}</p>
                <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',fontFamily:T.font.sans,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{show.inv(item.category)}{item.room?` · ${show.inv(item.room)}`:''}</p>
              </div>
              <CustomSelect ariaLabel={(IV ? IV.condition3(item.name) : `Κατάσταση: ${item.name}`)} value={itemConds[item.id]?.condition||item.condition} onChange={v=>setItemConds(p=>({...p,[item.id]:{...p[item.id],condition:v}}))} options={CONDITIONS.map(c=>({value:c,label:show.cond(c)}))}/>
              <TextInput dictation ariaLabel={(IV ? IV.remarks(item.name) : `Παρατηρήσεις: ${item.name}`)} value={itemConds[item.id]?.notes||''} onChange={v=>setItemConds(p=>({...p,[item.id]:{...p[item.id],notes:v}}))} placeholder={IV ? IV.smallScratchOnThe : 'μικρή γρατζουνιά στην πόρτα'}/>
            </div>
          ))}
        </div>
      </div>}
      <div style={{display:'flex',justifyContent:'flex-end',gap:10}}>
        <Btn variant="secondary" onClick={()=>setMode('list')}>{IV ? IV.cancel2 : 'Ακύρωση'}</Btn>
        <Btn variant="primary" onClick={handleSave} disabled={saving}>
          {saving?(IV ? IV.saving2 : 'Αποθήκευση…'):(IV ? IV.saveRecord : 'Αποθήκευση πρωτοκόλλου')}
        </Btn>
      </div>
    </div>
  )
  return (
    <div style={{display:'flex',flexDirection:'column',gap:16}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
        <div style={{minWidth:0}}>
          <p style={{fontSize:16,fontWeight:500,fontFamily:T.font.sans,color:'var(--text-primary)'}}>{IV ? IV.handoverRecords : 'Πρωτόκολλα παράδοσης'}</p>
          <p style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',fontFamily:T.font.sans,marginTop:2,maxWidth:560,lineHeight:1.5}}>{IV ? IV.recordsTheConditionOf : 'Καταγράφει την κατάσταση κάθε αντικειμένου κατά την είσοδο και την έξοδο του ενοικιαστή, απόδειξη για την επιστροφή της εγγύησης σε περίπτωση φθορών.'}</p>
        </div>
        <div style={{display:'flex',gap:8,flexShrink:0}}>
          {handovers.length>=2&&<Btn variant="secondary" onClick={()=>setMode('compare')}>{IV ? IV.compareMoveInAnd : 'Σύγκριση εισόδου/εξόδου'}</Btn>}
          {handovers.length>0&&<Btn variant="primary" onClick={()=>setMode('new')}>{IV ? IV.newRecord : 'Νέο πρωτόκολλο'}</Btn>}
        </div>
      </div>
      {handovers.length===0
        ?/* ΧΩΡΙΣ ΚΑΡΤΑ ΓΥΡΩ ΑΠΟ ΤΟ ΤΙΠΟΤΑ. Δύο από τις σαράντα πέντε κενές
           καταστάσεις της εφαρμογής τυλίγονταν σε κάρτα, οι σαράντα τρεις όχι:
           ο χρήστης έβλεπε την ίδια κατάσταση με δύο διαφορετικά βάρη ανάλογα
           με την καρτέλα. Ένα περίγραμμα γύρω από την απουσία της δίνει σώμα
           που δεν έχει. */
        <EmptyState icon={<ClipboardCheck size={20}/>} title={IV ? IV.noRecordsYet : 'Κανένα πρωτόκολλο ακόμη'} hint={IV ? IV.whenATenantMoves : 'Στην είσοδο ενός ενοικιαστή κατέγραψε την κατάσταση κάθε αντικειμένου· στην έξοδο συγκρίνεις και τεκμηριώνεις φθορές.'} action={<Btn variant="primary" onClick={()=>setMode('new')}>{IV ? IV.newRecord : 'Νέο πρωτόκολλο'}</Btn>} />
        :<div style={{display:'flex',flexDirection:'column',gap:10}}>
          {handovers.sort((a,b)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime()).map(h=>{
            const snap=h.items_snapshot||[]; const bad=snap.filter(s=>s.condition_at_handover==='Κακή'||s.condition_at_handover==='Εκτός Λειτουργίας').length
            return (
              <div key={h.id} style={{background:'var(--bg-elevated)',border:'1px solid var(--border-subtle)',borderRadius:T.radius.card,padding:16}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:bad>0?12:0}}>
                  <div>
                    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
                      <Badge label={h.handover_type==='check_in'?(IV ? IV.moveIn2 : 'Είσοδος'):(IV ? IV.moveOut2 : 'Έξοδος')} color="var(--text-secondary)"/>
                      <p style={{fontSize: 'var(--fs-base)',fontWeight:500,fontFamily:T.font.sans,color:'var(--text-primary)'}}>{h.tenant_name}</p>
                    </div>
                    <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',fontFamily:T.font.sans}}>{fmtDate(h.handover_date)}{h.tenant_phone?` · ${h.tenant_phone}`:''}{'\u00a0·\u00a0'}{snap.length}{IV ? IV.items5(snap.length) : ` ${itemsWord(snap.length)}`}{(()=>{const ph=snap.filter(s=>s.condition_photo).length;return ph>0?(IV ? IV.photosN(ph) : ` · ${ph} ${ph===1?'φωτογραφία':'φωτογραφίες'}`):''})()}</p>
                  </div>
                  <div style={{display:'flex',gap:8,alignItems:'center'}}>
                    {bad>0&&<Badge label={(IV ? IV.problems(bad) : `${bad} προβλήματα`)} color="var(--negative)"/>}
                    <Btn variant="secondary" onClick={()=>printHandover(h)}>{IV ? IV.print : 'Εκτύπωση'}</Btn>
                  </div>
                </div>
                {h.notes&&<p style={{margin:'8px 0 0',marginBottom:bad>0?12:0,fontSize:'var(--fs-xs)',color:'var(--text-secondary)',fontFamily:T.font.sans,lineHeight:1.5,whiteSpace:'pre-line',overflowWrap:'anywhere'}}>{h.notes}</p>}
                {bad>0&&(
                  <div style={{padding:'8px 12px',background:'var(--negative-dim)',borderRadius: T.radius.chip,border:'1px solid var(--negative-border)'}}>
                    {snap.filter(s=>s.condition_at_handover==='Κακή'||s.condition_at_handover==='Εκτός Λειτουργίας').map((s,i)=>(
                      <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize: 'var(--fs-xs)',color:'var(--text-secondary)',fontFamily:T.font.sans,padding:'2px 0'}}>
                        <span>{s.name}</span><span style={{color:'var(--negative)'}}>{show.cond(s.condition_at_handover)}{s.condition_notes?`, ${s.condition_notes}`:''}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      }
    </div>
  )
}
