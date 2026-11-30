'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΠΛΗΡΩΘΗΚΕ» ΣΕ ΕΝΑ ΠΑΤΗΜΑ, ΔΙΠΛΑ ΣΤΗ ΔΟΣΗ ΤΟΥ ΜΗΝΑ
// ─────────────────────────────────────────────────────────────────────────
// Μία σειρά: η δόση με το ποσό της και δύο κουμπιά. Το «Πληρώθηκε» γράφει την
// είσπραξη (σήμερα, με τον τρόπο της μίσθωσης) και το μήνυμα που ακολουθεί
// έχει την αναίρεση. Το «Λεπτομέρειες» ανοίγει το παράθυρο της είσπραξης, για
// άλλη ημερομηνία ή άλλο τρόπο, μόνο όταν το θέλει ο ιδιοκτήτης.
//
// Ζει στην αρχική (CashHero) και στην κάρτα του ενοικιαστή (TabTenant). Η
// λογική είναι στο lib/home/rentTap.ts, η εγγραφή στο rentPaid.ts.
//
// ΟΧΙ ΚΥΡΙΟ ΚΟΥΜΠΙ. Στην αρχική το μόνο κύριο κουμπί είναι το επόμενο βήμα του
// «Η χρονιά σου» («Πιο απλό, 3»). Το «Πληρώθηκε» είναι δευτερεύον, με σημάδι.
// ═══════════════════════════════════════════════════════════════════════════
import { Check } from 'lucide-react';
import { T, Btn, fe } from '@/components/Theme';
import { useAppEn } from '@/lib/i18n/appEn';
import type { RentTap as Tap } from '@/lib/home/rentTap';

export default function RentTap({ tap, onPaid, onDetails, busy = false }: {
  tap: Tap;
  onPaid: () => void;
  onDetails: () => void;
  busy?: boolean;
}) {
  const C = useAppEn('overview')?.cash.tap;
  return (
    <div className="rent-tap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.md, flexWrap: 'wrap' }}>
      <span style={{ display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0, fontFamily: T.font.sans, fontSize: 'var(--fs-md)', color: 'var(--text-primary)' }}>
        <span>{C ? C.label(tap.month - 1) : tap.label}</span>
        <span style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{fe(tap.amount)}</span>
      </span>
      <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Btn onClick={busy ? undefined : onPaid} disabled={busy} className="rent-tap-paid">
          <Check size={14} aria-hidden="true" />{C ? C.paid : 'Πληρώθηκε'}
        </Btn>
        <Btn variant="ghost" onClick={onDetails}>{C ? C.details : 'Λεπτομέρειες'}</Btn>
      </span>
    </div>
  );
}
