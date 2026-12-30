'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΤΕΛΟΣ ΜΙΑΣ ΜΙΣΘΩΣΗΣ: ΠΟΤΕ ΕΦΥΓΕ ΚΑΙ ΠΟΣΗ ΕΓΓΥΗΣΗ ΠΗΡΕ ΠΙΣΩ
// ─────────────────────────────────────────────────────────────────────────
// Το «Αποχώρησε» έγραφε πάντα τη σημερινή ημερομηνία και το «Σήμανση ως επιστραμμένη»
// πάντα ολόκληρη την εγγύηση, ακόμη κι όταν η ίδια οθόνη υπολόγιζε 0,00€ προς
// επιστροφή (εικονικοί πελάτες, 30/12/2026). Και τα δύο ρωτούν πρώτα.
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { Btn, Modal } from '@/components/Theme';
import { useAppEn } from '@/lib/i18n/appEn';
import { athensToday } from '@/lib/core/time';
import { DatePicker, NumberInput } from './UIComponents';

export function MoveOutModal({ name, leaseStart, onClose, onSave }: { name: string; leaseStart: string | null; onClose: () => void; onSave: (date: string) => Promise<void> }) {
  const W = useAppEn('tenants')?.end;
  const [date, setDate] = useState(athensToday());
  const [busy, setBusy] = useState(false);
  const early = !!leaseStart && !!date && date < leaseStart.slice(0, 10);
  return (
    <Modal open onClose={onClose} size="sm" title={W ? W.moveOutTitle : 'Αποχώρηση ενοικιαστή'} subtitle={name}
      footer={<>
        <Btn variant="secondary" onClick={onClose}>{W ? W.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" disabled={busy || !date || early} onClick={async () => { setBusy(true); await onSave(date); setBusy(false); }}>{W ? W.save : 'Καταχώρηση'}</Btn>
      </>}>
      <DatePicker label={W ? W.moveOutDate : 'Ημερομηνία αποχώρησης'} value={date} onChange={setDate} />
      <p style={{ margin: 0, fontSize: 'var(--fs-sm)', lineHeight: 1.5, color: early ? 'var(--negative)' : 'var(--text-secondary)', textWrap: 'pretty' }}>
        {early ? (W ? W.beforeStart : 'Η αποχώρηση δεν μπορεί να είναι πριν από την έναρξη.') : (W ? W.moveOutNote : 'Μεταφέρεται στους προηγούμενους ενοικιαστές και τα ενοίκια σταματούν εκείνη τη μέρα.')}
      </p>
    </Modal>
  );
}

export function DepositReturnModal({ deposit, suggested, onClose, onSave }: { deposit: number; suggested: number; onClose: () => void; onSave: (date: string, amount: number) => Promise<void> }) {
  const W = useAppEn('tenants')?.end;
  const [date, setDate] = useState(athensToday());
  const [amount, setAmount] = useState(String(suggested));
  const [busy, setBusy] = useState(false);
  return (
    <Modal open onClose={onClose} size="sm" title={W ? W.depositTitle : 'Επιστροφή εγγύησης'}
      footer={<>
        <Btn variant="secondary" onClick={onClose}>{W ? W.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" disabled={busy || !date} onClick={async () => { setBusy(true); await onSave(date, Number(amount) || 0); setBusy(false); }}>{W ? W.save : 'Καταχώρηση'}</Btn>
      </>}>
      <NumberInput label={W ? W.depositAmount : 'Πόσα επέστρεψες'} value={amount} onChange={setAmount} suffix="€" max={deposit} />
      <DatePicker label={W ? W.depositDate : 'Ημερομηνία επιστροφής'} value={date} onChange={setDate} />
      <p style={{ margin: 0, fontSize: 'var(--fs-sm)', lineHeight: 1.5, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
        {W ? W.depositNote : 'Προτείνεται η εγγύηση μείον τις απλήρωτες δόσεις και τις φθορές που χρεώθηκαν.'}
      </p>
    </Modal>
  );
}
