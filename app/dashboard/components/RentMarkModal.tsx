'use client';
// Η ΕΙΣΠΡΑΞΗ ΜΙΑΣ ΔΟΣΗΣ: ΠΟΣΟ ΜΠΗΚΕ, ΠΟΤΕ ΚΑΙ ΠΩΣ. Το παράθυρο έγραφε πάντα τη σημερινή
// ημερομηνία και ολόκληρο το ποσό (εικονικοί πελάτες, 30/12/2026). Λιγότερα από τη δόση
// γράφονται ως μερική πληρωμή και το υπόλοιπο μένει απλήρωτο.
import { useState } from 'react';
import { Btn, Modal, T, fe } from '@/components/Theme';
import { useAppEn } from '@/lib/i18n/appEn';
import { athensToday } from '@/lib/core/time';
import { roundHalfUp } from '@/lib/core/money';
import type { PayMethod } from '@/lib/rent/payMethods';
import { CustomSelect, DatePicker, NumberInput, TextInput } from './UIComponents';

export interface RentMark { amount: number; method: PayMethod; receipt: string; date: string }

export default function RentMarkModal({ title, owed, declaredAt, methods, onClose, onSave }: {
  title: string; owed: number;
  /** Η ημέρα που ο ενοικιαστής πάτησε «Πλήρωσα»: από εκεί ξεκινά η ημερομηνία. */
  declaredAt?: string | null;
  methods: { value: string; label: string }[];
  onClose: () => void; onSave: (m: RentMark) => Promise<void>;
}) {
  const E = useAppEn('tenants');
  const W = E?.pay;
  const [amount, setAmount] = useState(String(owed));
  const [method, setMethod] = useState<PayMethod>('Τραπεζική κατάθεση');
  const [receipt, setReceipt] = useState('');
  const [date, setDate] = useState(() => (declaredAt ? athensToday(new Date(declaredAt)) : athensToday()));
  const value = roundHalfUp(Number(amount) || 0, 2);
  const rest = roundHalfUp(owed - value, 2);
  return (
    <Modal open onClose={onClose} size="sm" title={W ? W.markTitle : 'Σήμανση ως πληρωμένο'} subtitle={title}
      footer={<>
        <Btn variant="secondary" onClick={onClose}>{W ? W.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" disabled={!(value > 0)} onClick={() => { onClose(); void onSave({ amount: value, method, receipt, date: date || athensToday() }); }}>{W ? W.record : 'Καταχώρηση'}</Btn>
      </>}>
      <NumberInput label={W ? W.amountIn : 'Ποσό που μπήκε'} value={amount} onChange={setAmount} suffix="€" max={owed} />
      {value > 0 && rest > 0 && <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.5 }}>{W ? W.partialRest(fe(rest)) : `Μένουν απλήρωτα ${fe(rest)}.`}</div>}
      <DatePicker label={W ? W.paidDate : 'Ημερομηνία πληρωμής'} value={date} onChange={setDate} />
      <CustomSelect label={W ? W.method : 'Τρόπος πληρωμής'} value={method} onChange={v => setMethod(v as PayMethod)} options={methods} />
      {/* Η μερική πληρωμή δεν κρατά σύνδεσμο: καλύτερα να μη ζητηθεί παρά να χαθεί. */}
      {rest <= 0 && <TextInput label={W ? W.receiptLink : 'Σύνδεσμος απόδειξης (προαιρετικό)'} value={receipt} onChange={setReceipt} placeholder="https://…" />}
    </Modal>
  );
}
