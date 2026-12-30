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
import { leaseDraft } from '@/lib/tenant/leaseDraft';

const num = (s: string) => { const v = parseFloat(s.replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : null; };

export default function NewTenantQuick({ userId, property, onClose, onSaved, onFull }: {
  userId: string;
  property: { id: string; name: string; prop_type?: string | null; target_rent?: number | null };
  onClose: () => void; onSaved: () => void;
  /** «Όλα τα στοιχεία»: η πλήρης φόρμα με ό,τι έχει ήδη γραφτεί. */
  onFull: (form: TenantForm) => void;
}) {
  const [supabase] = useState(createClient);
  const W = useAppEn('wizard');
  const [rent, setRent] = useState(property.target_rent && property.target_rent > 0 ? String(property.target_rent) : '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  /** Όσα διάβασε το μισθωτήριο και δεν έχουν πεδίο εδώ (ΑΦΜ, εγγύηση, ημέρα πληρωμής). */
  const [more, setMore] = useState<Partial<TenantForm>>({});
  /** Τι έγινε με το χαρτί: διαβάστηκε, ή δεν ήταν μισθωτήριο. */
  const [read, setRead] = useState<'' | 'ok' | 'other'>('');
  const errorId = useId();
  const typed = () => setError('');
  // Στο τηλέφωνο το σφάλμα γράφεται κάτω από την άκρη της οθόνης: έρχεται μπροστά.
  const showError = (el: HTMLParagraphElement | null) => { el?.scrollIntoView({ block: 'nearest' }); };
  const lease = useTenantFields({
    propType: property.prop_type, rent: num(rent), onTyped: typed, more,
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

  // ΤΟ ΜΙΣΘΩΤΗΡΙΟ ΓΕΜΙΖΕΙ ΤΗ ΦΟΡΜΑ (30/12/2026). Το όνομα, τα ποσά και οι ημερομηνίες
  // είναι ήδη γραμμένα στο χαρτί που έχει ο ιδιοκτήτης. Τίποτα δεν αποθηκεύεται πριν
  // το δει και πατήσει «Αποθήκευση».
  const fromLease = (doc: Parameters<typeof leaseDraft>[0]) => {
    const d = leaseDraft(doc);
    if (!d) { setRead('other'); return; }
    lease.fill({ tenantName: d.name, leaseStart: d.start, leaseEnd: d.end });
    if (d.rent) setRent(d.rent);
    setMore(d.more);
    setRead('ok');
  };

  const close = async () => { if (!saving && (!lease.typed || await confirmDiscard())) onClose(); };
  const save = async () => {
    const bad = !lease.draft.tenantName.trim() ? lease.problem()
      : !num(rent) ? (W ? W.tenant.needsRent : 'Γράψε το μηνιαίο μίσθωμα.')
      : !lease.leaseStart ? (W ? W.tenant.needsStart : 'Διάλεξε την έναρξη της μίσθωσης.')
      : lease.problem();
    if (bad) { setError(bad); return; }
    setSaving(true); setError('');
    const res = await writeTenant(supabase, { propertyId: property.id, userId, form: lease.form(), pastPaid: lease.pastPaid === true, W });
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
          <ScanButton label={W ? W.tenant.scan : 'Συμπλήρωση από το μισθωτήριο'} words={W?.tenant.scanWords} onExtract={fromLease}
            hint={read === 'ok' ? (W ? W.tenant.scanOk : 'Συμπληρώθηκε από το μισθωτήριο. Έλεγξέ το πριν το αποθηκεύσεις.')
              : read === 'other' ? (W ? W.tenant.scanOther : 'Αυτό δεν μοιάζει με μισθωτήριο. Συμπλήρωσε τα τέσσερα στοιχεία εδώ.')
              : (W ? W.tenant.scanHint : 'Φωτογραφία ή PDF. Διαβάζεται με AI και το ελέγχεις πριν αποθηκευτεί.')} />
          {/* Ο αναγνώστης οθόνης ακούει ότι η φόρμα γέμισε. */}
          <span role="status" className="sr-only">{read === 'ok' ? (W ? W.tenant.scanOk : 'Συμπληρώθηκε από το μισθωτήριο.') : ''}</span>
        </div>
        {lease.fields}
        {error && <p key={error} ref={showError} id={errorId} role="alert" className="wiz-tenant-err">{error}</p>}
        {/* Το Enter σε πεδίο αποθηκεύει, όπως σε κάθε φόρμα. */}
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
