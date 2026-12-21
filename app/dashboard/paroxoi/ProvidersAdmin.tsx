'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΠΑΡΟΧΟΙ»: ΕΝΑ ΠΑΤΗΜΑ ΑΝΑ ΠΑΡΟΧΟ, ΑΦΟΥ ΑΝΟΙΧΤΕΙ Η ΠΗΓΗ (Γ1)
// ─────────────────────────────────────────────────────────────────────────
// Κάθε γραμμή: όνομα, ΑΦΜ, η πηγή (νέα καρτέλα), το απόσπασμα με το ΑΦΜ και τα
// είδη ως chips, προσυμπληρωμένα από τις προτάσεις (lib/mydata/suggestedKinds.ts).
// Ενα κουμπί: «Επαλήθευσα». Η βάση σφραγίζει ποιος και πότε· η οθόνη δείχνει
// μετά «Επαληθεύτηκε ηη/μμ/εεεε» και «Αναίρεση», που σβήνει τη γραμμή.
//
// ΚΑΝΕΝΑ ΚΥΡΙΟ ΚΟΥΜΠΙ. Δεκατρία γεμάτα κουμπιά στη σειρά δεν είναι «ένα κύριο
// ανά οθόνη»· το «Επαλήθευσα» είναι δευτερεύον σε κάθε γραμμή, όπως η
// «Καταχώρηση» στα Εισερχόμενα.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Card, Btn, ChipToggle, fd } from '@/components/Theme';
import { notifyError } from '@/components/Toast';
import { PROVIDERS, KINDS, KIND_CATEGORY, type ProviderKind } from '@/lib/mydata/providers';
import { suggestedKinds } from '@/lib/mydata/suggestedKinds';
import * as pv from '@/lib/data/providerVerifications';

export default function ProvidersAdmin() {
  const supabase = useMemo(() => createClient(), []);
  const [done, setDone] = useState<Record<string, pv.AdminRow>>({});
  const [kinds, setKinds] = useState<Record<string, ProviderKind[]>>(() =>
    Object.fromEntries(PROVIDERS.map(p => [p.afm, p.kinds.length ? [...p.kinds] : suggestedKinds(p)])));
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    pv.adminRows(supabase).then(({ rows, error }) => {
      if (!live) return;
      if (error) notifyError('Οι επαληθεύσεις δεν διαβάστηκαν');
      setDone(Object.fromEntries(rows.map(r => [r.afm, r])));
    });
    return () => { live = false; };
  }, [supabase]);

  const toggle = (afm: string, k: ProviderKind) =>
    setKinds(x => ({ ...x, [afm]: x[afm]?.includes(k) ? x[afm].filter(y => y !== k) : [...(x[afm] ?? []), k] }));

  const verify = async (afm: string, source: string) => {
    setBusy(afm);
    const { row, error } = await pv.verify(supabase, afm, kinds[afm] ?? [], source);
    setBusy(null);
    if (error || !row) { notifyError('Η επαλήθευση δεν γράφτηκε'); return; }
    setDone(x => ({ ...x, [afm]: row }));
  };

  const undo = async (afm: string) => {
    setBusy(afm);
    const { error } = await pv.unverify(supabase, afm);
    setBusy(null);
    if (error) { notifyError('Η αναίρεση δεν έγινε. Δοκίμασε ξανά.'); return; }
    setDone(x => { const { [afm]: _gone, ...rest } = x; return rest; });
  };

  return (
    <div style={{ display: 'grid', gap: T.sp.md }}>
      {PROVIDERS.map(p => {
        const row = done[p.afm];
        const stamped = row?.verified_at ?? p.checkedAt;
        const chosen = row ? row.kinds : kinds[p.afm] ?? [];
        return (
          <Card key={p.afm} gap={false}>
            <div style={{ display: 'grid', gap: 10, minWidth: 0 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 8 }}>
                <span style={{ ...TT.body, fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</span>
                <span style={{ ...TT.bodySm, color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>ΑΦΜ {p.afm}</span>
                <a href={p.source} target="_blank" rel="noopener noreferrer" style={{ ...TT.bodySm, marginLeft: 'auto' }}>Πηγή</a>
              </div>
              <blockquote style={{ ...TT.bodySm, margin: 0, color: 'var(--text-tertiary)', overflowWrap: 'anywhere' }}>{p.quote}</blockquote>
              <div role="group" aria-label={`Είδη: ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {KINDS.map(k => (
                  <ChipToggle key={k} on={chosen.includes(k)} disabled={!!stamped || busy === p.afm} onClick={() => toggle(p.afm, k)}>
                    {KIND_CATEGORY[k].label}
                  </ChipToggle>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                {stamped ? (
                  <>
                    <span style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>Επαληθεύτηκε {fd(stamped)}</span>
                    {row && <Btn variant="ghost" onClick={() => void undo(p.afm)} disabled={busy === p.afm}>Αναίρεση</Btn>}
                  </>
                ) : (
                  <Btn variant="secondary" onClick={() => void verify(p.afm, p.source)} disabled={busy === p.afm || !chosen.length}>Επαλήθευσα</Btn>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
