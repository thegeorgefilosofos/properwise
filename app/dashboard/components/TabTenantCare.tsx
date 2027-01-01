'use client';

import { monthsSettled } from '@/lib/rent/receipt';
import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as expenses from '@/lib/data/expenses';
// Οι επαφές έχουν ένα σπίτι: lib/data/contacts.
import * as contacts from '@/lib/data/contacts';
import {
  s,
  fmt,
  fmtD,
  daysLeft,
  leaseSt,
  servicesOwnerCost,
  LEASE_CATEGORY_LABELS,
  COMMERCIAL_STAMP_DUTY,
} from './TabTenantHelpers';
import {
  Toggle,
  NumberInput,
  TextInput,
  CustomSelect as SelectField,
  DatePicker,
} from './UIComponents';
import { T, KPIGrid, InfoBanner, Badge, EmptyState, fe, fn, fp, type KPIItem, ABSENT, ABSENT_DATE, TT, localDay, fd, formGrid, RuntimeImg, Btn, LinkBtn, Skeleton } from '@/components/Theme';
import {
  MessageSquare,
  Hammer,
  Wrench,
} from 'lucide-react';
import {
  notifyOk,
} from '@/components/Toast';
import { saved } from '@/components/dbWrite';
import { failed } from '@/lib/core/dbError';
import { grDateOf, fpRate, feSigned } from '@/lib/core/format';
import { navLabel } from '@/lib/nav/labels';
import { confirmDialog } from '@/components/ConfirmDialog';
import { roleLabel } from '@/lib/contacts/roles';
import { rentalRowsForYear, FIRST_MONTH_BANK_RECEIPT, FIRST_YEAR_BANK_RECEIPT } from '@/lib/billing/greekTax';
import type { PropertyRentTax } from '@/lib/facts/rentTax';
import { STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness';
import { athensParts } from '@/lib/core/time';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/accounting/statement';
import { presumptiveDeductionRateForYear, bankReceiptMatters } from '@/lib/billing/presumptive';
import {
  TENANT_FIELDS,
  missingCritical,
} from '@/lib/property/fields';
import { photosKey, signMaintenancePhotos, PHOTOS_MISSING_SAY } from '@/lib/maintenance/photos';
import { whatsappLink, viberLink } from '@/lib/clients/messages';
import { normalizePhone } from '@/lib/clients/clients';
import {
  athensToday,
} from '@/lib/core/time';
import { AadeLinks } from '@/components/AadeLink';
import { hy } from '@/components/Hyphen';
// Τα σχήματα, οι κανόνες και οι κοινοί βοηθοί της καρτέλας.
import {
  todayISO,
  lastDayNextMonth,
  isFurnished,
  tenantBaseRent,
  payStatus,
  tenantLines,
  tenantServicesCharge,
  msgDigits,
  type Tenant,
  type RentPayment,
  type TenantDamage,
  type MaintenanceReq,
  type CommLog,
} from './TabTenantTypes';
import {
  InfoBlock,
  SectionTitle,
  KpiCard,
  StatusBadge,
  DataRow,
  AlertBar,
  MissingCriticalBar,
  PaymentBars,
  leaseAlerts,
  tenantFieldCtx,
  filledTenantIds,
} from './TabTenantParts';
import { days, plural, parseAmount } from '@/lib/core/greek';
import { instalmentsPaid, instalmentsOverdue } from '@/lib/ui/countWords';
import { STATUS_LABEL } from '@/lib/core/status';
import { useLoad } from '@/app/hooks/useLoad';
import { useAppEn } from '@/lib/i18n/appEn';
import { COMMERCIAL_RENT_CAP_2026 } from '@/lib/documents/rentAdjustment';
import { commercialRentCapNear } from '@/lib/documents/rentCap';
import { Dictation } from '@/components/dictation/MicButton';

/**
 * Το έτος του ορίου των εμπορικών μισθώσεων, από τη σταθερά (έλεγχος 10/11/2026):
 * της περιόδου που καλύπτει τη σημερινή ημέρα (το 2027 με το άρθρο 140 παρ. 1
 * ν. 5371/2026).
 */
const CAP_YEAR = Number(commercialRentCapNear(athensToday()).from.slice(0, 4));

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΟΙΚΙΑΣΤΗΣ: Η ΕΠΙΣΚΟΠΗΣΗ, Η ΕΠΙΚΟΙΝΩΝΙΑ, Ο ΝΟΜΟΣ ΚΑΙ Η ΣΥΝΤΗΡΗΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Ό,τι ΔΕΝ είναι ποσό: η εικόνα της μίσθωσης, το ιστορικό επικοινωνίας, οι
// φορολογικές και νομικές υποχρεώσεις, οι φθορές και τα αιτήματα συντήρησης.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Design tokens, shared source of truth (components/Theme) ────────────────
const labelStyle = { ...TT.label, marginBottom: 8 };

// ─── HTML escaping for values interpolated into document.write() templates ────

export function DashboardView({ tenant, payments, propertyCount }:{ tenant:Tenant; payments:RentPayment[]; propertyCount:number }) {
  // Τα αγγλικά της επισκόπησης του ντοσιέ, ή `null` στα ελληνικά.
  const E=useAppEn('tenants');
  const W=E?.dash;
  const alerts=useMemo(()=>leaseAlerts(payments,tenant,E?.alerts),[payments,tenant,E]);
  const d=daysLeft(tenant.lease_end); const st=leaseSt(d);
  const lines=useMemo(()=>tenantLines(tenant),[tenant]);
  const servicesCharge=tenantServicesCharge(tenant);
  const totalTenant=tenantBaseRent(tenant)+servicesCharge;
  const ownerCosts=servicesOwnerCost(lines);
  const paidPay=payments.filter(p=>p.paid);
  const settled=monthsSettled(payments);
  const unpaidAmt=payments.filter(p=>!p.paid).reduce((a,p)=>a+p.amount,0);
  const late=paidPay.filter(p=>(p.days_late||0)>0);
  // «Καμία καθυστέρηση» μόνο όταν δεν υπάρχει και ληξιπρόθεσμη απλήρωτη δόση: το
  // `days_late` γράφεται με την πληρωμή, οπότε δώδεκα απλήρωτες έβγαιναν συνεπείς.
  const overdue=payments.filter(p=>payStatus(p)==='overdue');
  const avgLate=late.length?late.reduce((a,p)=>a+(p.days_late||0),0)/late.length:0;
  const annualRent=(tenant.monthly_rent||0)*12;
  const totalCosts=ownerCosts*12;
  const netIncome=annualRent-totalCosts;
  const totalReceived=paidPay.reduce((a,p)=>a+p.amount,0);
  const missing=useMemo(
    ()=>missingCritical(TENANT_FIELDS, tenantFieldCtx(isFurnished(tenant.furnishing), propertyCount), filledTenantIds(tenant)),
    [tenant,propertyCount],
  );

  return (
    <div>
      {/* Τι λείπει για τη δήλωση — πρώτο, γιατί είναι το μόνο που κοστίζει */}
      <MissingCriticalBar missing={missing} en={E?{ head:E.missing, fields:E.fields }:undefined}/>

      {alerts.length>0&&(
        <div style={{ marginBottom:20 }}>
          {alerts.map((a,i)=><AlertBar key={i} text={a.text} level={a.level}/>)}
        </div>
      )}

      {/* KPI Strip */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 128px), 1fr))', gap:10, marginBottom:20 }}>
        <KpiCard label={W?W.base:'Βασικό ενοίκιο'} value={fmt(tenant.monthly_rent)} color="var(--text-primary)"/>
        <KpiCard label={W?W.total:'Σύνολο μηνιαίως'} value={fmt(totalTenant)} color="var(--text-primary)"/>
        <KpiCard label={W?W.ownerCosts:'Κόστη ιδιοκτήτη'} value={fmt(ownerCosts)} color="var(--text-primary)"/>
        <KpiCard label={W?W.leaseEnd:'Λήξη μίσθωσης'} value={E&&W?(d==null?E.noDate:d<0?W.ended:E.days(d)):d==null?ABSENT_DATE:d<0?'Έληξε':days(d)} color={st?.color||'var(--text-primary)'}/>
        <KpiCard label={W?W.open:'Εκκρεμή ποσά'} value={fmt(unpaidAmt)} color={unpaidAmt>0?'var(--negative)':'var(--text-primary)'}/>
        <KpiCard label={W?W.deposit:'Εγγύηση'} value={fmt(tenant.deposit_amount)} color={tenant.deposit_returned?'var(--positive)':'var(--accent)'}/>
      </div>

      {/* Ιστορικό πληρωμών, με λόγια — γεγονότα, όχι βαθμός */}
      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)', marginBottom:16 }}>
        <SectionTitle>{W?W.howPays:'Πώς πληρώνει'}</SectionTitle>
        {payments.length===0?(
          <div style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.7 }}>
            {W?W.none:'Δεν έχει καταγραφεί ακόμη καμία δόση. Μόλις καταγραφεί η πρώτη είσπραξη, εδώ θα βλέπεις πόσες δόσεις πληρώθηκαν και με πόση καθυστέρηση.'}
          </div>
        ):W?(
          <div style={{ fontSize:14, color:'var(--text-primary)', fontFamily:T.font.sans, lineHeight:1.8 }}>
            <strong style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{W.paidOf(settled.paid,settled.total)}</strong>{W.paidTail}
            {late.length>0
              ? <>, <strong style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fn(late.length)}</strong>{W.lateCount}<strong style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fn(avgLate)}</strong>{plural(avgLate,W.dayTail,W.daysTail)}</>
              : overdue.length===0&&paidPay.length>0&&<>, {W.noLate}</>}
            {overdue.length>0&&<>, <strong style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fn(overdue.length)}</strong>{W.overdueTail}</>}
            {unpaidAmt>0&&<>, {W.owes}<strong style={{ color:'var(--negative)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fmt(unpaidAmt)}</strong></>}
          </div>
        ):(
          <div style={{ fontSize:14, color:'var(--text-primary)', fontFamily:T.font.sans, lineHeight:1.8 }}>
            <strong style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fn(settled.paid)} από {fn(settled.total)}</strong> {instalmentsPaid(settled.total)}
            {late.length>0
              ? <>, <strong style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fn(late.length)}</strong> με καθυστέρηση, μέση καθυστέρηση <strong style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fn(avgLate)}</strong> {plural(avgLate,'ημέρα','ημέρες')}</>
              : overdue.length===0&&paidPay.length>0&&<>, καμία καθυστέρηση</>}
            {overdue.length>0&&<>, <strong style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fn(overdue.length)}</strong> {instalmentsOverdue(overdue.length)}</>}
            {unpaidAmt>0&&<>, εκκρεμεί <strong style={{ color:'var(--negative)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fmt(unpaidAmt)}</strong></>}
          </div>
        )}
      </div>

      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)', marginBottom:16 }}>
        <SectionTitle>{W?W.history:'Ιστορικό πληρωμών, τελευταίοι 12 μήνες'}</SectionTitle>
        <PaymentBars payments={payments}/>
        {payments.length>0&&(
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 120px), 1fr))', gap:10, marginTop:20 }}>
            <KpiCard label={W?W.payments:'Πληρωμές'} value={`${settled.paid}/${settled.total}`} color="var(--text-primary)"/>
            <KpiCard label={W?W.rate:'Εξόφληση'} value={`${fp(((settled.paid/settled.total)*100))}`} color="var(--text-primary)"/>
            {avgLate===0&&overdue.length>0
              ? <KpiCard label={W?W.overdueCard:STATUS_LABEL.overdue} value={fn(overdue.length)} color="var(--negative)"/>
              : <KpiCard label={W?W.avgLate:'Μέση καθυστέρηση'} value={W?(avgLate>0?W.avgDays(fn(avgLate)):W.noDelay):avgLate>0?`${fn(avgLate)} ${plural(avgLate,'ημέρα','ημέρες')}`:'Χωρίς'} color={avgLate>7?'var(--warning)':'var(--positive)'}/>}
            <KpiCard label={W?W.received:'Εισπραχθέντα'} value={fmt(totalReceived)} color="var(--text-primary)"/>
          </div>
        )}
      </div>

      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        <SectionTitle>{W?W.analysis:'Οικονομική ανάλυση ενοικιαστή'}</SectionTitle>
        <DataRow label={W?W.grossYear:'Ακαθάριστα ενοίκια ανά έτος'} value={<span style={{ color:'var(--text-primary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700 }}>{fmt(annualRent)}</span>}/>
        <DataRow label={W?W.costsYear:'Κόστη ιδιοκτήτη ανά έτος'} value={<span style={{ color:'var(--text-primary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700 }}>{feSigned(-totalCosts)}</span>}/>
        <DataRow label={W?W.netYear:'Καθαρό εισόδημα ανά έτος'} value={<span style={{ color:'var(--accent)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700, fontSize:15 }}>{fmt(netIncome)}</span>}/>
        <DataRow label={W?W.received:'Εισπραχθέντα σύνολο'} value={<span style={{ color:'var(--text-primary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:600 }}>{fmt(totalReceived)}</span>}/>
        <DataRow label={W?W.openTotal:'Εκκρεμή σύνολο'} value={<span style={{ color:unpaidAmt>0?'var(--negative)':'var(--text-tertiary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:600 }}>{fmt(unpaidAmt)}</span>}/>
      </div>
    </div>
  );
}

// ─── Αναπροσαρμογή Ενοικίου (ΔΤΚ) ────────────────────────────────────────────
// Ο πίνακας ΔΤΚ ζει στο TabTenantHelpers με πηγή και ημερομηνία επιβεβαίωσης.
// Εδώ διαβάζεται μόνο και ΠΟΤΕ με fallback: έτος χωρίς τιμή δεν έχει τιμή.

export function CommView({ tenant, propertyId, userId }:{ tenant:Tenant; propertyId:string; userId:string }) {
  const supabase=createClient();
  const E=useAppEn('tenants');
  const X=useAppEn('errors');
  /** Γραφή στη βάση με το σφάλμα στη γλώσσα της οθόνης. */
  const onDbFail=(el:string,k:string)=>X&&E?(e:unknown)=>X.failed(E.err[k]??el,e):undefined;
  const fail=(el:string,k:string,e:unknown)=>X&&E?X.failed(E.err[k]??el,e):failed(el,e);
  const W=E?.comm;
  const [logs,setLogs]=useState<CommLog[]>([]);
  const [loadedFor,setLoadedFor]=useState<string|null>(null);
  // ΤΟ ΑΔΕΙΟ ΗΜΕΡΟΛΟΓΙΟ ΔΕΝ ΕΙΝΑΙ ΑΠΟΔΕΙΞΗ ΣΙΩΠΗΣ. Οταν η ανάγνωση αποτύγχανε
  // το `data` ερχόταν null · η οθόνη απαντούσε «Καμία επικοινωνία ακόμη». Ο
  // ιδιοκτήτης που ψάχνει αν ειδοποίησε τον ενοικιαστή για τη λήξη διάβαζε ότι
  // δεν του μίλησε ποτέ · ξαναχτυπούσε το τηλέφωνο ή ξανακατέγραφε την ίδια
  // κλήση. Τώρα το σφάλμα κρατιέται χωριστά: το άγνωστο ιστορικό λέγεται με το
  // όνομά του κι όσο μένει άγνωστο δεν προσφέρεται καταχώρηση που το διπλογράφει.
  const [logsErr,setLogsErr]=useState('');
  const loading=loadedFor!==tenant.id;
  const [showAdd,setShowAdd]=useState(false);
  const [form,setForm]=useState({type:'call' as CommLog['type'],summary:'',date:athensToday(),outcome:''});
  const [saving,setSaving]=useState(false);
  // Κλειδωμένα στην ένωση `CommLog['type']` αντί για `Record<string,string>`.
  // Με ελεύθερο κλειδί οι δύο πίνακες μπορούσαν να αποκλίνουν από την ένωση και
  // προς τις ΔΥΟ κατευθύνσεις: κλειδί που ΛΕΙΠΕΙ έβγαζε `undefined` ενώ ο τύπος
  // υποσχόταν `string` (το `TYPE_SHORT[log.type]` τύπωνε «undefined») και
  // κλειδί ΠΑΡΑΠΑΝΩ γινόταν ορατή επιλογή που η βάση απορρίπτει — το
  // `tenant_comm_log_type_check` (baseline.sql:2788) δέχεται ΜΟΝΟ
  // call/email/sms/meeting/note, οπότε η καταχώρηση αποτύγχανε κάθε φορά.
  // Με `Record<CommLog['type'],string>` καμία από τις δύο δεν είναι πια δυνατή.
  const TYPE_LABELS:Record<CommLog['type'],string>=W?W.types as Record<CommLog['type'],string>:{call:'Τηλεφωνική κλήση',email:'Ηλεκτρονικό ταχυδρομείο',sms:'Μήνυμα',meeting:'Συνάντηση',note:'Σημείωση'};
  const TYPE_SHORT:Record<CommLog['type'],string>=W?W.short as Record<CommLog['type'],string>:{call:'Κλήση',email:'Ηλεκτρονικό ταχυδρομείο',sms:'Μήνυμα',meeting:'Συνάντηση',note:'Σημείωση'};
  // Ο SelectField επιστρέφει `string`· το `v as any` έσβηνε τη στένωση σε ένωση.
  // Εδώ ΔΕΝ κατέληγε αυθαίρετο κείμενο στη βάση — το CHECK της στήλης το κόβει
  // και το `saved()` δείχνει σφάλμα. Ο φύλακας μεταφέρει την αποτυχία από τη
  // διαδρομή προς τον διακομιστή στη μεταγλώττιση, όπου κοστίζει μηδέν.
  const isCommType=(v:string):v is CommLog['type']=>Object.prototype.hasOwnProperty.call(TYPE_LABELS,v);

  // Ο ΔΕΙΚΤΗΣ ΦΟΡΤΩΣΗΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟ ΠΟΙΟΥ ΕΝΟΙΚΙΑΣΤΗ ΕΙΝΑΙ ΤΟ ΗΜΕΡΟΛΟΓΙΟ.
  // Ηταν `setLoading(true)` στην πρώτη γραμμή της φόρτωσης, μέσα σε effect:
  // σύγχρονη γραφή, δεύτερη απόδοση και μια στιγμή όπου το ημερολόγιο του ΕΝΟΣ
  // ενοικιαστή φαινόταν κάτω από το όνομα του άλλου.
  const loadLogs=useCallback(async()=>{
    const{data,error}=await supabase.from('tenant_comm_log').select('*').eq('tenant_id',tenant.id).order('date',{ascending:false});
    if(error){ setLogs([]);setLogsErr(fail('Το ιστορικό επικοινωνίας δεν διαβάστηκε','commNotRead',error));setLoadedFor(tenant.id);return; }
    setLogsErr('');setLogs(data||[]);setLoadedFor(tenant.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tenant.id,E,X]);

  useLoad(loadLogs);
  const saveLog=async()=>{
    // Η ημερομηνία είναι NOT NULL στη βάση και ο επιλογέας έχει «Εκκαθάριση»:
    // το '' απέρριπτε την καταγραφή (22007). Το κουμπί μένει κλειστό χωρίς αυτήν.
    if(!form.summary.trim()||!form.date)return;setSaving(true);
    const ok=await saved('Η καταγραφή επικοινωνίας δεν αποθηκεύτηκε', supabase.from('tenant_comm_log').insert({tenant_id:tenant.id,property_id:propertyId,user_id:userId,type:form.type,summary:form.summary.trim(),date:form.date,outcome:form.outcome||null}), onDbFail('Η καταγραφή επικοινωνίας δεν αποθηκεύτηκε','commNotSaved'));
    setSaving(false);
    // ΤΟ ΓΡΑΨΙΜΟ ΤΟΥ ΧΡΗΣΤΗ ΔΕΝ ΣΒΗΝΕΤΑΙ ΟΤΑΝ Η ΑΠΟΘΗΚΕΥΣΗ ΑΠΕΤΥΧΕ. Η φόρμα
    // έκλεινε και τα πεδία μηδενίζονταν ΑΝΕΞΑΡΤΗΤΑ από το αποτέλεσμα: ο χρήστης
    // έβλεπε το μήνυμα σφάλματος και μαζί ένα άδειο πλαίσιο, δηλαδή έχανε ό,τι
    // μόλις είχε γράψει και δεν είχε τρόπο να ξαναδοκιμάσει παρά γράφοντάς το
    // από την αρχή.
    if(!ok) return;
    setShowAdd(false);setForm({type:'call',summary:'',date:athensToday(),outcome:''});loadLogs();
  };

  const d=daysLeft(tenant.lease_end);
  const reminders=[];
  if(d!==null){
    if(d<=30&&d>=0) reminders.push({label:`Λήξη σε ${d} ημέρες, ζήτα άμεσα απόφαση ανανέωσης`,urgent:true,en:W?.reminder(d,0)});
    else if(d<=60&&d>=31) reminders.push({label:`Λήξη σε ${d} ημέρες, ενημέρωσε τον ενοικιαστή`,urgent:false,en:W?.reminder(d,1)});
    else if(d<=90&&d>=61) reminders.push({label:`Λήξη σε ${d} ημέρες, ξεκίνα συζήτηση ανανέωσης`,urgent:false,en:W?.reminder(d,2)});
  }
  const inputStyle:React.CSSProperties={width:'100%',height: T.h.lg,background:'var(--bg-surface)',border:'1px solid var(--border-control)',borderRadius:T.radius.inner,padding:'0 14px',color:'var(--text-primary)',fontSize:14,letterSpacing:0,fontFamily:T.font.sans,outline:'none',boxSizing:'border-box'};

  return (
    <div>
      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)', marginBottom:16 }}>
        <SectionTitle>{W?W.quick:'Γρήγορη επικοινωνία'}</SectionTitle>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap:10, marginBottom:14 }}>
          {tenant.phone&&(
            <a href={`tel:${tenant.phone}`} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8, padding:'16px 12px', background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, textDecoration:'none', color:'var(--text-primary)', transition:'border-color 0.15s' }}>
              <div style={{ width:36, height:36, borderRadius: T.radius.pill, background:'var(--bg-overlay)', border:'1px solid var(--border-subtle)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}></div>
              <div style={{ textAlign:'center' as const }}><div style={{ fontSize:12, fontWeight:600, fontFamily:T.font.sans, color:'var(--text-primary)' }}>{W?W.call:'Κλήση'}</div><div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-secondary)', fontFamily:T.font.sans, marginTop:2 }}>{tenant.phone}</div></div>
            </a>
          )}
          {tenant.email&&(
            <a href={`mailto:${tenant.email}`} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8, padding:'16px 12px', background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, textDecoration:'none', color:'var(--text-primary)' }}>
              <div style={{ width:36, height:36, borderRadius: T.radius.pill, background:'var(--bg-overlay)', border:'1px solid var(--border-subtle)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}></div>
              <div style={{ textAlign:'center' as const }}><div style={{ fontSize:12, fontWeight:600, fontFamily:T.font.sans }}>{W?W.email:'Ηλεκτρονικό ταχυδρομείο'}</div><div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-secondary)', fontFamily:T.font.sans, marginTop:2, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' as const, maxWidth:120 }}>{tenant.email}</div></div>
            </a>
          )}
          {tenant.phone&&(
            <a href={whatsappLink(msgDigits(tenant.phone),'')} target="_blank" rel="noopener noreferrer" style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8, padding:'16px 12px', background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, textDecoration:'none', color:'var(--text-primary)' }}>
              <div style={{ width:36, height:36, borderRadius: T.radius.pill, background:'var(--bg-overlay)', border:'1px solid var(--border-subtle)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}></div>
              <div style={{ textAlign:'center' as const }}><div style={{ fontSize:12, fontWeight:600, fontFamily:T.font.sans }}>WhatsApp</div><div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-secondary)', fontFamily:T.font.sans, marginTop:2 }}>{tenant.phone}</div></div>
            </a>
          )}
          {tenant.phone&&(
            <a href={viberLink('')} target="_blank" rel="noopener noreferrer" style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8, padding:'16px 12px', background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, textDecoration:'none', color:'var(--text-primary)' }}>
              <div style={{ width:36, height:36, borderRadius: T.radius.pill, background:'var(--bg-overlay)', border:'1px solid var(--border-subtle)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}></div>
              <div style={{ textAlign:'center' as const }}><div style={{ fontSize:12, fontWeight:600, fontFamily:T.font.sans }}>Viber</div><div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-secondary)', fontFamily:T.font.sans, marginTop:2 }}>{tenant.phone}</div></div>
            </a>
          )}
        </div>
        {reminders.map((r,i)=><AlertBar key={i} text={r.en??`Υπενθύμιση: ${r.label}`} level={r.urgent?'critical':'warning'}/>)}
      </div>

      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
          <SectionTitle>{W?W.history:'Ιστορικό επικοινωνίας'}</SectionTitle>
          {/* Το `s.btnSm` ήταν περίγραμμα accent σε bg-elevated: γεωμετρικά
              δευτερεύον κουμπί, οπότε δευτερεύον μένει. Ο τόνος accent του
              λεκτικού ήταν η μόνη του διαφορά από το `s.btnGhost` και δεν έχει
              ρόλο στο `Btn` — η κύρια ενέργεια δηλώνεται με primary. */}
          {/* Χωρίς διαβασμένο ιστορικό η νέα καταχώρηση γράφεται στα τυφλά:
              πάνω από ένα ημερολόγιο που κανείς δεν ξέρει τι έχει ήδη μέσα. */}
          {!logsErr&&<Btn variant="secondary" onClick={()=>setShowAdd(v=>!v)}>{W?(showAdd?W.close:W.add):showAdd?'Κλείσιμο':'+ Νέα καταχώρηση'}</Btn>}
        </div>

        {showAdd&&(
          <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:20, marginBottom:20 }}>
            <div style={{ ...formGrid(150, 210), gap:12, marginBottom:12 }}>
              <div>
                <div style={{ ...labelStyle, marginBottom:8 }}>{W?W.type:'Τύπος επικοινωνίας'}</div>
                <SelectField ariaLabel={W?W.type:'Τύπος επικοινωνίας'} value={form.type} onChange={v=>{ if(isCommType(v)) setForm(f=>({...f,type:v})); }}
                  options={(Object.keys(TYPE_LABELS) as CommLog['type'][]).map(k=>({ value:k, label:TYPE_LABELS[k] }))}/>
              </div>
              <div>
                <div style={{ ...labelStyle, marginBottom:8 }}>{W?W.date:'Ημερομηνία'}</div>
                <DatePicker ariaLabel={W?W.date:undefined} value={form.date} onChange={v=>setForm(f=>({...f,date:v}))}/>
              </div>
              <div>
                <div style={{ ...labelStyle, marginBottom:8 }}>{W?W.outcome:'Αποτέλεσμα'}</div>
                <input type="text" value={form.outcome} onChange={e=>setForm(f=>({...f,outcome:e.target.value}))} placeholder={W?W.outcomeHint:'Θετικό, αρνητικό…'} style={inputStyle}/>
              </div>
            </div>
            <div style={{ marginBottom:14 }}>
              <div style={{ ...labelStyle, marginBottom:8 }}>{W?W.summary:'Σύνοψη επικοινωνίας *'}</div>
              <Dictation multiline value={form.summary} onChange={v=>setForm(f=>({...f,summary:v}))}>
              <textarea aria-label={W?W.summaryAria:'Σύνοψη επικοινωνίας'} value={form.summary} onChange={e=>setForm(f=>({...f,summary:e.target.value}))} placeholder={W?W.summaryHint:'Περιγραφή επικοινωνίας…'} rows={3}
                style={{ width:'100%', background:'var(--bg-surface)', border:'1px solid var(--border-default)', borderRadius:T.radius.inner, padding:'10px 14px', color:'var(--text-primary)', fontSize:14, letterSpacing:0, fontFamily:T.font.sans, outline:'none', boxSizing:'border-box' as const, resize:'vertical' as const, lineHeight:1.6 }}/>
              </Dictation>
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <Btn variant="secondary" onClick={()=>setShowAdd(false)}>{W?W.cancel:'Ακύρωση'}</Btn>
              <Btn variant="primary" onClick={saveLog} disabled={saving||!form.summary.trim()||!form.date}>{W?(saving?W.saving:W.save):saving?'Αποθήκευση…':'Αποθήκευση'}</Btn>
            </div>
          </div>
        )}

        {loading&&<Skeleton rows={3} h={56} r={T.radius.inner} label={W?W.loading:'Φόρτωση'} />}
        {!loading&&logsErr&&W&&<InfoBanner tone="negative">{logsErr}{W.loadErrTail}</InfoBanner>}
        {!loading&&logsErr&&!W&&<InfoBanner tone="negative">{logsErr} Ώσπου να διαβαστεί δεν ξέρουμε αν το ιστορικό είναι κενό: μην καταγράψεις ξανά επικοινωνία που ίσως υπάρχει ήδη.</InfoBanner>}
        {!loading&&!logsErr&&logs.length===0&&<EmptyState icon={<MessageSquare size={20}/>} title={W?W.empty[0]:'Καμία επικοινωνία ακόμη'} hint={W?W.empty[1]:'Κατέγραψε κλήσεις, μηνύματα και επισκέψεις. Το ιστορικό με τον ενοικιαστή μένει σε ένα σημείο.'} />}
        {!loading&&logs.map(log=>(
          <div key={log.id} style={{ display:'flex', gap:14, alignItems:'flex-start', padding:'14px 0', borderBottom:'1px solid var(--border-subtle)' }}>
            <div style={{ width:38, height:38, borderRadius: T.radius.pill, background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, fontSize:16 }}>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}>
                <span style={{ fontSize: 'var(--fs-base)', fontWeight:600, color:'var(--text-primary)', fontFamily:T.font.sans }}>{TYPE_SHORT[log.type]}</span>
                <span style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans }}>{E?E.longDate(log.date):localDay(log.date).toLocaleDateString('el-GR',{day:'2-digit',month:'long',year:'numeric'})}</span>
                {log.outcome&&<StatusBadge label={log.outcome} color="var(--accent)" bg="var(--accent-dim)"/>}
              </div>
              <div style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.6 }}>{log.summary}</div>
            </div>
            {/* ΜΕΝΕΙ ΧΕΙΡΟΠΟΙΗΤΟ. Το `s.btnDng` είναι γεωμετρικά δευτερεύον κουμπί, αλλά
                ο κόκκινος τόνος του δεν έχει ρόλο στο `Btn`: με `secondary` η διαγραφή
                θα έχανε το χρώμα που την ξεχωρίζει από τις υπόλοιπες ενέργειες. */}
            <button style={s.btnDng} onClick={async()=>{if(!(await (E&&W?confirmDialog(E.ask(W.delAsk,W.del,true)):confirmDialog('Διαγραφή καταγραφής επικοινωνίας;',{tone:'negative',confirmLabel:'Διαγραφή'}))))return;if(await saved('Η καταγραφή δεν διαγράφηκε', supabase.from('tenant_comm_log').delete().eq('id',log.id), onDbFail('Η καταγραφή δεν διαγράφηκε','commNotDeleted')))loadLogs();}}>{W?W.del:'Διαγραφή'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Rent Ledger helpers ──────────────────────────────────────────────────────
// Αναμενόμενες δόσεις από lease_start έως min(αποχώρηση, λήξη, τρέχων μήνας).
// Ο ενοικιαστής που έχει αποχωρήσει ΔΕΝ συσσωρεύει νέες δόσεις μετά την αποχώρηση.
//
// ΤΟ ΒΗΜΑ ΕΡΧΕΤΑΙ ΑΠΟ ΤΗ ΣΥΧΝΟΤΗΤΑ, ΟΧΙ ΑΠΟ ΥΠΟΘΕΣΗ. Εδώ έγραφε `m++`, δηλαδή
// πάντα μηνιαία, ενώ η καρτέλα ρωτούσε τον ιδιοκτήτη «Συχνότητα εξόφλησης» και
// ο οδηγός πεδίων του υποσχόταν «με αυτόν τον ρυθμό δημιουργούνται οι δόσεις».
// Όποιος επέλεγε «Τριμηνιαία» για εμπορικό μισθωτήριο έπαιρνε δώδεκα μηνιαίες
// δόσεις και ο ενοικιαστής έβγαινε ληξιπρόθεσμος δύο στους τρεις μήνες.
// Η μηχανή ζει στο lib/rent/frequency.ts, με τεστ που φυλάει την αναλλοίωτη:

// ─── Payments View (Rent Ledger) ───────────────────────────────────────────────
// Το `notify` ΔΕΝ περνά πια ως prop: όσο υπήρχε, σκίαζε σιωπηλά το κοινό import με
// πανομοιότυπο όνομα και υπογραφή, οπότε τα μηνύματα αυτού του component κατέληγαν
// σε άλλον υποδοχέα από τα υπόλοιπα της ίδιας οθόνης.

export function LegalTaxView({ tenant, propertyCount, rentTax }:{ tenant:Tenant; propertyCount:number;
  /**
   * Ο φόρος του ακινήτου από την `propertyRentTax` (lib/facts/rentTax.ts), ο
   * ΙΔΙΟΣ με την Επισκόπηση και τη Σύγκριση. `null` όσο φορτώνει.
   *
   * ΤΡΙΤΗ ΒΑΣΗ ΩΣ ΤΙΣ 19/10/2026. Εδώ ο φόρος έβγαινε από το μίσθωμα × 12 του
   * ενοικιαστή, μόνο του: χωρίς τα άλλα ακίνητα στην κλίμακα και χωρίς ποσοστό
   * ιδιοκτησίας, οπότε το ίδιο ακίνητο είχε τρεις φόρους σε τρεις οθόνες.
   */
  rentTax:PropertyRentTax|null }) {
  // Τα αγγλικά, ή `null` στα ελληνικά. Ίδιοι αριθμοί από τις ίδιες σταθερές.
  const E=useAppEn('tenants');
  const W=E?.legal;
  const S=useAppEn('shell');
  const taxLoading=!rentTax;
  // Βραχυχρόνια που είναι επιχειρηματική: εδώ μένουν μόνο τα μακροχρόνια ενοίκια, που είναι και ό,τι φορολογεί η κλίμακα.
  const strBusiness=!!rentTax?.strBusiness;
  const annualRent=strBusiness?rentTax!.longTermIncome:rentTax?.income.annual??0;
  // ΤΕΚΜΑΡΤΗ ΕΚΠΤΩΣΗ 5%: ίδιος συντελεστής και ίδιος ΟΡΟΣ με το
  // lib/accounting/statement.ts. Από 1.7.2027 (ν. 5222/2025) η έκπτωση θα προϋποθέτει
  // είσπραξη μέσω τράπεζας· με μετρητά ο φόρος στο 100% των ακαθάριστων. Ο φόρος
  // υπολογιζόταν πριν πάντα στο 100%, οπότε το app έδειχνε μεγαλύτερο φόρο από
  // τα Λογιστικά για το ίδιο ενοίκιο.
  const viaBank=tenant.e_payment!==false;
  // Η ΚΛΙΜΑΚΑ ΠΟΥ ΔΕΙΧΝΕΙ Η ΟΘΟΝΗ ΕΙΝΑΙ Η ΚΛΙΜΑΚΑ ΠΟΥ ΥΠΟΛΟΓΙΖΕΙ ΚΑΙ Η ΧΡΟΝΙΑ
  // ΓΡΑΦΕΤΑΙ ΜΙΑ ΦΟΡΑ. Η προβολή αφορά το ΤΡΕΧΟΝ μίσθωμα, όχι περασμένη χρήση,
  // οπότε η χρονιά είναι η σημερινή — και όχι ένα «2026» καρφωμένο σε τρία
  // σημεία, που θα έμενε στην οθόνη ολόκληρο το 2027.
  const taxYear=athensParts().year;
  // 02.10.2026: ήταν `viaBank ? 5% : 0` χωρίς χρονιά. Για τη χρήση 2026 το
  // ενοίκιο με μετρητά έχανε την έκπτωση που ο νόμος δίνει ακόμη: η
  // προϋπόθεση της τράπεζας ισχύει για μισθώματα από 1.7.2027. Ο συντελεστής
  // βγαίνει πλέον από τη χρήση (2027: μισή χρονιά, 2028 και μετά: ολόκληρη).
  const cashMatters=bankReceiptMatters(taxYear);
  // Ο ΣΥΝΤΕΛΕΣΤΗΣ ΕΙΝΑΙ ΑΥΤΟΣ ΠΟΥ ΧΡΕΩΘΗΚΕ: με μετρητά το 2027 εξαρτάται από τους μήνες
  // της μίσθωσης (taxIncomeMonths), όχι πάντα από τη μισή χρονιά.
  const ownLine=rentTax?.consolidated?.perProperty?.find(p=>p.id===tenant.property_id&&p.annualRent>0);
  const deductionRate=ownLine?Math.round((1-ownLine.taxableIncome/ownLine.annualRent)*10000)/10000:presumptiveDeductionRateForYear(taxYear,viaBank);
  const taxable=annualRent*(1-deductionRate);
  const ratePct=fp(deductionRate*100);
  const tax=rentTax?.tax??0;
  // Η ΚΛΙΜΑΚΑ ΕΦΑΡΜΟΖΕΤΑΙ ΣΤΟ ΣΥΝΟΛΟ ΤΟΥ ΦΟΡΟΛΟΓΟΥΜΕΝΟΥ: το κλιμάκιο «εδώ» του
  // πίνακα είναι του συνολικού φορολογητέου, όχι αυτού του ακινήτου μόνου.
  const consolidated=rentTax?.consolidated;
  const bracketTaxable=consolidated?.totalTaxable??taxable;
  const manyIncomes=(consolidated?.count??0)>=2;
  const effRate=annualRent>0?tax/annualRent:0;
  const isCommercial=tenant.lease_category==='commercial';
  const stampDuty=isCommercial?annualRent*COMMERCIAL_STAMP_DUTY:0;   // 3,6% επί του μισθώματος
  const net=annualRent-tax-stampDuty;
  // Η κλίμακα είναι προοδευτική στο ΣΥΝΟΛΟ των ενοικίων του φορολογούμενου, όχι
  // ανά ακίνητο. Ο φόρος εδώ είναι πλέον το μερίδιο αυτού του ακινήτου από τον
  // ΕΝΑ φόρο (ίδιος με την Επισκόπηση), οπότε η παλιά επιφύλαξη «υποεκτίμηση»
  // δεν ισχύει· μένει η εξήγηση της ενοποίησης όταν υπάρχουν δύο ή περισσότερα.
  const kpis:KPIItem[]=[
    { label:W?W.gross:'Ετήσιο ακαθάριστο ενοίκιο', value:taxLoading?(E?E.notSet:ABSENT):fe(annualRent), tone:'accent', sub:rentTax?.income.estimated?(W?W.estimate:'εκτίμηση'):undefined },
    { label:W?W.tax:'Φόρος για αυτό το ακίνητο', value:taxLoading?(E?E.notSet:ABSENT):fe(tax), tone:'warning', sub:!taxLoading&&annualRent>0?(W?W.effective(fp((effRate*100))):`πραγματικός συντελεστής ${fp((effRate*100))} επί των ακαθάριστων`):undefined },
    ...(isCommercial?[{ label:W?W.duty(fpRate(COMMERCIAL_STAMP_DUTY*100)):`Ψηφιακό Τέλος Συναλλαγής (${fpRate(COMMERCIAL_STAMP_DUTY*100)})`, value:fe(stampDuty), tone:'warning' as const }]:[]),
    // ΤΟ ΟΝΟΜΑ ΛΕΕΙ ΤΙ ΑΦΑΙΡΕΘΗΚΕ ΚΑΙ ΤΙΠΟΤΑ ΠΑΡΑΠΑΝΩ. Σε μίσθωση κατοικίας
    // δεν υπάρχει κανένα τέλος: το «και Τέλη» ήταν λέξη για ποσό που δεν
    // αφαιρέθηκε ποτέ. Και στην επαγγελματική, το τέλος αφαιρείται ΟΛΟΚΛΗΡΟ,
    // που είναι η δυσμενέστερη εκδοχή για τον ιδιοκτήτη· ποιον βαρύνει τελικά
    // το ορίζει το μισθωτήριο, οπότε η παραδοχή γράφεται αντί να υπονοείται.
    { label:W?W.net(isCommercial):isCommercial?'Καθαρό μετά από φόρο και τέλος':'Καθαρό μετά τον φόρο', value:taxLoading?(E?E.notSet:ABSENT):fe(net), tone:'positive' as const,
      sub:isCommercial?(W?W.netSub:'με το τέλος να το βαρύνεσαι εξ ολοκλήρου'):undefined },
  ];

  return (
    <div>
      <KPIGrid items={kpis}/>
      {strBusiness&&<InfoBanner tone="info">{(E?E.strBusiness:STR_BUSINESS_LABELS).note({longTax:true})}</InfoBanner>}
      {W?<InfoBanner tone="info">
        <strong>{W.head}</strong>{' '}
        {manyIncomes?W.many(fn(consolidated?.count??propertyCount)):W.one}{' '}
        {W.rentLine(fe(tenant.monthly_rent||0), tenant.lease_category?(E?.leaseCategories[tenant.lease_category]??''):(E?E.notSet:''))}
        {viaBank
          ? W.viaBank(ratePct, fe(taxable), cashMatters)
          : !cashMatters
            ? W.beforeBank(ratePct, fe(taxable), taxYear, grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT))
            : deductionRate>0
              ? W.reduced(ratePct, fp((PRESUMPTIVE_DEDUCTION_RATE*100)), fe(taxable), grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT))
              : W.none(fp((PRESUMPTIVE_DEDUCTION_RATE*100)))}
      </InfoBanner>:<InfoBanner tone="info">
        <strong>Εκτίμηση για αυτό το ακίνητο, ίδια με την Επισκόπηση. Η κλίμακα εφαρμόζεται στο σύνολο των ενοικίων.</strong>{' '}
        {manyIncomes
          ? `Έχεις ${fn(consolidated?.count??propertyCount)} ακίνητα με έσοδα: ο φόρος βγαίνει μία φορά στο σύνολό τους και εδώ φαίνεται το μερίδιο αυτού του ακινήτου.`
          : 'Αν αποκτήσεις δεύτερο ακίνητο που αποδίδει, το άθροισμα μπορεί να ανεβάσει κλιμάκιο και ο φόρος να μην είναι το άθροισμα των δύο εκτιμήσεων.'}{' '}
        Ενοίκιο ενοικιαστή {fe(tenant.monthly_rent||0)}/μήνα, τύπος μίσθωσης «{tenant.lease_category?LEASE_CATEGORY_LABELS[tenant.lease_category]:ABSENT}»
        {viaBank
          ? `, με τεκμαρτή έκπτωση ${ratePct} (φορολογητέο ${fe(taxable)})${cashMatters?' επειδή το ενοίκιο εισπράττεται μέσω τράπεζας':''}.`
          : !cashMatters
            ? `, με τεκμαρτή έκπτωση ${ratePct} (φορολογητέο ${fe(taxable)}). Για τη χρήση ${taxYear} η έκπτωση δίνεται ανεξάρτητα από τον τρόπο είσπραξης· η προϋπόθεση της τράπεζας ισχύει για μισθώματα από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)}.`
            : deductionRate>0
              ? `, με τεκμαρτή έκπτωση ${ratePct} αντί ${fp((PRESUMPTIVE_DEDUCTION_RATE*100))} (φορολογητέο ${fe(taxable)}): για τα μισθώματα που εισπράττονται μετρητά από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)} η έκπτωση δεν δίνεται.`
              : `. Επειδή το ενοίκιο δεν δηλώνεται ως ηλεκτρονική είσπραξη, η τεκμαρτή έκπτωση ${fp((PRESUMPTIVE_DEDUCTION_RATE*100))} δεν εφαρμόζεται και φορολογούνται ολόκληρα τα ακαθάριστα.`}
      </InfoBanner>}

      {/* ΤΟ ΔΥΟ-ΑΝΑ-ΣΕΙΡΑ ΞΕΚΙΝΑΕΙ ΜΟΝΟ ΟΤΑΝ Η ΣΤΗΛΗ ΠΑΙΡΝΕΙ ΟΣΟ ΤΟ ΤΗΛΕΦΩΝΟ.
          Μετρήθηκε στη σκηνή «tenant», καρτέλα «Νομικά και Φόρος». Με κατώφλι 280
          οι δύο κάρτες έσπαγαν σε στήλες από τα 576 πλάτους πλέγματος: στα 430 το
          πλέγμα έδινε 381 σε μία στήλη· στα 768 έδινε 352 ανά στήλη · στα 834 έδινε
          385. Η ταμπλέτα δηλαδή έδειχνε τον φορολογικό πίνακα ΠΙΟ ΣΤΕΝΟ από το
          τηλέφωνο, με την κάρτα υποχρεώσεων να ψηλώνει από 1469 σε 1591 και με τον
          πίνακα κλιμακίων — 371 ύψος πραγματικού περιεχομένου — τεντωμένο σε κελί
          1600: 1229 εικονοστοιχεία άδειο κουτί δίπλα στο κείμενο.
          Με 406 το σπάσιμο πάει στα 828 πλάτους πλέγματος. Στα 768 βγαίνει μία
          στήλη 719 με συνολικό ύψος 1339 αντί 1600 · στα 834 μία στήλη 785 με ύψος
          1301 αντί 1478. Από τα 878 και πάνω τίποτα δεν αλλάζει: στα 1024 μένουν
          δύο στήλες των 458 με ύψος 1264, όπως σήμερα. */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 406px), 1fr))', gap:16, marginTop:16 }}>
        {/* Φόρος εισοδήματος από ενοίκια */}
        <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
          <SectionTitle>{W?W.title(taxYear):<>Φόρος εισοδήματος από ενοίκια ({taxYear})</>}</SectionTitle>
          {/* ═══ ΔΕΥΤΕΡΟ ΣΥΣΤΗΜΑ ΠΙΝΑΚΑ ΚΑΙ ΤΕΛΟΣ ═══════════════════════════════
              Τα `s.th` και `s.td` του TabTenantHelpers ήταν ΑΛΛΟΣ πίνακας από
              τον πίνακα του προϊόντος: κεφαλίδα 9 εικονοστοιχείων αντί 11,
              γέμισμα 8×12 αντί 9×14, καμία επιφάνεια και κανένα περίγραμμα — οι
              γραμμές αιωρούνταν πάνω στην κάρτα. Δύο κλίμακες που περιγράφουν το
              ίδιο πράγμα διαφέρουν στην οθόνη και αποκλίνουν στον κώδικα.

              Η γραμμή του ενεργού κλιμακίου το λέει με την κλάση `is-on`, την
              ίδια που χρησιμοποιούν τα τέσσερα δημόσια εργαλεία. */}
          <div className="po-table-box">
           <div className="po-scroll-x">
            <table className="po-table" style={{ '--tbl-min': '320px' }}>
              <thead><tr>{(W?W.cols:['Κλιμάκιο εισοδήματος','Συντελεστής']).map((h,i)=><th key={i} scope="col" style={{ textAlign:i?'right' as const:'left' as const }}>{h}</th>)}</tr></thead>
              <tbody>
                {rentalRowsForYear(taxYear).map((r,i)=>{
                  const active=bracketTaxable>r.from&&(r.to===Infinity||bracketTaxable<=r.to);
                  return (
                    <tr key={i} className={active?'is-on':undefined}>
                      <td><span style={{ display:'inline-flex', alignItems:'center', gap:8 }}>{W&&r.to===Infinity?W.over(fe(r.from)):r.range}{active&&<Badge tone="accent">{W?W.here:'εδώ'}</Badge>}</span></td>
                      <td className="num" style={{ fontWeight:active?700:400 }}>{r.rate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
           </div>
          </div>
          {/* 222 χαρακτήρες σε κουτί 410 — τρεισήμισι γραμμές στα 11, με τη
              δεξιά άκρη ριγμένη κάτω από έναν πίνακα που κλείνει ίσια. Παίρνει
              πλήρη στοίχιση ΜΑΖΙ με συλλαβισμό: σκέτη η στοίχιση θα τέντωνε τα
              κενά, αφού τα τρία ποσά της πρότασης δεν σπάνε πουθενά. */}
          <div className="po-just" style={{ marginTop:12, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>{W?W.calc(fe(taxable),fe(annualRent),deductionRate>0?W.minus(ratePct):'',manyIncomes?W.allProps(fe(bracketTaxable)):'',fe(tax)):hy(<>Ο φόρος υπολογίζεται προοδευτικά ανά κλιμάκιο επί του φορολογητέου ({fe(taxable)} = ακαθάριστα {fe(annualRent)}{deductionRate>0?` μείον τεκμαρτή έκπτωση ${ratePct}`:''}{manyIncomes?`· όλα τα ακίνητα μαζί ${fe(bracketTaxable)}`:''}), σύνολο {fe(tax)} για αυτό το ακίνητο. Επιβεβαίωσε την τελική δήλωση με λογιστή ή την ΑΑΔΕ.</>)}</div>
        </div>

        {/* Νομικές υποχρεώσεις */}
        <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
          <SectionTitle>{W?W.duties:'Υποχρεώσεις και πλαίσιο'}</SectionTitle>
          <InfoBlock title={W?W.declTitle:'ΑΑΔΕ, Δήλωση Πληροφοριακών Στοιχείων Μίσθωσης'} tone="var(--warning)">
            {/* Η μακρύτερη επιφύλαξη του αρχείου: 546 χαρακτήρες σε κουτί 398,
                δηλαδή εννιά γραμμές με ριγμένη δεξιά άκρη. Το `po-just` μπαίνει
                σε δικό μας φορέα κειμένου μέσα στο InfoBlock — το InfoBlock το
                μοιράζονται κι άλλες καρτέλες. Ο συλλαβισμός πάει μαζί του:
                χωρίς αυτόν εννιά γραμμές κλείνουν τεντώνοντας τα κενά. */}
            <div className="po-just">{W?W.decl(tenant.lease_start?fmtD(tenant.lease_start):null,tenant.lease_start&&E?E.lastDayNextMonth(tenant.lease_start):null):hy(<>Κάθε νέα μίσθωση, καθώς και κάθε τροποποίηση ή λύση, δηλώνεται ηλεκτρονικά στην ΑΑΔΕ έως το τέλος του επόμενου μήνα από την έναρξη ή τη μεταβολή.{tenant.lease_start?` Για έναρξη ${fmtD(tenant.lease_start)}, προθεσμία δήλωσης έως ${lastDayNextMonth(tenant.lease_start)}.`:''} Χωρίς τη δήλωση δεν αναγνωρίζεται φορολογικά η μίσθωση. Μετά την υποβολή, ο μισθωτής (και τυχόν συνιδιοκτήτες) ειδοποιείται μέσω myAADE/email και έχει 30 ημέρες να την αποδεχθεί ή να την απορρίψει — αλλιώς θεωρείται σιωπηρά αποδεκτή (ισχύς από 02/06/2025)· ενημέρωσέ τον εγκαίρως. Επιβεβαίωσε την ακριβή προθεσμία στην ΑΑΔΕ (σύνδεσμος πιο κάτω).</>)}</div>
          </InfoBlock>
          <InfoBlock title={W?W.bankTitle:'Είσπραξη μέσω τράπεζας'} tone={viaBank?'var(--positive)':'var(--negative)'}>
            {/* Ο αρνητικός κλάδος είναι 264 χαρακτήρες σε κουτί 398, τέσσερις
                γραμμές. Ο θετικός πιάνει δύο — η στοίχιση αγγίζει μόνο την
                πρώτη του, οπότε ο ίδιος φορέας καλύπτει τους δύο κλάδους. */}
            <div className="po-just">{W?(viaBank
              ? W.bankYes(fp((PRESUMPTIVE_DEDUCTION_RATE*100)),fe(taxable),fe(annualRent))
              : W.bankNo(grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT),fp((PRESUMPTIVE_DEDUCTION_RATE*100)),fe(annualRent),fe(annualRent*(1-PRESUMPTIVE_DEDUCTION_RATE)))):hy(viaBank
              ? `Το ενοίκιο εισπράττεται μέσω τράπεζας, οπότε ισχύει η τεκμαρτή έκπτωση ${fp((PRESUMPTIVE_DEDUCTION_RATE*100))} και φορολογείται το ${fe(taxable)} αντί του ${fe(annualRent)}.`
              : `Το ενοίκιο δηλώνεται ως μη τραπεζική είσπραξη. Από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)} (ν. 5222/2025) η τεκμαρτή έκπτωση ${fp((PRESUMPTIVE_DEDUCTION_RATE*100))} θα προϋποθέτει είσπραξη μέσω τράπεζας· χωρίς αυτήν θα φορολογείται το 100% των ακαθάριστων, δηλαδή ${fe(annualRent)} αντί ${fe(annualRent*(1-PRESUMPTIVE_DEDUCTION_RATE))}. Για τις χρήσεις 2025-2026 η έκπτωση ισχύει κανονικά· συμπλήρωσε IBAN είσπραξης εγκαίρως στα στοιχεία της μίσθωσης.`)}</div>
          </InfoBlock>
          <InfoBlock title={W?W.cpiTitle:'Αναπροσαρμογή ΔΤΚ'}>
            {/* Με τον προαιρετικό κλάδο του ν. 1703/1987 το κείμενο φτάνει τους
                497 χαρακτήρες σε κουτί 398, δηλαδή οκτώ γραμμές. Χωρίς αυτόν
                μένουν τρεις. Και στις δύο περιπτώσεις πάει πέρα πέρα. */}
            <div className="po-just">{W?<>{W.cpi(S?S.nav.accounting:navLabel('accounting'))}{!isCommercial&&W.cpiShort}</>:hy(<>{`Η αναπροσαρμογή μισθώματος γίνεται όπως και όποτε ορίζει ο όρος αναπροσαρμογής του μισθωτηρίου, συνήθως βάσει Δείκτη Τιμών Καταναλωτή (ΕΛΣΤΑΤ). Χρησιμοποίησε την ενέργεια «Αναπροσαρμογή ενοικίου» στην καρτέλα «${navLabel('accounting')}», στις «Αναφορές και ενέργειες».`}{!isCommercial&&' Αν η κατοικία μισθώθηκε για διάρκεια μικρότερη της τριετίας χωρίς όρο αναπροσαρμογής, ο νόμος (άρθρο 2 ν. 1703/1987) προβλέπει ετήσια αναπροσαρμογή ίση με το 75% της μεταβολής του ΔΤΚ έως τη συμπλήρωση της τριετίας· με χαμηλό ή αρνητικό ΔΤΚ το ενοίκιο ουσιαστικά μένει σταθερό. Επιβεβαίωσε την εφαρμογή στη σύμβαση.'}</>)}</div>
          </InfoBlock>
          <InfoBlock title={W?W.raiseTitle:'Νόμιμη αύξηση ενοικίου'}>
            {/* Οι δύο κλάδοι είναι 261 κι 375 χαρακτήρες σε κουτί 398: τέσσερις
                γραμμές ο ένας, έξι ο άλλος. Οποιος κι αν παιχτεί, το κουτί
                γεμίζει πέρα πέρα. */}
            <div className="po-just">{W?(isCommercial?W.raiseCommercial(CAP_YEAR,fpRate(COMMERCIAL_RENT_CAP_2026.pct)):W.raiseHome(fpRate(COMMERCIAL_RENT_CAP_2026.pct))):hy(isCommercial
              ?`Στις υφιστάμενες επαγγελματικές μισθώσεις (ΠΔ 34/1995), η αναπροσαρμογή για το ${CAP_YEAR} δεν επιτρέπεται να ξεπερνά το ${fpRate(COMMERCIAL_RENT_CAP_2026.pct)} επί του μισθώματος του ${CAP_YEAR - 1}, ακόμη κι αν οι αγοραίες τιμές ανέβηκαν περισσότερο. Κατά την κρατούσα ερμηνεία, δεν ισχύει σε νέα μίσθωση του ${CAP_YEAR}.`
              :`Σε ενεργή μίσθωση κατοικίας δεν μπορείς να αυξήσεις μονομερώς το ενοίκιο κατά τη διάρκεια της σύμβασης, εκτός αν υπάρχει ρητός όρος αναπροσαρμογής (π.χ. ΔΤΚ ή σταθερό ποσοστό). Νέο, υψηλότερο μίσθωμα μπαίνει μόνο με νέα συμφωνία που αποδέχεται και ο μισθωτής. Δεν υπάρχει γενικό κρατικό πλαφόν στα ενοίκια κατοικίας (το όριο ${fpRate(COMMERCIAL_RENT_CAP_2026.pct)} αφορά μόνο τις εμπορικές μισθώσεις).`)}</div>
          </InfoBlock>
          <InfoBlock title={W?W.minTitle:'Ελάχιστη διάρκεια και εγγύηση'}>
            {W?<>{isCommercial?W.minCommercial:W.minHome}{W.deposit(tenant.deposit_amount?fe(tenant.deposit_amount):'')}</>:<>{isCommercial
              ?'Για επαγγελματική μίσθωση ισχύει η ελάχιστη νόμιμη διάρκεια των τριών ετών.'
              :'Για μίσθωση κατοικίας ισχύει η τριετής ελάχιστη προστασία διάρκειας, ακόμη κι αν συμφωνηθεί μικρότερος χρόνος.'} Η εγγύηση{tenant.deposit_amount?` (${fe(tenant.deposit_amount)})`:''} επιστρέφεται στη λήξη, μετά από έλεγχο για φθορές.</>}
          </InfoBlock>
          {/* ═══ ΕΝΑ ΟΝΟΜΑ, Ο ΝΟΜΟΣ ΠΟΥ ΙΣΧΥΕΙ, ΚΑΜΙΑ ΕΠΙΝΟΗΜΕΝΗ ΚΑΤΑΝΟΜΗ ══════
              Τρία λάθη σε τρεις σειρές. (α) Ο τίτλος έλεγε δύο ονόματα για ΕΝΑ
              τέλος: ο Κώδικας Τελών Χαρτοσήμου καταργήθηκε από 1/12/2024, άρα
              «τέλος χαρτοσήμου» δεν υπάρχει πια για να συνυπάρχει με το νέο.
              (β) Παρέπεμπε στον ν. 5135/2024, του οποίου τα άρθρα 2 ως 32
              καταργήθηκαν με τον ν. 5177/2025 από τις 14/2/2025: η οθόνη
              επικαλούνταν καταργημένη διάταξη. (γ) Εγραφε ότι το τέλος
              «κατανέμεται συνήθως 50/50», ενώ ακριβώς από κάτω το αφαιρούσε
              ΟΛΟΚΛΗΡΟ από το καθαρό του ιδιοκτήτη: η ίδια οθόνη έλεγε το ένα
              και υπολόγιζε το άλλο.

              Η κατανομή δεν είναι κανόνας δικαίου, είναι όρος της σύμβασης. Ο
              νόμος ορίζει ΠΟΙΟΣ το αποδίδει στο κράτος, όχι ποιον βαρύνει. Οτι
              δεν ξέρουμε δεν το μαντεύουμε: το λέμε.

              ΔΙΑΒΑΣΤΗΚΕ ΤΟ ΦΕΚ (Α΄ 21/14.02.2025). Αρθρο 6 «Μίσθωση ακινήτων»,
              κατά λέξη: §1 «συντελεστή τρία κόμμα εξήντα τοις εκατό (3,60%) …
              για άσκηση επαγγελματικής δραστηριότητας εφόσον δεν έχει επιλεγεί
              η υπαγωγή της σε καθεστώς ΦΠΑ … υπολογίζεται επί του συμφωνηθέντος
              μισθώματος»· §2 «Δεν επιβάλλεται … σε μισθώσεις κατοικίας»· §3
              «Υπόχρεος για τη δήλωση και την απόδοση … είναι ο εκμισθωτής».
              Για το ποιον ΒΑΡΥΝΕΙ, το άρθρο 6 σιωπά. Η ρύθμιση περί κατανομής
              «με βάση τη μεταξύ τους συμφωνία» ζει στο άρθρο 4 §5 και αφορά τη
              διανομή κληρονομίας με συμβολαιογράφο, όχι τη μίσθωση: δεν την
              επικαλούμαστε. */}
          <InfoBlock title={W?W.dutyTitle:'Ψηφιακό Τέλος Συναλλαγής'} tone={isCommercial?'var(--warning)':'var(--positive)'}>
            {/* Ο επαγγελματικός κλάδος είναι 434 χαρακτήρες σε κουτί 398, επτά
                γραμμές με τρία ποσά κι ένα ποσοστό που δεν σπάνε. Ο κλάδος της
                κατοικίας είναι μία γραμμή: την τελευταία γραμμή η στοίχιση δεν
                την πειράζει, άρα ο κοινός φορέας δεν τον βλάπτει. */}
            <div className="po-just">{W?(isCommercial?W.dutyCommercial(fp(COMMERCIAL_STAMP_DUTY*100),fe(annualRent),fe(stampDuty),fe(stampDuty/12)):W.dutyHome):hy(isCommercial
              ?`Επαγγελματική μίσθωση: ${fp(COMMERCIAL_STAMP_DUTY*100)} επί του μισθώματος, το τέλος που αντικατέστησε το χαρτόσημο με τον ίδιο συντελεστή (άρθρο 6 ν. 5177/2025). Για ετήσιο ενοίκιο ${fe(annualRent)} ανέρχεται σε ${fe(stampDuty)} τον χρόνο, δηλαδή ${fe(stampDuty/12)} τον μήνα. Τη δήλωση και την απόδοση στο κράτος τις κάνεις εσύ ως εκμισθωτής· ποιον βαρύνει όμως το κόστος το ορίζει το μισθωτήριο και συνήθως χρεώνεται στον μισθωτή. Δεν οφείλεται αν η μίσθωση έχει νομίμως υπαχθεί σε ΦΠΑ.`
              :'Μίσθωση κατοικίας: δεν οφείλεται Ψηφιακό Τέλος Συναλλαγής.')}</div>
          </InfoBlock>
          <div style={{ marginTop:16 }}>
            <AadeLinks actions={['lease','income']} en={E?.aade}/>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DamagesView({ tenant, propertyId, userId, damages, onRefresh }:{ tenant:Tenant; propertyId:string; userId:string; damages:TenantDamage[]; onRefresh:()=>void }) {
  const supabase=createClient();
  const E=useAppEn('tenants');
  const X=useAppEn('errors');
  /** Γραφή στη βάση με το σφάλμα στη γλώσσα της οθόνης. */
  const onDbFail=(el:string,k:string)=>X&&E?(e:unknown)=>X.failed(E.err[k]??el,e):undefined;
  const W=E?.damages;
  const fD=(d:string|null)=>E&&!d?E.noDate:fmtD(d);
  const [addOpen,setAddOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const blankF=()=>({ occurred_on:todayISO(), description:'', cost:'', charged_to_tenant:false, repaired:false, repaired_on:'', notes:'' });
  const [f,setF]=useState(blankF());
  const [editId,setEditId]=useState<string|null>(null);

  const openNew=()=>{ setEditId(null); setF(blankF()); setAddOpen(true); };
  const openEdit=(d:TenantDamage)=>{ setEditId(d.id); setF({ occurred_on:d.occurred_on||todayISO(), description:d.description||'', cost:d.cost!=null?String(d.cost):'', charged_to_tenant:!!d.charged_to_tenant, repaired:!!d.repaired, repaired_on:d.repaired_on||'', notes:d.notes||'' }); setAddOpen(true); };

  const save=async()=>{
    if(!f.description.trim()) return;
    setBusy(true);
    const payload={ tenant_id:tenant.id, property_id:propertyId, user_id:userId, occurred_on:f.occurred_on||null, description:f.description.trim(), cost:f.cost?Math.max(0,parseFloat(f.cost)):null, charged_to_tenant:f.charged_to_tenant, repaired:f.repaired, repaired_on:f.repaired?(f.repaired_on||todayISO()):null, notes:f.notes.trim()||null };
    if(editId){ if(!await saved('Η φθορά δεν ενημερώθηκε', supabase.from('tenant_damages').update(payload).eq('id',editId), onDbFail('Η φθορά δεν ενημερώθηκε','damageNotUpdated'))) return; }
    else { if(!await saved('Η φθορά δεν καταχωρήθηκε', supabase.from('tenant_damages').insert(payload), onDbFail('Η φθορά δεν καταχωρήθηκε','damageNotSaved'))) return; }
    setBusy(false); setAddOpen(false); setF(blankF()); setEditId(null); onRefresh();
  };
  const del=async(d:TenantDamage)=>{ if(!(await (E&&W?confirmDialog(E.ask(W.delAsk,W.del,true)):confirmDialog('Διαγραφή φθοράς;',{tone:'negative',confirmLabel:'Διαγραφή'})))) return; if(await saved('Η φθορά δεν διαγράφηκε', supabase.from('tenant_damages').delete().eq('id',d.id), onDbFail('Η φθορά δεν διαγράφηκε','damageNotDeleted'))) onRefresh(); };

  // Ομαδοποίηση ανά έτος μίσθωσης (από lease_start· αλλιώς ανά ημερολογιακό έτος).
  const bucketOf=(occurred:string|null):{key:string;label:string;sort:number}=>{
    if(!occurred) return { key:'', label:W?W.noDate:'Χωρίς ημερομηνία', sort:-1 };
    const oy=new Date(occurred+'T00:00:00');
    if(tenant.lease_start){
      const ls=new Date(tenant.lease_start+'T00:00:00');
      if(!isNaN(ls.getTime())&&!isNaN(oy.getTime())){
        const yr=Math.max(1,Math.floor((oy.getTime()-ls.getTime())/(365*86400000))+1);
        return { key:`y${yr}`, label:W?W.leaseYear(yr):`Έτος μίσθωσης ${yr}`, sort:yr };
      }
    }
    const y=occurred.slice(0,4);
    return { key:y, label:y, sort:parseInt(y)||0 };
  };
  const groups=useMemo(()=>{
    const m=new Map<string,{label:string;sort:number;items:TenantDamage[]}>();
    [...damages].sort((a,b)=>(b.occurred_on||'').localeCompare(a.occurred_on||'')).forEach(d=>{
      const b=bucketOf(d.occurred_on);
      const g=m.get(b.key)||{label:b.label,sort:b.sort,items:[]}; g.items.push(d); m.set(b.key,g);
    });
    return [...m.values()].sort((a,b)=>b.sort-a.sort);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[damages,tenant.lease_start]);

  const totalCost=damages.reduce((a,d)=>a+(d.cost||0),0);
  const chargedTotal=damages.filter(d=>d.charged_to_tenant).reduce((a,d)=>a+(d.cost||0),0);
  const openRepairs=damages.filter(d=>!d.repaired).length;

  return (
    <div>
      {damages.length>0&&(
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap:10, marginBottom:16 }}>
          <KpiCard label={W?W.total:'Συνολικό κόστος'} value={fmt(totalCost)} color="var(--text-primary)"/>
          <KpiCard label={W?W.charged:'Χρέωση ενοικιαστή'} value={fmt(chargedTotal)} color={chargedTotal>0?'var(--warning)':'var(--positive)'}/>
          <KpiCard label={W?W.open:'Εκκρεμείς επισκευές'} value={String(openRepairs)} color={openRepairs>0?'var(--warning)':'var(--positive)'}/>
        </div>
      )}
      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16, gap:12, flexWrap:'wrap' as const }}>
          <SectionTitle>{W?W.title:'Φθορές και επισκευές'}</SectionTitle>
          <Btn variant="secondary" onClick={()=>addOpen?setAddOpen(false):openNew()}>{W?(addOpen?W.close:W.add):addOpen?'Κλείσιμο':'+ Νέα καταγραφή'}</Btn>
        </div>

        {addOpen&&(
          <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:20, marginBottom:20 }}>
            <div className="kpi-row" style={{ ...s.g3, marginBottom:14 }}>
              <DatePicker label={W?W.date:'Ημερομηνία'} value={f.occurred_on} onChange={v=>setF(x=>({...x,occurred_on:v}))}/>
              <NumberInput label={W?W.cost:'Κόστος'} value={f.cost} onChange={v=>setF(x=>({...x,cost:v}))} suffix="€"/>
              <div><div style={{ ...labelStyle, marginBottom:8 }}>{W?W.chargeTenant:'Χρέωση στον ενοικιαστή'}</div><Toggle on={f.charged_to_tenant} onChange={v=>setF(x=>({...x,charged_to_tenant:v}))} ariaLabel={W?W.chargeTenant:'Χρέωση στον ενοικιαστή'}/></div>
            </div>
            <div style={{ marginBottom:14 }}>
              <TextInput dictation label={W?W.desc:'Περιγραφή *'} value={f.description} onChange={v=>setF(x=>({...x,description:v}))} placeholder={W?W.descHint:'Φθορά πάγκου κουζίνας'}/>
            </div>
            <div className="kpi-row" style={{ ...s.g3, marginBottom:14 }}>
              <div><div style={{ ...labelStyle, marginBottom:8 }}>{W?W.repaired:'Επισκευάστηκε'}</div><Toggle on={f.repaired} onChange={v=>setF(x=>({...x,repaired:v}))} ariaLabel={W?W.repaired:'Επισκευάστηκε'}/></div>
              {f.repaired&&<DatePicker label={W?W.repairedOn:'Ημερομηνία επισκευής'} value={f.repaired_on} onChange={v=>setF(x=>({...x,repaired_on:v}))}/>}
              <TextInput dictation label={W?W.note:'Σημείωση'} value={f.notes} onChange={v=>setF(x=>({...x,notes:v}))} placeholder={W?W.optional:'προαιρετικό'}/>
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <Btn variant="secondary" onClick={()=>{setAddOpen(false);setEditId(null);}}>{W?W.cancel:'Ακύρωση'}</Btn>
              <Btn variant="primary" onClick={save} disabled={busy}>{W?(busy?W.saving:editId?W.save:W.record):busy?'Αποθήκευση…':editId?'Αποθήκευση':'Καταχώρηση'}</Btn>
            </div>
          </div>
        )}

        {damages.length===0?(
          <EmptyState icon={<Hammer size={20}/>} title={W?W.empty[0]:'Καμία φθορά ή επισκευή ακόμη'} hint={W?W.empty[1]:'Κατέγραψε κάθε φθορά με φωτογραφία και κόστος. Τεκμηριώνει ό,τι κρατάς από την εγγύηση.'} />
        ):groups.map(g=>(
          <div key={g.label} style={{ marginBottom:T.sp.lg }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
              <span style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color:'var(--text-secondary)', fontFamily:T.font.sans }}>{g.label}</span>
              <span style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fmt(g.items.reduce((a,d)=>a+(d.cost||0),0))}</span>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {g.items.map(d=>(
                <div key={d.id} style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:'12px 14px' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', gap:10, flexWrap:'wrap' as const, alignItems:'flex-start' }}>
                    <div style={{ minWidth:0, flex:1 }}>
                      <div style={{ fontSize: 'var(--fs-base)', fontWeight:600, color:'var(--text-primary)', fontFamily:T.font.sans }}>{d.description}</div>
                      <div style={{ fontSize:12, color:'var(--text-secondary)', marginTop: 4, display:'flex', gap:8, flexWrap:'wrap' as const, alignItems:'center' }}>
                        {d.occurred_on&&<span>{fmtD(d.occurred_on)}</span>}
                        {d.repaired?<Badge tone="positive">{W?W.repairedBadge(d.repaired_on?fD(d.repaired_on):''):<>Επισκευάστηκε{d.repaired_on?` ${fmtD(d.repaired_on)}`:''}</>}</Badge>:<Badge tone="warning">{W?W.pending:'Εκκρεμεί'}</Badge>}
                        {d.charged_to_tenant&&<Badge tone="accent">{W?W.charged:'Χρέωση ενοικιαστή'}</Badge>}
                      </div>
                      {d.notes&&<div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:6, fontFamily:T.font.sans, lineHeight:1.5 }}>{d.notes}</div>}
                    </div>
                    <div style={{ textAlign:'right' as const, flexShrink:0 }}>
                      <div style={{ fontSize:14, fontWeight:700, fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', color:'var(--text-primary)' }}>{fmt(d.cost)}</div>
                      {/* Δύο κείμενα χωρίς κουτί κάτω από το ποσό: `LinkBtn` και όχι
                          `Btn`. Το μέγεθος γράφεται στο δοχείο γιατί ο σύνδεσμος
                          κληρονομεί τη γραμματοσειρά της πρότασης που τον περιέχει. */}
                      <div style={{ display:'flex', gap:6, marginTop:6, justifyContent:'flex-end', fontSize:12 }}>
                        <LinkBtn onClick={()=>openEdit(d)}>{W?W.edit:'Επεξεργασία'}</LinkBtn>
                        <LinkBtn tone="quiet" onClick={()=>del(d)}>{W?W.del:'Διαγραφή'}</LinkBtn>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Αιτήματα βλάβης (Maintenance View) ─────────────────────────────────────────
// Αιτήματα από την πύλη ενοικιαστή → ιδιοκτήτης → επίλυση, δεμένα με φθορές/απογραφή.
const MAINT_STATUS:Record<string,{label:string;c:string;bg:string}>={
  new:{label:'Νέο',c:'var(--accent)',bg:'var(--accent-dim)'},
  in_progress:{label:'Σε εξέλιξη',c:'var(--warning)',bg:'var(--warning-soft)'},
  done:{label:'Ολοκληρώθηκε',c:'var(--positive)',bg:'var(--positive-dim)'},
};
// Το bucket maintenance-photos είναι ιδιωτικό: αποθηκεύουμε το PATH. Η υπογραφή
// του (και η ανοχή στις παλιές εγγραφές που κρατούν ολόκληρο public URL) ζούσε
// εδώ, ενώ την ίδια λίστα αιτημάτων δείχνει και το PortalShare. Μετακόμισε στο
// lib/maintenance/photos, ώστε οι δύο οθόνες να δείχνουν τις ίδιες εικόνες.
// Ίδιος λόγος με το PaymentsView: το prop `notify` σκίαζε το κοινό import.

export function MaintenanceView({ tenant, propertyId, userId, requests, others, onRefresh }:{ tenant:Tenant; propertyId:string; userId:string; requests:MaintenanceReq[]; others:MaintenanceReq[]; onRefresh:()=>void }) {
  const supabase=createClient();
  const E=useAppEn('tenants');
  const X=useAppEn('errors');
  /** Γραφή στη βάση με το σφάλμα στη γλώσσα της οθόνης. */
  const onDbFail=(el:string,k:string)=>X&&E?(e:unknown)=>X.failed(E.err[k]??el,e):undefined;
  const W=E?.maint;
  const stLabel=(k:string)=>W?.status[k]??(MAINT_STATUS[k]||MAINT_STATUS.new).label;
  const [busy,setBusy]=useState(false);
  const [assignFor,setAssignFor]=useState<string|null>(null);   // ποιο αίτημα αναθέτει σε συνεργείο
  const [histOpen,setHistOpen]=useState(false);                 // ιστορικό ακινήτου (μαζεμένο)
  const [af,setAf]=useState({name:'',contact:''});
  // Signed URLs ανά αίτημα (id → λίστα προσωρινών URL). Το ιδιωτικό bucket
  // απαιτεί υπογραφή· η ανάγνωση περνά από την owns_portal_token SELECT policy.
  const [signed,setSigned]=useState<Record<string,string[]>>({});
  // Φωτογραφίες συνδέσμου που ανακλήθηκε: δεν υπογράφονται, λέγεται ουδέτερα.
  const [unsigned,setUnsigned]=useState<Record<string,number>>({});
  // ΚΕΝΟΣ ΧΑΡΤΗΣ ΔΕΝ ΣΗΜΑΙΝΕΙ «ΚΑΜΙΑ ΦΩΤΟΓΡΑΦΙΑ». Οι εικόνες μιας βλάβης είναι
  // τα στοιχεία πάνω στα οποία αποφασίζεται αν θα πάει τεχνίτης: αν δεν
  // φορτώσουν, ο ιδιοκτήτης πρέπει να το ΞΕΡΕΙ, όχι να κρίνει με λιγότερα.
  const [photoErr,setPhotoErr]=useState('');
  const photoSig=useMemo(()=>photosKey(requests),[requests]);
  useEffect(()=>{
    let alive=true;
    signMaintenancePhotos(supabase,requests).then(r=>{ if(alive){ setSigned(r.map); setUnsigned(r.unsigned); setPhotoErr(r.error); } });
    return ()=>{ alive=false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[photoSig]);
  const list=[...requests].sort((a,b)=>(b.created_at||'').localeCompare(a.created_at||''));
  // Αποθηκευμένοι τεχνικοί/συνεργεία του ακινήτου, για ανάθεση χωρίς πληκτρολόγηση.
  const [savedContacts,setSavedContacts]=useState<{id:string;full_name:string;phone:string|null;email:string|null;role:string|null}[]>([]);
  useEffect(()=>{ let alive=true;
    contacts.ofProperty<typeof savedContacts[number]>(supabase,propertyId,'id,full_name,phone,email,role',userId)
      .then(rows=>{ if(alive) setSavedContacts(rows); });
    return ()=>{ alive=false; };
  },[propertyId,userId,supabase]);
  // Ολοκλήρωση με κόστος: το ποσό γίνεται αυτόματα δαπάνη του ακινήτου.
  const [doneFor,setDoneFor]=useState<string|null>(null);
  const [doneCost,setDoneCost]=useState('');
  const setStatus=async(m:MaintenanceReq,status:string)=>{
    setBusy(true);
    const ok=await saved('Η κατάσταση του αιτήματος δεν αποθηκεύτηκε', supabase.from('maintenance_requests').update({ status, resolved_at: status==='done'?new Date().toISOString():null }).eq('id',m.id), onDbFail('Η κατάσταση του αιτήματος δεν αποθηκεύτηκε','requestStatusNotSaved'));
    setBusy(false); onRefresh(); if(ok) notifyOk(W?W.updated:'Το αίτημα ενημερώθηκε');
  };
  // Ολοκλήρωση εργασίας: σημειώνεται «done» και, αν δοθεί κόστος, καταχωρείται
  // δαπάνη ώστε να μπει αυτόματα στη λογιστική εικόνα του ακινήτου.
  const completeWithCost=async(m:MaintenanceReq)=>{
    // Ελεύθερο κείμενο: «1.234,56» διαβαζόταν 1,23€ και έτσι γραφόταν η δαπάνη.
    const cost=parseAmount(doneCost)??NaN;
    setBusy(true);
    // ΔΥΟ ΓΡΑΨΙΜΑΤΑ ΚΑΙ ΤΟ ΔΕΥΤΕΡΟ ΕΞΑΡΤΑΤΑΙ ΑΠΟ ΤΟ ΠΡΩΤΟ. Αν το αίτημα δεν
    // έκλεισε, η δαπάνη δεν πρέπει να μπει: θα έμενε κόστος επισκευής χωρίς
    // επισκευή. Και το τελικό μήνυμα λέει ΤΙ ΕΓΙΝΕ ΠΡΑΓΜΑΤΙΚΑ, όχι τι ζητήθηκε.
    const closed=await saved('Το αίτημα δεν κλείστηκε', supabase.from('maintenance_requests').update({ status:'done', resolved_at:new Date().toISOString() }).eq('id',m.id), onDbFail('Το αίτημα δεν κλείστηκε','requestNotClosed'));
    let costSaved=false;
    if(closed&&Number.isFinite(cost)&&cost>0){
      // Η ομάδα ΔΕΝ γραφόταν: το κόστος της επισκευής που πλήρωσε ο ιδιοκτήτης
      // δεν εξέπιπτε ποτέ. Το στρώμα την παράγει από την κατηγορία.
      costSaved=await saved('Το αίτημα έκλεισε, αλλά το κόστος δεν καταχωρήθηκε στις δαπάνες', expenses.insert(supabase, [expenses.row({ propertyId, userId }, {
        amount:cost, date:todayISO(), paid:true,
        category:'Συντήρηση & Επισκευές', description:[m.title,m.assignee_name].filter(Boolean).join(' · ').slice(0,120),
      })]), onDbFail('Το αίτημα έκλεισε, αλλά το κόστος δεν καταχωρήθηκε στις δαπάνες','costNotRecorded'));
    }
    setBusy(false); onRefresh();
    if(!closed) return;
    setDoneFor(null); setDoneCost('');
    notifyOk(W?(costSaved?W.doneCost:W.done):costSaved?'Ολοκληρώθηκε και καταχωρήθηκε στις δαπάνες':'Ολοκληρώθηκε');
  };
  const toDamage=async(m:MaintenanceReq)=>{
    setBusy(true);
    const ok=await saved('Η φθορά δεν καταγράφηκε', supabase.from('tenant_damages').insert({ tenant_id:tenant.id, property_id:propertyId, user_id:userId, occurred_on:todayISO(), description:[m.title,m.description].filter(Boolean).join(': ').slice(0,500), cost:null, charged_to_tenant:false, repaired:false, notes:'Από αίτημα βλάβης ενοικιαστή' }), onDbFail('Η φθορά δεν καταγράφηκε','damageNotRecorded'));
    setBusy(false); onRefresh(); if(ok) notifyOk(W?W.toDamage:'Καταγράφηκε στις φθορές');
  };
  const del=async(m:MaintenanceReq)=>{ if(!(await (E&&W?confirmDialog(E.ask(W.delAsk,W.del,true)):confirmDialog('Διαγραφή αιτήματος;',{tone:'negative',confirmLabel:'Διαγραφή'})))) return; if(await saved('Το αίτημα δεν διαγράφηκε', supabase.from('maintenance_requests').delete().eq('id',m.id), onDbFail('Το αίτημα δεν διαγράφηκε','requestNotDeleted'))) onRefresh(); };
  // Από το κοινό `fd`, όχι δικό του μορφοποιητή: έγραφε «05 Οκτ 2026» (26/10/2026).
  const gdt=(d:string|null)=>d?fd(d):ABSENT_DATE;
  const openAssign=(m:MaintenanceReq)=>{ setAssignFor(m.id); setAf({name:m.assignee_name||'',contact:m.assignee_contact||''}); };
  const saveAssign=async(m:MaintenanceReq)=>{
    setBusy(true);
    const ok=await saved('Η ανάθεση δεν αποθηκεύτηκε', supabase.from('maintenance_requests').update({ assignee_name:af.name.trim()||null, assignee_contact:af.contact.trim()||null, status:m.status==='new'?'in_progress':m.status }).eq('id',m.id), onDbFail('Η ανάθεση δεν αποθηκεύτηκε','assignNotSaved'));
    setBusy(false); onRefresh();
    // Το πλαίσιο ανάθεσης μένει ανοιχτό όταν η αποθήκευση απέτυχε: κλειστό, με
    // κόκκινο μήνυμα από πάνω, δεν αφήνει τον χρήστη να ξαναδοκιμάσει.
    if(!ok) return;
    setAssignFor(null); notifyOk(W?W.assigned:'Η ανάθεση αποθηκεύτηκε');
  };
  // Μήνυμα προς συνεργείο (τίτλος, περιγραφή, ακίνητο, σύνδεσμοι φωτογραφιών).
  const contractorText=(m:MaintenanceReq)=>[
    `Εργασία: ${m.title}`, m.description?`Περιγραφή: ${m.description}`:'',
    tenant.full_name?`Ενοικιαστής: ${tenant.full_name}`:'', m.contact?`Επικοινωνία ενοικιαστή: ${m.contact}`:'',
    (signed[m.id]?.length)?`Φωτογραφίες: ${signed[m.id].join(' ')}`:'',
  ].filter(Boolean).join('\n');

  return (
    <div>
      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        <SectionTitle>{W?W.title:'Αιτήματα βλάβης'}</SectionTitle>
        <div style={{ fontSize:12, color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6, margin:'6px 0 18px' }}>
          {W?<>{W.intro} {W.greekNote}</>:'Αιτήματα που στέλνει ο ενοικιαστής μέσω της πύλης. Διαχειρίσου την κατάστασή τους και, αν πρόκειται για φθορά, κατέγραψέ τα στο ιστορικό φθορών.'}
        </div>
        {/* ΜΙΑ ΦΟΡΑ ΠΑΝΩ ΑΠΟ ΤΗ ΛΙΣΤΑ: η υπογραφή γίνεται με ΜΙΑ κλήση για όλες τις
            φωτογραφίες όλων των αιτημάτων, οπότε η αποτυχία είναι επίσης μία. */}
        {photoErr&&W&&<InfoBanner tone="negative">{photoErr}{W.photoErrTail}</InfoBanner>}
        {photoErr&&!W&&<InfoBanner tone="negative">{photoErr} Τα αιτήματα φαίνονται κανονικά· λείπουν μόνο οι εικόνες τους, που είναι και το βασικό στοιχείο για να κριθεί αν χρειάζεται τεχνίτης.</InfoBanner>}
        {list.length===0?(
          <EmptyState icon={<Wrench size={20}/>} title={W?W.empty[0]:'Κανένα αίτημα βλάβης ακόμη'} hint={W?W.empty[1]:'Τα αιτήματα από την πύλη του ενοικιαστή εμφανίζονται εδώ.'} />
        ):(
          <div style={{ display:'flex', flexDirection:'column' as const, gap:12 }}>
            {list.map(m=>{
              const st=MAINT_STATUS[m.status||'new']||MAINT_STATUS.new;
              return (
                <div key={m.id} style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:'16px 18px' }}>
                  <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:12, flexWrap:'wrap' as const, marginBottom:8 }}>
                    <div style={{ minWidth:0 }}>
                      <div style={{ fontSize:14, fontWeight:600, color:'var(--text-primary)', fontFamily:T.font.sans }}>{m.title}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, marginTop:2 }}>{gdt(m.created_at)}{m.contact?` · ${m.contact}`:''}{m.resolved_at?(W?W.resolved(gdt(m.resolved_at)):` · επιλύθηκε ${gdt(m.resolved_at)}`):''}</div>
                    </div>
                    <span style={{ ...s.badge(st.c,st.bg), border:`1px solid color-mix(in srgb, ${st.c} 26%, transparent)`, fontFamily:T.font.sans, whiteSpace:'nowrap' as const }}>{W?stLabel(m.status||'new'):st.label}</span>
                  </div>
                  {m.description&&<div style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.6, marginBottom:12, whiteSpace:'pre-wrap' as const }}>{m.description}</div>}
                  {(signed[m.id]?.length??0)>0&&(
                    <div style={{ display:'flex', gap:8, flexWrap:'wrap' as const, marginBottom:12 }}>
                      {signed[m.id].map((url,pi)=>(
                        <a key={pi} href={url} target="_blank" rel="noopener noreferrer" style={{ display:'block', width:64, height:64, borderRadius: T.radius.chip, overflow:'hidden', border:'1px solid var(--border-subtle)' }}>
                          <RuntimeImg src={url} alt={W?W.photoAlt:'Φωτογραφία βλάβης'} style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }}/>
                        </a>
                      ))}
                    </div>
                  )}
                  {(unsigned[m.id]??0)>0&&(
                    <div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.5, marginBottom:12 }}>{W?W.photosMissing:PHOTOS_MISSING_SAY}</div>
                  )}
                  {(m.assignee_name||m.assignee_contact)&&assignFor!==m.id&&(
                    <div style={{ fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans, marginBottom:10 }}>
                      {W?W.assignedTo:'Ανατέθηκε σε: '}<strong style={{ color:'var(--text-primary)' }}>{m.assignee_name||ABSENT}</strong>{m.assignee_contact?` · ${m.assignee_contact}`:''}
                    </div>
                  )}
                  {assignFor===m.id&&(
                    <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:14, marginBottom:10 }}>
                      <div style={{ ...s.g2, marginBottom:10 }}>
                        <TextInput label={W?W.contractor:'Συνεργείο ή τεχνικός'} value={af.name} onChange={v=>setAf(a=>({...a,name:v}))} placeholder={W?W.contractorHint:'Παράδειγμα: Υδραυλικός Παπαδόπουλος'}/>
                        <TextInput label={W?W.contact:'Τηλέφωνο ή ηλεκτρονικό ταχυδρομείο'} value={af.contact} onChange={v=>setAf(a=>({...a,contact:v}))} placeholder="69XXXXXXXX"/>
                      </div>
                      {savedContacts.length>0&&(
                        <div style={{ marginBottom:10 }}>
                          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color:'var(--text-tertiary)', fontFamily:T.font.sans, marginBottom:6 }}>{W?W.fromContacts:'Από τις επαφές σου'}</div>
                          <div style={{ display:'flex', gap:6, flexWrap:'wrap' as const }}>
                            {savedContacts.slice(0,8).map(c=>(
                              // Μοιάζει με πλακίδιο αλλά δεν κρατά κατάσταση: συμπληρώνει τη
                              // φόρμα και τελειώνει, άρα κουμπί ενέργειας και όχι ChipToggle.
                              <Btn key={c.id} variant="secondary" onClick={()=>setAf({ name:c.full_name||'', contact:c.phone||c.email||'' })}>
                                {c.full_name}{c.role?` · ${roleLabel(c.role)}`:''}
                              </Btn>
                            ))}
                          </div>
                        </div>
                      )}
                      <div style={{ display:'flex', gap:6, justifyContent:'flex-end' }}>
                        <Btn variant="secondary" onClick={()=>setAssignFor(null)}>{W?W.cancel:'Ακύρωση'}</Btn>
                        <Btn variant="primary" disabled={busy} onClick={()=>saveAssign(m)}>{W?W.save:'Αποθήκευση'}</Btn>
                      </div>
                    </div>
                  )}
                  {doneFor===m.id&&(
                    <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:14, marginBottom:10 }}>
                      <div style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.55, marginBottom:10 }}>
                        {W?W.costAsk:'Κόστος εργασίας; Αν το συμπληρώσεις, καταχωρείται αυτόματα στις δαπάνες του ακινήτου.'}
                      </div>
                      <div style={{ display:'flex', gap:8, alignItems:'flex-end', flexWrap:'wrap' as const }}>
                        <div style={{ width:150 }}>
                          <TextInput label={W?W.cost:'Κόστος'} suffix="€" value={doneCost} onChange={setDoneCost} placeholder={W?W.optional:'Προαιρετικό'}/>
                        </div>
                        <div style={{ flex:1 }}/>
                        <Btn variant="secondary" onClick={()=>setDoneFor(null)}>{W?W.cancel:'Ακύρωση'}</Btn>
                        <Btn variant="primary" disabled={busy} onClick={()=>completeWithCost(m)}>{W?W.complete:'Ολοκλήρωση'}</Btn>
                      </div>
                    </div>
                  )}
                  <div style={{ display:'flex', gap:6, flexWrap:'wrap' as const }}>
                    {/* ΟΛΗ Η ΣΕΙΡΑ ΕΙΝΑΙ ΕΝΕΡΓΕΙΕΣ, ΟΧΙ ΠΛΑΚΙΔΙΑ ΜΕ ΚΑΤΑΣΤΑΣΗ: η τρέχουσα
                        κατάσταση ΚΡΥΒΕΤΑΙ αντί να δείχνεται πατημένη, οπότε δεν υπάρχει
                        «επιλεγμένο» να ανακοινωθεί — άρα `Btn` και όχι `ChipToggle`.
                        Τα δύο μηνύματα προς το συνεργείο είναι ΠΡΟΟΡΙΣΜΟΙ: μένουν
                        σύνδεσμοι, με το `href` του ίδιου κουμπιού, ώστε η σειρά να μη
                        σπάει σε δύο μεγέθη. */}
                    {m.status!=='new'&&<Btn variant="secondary" disabled={busy} onClick={()=>setStatus(m,'new')}>{W?W.status.new:'Νέο'}</Btn>}
                    {m.status!=='in_progress'&&<Btn variant="secondary" disabled={busy} onClick={()=>setStatus(m,'in_progress')}>{W?W.status.in_progress:'Σε εξέλιξη'}</Btn>}
                    {m.status!=='done'&&<Btn variant="secondary" disabled={busy} onClick={()=>{ setDoneFor(m.id); setDoneCost(''); }}>{W?W.status.done:'Ολοκληρώθηκε'}</Btn>}
                    <Btn variant="secondary" disabled={busy} onClick={()=>openAssign(m)}>{W?((m.assignee_name||m.assignee_contact)?W.assign:W.assignTo):(m.assignee_name||m.assignee_contact)?'Ανάθεση':'Ανάθεση σε συνεργείο'}</Btn>
                    {m.assignee_contact&&normalizePhone(m.assignee_contact).length>=10&&<Btn variant="secondary" href={whatsappLink(msgDigits(m.assignee_contact),contractorText(m))} newTab>{W?W.whatsapp:'WhatsApp συνεργείου'}</Btn>}
                    {m.assignee_contact&&m.assignee_contact.includes('@')&&<Btn variant="secondary" href={`mailto:${m.assignee_contact}?subject=${encodeURIComponent('Εργασία: '+m.title)}&body=${encodeURIComponent(contractorText(m))}`}>{W?W.message:'Μήνυμα στο συνεργείο'}</Btn>}
                    <Btn variant="secondary" disabled={busy} onClick={()=>toDamage(m)}>{W?W.recordDamage:'Καταγραφή ως φθορά'}</Btn>
                    {/* Ιδιος λόγος με τη διαγραφή του ιστορικού επικοινωνίας: το κόκκινο
                        του `s.btnDng` δεν υπάρχει σε κανέναν από τους τρεις ρόλους του `Btn`. */}
                    <button style={s.btnDng} disabled={busy} onClick={()=>del(m)}>{W?W.del:'Διαγραφή'}</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Ιστορικό ακινήτου: αιτήματα από προηγούμενους ενοικιαστές ή χωρίς
            ενοικιαστή, που αλλιώς δεν θα φαίνονταν πουθενά. Μαζεμένο by default. */}
        {others.length>0&&(
          <div style={{ borderTop:'1px solid var(--border-subtle)', marginTop:20, paddingTop:14 }}>
            <button onClick={()=>setHistOpen(o=>!o)} className="acc-toggle acc-row">
              <svg aria-hidden="true" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ color:'var(--text-tertiary)', transform:histOpen?'rotate(90deg)':'none', transition:'transform 0.2s', flexShrink:0 }}><path d="M9 6l6 6-6 6"/></svg>
              <span style={{ fontSize: 'var(--fs-base)', fontWeight:600, color:'var(--text-secondary)' }}>{W?W.history:'Ιστορικό ακινήτου'}</span>
              <span style={{ marginLeft:'auto', fontSize:12, color:'var(--text-tertiary)', fontWeight:600 }}>{W?W.count(others.length):<>{others.length} {others.length===1?'αίτημα':'αιτήματα'}</>}</span>
            </button>
            {histOpen&&(
              <div style={{ marginTop:12, display:'flex', flexDirection:'column' as const, gap:6 }}>
                {[...others].sort((a,b)=>(b.created_at||'').localeCompare(a.created_at||'')).map(m=>(
                  <div key={m.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:10, background:'var(--bg-base)' }}>
                    <span style={{ fontSize:12, color:'var(--text-tertiary)', fontFamily:T.font.sans, fontVariantNumeric:'tabular-nums' as const, width:74, flexShrink:0 }}>{gdt(m.created_at)}</span>
                    <span style={{ flex:1, minWidth:0, fontSize: 'var(--fs-base)', color:'var(--text-primary)', fontFamily:T.font.sans, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' as const }}>{m.title}</span>
                    {m.assignee_name&&<span style={{ fontSize:12, color:'var(--text-tertiary)', fontFamily:T.font.sans, whiteSpace:'nowrap' as const }}>{m.assignee_name}</span>}
                    <span style={{ fontSize: 'var(--fs-xs)', fontWeight:600, color:m.status==='done'?'var(--text-tertiary)':'var(--text-secondary)', fontFamily:T.font.sans, whiteSpace:'nowrap' as const }}>{W?stLabel(m.status==='done'?'done':m.status==='in_progress'?'in_progress':'new'):m.status==='done'?'Ολοκληρώθηκε':m.status==='in_progress'?'Σε εξέλιξη':'Νέο'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
