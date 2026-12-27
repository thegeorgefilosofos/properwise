'use client';
// Η ΠΡΟΘΕΣΜΙΑ ΤΗΣ 30/12/2026, ΜΕ ΤΗ ΜΕΡΑ ΤΟΥ ΑΝΑΓΝΩΣΤΗ (27/12/2026). Η σελίδα είναι
// αποθηκευμένη έως μία ημέρα: το HTML φέρνει τη μέρα που αποδόθηκε (`today`) και ο
// περιηγητής τη διορθώνει μόλις φορτώσει, ώστε στις 31/12 να μη γράφει «προλαβαίνεις».
// Το κείμενο κάθε κατάστασης: lib/guides/rentRebate.ts.
import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { athensToday } from '@/lib/core/time';
import { lateRebateText } from '@/lib/guides/rentRebate';

const never = () => () => {};
const now = () => athensToday();

export function LateRebateNote({ today, compact }: { today: string; compact?: boolean }) {
  const t = lateRebateText(useSyncExternalStore(never, now, () => today));
  if (!t) return null;
  if (compact) return (
    <p className="lg-note lg-note-tip" style={{ margin: '0 0 24px' }}>
      {t.line}{' '}
      <Link href="/odigos/epistrofi-enoikiou" className="lp-link po-tap-inline" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{t.open ? 'Τι κάνεις σήμερα' : 'Ο οδηγός'}</Link>
    </p>
  );
  return (
    <div className="lg-note lg-note-tip" style={{ margin: '0 0 20px' }}>
      <strong style={{ display: 'block', marginBottom: 4, color: 'var(--text-primary)' }}>{t.title}</strong>
      {t.body}
    </div>
  );
}
