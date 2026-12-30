'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΕΝΟΙΚΙΟ: ΠΛΗΡΩΜΗ ΜΕΣΩ ΤΡΑΠΕΖΑΣ»: ΛΟΓΑΡΙΑΣΜΟΣ, ΑΝΤΙΓΡΑΦΟ ΚΙΝΗΣΗΣ, «ΕΞΟΦΛΗΘΗΚΕ», ΑΠΟΔΕΙΞΗ
// ─────────────────────────────────────────────────────────────────────────
// Τρία πράγματα σε μία κάρτα, στην καρτέλα Ενοικιαστή:
//
//   1. Ο λογαριασμός είσπραξης, μία φορά: IBAN (έλεγχος mod 97, ελληνικός) και
//      δικαιούχος. Από εδώ η πύλη φτιάχνει το QR του ενοικιαστή. Προαιρετικά
//      το κινητό με ενεργό IRIS (lib/rent/iris.ts).
//   2. «Ανέβασε κίνηση τράπεζας»: CSV ή Excel από το e-banking, που διαβάζεται
//      ΜΕΣΑ στη συσκευή. Οσα ταιριάζουν με βεβαιότητα (RF ή ποσό και όνομα,
//      lib/rent/bankMatch.ts) γίνονται αμέσως «Εξοφλήθηκε», με αναίρεση. Τα
//      υπόλοιπα θέλουν ένα πάτημα: «Σωστό» ή ο μήνας που αφορούν· μόνο
//      μήνας με ΙΔΙΟ ποσό. Κίνηση με την αναφορά αλλά άλλο ποσό (μερική
//      πληρωμή) δεν εξοφλεί τίποτα· λέγεται πόσα ήρθαν και πόσα ζητούνταν.
//      Κίνηση που εξόφλησε ήδη δόση σε προηγούμενο ανέβασμα δεν ξαναμετρά.
//   3. Για κάθε εξοφλημένο μήνα, «Απόδειξη»: χαρτί με την κίνηση της τράπεζας.
//
// Οι άλλες κινήσεις του λογαριασμού δεν αποθηκεύονται πουθενά· μένει μόνο η
// γραμμή που εξόφλησε κάθε δόση. Το PROPERWISE δεν κινεί χρήματα: διαβάζει το
// αντίγραφο που ανέβασε ο ίδιος ο ιδιοκτήτης.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAppEn } from '@/lib/i18n/appEn';
import * as rentStore from '@/lib/data/rent';
import * as bankStore from '@/lib/data/rentBank';
import { T, Btn, InfoBanner, fe } from '@/components/Theme';
import { TextInput, CustomSelect as SelectField } from './UIComponents';
import { notify, notifyError } from '@/components/Toast';
import { ibanProblem } from '@/lib/core/iban';
import { beneficiaryFor } from '@/lib/rent/epcQr';
import { irisMobile, irisProblem, IRIS_DAY_MAX } from '@/lib/rent/iris';
import { displayPhone } from '@/lib/core/greek';
import { settleFromBank } from '@/lib/rent/settleFromBank';
import { groupIban } from '@/lib/portal/view';
import { readStatement, type Mapping, type StatementLine } from '@/lib/rent/statement';
import { statementText } from '@/lib/rent/statementFile';
import { MAX_SHEET_BYTES } from '@/lib/core/readSheet';
import { matchStatement, type AmountMismatch, type ExpectedRent, type MatchBy } from '@/lib/rent/bankMatch';
import { rentRf } from '@/lib/rent/reference';
import { proofHtml } from './rentBankProof';
import { openReport } from './reportPdf';
import { setRentDueOccurrencePaid } from './TabTenantHelpers';
import BankConnect, { BANK_ON } from './BankConnect';
import { useReportBranding } from '@/lib/reportBranding';
import { MONTHS_NOM } from '@/lib/core/months';
import { athensToday } from '@/lib/core/time';
import { grDate } from '@/lib/core/format';
import type { Tenant, RentPayment } from './TabTenantTypes';

const UNDO_MS = 8000;
const METHOD = 'Τραπεζική κατάθεση';

interface Pending { p: RentPayment; line: StatementLine; by: MatchBy | 'manual' }

const monthOf = (p: Pick<RentPayment, 'period_month' | 'period_year'>) => `${MONTHS_NOM[p.period_month - 1] ?? ''} ${p.period_year}`;

export default function RentBankPanel({ title = 'Ενοίκιο: πληρωμή μέσω τράπεζας', userId, propertyLabel, tenants, payments, onChanged }: {
  /** «Ενοίκιο: πληρωμή μέσω τράπεζας»· στα αγγλικά το δίνει η καρτέλα (TENANTS_EN.bankCard). */
  title?: string;
  userId: string;
  propertyLabel: string;
  tenants: Tenant[];
  payments: RentPayment[];
  onChanged: () => void;
}) {
  const [supabase] = useState(createClient);
  const B = useAppEn('tenants')?.bank;
  /** Ο μήνας της οθόνης. Η απόδειξη κρατά το ελληνικό `monthOf`. */
  const monthOn = (p: Pick<RentPayment, 'period_month' | 'period_year'>) => (B ? B.month(p.period_month, p.period_year) : monthOf(p));
  const branding = useReportBranding(userId);
  const fileRef = useRef<HTMLInputElement>(null);
  const nameOf = useMemo(() => new Map(tenants.map(t => [t.id, t.full_name || ''])), [tenants]);
  const tenantIban = tenants.find(t => t.rent_iban)?.rent_iban || '';

  // ── 1. Ο λογαριασμός είσπραξης ───────────────────────────────────────────
  const [payee, setPayee] = useState<bankStore.Payee | null | undefined>(undefined);
  const [edit, setEdit] = useState(false);
  const [iban, setIban] = useState('');
  const [name, setName] = useState('');
  const [iris, setIris] = useState('');
  const [payeeErr, setPayeeErr] = useState('');
  const [savingPayee, setSavingPayee] = useState(false);
  useEffect(() => {
    let live = true;
    void bankStore.payee(supabase, userId).then(({ data }) => { if (live) setPayee(data); });
    return () => { live = false; };
  }, [supabase, userId]);
  const startEdit = () => { setIban(payee?.iban || tenantIban); setName(payee?.beneficiary || ''); setIris(displayPhone(payee?.iris_phone)); setPayeeErr(''); setEdit(true); };
  const savePayee = async () => {
    const bad = ibanProblem(iban);
    if (bad) { setPayeeErr(B ? B.ibanBad : bad); return; }
    if (!name.trim()) { setPayeeErr(B ? B.payeeMissing : 'Γράψε το όνομα του δικαιούχου, όπως είναι στην τράπεζα.'); return; }
    const badIris = irisProblem(iris);
    if (badIris) { setPayeeErr(B ? B.irisBad : badIris); return; }
    const iris_phone = irisMobile(iris);
    setSavingPayee(true);
    const { error } = await bankStore.savePayee(supabase, userId, iban, name, iris_phone);
    setSavingPayee(false);
    if (error) { setPayeeErr(B ? B.payeeFailed : 'Δεν αποθηκεύτηκε. Δοκίμασε ξανά.'); return; }
    setPayee({ iban: iban.replace(/[\s-]+/g, '').toUpperCase(), beneficiary: name.trim(), iris_phone });
    setEdit(false);
    notify(B ? B.payeeSaved : 'Ο λογαριασμός είσπραξης αποθηκεύτηκε.');
  };

  // ── 3. Οι αποδείξεις των εξοφλημένων ─────────────────────────────────────
  const [proofs, setProofs] = useState<Map<string, bankStore.BankMatch>>(new Map());
  // Το κλειδί είναι κείμενο: νέος πίνακας δόσεων με τις ίδιες εξοφλημένες δεν ξαναρωτά.
  const paidKey = payments.filter(p => p.paid).map(p => p.id).join(',');
  useEffect(() => {
    let live = true;
    void bankStore.matchesFor(supabase, paidKey ? paidKey.split(',') : []).then(({ data }) => {
      if (live) setProofs(new Map(data.map(m => [m.rent_payment_id, m])));
    });
    return () => { live = false; };
  }, [supabase, paidKey]);

  // ── 2. Το αντίγραφο κίνησης ──────────────────────────────────────────────
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [headers, setHeaders] = useState<string[] | null>(null);
  const [map, setMap] = useState<Mapping | null>(null);
  const [decide, setDecide] = useState<Pending[]>([]);
  const [left, setLeft] = useState<StatementLine[]>([]);
  const [mism, setMism] = useState<AmountMismatch[]>([]);
  const [already, setAlready] = useState(0);
  const [done, setDone] = useState(0);

  const open = useMemo(() => payments.filter(p => !p.paid && p.amount > 0 && p.due_date && nameOf.has(p.tenant_id)), [payments, nameOf]);
  const expected = (): ExpectedRent[] => open.map(p => ({
    id: p.id, amount: p.amount, dueDate: String(p.due_date), rf: rentRf(p.id, p.period_year, p.period_month),
    tenantName: nameOf.get(p.tenant_id) || '', label: `${monthOf(p)} · ${nameOf.get(p.tenant_id) || ''}`,
  }));

  /** Η υπενθύμιση του ημερολογίου ακολουθεί τη δόση, όπως στο «Πληρώθηκε». */
  const remind = async (id: string, paid: boolean) => {
    const p = payments.find(x => x.id === id);
    if (p) await setRentDueOccurrencePaid(supabase, p.tenant_id, p.property_id, p.period_year, p.period_month, paid);
  };

  /** Εξοφλεί και κρατά την κίνηση (lib/rent/settleFromBank.ts). Πρώτα η σύμβαση επεξεργασίας. */
  const apply = async (list: Pending[]): Promise<string[]> => {
    const { ids, refused, rows } = await settleFromBank(supabase, userId, list.map(({ p, line, by }) => ({
      payment: { id: p.id, due_date: p.due_date ?? null },
      match: {
        rent_payment_id: p.id, booked_on: line.date || athensToday(), amount: line.amount,
        payer: line.payer || null, reference: line.text || null, matched_by: by, line_key: line.key,
      },
    })), METHOD);
    if (refused === 'dpa') { notifyError(B ? B.needsDpa : 'Δεν καταχωρήθηκε: χρειάζεται αποδοχή της σύμβασης επεξεργασίας.'); return []; }
    if (refused === 'write') { notifyError(B ? B.failed : 'Δεν καταχωρήθηκε. Δοκίμασε ξανά.'); return []; }
    if (refused === 'proof') { notifyError(B ? B.proofFailed : 'Η απόδειξη της τράπεζας δεν αποθηκεύτηκε, οπότε τίποτα δεν άλλαξε. Δοκίμασε ξανά.'); return []; }
    for (const id of ids) await remind(id, true);
    setProofs(prev => { const n = new Map(prev); rows.forEach(r => n.set(r.rent_payment_id, r)); return n; });
    return ids;
  };

  const undo = async (ids: string[]) => {
    // Η απόδειξη φεύγει μαζί, από τη βάση (20261229130000).
    for (const id of ids) { await rentStore.markUnpaid(supabase, id); await remind(id, false); }
    setProofs(prev => { const n = new Map(prev); ids.forEach(id => n.delete(id)); return n; });
    setDone(0);
    onChanged();
    notify(B ? B.undone : 'Η αντιστοίχιση αναιρέθηκε.');
  };

  const run = async (raw: string, mapping?: Mapping) => {
    setError(''); setDecide([]); setLeft([]); setMism([]); setAlready(0); setDone(0);
    const r = readStatement(raw, mapping);
    if (r.needsMapping) { setText(raw); setHeaders(r.headers); setMap({ ...r.mapping, text: r.mapping.text.slice(0, 1) }); return; }
    setHeaders(null);
    if (!r.lines.length) { setError(B ? B.noLines : 'Δεν βρέθηκαν κινήσεις στο αρχείο. Έλεγξε ότι είναι αντίγραφο κίνησης λογαριασμού.'); return; }
    // Οι κινήσεις που εξόφλησαν ήδη δόση, από αρχείο ή από τη συνδεδεμένη τράπεζα.
    const seen = await bankStore.spentKeys(supabase, userId, r.lines);
    if (seen.error) { setError(B ? B.seenFailed : 'Δεν διαβάστηκαν οι προηγούμενες αντιστοιχίσεις. Δοκίμασε ξανά.'); return; }
    const res = matchStatement(r.lines, expected(), seen.data);
    const byId = new Map(open.map(p => [p.id, p]));
    const sure = res.matches.filter(m => m.sure).map(m => ({ p: byId.get(m.expectedId)!, line: m.line, by: m.by }));
    const ask = res.matches.filter(m => !m.sure).map(m => ({ p: byId.get(m.expectedId)!, line: m.line, by: m.by }));
    // Για ανάθεση με ένα πάτημα μένουν μόνο πιστώσεις με ποσό ίσο με κάποια
    // ανοιχτή δόση· οι υπόλοιπες (μισθός, επιστροφές) δεν είναι ενοίκιο.
    const leftRent = res.unmatched.filter(l => open.some(p => Math.abs(p.amount - l.amount) <= 0.005));
    setDecide(ask);
    setLeft(leftRent);
    setMism(res.mismatched);
    setAlready(res.already);
    if (sure.length) {
      const ids = await apply(sure);
      if (ids.length) {
        setDone(ids.length);
        onChanged();
        notify(B ? B.settled(ids.length) : ids.length === 1 ? 'Εξοφλήθηκε 1\u00a0μήνας από την κίνηση της τράπεζας.' : `Εξοφλήθηκαν ${ids.length}\u00a0μήνες από την κίνηση της τράπεζας.`,
          { duration: UNDO_MS, action: { label: B ? B.undo : 'Αναίρεση', onClick: () => { void undo(ids); } } });
      }
    } else if (!ask.length && !leftRent.length && !res.mismatched.length && !res.already) {
      setError(B ? B.noRent : 'Το αρχείο δεν έχει πιστώσεις που να μοιάζουν με ενοίκιο.');
    }
  };

  const onFile = async (f: File) => {
    if (f.size > MAX_SHEET_BYTES) { setError(B ? B.tooBig : 'Το αρχείο είναι πολύ μεγάλο για αντίγραφο κίνησης.'); return; }
    setBusy(true);
    try { await run(await statementText(f)); }
    catch { setError(B ? B.unread : 'Το αρχείο δεν διαβάστηκε. Κατέβασε ξανά την κίνηση ως CSV ή Excel.'); }
    finally { setBusy(false); }
  };

  const confirm = async (x: Pending) => {
    const ids = await apply([x]);
    if (!ids.length) return;
    setDecide(d => d.filter(y => y !== x));
    setDone(n => n + 1);
    onChanged();
  };
  /** «Όχι»: η πρόταση φεύγει και η κίνηση μένει για ανάθεση σε άλλον μήνα ίδιου ποσού. */
  const reject = (x: Pending) => {
    setDecide(d => d.filter(y => y !== x));
    setLeft(l => (l.includes(x.line) ? l : [...l, x.line]));
  };
  const assign = async (line: StatementLine, p: RentPayment) => {
    const ids = await apply([{ p, line, by: 'manual' }]);
    if (!ids.length) return;
    setLeft(l => l.filter(y => y !== line));
    setDone(n => n + 1);
    onChanged();
  };

  const printProof = (p: RentPayment, m: bankStore.BankMatch) => {
    // Μία μεταφορά για δύο ή τρεις μήνες: κάθε απόδειξη λέει ποιους άλλους κάλυψε.
    const acct = tenants.find(t => t.id === p.tenant_id)?.rent_iban || payee?.iban || '';
    const also = m.line_key ? payments.filter(x => x.id !== p.id && proofs.get(x.id)?.line_key === m.line_key).map(monthOf) : [];
    openReport(proofHtml({
      // Ο δικαιούχος μόνο για τον δικό του λογαριασμό (beneficiaryFor).
      beneficiary: beneficiaryFor(acct, payee) || 'Δεν έχει οριστεί',
      iban: acct,
      tenant: nameOf.get(p.tenant_id) || '', property: propertyLabel, period: monthOf(p), dueDate: p.due_date,
      amount: Number(m.amount), bookedOn: m.booked_on, payer: m.payer, reference: m.reference,
      rf: rentRf(p.id, p.period_year, p.period_month), matchedBy: m.matched_by, alsoCovers: also,
    }, branding));
  };

  const taken = new Set(decide.map(x => x.p.id));
  const stillOpen = open.filter(p => !taken.has(p.id) && !proofs.has(p.id));
  const byId = new Map(payments.map(p => [p.id, p]));
  const proven = payments.filter(p => p.paid && proofs.has(p.id))
    .sort((a, b) => (b.period_year - a.period_year) || (b.period_month - a.period_month)).slice(0, 6);
  const small = { fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5 } as const;
  const body = { fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.4 } as const;
  // ΜΙΑ ΓΡΑΜΜΗ = ΜΙΑ ΚΙΝΗΣΗ. Τίτλος (μήνας · ενοικιαστής), μετά ημερομηνία ·
  // ποσό · πληρωτής σε σβηστό, μετά ο λόγος· οι ενέργειες δεξιά, σε μία
  // σειρά. Η γραμμή χωρίζεται από την προηγούμενη, ποτέ από τον λόγο της.
  const unit = { display: 'flex', flexDirection: 'column' as const, gap: 4, padding: '12px 0', borderTop: '1px solid var(--border-subtle)' };
  const acts = { display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap' as const, gap: 8, marginTop: 8 };
  const meta = (l: StatementLine, amount = fe(l.amount)) => (
    <div style={small}>{grDate(l.date)} · <span style={{ fontFamily: T.font.num }}>{amount}</span>{(l.payer || l.text) ? ` · ${l.payer || l.text}` : ''}</div>
  );
  const who = (p: RentPayment) => `${monthOn(p)}${tenants.length > 1 ? ` · ${nameOf.get(p.tenant_id)}` : ''}`;
  const hasAccount = !!(payee || tenantIban);
  const opt = (h: string[]) => [{ value: '-1', label: B ? B.none : 'Καμία' }, ...h.map((x, i) => ({ value: String(i), label: x || (B ? B.column(i + 1) : `Στήλη ${i + 1}`) }))];
  const upload = (variant: 'secondary') => (
    <Btn variant={variant} onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? (B ? B.reading : 'Διαβάζεται…') : (B ? B.upload : 'Ανέβασε κίνηση τράπεζας')}</Btn>
  );

  return (
    <section data-rent-bank style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: 20, margin: '0 0 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans }}>{title}</h2>
        {/* Το ανέβασμα στην κορυφή μόνο όταν υπάρχει λογαριασμός· πριν, πρώτα ο λογαριασμός. */}
        {payee !== undefined && !edit && hasAccount && upload('secondary')}
        <input ref={fileRef} type="file" accept=".csv,.txt,.xlsx,.xls,text/csv" style={{ display: 'none' }}
          aria-label={B ? B.fileLabel : 'Αντίγραφο κίνησης λογαριασμού'} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onFile(f); }} />
      </div>

      {/* Ο λογαριασμός είσπραξης: φόρμα, μία γραμμή όταν υπάρχει, ή μία κύρια ενέργεια όταν όχι. */}
      {payee !== undefined && (edit ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={small}>{B ? B.intro : 'Ο λογαριασμός όπου πληρώνει ο ενοικιαστής. Το όνομα ακριβώς όπως το έχει η τράπεζα: η τράπεζα του ενοικιαστή το ελέγχει με τον IBAN.'}</div>
          <TextInput label={B ? B.iban : 'IBAN είσπραξης'} value={iban} onChange={v => { setIban(v); setPayeeErr(''); }} placeholder="GR..." mono inputMode="text" />
          <TextInput label={B ? B.payee : 'Δικαιούχος'} value={name} onChange={v => { setName(v); setPayeeErr(''); }} />
          <TextInput label={B ? B.iris : 'Κινητό για IRIS (προαιρετικό)'} value={iris} onChange={v => { setIris(v); setPayeeErr(''); }} placeholder="69…" inputMode="tel" />
          <div style={small}>{B ? B.irisHint(fe(IRIS_DAY_MAX)) : `Για ιδιώτες που δεν νοικιάζουν μέσω επιχείρησης. Λαμβάνεις έως ${fe(IRIS_DAY_MAX)} την ημέρα από όλους μαζί, στον λογαριασμό που έχεις συνδέσει με το IRIS.`}</div>
          {payeeErr && <div role="alert" style={{ color: 'var(--negative)', fontSize: 'var(--fs-base)', fontFamily: T.font.sans }}>{payeeErr}</div>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Btn variant="ghost" onClick={() => setEdit(false)}>{B ? B.cancel : 'Ακύρωση'}</Btn>
            <Btn variant="primary" onClick={() => { void savePayee(); }} disabled={savingPayee}>{savingPayee ? (B ? B.saving : 'Αποθήκευση…') : (B ? B.save : 'Αποθήκευση')}</Btn>
          </div>
        </div>
      ) : hasAccount ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div style={small}>{B ? B.account : 'Λογαριασμός είσπραξης'}</div>
            <div style={{ ...body, overflowWrap: 'anywhere' }}>
              <span style={{ fontFamily: T.font.num }}>{groupIban(payee?.iban || tenantIban)}</span>{payee?.beneficiary ? ` · ${payee.beneficiary}` : ''}
            </div>
            {payee?.iris_phone && <div style={small}>IRIS · <span style={{ fontFamily: T.font.num }}>{displayPhone(payee.iris_phone)}</span></div>}
          </div>
          <Btn variant="ghost" onClick={startEdit}>{payee ? (B ? B.change : 'Αλλαγή') : (B ? B.addPayee : 'Πρόσθεσε δικαιούχο')}</Btn>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ ...body, color: 'var(--text-secondary)' }}>{B ? B.empty : 'Ο ενοικιαστής βλέπει πού να πληρώσει όταν οριστεί ο λογαριασμός.'}</div>
          {/* `act-row` (αισθητική 95, 21/12/2026): στο τηλέφωνο τα δύο κουμπιά
              έπεφταν το ένα κάτω από το άλλο με το πλάτος του λεκτικού τους,
              δύο άνισα κουτιά. Τώρα μοιράζονται τη σειρά ή την πιάνουν ολόκληρη. */}
          <div className="act-row" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {/* Δευτερεύον (έλεγχος στοίχισης B4, 11/12/2026): η οθόνη των Ενοικιαστών
                έχει ήδη ένα γεμάτο μπλε κουμπί, το «Νέος ενοικιαστής». */}
            <Btn variant="secondary" onClick={startEdit}>{B ? B.setAccount : 'Όρισε λογαριασμό είσπραξης'}</Btn>
            {upload('secondary')}
          </div>
        </div>
      ))}

      {BANK_ON && hasAccount && !edit && <BankConnect onChanged={onChanged} />}

      {error && <InfoBanner tone="warning">{error}</InfoBanner>}

      {/* Αγνωστες στήλες: ο ιδιοκτήτης δείχνει ποια είναι ποια, μία φορά. */}
      {headers && map && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={small}>{B ? B.mapIntro : 'Δεν αναγνωρίσαμε τις στήλες του αρχείου. Δείξε ποια είναι ποια:'}</div>
          <SelectField label={B ? B.date : 'Ημερομηνία'} value={String(map.date)} onChange={v => setMap({ ...map, date: +v })} options={opt(headers)} />
          <SelectField label={B ? B.amount : 'Ποσό'} value={String(map.amount >= 0 ? map.amount : map.credit)} onChange={v => setMap({ ...map, amount: +v, credit: -1, debit: -1, sign: -1 })} options={opt(headers)} />
          <SelectField label={B ? B.details : 'Αιτιολογία'} value={String(map.text[0] ?? -1)} onChange={v => setMap({ ...map, text: +v >= 0 ? [+v] : [] })} options={opt(headers)} />
          <SelectField label={B ? B.payer : 'Πληρωτής'} value={String(map.payer)} onChange={v => setMap({ ...map, payer: +v })} options={opt(headers)} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Btn variant="secondary" onClick={() => { void run(text, map); }}>{B ? B.read : 'Διάβασε'}</Btn>
          </div>
        </div>
      )}

      {done > 0 && <div role="status" style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans }}>
        {B ? B.settled(done) : done === 1 ? 'Εξοφλήθηκε 1\u00a0μήνας.' : `Εξοφλήθηκαν ${done}\u00a0μήνες.`}
      </div>}

      {already > 0 && <div style={small}>{B ? B.already(already) : already === 1 ? '1\u00a0κίνηση του αρχείου είχε ήδη καταχωρηθεί.' : `${already}\u00a0κινήσεις του αρχείου είχαν ήδη καταχωρηθεί.`}</div>}

      {/* Η αναφορά βρέθηκε, το ποσό διαφέρει: δεν εξοφλείται, λέγεται μόνο. */}
      {mism.map(x => (
        <div key={x.line.key} style={unit}>
          <div style={body}>{x.expectedIds.map(id => byId.get(id)).filter((p): p is RentPayment => !!p).map(who).join(', ')}</div>
          {meta(x.line)}
          <div style={small}>{B ? B.otherAmount[0] : 'Άλλο ποσό από τη δόση ('}<span style={{ fontFamily: T.font.num }}>{fe(x.expected)}</span>{B ? B.otherAmount[1] : '), οπότε δεν καταχωρήθηκε.'}</div>
        </div>
      ))}

      {decide.map(x => (
        <div key={x.line.key} style={unit}>
          <div style={body}>{monthOn(x.p)} · {nameOf.get(x.p.tenant_id)}</div>
          {meta(x.line)}
          <div style={small}>{B ? B.sameAmount : 'Ίδιο ποσό, χωρίς αναφορά ή όνομα πληρωτή.'}</div>
          <div style={acts}>
            <Btn variant="ghost" onClick={() => reject(x)}>{B ? B.no : 'Όχι'}</Btn>
            <Btn variant="secondary" onClick={() => { void confirm(x); }}>{B ? B.yes : 'Σωστό'}</Btn>
          </div>
        </div>
      ))}

      {left.slice(0, 8).map(l => (
        <div key={l.key} style={unit}>
          <div style={body}>{l.payer || l.text || (B ? B.deposit : 'Πίστωση')}</div>
          {meta(l)}
          <div style={small}>{B ? B.whose : 'Ίδιο ποσό με ανοιχτό μήνα. Ποιον πληρώνει;'}</div>
          <div style={acts}>
            {stillOpen.filter(p => Math.abs(p.amount - l.amount) <= 0.005).slice(0, 4).map(p => (
              <Btn key={p.id} variant="secondary" onClick={() => { void assign(l, p); }}>{who(p)}</Btn>
            ))}
          </div>
        </div>
      ))}

      {proven.map(p => (
        <div key={p.id} style={{ ...unit, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div style={body}>{who(p)}</div>
            <div style={small}>{B ? B.paid : 'Εξοφλήθηκε'} · <span style={{ fontFamily: T.font.num }}>{fe(p.amount)}</span></div>
          </div>
          <Btn variant="ghost" onClick={() => printProof(p, proofs.get(p.id)!)}>{B ? B.proof : 'Απόδειξη'}</Btn>
        </div>
      ))}
    </section>
  );
}
