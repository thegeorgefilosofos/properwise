'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΤΟ ΕΝΟΙΚΙΟ ΚΛΕΙΝΕΙ ΜΟΝΟ ΤΟΥ»: Η ΣΥΝΔΕΣΗ ΤΡΑΠΕΖΑΣ ΣΤΗΝ ΚΑΡΤΑ ΤΟΥ ΛΟΓΑΡΙΑΣΜΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Μία γραμμή: ή «Σύνδεση τράπεζας», ή η τράπεζα με την κατάστασή της. Η έγκριση
// γίνεται στη σελίδα της τράπεζας· κωδικοί δεν περνούν ποτέ από εδώ.
//
// ΔΕΝ ΦΑΙΝΕΤΑΙ ΣΕ ΚΑΝΕΝΑΝ ΟΣΟ ΔΕΝ ΔΟΥΛΕΥΕΙ. Χωρίς NEXT_PUBLIC_AIS_ON=1 δεν
// ρωτά ούτε τον διακομιστή· με αυτό, αποφασίζει εκείνος ποιος την έχει
// (lib/banking/auto.ts, `eligible`). Κανένα «Σύντομα», καμία υπόσχεση.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useState } from 'react';
import { T, Btn, InfoBanner } from '@/components/Theme';
import { notify, notifyError } from '@/components/Toast';
import { CustomSelect as SelectField } from './UIComponents';

export const BANK_ON = process.env.NEXT_PUBLIC_AIS_ON === '1';

interface Connection { id: string; institutionId: string; institutionName: string; status: string; state: { usable: boolean; needsRenewal: boolean; message: string } }

/** Τι λέγεται στην επιστροφή από την τράπεζα. */
const BACK = {
  ok: 'Η τράπεζα συνδέθηκε. Τα ενοίκια θα σημειώνονται μόνα τους.',
  no: 'Η σύνδεση δεν ολοκληρώθηκε. Τίποτα δεν άλλαξε.',
  account: 'Δεν εγκρίθηκε ο λογαριασμός όπου μπαίνει το ενοίκιο. Στην επόμενη προσπάθεια διάλεξέ τον στην τράπεζα.',
} as const;

async function ask<R>(body: Record<string, string>): Promise<R | null> {
  try {
    const r = await fetch('/api/banking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json() as R & { error?: string };
    if (!r.ok) { notifyError(j.error || 'Η τράπεζα δεν απάντησε. Νέα προσπάθεια σε λίγο.'); return null; }
    return j;
  } catch { notifyError('Χωρίς σύνδεση. Νέα προσπάθεια σε λίγο.'); return null; }
}

export default function BankConnect({ onChanged }: { onChanged: () => void }) {
  const [own, setOwn] = useState<Connection[] | null>(null);
  const [banks, setBanks] = useState<Array<{ id: string; name: string }> | null>(null);
  const [bank, setBank] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<keyof typeof BACK | null>(null);

  const load = useCallback(async () => {
    const j = await fetch('/api/banking').then(r => (r.ok ? r.json() : null), () => null) as { available?: boolean; connections?: Connection[] } | null;
    return j?.available ? (j.connections ?? []).filter(c => c.status !== 'revoked') : null;
  }, []);
  useEffect(() => {
    let live = true;
    void load().then(cs => {
      if (!live) return;
      setOwn(cs);
      // Επιστροφή από την τράπεζα: λέγεται μία φορά και φεύγει από τη διεύθυνση.
      const u = new URL(window.location.href), r = u.searchParams.get('bank');
      if (r === 'ok' || r === 'no' || r === 'account') { setResult(r); u.searchParams.delete('bank'); window.history.replaceState(window.history.state, '', u); }
    });
    return () => { live = false; };
  }, [load]);
  if (!own) return null;

  const pick = async () => {
    setBusy(true);
    const j = await ask<{ banks: Array<{ id: string; name: string }> }>({ op: 'banks' });
    setBusy(false);
    if (j) { setBanks(j.banks); setBank(j.banks[0]?.id ?? ''); }
  };
  const go = async (id: string) => {
    setBusy(true);
    const j = await ask<{ url: string }>({ op: 'start', bank: id });
    if (j?.url.startsWith('https://')) window.location.assign(j.url); else setBusy(false);
  };
  const check = async () => {
    setBusy(true);
    const j = await ask<{ settled: number; skipped: string; failed: boolean }>({ op: 'sync' });
    setBusy(false);
    if (!j) return;
    if (j.settled) { notify(j.settled === 1 ? 'Βρέθηκε 1\u00a0ενοίκιο και σημειώθηκε ως πληρωμένο.' : `Βρέθηκαν ${j.settled}\u00a0ενοίκια και σημειώθηκαν ως πληρωμένα.`); onChanged(); }
    else notify(j.failed ? 'Η τράπεζα δεν απάντησε. Νέα προσπάθεια σε λίγο.' : j.skipped === 'recent' ? 'Ελέγχθηκε πριν από λίγο.' : 'Κανένα νέο ενοίκιο στην τράπεζα.');
  };
  const stop = async (id: string) => { setBusy(true); if (await ask({ op: 'stop', id })) { setOwn(await load()); notify('Η σύνδεση διακόπηκε.'); } setBusy(false); };

  const small = { fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5 } as const;
  const body = { fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.4 } as const;
  const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' as const, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' };
  return (
    <div data-bank-connect style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {result && <div role="status"><InfoBanner tone={result === 'ok' ? 'positive' : 'warning'}>{BACK[result]}</InfoBanner></div>}
      {own.map(c => (
        <div key={c.id} style={row}>
          <div style={{ minWidth: 0 }}>
            <div style={body}>{c.institutionName}</div>
            <div style={small}>{c.state.message}</div>
          </div>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {c.state.usable && !c.state.needsRenewal
              ? <Btn variant="secondary" onClick={() => { void check(); }} disabled={busy}>Έλεγχος τώρα</Btn>
              : <Btn variant="secondary" onClick={() => { void go(c.institutionId); }} disabled={busy}>Ανανέωση</Btn>}
            <Btn variant="ghost" onClick={() => { void stop(c.id); }} disabled={busy}>Διακοπή</Btn>
          </span>
        </div>
      ))}
      {!own.length && !banks && (
        <div style={row}>
          <div style={{ minWidth: 0, flex: '1 1 220px' }}>
            <div style={body}>Αυτόματο «Πληρώθηκε»</div>
            <div style={small}>Εγκρίνεις στην τράπεζά σου μόνο ανάγνωση. Κωδικούς δεν βλέπουμε.</div>
          </div>
          <Btn variant="secondary" onClick={() => { void pick(); }} disabled={busy}>Σύνδεση τράπεζας</Btn>
        </div>
      )}
      {!own.length && banks && (
        <div style={{ ...row, flexDirection: 'column', alignItems: 'stretch' }}>
          <SelectField label="Η τράπεζά σου" value={bank} onChange={setBank} options={banks.map(b => ({ value: b.id, label: b.name }))} />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Btn variant="ghost" onClick={() => setBanks(null)}>Ακύρωση</Btn>
            <Btn variant="secondary" onClick={() => { void go(bank); }} disabled={busy || !bank}>Συνέχεια στην τράπεζα</Btn>
          </div>
        </div>
      )}
    </div>
  );
}
