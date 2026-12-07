'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΠΛΗΡΩΣΕ ΕΝΟΙΚΙΟ»: QR ΤΡΑΠΕΖΑΣ, ΜΙΑ ΑΝΤΙΓΡΑΦΗ ΓΙΑ ΟΛΑ, ΤΑ ΣΤΟΙΧΕΙΑ ΕΝΑ ΕΝΑ
// ─────────────────────────────────────────────────────────────────────────
// Η σειρά είναι η σειρά της δουλειάς:
//   1. QR (EPC069-12, lib/rent/epcQr.ts): σαρώνεται με την εφαρμογή της
//      τράπεζας και η μεταφορά έρχεται συμπληρωμένη.
//   2. Χωρίς QR (πληρωμή από το ίδιο κινητό, ή από υπολογιστή): ΕΝΑ κουμπί
//      αντιγράφει δικαιούχο, IBAN, ποσό και αιτιολογία με αυτή τη σειρά
//      (lib/rent/payCopy.ts). Στο κινητό υπάρχει και «Κοινοποίηση» στο φύλλο της
//      συσκευής, π.χ. προς σημειώσεις ή προς την ίδια την εφαρμογή.
//   3. Τα τέσσερα στοιχεία ένα ένα, με δική τους αντιγραφή.
//   4. «Πώς πληρώνω από την τράπεζά μου», κλειστό, σε τρία βήματα.
// Τα χρήματα πάνε από την τράπεζα του ενοικιαστή στον λογαριασμό του
// ιδιοκτήτη· η σελίδα δεν αγγίζει τίποτα.
//
// ΤΟ QR: 240 εικονοστοιχεία CSS με ζώνη ησυχίας 4 modules σε λευκό, ακόμη και
// σε σκοτεινό θέμα (PAY_QR· το φυλάει το lib/rent/payQr.test.ts). Φτιάχνεται
// στη συσκευή (lib/qr.ts) και η βιβλιοθήκη φορτώνει μόνο όταν χρειάζεται.
// Χωρίς όνομα δικαιούχου το πρότυπο δεν επιτρέπει QR: μένει η αντιγραφή.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check } from 'lucide-react';
import { T, Btn, Disclosure } from '@/components/Theme';
import { epcPayload, PAY_QR } from '@/lib/rent/epcQr';
import { copyAmount, payDetailsText } from '@/lib/rent/payCopy';
import { groupIban } from '@/lib/portal/view';
import { groupRf } from '@/lib/rent/reference';

export interface PayRentWords {
  title: string; qrHint: string; qrAlt: string; beneficiary: string; iban: string; amount: string;
  reference: string; referenceNote: string; copy: string; copied: string; iris: string;
  copyAll: string; copiedAll: string; share: string; howTitle: string; howSteps: string[];
}

/** Τα ελληνικά της κάρτας. Τα αγγλικά τα δίνει η σελίδα (PORTAL_EN). */
const EL: PayRentWords = {
  title: 'Πλήρωσε ενοίκιο', qrHint: 'Σάρωσε με την εφαρμογή της τράπεζάς σου.', qrAlt: 'QR πληρωμής ενοικίου',
  beneficiary: 'Δικαιούχος', iban: 'IBAN', amount: 'Ποσό', reference: 'Αιτιολογία',
  referenceNote: 'Γράψε την αιτιολογία ακριβώς έτσι.', copy: 'Αντιγραφή', copied: 'Αντιγράφηκε', iris: 'IRIS: έρχεται.',
  copyAll: 'Αντιγραφή στοιχείων πληρωμής', copiedAll: 'Αντιγράφηκαν', share: 'Κοινοποίηση',
  howTitle: 'Πώς πληρώνω από την τράπεζά μου',
  howSteps: [
    'Άνοιξε την εφαρμογή της τράπεζάς σου και διάλεξε μεταφορά ή πληρωμή με QR.',
    'Σάρωσε το QR ή επικόλλησε δικαιούχο, IBAN, ποσό και αιτιολογία.',
    'Ενέκρινε τη μεταφορά και πάτησε «Πλήρωσα» εδώ.',
  ],
};

const COPIED_MS = 2000;
const noop = () => () => {};

export default function PayRent({ iban, beneficiary, amount, amountText, rf, period, primary = true, w = EL }: {
  iban: string; beneficiary: string | null; amount: number; amountText: string; rf: string;
  /** «Δεκέμβριος 2026»: ποια δόση πληρώνει αυτό το QR. */
  period: string;
  /** Κύρια ενέργεια της σελίδας; Όχι όταν υπάρχει ήδη «Πληρωμή τώρα» του ιδιοκτήτη. */
  primary?: boolean;
  w?: PayRentWords;
}) {
  const payload = beneficiary ? epcPayload({ name: beneficiary, iban, amount, reference: rf }) : null;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!payload || !canvas.current) return;
    let live = true;
    void import('@/lib/qr').then(m => { if (live && canvas.current) m.drawQrToCanvas(canvas.current, payload, PAY_QR); });
    return () => { live = false; };
  }, [payload]);
  // Το φύλλο κοινοποίησης υπάρχει κυρίως σε κινητά. Στον διακομιστή «όχι», ώστε
  // η πρώτη απόδοση να ταιριάζει με το HTML.
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === 'function', () => false);

  const all = payDetailsText({ beneficiary, iban, amount, rf }, { beneficiary: w.beneficiary, iban: w.iban, amount: w.amount, reference: w.reference });
  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(c => (c === key ? null : c)), COPIED_MS);
    } catch { /* ο χρήστης επιλέγει και αντιγράφει μόνος του */ }
  };
  const share = async () => {
    try { await navigator.share({ title: `${w.title} · ${period}`, text: all }); } catch { /* ακύρωσε */ }
  };

  const rows: Array<{ key: string; label: string; shown: string; value: string; num: boolean }> = [
    ...(beneficiary ? [{ key: 'name', label: w.beneficiary, shown: beneficiary, value: beneficiary.trim(), num: false }] : []),
    { key: 'iban', label: w.iban, shown: groupIban(iban), value: iban.replace(/\s+/g, '').toUpperCase(), num: true },
    { key: 'amount', label: w.amount, shown: amountText, value: copyAmount(amount), num: true },
    ...(rf ? [{ key: 'rf', label: w.reference, shown: groupRf(rf), value: rf, num: true }] : []),
  ];
  const small = { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 } as const;

  return (
    <div data-pay-rent style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>{w.title}</h2>
        <div style={{ ...small, marginTop: 4 }}>{period} · <span style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{amountText}</span></div>
      </div>

      {payload && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          {/* Το λευκό και η ζώνη ησυχίας τα ζωγραφίζει το ίδιο το canvas. Χωρίς
              στρογγυλεμένες γωνίες: θα έκοβαν τη ζώνη ησυχίας στο σκοτεινό θέμα. */}
          <canvas ref={canvas} role="img" aria-label={w.qrAlt} width={PAY_QR.size} height={PAY_QR.size}
            style={{ width: PAY_QR.size, height: PAY_QR.size, border: '1px solid var(--border-subtle)' }} />
          <div style={{ ...small, textAlign: 'center' }}>{w.qrHint}</div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Btn variant={primary ? 'primary' : 'secondary'} field onClick={() => { void copy('all', all); }}>
          {copied === 'all' ? <><Check size={16} aria-hidden="true" />{w.copiedAll}</> : w.copyAll}
        </Btn>
        {canShare && <Btn variant="ghost" field onClick={() => { void share(); }}>{w.share}</Btn>}
      </div>

      <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--border-subtle)' }}>
        {rows.map(r => (
          <div key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 16, justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <dt id={`pay-${r.key}`} style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>{r.label}</dt>
              <dd style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', overflowWrap: 'anywhere',
                ...(r.num ? { fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' } : {}) }}>{r.shown}</dd>
            </div>
            <Btn variant="ghost" onClick={() => { void copy(r.key, r.value); }} describedBy={`pay-${r.key}`}>
              {copied === r.key ? <><Check size={16} aria-hidden="true" />{w.copied}</> : w.copy}
            </Btn>
          </div>
        ))}
      </dl>
      {rf && <div style={small}>{w.referenceNote}</div>}

      <Disclosure summary={w.howTitle}>
        <ol style={{ margin: 0, paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 8, ...small }}>
          {w.howSteps.map(s => <li key={s}>{s}</li>)}
        </ol>
      </Disclosure>
      <div style={small}>{w.iris}</div>
    </div>
  );
}
