'use client';

// ═══════════════════════════════════════════════════════════════════════════
// JournalExport — Λογιστικό handoff (P2). Χτίζει από τα έσοδα/έξοδα της περιόδου
// ισοσκελισμένο double-entry ημερολόγιο (lib/accounting/journal) και:
//   • το εξάγει σε γενικό journal CSV (ελληνική μορφή), QuickBooks, ή Xero,
//   • δείχνει Ισοζύγιο (trial balance) + audit-grade tie-out (Χρέωση = Πίστωση,
//     Ενεργητικό = Καθαρή θέση) ώστε ο λογιστής να «κλείνει» με σιγουριά.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import * as properties from '@/lib/data/properties';
import * as loanStore from '@/lib/data/loans';
import * as rentStore from '@/lib/data/rent';
import * as expenseStore from '@/lib/data/expenses';
import * as stayStore from '@/lib/data/stays';
import { declarableGrossOrTotal } from '@/lib/clients/stayAmounts';
import { STAY_CHANNEL_LABELS, type StayChannel } from '@/lib/clients/clients';
import { derivedPlatformFees, monthsWithOwnPlatformFee, type TaxStay } from '@/lib/tax/shortTermTax';
import { T, TT, Btn, Badge, Modal, ChipToggle, LinkBtn } from '@/components/Theme';
import PropertyPicker from './PropertyPicker';
import { CustomSelect } from './UIComponents';
import {
  buildJournal, journalTotals, trialBalance, journalToCsv, auditJournal,
  type JournalFormat, type IncomeRec, type ExpenseRec, type JournalAudit, type LoanPaymentRec,
} from '@/lib/accounting/journal';
import { downloadJournalWorkbook, downloadAccountantFile } from './sheets';
import { epsilonFastImport } from '@/lib/accounting/exportFormats';
import { annuityMonthly } from '@/lib/loans/recommend';
import { askCta } from '@/lib/assistant/identity';
import { askAssistant } from './AssistantStrip';
import { MONTHS_NOM } from '@/lib/core/months';
import { downloadCsv } from '@/lib/core/download';
import { failed } from '@/lib/core/dbError';
import { monthEndIso } from '@/lib/core/time';
import { roundHalfUp } from '@/lib/core/money';
import { ownershipPctOf } from '@/lib/accounting/taxpayerIncome';
import { ownExpense, ownLoanPayment, ownPart } from '@/lib/accounting/journalShare';
import { useAppEn } from '@/lib/i18n/appEn';

// Δόση δανείου (από περιγραφή/κατηγορία εξόδου) — ελληνικά & αγγλικά.
const LOAN_RE = /δάνει|δόσ\w*\s*δάν|τοκοχρε|χρεολ|loan|installment|mortgage|στεγαστ/i;
interface LoanRow { property_id: string | null; loan_amount: number | null; rate_type: string | null; fixed_rate: number | null; euribor: number | null; spread: number | null; years: number | null; start_date: string | null }
interface ExpRow { property_id: string | null; date: string; amount: number | string | null; category: string | null; description: string | null; paid_by?: string | null; share_percent?: number | null }
type StayRow = TaxStay & { property_id?: string | null };
const loanAnnualRate = (l: LoanRow) => l.rate_type === 'variable' ? (Number(l.euribor || 0) + Number(l.spread || 0)) : Number(l.fixed_rate || 0);
// Τόκος της δόσης = υπόλοιπο κεφαλαίου πριν τη δόση × μηνιαίο επιτόκιο (clamped στο ποσό).
function loanInterestForPayment(l: LoanRow, isoDate: string, payment: number): number {
  const principal = Number(l.loan_amount || 0), years = Number(l.years || 0), annual = loanAnnualRate(l);
  if (!principal || !annual || !years) return 0;
  const r = annual / 100 / 12, n = years * 12;
  const pay = annuityMonthly(principal, annual, years);
  let t = 0;
  if (l.start_date) { const s = new Date(l.start_date), d = new Date(isoDate); t = Math.max(0, (d.getUTCFullYear() - s.getUTCFullYear()) * 12 + (d.getUTCMonth() - s.getUTCMonth())); }
  t = Math.min(t, Math.max(0, n - 1));
  const g = Math.pow(1 + r, t);
  const balBefore = principal * g - pay * ((g - 1) / r); // υπόλοιπο πριν τη δόση t+1
  return Math.max(0, Math.min(payment, roundHalfUp(balBefore * r, 2)));
}

type ExportFormat = JournalFormat | 'excel' | 'epsilon';
interface Prop { id: string; name: string; ownership?: number | string | null }
const FORMATS: { key: ExportFormat; label: string; hint: string; ext: string }[] = [
  { key: 'excel', label: 'Excel', hint: 'Πλήρες βιβλίο', ext: 'xlsx' },
  // Το φύλλο «Εγγραφές / Άρθρα» του Fast Import, με τα ονόματα πεδίων του
  // εγχειριδίου της Epsilon (lib/accounting/exportFormats.ts `epsilonFastImport`).
  { key: 'epsilon', label: 'Epsilon Net', hint: 'Fast Import (Excel)', ext: 'xlsx' },
  // ΓΕΝΙΚΟ CSV ΚΑΙ ΟΧΙ «SoftOne / Epsilon». Το αρχείο είναι ελληνικό ημερολόγιο
  // άρθρων με «;» και κόμμα στα δεκαδικά. Δεν έχει ελεγχθεί σε εισαγωγή κανενός
  // από τα δύο προγράμματα, άρα το όνομά τους δεν μπαίνει στην επιλογή.
  { key: 'generic', label: 'Γενικό CSV', hint: 'Ημερολόγιο άρθρων', ext: 'csv' },
  { key: 'quickbooks', label: 'QuickBooks', hint: 'Journal Entry', ext: 'csv' },
  { key: 'xero', label: 'Xero', hint: 'Manual Journal', ext: 'csv' },
];
const eur = (n: number) => `${(n || 0).toLocaleString('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}€`;

export default function JournalExport({ open, onClose, userId, supabase }: {
  open: boolean; onClose: () => void; userId: string; supabase: SupabaseClient;
}) {
  // Τα αγγλικά του παραθύρου, ή `null` στα ελληνικά. Τα αρχεία, τα ονόματα των
  // λογαριασμών και οι έλεγχοι του lib/accounting/journal.ts μένουν ελληνικά.
  const J = useAppEn('accounting')?.journal
  const JX = useAppEn('errors')
  const nowYear = new Date().getFullYear();
  const [props, setProps] = useState<Prop[]>([]);
  const [propIds, setPropIds] = useState<Set<string>>(new Set());
  const [year, setYear] = useState(nowYear);
  const [month, setMonth] = useState(0);
  const [format, setFormat] = useState<ExportFormat>('excel');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [preview, setPreview] = useState<ReturnType<typeof trialBalance> | null>(null);
  const [totals, setTotals] = useState<{ debit: number; credit: number; balanced: boolean } | null>(null);
  const [audit, setAudit] = useState<JournalAudit | null>(null);
  const [showChecks, setShowChecks] = useState(false);
  // Το ισοζύγιο μαζεύεται από default· ανοίγει με «Έλεγχος ισοζυγίου» (καθαρή εικόνα).
  const [showBalance, setShowBalance] = useState(false);

  // Το κουμπί ανοίγει τη Νόα με προ-συμπληρωμένη ερώτηση για το εύρημα
  // και κλείνει το modal ώστε να φανεί ο βοηθός.
  const askAboutCheck = (c: { label: string; detail: string; fix?: string }) => {
    // Προ-συμπλήρωση χωρίς αποστολή: η διατύπωση αφορά συγκεκριμένο εύρημα και
    // ο χρήστης συχνά θέλει να προσθέσει το δικό του «γιατί» πριν τη στείλει.
    askAssistant(`Στο λογιστικό ημερολόγιο, στον έλεγχο «${c.label}»: ${c.detail}${c.fix ? ` (${c.fix})` : ''} Εξήγησέ μου απλά τι σημαίνει και πώς το διορθώνω.`);
    onClose();
  };

  // Η ΣΗΜΑΙΑ ΦΟΡΤΩΣΗΣ ΜΠΑΙΝΕΙ ΜΕΣΑ ΣΤΗΝ ΑΛΥΣΙΔΑ, ΟΧΙ ΠΡΙΝ ΑΠΟ ΑΥΤΗΝ. Γραμμένη
  // στο σώμα του effect, προκαλεί δεύτερη απόδοση ΠΡΙΝ καν ξεκινήσει το αίτημα.
  // Μέσα στην ασύγχρονη συνάρτηση κάνει την ίδια δουλειά, χωρίς την επιπλέον
  // απόδοση και σταματά να ενοχλεί τον κανόνα set-state-in-effect.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      setLoading(true);
      const ps = await properties.list<Prop>(supabase, userId, { columns: 'id,name,ownership', orderBy: 'name' });
      if (!alive) return;
      setProps(ps); setPropIds(prev => prev.size ? prev : new Set(ps.map(p => p.id))); setLoading(false);
    })();
    return () => { alive = false; };
  }, [open, userId, supabase]);

  const yearsAvail = useMemo(() => Array.from({ length: 7 }, (_, i) => nowYear - i), [nowYear]);
  const selIds = useMemo(() => props.filter(p => propIds.has(p.id)).map(p => p.id), [props, propIds]);

  // Η προεπισκόπηση ακυρώνεται μόλις αλλάξει η περίοδος ή τα ακίνητα: αλλιώς ο
  // χρήστης βλέπει σύνολα άλλου μήνα κάτω από επιλογή αυτού. Ήταν effect, άρα
  // έτρεχε και στο άνοιγμα του παραθύρου, μηδενίζοντας τέσσερα ήδη μηδενικά
  // πεδία και σε κάθε αλλαγή απέδιδε την οθόνη δύο φορές — μία με τα παλιά
  // σύνολα δίπλα στη νέα περίοδο.
  const scope = `${year}\u0000${month}\u0000${[...propIds].sort().join(',')}`;
  const [lastScope, setLastScope] = useState(scope);
  if (scope !== lastScope) {
    setLastScope(scope);
    setPreview(null); setTotals(null); setAudit(null); setShowChecks(false);
  }

  const periodLabel = month === 0 ? `${year}` : `${MONTHS_NOM[month - 1]} ${year}`;

  // Άντληση + χτίσιμο ημερολογίου (κοινό για preview & download).
  const gather = async () => {
    const nameById = new Map(props.filter(p => propIds.has(p.id)).map(p => [p.id, p.name]));
    // Κάθε ποσό στο μερίδιο του υπόχρεου, όπως στο πακέτο (lib/accounting/journalShare.ts).
    const pcts = new Map(props.map(p => [p.id, ownershipPctOf(p)]));
    const pctOf = (id: string | null | undefined) => pcts.get(String(id ?? '')) ?? 100;
    const from = `${year}-${String(month || 1).padStart(2, '0')}-01`;
    const to = month > 0 ? monthEndIso(year, month) : `${year}-12-31`;
    const [rentRes, expRes, loanRes, stayRes] = await Promise.all([
      // ΧΩΡΙΣ ΦΙΛΤΡΟ ΠΕΡΙΟΔΟΥ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ ΚΑΙ ΓΙ' ΑΥΤΟ ΥΠΑΡΧΕΙ ΛΟΓΟΣ.
      // Το `period_year` λέει ΤΙ ΜΗΝΑ αφορά η δόση, όχι πότε εισπράχθηκε. Το
      // ημερολόγιο είναι ταμειακό: κρατά ό,τι μπήκε στο ταμείο μέσα στην
      // περίοδο. Το ενοίκιο Δεκεμβρίου που πληρώθηκε τον Ιανουάριο ανήκει στον
      // Ιανουάριο και το φιλτράρισμα γίνεται με τον έναν κανόνα του
      // lib/data/rent.ts. Οι στήλες είναι έξι αριθμοί ανά δόση: δώδεκα γραμμές
      // τον χρόνο ανά ακίνητο δεν είναι φορτίο που αξίζει λάθος βιβλίο.
      rentStore.ofPropertiesWithError(supabase, selIds, `property_id,${rentStore.LEDGER_COLUMNS}`, userId, { paid: true }),
      expenseStore.inRangeWithError(supabase, selIds, from, to, 'property_id,date,amount,category,description,paid_by,share_percent'),
      loanStore.ofUserWithError(supabase, userId),
      // ΟΙ ΔΙΑΜΟΝΕΣ ΕΡΧΟΝΤΑΙ ΑΠΟ ΟΛΟ ΤΟ ΧΑΡΤΟΦΥΛΑΚΙΟ ΚΑΙ ΚΟΒΟΝΤΑΙ ΕΔΩ.
      // Το `client_stays.property_id` είναι nullable (baseline:1882): ερώτημα
      // με `.in(property_id, …)` θα άφηνε έξω τις ιστορικές γραμμές χωρίς
      // ακίνητο. Οι στήλες είναι οι PORTFOLIO_COLUMNS και όχι σκέτο `total`:
      // το ωμό total είναι το payout, όχι το δηλωτέο ακαθάριστο (stays.ts:8-17).
      stayStore.ofUserWithError<StayRow>(supabase, userId, stayStore.PORTFOLIO_COLUMNS),
    ]);
    // Ημερολόγιο χωρίς τα έσοδα ή τους τόκους που δεν διαβάστηκαν βγαίνει
    // «ισοσκελισμένο» και λάθος. Το σφάλμα πέφτει στο `catch` του καλούντα.
    const bad = rentRes.error ?? expRes.error ?? loanRes.error ?? stayRes.error;
    if (bad) throw bad;
    const rentData = rentRes.rows, expData = expRes.rows, loanData = loanRes.views, stayData = stayRes.rows;
    type RentRow = rentStore.BookableRent & { property_id: string | null };
    const incomes: IncomeRec[] = rentStore.collectedIn((rentData || []) as RentRow[], year, month).map(r => ({
      date: rentStore.bookDate(r),
      amount: ownPart(Number(r.amount) || 0, pctOf(r.property_id)), property: r.property_id ? nameById.get(r.property_id) : undefined,
    }));

    // ── ΤΟ ΕΣΟΔΟ ΤΗΣ ΒΡΑΧΥΧΡΟΝΙΑΣ, ΠΟΥ ΕΛΕΙΠΕ ΟΛΟΚΛΗΡΟ ──────────────────────
    // Το gather() έφερνε μόνο rent_payments. Ο χρήστης με 210 διαμονές και
    // μηδέν μισθώματα κατέβαζε ημερολόγιο με τα έξοδα μόνο: πιστωτικό υπόλοιπο
    // στον 38, καμία γραμμή 71.04 και από κάτω «Ισοσκελισμένο και πλήρες».
    //
    // Το ποσό είναι το ΔΗΛΩΤΕΟ ΑΚΑΘΑΡΙΣΤΟ (declarableGrossOrTotal), όχι το ωμό
    // total: η διαφορά είναι η προμήθεια και το τέλος ανθεκτικότητας.
    // Το κόψιμο γίνεται στην ΑΦΙΞΗ, όπως στο lib/data/stays.ts:53-56.
    const prefix = month > 0 ? `${year}-${String(month).padStart(2, '0')}` : String(year);
    // Διαμονή χωρίς ακίνητο ανήκει στο χαρτοφυλάκιο και μπαίνει ΜΟΝΟ όταν η
    // εξαγωγή καλύπτει όλα τα ακίνητα· σε μερική επιλογή θα φόρτωνε έσοδο σε
    // κέντρο κόστους που ο χρήστης δεν ζήτησε.
    const allSelected = props.length > 0 && nameById.size === props.length;
    const stays = (stayData || []).filter(s => {
      if (!String(s.check_in || '').startsWith(prefix)) return false;
      const pid = s.property_id ? String(s.property_id) : '';
      return pid ? nameById.has(pid) : allSelected;
    });
    for (const s of stays) {
      const amount = ownPart(declarableGrossOrTotal(s), pctOf(s.property_id));
      if (amount <= 0) continue;
      const ch = s.channel ? (STAY_CHANNEL_LABELS[s.channel as StayChannel] || s.channel) : '';
      incomes.push({
        date: String(s.check_in).slice(0, 10), amount,
        property: s.property_id ? nameById.get(String(s.property_id)) : undefined,
        description: ch ? `Κράτηση ${ch}` : 'Κράτηση',
      });
    }

    // Χωρίζουμε τα έξοδα-δόσεις δανείου από τα κανονικά έξοδα, ώστε να καταχωρηθούν
    // διπλογραφικά σωστά (τόκοι 65 + χρεολύσιο 45), όχι σαν απλό έξοδο.
    const loans = (loanData || []) as LoanRow[];
    const loanFor = (propId: string | null): LoanRow | undefined =>
      loans.find(l => l.property_id && l.property_id === propId) || (loans.length === 1 ? loans[0] : undefined);
    const isLoan = (e: ExpRow) => LOAN_RE.test(`${e.category || ''} ${e.description || ''}`);

    const expenses: ExpenseRec[] = [];
    const loanPayments: LoanPaymentRec[] = [];
    for (const e of (expData || []) as ExpRow[]) {
      const amount = Number(e.amount) || 0;
      const property = e.property_id ? nameById.get(e.property_id) : undefined;
      if (amount && isLoan(e)) {
        const loan = loanFor(e.property_id);
        const interest = loan ? loanInterestForPayment(loan, e.date, amount) : 0;
        loanPayments.push({ date: e.date, ...ownLoanPayment({ ...e, amount }, interest, pctOf(e.property_id)), description: e.description || 'Δόση δανείου', property });
      } else {
        const own = ownExpense({ ...e, amount }, pctOf(e.property_id));
        // Ό,τι πλήρωσε ο ενοικιαστής δεν είναι άρθρο του ιδιοκτήτη.
        if (own !== 0 || amount === 0) expenses.push({ date: e.date, amount: own, category: e.category ?? undefined, description: e.description ?? undefined, property });
      }
    }

    // Η ΠΡΟΜΗΘΕΙΑ ΤΗΣ ΠΛΑΤΦΟΡΜΑΣ ΕΙΝΑΙ ΔΑΠΑΝΗ ΤΗΣ ΙΔΙΑΣ ΚΡΑΤΗΣΗΣ. Χωρίς αυτήν
    // το ημερολόγιο έγραφε το ακαθάριστο ως είσπραξη και ο 38 έδειχνε χρήματα
    // που δεν μπήκαν ποτέ. Ο κανόνας ζει στο lib/tax/shortTermTax.ts και
    // καλείται ανά διαμονή ώστε η δαπάνη να κρατά το κέντρο κόστους του εσόδου.
    // ΔΕΝ ΔΙΠΛΟΓΡΑΦΕΤΑΙ: αν ο χρήστης έχει ήδη περάσει προμήθεια ως δαπάνη ενός
    // ΜΗΝΑ, η καταχώρησή του υπερισχύει για εκείνον τον μήνα.
    //
    // ΕΔΩ Η ΕΡΩΤΗΣΗ ΗΤΑΝ ΝΑΙ/ΟΧΙ ΓΙΑ ΟΛΗ ΤΗΝ ΠΕΡΙΟΔΟ. Μία καταχωρημένη προμήθεια
    // —του Ιουλίου— έκοβε ΚΑΘΕ παραγόμενη γραμμή της χρονιάς: ο οικοδεσπότης με
    // εξήντα κρατήσεις έχανε τις άλλες πενήντα εννέα, με κέρδος κι φόρο
    // φουσκωμένα. Το σχόλιο έγραφε «ίδιος έλεγχος με το TabAccounting» κι ΔΕΝ
    // ήταν: εκείνο έκρινε ανά μήνα. Ο κανόνας ζει πλέον σε ένα σημείο.
    const ownFeeMonths = monthsWithOwnPlatformFee((expData || []) as ExpRow[]);
    for (const s of stays) {
      const property = s.property_id ? nameById.get(String(s.property_id)) : undefined;
      for (const f of derivedPlatformFees([s], year, ownFeeMonths)) expenses.push({ ...f, amount: ownPart(f.amount, pctOf(s.property_id)), property });
    }
    return buildJournal({ incomes, expenses, loanPayments });
  };

  const applyChecks = (lines: ReturnType<typeof buildJournal>) => {
    setPreview(trialBalance(lines)); setTotals(journalTotals(lines));
    setAudit(auditJournal(lines, { year, month }));
  };

  const doPreview = async () => {
    setErr(''); if (!selIds.length) { setErr(J ? J.pickOne : 'Διάλεξε τουλάχιστον ένα ακίνητο.'); return; }
    setBusy(true);
    try {
      const lines = await gather();
      if (!lines.length) { setErr(J ? J.noLines : 'Δεν υπάρχουν εγγραφές εσόδων/εξόδων για την περίοδο.'); setPreview(null); setTotals(null); setAudit(null); return; }
      applyChecks(lines);
    }
    catch (e) { setErr(J && JX ? JX.failed(J.calcFailed, e) : failed('Ο υπολογισμός δεν ολοκληρώθηκε', e)); }
    finally { setBusy(false); }
  };

  const isXlsx = FORMATS.find(f => f.key === format)?.ext === 'xlsx';
  const download = async () => {
    setErr(''); if (!selIds.length) { setErr(J ? J.pickOne : 'Διάλεξε τουλάχιστον ένα ακίνητο.'); return; }
    setBusy(true);
    try {
      const lines = await gather();
      if (!lines.length) { setErr(J ? J.noLines : 'Δεν υπάρχουν εγγραφές εσόδων/εξόδων για την περίοδο.'); setBusy(false); return; }
      if (format === 'excel') {
        downloadJournalWorkbook({ lines, periodLabel, entityName: 'PROPERWISE', year, month });
      } else if (format === 'epsilon') {
        await downloadAccountantFile(epsilonFastImport({ year, label: month ? MONTHS_NOM[month - 1] ?? '' : '', lines }));
      } else {
        const csv = journalToCsv(lines, format, `PROPERWISE · Ημερολόγιο ${periodLabel}`);
        downloadCsv(csv, `Ημερολόγιο_${format}_${periodLabel}.csv`);
      }
      applyChecks(lines);
    } catch (e) { setErr(J && JX ? JX.failed(J.exportFailed, e) : failed('Η εξαγωγή δεν ολοκληρώθηκε', e)); }
    finally { setBusy(false); }
  };


  const footerInfo = J ? <>{J.props(selIds.length)} · {J.period(year, month)}</> : <>{selIds.length} {selIds.length === 1 ? 'ακίνητο' : 'ακίνητα'} · {periodLabel}</>;
  const footer = (
    <>
      {/* Ήσυχο και όχι δευτερεύον: κάθεται δίπλα στη «Λήψη» χωρίς περίγραμμα, ώστε
          η κύρια ενέργεια της γραμμής να μένει μία. Το `blur` έμεινε — έφευγε το
          δαχτυλίδι μετά το κλικ — αλλά τώρα το ζητά από το ενεργό στοιχείο,
          γιατί το `onClick` του Btn δεν παίρνει γεγονός. */}
      <Btn variant="ghost" onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); doPreview(); }} disabled={busy || !selIds.length}>
        <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
        {J ? (busy ? J.checking : preview ? J.recheck : J.check) : busy ? 'Έλεγχος…' : preview ? 'Επανέλεγχος' : 'Έλεγχος ισοζυγίου'}
      </Btn>
      <Btn variant="primary" onClick={download} disabled={busy || !selIds.length}>{J ? (busy ? J.exporting : isXlsx ? J.getExcel : J.getCsv) : busy ? 'Εξαγωγή…' : (isXlsx ? 'Λήψη Excel' : 'Λήψη CSV')}</Btn>
    </>
  );

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={J ? J.title : 'Λογιστικό ημερολόγιο'}
      subtitle={J ? J.subtitle : 'Διπλογραφικό, έτοιμο για τον λογιστή · Excel · CSV για λογιστικό πρόγραμμα · QuickBooks · Xero'}
      icon={<svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16v16H4z"/><path d="M4 10h16M10 4v16"/></svg>}
      footer={footer} footerInfo={footerInfo}>
      <>
          <div>
            <div style={{ ...TT.label, marginBottom: 8 }}>{J ? J.periodLabel : 'Περίοδος'}</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 120 }}>
                <CustomSelect ariaLabel={J ? J.year : 'Έτος'} value={String(year)} onChange={v => setYear(Number(v))}
                  options={yearsAvail.map(y => ({ value: String(y), label: String(y) }))} />
              </div>
              <div style={{ minWidth: 160 }}>
                <CustomSelect ariaLabel={J ? J.month : 'Μήνας'} value={String(month)} onChange={v => setMonth(Number(v))}
                  options={[{ value: '0', label: J ? J.wholeYear : 'Όλο το έτος' }, ...MONTHS_NOM.map((m, i) => ({ value: String(i + 1), label: J ? J.monthName(i) : m }))]} />
              </div>
            </div>
          </div>

          <div>
            <div style={{ ...TT.label, marginBottom: 8 }}>{J ? J.properties : 'Ακίνητα'}</div>
            <PropertyPicker items={props} selected={propIds} onChange={setPropIds} loading={loading} />
          </div>

          <div>
            <div style={{ ...TT.label, marginBottom: 8 }}>{J ? J.format : 'Μορφή'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
              {FORMATS.map(f => {
                const on = format === f.key;
                return (
                  // ΔΕΝ ΕΙΝΑΙ ΕΝΕΡΓΕΙΑ, ΕΙΝΑΙ ΕΠΙΛΟΓΗ: το `aria-pressed` το λέει πλέον
                  // μόνο του, ενώ πριν η μορφή φαινόταν μόνο με χρώμα. Σχήμα `chip`
                  // και όχι `seg` γιατί τα πλακάκια κάθονται σε πλέγμα χωρίς ράγα,
                  // άρα το καθένα κρατά δικό του περίγραμμα. Το κάθετο γέμισμα και
                  // η αριστερή στοίχιση μένουν στο περιεχόμενο, γιατί το πλακίδιο
                  // είναι δύο γραμμές — τίτλος και επεξήγηση.
                  <ChipToggle key={f.key} on={on} onClick={() => setFormat(f.key)}>
                    <span style={{ minWidth: 0, flex: 1, textAlign: 'left', padding: '9px 0' }}>
                      <span style={{ display: 'block', fontSize: 'var(--fs-base)', fontWeight: T.weight.emphasis, letterSpacing: '-0.01em', color: on ? 'var(--accent)' : 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{J ? J.label[f.key] ?? f.label : f.label}</span>
                      <span style={{ display: 'block', fontSize: 'var(--fs-xs)', fontWeight: 400, color: 'var(--text-tertiary)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{J ? J.hint[f.key] ?? f.hint : f.hint}</span>
                    </span>
                    {on && <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="var(--text-primary)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, alignSelf: 'flex-start', marginTop: 11 }}><path d="M20 6 9 17l-5-5"/></svg>}
                  </ChipToggle>
                );
              })}
            </div>
          </div>

          {/* Ισοζύγιο & έλεγχος */}
          {preview && totals && (
            <div>
              <button onClick={() => setShowBalance(s => !s)} aria-expanded={showBalance} className="acc-toggle acc-row" style={{ marginBottom: showBalance ? 8 : 0 }}>
                <svg aria-hidden="true" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-tertiary)', transform: showBalance ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }}><path d="M9 6l6 6-6 6"/></svg>
                <span style={{ ...TT.label }}>{J ? J.trial : 'Ισοζύγιο'}</span>
                <Badge tone={audit ? (audit.tone === 'positive' ? 'neutral' : audit.tone) : (totals.balanced ? 'neutral' : 'negative')}>{J ? (audit ? (audit.tone === 'positive' ? J.balanced : audit.tone === 'warning' ? J.balancedWarn : J.needsFix) : totals.balanced ? J.balanced : J.mismatch) : audit ? (audit.tone === 'positive' ? 'Ισοσκελισμένο' : audit.tone === 'warning' ? 'Ισοσκελισμένο · προσοχή' : 'Απαιτεί διόρθωση') : (totals.balanced ? 'Ισοσκελισμένο' : 'Ασυμφωνία')}</Badge>
                <span style={{ marginLeft: 'auto', fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, fontWeight: 600 }}>{J ? (showBalance ? J.collapse : J.show) : showBalance ? 'Σύμπτυξη' : 'Προβολή'}</span>
              </button>
              {showBalance && (<>
              {/* ═══ ΤΟ ΙΣΟΖΥΓΙΟ ΕΙΝΑΙ ΠΙΝΑΚΑΣ, ΟΧΙ ΤΡΙΑ ΠΛΕΓΜΑΤΑ ══════════════
                  ΤΙ ΗΤΑΝ. Το `'1fr 120px 120px'` γραμμένο ΤΡΕΙΣ φορές —
                  κεφαλίδα, γραμμές, σύνολα — δηλαδή τρία σημεία να αποκλίνουν
                  για μία στοίχιση. Και για τον αναγνώστη οθόνης το ισοζύγιο
                  ήταν σειρά ασύνδετων κειμένων: ένα ποσό δεν ανακοινωνόταν ποτέ
                  μαζί με τον λογαριασμό του ούτε με τη στήλη «Χρέωση».

                  ΤΙ ΚΑΝΕΙ ΤΩΡΑ. Τα πλάτη ζουν μία φορά σε `<colgroup>` με
                  `.tbl-fixed` ώστε να ισχύσουν, ο λογαριασμός είναι
                  `<th scope="row">`, τα ποσά κελιά `.num` και τα ΣΥΝΟΛΑ
                  `<tfoot>`. Η γωνία περνά από 12 σε 14: είναι η μία γωνία που
                  έχει κάθε πίνακας του προϊόντος. */}
              <div className="po-table-box">
                {/* ΟΙ ΔΥΟ ΣΤΗΛΕΣ ΠΟΣΩΝ ΚΡΑΤΟΥΝ 240 ΣΤΑΘΕΡΑ. Μέσα σε παράθυρο
                    `lg` στα 760 δεν φαίνεται· στο τηλέφωνο, με το παράθυρο να
                    πέφτει στο πλάτος της οθόνης, από τα 320 έμεναν κάτω από 60
                    για το όνομα του λογαριασμού — δηλαδή τρεις χαρακτήρες και
                    αποσιωπητικά. Με ελάχιστο 420 ο πίνακας κυλά οριζόντια αντί
                    να στριμώξει τη στήλη που κουβαλά το νόημα. */}
                <div className="po-scroll-x">
                  <table className="po-table tbl-fixed" style={{ ['--tbl-min' as string]: '420px', ['--tbl-fs' as string]: 'var(--fs-base)' }}>
                    <caption>{J ? J.trialPeriod : 'Ισοζύγιο περιόδου'}</caption>
                    <colgroup>
                      <col />
                      <col style={{ width: 132 }} />
                      <col style={{ width: 132 }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th scope="col">{J ? J.cols[0] : 'ΛΟΓΑΡΙΑΣΜΟΣ'}</th>
                        <th scope="col" className="num">{J ? J.cols[1] : 'ΧΡΕΩΣΗ'}</th>
                        <th scope="col" className="num">{J ? J.cols[2] : 'ΠΙΣΤΩΣΗ'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map(r => (
                        <tr key={r.code}>
                          <th scope="row" style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}><span style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontSize: 12, color: 'var(--text-tertiary)', marginRight: 10 }}>{r.code}</span>{J ? <span lang="el">{r.account}</span> : r.account}</th>
                          <td className="num">{r.debit ? eur(r.debit) : ''}</td>
                          <td className="num">{r.credit ? eur(r.credit) : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      {/* Η `tr.is-total` βάφει τη σκούρα γραμμή ΜΟΝΟ στα `td`. Η
                          κεφαλίδα της γραμμής τη γράφει μόνη της, αλλιώς η
                          γραμμή των συνόλων ξεκινούσε από τη δεύτερη στήλη. */}
                      <tr className="is-total" style={{ background: 'var(--bg-elevated)', fontWeight: 700 }}>
                        <th scope="row" style={{ borderTop: '1px solid var(--border-default)', fontSize: 'var(--fs-xs)', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>{J ? J.cols[3] : 'ΣΥΝΟΛΑ'}</th>
                        <td className="num">{eur(totals.debit)}</td>
                        <td className="num">{eur(totals.credit)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Υπογραφή — αλφάδι ισοσκέλισης (Χρέωση = Πίστωση) */}
              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div style={{ position: 'relative', width: '100%', height: 12 }}>
                  <span style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1.5, transform: 'translateY(-50%)', background: 'var(--border-default)' }} />
                  <span style={{ position: 'absolute', top: '50%', right: '50%', width: 'calc(50% - 7px)', height: 1.5, transform: 'translateY(-50%)', background: totals.balanced ? 'var(--text-tertiary)' : 'var(--negative)' }} />
                  <span style={{ position: 'absolute', top: '50%', left: '50%', width: 'calc(50% - 7px)', height: 1.5, transform: 'translateY(-50%)', background: totals.balanced ? 'var(--text-tertiary)' : 'var(--negative)' }} />
                  <span style={{ position: 'absolute', top: '50%', left: '50%', width: 9, height: 9, transform: 'translate(-50%,-50%) rotate(45deg)', background: 'var(--bg-surface)', border: `1.5px solid ${totals.balanced ? 'var(--text-secondary)' : 'var(--negative)'}` }} />
                </div>
                <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--text-tertiary)' }}>{J ? J.debit : 'Χρέωση'} <span style={{ fontWeight: 700, color: 'var(--text-tertiary)' }}>=</span> {J ? `${J.credit} · ${totals.balanced ? J.balancedLow : J.mismatchLow}` : <>Πίστωση · {totals.balanced ? 'ισοσκελισμένο' : 'ασυμφωνία'}</>}</span>
              </div>
              </>)}

              {audit && (() => {
                const toneVar = audit.tone === 'positive' ? 'var(--border-default)' : audit.tone === 'warning' ? 'var(--warning)' : 'var(--negative)';
                const pass = audit.checks.filter(c => c.status === 'pass').length;
                const warn = audit.checks.filter(c => c.status === 'warn').length;
                const fail = audit.checks.filter(c => c.status === 'fail').length;
                return (
                  <div style={{ marginTop: T.sp.lg }}>
                    {/* Ετυμηγορία — ήρεμη, σαν λογιστής */}
                    <div style={{ paddingLeft: 14, borderLeft: `2px solid ${toneVar}` }}>
                      <div style={{ fontSize: 'var(--fs-base)', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.55 }} lang={J ? 'el' : undefined}>{audit.summary}</div>
                    </div>

                    {/* Αναλυτικοί έλεγχοι — μαζεύουν από default */}
                    <div style={{ marginTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                      <button onClick={() => setShowChecks(s => !s)} aria-expanded={showChecks} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '13px 2px 4px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font.sans, fontSize: 12, color: 'var(--text-secondary)' }}>
                        <svg aria-hidden="true" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-tertiary)', transform: showChecks ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}><path d="M9 6l6 6-6 6"/></svg>
                        {J ? J.checks : 'Αναλυτικοί έλεγχοι'}
                        <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 12, fontWeight: 600 }}>
                          <span style={{ color: 'var(--text-tertiary)' }}>{J ? J.ok(pass) : <>{pass} εντάξει</>}</span>
                          {warn > 0 && <span style={{ color: 'var(--warning-on-container)' }}>{J ? J.warn(warn) : <>{warn} προσοχή</>}</span>}
                          {fail > 0 && <span style={{ color: 'var(--negative)' }}>{J ? J.fail(fail) : <>{fail} σφάλμα</>}</span>}
                        </span>
                      </button>
                      {showChecks && (
                        <div style={{ padding: '4px 0 2px' }}>
                          {audit.checks.map((c, i) => {
                            const isPass = c.status === 'pass';
                            const col = c.status === 'warn' ? 'var(--warning)' : 'var(--negative)';
                            const ink = c.status === 'warn' ? 'var(--warning-on-container)' : 'var(--negative)';
                            return (
                              <div key={c.key} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 14, alignItems: 'start', padding: '11px 2px', borderTop: i ? '1px solid var(--border-subtle)' : 'none' }}>
                                <span style={{ minWidth: 0 }} lang={J ? 'el' : undefined}>
                                  <div style={{ fontSize: 'var(--fs-base)', fontWeight: T.weight.medium, color: 'var(--text-primary)' }}>{c.label}</div>
                                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4, lineHeight: 1.5 }}>{c.detail}</div>
                                  {!isPass && c.fix && (
                                    <>
                                      <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'flex-start', padding: '9px 11px', borderRadius: T.radius.chip, background: 'var(--bg-elevated)' }}>
                                        <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="po-lead-ico" style={{ color: 'var(--text-tertiary)' }}><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/></svg>
                                        <span style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--text-secondary)' }}><b style={{ color: 'var(--text-primary)', fontWeight: T.weight.emphasis }}>{J ? J.suggestion : 'Πρόταση:'}</b> {c.fix}</span>
                                      </div>
                                      {/* Το περιθώριο και η γραμματοσειρά ζουν στο περιτύλιγμα:
                                          ο σύνδεσμος κληρονομεί το `font` και δεν κρατά δική
                                          του θέση, όπως κάθε ενέργεια μέσα σε πρόταση. */}
                                      <div style={{ marginTop: 8, fontSize: 12, fontWeight: 600, fontFamily: T.font.sans }}>
                                        <LinkBtn onClick={() => askAboutCheck(c)}>
                                          <svg aria-hidden="true" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: -2, marginRight: 6 }}><path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15l-1.9-4.1L5.5 9l4.6-1.4z"/></svg>
                                          {askCta()}
                                        </LinkBtn>
                                      </div>
                                    </>
                                  )}
                                </span>
                                <span className="po-lead-ico" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-xs)', fontWeight: 600, ...(isPass ? { color: 'var(--text-tertiary)' } : { color: ink, background: `color-mix(in srgb, ${col} 12%, transparent)`, padding: '3px 10px', borderRadius: T.radius.pill }) }}>
                                  {isPass && <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>}
                                  {J ? J.status[c.status] : c.status === 'pass' ? 'Εντάξει' : c.status === 'warn' ? 'Προσοχή' : 'Σφάλμα'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {err && <div style={{ fontSize: 'var(--fs-base)', color: 'var(--negative)', background: 'var(--negative-soft)', border: '1px solid var(--negative-border)', borderRadius: 10, padding: '10px 14px' }}>{err}</div>}
      </>
    </Modal>
  );
}

