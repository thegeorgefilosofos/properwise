'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΓΡΑΨΕ ΜΑΣ»: ΜΙΑ ΦΟΡΜΑ ΜΕ ΔΥΟ ΑΠΑΝΤΗΣΕΙΣ (Μ17, αξιολόγηση 23/11/2026)
// ─────────────────────────────────────────────────────────────────────────
// Οι Ρυθμίσεις τελείωναν με δύο φόρμες κειμένου στη σειρά, «Υποστήριξη» και
// «Κάνε το PROPERWISE καλύτερο», με δύο κουμπιά «Αποστολή». Ο χρήστης έπρεπε
// να μαντέψει σε ποια γράφει. Τώρα διαλέγει τι θέλει να πει και η φόρμα
// ακολουθεί. Οι δύο δρόμοι μένουν όπως ήταν: το πρόβλημα φτάνει στην
// υποστήριξη με απάντηση στο email (app/api/support), η ιδέα στη γνώμη με την
// κλήρωσή της (Feedback.tsx). Καμία λέξη χρέωσης ή κλήρωσης δεν γράφεται εδώ.
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { SegmentControl } from './UIComponents';
import SupportForm from './SupportForm';
import Feedback from './Feedback';
import type { PlanId } from '@/lib/billing/plans';
import { T, TT } from '@/components/Theme';

type Kind = 'problem' | 'idea';

export default function WriteToUs({ plan, en }: {
  plan?: PlanId;
  /** Τίτλος και επιλογές στα αγγλικά (settings.ts)· οι φόρμες μένουν ως έχουν. */
  en?: { title: string; problem: string; idea: string; greek?: string };
}) {
  const [kind, setKind] = useState<Kind>('problem');
  return (
    <div>
      {/* Ο τίτλος «Γράψε μας» είναι η γραμμή των Ρυθμίσεων που ανοίγει αυτή τη φόρμα. */}
      <div>
        <SegmentControl ariaLabel={en ? en.title : 'Γράψε μας'} value={kind} onChange={v => setKind(v as Kind)}
          options={[{ value: 'problem', label: en ? en.problem : 'Πρόβλημα' }, { value: 'idea', label: en ? en.idea : 'Ιδέα' }]} />
      </div>
      {/* Στα αγγλικά οι φόρμες μένουν ελληνικές (φάση 9) και το λένε· γράφεις όπως θέλεις. */}
      {en?.greek && <p lang="en" style={{ ...TT.caption, margin: `${T.sp.md}px 0 0` }}>{en.greek}</p>}
      {en?.greek
        ? <div lang="el">{kind === 'problem' ? <SupportForm plan={plan} bare /> : <Feedback target="general" embedded />}</div>
        : kind === 'problem' ? <SupportForm plan={plan} bare /> : <Feedback target="general" embedded />}
    </div>
  );
}
