'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΚΠΤΩΣΗ ΕΝΦΙΑ ΓΙΑ ΑΣΦΑΛΙΣΜΕΝΗ ΚΑΤΟΙΚΙΑ: ΜΙΑ ΚΑΡΤΑ, ΤΗΝ ΩΡΑ ΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Πότε φαίνεται, πόσο αξίζει και ότι προθεσμία δεν υπάρχει ακόμη στον κώδικα:
// όλα στο lib/home/enfiaInsurance.ts. Εδώ μόνο η κάρτα: πρόταση, ποσό αν το
// ξέρουμε, «Πώς το ζητάω» (τρία βήματα και η επίσημη πύλη) και «Έγινε», που την
// κρύβει για τη χρονιά (reminder_dismissals).
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useState } from 'react';
import { teamSay } from '@/lib/core/dbError';
import { ExternalLink, Check } from 'lucide-react';
import { T, TT, Btn, fe, fd } from '@/components/Theme';
import { notify, notifyError } from '@/components/Toast';
import { createClient } from '@/lib/supabase/client';
import { useLoad } from '@/app/hooks/useLoad';
import { doneYears, markDone, undoDone } from '@/lib/data/strImport';
import { enfiaInsuranceReminder } from '@/lib/home/enfiaInsurance';
import { athensToday } from '@/lib/core/time';
import { fpRate } from '@/lib/core/format';
import type { EnfiaSettings, EnfiaFacts } from '@/lib/facts/enfia';

const KIND = 'enfia_insurance' as const;

export default function EnfiaInsuranceCard({ userId, propType, settings, facts }: {
  userId: string; propType: string | null; settings: EnfiaSettings; facts: EnfiaFacts;
}) {
  const supabase = createClient();
  const [done, setDone] = useState<number[] | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const years = await doneYears(supabase, userId, KIND);
    setDone(years);
  }, [supabase, userId]);
  useLoad(load);

  if (done == null) return null;
  const r = enfiaInsuranceReminder({ today: athensToday(), propType, settings, facts, doneYears: done });
  if (!r) return null;

  const finish = async () => {
    setDone(d => [...(d ?? []), r.year]);
    const { error } = await markDone(supabase, userId, KIND, r.year);
    if (error) { setDone(d => (d ?? []).filter(y => y !== r.year)); notifyError(teamSay(error) ?? 'Δεν αποθηκεύτηκε. Δοκίμασε ξανά.'); return; }
    notify(`Εντάξει, δεν θα το ξαναδείς για τον ΕΝΦΙΑ ${r.year}.`, {
      action: { label: 'Αναίρεση', onClick: () => { void undoDone(supabase, userId, KIND, r.year).then(() => setDone(d => (d ?? []).filter(y => y !== r.year))); } },
    });
  };

  // ΕΝΑΣ ΑΡΙΘΜΟΣ ΠΡΩΤΑ (σχέδιο 2026-12): η εξοικονόμηση, όταν τη βγάζει η
  // μηχανή· από κάτω μία πρόταση με τη συνθήκη και πού γίνεται η αίτηση. Το
  // έτος της ασφάλισης είναι το προηγούμενο του ΕΝΦΙΑ, όπως έλεγε το «πέρσι».
  // Το κείμενο ως 68 χαρακτήρες: στα 1280 η πρόταση έπιανε όλο το πλάτος.
  const insured = `αν το σπίτι ήταν ασφαλισμένο το ${r.year - 1} για σεισμό, πυρκαγιά και πλημμύρα`;
  const where = r.deadline ? `Η αίτηση γίνεται στο myPROPERTY, έως ${fd(r.deadline)}.` : 'Η αίτηση γίνεται κάθε χρόνο στο myPROPERTY, ως την προθεσμία της ΑΑΔΕ.';

  return (
    <section className="card enfia-ins" aria-labelledby="enfia-ins-title" style={{ marginBottom: 20, display: 'grid', gap: T.sp.md }}>
      <h2 id="enfia-ins-title" style={{ ...TT.h2, margin: 0 }}>Έκπτωση ΕΝΦΙΑ για ασφαλισμένο σπίτι</h2>
      {r.saving != null ? (
        <div style={{ display: 'grid', gap: T.sp.xs }}>
          <span style={TT.kpi}>{fe(r.saving)}</span>
          <p style={{ ...TT.bodySm, margin: 0, maxWidth: '68ch' }}>
            Περίπου τόσο λιγότερος ΕΝΦΙΑ {r.year}{r.pct != null ? ` (${fpRate(r.pct)})` : ''}, {insured}. {where}
          </p>
        </div>
      ) : (
        <p style={{ ...TT.bodySm, margin: 0, maxWidth: '68ch' }}>
          Ο ΕΝΦΙΑ {r.year} πέφτει{r.pct != null ? ` έως ${fpRate(r.pct)}` : ''} {insured}. {where}
        </p>
      )}
      {open && (
        <ol style={{ ...TT.bodySm, margin: 0, paddingInlineStart: 20, display: 'grid', gap: 4 }}>
          <li>Μπες στο myAADE με τους κωδικούς TAXISnet.</li>
          <li>Άνοιξε το myPROPERTY και την αίτηση για ασφαλισμένη κατοικία.</li>
          <li>Διάλεξε το ακίνητο και γράψε τα στοιχεία του ασφαλιστηρίου.</li>
        </ol>
      )}
      <div style={{ display: 'flex', gap: T.sp.sm, flexWrap: 'wrap' }}>
        {open
          ? <Btn href={r.url} newTab><ExternalLink size={14} aria-hidden="true" />Άνοιγμα myAADE</Btn>
          : <Btn onClick={() => setOpen(true)}>Πώς το ζητάω</Btn>}
        <Btn variant="ghost" onClick={() => { void finish(); }}><Check size={14} aria-hidden="true" />Έγινε</Btn>
      </div>
    </section>
  );
}
