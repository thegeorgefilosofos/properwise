'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΟΙΚΙΟ ΜΕΣΩ ΤΡΑΠΕΖΑΣ: ΛΟΓΑΡΙΑΣΜΟΣ, ΑΝΤΙΓΡΑΦΟ ΚΙΝΗΣΗΣ, «ΕΞΟΦΛΗΘΗΚΕ», ΑΠΟΔΕΙΞΗ
// ─────────────────────────────────────────────────────────────────────────
// Τρία πράγματα σε μία κάρτα, στην καρτέλα Ενοικιαστή:
//
//   1. Ο λογαριασμός είσπραξης, μία φορά: IBAN (έλεγχος mod 97, ελληνικός) και
//      δικαιούχος. Από εδώ η πύλη φτιάχνει το QR του ενοικιαστή.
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
import * as rentStore from '@/lib/data/rent';
import * as bankStore from '@/lib/data/rentBank';
import { T, Btn, InfoBanner, fe } from '@/components/Theme';
import { TextInput, CustomSelect as SelectField } from './UIComponents';
import { notify, notifyError } from '@/components/Toast';
import { ibanProblem } from '@/lib/core/iban';
import { beneficiaryFor } from '@/lib/rent/epcQr';
import { groupIban } from '@/lib/portal/view';
import { readStatement, type Mapping, type StatementLine } from '@/lib/rent/statement';
import { statementText } from '@/lib/rent/statementFile';
import { MAX_SHEET_BYTES } from '@/lib/core/readSheet';
import { matchStatement, type AmountMismatch, type ExpectedRent, type MatchBy } from '@/lib/rent/bankMatch';
import { rentRf } from '@/lib/rent/reference';
import { proofHtml } from './rentBankProof';
import { openReport } from './reportPdf';
import { useReportBranding } from '@/lib/reportBranding';
import { MONTHS_NOM } from '@/lib/core/months';
import { athensToday } from '@/lib/core/time';
import { grDate } from '@/lib/core/format';
import type { Tenant, RentPayment } from './TabTenantTypes';

const UNDO_MS = 8000;
const METHOD = 'Τραπεζική κατάθεση';

interface Pending { p: RentPayment; line: StatementLine; by: MatchBy | 'manual' }

const monthOf = (p: Pick<RentPayment, 'period_month' | 'period_year'>) => `${MONTHS_NOM[p.period_month - 1] ?? ''} ${p.period_year}`;

export default function RentBankPanel({ userId, propertyLabel, tenants, payments, onChanged }: {
  userId: string;
  propertyLabel: string;
  tenants: Tenant[];
  payments: RentPayment[];
  onChanged: () => void;
}) {
  const [supabase] = useState(createClient);
  const branding = useReportBranding(userId);
  const fileRef = useRef<HTMLInputElement>(null);
  const nameOf = useMemo(() => new Map(tenants.map(t => [t.id, t.full_name || ''])), [tenants]);
  const tenantIban = tenants.find(t => t.rent_iban)?.rent_iban || '';

  // ── 1. Ο λογαριασμός είσπραξης ───────────────────────────────────────────
  const [payee, setPayee] = useState<bankStore.Payee | null | undefined>(undefined);
  const [edit, setEdit] = useState(false);
  const [iban, setIban] = useState('');
  const [name, setName] = useState('');
  const [payeeErr, setPayeeErr] = useState('');
  const [savingPayee, setSavingPayee] = useState(false);
  useEffect(() => {
    let live = true;
    void bankStore.payee(supabase, userId).then(({ data }) => { if (live) setPayee(data); });
    return () => { live = false; };
  }, [supabase, userId]);
  const startEdit = () => { setIban(payee?.iban || tenantIban); setName(payee?.beneficiary || ''); setPayeeErr(''); setEdit(true); };
  const savePayee = async () => {
    const bad = ibanProblem(iban);
    if (bad) { setPayeeErr(bad); return; }
    if (!name.trim()) { setPayeeErr('Γράψε το όνομα του δικαιούχου, όπως είναι στην τράπεζα.'); return; }
    setSavingPayee(true);
    const { error } = await bankStore.savePayee(supabase, userId, iban, name);
    setSavingPayee(false);
    if (error) { setPayeeErr('Δεν αποθηκεύτηκε. Δοκίμασε ξανά.'); return; }
    setPayee({ iban: iban.replace(/[\s-]+/g, '').toUpperCase(), beneficiary: name.trim() });
    setEdit(false);
    notify('Ο λογαριασμός είσπραξης αποθηκεύτηκε.');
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

  /** Εξοφλεί και κρατά την κίνηση. Αν η απόδειξη δεν γραφτεί, η δόση γυρίζει πίσω. */
  const apply = async (list: Pending[]): Promise<string[]> => {
    const ok: string[] = [];
    for (const { p, line } of list) {
      const { error: e1 } = await rentStore.markPaid(supabase, p.id, p.due_date, line.date || athensToday(), METHOD);
      if (e1) break;
      ok.push(p.id);
    }
    if (!ok.length) { notifyError('Δεν καταχωρήθηκε. Δοκίμασε ξανά.'); return []; }
    const rows = list.filter(x => ok.includes(x.p.id)).map(({ p, line, by }) => ({
      rent_payment_id: p.id, booked_on: line.date || athensToday(), amount: line.amount,
      payer: line.payer || null, reference: line.text || null, matched_by: by, line_key: line.key,
    }));
    const { error: e2 } = await bankStore.saveMatches(supabase, userId, rows);
    if (e2) {
      for (const id of ok) await rentStore.markUnpaid(supabase, id);
      notifyError('Η απόδειξη της τράπεζας δεν αποθηκεύτηκε, οπότε τίποτα δεν άλλαξε. Δοκίμασε ξανά.');
      return [];
    }
    setProofs(prev => { const n = new Map(prev); rows.forEach(r => n.set(r.rent_payment_id, r)); return n; });
    return ok;
  };

  const undo = async (ids: string[]) => {
    await bankStore.removeMatches(supabase, ids);
    for (const id of ids) await rentStore.markUnpaid(supabase, id);
    setProofs(prev => { const n = new Map(prev); ids.forEach(id => n.delete(id)); return n; });
    setDone(0);
    onChanged();
    notify('Η αντιστοίχιση αναιρέθηκε.');
  };

  const run = async (raw: string, mapping?: Mapping) => {
    setError(''); setDecide([]); setLeft([]); setMism([]); setAlready(0); setDone(0);
    const r = readStatement(raw, mapping);
    if (r.needsMapping) { setText(raw); setHeaders(r.headers); setMap({ ...r.mapping, text: r.mapping.text.slice(0, 1) }); return; }
    setHeaders(null);
    if (!r.lines.length) { setError('Δεν βρέθηκαν κινήσεις στο αρχείο. Έλεγξε ότι είναι αντίγραφο κίνησης λογαριασμού.'); return; }
    // Οι κινήσεις που εξόφλησαν ήδη δόση, στις ημερομηνίες του αρχείου.
    const dates = r.lines.map(l => l.date).filter(Boolean).sort();
    const seen = dates.length ? await bankStore.usedLineKeys(supabase, userId, dates[0], dates[dates.length - 1]) : { data: new Set<string>(), error: null };
    if (seen.error) { setError('Δεν διαβάστηκαν οι προηγούμενες αντιστοιχίσεις. Δοκίμασε ξανά.'); return; }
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
        notify(ids.length === 1 ? 'Εξοφλήθηκε 1\u00a0μήνας από την κίνηση της τράπεζας.' : `Εξοφλήθηκαν ${ids.length}\u00a0μήνες από την κίνηση της τράπεζας.`,
          { duration: UNDO_MS, action: { label: 'Αναίρεση', onClick: () => { void undo(ids); } } });
      }
    } else if (!ask.length && !leftRent.length && !res.mismatched.length && !res.already) {
      setError('Το αρχείο δεν έχει πιστώσεις που να μοιάζουν με ενοίκιο.');
    }
  };

  const onFile = async (f: File) => {
    if (f.size > MAX_SHEET_BYTES) { setError('Το αρχείο είναι πολύ μεγάλο για αντίγραφο κίνησης.'); return; }
    setBusy(true);
    try { await run(await statementText(f)); }
    catch { setError('Το αρχείο δεν διαβάστηκε. Κατέβασε ξανά την κίνηση ως CSV ή Excel.'); }
    finally { setBusy(false); }
  };

  const confirm = async (x: Pending) => {
    const ids = await apply([x]);
    if (!ids.length) return;
    setDecide(d => d.filter(y => y !== x));
    setDone(n => n + 1);
    onChanged();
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
  const rowBox = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' as const, padding: '10px 0', borderTop: '1px solid var(--border-subtle)' };
  const opt = (h: string[]) => [{ value: '-1', label: 'Καμία' }, ...h.map((x, i) => ({ value: String(i), label: x || `Στήλη ${i + 1}` }))];

  return (
    <section data-rent-bank style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: 20, margin: '0 0 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans }}>Ενοίκιο μέσω τράπεζας</h2>
        {payee !== undefined && !edit && (
          <Btn variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? 'Διαβάζεται…' : 'Ανέβασε κίνηση τράπεζας'}</Btn>
        )}
        <input ref={fileRef} type="file" accept=".csv,.txt,.xlsx,.xls,text/csv" style={{ display: 'none' }}
          aria-label="Αντίγραφο κίνησης λογαριασμού" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onFile(f); }} />
      </div>

      {/* Ο λογαριασμός είσπραξης: μία γραμμή όταν υπάρχει, φόρμα όταν όχι. */}
      {payee !== undefined && (edit ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={small}>Ο λογαριασμός όπου πληρώνει ο ενοικιαστής. Το όνομα ακριβώς όπως το έχει η τράπεζα: η τράπεζα του ενοικιαστή το ελέγχει με τον IBAN.</div>
          <TextInput label="IBAN είσπραξης" value={iban} onChange={v => { setIban(v); setPayeeErr(''); }} placeholder="GR..." mono inputMode="text" />
          <TextInput label="Δικαιούχος" value={name} onChange={v => { setName(v); setPayeeErr(''); }} />
          {payeeErr && <div role="alert" style={{ color: 'var(--negative)', fontSize: 'var(--fs-base)', fontFamily: T.font.sans }}>{payeeErr}</div>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            {payee && <Btn variant="ghost" onClick={() => setEdit(false)}>Ακύρωση</Btn>}
            <Btn variant="secondary" onClick={() => { void savePayee(); }} disabled={savingPayee}>{savingPayee ? 'Αποθήκευση…' : 'Αποθήκευση'}</Btn>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', fontFamily: T.font.sans, overflowWrap: 'anywhere' }}>
            {payee || tenantIban
              ? <><span style={{ fontFamily: T.font.num }}>{groupIban(payee?.iban || tenantIban)}</span>{payee?.beneficiary ? ` · ${payee.beneficiary}` : ''}</>
              : 'Δεν έχει οριστεί λογαριασμός είσπραξης.'}
          </span>
          <Btn variant="ghost" onClick={startEdit}>{payee ? 'Αλλαγή' : tenantIban ? 'Πρόσθεσε δικαιούχο' : 'Όρισε IBAN'}</Btn>
        </div>
      ))}

      {error && <InfoBanner tone="warning">{error}</InfoBanner>}

      {/* Αγνωστες στήλες: ο ιδιοκτήτης δείχνει ποια είναι ποια, μία φορά. */}
      {headers && map && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={small}>Δεν αναγνωρίσαμε τις στήλες του αρχείου. Δείξε ποια είναι ποια:</div>
          <SelectField label="Ημερομηνία" value={String(map.date)} onChange={v => setMap({ ...map, date: +v })} options={opt(headers)} />
          <SelectField label="Ποσό" value={String(map.amount >= 0 ? map.amount : map.credit)} onChange={v => setMap({ ...map, amount: +v, credit: -1, debit: -1, sign: -1 })} options={opt(headers)} />
          <SelectField label="Αιτιολογία" value={String(map.text[0] ?? -1)} onChange={v => setMap({ ...map, text: +v >= 0 ? [+v] : [] })} options={opt(headers)} />
          <SelectField label="Πληρωτής" value={String(map.payer)} onChange={v => setMap({ ...map, payer: +v })} options={opt(headers)} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Btn variant="secondary" onClick={() => { void run(text, map); }}>Διάβασε</Btn>
          </div>
        </div>
      )}

      {done > 0 && <div role="status" style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans }}>
        {done === 1 ? 'Εξοφλήθηκε 1\u00a0μήνας.' : `Εξοφλήθηκαν ${done}\u00a0μήνες.`}
      </div>}

      {already > 0 && <div style={small}>{already === 1 ? '1\u00a0κίνηση του αρχείου είχε ήδη καταχωρηθεί.' : `${already}\u00a0κινήσεις του αρχείου είχαν ήδη καταχωρηθεί.`}</div>}

      {/* Η αναφορά βρέθηκε, το ποσό διαφέρει: δεν εξοφλείται, λέγεται μόνο. */}
      {mism.length > 0 && (
        <div>
          <div style={small}>Ήρθε άλλο ποσό από αυτό της δόσης, οπότε δεν καταχωρήθηκε.</div>
          {mism.map(x => (
            <div key={x.line.key} style={rowBox}>
              <span style={{ fontSize: 'var(--fs-base)', fontFamily: T.font.sans, color: 'var(--text-primary)', minWidth: 0 }}>
                {x.expectedIds.map(id => byId.get(id)).filter((p): p is RentPayment => !!p).map(p => `${monthOf(p)}${tenants.length > 1 ? ` · ${nameOf.get(p.tenant_id)}` : ''}`).join(', ')}<br />
                <span style={small}>{grDate(x.line.date)} · <span style={{ fontFamily: T.font.num }}>{fe(x.line.amount)}</span> αντί για <span style={{ fontFamily: T.font.num }}>{fe(x.expected)}</span></span>
              </span>
            </div>
          ))}
        </div>
      )}

      {decide.length > 0 && (
        <div>
          <div style={small}>Ίδιο ποσό, χωρίς αναφορά ή όνομα πληρωτή. Σωστό;</div>
          {decide.map(x => (
            <div key={x.line.key} style={rowBox}>
              <span style={{ fontSize: 'var(--fs-base)', fontFamily: T.font.sans, color: 'var(--text-primary)', minWidth: 0 }}>
                {monthOf(x.p)} · {nameOf.get(x.p.tenant_id)}<br />
                <span style={small}>{grDate(x.line.date)} · {fe(x.line.amount)} · {x.line.payer || x.line.text}</span>
              </span>
              <Btn variant="secondary" onClick={() => { void confirm(x); }}>Σωστό</Btn>
            </div>
          ))}
        </div>
      )}

      {left.length > 0 && (
        <div>
          <div style={small}>Ίδιο ποσό με ανοιχτό μήνα. Ποιον πληρώνει;</div>
          {left.slice(0, 8).map(l => (
            <div key={l.key} style={{ ...rowBox, alignItems: 'flex-start', flexDirection: 'column' }}>
              <span style={{ fontSize: 'var(--fs-base)', fontFamily: T.font.sans, color: 'var(--text-primary)' }}>
                {grDate(l.date)} · <span style={{ fontFamily: T.font.num }}>{fe(l.amount)}</span> · {l.payer || l.text}
              </span>
              <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {stillOpen.filter(p => Math.abs(p.amount - l.amount) <= 0.005).slice(0, 4).map(p => (
                  <Btn key={p.id} variant="ghost" onClick={() => { void assign(l, p); }}>{monthOf(p)}{tenants.length > 1 ? ` · ${nameOf.get(p.tenant_id)}` : ''}</Btn>
                ))}
              </span>
            </div>
          ))}
        </div>
      )}

      {proven.length > 0 && (
        <div>
          {proven.map(p => (
            <div key={p.id} style={rowBox}>
              <span style={{ fontSize: 'var(--fs-base)', fontFamily: T.font.sans, color: 'var(--text-primary)' }}>
                {monthOf(p)}{tenants.length > 1 ? ` · ${nameOf.get(p.tenant_id)}` : ''} · <span style={{ fontFamily: T.font.num }}>{fe(p.amount)}</span>
                <span style={{ ...small, marginLeft: 8 }}>Εξοφλήθηκε</span>
              </span>
              <Btn variant="ghost" onClick={() => printProof(p, proofs.get(p.id)!)}>Απόδειξη</Btn>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
