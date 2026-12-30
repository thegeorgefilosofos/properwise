'use client';

import * as calendar from '@/lib/data/calendar';
import { roundHalfUp } from '@/lib/core/money';
import RentMarkModal from './RentMarkModal';
import { monthsSettled, receiptPart } from '@/lib/rent/receipt';
import { depositView } from '@/lib/portal/records';
import { RENT_WORDS } from './rentWords';
import { DepositReturnModal } from './TenantEnd';
import AmountInput from '@/app/dashboard/components/AmountInput';
import * as billing from '@/lib/data/billing';
import { firstFilled } from '@/lib/core/prefill';
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { MAX_SCAN_MB, scanContentPart } from './scanDoc'
import { qrDataUrl } from '@/lib/qr';
import { epcPayload, beneficiaryFor, requestIban } from '@/lib/rent/epcQr';
import { irisFor } from '@/lib/rent/iris';
import * as rentBank from '@/lib/data/rentBank';
import { rentRf } from '@/lib/rent/reference';
import { createClient } from '@/lib/supabase/client';
import * as properties from '@/lib/data/properties';
import * as tenantStore from '@/lib/data/tenants';
import * as rentStore from '@/lib/data/rent';
import * as portalStore from '@/lib/data/portal';
import { rentReminder, rentRequest, rentReceipt, rentStage, rentSubject, requestSubject } from '@/lib/tenant/rentMessage';
import { rowsForPeriods } from './rentInstalments';
import {
  s,
  fmt,
  fmtD,
  setRentDueOccurrencePaid,
} from './TabTenantHelpers';
import {
  RENT_INDEX, RENT_INDEX_LATEST, CPI_SOURCE_URL, rentIndexFor, rentAdjustmentPct,
  indexMonthLabel, indexPeriodLabel, cpiConfirmedLabel, cpiConfirmedDate,
} from '@/lib/market/cpi';
import { rentCapPct, computeRentAdjustment, COMMERCIAL_RENT_CAP_2026, COMMERCIAL_RENT_CAPS, commercialRentCapOn } from '@/lib/documents/rentAdjustment';
import { monthYearLabel, monthAcc } from '@/lib/core/months';
import {
  Toggle,
  NumberInput,
  TextInput,
  CustomSelect as SelectField,
  DatePicker,
} from './UIComponents';
import { T, InfoBanner, Badge, Btn, EmptyState, Modal, fe, fd, fdLong, fn, Spinner, ExportButton, ABSENT, ABSENT_DATE, TT, pressable, RuntimeImg } from '@/components/Theme';
import { navLabel } from '@/lib/nav/labels';
import { feSigned, fpSigned, fp, fpRate } from '@/lib/core/format';
import { useAppEn } from '@/lib/i18n/appEn';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΝΟΜΙΚΗ ΒΑΣΗ ΤΗΣ ΑΝΑΠΡΟΣΑΡΜΟΓΗΣ ΕΙΝΑΙ Ο ΟΡΟΣ ΤΟΥ ΜΙΣΘΩΤΗΡΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Η καρτέλα της αναπροσαρμογής έγραφε «Νομική βάση: Αρ. 288 ΑΚ» και «Συχνότητα:
// Μία φορά/έτος» και η ειδοποίηση προς μισθωτή επικαλούνταν το 288 ΑΚ
// (04/11/2026). Το 288 ΑΚ είναι η καλή πίστη: δεν δίνει δικαίωμα αύξησης και η
// συχνότητα είναι όρος της σύμβασης, όχι του νόμου. Από πάνω από τον όρο υπάρχει
// μόνο το όριο της υφιστάμενης επαγγελματικής μίσθωσης· γράφεται από εδώ.
//
// ΓΙΑΤΙ ΕΔΩ ΚΑΙ ΟΧΙ ΣΕ ΔΙΚΟ ΤΟΥΣ ΑΡΧΕΙΟ: το rentAdjustment.ts το φορτώνει το
// κέλυφος των δημόσιων σελίδων, κάθε byte του μετρά σε κάθε διαδρομή· και ένα νέο
// αρχείο που φορτώνει ο πελάτης γράφεται σε κάθε manifest στοιχείων πελάτη
// (server-weight +1.633 bytes, 05/11/2026). Η φράση χρειάζεται μόνο εδώ. Το ίδιο άρθρο γράφει και το
// adjustmentNoticeText, από το ίδιο COMMERCIAL_RENT_CAPS· η δοκιμή του rentAdjustment.test.ts κρατά τα δύο ίδια.
// ═══════════════════════════════════════════════════════════════════════════

/** Η περίοδος του ορίου για τον μήνα ισχύος «ΕΕΕΕ-ΜΜ»· χωρίς μήνα, του 2026. */
const capPeriod = (ym?: string) => (ym ? commercialRentCapOn(`${ym}-01`) : null) ?? COMMERCIAL_RENT_CAPS[0];

/**
 * «το όριο 3% του άρθρου 59 ν. 5255/2025 για το 2026»· με μήνα ισχύος του 2027,
 * «το όριο 3% του άρθρου 140 παρ. 1 ν. 5371/2026 για το 2027».
 */
export const commercialCapPhrase = (pct: number = COMMERCIAL_RENT_CAP_2026.pct, ym?: string) => {
  const c = capPeriod(ym);
  return `το όριο ${fpRate(pct)} του ${c.law} για το ${c.from.slice(0, 4)}`;
};

/**
 * «ΔΤΚ 3,80%: εφαρμόζεται το όριο 3% του άρθρου 59 ν. 5255/2025 για το 2026».
 * Η γραμμή που λέει στον παραλήπτη ΓΙΑΤΙ το νέο μίσθωμα δεν βγαίνει από το
 * ποσοστό του δείκτη ή του όρου. Χωρίς βέλος: το απαγορεύει ο guard-no-arrows.
 *
 * @param basis «ΔΤΚ», «75% ΔΤΚ» ή «Ποσοστό σύμβασης»
 * @param pct   το ποσοστό πριν από το όριο, όπως το δίνει ο δείκτης ή ο όρος
 * @param cap   το όριο, από το `rentCapPct`
 * @param ym    ο μήνας ισχύος, για τη διάταξη του έτους του
 */
export const capAppliedLine = (basis: string, pct: number, cap: number, ym?: string) =>
  `${basis} ${fp(pct)}: εφαρμόζεται ${commercialCapPhrase(cap, ym)}`;


// ΤΟ «ΑΝΤΙΓΡΑΦΗΚΕ» ΕΡΧΕΤΑΙ ΜΕΤΑ ΤΗΝ ΑΝΤΙΓΡΑΦΗ, ΟΧΙ ΠΡΙΝ. Το `writeText` είναι
// υπόσχεση: χωρίς αναμονή, το try δεν έπιανε ποτέ την άρνηση του φυλλομετρητή
// και η οθόνη έλεγε «Αντιγράφηκε» ενώ το πρόχειρο έμενε άδειο.
async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
import {
  Banknote,
} from 'lucide-react';
import { notify, notifyOk, notifyError } from '@/components/Toast';
import { saved } from '@/components/dbWrite';
import { confirmDialog } from '@/components/ConfirmDialog';
import { downloadTableXlsx, csvDate } from './exportCsv';
import { brandName, useReportBranding } from '@/lib/reportBranding';
import { reportHead, reportHeader, reportSection, reportRow, reportDisclaimer, openReport, rEur, rSigned, rPct, rEsc, rDate } from './reportPdf';
import { whatsappLink, viberLink } from '@/lib/clients/messages';
import { classifyDocType, DOC_TYPE_LABELS, type ScannedDoc } from '@/lib/billing/documents';
import { hasFeature } from '@/lib/billing/entitlements';
import type { PlanId } from '@/lib/billing/plans';
import {
  daysUntil, isoYear, isoMonth, localDay, athensMonth,
} from '@/lib/core/time';
import { MONTHS_NOM, MONTHS_SHORT, monthNom, monthGen } from '@/lib/core/months';
import { INK, INK_MUTED, RULE } from '@/lib/print/ink';
import { AadeLinks } from '@/components/AadeLink';
import { hy } from '@/components/Hyphen';
import { failed } from '@/lib/core/dbError';
// Το Αρχείο έχει ένα σπίτι: lib/data/documents.
import * as documents from '@/lib/data/documents';
import {
  monthsPerInstalment,
  periodLabel,
  type InstalmentPeriod,
} from '@/lib/rent/frequency';
// Τα σχήματα, οι κανόνες και οι κοινοί βοηθοί της καρτέλας.
import {
  PAY_METHODS,
  todayISO,
  tenantBaseRent,
  tenantServicesCharge,
  tenantServiceLines,
  r2,
  expectedPeriods,
  payStatus,
  numify,
  msgDigits,
  compsVarianceWarning,
  type Tenant,
  type RentPayment,
  type TenantDamage,
  type RentComp,
  type PayMethod,
} from './TabTenantTypes';
import { days } from '@/lib/core/greek';
import { missingInstalments } from '@/lib/ui/countWords';
import { STATUS_LABEL, statusPill, type StatusKind } from '@/lib/core/status';
import {
  SectionTitle,
  KpiCard,
  StatusBadge,
  DataRow,
  AlertBar,
} from './TabTenantParts';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΟΙΚΙΑΣΤΗΣ: ΟΙ ΟΘΟΝΕΣ ΤΩΝ ΧΡΗΜΑΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Δόσεις, εγγύηση, αναπροσαρμογή ενοικίου, ανανέωση. Ό,τι έχει ποσό και
// ημερομηνία πληρωμής. Ζούσαν μαζί με τις οθόνες της κατάστασης του ακινήτου
// σε ένα αρχείο τριών χιλιάδων γραμμών, όπου καμία αλλαγή δεν ήταν τοπική.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Design tokens, shared source of truth (components/Theme) ────────────────
const labelStyle = { ...TT.label, marginBottom: 8 };
/** «Νοέμβριο 2026», για «από τον …». */
const monthAccYear = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${monthAcc(m - 1)} ${y}`; };
/** «Σεπτεμβρίου 2026», για «του …». */
const indexMonthGenYear = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${monthGen(m - 1)} ${y}`; };

// ─── HTML escaping for values interpolated into document.write() templates ────

export function RentAdjustView({ tenant, userId, initialYm }:{ tenant:Tenant; userId:string; /** Μήνας ισχύος στην πρώτη απόδοση· για τις δοκιμές. */ initialYm?:string }) {
  const branding = useReportBranding(userId);
  const fmtE = fe;
  // Τα αγγλικά του υπολογιστή, ή `null` στα ελληνικά. Η ειδοποίηση προς τον
  // μισθωτή (genLetter) μένει ελληνική: είναι έγγραφο που κρατά εκείνος.
  const E=useAppEn('tenants');
  const A=E?.adjust;
  const fmtDate=(d:string|null)=>A&&E?(d?E.longDate(d):E.noDate):d?new Date(d+'T00:00:00').toLocaleDateString('el-GR',{day:'2-digit',month:'long',year:'numeric'}):ABSENT_DATE;
  const srcLabel=()=>A?A.source(cpiConfirmedDate()):cpiConfirmedLabel();
  const idxLabel=(m:string)=>A?A.monthYear(m):indexMonthLabel(m);
  const capPhraseL=(pct:number,m:string)=>{ const c=capPeriod(m); return A?A.capPhrase(fpRate(pct),c.law,c.from.slice(0,4)):commercialCapPhrase(pct,m); };
  const rent=tenant.monthly_rent||0;
  const daysExp=tenant.lease_end?(daysUntil(tenant.lease_end) ?? 0):null;
  // ═══ ΙΔΙΟΣ ΔΕΙΚΤΗΣ ΜΕ ΤΟ ΠΑΡΑΘΥΡΟ ΤΗΣ ΑΝΑΠΡΟΣΑΡΜΟΓΗΣ (03/11/2026) ═══════
  // Η καρτέλα υπολόγιζε με τη ΜΕΣΗ ΕΤΗΣΙΑ μεταβολή ενός έτους (cpiFor), ενώ το
  // παράθυρο της ειδοποίησης και ο δημόσιος υπολογιστής με τη δωδεκάμηνη
  // μεταβολή του μήνα ισχύος (rentIndexFor), όπως τη δημοσιεύει η ΕΛΣΤΑΤ για τα
  // μισθώματα. Ίδιο ενοίκιο, δύο ποσά σε δύο οθόνες. Τώρα διαλέγεις μήνα ισχύος
  // και ο δείκτης βγαίνει από την ίδια συνάρτηση με το παράθυρο.
  const thisYm=athensMonth();
  const [ym,setYm]=useState(initialYm??thisYm);
  const [share75,setShare75]=useState(false);
  const idx=rentIndexFor(ym);
  const [useCustom,setUseCustom]=useState(rentIndexFor(initialYm??thisYm)===null);
  const [customPct,setCustomPct]=useState('');
  const official=idx?rentAdjustmentPct(idx.pct,share75):null;   // null = δεν το ξέρουμε
  const custom=parseFloat(customPct);
  const hasCustom=useCustom&&Number.isFinite(custom);
  const pct=hasCustom?custom:(official??0);
  // Χωρίς επίσημο δείκτη ΚΑΙ χωρίς δικό του ποσοστό, δεν υπάρχει αναπροσαρμογή
  // να δείξουμε — και σίγουρα δεν υπάρχει έγγραφο να εκτυπωθεί.
  const hasPct=hasCustom||official!==null;
  // ═══ Η ΝΟΜΙΚΗ ΒΑΣΗ ΕΙΝΑΙ Ο ΟΡΟΣ ΤΟΥ ΜΙΣΘΩΤΗΡΙΟΥ (04/11/2026) ═════════════
  // Η καρτέλα και η ειδοποίηση έγραφαν «Νομική βάση: Αρ. 288 ΑΚ» και «μία φορά
  // τον χρόνο». Το 288 ΑΚ είναι η καλή πίστη: δεν δίνει δικαίωμα αύξησης και
  // καμία διάταξη δεν ορίζει συχνότητα. Η αύξηση γίνεται όπως και όποτε τη λέει
  // το μισθωτήριο· από πάνω μόνο το όριο της υφιστάμενης επαγγελματικής μίσθωσης,
  // που δείχνεται όταν ισχύει ή όταν το είδος της μίσθωσης δεν είναι γνωστό.
  const capIfCommercial=rentCapPct({ leaseCategory:'commercial', leaseStart:tenant.lease_start, effectiveDate:`${ym}-01` });
  const capNoteL=capIfCommercial===null||tenant.lease_category==='residential'||!A ? ''
    : A.capNote(tenant.lease_category==='commercial', capPhraseL(capIfCommercial,ym));
  const capNote=capIfCommercial===null||tenant.lease_category==='residential' ? ''
    : tenant.lease_category==='commercial' ? ` Στην υφιστάμενη επαγγελματική μίσθωση ισχύει επιπλέον ${commercialCapPhrase(capIfCommercial, ym)}.`
    : ` Για υφιστάμενη επαγγελματική μίσθωση ισχύει επιπλέον ${commercialCapPhrase(capIfCommercial, ym)}.`;
  // ═══ ΤΟ ΟΡΙΟ ΕΦΑΡΜΟΖΕΤΑΙ ΚΑΙ ΕΔΩ, ΜΕ ΤΙΣ ΙΔΙΕΣ ΣΥΝΑΡΤΗΣΕΙΣ (04/11/2026) ═══
  // Η καρτέλα υπολόγιζε `rent*(1+pct/100)` χωρίς όριο: επαγγελματική των
  // 1.500€ με ΔΤΚ 3,80% έβγαζε 1.557,00€ σε υπογεγραμμένη ειδοποίηση, ενώ ο
  // νόμος επιτρέπει 1.545,00€. Το παράθυρο της αναπροσαρμογής έκοβε σωστά. Τώρα
  // και οι δύο οθόνες καλούν `rentCapPct` και `computeRentAdjustment`.
  // ΑΓΝΩΣΤΟ ΕΙΔΟΣ ΜΙΣΘΩΣΗΣ: δεν κόβουμε σιωπηλά, ούτε αφήνουμε να τυπωθεί ποσό
  // που ίσως παραβιάζει το όριο. Η οθόνη δείχνει και τα δύο ποσά και το έγγραφο
  // περιμένει το είδος, μόνο όταν το όριο θα άλλαζε το ποσό.
  const calc=(cap:number|null)=>computeRentAdjustment({ currentRent:rent, method:hasCustom?'percent':'cpi', percent:pct, cpiPct:pct, capPct:cap });
  const res=calc(rentCapPct({ leaseCategory:tenant.lease_category, leaseStart:tenant.lease_start, effectiveDate:`${ym}-01` }));
  const unknownType=tenant.lease_category!=='commercial'&&tenant.lease_category!=='residential';
  const ifCommercial=unknownType&&capIfCommercial!==null ? calc(capIfCommercial) : null;
  const needsType=!!ifCommercial?.capped;
  const newRent=res.newRent;
  const diff=res.increase;
  const basisWord=hasCustom?'Ποσοστό σύμβασης':share75?'75% ΔΤΚ':'ΔΤΚ';
  const capLine=res.capped ? capAppliedLine(basisWord, pct, res.pctApplied, ym) : '';
  const basisL=A?A.basis[hasCustom?'custom':share75?'cpi75':'cpi']:basisWord;
  const capLineOf=(applied:number)=>A?A.capLine(basisL, fp(pct), capPhraseL(applied,ym)):capAppliedLine(basisWord, pct, applied, ym);
  const capLineL=res.capped ? capLineOf(res.pctApplied) : '';
  const isExpired=daysExp!==null&&daysExp<0;
  const isExpiring=daysExp!==null&&daysExp>=0&&daysExp<=60;
  // Μήνες ισχύος: όσοι έχουν δημοσιευμένο δείκτη, συν ο τρέχων και οι δύο
  // επόμενοι (που παίρνουν τον τελευταίο δημοσιευμένο, όπως στο παράθυρο).
  const months=useMemo(()=>{
    const ms=new Set(Object.keys(RENT_INDEX));
    const [y,m]=thisYm.split('-').map(Number);
    for(let k=0;k<3;k++){ const d=new Date(Date.UTC(y,m-1+k,1)); ms.add(d.toISOString().slice(0,7)); }
    return [...ms].sort().reverse();
  },[thisYm]);

  // 42 ήταν off-scale: κάθε άλλο πεδίο του app (UIComponents.FIELD_HEIGHT, settingsField)
  // είναι 40, οπότε αυτό το select καθόταν 2px ψηλότερα από τα διπλανά του.
  const selectStyle:React.CSSProperties={width:'100%',height:T.h.lg,background:'var(--bg-elevated)',border:'1px solid var(--border-control)',borderRadius:T.radius.inner,padding:'0 14px',color:'var(--text-primary)',fontSize:14,letterSpacing:0,fontFamily:T.font.sans,outline:'none',cursor:'pointer'};

  const genLetter=()=>{
    if(!hasPct||needsType) return;   // δεν παράγεται έγγραφο χωρίς ποσοστό με προέλευση ή με ποσό που ίσως παραβιάζει το όριο
    const today_str=rDate();
    const afmInline=tenant.afm?` · ΑΦΜ ${tenant.afm}`:'';
    const brandTag=branding?.companyName?` · ${brandName(branding)}`:' · PROPERWISE';
    // ΤΟ ΚΡΙΣΙΜΟ: το έγγραφο λέει ΤΙ ΕΙΝΑΙ το ποσοστό. Επίσημος δείκτης με
    // ημερομηνία επιβεβαίωσης, ή ποσοστό που όρισε ο εκμισθωτής. Ποτέ το δεύτερο
    // ντυμένο ως το πρώτο — ο παραλήπτης είναι άλλος άνθρωπος και το κρατά.
    const basisLine=hasCustom
      ? `Σας γνωστοποιούμε ότι το μηνιαίο μίσθωμα αναπροσαρμόζεται με ποσοστό <strong>${rPct(pct)}</strong>, όπως προβλέπεται στη σύμβαση μίσθωσης, ως εξής:`
      : `Σας γνωστοποιούμε ότι, βάσει ${share75?'του 75% ':''}της ${idx?'':'δωδεκάμηνης '}μεταβολής του Δείκτη Τιμών Καταναλωτή (ΔΤΚ)${idx?` για το δωδεκάμηνο ${rEsc(indexPeriodLabel(idx.ym))}`:''} (${rEsc(cpiConfirmedLabel())}), το μηνιαίο μίσθωμα αναπροσαρμόζεται από τον ${rEsc(monthAccYear(ym))} ως εξής:`;
    const html=reportHead('Ειδοποίηση αναπροσαρμογής μισθώματος')
      + `<body><div class="page">`
      + reportHeader(branding, 'Αναπροσαρμογή μισθώματος', { rightLabel:'Ημερομηνία', rightValue:today_str, rightNote:hasCustom?'Συμβατικό ποσοστό':`ΔΤΚ ${idx?indexMonthLabel(idx.ym):''}` })
      + `<h1>Ειδοποίηση αναπροσαρμογής μισθώματος</h1>`
      + `<div class="sub">${hasCustom?'Βάσει του ποσοστού αναπροσαρμογής της σύμβασης':`Βάσει Δείκτη Τιμών Καταναλωτή (ΔΤΚ) ${rEsc(idx?indexMonthLabel(idx.ym):'')}`}${rEsc(brandTag)}</div>`
      + `<div class="note"><strong>Ημερομηνία:</strong> ${rEsc(today_str)}</div>`
      + `<div class="note">Προς: <strong>${rEsc(tenant.full_name)}</strong>${rEsc(afmInline)}</div>`
      + `<div class="note">${basisLine}</div>`
      + reportSection('Αναπροσαρμογή μισθώματος')
      + `<table><tbody>`
        + reportRow('Τρέχον μηνιαίο μίσθωμα', rEur(rent))
        + reportRow(hasCustom?'Ποσοστό αναπροσαρμογής (σύμβαση)':`ΔΤΚ ${idx?indexMonthLabel(idx.ym):''}${share75?' (75%)':''}`, rPct(pct))
        + (res.capped?reportRow('Εφαρμοζόμενο ποσοστό (νόμιμο όριο)', rPct(res.pctApplied)):'')
        + reportRow('Αύξηση μισθώματος', rSigned(diff))
        + reportRow('Νέο μηνιαίο μίσθωμα', rEur(newRent), 'result')
      + `</tbody></table>`
      + (res.capped?`<div class="note"><strong>${rEsc(capLine)}.</strong> Το νέο μίσθωμα διαμορφώνεται σε ${rEur(newRent)} αντί για ${rEur(res.uncappedRent)}.</div>`:'')
      + `<div class="note">Η αναπροσαρμογή ισχύει από την επόμενη μισθωτική περίοδο μετά την κοινοποίηση της παρούσας ειδοποίησης.</div>`
      + (hasCustom?'':`<div class="note">Πηγή ποσοστού: ${rEsc(cpiConfirmedLabel())}.</div>`)
      + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:60px;margin-top:64px">`
        + `<div style="border-top:1px solid ${RULE};padding-top:10px;font-size:11px;color:${INK_MUTED}"><div style="font-weight:600;margin-bottom:4px;color:${INK}">Ο εκμισθωτής</div><div style="height:40px"></div><div>Υπογραφή / Σφραγίδα</div></div>`
        + `<div style="border-top:1px solid ${RULE};padding-top:10px;font-size:11px;color:${INK_MUTED}"><div style="font-weight:600;margin-bottom:4px;color:${INK}">Ο μισθωτής</div><div style="margin-bottom:2px;color:${INK}">${rEsc(tenant.full_name)}</div>${tenant.afm?`<div>ΑΦΜ: ${rEsc(tenant.afm)}</div>`:''}</div>`
      + `</div>`
      + reportDisclaimer(hasCustom
        ? `Το ποσοστό αναπροσαρμογής δηλώθηκε από τον εκμισθωτή και δεν αποτελεί επίσημο στατιστικό στοιχείο.${capNote} Το παρόν έχει ενημερωτικό χαρακτήρα· για νομικές υποθέσεις συμβουλευτείτε δικηγόρο.`
        : `Η αναπροσαρμογή βασίζεται στον όρο αναπροσαρμογής του μισθωτηρίου και στη δωδεκάμηνη μεταβολή του ΔΤΚ (${cpiConfirmedLabel()}).${capNote} Επιβεβαιώστε την τιμή στην πηγή πριν την κοινοποίηση. Το παρόν έχει ενημερωτικό χαρακτήρα· για νομικές υποθέσεις συμβουλευτείτε δικηγόρο.`, branding)
      + `</div></body></html>`;
    openReport(html);
  };

  return (
    <div>
      {/* Εξήγηση ΔΤΚ */}
      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)', marginBottom:16 }}>
        <SectionTitle>{A?A.whatTitle:'Τι είναι ο Δείκτης Τιμών Καταναλωτή (ΔΤΚ)'}</SectionTitle>
        <p style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', lineHeight:1.8, fontFamily:T.font.sans, marginBottom:14 }}>
          {A?<>{A.what[0]}<strong style={{ color:'var(--text-primary)' }}>{A.what[1]}</strong>{A.what[2]}{capNoteL}</>:<>Ο <strong style={{ color:'var(--text-primary)' }}>Δείκτης Τιμών Καταναλωτή (ΔΤΚ)</strong> είναι ο επίσημος δείκτης που χρησιμοποιεί η ΕΛΣΤΑΤ για να μετρήσει τη μεταβολή του κόστους ζωής σε ετήσια βάση. Το μίσθωμα αναπροσαρμόζεται όπως και όποτε ορίζει ο όρος αναπροσαρμογής του μισθωτηρίου, που λέει το ποσοστό ή τον δείκτη και τη συχνότητα.{capNote}</>}
        </p>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap:10 }}>
          {(A?A.facts.map(([label,value],i)=>({label,value:i===2?idxLabel(RENT_INDEX_LATEST):value})):[{label:'Νομική βάση',value:'Όρος μισθωτηρίου'},{label:'Συχνότητα',value:'Όπως ορίζει το μισθωτήριο'},{label:'Τελευταίος δείκτης',value:indexMonthLabel(RENT_INDEX_LATEST)}]).map((item,i)=>(
            <div key={i} style={{ background:'var(--bg-elevated)', borderRadius:T.radius.inner, padding:'12px 14px' }}>
              <div style={{ fontSize:14, fontWeight:700, color:'var(--accent)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', marginBottom:4 }}>{item.value}</div>
              <div style={{ fontWeight: 600, fontSize: 'var(--fs-base)', lineHeight: 1.3, color:'var(--text-secondary)', fontFamily:T.font.sans }}>{item.label}</div>
            </div>
          ))}
        </div>
        {/* Η προέλευση του νούμερου, στην οθόνη — το ίδιο κείμενο μπαίνει και στο έγγραφο */}
        <div style={{ marginTop:12, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
          {srcLabel()}. <a href={CPI_SOURCE_URL} target="_blank" rel="noopener noreferrer" style={{ color:'var(--accent)' }}>{A?A.check:'Έλεγχος στην πηγή'}</a>
        </div>
      </div>

      {(isExpired||isExpiring)&&(
        <AlertBar
          text={A?(isExpired?A.expired(fmtDate(tenant.lease_end)):A.expiring(daysExp??0,fmtDate(tenant.lease_end))):isExpired?`Το μισθωτήριο έληξε στις ${fmtDate(tenant.lease_end)}. Ανανέωσέ το πριν από οποιαδήποτε αναπροσαρμογή.`:`Το μισθωτήριο λήγει ${daysExp===0?'σήμερα':daysExp===1?'αύριο':`σε ${daysExp} ημέρες`} (${fmtDate(tenant.lease_end)}).`}
          level={isExpired?'critical':'warning'}
        />
      )}

      {/* ΜΕΤΡΗΘΗΚΕ ΜΕΣΑ ΣΤΟ ΝΤΟΣΙΕ (SideSheet xl), όχι στο .app-content: ωφέλιμο
          πλάτος 381 στα 430, 719 στα 768, 785 στα 834, 931 από τα 1024 επάνω.
          Με κατώφλι 200 οι δύο στήλες άνοιγαν ήδη στα 416 ωφέλιμα, οπότε στα 768
          κάθε πάνελ έπαιρνε 351,5 · ΛΙΓΟΤΕΡΟ από τα 381 του τηλεφώνου των 430.
          Μαζί του στένευε το πεδίο έτους σε 301,5 από 331 του τηλεφώνου · η
          λωρίδα «Ιστορικό ΔΤΚ» έπεφτε σε 2 πλακίδια ανά σειρά από 3, δηλαδή 6
          σειρές για 11 έτη αντί για 4. Με 380 το σπάσιμο πάει στα 776 ωφέλιμα:
          στα 768 μία στήλη 719 με 6 πλακίδια ανά σειρά, στα 834 μένουν οι δύο
          στήλες των 384,5 · στα 1024 οι δύο των 457,5. Το τηλέφωνο δεν αλλάζει
          καθόλου: στα 320, 390, 430 μετρήθηκε ταυτόσημο με πριν. */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap:16 }}>
        <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
          <SectionTitle>{A?A.calc:'Υπολογιστής αναπροσαρμογής'}</SectionTitle>

          <div style={{ background:'var(--bg-elevated)', borderRadius:T.radius.inner, padding:'16px 18px', marginBottom:T.sp.lg }}>
            <div style={{ fontWeight: 600, fontSize: 'var(--fs-base)', lineHeight: 1.3, color:'var(--text-secondary)', fontFamily:T.font.sans, marginBottom:6 }}>{A?A.current:'Τρέχον μηνιαίο μίσθωμα'}</div>
            <div style={{ fontSize:28, fontWeight:700, color:'var(--text-primary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', lineHeight:1 }}>{fmtE(rent)}</div>
            {tenant.lease_end&&<div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, marginTop:4 }}>{A?A.ends(fmtDate(tenant.lease_end)):<>Λήξη: {fmtDate(tenant.lease_end)}</>}</div>}
          </div>

          <div style={{ marginBottom:16 }}>
            <div style={{ ...labelStyle, marginBottom:8 }}>{A?A.month:'Μήνας ισχύος'}</div>
            <SelectField ariaLabel={A?A.month:'Μήνας ισχύος'} value={ym} onChange={v=>{ setYm(v); setUseCustom(rentIndexFor(v)===null); }}
              options={months.map(m=>{ const i=rentIndexFor(m); if(A) return { value:m, label:A.monthOpt(A.monthYear(m), i===null?null:`${A.monthYear(i.ym)}: ${i.pct>=0?'+':''}${fpSigned(i.pct)}`) }; return { value:m, label:`${monthYearLabel(m)}${i===null?', χωρίς δείκτη':`, ΔΤΚ ${indexMonthLabel(i.ym)}: ${i.pct>=0?'+':''}${fpSigned(i.pct)}`}` }; })}/>
          </div>

          {/* Έτος χωρίς δείκτη: το λέμε, δεν το μπαλώνουμε */}
          {official===null&&(
            /* ΠΕΝΤΕ ΓΡΑΜΜΕΣ ΜΕ ΡΙΓΜΕΝΗ ΔΕΞΙΑ ΑΚΡΗ. Το κουτί κρατά 305 ωφέλιμα
               στα 430 της οθόνης — πάνελ 381 μείον 48 γέμισμα μείον 30 πλαίσιο —
               και 377 στα 1024. Τα 232 γράμματα στα 12 δίνουν πέντε γραμμές που
               τελείωναν σε τυχαίο σημείο, δίπλα σε κουτί με ίσιο περίγραμμα.
               Τώρα κλείνουν και δεξιά· τα μαλακά ενωτικά του hy() κρατούν τα
               κενά στο φυσικό τους μέγεθος αντί να τα τεντώσει η στοίχιση. */
            <div className="po-just" style={{ background:'var(--warning-dim)', border:'1px solid color-mix(in srgb, var(--warning) 26%, transparent)', borderLeft:'3px solid var(--warning)', borderRadius:T.radius.inner, padding:'11px 14px', marginBottom:16, fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
              {A?A.noIndex(A.monthYear(ym),A.monthYear(RENT_INDEX_LATEST)):hy(<>Για ισχύ τον {monthAccYear(ym)} δεν έχουμε δημοσιευμένο δείκτη. Ο τελευταίος που έχουμε είναι του {indexMonthGenYear(RENT_INDEX_LATEST)}. Δώσε το ποσοστό που προβλέπει η σύμβασή σου. Θα γραφτεί στο έγγραφο ως ποσοστό που όρισες εσύ, όχι ως στοιχείο της ΕΛΣΤΑΤ.</>)}
            </div>
          )}

          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16, padding:'12px 14px', background:'var(--bg-elevated)', borderRadius:T.radius.inner }}>
            <Toggle on={useCustom} onChange={setUseCustom} label={A?A.custom:'Ποσοστό της σύμβασης'}/>
          </div>
          {!useCustom&&idx&&(
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16, padding:'12px 14px', background:'var(--bg-elevated)', borderRadius:T.radius.inner }}>
              <Toggle on={share75} onChange={setShare75} label={A?A.share75:'75% της μεταβολής (επαγγελματική μίσθωση)'}/>
            </div>
          )}
          {useCustom&&(
            <div style={{ marginBottom:16 }}>
              <div style={{ ...labelStyle, marginBottom:8 }}>{A?A.pct:'Ποσοστό αναπροσαρμογής (%)'}</div>
              {/* ΤΟ ΠΕΔΙΟ ΔΕΧΟΤΑΝ ΑΡΝΗΤΙΚΟ ΠΟΣΟΣΤΟ. Το ποσοστό είναι αυτό που
                  γράφει η σύμβαση και σύμβαση δεν ορίζει αρνητική
                  αναπροσαρμογή· ένα «-3» θα κατέβαζε σιωπηλά το ενοίκιο σε κάθε
                  υπολογισμό. Και η υπόδειξη έγραφε «3.5» με αγγλική υποδιαστολή,
                  μέσα σε εφαρμογή που γράφει παντού ελληνικό κόμμα. Το κενό
                  πεδίο μένει κενό και η υπόδειξη πάει από κάτω, με λέξεις. */}
              <AmountInput kind="rate" aria-label={A?A.pctAria:'Ποσοστό αναπροσαρμογής'} value={customPct} onValue={setCustomPct} placeholder=""
                style={{ ...selectStyle, border:'1px solid var(--border-default)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontSize:14 }}/>
              <div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, marginTop: 4 }}>{A?A.pctHint:'Όπως το γράφει η σύμβαση, για παράδειγμα τρία και μισό.'}</div>
            </div>
          )}

          {/* Ιστορικό ΔΤΚ */}
          <div title={A?A.historyTitle:'ΔΤΚ: Δείκτης Τιμών Καταναλωτή, βάση αναπροσαρμογής ενοικίου'} style={{ ...labelStyle, marginBottom:10 }}>{A?A.history:'Ιστορικό ΔΤΚ'}</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 105px), 1fr))', gap: 4 }}>
            {Object.entries(RENT_INDEX).sort(([a],[b])=>b.localeCompare(a)).map(([m,rate])=>{
              const active=!!idx&&idx.ym===m;
              return (
                <div key={m} {...pressable(()=>{setYm(m);setUseCustom(false);})}
                  style={{ background:active?'var(--accent-dim)':'var(--bg-elevated)', border:`1px solid ${active?'var(--accent)':'var(--border-subtle)'}`, borderRadius:T.radius.badge, padding:'7px 4px', textAlign:'center' as const, cursor:'pointer', transition: 'background-color 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s, transform 0.15s, opacity 0.15s' }}>
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight:700, color:active?'var(--accent)':'var(--text-secondary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{rate>=0?'+':''}{fpSigned(rate)}</div>
                  <div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, marginTop:2 }}>{A?A.monthYear(m):monthYearLabel(m)}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          {rent>0&&hasPct&&(
            <>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap:10, marginBottom:14 }}>
                <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:'18px 16px' }}>
                  <div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-secondary)', fontFamily:T.font.sans, marginBottom:6 }}>{A?A.currentShort:'Τρέχον μίσθωμα'}</div>
                  <div style={{ fontSize:18, fontWeight:700, color:'var(--text-primary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fmtE(rent)}</div>
                </div>
                <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:'18px 16px' }}>
                  <div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-secondary)', fontFamily:T.font.sans, marginBottom:6 }}>{A?A.newRent:'Νέο μίσθωμα'}</div>
                  <div style={{ fontSize:18, fontWeight:700, color:'var(--accent)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fmtE(newRent)}</div>
                </div>
              </div>

              <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:T.sp.lg, marginBottom:14 }}>
                {[{label:A?A.rowPct(hasCustom,idx?A.monthYear(idx.ym):'',share75):hasCustom?'Ποσοστό σύμβασης':`ΔΤΚ ${idx?indexMonthLabel(idx.ym):''}${share75?' (75%)':''}`,value:`${pct>=0?'+':''}${fpSigned(pct)}`},
                  ...(res.capped?[{label:A?A.applied:'Εφαρμόζεται (νόμιμο όριο)',value:`+${fpSigned(res.pctApplied)}`}]:[]),
                  {label:A?A.perMonth:'Μεταβολή ανά μήνα',value:`${diff>=0?'+':''}${feSigned(diff)}`},
                  {label:A?A.perYear:'Μεταβολή ανά έτος',value:`${diff>=0?'+':''}${feSigned(diff*12)}`}
                ].map((row,i)=>(
                  <DataRow key={i} label={row.label} value={<span style={{ color:'var(--text-primary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700 }}>{row.value}</span>}/>
                ))}
                <div style={{ marginTop:10, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
                  {hasCustom?(A?A.customNote:'Ποσοστό που όρισες εσύ βάσει της σύμβασης. Το έγγραφο θα το αναφέρει ως τέτοιο.'):srcLabel()}
                </div>
                {res.capped&&(
                  <div className="po-just" style={{ marginTop:10, fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
                    {A?A.capped(capLineL,fe(newRent),fe(res.uncappedRent)):hy(<>{`${capLine}. Το νέο μίσθωμα είναι ${fe(newRent)} αντί για ${fe(res.uncappedRent)}. Το ίδιο γράφει και η ειδοποίηση.`}</>)}
                  </div>
                )}
              </div>

              {needsType&&ifCommercial&&(
                <div className="po-just" style={{ background:'var(--warning-dim)', border:'1px solid color-mix(in srgb, var(--warning) 26%, transparent)', borderLeft:'3px solid var(--warning)', borderRadius:T.radius.inner, padding:'11px 14px', marginBottom:14, fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
                  {A?A.needsType(fe(newRent),capLineOf(ifCommercial.pctApplied),fe(ifCommercial.newRent)):hy(<>{`Δεν έχει οριστεί αν η μίσθωση είναι κατοικίας ή επαγγελματική. Για κατοικία το νέο μίσθωμα είναι ${fe(newRent)}. Αν είναι υφιστάμενη επαγγελματική, ${capAppliedLine(basisWord, pct, ifCommercial.pctApplied, ym)} και το νέο μίσθωμα είναι ${fe(ifCommercial.newRent)}. Όρισε τον τύπο μίσθωσης στα στοιχεία του ενοικιαστή για να εκτυπωθεί η ειδοποίηση.`}</>)}
                </div>
              )}
              {/* Το περιτύλιγμα κρατά ΜΟΝΟ την απόσταση από τα επόμενα: το Btn δεν δέχεται style. */}
              <div style={{ marginBottom:12 }}>
                {needsType
                  ? <Btn variant="secondary" field disabled title={A?A.setTypeFirst:'Όρισε πρώτα τον τύπο μίσθωσης'}>{A?A.print:'Εκτύπωση ειδοποίησης αναπροσαρμογής'}</Btn>
                  : <Btn variant="primary" field onClick={genLetter}>{A?A.print:'Εκτύπωση ειδοποίησης αναπροσαρμογής'}</Btn>}
              </div>
            </>
          )}
          {/* Χωρίς ποσοστό δεν βγαίνει έγγραφο: το κουμπί απενεργοποιείται και λέει γιατί */}
          {rent>0&&!hasPct&&(
            <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:T.sp.lg, marginBottom:14 }}>
              {/* Δευτερεύον, όχι κύριο: η ανενεργή όψη είναι διάφανη με περίγραμμα — το ίδιο που δίνει το secondary. */}
              <Btn variant="secondary" field disabled title={A?A.pctFirst:'Δώσε πρώτα το ποσοστό αναπροσαρμογής'}>{A?A.print:'Εκτύπωση ειδοποίησης αναπροσαρμογής'}</Btn>
              {/* ΤΕΣΣΕΡΙΣ ΓΡΑΜΜΕΣ ΠΟΥ ΕΞΗΓΟΥΝ ΓΙΑΤΙ ΤΟ ΚΟΥΜΠΙ ΑΠΟ ΠΑΝΩ ΔΕΝ ΠΑΤΙΕΤΑΙ.
                  Το κουτί μετρήθηκε 347 ωφέλιμα στα 430 της οθόνης και 423 στα 1024
                  (στήλη 457,5 μείον 32 γέμισμα μείον 2 περίγραμμα): 190 γράμματα
                  στα 12 πιάνουν τρεις με τέσσερις γραμμές. Στοίχιση πέρα πέρα με
                  τα ενωτικά του hy(), ώστε το κείμενο να κάθεται στο ίδιο ορθογώνιο
                  με το πλαίσιο που το κρατά. */}
              <div className="po-just" style={{ marginTop:10, fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
                {A?A.noOrigin:hy(<>Η ειδοποίηση φεύγει σε άλλον άνθρωπο και μένει στα χαρτιά του. Δεν την εκτυπώνουμε με νούμερο που δεν έχει προέλευση. Συμπλήρωσε το ποσοστό της σύμβασης ή επίλεξε μήνα ισχύος με δημοσιευμένο δείκτη.</>)}
              </div>
            </div>
          )}

          <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:T.sp.lg }}>
            <SectionTitle>{A?A.links:'Υποχρεώσεις και σύνδεσμοι'}</SectionTitle>
            {/* ΤΕΣΣΕΡΑ ΛΑΘΗ ΣΕ ΤΡΕΙΣ ΓΡΑΜΜΕΣ ΚΑΙ ΤΑ ΤΕΣΣΕΡΑ ΟΡΑΤΑ ΣΤΗΝ ΟΘΟΝΗ:
             *
             * 1. «ΑΑΑΔΕ» με τρία άλφα. Δύο φορές.
             * 2. «Έως 30 Ιουνίου κάθε έτους» για το Ε2 — ΛΑΘΟΣ και τρίτη
             * ημερομηνία δίπλα στις δύο του `greekTaxCalendar.ts` (15
             * Απριλίου αυτόματη οριστικοποίηση, 15 Ιουλίου καταληκτική).
             * Καρφωμένη προθεσμία δίπλα σε σύνδεσμο είναι ακριβώς το
             * αντίγραφο που το ημερολόγιο γράφτηκε για να εξαλείψει.
             * 3. Ο σύνδεσμος του Ε2 έδειχνε σε σελίδα ΜΙΣΘΩΤΗΡΙΩΝ.
             * 4. Δύο διαφορετικά πράγματα («Καταχώρηση Μισθωτηρίου» και
             * «Πρότυπο Σύμβασης») μοιράζονταν την ίδια διεύθυνση — άρα το
             * ένα από τα δύο ήταν σίγουρα λάθος.
             *
             * Οι προορισμοί έρχονται πλέον από το `lib/tax/aade.ts`, όπου
             * ζουν μία φορά και μαζί τους η ΔΙΑΔΡΟΜΗ ΣΕ ΛΕΞΕΙΣ — που είναι
             * το πραγματικά χρήσιμο: η ΑΑΔΕ αλλάζει διευθύνσεις, τα ονόματα
             * των υπηρεσιών της όχι. Το «Πρότυπο Σύμβασης» έφυγε: η
             * εφαρμογή παράγει ήδη μισθωτήριο, δεν στέλνει τον χρήστη αλλού
             * για να κατεβάσει άλλο. */}
            <AadeLinks actions={['lease','income']} en={E?.aade}/>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Communication View ────────────────────────────────────────────────────────

export function PaymentsView({ tenant, propertyId, userId, payments, onRefresh, plan='free' }:{
  tenant:Tenant; propertyId:string; userId:string; payments:RentPayment[]; onRefresh:()=>void; plan?:PlanId;
}) {
  // ── Η ΕΙΣΠΡΑΞΗ ΕΙΝΑΙ ΧΡΕΩΣΙΜΗ. ΔΕΝ ΗΤΑΝ ΠΟΥΘΕΝΑ ΚΛΕΙΔΩΜΕΝΗ. ────────────
  // Το `rent_collection` ξεκλειδώνει από το «Ένα ακίνητο» και πάνω και είναι
  // ρητά «αιτήματα είσπραξης ΚΑΙ υπενθυμίσεις οφειλών». Η διατύπωση ορίζει και
  // το όριο: η ΑΠΟΔΕΙΞΗ σε πληρωμένο μίσθωμα δεν είναι είσπραξη, είναι
  // ευγένεια προς τον μισθωτή που πλήρωσε — μένει ανοιχτή σε όλους.
  //
  // Οι κλειδωμένες ενέργειες εδώ ΚΡΥΒΟΝΤΑΙ αντί να δείχνουν λουκέτο: το κελί
  // «Ενέργειες» κρατά ήδη ως επτά κουμπιά και ένα λουκέτο ανάμεσά τους δεν
  // διαβάζεται ως πρόσκληση, διαβάζεται ως θόρυβος. Η πρόσκληση ζει στη
  // σύγκριση πακέτων, όπου υπάρχει χώρος να ειπωθεί ολόκληρη.
  const canCollect = hasFeature({ plan }, 'rent_collection');
  const supabase=createClient();
  const branding=useReportBranding(userId);
  // Τα αγγλικά της είσπραξης, ή `null` στα ελληνικά. Απόδειξη, κατάσταση,
  // μηνύματα προς τον ενοικιαστή και Excel μένουν ελληνικά: τα διαβάζει ο
  // ενοικιαστής και ο λογιστής, όχι η οθόνη.
  const E=useAppEn('tenants');
  const W=E?.pay;
  const X=useAppEn('errors');
  /** Γραφή στη βάση με το σφάλμα στη γλώσσα της οθόνης. */
  const sv=(el:string,k:string,q:Parameters<typeof saved>[1])=>saved(el,q,X&&E?(e:unknown)=>X.failed(E.err[k]??el,e):undefined);
  const fail=(el:string,k:string,e:unknown)=>X&&E?X.failed(E.err[k]??el,e):failed(el,e);
  /** Ο τρόπος πληρωμής στη βάση μένει ελληνικός· η οθόνη τον λέει στη γλώσσα της. */
  const methodLabel=(m:string|null)=>{ if(!m) return E?E.notSet:ABSENT; const i=PAY_METHODS.indexOf(m as PayMethod); return E&&i>=0?E.payMethods[i]:m; };
  const methodOptions=PAY_METHODS.map(m=>({value:m,label:methodLabel(m)}));
  const fD=(d:string|null)=>E&&!d?E.noDate:fmtD(d);
  const [rentDueDay,setRentDueDay]=useState(Math.min(Math.max(1,tenant.rent_due_day||1),28));
  const [busy,setBusy]=useState(false);
  const [addOpen,setAddOpen]=useState(false);
  const [payF,setPayF]=useState({period_month:new Date().getMonth()+1,period_year:new Date().getFullYear(),amount:'',method:'Τραπεζική κατάθεση' as PayMethod,paid:true,paid_date:todayISO(),notes:''});
  const [mark,setMark]=useState<RentPayment|null>(null);
  /** Μήνες με μερική πληρωμή: το υπόλοιπό τους δεν ξαναγίνεται ολόκληρο ενοίκιο. */
  const splitMonths=useMemo(()=>new Set(payments.filter(p=>(p.part??0)>0).map(p=>`${p.period_year}-${p.period_month}`)),[payments]);
  const isSplit=(p:RentPayment)=>splitMonths.has(`${p.period_year}-${p.period_month}`);
  const settled=useMemo(()=>monthsSettled(payments),[payments]);
  const [req,setReq]=useState<RentPayment|null>(null); // αίτημα πληρωμής (IBAN/QR/κοινοποίηση)
  const [copied,setCopied]=useState(false);
  // Ακριβώς οι δύο στήλες που διαβάζει το `propLabel()` — όχι όλη η γραμμή. Το
  // `Record<string,any>` σήμαινε ότι ΚΑΘΕ όνομα πεδίου περνούσε τη μεταγλώττιση:
  // ένα `prop?.adress` θα έδινε σιωπηλά κενή ετικέτα ακινήτου στη βεβαίωση
  // ενοικίου, ακριβώς όπως το `properties` που έλειπε (σχόλιο από κάτω).
  const [prop,setProp]=useState<{name:string;address:string|null}|null>(null);
  const [scan,setScan]=useState<{stage:'scanning'|'match'|'error';msg?:string;doc?:ScannedDoc;periodId?:string;method?:PayMethod;docId?:string|null}|null>(null);
  const fileRef=React.useRef<HTMLInputElement>(null);

  // Ο πίνακας λέγεται `user_properties`. Το `properties` δεν υπήρξε ΠΟΤΕ, οπότε
  // το `prop` έμενε πάντα null και το ακίνητο ΔΕΝ αναγραφόταν στη βεβαίωση
  // ενοικίου ούτε στα μηνύματα υπενθύμισης — χωρίς κανένα σφάλμα στην οθόνη.
  useEffect(()=>{ properties.one<{name:string;address:string|null}>(supabase, propertyId, 'name,address').then(setProp); },[propertyId,supabase]);
  // Ο λογαριασμός είσπραξης (rent_payee): το όνομα δικαιούχου του QR.
  const [payee,setPayee]=useState<rentBank.Payee|null>(null);
  // ΠΟΙΟΣ ΕΚΜΙΣΘΩΝΕΙ. Η απόδειξη έγραφε «Εκμισθωτής: PROPERWISE» (30/12/2026). Επωνυμία
  // αν την όρισε, αλλιώς το όνομα του λογαριασμού είσπραξης ή του προφίλ. Ποτέ το δικό μας.
  const [profileName,setProfileName]=useState('');
  useEffect(()=>{ let live=true; void billing.profile<{owner_name:string|null;full_name:string|null;company_name:string|null}>(supabase,userId,'owner_name,full_name,company_name').then(r=>{ if(live) setProfileName(firstFilled(r?.owner_name,r?.full_name,r?.company_name)); }); return ()=>{ live=false; }; },[supabase,userId]);
  // Τελευταία επιλογή, το όνομα της εγγραφής: μόνο όταν ο συνδεδεμένος είναι ο ιδιοκτήτης, όχι μέλος της ομάδας του.
  const [accountName,setAccountName]=useState('');
  useEffect(()=>{ let live=true; void supabase.auth.getUser().then(({ data })=>{ if(live&&data.user?.id===userId) setAccountName(String(data.user.user_metadata?.full_name??'').trim()); }); return ()=>{ live=false; }; },[supabase,userId]);
  const ownerName=firstFilled(payee?.beneficiary,profileName,accountName.includes('@')?'':accountName);
  useEffect(()=>{ let live=true; void rentBank.payee(supabase,userId).then(({ data })=>{ if(live) setPayee(data); }); return ()=>{ live=false; }; },[supabase,userId]);

  // ── Η ΠΥΛΗ ΤΟΥ ΜΙΣΘΩΤΗ, ΓΙΑ ΝΑ ΤΑΞΙΔΕΨΕΙ ΜΕ ΤΟ ΜΗΝΥΜΑ ────────────────────
  // Η πύλη υπήρχε και ΚΑΝΕΝΑ μήνυμα δεν την έστελνε: ο σύνδεσμος αντιγραφόταν
  // με το χέρι από άλλη οθόνη, ή δεν έφτανε ποτέ. Χωρίς αυτόν, ο μισθωτής δεν
  // έχει πού να δει τι πληρώνει και τι έχει πληρώσει — και ρωτά τον ιδιοκτήτη.
  const [portalToken,setPortalToken]=useState<string|null>(null);
  useEffect(()=>{
    let live=true;
    portalStore.link(supabase, propertyId, userId).then(({ row })=>{ if(live) setPortalToken(row?.token||null); });
    return ()=>{ live=false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[propertyId,userId]);
  const portalUrl=portalStore.portalUrl(portalToken);

  const periodMonths=monthsPerInstalment(tenant.payment_frequency);
  const expected=useMemo(()=>expectedPeriods(tenant,rentDueDay),[tenant,rentDueDay]);
  const existingKeys=useMemo(()=>new Set(payments.map(p=>`${p.period_year}-${p.period_month}`)),[payments]);
  const missing=useMemo(()=>expected.filter(e=>!existingKeys.has(`${e.year}-${e.month}`)),[expected,existingKeys]);

  const genForRows=useCallback(async(rows:InstalmentPeriod[])=>{
    if(!rows.length) return;
    // Η ΣΥΝΤΑΓΗ ΤΗΣ ΔΟΣΗΣ ΔΕΝ ΓΡΑΦΕΤΑΙ ΕΔΩ. Ζει στο `rentInstalments.ts`, γιατί
    // τις ίδιες γραμμές φτιάχνει πλέον και η αποθήκευση της μίσθωσης: δύο
    // αντίγραφα του τύπου «(ενοίκιο + υπηρεσίες) × μήνες» σημαίνει δύο
    // διαφορετικά ποσά για την ίδια μίσθωση, ανάλογα με το ποιος το έγραψε.
    const payload=rowsForPeriods(rows,tenant,propertyId,userId);
    // UNIQUE(tenant_id,period_year,period_month) προστατεύει· αγνόησε διπλότυπα.
    const{error}=await rentStore.upsertPeriods(supabase,payload,{ignoreDuplicates:true});
    // ΤΟ /* swallow */ ΕΚΡΥΒΕ ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΑΔΕΙΑΖΕ ΤΟ ΛΟΓΙΣΤΗΡΙΟ.
    // Το upsert αποτύγχανε ΠΑΝΤΑ (payment_date NOT NULL και κανένα μοναδικό
    // ευρετήριο για το onConflict), το σφάλμα καταπινόταν εδώ και ένα
    // notifyOk('Δημιουργήθηκαν N δόσεις') ακολουθούσε αμέσως μετά. Ο ιδιοκτήτης
    // δεν είχε κανέναν τρόπο να μάθει ότι ο πίνακας έμενε κενός — και μαζί του
    // η Πύλη ενοικιαστή, η οφειλή και το Ε2.
    if(error) { notifyError(X&&E?X.failed(E.err.installmentsNotCreated,error):failed('Οι δόσεις δεν δημιουργήθηκαν', error)); return false; }
    return true;
  },[tenant,propertyId,userId,supabase,X,E]);

  // Lazy: όταν ανοίγει η προβολή και λείπουν δόσεις, δημιούργησέ τες μία φορά.
  // ΤΟ ΚΟΥΜΠΙ ΕΜΦΑΝΙΖΕΤΑΙ ΜΟΝΟ ΑΝ ΑΥΤΟ ΑΠΟΤΥΧΕΙ (Μ10, 23/11/2026). Η οθόνη
  // έγραφε «Λείπουν N δόσεις… Πάτησε «Δημιουργία δόσεων»» για δόσεις που
  // έφτιαχνε ήδη μόνη της, εδώ και στην αποθήκευση της μίσθωσης: ζητούσε
  // από τον χρήστη μια κίνηση που δεν χρειαζόταν.
  const didLazy=React.useRef(false);
  const [lazyFailed,setLazyFailed]=useState(false);
  useEffect(()=>{
    if(didLazy.current) return;
    if(missing.length>0){ didLazy.current=true; (async()=>{ const ok=await genForRows(missing); if(ok===false) setLazyFailed(true); onRefresh(); })(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[missing.length]);

  // Το μήνυμα λέει «δημιουργήθηκαν» ΜΟΝΟ αν όντως γράφτηκαν.
  const generateNow=async()=>{ setBusy(true); const ok=await genForRows(missing); setBusy(false); setLazyFailed(ok===false); onRefresh(); if(ok) notifyOk(W?(missing.length?W.created(missing.length):W.upToDate):missing.length?`Δημιουργήθηκαν ${missing.length} δόσεις`:'Οι δόσεις είναι ενημερωμένες'); };

  const sorted=useMemo(()=>[...payments].sort((a,b)=>b.period_year-a.period_year||b.period_month-a.period_month),[payments]);
  const open=useMemo(()=>payments.filter(p=>!p.paid),[payments]);
  const overdue=useMemo(()=>payments.filter(p=>payStatus(p)==='overdue'),[payments]);
  const arrearsTotal=overdue.reduce((a,p)=>a+p.amount,0);
  const received=payments.filter(p=>p.paid).reduce((a,p)=>a+p.amount,0);

  const exportPaymentsXlsx = () => {
    const headers = ['Περίοδος','Ποσό (€)','Κατάσταση','Τρόπος','Ημερομηνία πληρωμής','Λήξη','Καθυστέρηση (ημέρες)','Σημειώσεις'];
    const rows = sorted.map(p=>[periodLabel(p.period_year,p.period_month,periodMonths,monthNom),p.amount,payStatus(p)==='paid'?'Πληρώθηκε':payStatus(p)==='overdue'?'Ληξιπρόθεσμο':'Εκκρεμεί',p.method||'',csvDate(p.paid_date),csvDate(p.due_date),p.days_late||0,(p.notes||'').replace(/\n/g,' ')]);
    downloadTableXlsx(`Εισπράξεις ενοικίου ${todayISO()}`, {
      title: 'Εισπράξεις ενοικίου', subject: tenant.full_name || undefined, headers, rows,
    });
  };

  // Τρέχουσα ανάλυση δόσης βάσει προφίλ μισθωτή (ενοίκιο + υπηρεσίες).
  // Η σύγκριση «ξεπερασμένης» δόσης γίνεται με το ποσό ΤΗΣ ΔΟΣΗΣ, όχι του μήνα.
  // Αλλιώς, με τριμηνιαία εξόφληση ΚΑΘΕ εκκρεμής δόση θα φαινόταν ξεπερασμένη
  // (τριπλάσια από το μηνιαίο) και η οθόνη θα πρότεινε αενάως «συγχρονισμό» που
  // θα την υποτριπλασίαζε.
  const baseRent=r2(tenantBaseRent(tenant)*periodMonths);
  const svcCharge=r2(tenantServicesCharge(tenant)*periodMonths);
  const targetAmt=r2(baseRent+svcCharge);
  // Εκκρεμείς δόσεις με ποσό διαφορετικό από το τρέχον (π.χ. άλλαξε ενοίκιο ή υπηρεσίες).
  // Εξαιρούνται όσες δήλωσε ο μισθωτής — έχει δεσμευτεί σε εκείνο το ποσό.
  const staleUnpaid=useMemo(()=>open.filter(p=>!p.tenant_declared && !splitMonths.has(`${p.period_year}-${p.period_month}`) && Math.round((p.amount||0)*100)!==Math.round(targetAmt*100)),[open,targetAmt,splitMonths]);
  // Δόσεις που ο μισθωτής δήλωσε ως πληρωμένες μέσω πύλης — αναμένουν επιβεβαίωση είσπραξης.
  const declaredPending=useMemo(()=>open.filter(p=>p.tenant_declared),[open]);
  const syncUnpaidToTarget=async()=>{
    const ids=staleUnpaid.map(p=>p.id); if(!ids.length) return;
    setBusy(true);
    // Ενημερώνει μόνο τις συγκεκριμένες εκκρεμείς δόσεις (όχι δηλωμένες/χειροκίνητες εκτός λίστας).
    const okSync=await sv('Οι δόσεις δεν ενημερώθηκαν','installmentsNotUpdated', rentStore.updateMany(supabase,ids,{amount:targetAmt,base_rent:baseRent,services_charge:svcCharge}));
    setBusy(false); if(!okSync) return;
    onRefresh(); notifyOk(W?W.synced:'Οι εκκρεμείς δόσεις ενημερώθηκαν');
  };

  const doMarkPaid=async(p:RentPayment,method:PayMethod,receipt:string,paidDate:string,docId?:string|null)=>{
    // ΕΙΣΠΡΑΞΗ ΕΝΟΙΚΙΟΥ. Αν αυτό αποτύχει σιωπηλά, ο ιδιοκτήτης θεωρεί ότι
    // πληρώθηκε, η δόση μένει ανοιχτή και το ξαναβλέπει μήνες μετά στη δήλωση.
    // Οι ημέρες καθυστέρησης υπολογίζονταν εδώ, με τον ίδιο τύπο γραμμένο και
    // δέκα γραμμές πιο κάτω. Ο τύπος ζει τώρα στο στρώμα, μία φορά.
    if(!await sv('Η πληρωμή δεν καταχωρήθηκε','paymentNotRecorded', rentStore.markPaid(supabase,p.id,p.due_date,paidDate,method,{receipt_url:receipt||null,receipt_doc_id:docId??p.receipt_doc_id??null}))) return;
    await setRentDueOccurrencePaid(supabase,tenant.id,propertyId,p.period_year,p.period_month,true);
    onRefresh(); notifyOk(W?W.markedPaid:'Καταχωρήθηκε ως πληρωμένο');
  };
  // ΔΗΛΩΣΗ ΠΟΥ ΔΕΝ ΕΦΤΑΣΕ. Λάθος «Πλήρωσα» έμενε για πάντα «Δηλώθηκε» και στις δύο πλευρές.
  const notReceived=async(p:RentPayment)=>{
    if(!(await (E&&W?confirmDialog(E.ask(W.notReceivedAsk,W.notReceived,false)):confirmDialog(RENT_WORDS.notReceivedAsk,{confirmLabel:RENT_WORDS.notReceived})))) return;
    if(await sv(RENT_WORDS.notReceivedFail,'undoNotSaved', rentStore.clearDeclared(supabase,p.id))) onRefresh();
  };
  const doPartial=async(p:RentPayment,amount:number,method:PayMethod,date:string,notes:string|null=null)=>{
    if(!await sv(RENT_WORDS.partialFail,'paymentNotRecorded', rentStore.partialPayment(supabase,p.id,amount,date,method,notes))) return false;
    onRefresh(); notifyOk(W?W.partialSaved(fmt(p.amount-amount)):RENT_WORDS.partialSaved(fmt(p.amount-amount)));
    return true;
  };
  const doUnpay=async(p:RentPayment)=>{
    if((p.part??0)>0){
      const { data,error }=await rentStore.undoPartial(supabase,p.id);
      if(error){ notifyError(fail(RENT_WORDS.undoFail,'undoNotSaved',error)); return; }
      if(data===true){ onRefresh(); return; }
    }
    if(!await sv('Η αναίρεση δεν αποθηκεύτηκε','undoNotSaved', rentStore.markUnpaid(supabase,p.id))) return; await setRentDueOccurrencePaid(supabase,tenant.id,propertyId,p.period_year,p.period_month,false); onRefresh(); };

  // Η διαγραφή μερικής πληρωμής γυρίζει το ποσό στο υπόλοιπο: σκέτο σβήσιμο θα μίκραινε το μίσθωμα του μήνα.
  const removePay=async(p:RentPayment)=>{
    if((p.part??0)>0){ const { data,error }=await rentStore.undoPartial(supabase,p.id); if(error||data===true) return { data:null,error }; }
    return rentStore.remove(supabase,p.id);
  };
  const savePay=async()=>{
    // Ήταν ΠΡΑΣΙΝΟ ενώ πρόκειται για σφάλμα επικύρωσης — το παλιό banner είχε έναν
    // μόνο τόνο για τα πάντα. Τώρα ο τόνος λέει την αλήθεια.
    const entered=roundHalfUp(Math.max(0,parseFloat(payF.amount)||0),2);
    if(!(entered>0)){notify(W?W.fillAmount:'Συμπλήρωσε ποσό',{tone:'warning'});return;}
    // Ο ΜΗΝΑΣ ΕΧΕΙ ΗΔΗ ΔΟΣΗ: λιγότερα από όσα οφείλονται είναι μερική πληρωμή, όχι νέα τιμή της δόσης.
    const owed=payments.find(p=>p.period_year===payF.period_year&&p.period_month===payF.period_month&&!p.paid);
    // ΧΩΡΙΣΜΕΝΟΣ ΜΗΝΑΣ: η εγγραφή από κάτω θα έγραφε πάνω στο υπόλοιπο και ο μήνας θα έβγαινε μεγαλύτερος.
    if(owed&&payments.some(p=>p.period_year===payF.period_year&&p.period_month===payF.period_month&&p.id!==owed.id)){
      if(!payF.paid||entered>owed.amount){ notify((W??RENT_WORDS).splitMonth(fmt(owed.amount)),{tone:'warning'}); return; }
      if(entered===owed.amount){ setBusy(true); await doMarkPaid(owed,payF.method,'',payF.paid_date||todayISO()); setBusy(false); setAddOpen(false); return; }
    }
    if(payF.paid&&owed&&entered<owed.amount){
      setBusy(true); const done=await doPartial(owed,entered,payF.method,payF.paid_date||todayISO(),payF.notes||null); setBusy(false);
      if(done) setAddOpen(false);
      return;
    }
    if(payments.some(p=>p.period_year===payF.period_year&&p.period_month===payF.period_month&&p.paid)&&!owed){ notify(W?W.monthPaid:RENT_WORDS.monthPaid,{tone:'warning'}); return; }
    setBusy(true);
    // «Πληρώθηκε» με σβησμένη ημερομηνία αποθηκευόταν ΑΠΛΗΡΩΤΗ, χωρίς λέξη:
    // το '' έστελνε τη ροή στα unpaidFields. Πληρωμή χωρίς ημερομηνία είναι σήμερα.
    const paidDate=payF.paid?(payF.paid_date||todayISO()):null;
    const due=`${payF.period_year}-${String(payF.period_month).padStart(2,'0')}-${String(Math.min(Math.max(1,rentDueDay),28)).padStart(2,'0')}`;
    const{error:payErr}=await rentStore.upsertPeriod(supabase,{
      tenant_id:tenant.id,property_id:propertyId,user_id:userId,
      period_month:payF.period_month,period_year:payF.period_year,
      amount:entered,base_rent:roundHalfUp(Math.max(0,entered-svcCharge),2),services_charge:Math.min(entered,svcCharge),due_date:due,notes:payF.notes||null,
      ...(payF.paid&&paidDate ? rentStore.paidFields(due,paidDate,payF.method) : rentStore.unpaidFields()),
    });
    // Ίδιο σφάλμα, δεύτερο σημείο: η καταχώρηση πληρωμής απορριπτόταν και το
    // «Πληρωμή καταχωρήθηκε» εμφανιζόταν ούτως ή άλλως.
    if(payErr){ setBusy(false); notifyError(fail('Η πληρωμή δεν καταχωρήθηκε','paymentNotRecorded', payErr)); return; }
    await setRentDueOccurrencePaid(supabase,tenant.id,propertyId,payF.period_year,payF.period_month,payF.paid);
    setBusy(false);setAddOpen(false);setPayF({period_month:new Date().getMonth()+1,period_year:new Date().getFullYear(),amount:'',method:'Τραπεζική κατάθεση',paid:true,paid_date:todayISO(),notes:''});
    onRefresh();notifyOk(W?W.recorded:'Η πληρωμή καταχωρήθηκε');
  };

  // Το user_properties έχει `name` και `address` — όχι `title`/`label`, που ήταν
  // υποθέσεις πάνω σε πίνακα που δεν υπήρχε.
  // Το `as string` ήταν το τίμημα του `Record<string,any>`: χωρίς σχήμα, η
  // αλυσίδα `||` έβγαζε `any`. Με δηλωμένες τις δύο στήλες βγάζει ήδη `string`.
  const propLabel=()=> prop?.address||prop?.name||'';
  // Η ΕΤΙΚΕΤΑ ΛΕΕΙ ΤΟ ΕΥΡΟΣ, ΟΧΙ ΤΟΝ ΠΡΩΤΟ ΜΗΝΑ. Με τριμηνιαία εξόφληση, το
  // «Ιανουάριος 2026» δίπλα σε ποσό τριών μισθωμάτων διαβάζεται ως τριπλάσιο
  // μηνιαίο ενοίκιο — από τον ίδιο τον ιδιοκτήτη, από τον ενοικιαστή στην
  // απόδειξη και από τον λογιστή στην εξαγωγή.
  const monthLabel=(p:RentPayment)=>periodLabel(p.period_year,p.period_month,periodMonths,monthNom);
  /** Η περίοδος στην οθόνη: στα αγγλικά με αγγλικούς μήνες. Η απόδειξη κρατά το `monthLabel`. */
  const screenMonth=(p:RentPayment)=>E?periodLabel(p.period_year,p.period_month,periodMonths,E.month):monthLabel(p);

  const printReceipt=(p:RentPayment)=>{
    const paidDate=p.paid_date?rDate(p.paid_date):ABSENT_DATE;
    const { num, split, rest }=receiptPart(p,payments);
    const tenantLine=`${p.tenant_id?(tenant.full_name||''):''}${tenant.afm?` · ΑΦΜ ${tenant.afm}`:''}`;
    const html=reportHead(`Απόδειξη ενοικίου ${num}`)
      + `<body><div class="page">`
      + reportHeader(branding, 'Απόδειξη ενοικίου', { rightLabel:'Αριθμός', rightValue:num, rightNote:`Έκδοση ${rDate()}`, issuer:ownerName })
      + `<h1>Απόδειξη είσπραξης ενοικίου</h1>`
      + `<div class="sub">Περίοδος ${rEsc(monthLabel(p))}</div>`
      + reportSection('Στοιχεία απόδειξης')
      + `<table><tbody>`
        + (branding?.companyName||ownerName?reportRow('Εκμισθωτής', branding?.companyName?.trim()||ownerName):'')
        + reportRow('Μισθωτής', tenantLine)
        + (propLabel()?reportRow('Ακίνητο', propLabel()):'')
        + reportRow('Περίοδος', monthLabel(p))
        + reportRow('Τρόπος πληρωμής', p.method||ABSENT)
        + reportRow('Ημερομηνία πληρωμής', paidDate)
        + reportRow('Ποσό', rEur(p.amount), 'result')
      + `</tbody></table>`
      + `<div class="note">${split?rEsc(RENT_WORDS.receiptPart(rest>0?fmt(rest):null)):'Η παρούσα βεβαιώνει την είσπραξη του ανωτέρω ποσού για το μίσθωμα της αναφερόμενης περιόδου.'}</div>`
      + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:60px;margin-top:56px">`
        + `<div style="border-top:1px solid ${RULE};padding-top:10px;font-size:11px;color:${INK_MUTED}"><div style="font-weight:600;margin-bottom:4px;color:${INK}">Ο εκμισθωτής</div><div style="height:36px"></div><div>Υπογραφή</div></div>`
        + `<div style="border-top:1px solid ${RULE};padding-top:10px;font-size:11px;color:${INK_MUTED}"><div style="font-weight:600;margin-bottom:4px;color:${INK}">Ο μισθωτής</div><div style="margin-bottom:2px;color:${INK}">${rEsc(tenant.full_name)}</div></div>`
      + `</div>`
      + reportDisclaimer('Η παρούσα απόδειξη εκδόθηκε ηλεκτρονικά και βεβαιώνει μόνο το ποσό που αναγράφεται.', branding)
      + `</div></body></html>`;
    openReport(html);
  };

  // ΤΑ ΜΗΝΥΜΑΤΑ ΠΡΟΣ ΤΟΝ ΕΝΟΙΚΙΑΣΤΗ ΓΡΑΦΟΥΝ ΤΟ ΠΟΣΟ ΟΠΩΣ Η ΟΘΟΝΗ. Έγραφαν
  // «μίσθωμα 450€» με τοπικό μορφοποιητή χωρίς δεκαδικά, ενώ ο ίδιος αριθμός
  // στην καρτέλα από πάνω έγραφε «450,00€». Είναι το κείμενο που φεύγει σε
  // WhatsApp και SMS — εκεί η ασυνέπεια δεν φαίνεται ως στιλ, φαίνεται ως λάθος
  // ποσό.
  // ΤΑ ΤΡΙΑ ΜΗΝΥΜΑΤΑ ΖΟΥΝ ΣΤΟ lib/tenant/rentMessage.ts, ΔΟΚΙΜΑΣΜΕΝΑ. Ηταν
  // πρότυπες συμβολοσειρές εδώ μέσα, χωρίς έναν έλεγχο — και είναι το μόνο
  // κείμενο της εφαρμογής που το διαβάζει άνθρωπος που δεν είναι πελάτης μας.
  // Εδώ μένει μόνο η μετάφραση της γραμμής σε ό,τι περιμένει το πρότυπο.
  // Η ΧΡΟΝΙΑ ΛΕΓΕΤΑΙ ΜΙΑ ΦΟΡΑ. Η περίοδος γράφει ήδη «Σεπτεμβρίου 2026»· μια
  // πλήρης ημερομηνία λήξης θα την έλεγε δεύτερη φορά στην ίδια πρόταση. Οταν
  // η λήξη πέφτει σε ΑΛΛΗ χρονιά από την περίοδο, η χρονιά μένει — εκεί δεν
  // είναι επανάληψη, είναι η πληροφορία.
  const dueLabelOf=(p:RentPayment):string|null=>{
    if(!p.due_date) return null;
    const y=isoYear(p.due_date), m=isoMonth(p.due_date);
    if(y===null||m===null) return null;
    if(y!==p.period_year) return fdLong(p.due_date);
    return `${localDay(p.due_date).getDate()} ${monthGen(m-1)}`;
  };

  // ΓΕΝΙΚΗ, ΟΧΙ ΟΝΟΜΑΣΤΙΚΗ, ΣΕ ΚΑΘΕ ΠΡΟΤΑΣΗ. Η οθόνη γράφει «Σεπτέμβριος 2026»
  // σε στήλη πίνακα, όπου η ονομαστική είναι σωστή. Μέσα σε πρόταση —«Ενοίκιο
  // Σεπτεμβρίου 2026»— η ίδια λέξη θέλει γενική. Ισχύει για το σώμα ΚΑΙ για το
  // θέμα του μηνύματος ΚΑΙ για την αιτιολογία της τραπεζικής μεταφοράς: όλα
  // αυτά τα διαβάζει ο μισθωτής, όχι εμείς.
  const periodGen=(p:RentPayment)=>periodLabel(p.period_year,p.period_month,periodMonths,monthGen);

  const msgOf=(p:RentPayment)=>({
    property: propLabel(),
    period: periodGen(p),
    amount: p.amount,
    baseRent: p.base_rent,
    services: p.services_charge,
    dueLabel: dueLabelOf(p),
    stage: rentStage(p.due_date?daysUntil(p.due_date):null),
    portalUrl,
    method: p.method,
  });
  const reminderText=(p:RentPayment)=>rentReminder(msgOf(p));
  const receiptText=(p:RentPayment)=>rentReceipt({ ...msgOf(p), rest:receiptPart(p,payments).rest });

  // ── Αίτημα πληρωμής (IBAN / QR / κοινοποίηση) ──
  const landlordName=branding?.companyName?brandName(branding):ownerName||RENT_WORDS.landlord;
  // Πρότυπο EPC069-12 (lib/rent/epcQr.ts), με την αναφορά RF της δόσης, όπως
  // στην πύλη. Δεν είναι είσπραξη: προσυμπληρώνει τη μεταφορά για τον μισθωτή.
  // Ηταν γραμμένο εδώ με το χέρι, χωρίς έλεγχο IBAN ή ποσού και με την
  // αιτιολογία ως ελεύθερο κείμενο: η αντιστοίχιση δεν είχε τι να βρει.
  // Δικαιούχος είναι ο κάτοχος του λογαριασμού (rent_payee), όχι η επωνυμία
  // των αναφορών ούτε «Ιδιοκτήτης»: η τράπεζα του μισθωτή ελέγχει όνομα και
  // IBAN μαζί. Χωρίς αυτόν, κανένα QR· ο IBAN μένει για αντιγραφή.
  const payIban=requestIban(tenant.rent_iban,payee);
  const qrName=beneficiaryFor(payIban,payee);
  const epcFor=(p:RentPayment)=>payIban&&qrName?epcPayload({ name:qrName, iban:payIban, amount:p.amount, reference:rentRf(p.id,p.period_year,p.period_month) }):null;
  // QR τοπικά: το IBAN και το ποσό της πληρωμής δεν φεύγουν σε εξωτερική υπηρεσία.
  const qrSrc=(data:string)=>qrDataUrl(data,{ size:240 });
  const paymentRequestText=(p:RentPayment)=>rentRequest({ ...msgOf(p), iban: payIban, iris: irisFor(tenant.rent_iban,payee,p.amount), landlord: landlordName });

  // ── Μηνιαία κατάσταση προς τον μισθωτή: «Τι περιλαμβάνει / τι χρεώνεται» ──
  const printStatement=(p:RentPayment)=>{
    const landlord=landlordName;
    const num=`${p.period_year}-${String(p.period_month).padStart(2,'0')}`;
    const base=p.base_rent!=null?p.base_rent:tenantBaseRent(tenant);
    // Η δόση δύο ή τριών μηνών έχει δύο ή τρεις φορές τις υπηρεσίες: 3 × 50€, όχι 50€.
    const lines=tenantServiceLines(tenant).map(l=>({ ...l, amount:roundHalfUp(l.amount*monthsPerInstalment(tenant.payment_frequency),2) }));
    const svcTotal=lines.reduce((a,l)=>a+l.amount,0);
    const total=p.amount!=null?p.amount:base+svcTotal;
    const svcRows=lines.length
      ? lines.map(l=>reportRow(l.label, rEur(l.amount))).join('')
      : `<tr><td colspan="2" class="empty">Καμία επιπλέον υπηρεσία</td></tr>`;
    const tenantLine=`${tenant.full_name||ABSENT}${tenant.afm?` · ΑΦΜ ${tenant.afm}`:''}`;
    const html=reportHead(`Μηνιαία κατάσταση ${num}`)
      + `<body><div class="page">`
      + reportHeader(branding, 'Μηνιαία κατάσταση', { rightLabel:'Περίοδος', rightValue:monthLabel(p), rightNote:`Έκδοση ${rDate()}` })
      + `<h1>Μηνιαία κατάσταση ενοικίου</h1>`
      + `<div class="sub">${rEsc(landlord)}</div>`
      + reportSection('Στοιχεία ενοικιαστή')
      + `<table><tbody>`
        + reportRow('Ενοικιαστής', tenantLine)
        + (propLabel()?reportRow('Ακίνητο', propLabel()):'')
        + (p.due_date?reportRow('Ημερομηνία λήξης', rDate(p.due_date)):'')
      + `</tbody></table>`
      + reportSection('Τι περιλαμβάνει / τι χρεώνεται')
      + `<table><tbody>`
        + reportRow('Βασικό ενοίκιο', rEur(base))
        + svcRows
        + reportRow('Σύνολο μηνός', rEur(total), 'result')
      + `</tbody></table>`
      + (tenant.rent_iban?`<div class="note">Πληρωμή σε IBAN <strong class="tnum">${rEsc(tenant.rent_iban)}</strong> (${rEsc(landlordName)}).</div>`:'')
      + `<div class="note">Η παρούσα κατάσταση είναι ενημερωτική και αναλύει το μηνιαίο ποσό της δόσης σε βασικό ενοίκιο και υπηρεσίες.</div>`
      + reportDisclaimer('Η παρούσα κατάσταση έχει ενημερωτικό χαρακτήρα και δεν αποτελεί απόδειξη είσπραξης.', branding)
      + `</div></body></html>`;
    openReport(html);
  };

  // ── Scan → payment matching ──
  const runScan=async(file:File)=>{
    // ── ΤΟ ΠΑΡΑΘΥΡΟ ΕΚΛΕΙΝΕ ΜΟΝΟ ΜΕ ΕΠΑΝΑΦΟΡΤΩΣΗ ΣΕΛΙΔΑΣ ──────────────────
    // Η κλήση δεν είχε χρονικό όριο και το παράθυρο είναι επίτηδες σφραγισμένο
    // όσο σαρώνει: το Escape δεν κάνει τίποτα, το «×» δεν κάνει τίποτα, το πέπλο
    // δεν κάνει τίποτα. Σε κακό δίκτυο κινητού, η αίτηση κρεμούσε και ο χρήστης
    // έμενε με τον σπίνερ «Ανάλυση εγγράφου…» για πάντα, χάνοντας ό,τι είχε
    // συμπληρώσει. Το ίδιο πρότυπο με το scanDoc.ts, που το είχε ήδη λύσει.
    if(file.size>MAX_SCAN_MB*1024*1024){
      setScan({stage:'error',msg:W?W.tooBig(MAX_SCAN_MB):`Το αρχείο είναι μεγαλύτερο από ${MAX_SCAN_MB} MB. Δοκίμασε μικρότερη φωτογραφία.`});
      return;
    }
    setScan({stage:'scanning'});
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),45000);
    try{
      const contentPart=await scanContentPart(file);
      if(!contentPart){ setScan({stage:'error',msg:W?W.unreadable:'Αυτό το αρχείο δεν διαβάζεται. Ανέβασε φωτογραφία (JPG, PNG) ή PDF.'}); return; }
      const res=await fetch('/api/anthropic',{method:'POST',headers:{'Content-Type':'application/json'},signal:ctrl.signal,body:JSON.stringify({purpose:'doc_scan',model:'claude-sonnet-5',max_tokens:1500,messages:[{role:'user',content:[contentPart,{type:'text',text:'Αναγνώρισε και ανάλυσε αυτό το έγγραφο. Διάβασε κάθε στοιχείο με ακρίβεια.'}]}]})});
      const data=await res.json().catch(()=>null);
      // Ο διακομιστής επιστρέφει ήδη ελληνικό, χρήσιμο μήνυμα. Το πετούσαμε και
      // βάζαμε στη θέση του «η υπηρεσία δεν είναι διαθέσιμη» — δηλαδή λέγαμε
      // «χαλάσαμε εμείς» για αρχείο που ήταν απλώς μεγάλο ή για όριο που
      // ξεπεράστηκε.
      if(!res.ok||data?.error){
        // Στα αγγλικά το μήνυμα του διακομιστή (ελληνικό) δίνει τη θέση του στο γενικό.
        const detail=W?W.scanFailed:typeof data?.error==='string'&&data.error.trim()?data.error.trim():'Η σάρωση δεν ολοκληρώθηκε. Δοκίμασε ξανά.';
        setScan({stage:'error',msg:detail}); return;
      }
      const text=(data.content||[]).find((c:{type:string})=>c.type==='text')?.text||'{}';
      let doc:ScannedDoc; try{ doc=JSON.parse(text.replace(/```json?|```/g,'').trim()); }catch{ setScan({stage:'error',msg:W?W.unclear:'Το έγγραφο δεν διαβάστηκε. Δοκίμασε με πιο καθαρή φωτογραφία.'}); return; }
      if(doc.amount!=null) doc.amount=numify(doc.amount as unknown);
      doc.doc_type=classifyDocType(doc);
      // Best-effort αρχειοθέτηση του πρωτότυπου (property_documents) για τεκμηρίωση.
      let docId:string|null=null;
      try{
        const safe=file.name.replace(/[^\w.\-]+/g,'_'); const path=`${userId}/${propertyId}/document/${Date.now()}_${safe}`;
        const{error:upErr}=await supabase.storage.from('property-files').upload(path,file,{upsert:false,contentType:file.type||undefined});
        if(!upErr){ const ins=await documents.add(supabase,propertyId,userId,{kind:'document',category:'tenant',title:(doc.title||file.name).slice(0,200),doc_date:doc.issue_date||todayISO(),file_path:path,file_name:file.name,mime:file.type||null,size_bytes:file.size}); if(ins.error)notifyError(failed(`Το έγγραφο δεν μπήκε στην καρτέλα «${navLabel('documents')}»`,ins.error)); docId=ins.id; }
      }catch{ /* archive optional */ }
      const amount=typeof doc.amount==='number'?doc.amount:0;
      const dateISO=doc.issue_date||doc.due_date||todayISO();
      // Η σάρωση ΔΕΝ διαβάζει τρόπο πληρωμής (το ScannedDoc δεν έχει τέτοιο
      // πεδίο). Ηταν τριαδικός με την ίδια τιμή και στους δύο κλάδους, δηλαδή
      // υπόσχεση διάκρισης που δεν γινόταν. Προεπιλογή η κατάθεση, την οποία ο
      // χρήστης αλλάζει στο «Τρόπος πληρωμής» πριν από τη σήμανση.
      const method:PayMethod='Τραπεζική κατάθεση';
      if(doc.doc_type!=='payment'){
        setScan({stage:'match',doc,method,docId,periodId: open[0]?.id});
        return;
      }
      // Match στην πλησιέστερη ανοιχτή δόση κατά μήνα + ποσό (±1%).
      const [y,m]=[Number(dateISO.slice(0,4)),Number(dateISO.slice(5,7))];
      const scored=open.map(p=>({p,amtOk:amount>0&&p.amount>0?Math.abs(p.amount-amount)/p.amount<=0.01:false,dist:Math.abs((p.period_year*12+p.period_month)-(y*12+m))}));
      const amt=scored.filter(x=>x.amtOk).sort((a,b)=>a.dist-b.dist);
      const best=amt[0]||[...scored].sort((a,b)=>a.dist-b.dist)[0];
      setScan({stage:'match',doc,method,docId,periodId:best?.p.id});
    }catch(err){ setScan({stage:'error',msg:(err as Error)?.name==='AbortError'
      ?(W?W.slow:'Η σάρωση άργησε πολύ. Έλεγξε τη σύνδεση και δοκίμασε ξανά.')
      :(W?W.scanFailed:'Η σάρωση δεν ολοκληρώθηκε. Δοκίμασε ξανά.')}); }
    finally{ clearTimeout(timer); }
  };
  const confirmScan=async()=>{
    if(!scan?.periodId||!scan.doc){ setScan(null); return; }
    const p=payments.find(x=>x.id===scan.periodId); if(!p){ setScan(null); return; }
    const dateISO=scan.doc.issue_date||scan.doc.due_date||todayISO();
    await doMarkPaid(p,scan.method||'Τραπεζική κατάθεση','',dateISO,scan.docId);
    setScan(null);
  };


  const StatusPill=({p}:{p:RentPayment})=>{
    // Λέξη και τόνος από το κοινό λεξιλόγιο (lib/core/status.ts): ίδιο σήμα με
    // τη λογιστική, το ημερολόγιο και τη μηνιαία κατάσταση του email.
    const st=payStatus(p);
    const k:StatusKind=st==='paid'?'paid':st==='overdue'?'overdue':'pending';
    const pill=statusPill(k);
    return <span style={{ ...s.badge(pill.color,pill.background), border:pill.border, fontFamily:T.font.sans }}>{E?.status[k]??STATUS_LABEL[k]}</span>;
  };

  return (
    <div>
      {/* KPI strip */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 120px), 1fr))', gap:10, marginBottom:16 }}>
        <KpiCard label={W?W.received:'Εισπραχθέντα'} value={fmt(received)} color="var(--text-primary)"/>
        <KpiCard label={`${W?W.overdue:'Ληξιπρόθεσμα'}${overdue.length?` (${fn(overdue.length)})`:''}`} value={fmt(arrearsTotal)} color={arrearsTotal>0?'var(--negative)':'var(--text-primary)'}/>
        <KpiCard label={W?W.pending:'Εκκρεμείς'} value={String(open.length)} color="var(--text-primary)"/>
        <KpiCard label={W?W.count:'Δόσεις'} value={`${settled.paid}/${settled.total}`} color="var(--text-primary)"/>
      </div>

      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        {/* Τίτλος και ημέρα λήξης στις δύο άκρες· οι τρεις ενέργειες ίσες σε μία
            γραμμή (`.tn-acts`, globals.css). */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16, gap:12, flexWrap:'wrap' as const }}>
          <SectionTitle flush>{W?W.title:'Καρτέλα ενοικίου'}</SectionTitle>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginLeft:'auto' }}>
            <span style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans }}>{W?W.dueDay:'Ημέρα λήξης'}</span>
            <div style={{ minWidth:88 }}>
              <SelectField ariaLabel={W?W.dueDay:'Ημέρα λήξης'} value={String(rentDueDay)} onChange={v=>{ setRentDueDay(+v); void sv(RENT_WORDS.dueDayFail,'installmentsNotUpdated', tenantStore.update(supabase,tenant.id,{ rent_due_day:+v })); }}
                options={Array.from({length:28},(_,i)=>i+1).map(d=>({ value:String(d), label:String(d) }))}/>
            </div>
          </div>
          <div className="tn-acts">
            {/* Χωρίς size lg: το ExportButton της ίδιας σειράς είναι κανονικό ύψος κουμπιού
                και τα τρία δικά μας ζυγίζουν μαζί του. */}
            <Btn variant="secondary" onClick={()=>fileRef.current?.click()} label={W?W.scanFull:'Σάρωση απόδειξης'}>{W?W.scan:'Σάρωση'}</Btn>
            <input ref={fileRef} type="file" accept="image/*,application/pdf" style={{ display:'none' }} onChange={e=>{const f=e.target.files?.[0];if(f)runScan(f);e.target.value='';}}/>
            <ExportButton disabled={payments.length===0} onClick={exportPaymentsXlsx} label={W?W.export:'Excel'} title={W?W.exportTitle:undefined}/>
            <Btn variant="secondary" onClick={()=>setAddOpen(v=>!v)}>{W?(addOpen?W.close:W.add):addOpen?'Κλείσιμο':'Καταχώρηση'}</Btn>
          </div>
        </div>
        {/* Μόνο στα αγγλικά: τι μένει ελληνικό και γιατί. */}
        {W&&<div style={{ fontSize:'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.5, margin:'-6px 0 12px' }}>{W.greekNote}</div>}

        {lazyFailed&&missing.length>0&&<InfoBanner tone="warning">
          <div style={{ display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' as const }}>
            <span style={{ flex:1, minWidth:200 }}>{W?W.missing(missing.length):missingInstalments(missing.length)}</span>
            <Btn variant="secondary" onClick={generateNow} disabled={busy}>{busy?'…':W?W.generate:'Ξαναδοκίμασε'}</Btn>
          </div>
        </InfoBanner>}

        {declaredPending.length>0&&(
          <div style={{ background:'var(--accent-soft)', border:'1px solid var(--accent-border)', borderRadius:T.radius.inner, padding:'14px 16px', margin:'4px 0 8px' }}>
            <div style={{ fontSize: 'var(--fs-base)', fontWeight:600, color:'var(--text-primary)', fontFamily:T.font.sans, marginBottom:2 }}>
              {W?W.declared(declaredPending.length):<>{fn(declaredPending.length)} {declaredPending.length===1?'πληρωμή δηλώθηκε':'πληρωμές δηλώθηκαν'} από τον ενοικιαστή</>}
            </div>
            <div style={{ fontSize:12, color:'var(--text-secondary)', fontFamily:T.font.sans, marginBottom:12, lineHeight:1.5 }}>
              {W?W.declaredBody:'Ο ενοικιαστής δήλωσε πληρωμή μέσω της πύλης. Επιβεβαίωσε την είσπραξη για να καταχωρηθεί ως πληρωμένη.'}
            </div>
            <div style={{ display:'flex', flexDirection:'column' as const, gap:8 }}>
              {declaredPending.map(p=>(
                <div key={p.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap' as const, background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:'10px 14px' }}>
                  <div style={{ minWidth:0 }}>
                    <div style={{ fontSize: 'var(--fs-base)', fontWeight:600, color:'var(--text-primary)', fontFamily:T.font.sans }}>{screenMonth(p)} · <span style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fmt(p.amount)}</span></div>
                    {p.tenant_note&&<div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, marginTop:2, whiteSpace:'pre-wrap' as const }}>{p.tenant_note}</div>}
                  </div>
                  <span className="act-row" style={{ display:'flex', gap:8 }}>
                    <Btn variant="secondary" onClick={()=>setMark(p)}>{W?W.confirmReceipt:RENT_WORDS.arrived}</Btn>
                    <Btn variant="ghost" onClick={()=>void notReceived(p)}>{W?W.notReceived:RENT_WORDS.notReceived}</Btn>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {staleUnpaid.length>0&&(
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap' as const, background:'var(--warning-soft)', border:'1px solid var(--warning-border)', borderRadius:T.radius.inner, padding:'11px 16px', margin:'4px 0' }}>
            <span style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.5 }}>
              {W?W.stale(staleUnpaid.length,fmt(targetAmt),svcCharge>0?W.split(fmt(baseRent),fmt(svcCharge)):''):<>{fn(staleUnpaid.length)} εκκρεμείς δόσεις δεν αντιστοιχούν στο τρέχον ποσό ({fmt(targetAmt)}{svcCharge>0?`: ενοίκιο ${fmt(baseRent)} + υπηρεσίες ${fmt(svcCharge)}`:''}).</>}
            </span>
            <Btn variant="secondary" onClick={syncUnpaidToTarget} disabled={busy}>{busy?'…':W?W.updatePending:'Ενημέρωση εκκρεμών'}</Btn>
          </div>
        )}

        {addOpen&&(
          <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:20, margin:'12px 0 4px' }}>
            <div style={{ ...s.g4, marginBottom:14 }}>
              <SelectField label={W?W.month:'Μήνας'} value={String(payF.period_month)} onChange={v=>setPayF(f=>({...f,period_month:+v}))} options={MONTHS_NOM.map((m,i)=>({value:String(i+1),label:E?E.month(i):m}))}/>
              <NumberInput label={W?W.year:'Έτος'} value={String(payF.period_year)} onChange={v=>setPayF(f=>({...f,period_year:+v}))} min={2000}/>
              <NumberInput label={W?W.amount:'Ποσό'} value={payF.amount} onChange={v=>setPayF(f=>({...f,amount:v}))} suffix="€" placeholder={tenant.monthly_rent?.toString()}/>
              <SelectField label={W?W.method:'Τρόπος πληρωμής'} value={payF.method} onChange={v=>setPayF(f=>({...f,method:v as PayMethod}))} options={methodOptions}/>
            </div>
            <div className="kpi-row" style={{ ...s.g3, marginBottom:14 }}>
              <div><div style={{ ...labelStyle, marginBottom:8 }}>{W?W.paid:'Εξοφλήθη'}</div><Toggle on={payF.paid} onChange={v=>setPayF(f=>({...f,paid:v}))} ariaLabel={W?W.paid:'Εξοφλήθη'}/></div>
              {payF.paid&&<DatePicker label={W?W.paidDate:'Ημερομηνία πληρωμής'} placeholder={E?E.choose:undefined} value={payF.paid_date} onChange={v=>setPayF(f=>({...f,paid_date:v}))}/>}
              <TextInput dictation label={W?W.note:'Σημείωση'} value={payF.notes} onChange={v=>setPayF(f=>({...f,notes:v}))} placeholder={W?W.optional:'προαιρετικό'}/>
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <Btn variant="secondary" onClick={()=>setAddOpen(false)}>{W?W.cancel:'Ακύρωση'}</Btn>
              <Btn variant="primary" onClick={savePay} disabled={busy}>{W?(busy?W.saving:W.record):busy?'Αποθήκευση…':'Καταχώρηση'}</Btn>
            </div>
          </div>
        )}

        {payments.length===0?(
          <EmptyState
            icon={<Banknote size={20}/>}
            title={W?W.empty:'Καμία δόση ακόμη'}
            hint={W?(tenant.lease_start&&tenant.monthly_rent?W.emptyReady:W.emptyNeeds):tenant.lease_start&&tenant.monthly_rent?'Μπαίνουν μόνες τους από τη μίσθωση.':'Όρισε έναρξη μίσθωσης και μηνιαίο μίσθωμα για αυτόματη δημιουργία δόσεων.'}
          />
        ):(
          /* Ο ΠΙΝΑΚΑΣ ΤΟΥ ΠΡΟΪΟΝΤΟΣ, ΟΧΙ ΤΟ ΔΕΥΤΕΡΟ ΣΥΣΤΗΜΑ. Τα `s.th`/`s.td`/
             `s.tdM` του TabTenantHelpers έγραφαν κεφαλίδα 9 εικονοστοιχείων και
             γέμισμα 8×12 — άλλη κλίμακα από τους υπόλοιπους πίνακες, χωρίς
             κουτί και χωρίς επιφάνεια. Η `.po-table` τα δίνει όλα μία φορά· η
             `.pin-1` κρατά την περίοδο ορατή όσο ο χρήστης σέρνει προς τις
             ενέργειες, που είναι εφτά στήλες παρακάτω. */
          <div className="po-table-box" style={{ marginTop:14 }}>
           <div className="po-scroll-x">
            <table className="po-table pin-1 tn-ledger" style={{ '--tbl-min': '820px', '--row-bg': 'var(--bg-surface)' }}>
              <thead><tr>{(W?W.cols:['Περίοδος','Ποσό','Κατάσταση','Τρόπος','Ημερομηνία πληρωμής','Λήξη','Ενέργειες']).map((h,i)=><th key={i} scope="col" style={{ textAlign: i===1 ? ('right' as const) : undefined }}>{h}</th>)}</tr></thead>
            <tbody>
              {sorted.map(p=>(
                <tr key={p.id}>
                  <td><strong style={{ fontFamily:T.font.sans }}>{E?E.monthShort(p.period_month-1):MONTHS_SHORT[p.period_month-1]}</strong> <span style={{ color:'var(--text-tertiary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{p.period_year}</span></td>
                  <td className="num" style={{ fontWeight:600, color:'var(--text-primary)' }}>{fmt(p.amount)}
                    {isSplit(p)?<span style={{ display:'block', fontSize: 'var(--fs-xs)', fontWeight:400, color:'var(--text-tertiary)', fontFamily:T.font.sans }}>{(p.part??0)>0&&p.paid?(W?W.partial:RENT_WORDS.partial):(W?W.rest:RENT_WORDS.rest)}</span>:null}
                    {p.services_charge&&p.services_charge>0?<span style={{ display:'block', fontSize: 'var(--fs-xs)', fontWeight:400, color:'var(--text-tertiary)', fontFamily:T.font.sans }}>{W?W.rentPlus(fmt(p.base_rent),fmt(p.services_charge)):<>ενοίκιο {fmt(p.base_rent)} + υπηρεσίες {fmt(p.services_charge)}</>}</span>:null}
                  </td>
                  <td><StatusPill p={p}/>{p.tenant_declared&&!p.paid?<span style={{ display:'block', marginTop:4, fontSize: 'var(--fs-xs)', color:'var(--warning)', fontFamily:T.font.sans, fontWeight:600 }}>{W?W.reportedByTenant:'Δηλώθηκε από τον ενοικιαστή'}</span>:null}</td>
                  <td>{methodLabel(p.method)}</td>
                  <td>{fD(p.paid_date)}</td>
                  <td>{fD(p.due_date)}{p.days_late&&p.days_late>0?<span style={{ display:'block', fontSize: 'var(--fs-xs)', color:p.days_late>14?'var(--negative)':'var(--warning)' }}>+{E?E.days(p.days_late):days(p.days_late)}</span>:null}</td>
                  <td>
                    {/* ΕΔΩ ΤΑ ΚΟΥΜΠΙΑ ΜΕΝΟΥΝ ΧΕΙΡΟΠΟΙΗΤΑ. Το κελί ενεργειών είναι πυκνό —
                        γέμισμα 6×10 με λεκτικό fs-xs — και μοιράζεται τη σειρά με τρεις
                        συνδέσμους και με τη «Διαγραφή» που κρατούν την ίδια πυκνότητα. Το Btn
                        στα 36 ύψος με γέμισμα 9×18 θα φάρδαινε τη στήλη ενεργειών
                        και θα άφηνε τη σειρά μισή στοιχισμένη. */}
                    <div style={{ display:'flex', gap:6, whiteSpace:'nowrap' }}>
                      {!p.paid
                        ?<button style={s.btnSm} onClick={()=>setMark(p)}>{W?W.markPaid:'Πληρωμένο'}</button>
                        :<button style={{ ...s.btnGhost, padding:'6px 10px', fontSize: 'var(--fs-xs)' }} onClick={()=>doUnpay(p)}>{W?W.undo:'Αναίρεση'}</button>}
                      {!p.paid&&canCollect&&<button style={{ ...s.btnGhost, padding:'6px 10px', fontSize: 'var(--fs-xs)' }} onClick={()=>{setCopied(false);setReq(p);}}>{W?W.request:'Αίτημα πληρωμής'}</button>}
                      <button style={{ ...s.btnGhost, padding:'6px 10px', fontSize: 'var(--fs-xs)' }} onClick={()=>printStatement(p)}>{W?W.statement:'Κατάσταση'}</button>
                      {p.paid&&<button style={{ ...s.btnGhost, padding:'6px 10px', fontSize: 'var(--fs-xs)' }} onClick={()=>printReceipt(p)}>{W?W.receipt:'Απόδειξη'}</button>}
                      {tenant.phone&&(p.paid||canCollect)&&<a href={p.paid?whatsappLink(msgDigits(tenant.phone),receiptText(p)):whatsappLink(msgDigits(tenant.phone),reminderText(p))} target="_blank" rel="noopener noreferrer" style={{ ...s.btnGhost, padding:'6px 10px', fontSize: 'var(--fs-xs)', textDecoration:'none' }}>WhatsApp</a>}
                      {tenant.phone&&(p.paid||canCollect)&&<a href={viberLink(p.paid?receiptText(p):reminderText(p))} target="_blank" rel="noopener noreferrer" style={{ ...s.btnGhost, padding:'6px 10px', fontSize: 'var(--fs-xs)', textDecoration:'none' }}>Viber</a>}
                      {/* ΤΟ ΤΑΧΥΔΡΟΜΕΙΟ ΕΛΕΙΠΕ ΚΑΙ ΜΕ ΑΥΤΟ ΟΛΟΚΛΗΡΗ Η ΥΠΕΝΘΥΜΙΣΗ.
                          Η γραμμή έδινε WhatsApp και Viber και τα δύο δεμένα στο
                          ΤΗΛΕΦΩΝΟ. Οποιος ιδιοκτήτης είχε μόνο το email του μισθωτή
                          του δεν είχε ΚΑΝΕΝΑΝ τρόπο να στείλει υπενθύμιση από εδώ. */}
                      {tenant.email&&(p.paid||canCollect)&&<a href={`mailto:${tenant.email}?subject=${encodeURIComponent(rentSubject(periodGen(p)))}&body=${encodeURIComponent(p.paid?receiptText(p):reminderText(p))}`} style={{ ...s.btnGhost, padding:'6px 10px', fontSize: 'var(--fs-xs)', textDecoration:'none' }}>{W?W.email:'Ηλεκτρονικό ταχυδρομείο'}</a>}
                      <button style={s.btnDng} onClick={async()=>{if(!(await (E&&W?confirmDialog(E.ask(W.delAsk,W.del,true)):confirmDialog('Διαγραφή πληρωμής;',{tone:'negative',confirmLabel:'Διαγραφή'}))))return;if(await sv('Η πληρωμή δεν διαγράφηκε','paymentNotDeleted',removePay(p)))onRefresh();}}>{W?W.del:'Διαγραφή'}</button>
                    </div>
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
           </div>
          </div>
        )}
      </div>

      {/* Σήμανση ως πληρωμένο — κοινό Modal.
          Ήταν χειρόγραφο παράθυρο: δικό του scrim, radius card αντί για modal,
          τίτλος 15/600 αντί για την κοινή κεφαλίδα και κανένα Escape, καμία
          επιστροφή εστίασης, κανένα κλείδωμα κύλισης του φόντου. */}
      {mark&&<RentMarkModal title={`${screenMonth(mark)}: ${fmt(mark.amount)}`} owed={mark.amount} declaredAt={mark.tenant_declared_at} methods={methodOptions} onClose={()=>setMark(null)}
        onSave={async v=>{ if(v.amount<mark.amount) await doPartial(mark,v.amount,v.method,v.date); else await doMarkPaid(mark,v.method,v.receipt,v.date); }}/>}

      {/* Αίτημα πληρωμής (IBAN / QR / κοινοποίηση) — κοινό Modal.
          Το χειρόγραφο έστηνε μόνο του maxHeight:'90vh' + overflowY· το Modal
          κυλά ΜΟΝΟ το σώμα και κρατά κεφαλίδα και ενέργειες πάντα ορατές. */}
      {req&&(
        <Modal open onClose={()=>setReq(null)} size="sm"
          title={W?W.request:'Αίτημα πληρωμής'}
          ariaLabel={W?W.request:'Αίτημα πληρωμής'}
          subtitle={<>{screenMonth(req)}: {fmt(req.amount)}{req.services_charge&&req.services_charge>0?<span style={{ color:'var(--text-tertiary)' }}>{W?W.reqSub(fmt(req.base_rent),fmt(req.services_charge)):<> (ενοίκιο {fmt(req.base_rent)} + υπηρεσίες {fmt(req.services_charge)})</>}</span>:null}</>}
          footer={<>
            <Btn variant="secondary" onClick={()=>{const rp=req;setReq(null);setMark(rp);}}>{W?W.markSettled:'Σήμανση εξόφλησης'}</Btn>
            <Btn variant="primary" onClick={()=>setReq(null)}>{W?W.close:'Κλείσιμο'}</Btn>
          </>}>
          {payIban?(
            <>
              <div style={{ display:'flex', flexDirection:'column' as const, alignItems:'center' }}>
                {epcFor(req)&&<RuntimeImg src={qrSrc(epcFor(req) as string)} alt={W?W.qrAlt:'QR πληρωμής'} width={200} height={200} style={{ borderRadius: T.radius.popup, border:'1px solid var(--border-subtle)', background:'var(--qr-paper)', padding:8 }}/>}
                {epcFor(req)&&<div style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, marginTop:8, textAlign:'center' as const }}>{W?W.qrHint:'Σάρωση από την τραπεζική εφαρμογή για προσυμπλήρωση της μεταφοράς.'}</div>}
              </div>
              <div>
                <div style={{ ...labelStyle, marginBottom:6 }}>{W?W.iban:'IBAN πληρωμής'}</div>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <div style={{ flex:1, fontFamily:T.font.mono, fontSize: 'var(--fs-base)', color:'var(--text-primary)', background:'var(--bg-elevated)', border:'1px solid var(--border-default)', borderRadius:T.radius.inner, padding:'10px 12px', wordBreak:'break-all' as const }}>{payIban}</div>
                  {/* size lg γιατί κάθεται δίπλα στο κουτί του IBAN, που έχει ύψος πεδίου. */}
                  <Btn variant="secondary" size="lg" onClick={async()=>{ const ok=await copyText(payIban); setCopied(ok); if(!ok) notifyError(W?W.copyFail:'Δεν έγινε η αντιγραφή. Επίλεξε και αντίγραψε το IBAN χειροκίνητα.'); }}>{W?(copied?W.copied:W.copy):copied?'Αντιγράφηκε':'Αντιγραφή'}</Btn>
                </div>
              </div>
            </>
          ):(
            <InfoBanner tone="info">{W?W.noIban:'Πρόσθεσε IBAN πληρωμής στα στοιχεία του ενοικιαστή για δημιουργία QR και προσυμπλήρωση της μεταφοράς.'}</InfoBanner>
          )}

          <div>
            <div style={{ ...labelStyle, marginBottom:8 }}>{W?W.share:'Κοινοποίηση αιτήματος'}</div>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' as const }}>
              {/* Οι τρεις προορισμοί μένουν σύνδεσμοι — το `href` του Btn δίνει την ίδια όψη —
                  ώστε η σειρά κοινοποίησης να μη γίνει τρία πλακίδια των 32 δίπλα σε ένα κουμπί των 36. */}
              {tenant.phone&&<Btn variant="secondary" href={whatsappLink(msgDigits(tenant.phone),paymentRequestText(req))} newTab>WhatsApp</Btn>}
              {tenant.phone&&<Btn variant="secondary" href={viberLink(paymentRequestText(req))} newTab>Viber</Btn>}
              {tenant.email&&<Btn variant="secondary" href={`mailto:${tenant.email}?subject=${encodeURIComponent(requestSubject(periodGen(req)))}&body=${encodeURIComponent(paymentRequestText(req))}`}>{W?W.email:'Ηλεκτρονικό ταχυδρομείο'}</Btn>}
              {/* Το catch ήταν κενό: αν η αντιγραφή αποτύγχανε (άρνηση δικαιώματος, μη ασφαλές
                  context), ο χρήστης νόμιζε ότι το κείμενο ήταν στο πρόχειρο και το επικολλούσε στο κενό. */}
              <Btn variant="secondary" onClick={async()=>{ if(await copyText(paymentRequestText(req))) notifyOk(W?W.textCopied:'Το κείμενο αντιγράφηκε'); else notifyError(W?W.textCopyFail:'Δεν έγινε η αντιγραφή. Επίλεξε και αντίγραψε το κείμενο χειροκίνητα.'); }}>{W?W.copyText:'Αντιγραφή κειμένου'}</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Σάρωση απόδειξης → αντιστοίχιση σε δόση — κοινό Modal.
          ΟΣΟ ΤΡΕΧΕΙ Η ΑΝΑΛΥΣΗ ΤΟ ΠΑΡΑΘΥΡΟ ΔΕΝ ΚΛΕΙΝΕΙ. Ο χειρόγραφος κώδικας
          φρουρούσε ΜΟΝΟ το κλικ στο φόντο (`scan.stage!=='scanning'`). Ο ίδιος
          φρουρός μπαίνει τώρα στο onClose, οπότε καλύπτει και τις δύο εξόδους
          που προσθέτει το Modal (Escape και «×») — αλλιώς η σάρωση θα μπορούσε
          να κλείσει στη μέση και το αποτέλεσμα να χαθεί χωρίς μήνυμα. */}
      {scan&&(
        <Modal open onClose={()=>{ if(scan.stage!=='scanning') setScan(null); }} size="sm"
          title={W?W.scanTitle:'Σάρωση απόδειξης'}
          footer={
            scan.stage==='error' ? <Btn variant="secondary" onClick={()=>setScan(null)}>{W?W.close:'Κλείσιμο'}</Btn>
            : scan.stage==='match'&&scan.doc ? <>
                <Btn variant="secondary" onClick={()=>setScan(null)}>{W?W.cancel:'Ακύρωση'}</Btn>
                <Btn variant="primary" onClick={confirmScan} disabled={open.length===0||!scan.periodId}>{W?W.markTitle:'Σήμανση ως πληρωμένο'}</Btn>
              </>
            : undefined
          }>
          {scan.stage==='scanning'&&<Spinner label={W?W.analysing:'Ανάλυση εγγράφου…'}/>}
          {scan.stage==='error'&&<InfoBanner tone="warning">{scan.msg}</InfoBanner>}
          {scan.stage==='match'&&scan.doc&&(
            <>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' as const }}>
                <Badge tone={scan.doc.doc_type==='payment'?'positive':'warning'}>{W?(scan.doc.doc_type==='payment'?W.paymentReceipt:W.docType(scan.doc.doc_type)):scan.doc.doc_type==='payment'?'Απόδειξη πληρωμής':`Τύπος: ${DOC_TYPE_LABELS[scan.doc.doc_type] ?? scan.doc.doc_type}`}</Badge>
                {typeof scan.doc.amount==='number'&&<Badge tone="accent">{fmt(scan.doc.amount)}</Badge>}
                {(scan.doc.issue_date||scan.doc.due_date)&&<Badge tone="neutral">{fd((scan.doc.issue_date||scan.doc.due_date) as string)}</Badge>}
              </div>
              {scan.doc.doc_type!=='payment'&&<InfoBanner tone="warning">{W?W.notReceipt:'Το έγγραφο δεν αναγνωρίστηκε ως απόδειξη πληρωμής. Επίλεξε δόση χειροκίνητα πριν τη σήμανση.'}</InfoBanner>}
              {open.length===0?(
                <InfoBanner tone="info">{W?W.noOpen:'Καμία ανοιχτή δόση για αντιστοίχιση. Η πληρωμή θα καταχωρηθεί ως νέα εγγραφή.'}</InfoBanner>
              ):(
                <div>
                  <div style={{ ...labelStyle, marginBottom:8 }}>{W?W.match:'Αντιστοίχιση σε δόση'}</div>
                  <SelectField ariaLabel={W?W.match:'Αντιστοίχιση σε δόση'} value={scan.periodId||''} onChange={v=>setScan(sc=>sc?{...sc,periodId:v}:sc)}
                    options={open.map(p=>({ value:p.id, label:`${screenMonth(p)} · ${fmt(p.amount)}` }))}/>
                  <div style={{ marginTop:12 }}>
                    <SelectField label={W?W.method:'Τρόπος πληρωμής'} value={scan.method||'Τραπεζική κατάθεση'} onChange={v=>setScan(sc=>sc?{...sc,method:v as PayMethod}:sc)} options={methodOptions}/>
                  </div>
                </div>
              )}
            </>
          )}
        </Modal>
      )}
    </div>
  );
}

// ─── Εγγύηση (Deposit View) ───────────────────────────────────────────────────
// Δείχνει ποσό, τρόπο και ημερομηνία καταβολής και ΠΟΤΕ + ΥΠΟ ΠΟΙΟΥΣ ΟΡΟΥΣ
// επιστρέφεται, υπολογισμένο από τα δεδομένα του ενοικιαστή.
// ΤΙ ΕΦΥΓΕ ΑΠΟ ΕΔΩ: ο «Αναλυτής Απόδοσης Εγγύησης» με προεπιλογή 4%, ανατοκισμό
// και «+X € Κέρδος» σε πράσινο — στην ίδια κάρτα με το «Καθαρό επιστρεπτέο». Μαζί
// του τα πεδία «Απόδοση %/Έτος», «Τύπος Επένδυσης» (ETF, Δανεισμός P2P) και «Πού
// Επενδύεται» με placeholder «π.χ. VWCE». Η εγγύηση είναι χρήματα άλλου ανθρώπου
// που επιστρέφονται ακέραια· ένα εργαλείο που πουλάει ακρίβεια δεν προτείνει να
// τα επενδύσεις και σίγουρα όχι με απόδοση που το ίδιο επινόησε.

export function DepositView({ tenant, payments, damages, onReturned }:{ tenant:Tenant; payments:RentPayment[]; damages:TenantDamage[]; onReturned:()=>void }) {
  const supabase=createClient();
  const deposit=tenant.deposit_amount||0;
  const unpaid=payments.filter(p=>!p.paid).reduce((a,p)=>a+p.amount,0);
  const chargeable=damages.filter(d=>d.charged_to_tenant).reduce((a,d)=>a+(d.cost||0),0);
  const netReturn=Math.max(0,deposit-unpaid-chargeable);
  const dueDate=tenant.move_out_date||tenant.lease_end||null;
  // Τα αγγλικά της εγγύησης, ή `null` στα ελληνικά. Ο τρόπος μένει ελληνικός στη βάση.
  const E=useAppEn('tenants');
  const W=E?.deposit;
  const X=useAppEn('errors');
  /** Γραφή στη βάση με το σφάλμα στη γλώσσα της οθόνης. */
  const sv=(el:string,k:string,q:Parameters<typeof saved>[1])=>saved(el,q,X&&E?(e:unknown)=>X.failed(E.err[k]??el,e):undefined);
  const methodIdx=(PAY_METHODS as readonly string[]).indexOf(tenant.deposit_method||'');
  const methodLabel=E?(tenant.deposit_method?(methodIdx>=0?E.payMethods[methodIdx]:tenant.deposit_method):E.notSet):tenant.deposit_method||ABSENT;
  const fD=(d:string|null)=>E&&!d?E.noDate:fmtD(d);
  const [returning,setReturning]=useState(false);
  const returnModal=returning?<DepositReturnModal deposit={deposit} suggested={netReturn} onClose={()=>setReturning(false)} onSave={async(date,amount)=>{
    if(!await sv('Η επιστροφή εγγύησης δεν καταχωρήθηκε','depositNotRecorded', tenantStore.update(supabase,tenant.id,{deposit_returned:true,deposit_return_date:date,deposit_return_amount:amount}))) return;
    // Η υπενθύμιση «Επιστροφή εγγύησης» δεν έχει πια τι να θυμίσει.
    await sv(RENT_WORDS.depositEventFail,'depositNotRecorded', calendar.clearSource(supabase,{ propertyId:tenant.property_id, userId:tenant.user_id },{ sources:[`tenant:${tenant.id}:deposit_return`] }));
    setReturning(false); onReturned();
  }}/>:null;
  // Μετά την επιστροφή: πόσα γύρισαν και πόσα κρατήθηκαν. Ο υπολογισμός «σε κατοχή» έχει τελειώσει.
  const back=depositView({ amount:deposit, returned:!!tenant.deposit_returned, return_date:tenant.deposit_return_date??null, return_amount:tenant.deposit_return_amount??null });
  const returnRows=back?.returnAmount!=null&&<>
    <DataRow label={W?W.gaveBack:RENT_WORDS.depositBack} value={fmt(back.returnAmount)}/>
    {back.withheld!=null&&<DataRow label={W?W.kept:RENT_WORDS.depositKept} value={fmt(back.withheld)}/>}
  </>;
  if(E&&W) return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap:16 }}>
      {returnModal}
      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        <SectionTitle>{W.title}</SectionTitle>
        <DataRow label={W.amount} value={<span style={{ color:'var(--accent)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700, fontSize:15 }}>{fmt(deposit)}</span>}/>
        <DataRow label={W.method} value={methodLabel}/>
        <DataRow label={W.paidOn} value={fD(tenant.deposit_paid_on)}/>
        <DataRow label={W.status} value={tenant.deposit_returned?<StatusBadge label={W.returned} color="var(--positive)" bg="var(--positive-dim)"/>:<StatusBadge label={W.held} color="var(--accent)" bg="var(--accent-dim)"/>}/>
        {tenant.deposit_returned&&tenant.deposit_return_date&&<DataRow label={W.returnDate} value={fD(tenant.deposit_return_date)}/>}
        {returnRows}
        {!tenant.deposit_returned&&deposit>0&&(
          <div style={{ marginTop:14 }}>
            <Btn variant="secondary" field
              onClick={()=>setReturning(true)}>
              {W.markReturned}
            </Btn>
          </div>
        )}
        <div style={{ marginTop:14, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>{W.notIncome}</div>
      </div>

      {!tenant.deposit_returned&&<div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        <SectionTitle>{W.whenTitle}</SectionTitle>
        <div style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.8, marginBottom:14 }}>
          {W.when[0]}{dueDate?<>(<strong style={{ color:'var(--text-primary)' }}>{fD(dueDate)}</strong>){tenant.move_out_date?W.when[1]:''}</>:W.when[2]}{W.when[3]}<strong style={{ color:'var(--text-primary)' }}>{W.when[4]}</strong>{W.when[5]}<strong style={{ color:'var(--text-primary)' }}>{W.when[6]}</strong>{W.when[7]}
        </div>
        <DataRow label={W.heldRow} value={<span style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:600 }}>{fmt(deposit)}</span>}/>
        <DataRow label={W.unpaid} value={<span style={{ color:unpaid>0?'var(--negative)':'var(--text-tertiary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:600 }}>{unpaid>0?feSigned(-unpaid):fmt(0)}</span>}/>
        <DataRow label={W.damages} value={<span style={{ color:chargeable>0?'var(--negative)':'var(--text-tertiary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:600 }}>{chargeable>0?feSigned(-chargeable):fmt(0)}</span>}/>
        <DataRow label={W.net} value={<span style={{ color:'var(--positive)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700, fontSize:15 }}>{fmt(netReturn)}</span>}/>
        <div style={{ marginTop:12, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>{W.netNote}</div>
      </div>}
    </div>
  );
  return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap:16 }}>
      {returnModal}
      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        <SectionTitle>Στοιχεία εγγύησης</SectionTitle>
        <DataRow label="Ποσό εγγύησης" value={<span style={{ color:'var(--accent)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700, fontSize:15 }}>{fmt(deposit)}</span>}/>
        <DataRow label="Τρόπος καταβολής" value={methodLabel}/>
        <DataRow label="Ημερομηνία καταβολής" value={fmtD(tenant.deposit_paid_on)}/>
        <DataRow label="Κατάσταση" value={tenant.deposit_returned?<StatusBadge label="Επεστράφη" color="var(--positive)" bg="var(--positive-dim)"/>:<StatusBadge label="Σε κατοχή" color="var(--accent)" bg="var(--accent-dim)"/>}/>
        {tenant.deposit_returned&&tenant.deposit_return_date&&<DataRow label="Ημερομηνία επιστροφής" value={fmtD(tenant.deposit_return_date)}/>}
        {returnRows}
        {/* Το πλάτος το δίνει το `field`· στο περιτύλιγμα μένει μόνο η απόσταση από τη σειρά από πάνω. */}
        {!tenant.deposit_returned&&deposit>0&&(
          <div style={{ marginTop:14 }}>
            <Btn variant="secondary" field
              onClick={()=>setReturning(true)}>
              Σήμανση ως επιστραμμένη
            </Btn>
          </div>
        )}
        <div style={{ marginTop:14, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
          Η εγγύηση δεν είναι έσοδό σου: δεν μπαίνει στα ακαθάριστα και δεν φορολογείται. Την κρατάς και την επιστρέφεις.
        </div>
      </div>

      {!tenant.deposit_returned&&<div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
        <SectionTitle>Πότε και υπό ποιους όρους επιστρέφεται</SectionTitle>
        <div style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.8, marginBottom:14 }}>
          Η εγγύηση επιστρέφεται στη λήξη της μίσθωσης {dueDate?<>(<strong style={{ color:'var(--text-primary)' }}>{fmtD(dueDate)}</strong>){tenant.move_out_date?', βάσει της ημερομηνίας αποχώρησης':''}</>:'(δεν έχει οριστεί ημερομηνία λήξης/αποχώρησης)'}, μετά από <strong style={{ color:'var(--text-primary)' }}>έλεγχο για φθορές</strong> και <strong style={{ color:'var(--text-primary)' }}>εξόφληση τυχόν εκκρεμών οφειλών</strong>.
        </div>
        <DataRow label="Εγγύηση σε κατοχή" value={<span style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:600 }}>{fmt(deposit)}</span>}/>
        <DataRow label="Εκκρεμή ενοίκια" value={<span style={{ color:unpaid>0?'var(--negative)':'var(--text-tertiary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:600 }}>{unpaid>0?feSigned(-unpaid):fmt(0)}</span>}/>
        <DataRow label="Χρεώσιμες φθορές" value={<span style={{ color:chargeable>0?'var(--negative)':'var(--text-tertiary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:600 }}>{chargeable>0?feSigned(-chargeable):fmt(0)}</span>}/>
        <DataRow label="Καθαρό επιστρεπτέο (εκτίμηση)" value={<span style={{ color:'var(--positive)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700, fontSize:15 }}>{fmt(netReturn)}</span>}/>
        <div style={{ marginTop:12, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
          Ενδεικτικός υπολογισμός βάσει των εκκρεμών ενοικίων και των φθορών που έχεις σημειώσει ως χρεώσιμες στον ενοικιαστή. Ο τελικός συμψηφισμός γίνεται κατά την παράδοση.
        </div>
      </div>}
    </div>
  );
}

// ─── Φθορές & Επισκευές (Damages View) ──────────────────────────────────────────

// ═══════════════════════════════════════════════════════════════════════════
// ΑΝΑΝΕΩΣΗ & ΑΝΑΠΡΟΣΑΡΜΟΓΗ
//
// ΤΟ ΛΑΘΟΣ ΠΟΥ ΔΙΟΡΘΩΘΗΚΕ: η πρόταση ήταν `Math.round(Σ(rent)/n)`, δηλαδή ο ΩΜΟΣ
// μέσος όρος των ενοικίων των συγκρίσιμων και έφευγε σε WhatsApp/Viber/email με
// τη φράση «βάσει του μέσου ενοικίου της περιοχής». Τρία συγκρίσιμα 90 τ.μ. και
// δικό σου 45 τ.μ. → πρότεινε διπλάσιο ενοίκιο σε άλλον άνθρωπο. Το `avgPerSqm`
// υπολογιζόταν, εμφανιζόταν και δεν χρησιμοποιούνταν πουθενά.
//
// ΤΩΡΑ: μέση τιμή ανά τ.μ. × τα τ.μ. ΤΟΥ ΔΙΚΟΥ ΣΟΥ ακινήτου. Χωρίς τ.μ. — δικά σου
// ή των συγκρίσιμων — καμία πρόταση αγοράς: μένει μόνο η νομική βάση.
// ═══════════════════════════════════════════════════════════════════════════

export function RenewalView({ tenant, userId, comps, sqm }:{ tenant:Tenant; userId:string; comps:RentComp[]; sqm:number|null }) {
  // Τα αγγλικά της ανανέωσης, ή `null` στα ελληνικά. Το κείμενο της πρότασης
  // μένει ελληνικό: το διαβάζει ο ενοικιαστής.
  const E=useAppEn('tenants');
  const N=E?.renewal;
  const S=useAppEn('shell');
  const rent=tenant.monthly_rent||0;
  const rentComps=comps.filter(c=>(c.listing_type||'rent')==='rent'&&(c.rent||0)>0);
  // Τιμή ανά τ.μ. ανά αγγελία: από τη στήλη αν υπάρχει, αλλιώς ενοίκιο/τ.μ. της ίδιας
  // αγγελίας. Αγγελία χωρίς τ.μ. ΔΕΝ μπαίνει στον μέσο όρο ανά τ.μ.
  const perSqmValues=rentComps
    .map(c=>(c.rent_per_sqm&&c.rent_per_sqm>0)?c.rent_per_sqm:((c.sqm&&c.sqm>0&&c.rent)?c.rent/c.sqm:0))
    .filter(v=>v>0);
  const avgPerSqm=perSqmValues.length?perSqmValues.reduce((a,v)=>a+v,0)/perSqmValues.length:0;
  const compSqms=rentComps.map(c=>c.sqm||0).filter(v=>v>0);
  const variance=compsVarianceWarning(compSqms, sqm, N);
  // Η πρόταση αγοράς υπάρχει ΜΟΝΟ όταν ξέρουμε και τα δικά μας τ.μ. και τιμή ανά τ.μ.
  const marketRent=(sqm&&sqm>0&&avgPerSqm>0)?avgPerSqm*sqm:0;
  const hasMarket=marketRent>0;
  const marketDiff=hasMarket?rent-marketRent:0;
  const marketDiffPct=hasMarket&&marketRent>0?(marketDiff/marketRent)*100:0;
  // Ο ίδιος δείκτης με την αναπροσαρμογή: ο τελευταίος δημοσιευμένος δωδεκάμηνος.
  const idxNow=rentIndexFor(athensMonth());
  const cpiPct=idxNow?idxNow.pct:null;
  const legalNew=cpiPct!==null?rent*(1+cpiPct/100):null;
  // ΤΟ ΟΡΙΟ ΤΗΣ ΕΠΑΓΓΕΛΜΑΤΙΚΗΣ ΜΙΣΘΩΣΗΣ ΙΣΧΥΕΙ ΚΑΙ ΕΔΩ (άρθρο 96 ν. 5007/2022, rentAdjustment.ts). Η
  // πρόταση έγραφε 1.265,00€ δίπλα στον υπολογιστή που σταματούσε στα 1.236,52€.
  const cap=rentCapPct({ leaseCategory:tenant.lease_category, leaseStart:tenant.lease_start, effectiveDate:todayISO() });
  const capped=(v:number)=>cap===null?v:Math.min(v,computeRentAdjustment({ currentRent:rent, method:'percent', percent:cap, capPct:cap }).newRent);
  // Η πρόταση που ΦΕΥΓΕΙ σε άλλον άνθρωπο: αγορά αν υπάρχει βάση, αλλιώς ΔΤΚ, αλλιώς τίποτα.
  const suggested=hasMarket?capped(Math.round(marketRent)):(legalNew!==null?capped(Math.round(legalNew)):null);
  const hitCap=cap!==null&&suggested!==null&&suggested<Math.round(hasMarket?marketRent:legalNew??0);
  const basis=hitCap
    ?RENT_WORDS.capBasis(fp(cap))
    :hasMarket
    ?`βάσει της μέσης τιμής ${fmt(avgPerSqm)}/τ.μ. στην περιοχή επί τα ${fn(sqm||0)} τ.μ. του ακινήτου`
    :`βάσει της ${idxNow?'':'δωδεκάμηνης '}μεταβολής του ΔΤΚ${idxNow?` για το δωδεκάμηνο ${indexPeriodLabel(idxNow.ym)}`:''}`;
  const phoneDigits=msgDigits(tenant.phone);
  const proposalText=suggested!==null
    ?`Πρόταση ανανέωσης μίσθωσης. Τρέχον μηνιαίο μίσθωμα ${fmt(rent)}. Προτεινόμενο νέο μίσθωμα ${fmt(suggested)}, ${basis}. Παραμένω στη διάθεσή σας για συζήτηση.`
    :'';

  return (
    <div>
      {/* Δύο βάσεις πρότασης: ΔΤΚ και αγορά/περιοχή */}
      {/* ΤΟ ΚΑΤΩΦΛΙ ΕΙΝΑΙ 380, ΟΧΙ 260. ΜΕΤΡΗΘΗΚΕ στον πάγκο, μέσα στο πλαϊνό
          φύλλο του ντοσιέ (size xl: min(980, οθόνη) με γέμισμα 24 ανά πλευρά),
          οπότε το πλέγμα παίρνει οθόνη μείον 49, με ταβάνι 931.
          ΜΕ ΚΑΤΩΦΛΙ 260 έσπαγε σε δύο στήλες ήδη από πλέγμα 536 (οθόνη 585) με
          στήλες των 260: 121 εικονοστοιχεία ΛΙΓΟΤΕΡΑ ανά κάρτα από το τηλέφωνο
          των 430, που δίνει μία στήλη 381. Η ζώνη όπου η μεγαλύτερη οθόνη
          έδινε στενότερη κάρτα ήταν 585 έως 826· στα 768 έβγαζε δύο στήλες των
          351,5 σε δύο πάνελ με σειρές ετικέτα-τιμή. ΜΕ 380 το σπάσιμο πέφτει
          σε πλέγμα 776 (οθόνη 825). Μετρημένα: 320/390/430 αμετάβλητα με μία
          στήλη · 768 μία στήλη 719 · 834 δύο των 384,5 αμετάβλητο · 1024 έως
          1440 δύο των 457,5 αμετάβλητο. Κόστος: το ύψος του πλέγματος στα 768
          πάει από 250,5 σε 377 · το ύψος κύλισης του φύλλου από 4634 σε 4761. */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap:16, marginBottom:16 }}>
        <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
          <SectionTitle>{N?N.cpiTitle:'Με βάση τον ΔΤΚ'}</SectionTitle>
          <DataRow label={N?N.current:'Τρέχον μίσθωμα'} value={<span style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700 }}>{fmt(rent)}</span>}/>
          {legalNew!==null&&cpiPct!==null
            ?<DataRow label={E&&N?N.withCpi(idxNow?E.adjust.monthYear(idxNow.ym):'',`${cpiPct>=0?'+':''}${fpSigned(cpiPct)}`):`Με ΔΤΚ ${idxNow?indexMonthLabel(idxNow.ym):''} (${cpiPct>=0?'+':''}${fpSigned(cpiPct)})`} value={<span style={{ color:'var(--accent)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700 }}>{fmt(legalNew)}</span>}/>
            :<DataRow label={N?N.cpiLabel:'Με ΔΤΚ'} value={N?N.noIndex:'δεν υπάρχει επιβεβαιωμένος δείκτης'}/>}
          {/* ΤΡΕΙΣ ΓΡΑΜΜΕΣ ΟΡΙΣΜΟΥ ΣΕ ΣΤΗΛΗ 409. Το πάνελ δίνει 333 ωφέλιμα στα 430
              της οθόνης και 409 στα 1024 (στήλη 457,5 μείον 48 γέμισμα): τα ~200
              γράμματα στα 11 πιάνουν τρεις με τέσσερις γραμμές. Στοίχιση πέρα
              πέρα με τα ενωτικά του hy(), που διασχίζει και το στοιχείο έμφασης χωρίς
              να το πειράξει. Το ίδιο λεκτικό της πηγής πάει και στο έγγραφο PDF από
              άλλο σημείο κλήσης — εκεί δεν μπαίνει ενωτικό. */}
          <div className="po-just" style={{ marginTop:10, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
            {E&&N?<>{N.cpiNote[0]}<strong>{N.cpiNote[1]}</strong>{N.cpiNote[2]}{E.adjust.source(cpiConfirmedDate())}.</>:hy(<>Ετήσια αναπροσαρμογή βάσει ΔΤΚ, <strong>εφόσον προβλέπεται στη σύμβαση</strong>. Δεν είναι πλαφόν: για το 2026 δεν ισχύει γενικό κρατικό όριο στα ενοίκια κατοικίας. {cpiConfirmedLabel()}.</>)}
          </div>
        </div>
        <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)' }}>
          <SectionTitle>{N?N.marketTitle:'Με βάση την αγορά / περιοχή'}</SectionTitle>
          {hasMarket?(
            <>
              <DataRow label={N?N.avg(perSqmValues.length):`Μέση τιμή ανά τ.μ. (${fn(perSqmValues.length)} συγκρίσιμα)`} value={<span style={{ fontFamily:T.font.num, fontVariantNumeric:'tabular-nums' }}>{fmt(avgPerSqm)}</span>}/>
              <DataRow label={N?N.mine(fn(sqm||0)):`× ${fn(sqm||0)} τ.μ. δικά σου`} value={<span style={{ color:'var(--accent)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700 }}>{fmt(marketRent)}</span>}/>
              <DataRow label={N?N.gap:'Απόκλιση τρέχοντος'} value={<span style={{ color:marketDiff>0?'var(--positive)':marketDiff<0?'var(--warning)':'var(--text-secondary)', fontFamily:T.font.num, fontVariantNumeric:'tabular-nums', fontWeight:700 }}>{marketDiff>0?'+':''}{feSigned(marketDiff)} ({fpSigned(marketDiffPct)})</span>}/>
              {variance&&<div style={{ marginTop:12 }}><AlertBar text={variance} level="warning"/></div>}
              <div style={{ marginTop:10, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, lineHeight:1.6 }}>
                {N?(marketDiff<0?N.below:N.above):marketDiff<0?'Το τρέχον μίσθωμα είναι κάτω από την εκτίμηση της περιοχής για το μέγεθος. Οποιαδήποτε αύξηση σε ενεργή μίσθωση κατοικίας γίνεται μόνο με όρο αναπροσαρμογής ή νέα συμφωνία.':'Το τρέχον μίσθωμα είναι στο ή πάνω από την εκτίμηση της περιοχής για το μέγεθος.'}
              </div>
            </>
          ):(
            /* ΤΡΕΙΣ ΓΡΑΜΜΕΣ ΜΕΣΑ ΣΕ 361. Το κείμενο του InfoBanner παίρνει τη στήλη
               μείον 32 γέμισμα, 6 κουκκίδα και 10 κενό: 285 στα 430 της οθόνης,
               361 στα 1024. Τα ~230 γράμματα στα 11 δίνουν τρεις με τέσσερις
               γραμμές με ριγμένη δεξιά άκρη, μέσα σε πλαίσιο με ίσιες πλευρές.
               Η κλάση πάει στο κείμενο μέσω του className που δέχεται πλέον το
               InfoBanner, όχι σε δικό μας περιτύλιγμα που θα έσπαγε τον τόνο. */
            <InfoBanner tone="info" className="po-just">
              {N?<>{rentComps.length===0?N.noComps(S?S.nav.roi:navLabel('roi')):!sqm||sqm<=0?N.noSqm(rentComps.length):N.compsNoSqm(rentComps.length)}{N.untilThen}</>:hy(<>
                {rentComps.length===0
                  ?`Δεν υπάρχουν καταχωρημένα συγκρίσιμα ενοίκια για την περιοχή, οπότε δεν προτείνουμε ποσό. Τι πιάνει η περιοχή το βλέπεις στην καρτέλα «${navLabel('roi')}».`
                  :!sqm||sqm<=0
                    ?`Υπάρχουν ${fn(rentComps.length)} συγκρίσιμα, αλλά το ακίνητο δεν έχει καταχωρημένα τ.μ. Χωρίς τα δικά σου τ.μ. ο μέσος όρος της περιοχής δεν λέει τίποτα για το δικό σου ακίνητο, οπότε δεν προτείνουμε ποσό.`
                    : `Τα ${fn(rentComps.length)} συγκρίσιμα δεν έχουν τ.μ., οπότε δεν βγαίνει τιμή ανά τ.μ. Χωρίς αυτήν, ο ωμός μέσος όρος θα σύγκρινε ανόμοια ακίνητα.`}
                {' '}Έως τότε, χρησιμοποίησε την πρόταση με βάση τον νόμο (ΔΤΚ).
              </>)}
            </InfoBanner>
          )}
        </div>
      </div>

      {/* Πρόταση ανανέωσης προς αποστολή */}
      <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.card, padding:'clamp(16px, 4vw, 24px)', marginBottom:16 }}>
        <SectionTitle>{N?N.proposal:'Πρόταση ανανέωσης προς αποστολή'}</SectionTitle>
        {suggested===null?(
          N?<InfoBanner tone="neutral">{N.noBasis}</InfoBanner>:<InfoBanner tone="neutral">Δεν υπάρχει βάση για πρόταση ποσού: ούτε τιμή ανά τ.μ. από συγκρίσιμα, ούτε επιβεβαιωμένος ΔΤΚ. Δώσε ποσοστό στον υπολογιστή πιο κάτω για να συντάξεις ειδοποίηση.</InfoBanner>
        ):(
          <>
            <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', borderRadius:T.radius.inner, padding:'14px 16px', fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily:T.font.sans, lineHeight:1.7, marginBottom:14 }} lang={N?'el':undefined}>{proposalText}</div>
            {N&&<div style={{ fontSize:'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily:T.font.sans, margin:'-6px 0 12px' }}>{N.greekNote}</div>}
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' as const }}>
              {/* Ιδια σειρά, ίδια όψη: οι τρεις προορισμοί κρατούν το `href` του Btn
                  ώστε να μη μείνουν χαμηλότεροι από το κουμπί της αντιγραφής. */}
              {tenant.phone&&<Btn variant="secondary" href={whatsappLink(phoneDigits,proposalText)} newTab>WhatsApp</Btn>}
              {tenant.phone&&<Btn variant="secondary" href={viberLink(proposalText)} newTab>Viber</Btn>}
              <Btn variant="secondary" onClick={async()=>{ if(await copyText(proposalText)) notifyOk(E?E.pay.textCopied:'Το κείμενο αντιγράφηκε'); else notifyError(E?E.pay.textCopyFail:'Δεν έγινε η αντιγραφή. Επίλεξε και αντίγραψε το κείμενο χειροκίνητα.'); }}>{N?N.copy:'Αντιγραφή'}</Btn>
              {tenant.email&&<Btn variant="secondary" href={`mailto:${tenant.email}?subject=${encodeURIComponent('Πρόταση ανανέωσης μίσθωσης')}&body=${encodeURIComponent(proposalText)}`}>{N?N.email:'Ηλεκτρονικό ταχυδρομείο'}</Btn>}
            </div>
          </>
        )}
      </div>

      {/* Πλήρης υπολογιστής ΔΤΚ + εκτύπωση ειδοποίησης */}
      <RentAdjustView tenant={tenant} userId={userId}/>
    </div>
  );
}
