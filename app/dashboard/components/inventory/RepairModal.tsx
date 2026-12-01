'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΕΠΙΣΚΕΥΗ ΚΑΙ Η ΔΑΠΑΝΗ ΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Η επισκευή δεν είναι μόνο ιστορικό του αντικειμένου: είναι και ποσό που
// εκπίπτει. Γι' αυτό γράφεται προαιρετικά και στις Δαπάνες, με ένα πάτημα, αντί
// να ξαναγραφτεί με το χέρι σε δεύτερη οθόνη.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useEffect, useRef, useId } from 'react'
import { T, Modal, Btn, fe, formGrid, pressable } from '@/components/Theme'
import { NumberInput, TextInput, DatePicker, Toggle, Textarea } from '../UIComponents'
import * as expenses from '@/lib/data/expenses'
import { notifyError } from '@/components/Toast'
import { createClient as createSupabaseClient } from '@/lib/supabase/client'
import type { InventoryItem, InventoryRepair } from './model'
import { calcCurrentValue, calcDepreciationPct, calcYearsLeft, fmtDate } from './calc'
import { DepBar, SectionLabel, labelStyle } from './Bits'
import { athensToday } from '@/lib/core/time'
import { navLabel } from '@/lib/nav/labels'
import { failed } from '@/lib/core/dbError'
import * as contactStore from '@/lib/data/contacts'
import { useAppEn } from '@/lib/i18n/appEn'

const supabase = createSupabaseClient()

export function RepairModal({item,repairs,onAdd,onClose,propertyId,userId}:{item:InventoryItem;repairs:InventoryRepair[];onAdd:(r:Partial<InventoryRepair>)=>void;onClose:()=>void;propertyId:string;userId:string}) {
  const IV = useAppEn('inventory');
  const X = useAppEn('errors');
  const [form,setForm] = useState({repair_date:'',cost:0,technician:'',description:''})
  const costId = useId(); const techId = useId()
  const [pushExpenses,setPushExpenses] = useState(true)
  const [saving,setSaving] = useState(false)
  const [contacts,setContacts] = useState<{id:string;full_name:string}[]>([])
  const [showContactPicker,setShowContactPicker] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)
  useEffect(()=>{contactStore.ofProperty<{id:string;full_name:string}>(supabase,propertyId,'id,full_name',userId).then(setContacts)},[propertyId,userId])
  useEffect(()=>{const h=(e:MouseEvent)=>{if(pickerRef.current&&!pickerRef.current.contains(e.target as Node))setShowContactPicker(false)};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h)},[])
  const itemRepairs = repairs.filter(r=>r.item_id===item.id)
  const totalCost = itemRepairs.reduce((s,r)=>s+(r.cost||0),0)
  const curVal = calcCurrentValue(item)
  const handleAdd = async() => {
    if(!form.description.trim()){notifyError((IV ? IV.aDescriptionIsRequired : 'Η περιγραφή είναι υποχρεωτική.'));return}
    setSaving(true)
    // Ιδια ημερομηνία στην επισκευή και στη δαπάνη που γεννά: χωρίς επιλογή, σήμερα.
    await onAdd({...form,repair_date:form.repair_date||athensToday()})
    if(pushExpenses&&form.cost>0){
      const {error}=await expenses.insert(supabase,[expenses.row({propertyId,userId},{description:`Επισκευή: ${item.name}${form.technician?` (${form.technician})`:''}${form.description?`, ${form.description}`:''}`,amount:form.cost,category:'Συντήρηση & Επισκευές',date:form.repair_date||athensToday(),paid:true,notes:`Αυτόματη εισαγωγή από ${navLabel('inventory')}, ${item.name}`})])
      // Ο διακόπτης υπόσχεται ρητά ότι η επισκευή περνά στις δαπάνες. Αν δεν
      // περάσει, ο χρήστης πρέπει να το μάθει ΤΩΡΑ, όχι στη φορολογική δήλωση.
      if(error) notifyError((IV && X ? X.failed(IV.theRepairWasRecorded, error) : failed('Η επισκευή καταχωρήθηκε, αλλά η δαπάνη δεν πέρασε στις «Δαπάνες»', error)))
    }
    setForm({repair_date:'',cost:0,technician:'',description:''})
    setSaving(false)
  }
  // Η «Καταχώρηση επισκευής» ήταν το τελευταίο στοιχείο ΜΕΣΑ στο σώμα που κυλά:
  // με ιστορικό πέντε επισκευών ο χρήστης έπρεπε να κυλήσει ως το τέλος για να τη
  // βρει. Στο υποσέλιδο του Modal μένει καρφωμένη και ορατή σε κάθε θέση κύλισης.
  //
  // Η καταχώρηση γράφει σε ΔΥΟ πίνακες (inventory_repairs και, με τον διακόπτη
  // ανοιχτό, expenses). Escape ή κλικ στο φόντο ανάμεσα στα δύο — έξοδοι που το
  // χειρόγραφο δεν είχε — κρύβει το μήνυμα που λέει ότι η δαπάνη δεν πέρασε.
  const closeGuarded = () => { if(!saving) onClose() }
  return (
    <Modal open onClose={closeGuarded} size="md" title={IV ? IV.repairs : 'Επισκευές'} subtitle={item.name}
      footer={<Btn variant="primary" onClick={handleAdd} disabled={saving}>{saving?(IV ? IV.saving : 'Αποθήκευση…'):(IV ? IV.recordRepair : 'Καταχώρηση επισκευής')}</Btn>}>
      {/* Το ξεπέρασμα του ορίου είναι προειδοποίηση· το «εντός ορίων» δεν
          είναι βραβείο. Πράσινο πλαίσιο γύρω από ένα κόστος επισκευών λέει
          στον χρήστη «μπράβο που ξόδεψες», που δεν το εννοούσε κανείς. */}
      {totalCost>0&&curVal>0&&(
        <div style={{padding:'10px 14px',background:totalCost>curVal*0.5?'var(--warning-soft)':'var(--bg-elevated)',borderRadius:T.radius.inner,border:`1px solid ${totalCost>curVal*0.5?'var(--warning-border)':'var(--border-subtle)'}`}}>
          <p style={{fontSize: 'var(--fs-note)',color:totalCost>curVal*0.5?'var(--warning)':'var(--text-secondary)',fontWeight:500,fontFamily:T.font.sans}}>{totalCost>curVal*0.5?(IV ? IV.repairsExceedHalfThe(fe(totalCost), fe(curVal)) : `Οι επισκευές (${fe(totalCost)}) ξεπερνούν το μισό της τρέχουσας αξίας (${fe(curVal)}). Σκέψου αντικατάσταση.`):(IV ? IV.repairsOnAValue(fe(totalCost), fe(curVal)) : `Επισκευές ${fe(totalCost)} σε αξία ${fe(curVal)}.`)}</p>
        </div>
      )}
      {/* Ιδιος κανόνας με τις κάρτες: χωρίς τιμή ή ημερομηνία αγοράς η μπάρα δεν
          μιλά για αξία που δεν ξέρει. Εδώ το αντικείμενο είναι ΕΝΑ, οπότε η
          ετικέτα γράφεται ολόκληρη και δεν χρειάζεται σύντμηση. */}
      <DepBar pct={calcDepreciationPct(item)} left={calcYearsLeft(item)}
        hasValue={(item.purchase_value||0)>0} hasData={!!item.purchase_date}/>
      {itemRepairs.length>0&&(
        <div style={{display:'flex',flexDirection:'column',gap:8}}>
          <SectionLabel label={IV ? IV.history : 'Ιστορικό'} right={<span style={{fontSize:12,fontFamily:T.font.num,fontVariantNumeric:'tabular-nums',color:'var(--text-primary)'}}>{fe(totalCost)}</span>}/>
          {itemRepairs.map(r=>(
            <div key={r.id} style={{background:'var(--bg-elevated)',borderRadius: T.radius.chip,padding:'10px 14px',border:'1px solid var(--border-subtle)'}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom: 4}}>
                <p style={{fontSize: 'var(--fs-base)',fontWeight:500,fontFamily:T.font.sans,color:'var(--text-primary)'}}>{r.description}</p>
                <p style={{fontSize: 'var(--fs-base)',fontFamily:T.font.num,fontVariantNumeric:'tabular-nums',color:'var(--text-primary)',fontWeight:700}}>{fe(r.cost)}</p>
              </div>
              <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',fontFamily:T.font.sans}}>{fmtDate(r.repair_date)}{r.technician?` · ${r.technician}`:''}</p>
            </div>
          ))}
        </div>
      )}
      <SectionLabel label={IV ? IV.newRepair : 'Νέα επισκευή'}/>
      <div style={{...formGrid(200, 270),gap:12}}>
        <div><label style={labelStyle}>{IV ? IV.date : 'Ημερομηνία'}</label><DatePicker value={form.repair_date} onChange={v=>setForm(f=>({...f,repair_date:v}))}/></div>
        <div><label htmlFor={costId} style={labelStyle}>{IV ? IV.cost : 'Κόστος'}</label><NumberInput id={costId} value={String(form.cost)} onChange={v=>setForm(f=>({...f,cost:parseFloat(v)||0}))} suffix="€" min={0}/></div>
        <div style={{gridColumn:'1/-1'}}>
          <label htmlFor={techId} style={labelStyle}>{IV ? IV.technicianOrWorkshop : 'Τεχνικός, συνεργείο'}</label>
          <div style={{display:'flex',gap:8}}>
            <div style={{flex:1}}><TextInput id={techId} value={form.technician} onChange={v=>setForm(f=>({...f,technician:v}))} placeholder={IV ? IV.exampleGeorgiouElectrical : 'Παράδειγμα: Ηλεκτρολόγος Γεωργίου'}/></div>
            {contacts.length>0&&(
              <div ref={pickerRef} style={{position:'relative',flexShrink:0}}>
                {/* size="lg" για να ζυγίσει με το διπλανό πεδίο. Η απόχρωση accent όσο ο επιλογέας είναι ανοιχτός φεύγει: είναι όψη και δεν γράφεται ενσωματωμένα. */}
                <Btn size="lg" onClick={()=>setShowContactPicker(s=>!s)}>{IV ? IV.contacts : 'Επαφές'}</Btn>
                {showContactPicker&&(
                  <div style={{position:'absolute',top:'calc(100% + 6px)',right:0,background:'var(--bg-surface)',border:'1px solid var(--border-accent)',borderRadius:T.radius.card,padding:8,zIndex:700,minWidth:200,maxHeight:200,overflowY:'auto',boxShadow:'var(--shadow-lg)'}}>
                    <div style={{fontSize: 'var(--fs-base)', lineHeight: 1.3,color:'var(--text-secondary)',padding:'4px 8px 8px',fontWeight: 600,fontFamily:T.font.sans,borderBottom:'1px solid var(--border-subtle)',marginBottom:4}}>{IV ? IV.pickAContact : 'Επιλογή επαφής'}</div>
                    {contacts.map(c=>(
                      <div key={c.id} {...pressable(()=>{setForm(f=>({...f,technician:c.full_name}));setShowContactPicker(false)})} style={{padding:'8px 12px',cursor:'pointer',borderRadius: T.radius.chip,fontSize: 'var(--fs-base)',fontFamily:T.font.sans,color:'var(--text-primary)'}} onMouseEnter={e=>(e.currentTarget.style.background='var(--bg-elevated)')} onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>{c.full_name}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div style={{gridColumn:'1/-1'}}><label style={labelStyle}>{IV ? IV.description : 'Περιγραφή *'}</label><Textarea dictation value={form.description} onChange={v=>setForm(f=>({...f,description:v}))} placeholder={IV ? IV.whatWasRepaired : 'Τι επισκευάστηκε…'} rows={2}/></div>
      </div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 14px',background:'var(--bg-elevated)',borderRadius:T.radius.inner,border:'1px solid var(--border-subtle)'}}>
        <div>
          <p style={{fontSize: 'var(--fs-base)',fontWeight:500,fontFamily:T.font.sans,color:'var(--text-primary)'}}>{IV ? IV.recordInExpenses : 'Καταχώρηση στις Δαπάνες'}</p>
          <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',fontFamily:T.font.sans}}>{IV ? IV.addedAutomaticallyToThe : 'Αυτόματη εισαγωγή στην καρτέλα «Δαπάνες»'}</p>
        </div>
        <Toggle ariaLabel={IV ? IV.recordInExpenses : 'Καταχώρηση στις Δαπάνες'} on={pushExpenses} onChange={setPushExpenses}/>
      </div>
    </Modal>
  )
}
