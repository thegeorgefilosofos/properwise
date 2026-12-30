'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΠΛΗΡΩΣΕ ΕΝΟΙΚΙΟ»: ΜΙΑ ΑΝΤΙΓΡΑΦΗ ΓΙΑ ΟΛΑ, ΤΑ ΣΤΟΙΧΕΙΑ ΕΝΑ ΕΝΑ, QR ΤΡΑΠΕΖΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Ενα κύριο κουμπί: αντιγράφει δικαιούχο, IBAN, ποσό και αιτιολογία μαζί
// (lib/rent/payCopy.ts). Από κάτω τα τέσσερα, το καθένα με δική του αντιγραφή
// (εικονίδιο). Στο κινητό αυτός είναι ο δρόμος: το QR δεν σαρώνεται από την ίδια
// οθόνη, οπότε μπαίνει τελευταίο. Ιδια σειρά και στον υπολογιστή, με το QR
// στοιχισμένο αριστερά όπως όλα τα άλλα. Το ποσό γράφεται δεξιά, με ψηφία ίσου
// πλάτους, όπως κάθε ποσό της πύλης.
//
// Το ποσό και ο μήνας φαίνονται ήδη στην κεφαλίδα της οφειλής· εδώ ο μήνας
// γράφεται μόνο όταν οφείλονται περισσότεροι από ένας (`period`).
//
// ΤΟ QR: EPC069-12 (lib/rent/epcQr.ts), 240 εικονοστοιχεία CSS με ζώνη ησυχίας
// 4 modules σε λευκό, ακόμη και σε σκοτεινό θέμα (PAY_QR). Φτιάχνεται στη
// συσκευή (lib/qr.ts), η βιβλιοθήκη φορτώνει μόνο όταν χρειάζεται· το
// lib/rent/payQrDecode.test.ts το αποκωδικοποιεί με jsQR. Χωρίς όνομα
// δικαιούχου το πρότυπο δεν επιτρέπει QR: μένει η αντιγραφή.
//
// Τα χρήματα πάνε από την τράπεζα του ενοικιαστή στον λογαριασμό του
// ιδιοκτήτη· η σελίδα δεν αγγίζει τίποτα.
// ═══════════════════════════════════════════════════════════════════════════
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { T, Btn, IconBtn } from '@/components/Theme';
import { epcPayload, PAY_QR } from '@/lib/rent/epcQr';
import { copyAmount, payDetailsText } from '@/lib/rent/payCopy';
import { ibanGroups } from '@/lib/portal/view';
import { groupRf } from '@/lib/rent/reference';

export interface PayRentWords {
  qrHint: string; qrAlt: string; beneficiary: string; iban: string; amount: string;
  reference: string; referenceNote: string; copy: string; copied: string;
  copyAll: string; copiedAll: string; share: string;
}

/** Τα ελληνικά της κάρτας. Τα αγγλικά τα δίνει η σελίδα (PORTAL_EN). */
const EL: PayRentWords = {
  qrHint: 'Σάρωση από άλλη συσκευή με την εφαρμογή της τράπεζας.', qrAlt: 'QR πληρωμής ενοικίου',
  beneficiary: 'Δικαιούχος', iban: 'IBAN', amount: 'Ποσό', reference: 'Αιτιολογία',
  referenceNote: 'Η αιτιολογία γράφεται ακριβώς έτσι.', copy: 'Αντιγραφή', copied: 'Αντιγράφηκε',
  copyAll: 'Αντιγραφή στοιχείων πληρωμής', copiedAll: 'Αντιγράφηκαν', share: 'Κοινοποίηση',
};

const COPIED_MS = 2000;
const noop = () => () => {};

/**
 * Ο IBAN σε τετράδες που δεν σπάνε: η γραμμή αλλάζει μόνο ανάμεσά τους, ποτέ
 * στη μέση μιας τετράδας στα 390. Η αντιγραφή παίρνει πάντα την αρχική τιμή.
 */
export function ibanShown(iban: string): ReactNode {
  return ibanGroups(iban).map((g, i) => (
    <Fragment key={i}>{i ? ' ' : ''}<span style={{ whiteSpace: 'nowrap' }}>{g}</span></Fragment>
  ));
}

export default function PayRent({ iban, beneficiary, amount, amountText, rf, period, primary = true, w = EL }: {
  iban: string; beneficiary: string | null; amount: number; amountText: string; rf: string;
  /** «Δεκέμβριος 2026»: ποια δόση πληρώνει. Κενό όταν οφείλεται μόνο μία. */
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
    try { await navigator.share({ title: period || w.copyAll, text: all }); } catch { /* ακύρωσε */ }
  };

  const rows: Array<{ key: string; label: string; shown: ReactNode; value: string; num: boolean }> = [
    ...(beneficiary ? [{ key: 'name', label: w.beneficiary, shown: beneficiary, value: beneficiary.trim(), num: false }] : []),
    { key: 'iban', label: w.iban, shown: ibanShown(iban), value: iban.replace(/\s+/g, '').toUpperCase(), num: true },
    { key: 'amount', label: w.amount, shown: amountText, value: copyAmount(amount), num: true },
    ...(rf ? [{ key: 'rf', label: w.reference, shown: groupRf(rf), value: rf, num: true }] : []),
  ];
  const small = { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 } as const;

  return (
    <div data-pay-rent style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {period && <div style={{ ...small, fontWeight: 600, color: 'var(--text-primary)' }}>{period}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Btn variant={primary ? 'primary' : 'secondary'} field onClick={() => { void copy('all', all); }}>
          {copied === 'all' ? <><Check size={16} aria-hidden="true" />{w.copiedAll}</> : w.copyAll}
        </Btn>
        {canShare && <Btn variant="ghost" field onClick={() => { void share(); }}>{w.share}</Btn>}
      </div>

      <div>
        <dl style={{ margin: 0, display: 'flex', flexDirection: 'column' }}>
          {rows.map((r, i) => (
            <div key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between', padding: '10px 0', ...(i ? { borderTop: '1px solid var(--border-subtle)' } : {}) }}>
              {r.key === 'amount' ? (
                // ΤΟ ΠΟΣΟ ΣΤΗ ΔΕΞΙΑ ΚΑΘΕΤΗ. Ετικέτα αριστερά, ψηφία δεξιά, όπως στη
                // μίσθωση και στους μήνες· το IBAN και η αιτιολογία μένουν από κάτω
                // από την ετικέτα, γιατί είναι μακριά και διαβάζονται ολόκληρα.
                <div style={{ minWidth: 0, flex: 1, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                  <dt style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{r.label}</dt>
                  <dd style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', textAlign: 'right', whiteSpace: 'nowrap',
                    fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{r.shown}</dd>
                </div>
              ) : (
                <div style={{ minWidth: 0, flex: 1 }}>
                  <dt style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>{r.label}</dt>
                  <dd style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', overflowWrap: 'anywhere',
                    ...(r.num ? { fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' } : {}) }}>{r.shown}</dd>
                </div>
              )}
              <IconBtn size="md" onClick={() => { void copy(r.key, r.value); }} label={copied === r.key ? `${w.copied}: ${r.label}` : `${w.copy}: ${r.label}`}>
                {copied === r.key ? <Check size={18} aria-hidden="true" style={{ color: 'var(--positive)' }} /> : <Copy size={18} aria-hidden="true" />}
              </IconBtn>
            </div>
          ))}
        </dl>
        {rf && <div style={{ ...small, marginTop: 4 }}>{w.referenceNote}</div>}
      </div>

      {payload && (
        <div className="pay-qr" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
          {/* Το λευκό και η ζώνη ησυχίας τα ζωγραφίζει το ίδιο το canvas. Χωρίς
              στρογγυλεμένες γωνίες: θα έκοβαν τη ζώνη ησυχίας στο σκοτεινό θέμα. */}
          <canvas ref={canvas} role="img" aria-label={w.qrAlt} width={PAY_QR.size} height={PAY_QR.size}
            style={{ width: PAY_QR.size, height: PAY_QR.size, border: '1px solid var(--border-subtle)' }} />
          <div style={{ ...small, maxWidth: PAY_QR.size + 40 }}>{w.qrHint}</div>
        </div>
      )}
    </div>
  );
}
