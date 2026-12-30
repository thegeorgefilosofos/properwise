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
import { lateWords, type RentTap as Tap } from '@/lib/home/rentTap';
import { fn } from '@/lib/core/format';

// ═══ Η ΔΟΣΗ ΠΟΥ ΑΡΓΗΣΕ (16/12/2026) ══════════════════════════════════════
// Με `late` (ημέρες), η σειρά γίνεται η ενέργεια της κάρτας: η δόση και η
// καθυστέρηση αριστερά, το ποσό δεξιά σε στήλη αριθμών, από κάτω τα δύο
// κουμπιά. Το «Πληρώθηκε» γίνεται κύριο μόνο όταν το ζητά η οθόνη (`primary`):
// ένα μπλε κουμπί ανά οθόνη, στην πρώτη κάρτα που χρωστά.
export default function RentTap({ tap, onPaid, onDetails, busy = false, late, primary = false }: {
  tap: Tap;
  onPaid: () => void;
  onDetails: () => void;
  busy?: boolean;
  /** Ημέρες καθυστέρησης της δόσης (lib/home/rentTap.ts, rentOverdueOldest). */
  late?: number;
  /** Το μοναδικό κύριο κουμπί της οθόνης. */
  primary?: boolean;
}) {
  const C = useAppEn('overview')?.cash.tap;
  // Δηλωμένη από τον ενοικιαστή: ίδια σειρά, χωρίς κόκκινο. Η καθυστέρηση δεν ισχύει
  // πια με βεβαιότητα· λείπει μόνο η επιβεβαίωση.
  if (late != null || tap.declared) return (
    <div className="rent-tap rent-tap-late" style={{ display: 'flex', flexDirection: 'column', gap: T.sp.sm }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', columnGap: T.sp.md, alignItems: 'baseline' }}>
        <span style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-md)', color: 'var(--text-primary)', minWidth: 0 }}>{C ? C.label(tap.month - 1) : tap.label}</span>
        <span style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontWeight: 600, fontSize: 'var(--fs-md)', color: 'var(--text-primary)', textAlign: 'right', whiteSpace: 'nowrap' }}>{fe(tap.amount)}</span>
        <span style={{ gridColumn: '1 / -1', fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', fontWeight: 600, color: tap.declared ? 'var(--text-secondary)' : 'var(--negative)' }}>{tap.declared ? (C ? C.declared : 'Ο ενοικιαστής δήλωσε ότι πλήρωσε') : C ? C.late(late ?? 0) : lateWords(late ?? 0, fn)}</span>
      </div>
      {/* `act-row` (νοικοκύρεμα, 21/12/2026): στο τηλέφωνο δύο ίσα κελιά, όχι
          κουμπί αριστερά και λέξη να αιωρείται δίπλα του. */}
      <span className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Btn variant={primary ? 'primary' : 'secondary'} onClick={busy ? undefined : onPaid} disabled={busy} className="rent-tap-paid">
          <Check size={14} aria-hidden="true" />{C ? C.paid : 'Πληρώθηκε'}
        </Btn>
        <Btn variant="ghost" onClick={onDetails}>{C ? C.details : 'Λεπτομέρειες'}</Btn>
      </span>
    </div>
  );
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
