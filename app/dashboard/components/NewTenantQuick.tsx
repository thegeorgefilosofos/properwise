'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΡΩΤΟΣ ΕΝΟΙΚΙΑΣΤΗΣ ΣΕ ΜΙΑ ΟΘΟΝΗ (29/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Κανένας λογαριασμός δεν είχε ενοικιαστή. Ο νέος χρήστης πατούσε «Πρόσθεσε τον ενοικιαστή» και
// έφτανε σε άδεια καρτέλα και μετά σε φόρμα που άρχιζε με «Λείπουν 5 στοιχεία». Εδώ τα τέσσερα που
// βγάζουν δόσεις· η πλήρης φόρμα ανοίγει από το ίδιο παράθυρο με ό,τι έχει ήδη γραφτεί.
// ═══════════════════════════════════════════════════════════════════════════
import AmountInput from '@/app/dashboard/components/AmountInput';
import { useId, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Btn, Modal } from '@/components/Theme';
import { notifyOk } from '@/components/Toast';
import { confirmDiscard } from '@/components/ConfirmDialog';
import { failed } from '@/lib/core/dbError';
import { useAppEn } from '@/lib/i18n/appEn';
import { TENANT_NEEDS_DPA, useTenantFields, writeTenant, type TenantForm } from './TenantQuick';
import { Field, numInputStyle, onBlur, onFocus } from './wizardFields';
import ScanButton from './ScanButton';
import { leaseDraft, mergeLease, stepsAfter, type LeaseDraft } from '@/lib/tenant/leaseDraft';
import { LEASE_READ_EL, leaseNotes } from '@/lib/tenant/leaseWords';
import { isValidAfm } from '@/lib/core/greek';
import { athensToday } from '@/lib/core/time';

const num = (s: string) => { const v = parseFloat(s.replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : null; };

export default function NewTenantQuick({ userId, property, onClose, onSaved, onFull }: {
  userId: string;
  property: { id: string; name: string; prop_type?: string | null; target_rent?: number | null; atak?: string | null };
  onClose: () => void; onSaved: () => void;
  /** «Όλα τα στοιχεία»: η πλήρης φόρμα με ό,τι έχει ήδη γραφτεί. */
  onFull: (form: TenantForm) => void;
}) {
  const [supabase] = useState(createClient);
  const W = useAppEn('wizard');
  const [rent, setRent] = useState(property.target_rent && property.target_rent > 0 ? String(property.target_rent) : '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  /** Όσα διάβασε το μισθωτήριο: ανοίγουν τα πεδία τους κάτω από τις ημερομηνίες. */
  const [paper, setPaper] = useState<LeaseDraft | null>(null);
  const [extra, setExtra] = useState({ afm: '', deposit_amount: '', rent_due_day: '' });
  /** Τι έγινε με το χαρτί: διαβάστηκε, ή δεν ήταν μισθωτήριο. */
  const [read, setRead] = useState<'' | 'ok' | 'other'>('');
  const R = W ? W.tenant.read : LEASE_READ_EL;
  const today = athensToday();
  // Οι αλλαγές ισχύουν όσο το ποσό είναι αυτό που διαβάστηκε: ό,τι γράψει ο χρήστης κερδίζει.
  const steps = paper && rent === paper.rent ? paper.steps : [];
  const coming = stepsAfter(steps, today);
  const notes = paper ? leaseNotes(paper.others, coming.slice(1)) : '';
  const more: Partial<TenantForm> = paper ? { ...extra, rent_due_day: extra.rent_due_day || '1', ...(notes ? { notes } : {}) } : {};
  const put = (k: keyof typeof extra) => (e: { target: { value: string } }) => { setExtra(x => ({ ...x, [k]: e.target.value })); typed(); };
  const errorId = useId();
  const typed = () => setError('');
  // Στο τηλέφωνο το σφάλμα γράφεται κάτω από την άκρη της οθόνης: έρχεται μπροστά.
  const showError = (el: HTMLParagraphElement | null) => { el?.scrollIntoView({ block: 'nearest' }); };
  const lease = useTenantFields({
    propType: property.prop_type, rent: num(rent), onTyped: typed, more,
    extraFields: paper && (
      <>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label={R.afm}>
            <input style={numInputStyle} inputMode="numeric" maxLength={9} autoComplete="off" value={extra.afm} onChange={put('afm')} onFocus={onFocus} onBlur={onBlur} />
          </Field>
          {paper.badAfm && !extra.afm && <p className="wiz-tenant-note" style={{ marginTop: 6 }}>{R.badAfm}</p>}
        </div>
        <Field label={R.deposit}>
          <div className="wiz-suffix">
            <input style={{ ...numInputStyle, paddingRight: 36 }} type="number" min={0} inputMode="decimal" value={extra.deposit_amount} onChange={put('deposit_amount')} onFocus={onFocus} onBlur={onBlur} />
            <span aria-hidden>€</span>
          </div>
        </Field>
        <Field label={R.dueDay}>
          <input style={numInputStyle} type="number" min={1} max={28} inputMode="numeric" value={extra.rent_due_day} onChange={put('rent_due_day')} onFocus={onFocus} onBlur={onBlur} />
        </Field>
      </>
    ),
    rentField: (
      <Field label={W ? W.tenant.rent : 'Μηνιαίο μίσθωμα'}>
        <div className="wiz-suffix">
          <AmountInput style={{ ...numInputStyle, paddingRight: 36 }} value={rent}
            onValue={v => { setRent(v); typed(); }} onFocus={onFocus} onBlur={onBlur} />
          <span aria-hidden>€</span>
        </div>
      </Field>
    ),
  });

  // ΤΙ ΑΛΛΟ ΛΕΕΙ ΤΟ ΧΑΡΤΙ ΚΑΙ ΤΙ ΘΑ ΓΙΝΕΙ ΜΕ ΑΥΤΟ. Πρώτα ό,τι θέλει κίνηση.
  const mine = (property.atak ?? '').replace(/\D/g, '');
  const ended = lease.draft.leaseEnd;
  const warn = [
    paper?.atak && mine && paper.atak !== mine ? R.otherProperty(paper.atak) : '',
    ended && ended < today ? R.expired(ended) : '',
  ].filter(Boolean);
  const said = [
    coming[0] ? R.nextStep(coming[0]) : '',
    coming.length > 1 ? R.laterSteps(coming.slice(1)) : '',
    paper?.others.length ? R.others(paper.others) : '',
    paper?.note ? R.note(paper.note) : '',
  ].filter(Boolean);

  // ΤΟ ΜΙΣΘΩΤΗΡΙΟ ΓΕΜΙΖΕΙ ΤΗ ΦΟΡΜΑ (30/12/2026). Το όνομα, τα ποσά και οι ημερομηνίες
  // είναι ήδη γραμμένα στο χαρτί που έχει ο ιδιοκτήτης. Τίποτα δεν αποθηκεύεται πριν
  // το δει και πατήσει «Αποθήκευση».
  const fromLease = (doc: Parameters<typeof leaseDraft>[0]) => {
    const page = leaseDraft(doc, today, !!paper);
    if (!page) { setRead('other'); return; }
    const d = mergeLease(paper, page);
    lease.fill({ tenantName: d.name, leaseStart: d.start, leaseEnd: d.end });
    if (d.rent) setRent(d.rent);
    setPaper(d);
    setExtra(x => ({ afm: d.more.afm || x.afm, deposit_amount: d.more.deposit_amount || x.deposit_amount, rent_due_day: d.more.rent_due_day || x.rent_due_day }));
    setRead('ok');
  };

  const close = async () => { if (!saving && (!lease.typed || await confirmDiscard())) onClose(); };
  const save = async () => {
    const bad = !lease.draft.tenantName.trim() ? lease.problem()
      : !num(rent) ? (W ? W.tenant.needsRent : 'Γράψε το μηνιαίο μίσθωμα.')
      : !lease.leaseStart ? (W ? W.tenant.needsStart : 'Διάλεξε την έναρξη της μίσθωσης.')
      : extra.afm && !isValidAfm(extra.afm) ? R.afmWrong
      : lease.problem();
    if (bad) { setError(bad); return; }
    setSaving(true); setError('');
    const res = await writeTenant(supabase, { propertyId: property.id, userId, form: lease.form(), pastPaid: lease.pastPaid === true, W, steps });
    setSaving(false);
    if (!res.id) {
      setError(res.needsDpa ? (W ? W.tenant.needsDpa : TENANT_NEEDS_DPA)
        : W ? W.tenant.failed : failed('Ο ενοικιαστής δεν αποθηκεύτηκε', res.error));
      return;
    }
    notifyOk(W ? W.tenant.added : 'Ο ενοικιαστής προστέθηκε');
    onSaved();
  };

  return (
    <Modal open onClose={() => void close()} size="md" title={W ? W.tenant.newTitle : 'Νέος ενοικιαστής'} subtitle={property.name}
      footer={<>
        <Btn variant="secondary" disabled={saving} onClick={() => onFull({ ...lease.form(), monthly_rent: rent })}>{W ? W.tenant.allFields : 'Όλα τα στοιχεία'}</Btn>
        <Btn variant="primary" disabled={saving} onClick={() => void save()}>{saving ? (W ? W.tenant.savingNow : 'Αποθήκευση…') : W ? W.tenant.save : 'Αποθήκευση'}</Btn>
      </>}>
      <form className="wiz-tenant" data-plain="" noValidate aria-describedby={error ? errorId : undefined} onSubmit={e => { e.preventDefault(); void save(); }}>
        <div style={{ marginBottom: 16 }}>
          <ScanButton label={paper ? R.page : W ? W.tenant.scan : 'Συμπλήρωση από το μισθωτήριο'} words={W?.tenant.scanWords} onExtract={fromLease}
            hint={read === 'ok' ? (W ? W.tenant.scanOk : 'Συμπληρώθηκε από το μισθωτήριο. Έλεγξε κάθε πεδίο πριν την αποθήκευση.')
              : read === 'other' ? (W ? W.tenant.scanOther : 'Αυτό δεν μοιάζει με μισθωτήριο. Συμπλήρωσε τα τέσσερα στοιχεία εδώ.')
              : (W ? W.tenant.scanHint : 'Φωτογραφία ή PDF. Διαβάζεται με AI και το ελέγχεις πριν αποθηκευτεί.')} />
          {/* Ο αναγνώστης οθόνης ακούει ότι η φόρμα γέμισε. */}
          <span role="status" className="sr-only">{read === 'ok' ? (W ? W.tenant.scanOk : 'Συμπληρώθηκε από το μισθωτήριο.') : ''}</span>
        </div>
        {lease.fields}
        {warn.length + said.length > 0 && (
          <ul className="wiz-tenant-said">
            {warn.map(t => <li key={t} data-warn="">{t}</li>)}
            {said.map(t => <li key={t}>{t}</li>)}
          </ul>
        )}
        {error && <p key={error} ref={showError} id={errorId} role="alert" className="wiz-tenant-err">{error}</p>}
        {/* Το Enter σε πεδίο αποθηκεύει, όπως σε κάθε φόρμα. */}
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
