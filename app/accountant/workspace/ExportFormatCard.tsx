'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΣΕ ΠΟΙΑ ΜΟΡΦΗ ΠΑΙΡΝΕΙΣ ΤΑ ΑΡΧΕΙΑ ΤΩΝ ΠΕΛΑΤΩΝ ΣΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Ο λογιστής το λέει μία φορά. Κάθε πελάτης του που πατά «Αρχείο για τον
// λογιστή» παίρνει αυτή τη μορφή χωρίς να ρωτηθεί (lib/data/exportPrefs.ts).
// Οι πάροχοι που δεν έχουμε ακόμη τη δομή τους λέγονται «σύντομα»· δεν
// επιλέγονται, για να μην πάρει κανείς αρχείο με στήλες που επινοήθηκαν.
//
// ΣΠΑΝΙΑ ΚΙΝΗΣΗ, ΟΧΙ ΜΟΝΙΜΗ ΚΑΡΤΑ. Οσο ο λογιστής δεν έχει διαλέξει, η κάρτα
// ζητά την απάντηση. Μετά γίνεται μία γραμμή με την επιλογή του, που ανοίγει
// ξανά με ένα πάτημα: η λίστα των πελατών μένει το πρώτο πράγμα της σελίδας.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { T, Card, SecHdr, RowButton } from '@/components/Theme';
import { CustomSelect } from '@/app/dashboard/components/UIComponents';
import { notify, notifyError } from '@/components/Toast';
import { EXPORT_FORMATS, DEFAULT_FORMAT, resolveFormat, type ReadyFormat } from '@/lib/accounting/exportFormats';
import { myExportFormat, saveExportFormat } from '@/lib/data/exportPrefs';

const READY = EXPORT_FORMATS.filter((f): f is ReadyFormat => f.status === 'ready');
const SOON = EXPORT_FORMATS.filter(f => f.status === 'soon').map(f => f.label);

export default function ExportFormatCard({ db, userId }: { db: SupabaseClient; userId: string }) {
  const [format, setFormat] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    void myExportFormat(db, userId).then(f => { if (alive) { setFormat(f); setLoaded(true); } });
    return () => { alive = false; };
  }, [db, userId]);

  async function choose(next: string) {
    if (saving || next === format) return;
    const before = format;
    setFormat(next); setSaving(true);
    const ok = await saveExportFormat(db, userId, next);
    setSaving(false);
    if (!ok) { setFormat(before); notifyError('Η επιλογή δεν αποθηκεύτηκε. Δοκίμασε ξανά.'); return; }
    setOpen(false);
    notify('Αποθηκεύτηκε. Οι πελάτες σου θα παίρνουν αυτή τη μορφή.');
  }

  const current = resolveFormat(format ?? DEFAULT_FORMAT);
  if (!loaded) return null;
  if (format && !open) {
    return (
      <Card gap={false} className="po-noprint">
        <RowButton label="Αρχεία πελατών" meta={current.label} onClick={() => setOpen(true)} />
      </Card>
    );
  }
  return (
    <Card gap={false} className="po-noprint">
      <SecHdr label="Αρχεία πελατών" />
      <div style={{ display: 'grid', gap: T.sp.sm }}>
        <CustomSelect label="Το πρόγραμμά σου" value={current.id} onChange={v => void choose(v)} disabled={saving}
          options={READY.map(f => ({ value: f.id, label: f.label, description: f.note }))} />
        <p style={{ margin: 0, fontSize: 'var(--fs-note)', color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.5 }}>
          {`Κάθε πελάτης σου κατεβάζει τις κινήσεις του σε αυτή τη μορφή. Σύντομα: ${SOON.join(', ')}.`}
        </p>
      </div>
    </Card>
  );
}
