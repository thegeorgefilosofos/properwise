'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΤΙ ΙΣΧΥΕΙ ΓΙΑ ΣΕΝΑ»: Η ΠΡΩΤΗ ΚΑΡΤΑ ΤΟΥ ΣΧΕΔΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Τρία έως πέντε σημεία για το ακίνητο, όπως τα βγάζει το
// lib/property/statusGuide.ts. Κάθε γραμμή λέει δύο πράγματα κλειστή: τι ισχύει
// και τι κάνεις τώρα. Ανοιχτή, γιατί και από πού: η πηγή με σύνδεσμο και η
// ημερομηνία που ελέγχθηκε, ή ρητά «προς επιβεβαίωση».
//
// ΚΑΝΕΝΑ ΚΟΥΜΠΙ. Η κάρτα ενημερώνει· η πράξη ζει στη «Σειρά» από κάτω, με τα
// κουτάκια της. Ετσι το μπλε της οθόνης μένει ένα.
// ═══════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { TT, Card, SecHdr, Disclosure, T } from '@/components/Theme';
import { hyphenate } from '@/lib/core/hyphenate';
import { grDate } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { statusGuide, type GuideItem } from '@/lib/property/statusGuide';
import type { DisputeKind } from '@/lib/property/plan';
import type { PropertyStatus } from '@/lib/property/status';
import type { EnfiaSettings, EnfiaFacts } from '@/lib/facts/enfia';
import { useAppEn } from '@/lib/i18n/appEn';

export default function StatusGuideCard({ status, disputeKind, enfia, sqm, propType }: {
  status: PropertyStatus;
  disputeKind: DisputeKind;
  /** `null` όσο φορτώνουν οι ρυθμίσεις του ΕΝΦΙΑ: η γραμμή μένει χωρίς ποσό. */
  enfia: { settings: EnfiaSettings; facts: EnfiaFacts } | null;
  sqm: number | null;
  propType: string | null;
}) {
  const PL = useAppEn('plan');
  const items = useMemo(() => {
    const gr = statusGuide({ status, today: athensToday(), disputeKind, enfia, sqm, propType });
    return PL ? gr.map(PL.guideItem) : gr;
  }, [status, disputeKind, enfia, sqm, propType, PL]);
  if (items.length === 0) return null;

  const checked = (it: GuideItem): string => {
    const s = it.source;
    if (!s.asOf) return PL ? PL.toBeConfirmed : 'Προς επιβεβαίωση';
    const d = grDate(s.asOf);
    if (s.by === 'tool') return PL ? PL.readByTool(d) : `Διαβάστηκε ${d}, χωρίς ανθρώπινο έλεγχο ακόμη`;
    return PL ? PL.checked(d) : `Ελέγχθηκε ${d}`;
  };

  return (
    <Card pad="lg" gap={false} className="status-guide" style={{ marginBottom: T.sp.lg }}>
      <SecHdr label={PL ? PL.whatAppliesToYou : 'Τι ισχύει για σένα'} />
      <div className="sg-list">
        {/* ΤΙΤΛΟΣ ΚΑΙ ΕΠΟΜΕΝΗ ΕΝΕΡΓΕΙΑ ΣΕ ΔΥΟ ΣΕΙΡΕΣ. Ο τίτλος του Disclosure
            είναι inline-flex με αναδίπλωση: δύο span δίπλα δίπλα κολλούσαν σε
            μία πρόταση («…428,00€Πλήρωσε…»). Η στήλη τα χωρίζει. */}
        {items.map((it, i) => (
          <Disclosure key={it.id} className="sg-item"
            style={{ borderTop: i > 0 ? '1px solid var(--border-subtle)' : undefined, padding: `${T.sp.md}px 0` }}
            summary={
              <span className="sg-sum" style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <span className="sg-title" style={{ ...TT.body, display: 'block', fontWeight: 600, color: 'var(--text-primary)' }}>{it.title}</span>
                <span className="sg-next" style={{ ...TT.bodySm, display: 'block', color: 'var(--text-secondary)' }}>{it.next}</span>
              </span>
            }>
            <div className="sg-body" style={{ ...TT.bodySm, color: 'var(--text-secondary)', paddingTop: T.sp.sm }}>
              <p style={{ margin: 0 }}>{hyphenate(it.detail)}</p>
              <p className="sg-src" style={{ ...TT.caption, color: 'var(--text-tertiary)', margin: '8px 0 0' }}>
                <span style={{ display: 'block' }}>
                  {PL ? PL.source : 'Πηγή'}:{' '}
                  <a href={it.source.href} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 }}>{it.source.law}</a>
                </span>
                <span style={{ display: 'block' }}>{checked(it)}</span>
              </p>
            </div>
          </Disclosure>
        ))}
      </div>
    </Card>
  );
}
