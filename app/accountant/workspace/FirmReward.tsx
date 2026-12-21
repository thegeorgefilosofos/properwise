'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΝΤΑΜΟΙΒΗ ΤΟΥ ΓΡΑΦΕΙΟΥ: «Χ ΑΠΟ 10 ΠΕΛΑΤΕΣ»
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 21/12/2026: ο λογιστής δεν πληρώνει και ανταμείβεται σε
// προϊόν, με μέτρο τους συνδεδεμένους ενεργούς πελάτες. Το πλήθος και η
// ανταμοιβή έρχονται από τη βάση (`my_firm_reward`, 20261221170000)· οι λέξεις
// από το lib/legal/billingWords.ts μέσω του /api/billing/words. Χωρίς λέξεις ή
// χωρίς πλήθος (π.χ. χωρίς δεύτερο βήμα) η κάρτα δεν λέει τίποτα.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { T, TT, Card } from '@/components/Theme';
import { useBillingWords, fillWords } from '@/app/dashboard/components/useBillingWords';
import { myFirmReward } from '@/lib/data/firms';
import { firmRewardState } from '@/lib/billing/firmReward';
import type { FirmRewardRead } from '@/lib/billing/firmReward';

export default function FirmReward({ db, label }: { db: SupabaseClient; label: React.CSSProperties }) {
  const words = useBillingWords();
  const [read, setRead] = useState<FirmRewardRead | null>(null);
  useEffect(() => {
    let live = true;
    void myFirmReward(db).then(r => { if (live) setRead(r); });
    return () => { live = false; };
  }, [db]);

  const w = words?.firmReward;
  if (!w || !read?.member || read.linked == null) return null;
  // Το «πιάστηκε» το λέει η βάση· το πλήθος μόνο δείχνει την πρόοδο.
  const s = firmRewardState(read.linked);
  const pct = Math.min(100, Math.round((s.linked / s.target) * 100));
  const small: React.CSSProperties = { ...TT.bodySm, margin: 0, color: 'var(--text-tertiary)' };

  return (
    <Card gap={false} className="po-noprint">
      <p style={label}>{w.title}</p>
      <p style={{ ...TT.body, margin: '6px 0 0', color: 'var(--text-primary)', fontWeight: 600 }}>{fillWords(w.count, { n: s.linked })}</p>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={s.target} aria-valuenow={Math.min(s.linked, s.target)} aria-label={w.title}
        style={{ height: 6, borderRadius: T.radius.pill, background: 'var(--border-subtle)', margin: '8px 0', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent, var(--text-secondary))' }} />
      </div>
      {(read.earned || s.left > 0) && <p style={{ ...small, color: 'var(--text-secondary)' }}>{read.earned ? w.earned : fillWords(w.toGo, { left: s.left })}</p>}
      <p style={{ ...small, marginTop: 4 }}>{w.rule}</p>
    </Card>
  );
}
