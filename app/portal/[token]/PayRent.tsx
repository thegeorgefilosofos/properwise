'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΠΛΗΡΩΣΕ ΕΝΟΙΚΙΟ»: QR ΤΡΑΠΕΖΑΣ ΚΑΙ ΤΑ ΤΕΣΣΕΡΑ ΣΤΟΙΧΕΙΑ ΜΕ ΑΝΤΙΓΡΑΦΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο ενοικιαστής σαρώνει το QR (EPC069-12, lib/rent/epcQr.ts) με την εφαρμογή
// της τράπεζάς του και η μεταφορά έρχεται συμπληρωμένη: δικαιούχος, IBAN,
// ποσό και αναφορά RF της δόσης. Οποιος πληρώνει από υπολογιστή αντιγράφει
// τα τέσσερα με ένα πάτημα το καθένα. Τα χρήματα πάνε από την τράπεζά του
// στον λογαριασμό του ιδιοκτήτη· η σελίδα δεν αγγίζει τίποτα.
//
// ΤΟ QR ΦΤΙΑΧΝΕΤΑΙ ΣΤΗ ΣΥΣΚΕΥΗ (lib/qr.ts) και η βιβλιοθήκη του φορτώνει μόνο
// όταν υπάρχει κάτι να πληρωθεί, ώστε η πύλη να μην τη σηκώνει πάντα.
//
// Χωρίς όνομα δικαιούχου το πρότυπο δεν επιτρέπει QR: μένουν τα στοιχεία με
// αντιγραφή. Καλύτερα κανένα QR παρά QR που η τράπεζα απορρίπτει.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react';
import { T, Btn } from '@/components/Theme';
import { epcPayload } from '@/lib/rent/epcQr';
import { groupIban } from '@/lib/portal/view';
import { groupRf } from '@/lib/rent/reference';

export interface PayRentWords {
  title: string; qrHint: string; qrAlt: string; beneficiary: string; iban: string; amount: string;
  reference: string; referenceNote: string; copy: string; copied: string; iris: string;
}

/** Τα ελληνικά της κάρτας. Τα αγγλικά τα δίνει η σελίδα (PORTAL_EN). */
const EL: PayRentWords = {
  title: 'Πλήρωσε ενοίκιο', qrHint: 'Σάρωσε με την εφαρμογή της τράπεζάς σου.', qrAlt: 'QR πληρωμής ενοικίου',
  beneficiary: 'Δικαιούχος', iban: 'IBAN', amount: 'Ποσό', reference: 'Αιτιολογία',
  referenceNote: 'Γράψε την αιτιολογία ακριβώς έτσι.', copy: 'Αντιγραφή', copied: 'Αντιγράφηκε', iris: 'IRIS: έρχεται.',
};

export default function PayRent({ iban, beneficiary, amount, amountText, rf, w = EL }: {
  iban: string; beneficiary: string | null; amount: number; amountText: string; rf: string; w?: PayRentWords;
}) {
  const payload = beneficiary ? epcPayload({ name: beneficiary, iban, amount, reference: rf }) : null;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!payload || !canvas.current) return;
    let live = true;
    void import('@/lib/qr').then(m => { if (live && canvas.current) m.drawQrToCanvas(canvas.current, payload, { size: 200, margin: 4 }); });
    return () => { live = false; };
  }, [payload]);

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(c => (c === key ? null : c)), 1800);
    } catch { /* ο χρήστης επιλέγει και αντιγράφει μόνος του */ }
  };

  const rows: Array<{ key: string; label: string; shown: string; value: string }> = [
    ...(beneficiary ? [{ key: 'name', label: w.beneficiary, shown: beneficiary, value: beneficiary }] : []),
    { key: 'iban', label: w.iban, shown: groupIban(iban), value: iban.replace(/\s+/g, '') },
    { key: 'amount', label: w.amount, shown: amountText, value: amount.toFixed(2).replace('.', ',') },
    ...(rf ? [{ key: 'rf', label: w.reference, shown: groupRf(rf), value: rf }] : []),
  ];

  return (
    <div data-pay-rent style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>{w.title}</h2>
      {payload && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <canvas ref={canvas} role="img" aria-label={w.qrAlt} width={200} height={200}
            style={{ width: 200, height: 200, borderRadius: T.radius.inner, background: '#ffffff', border: '1px solid var(--border-subtle)' }} />
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.5, maxWidth: 300 }}>{w.qrHint}</div>
        </div>
      )}
      <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {rows.map(r => (
          <div key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <dt id={`pay-${r.key}`} style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 2 }}>{r.label}</dt>
              <dd style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', overflowWrap: 'anywhere',
                ...(r.key === 'name' ? {} : { fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }) }}>{r.shown}</dd>
            </div>
            <Btn variant="secondary" onClick={() => { void copy(r.key, r.value); }} describedBy={`pay-${r.key}`}>
              {copied === r.key ? w.copied : w.copy}
            </Btn>
          </div>
        ))}
      </dl>
      {rf && <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>{w.referenceNote}</div>}
      <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>{w.iris}</div>
    </div>
  );
}
