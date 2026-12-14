'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΞΑΓΩΓΗ ΤΟΥ Ε2 ΣΕ EXCEL, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Την καλούν το «⋯» της Λογιστικής και η κάρτα του Ε2. Ηταν μέσα στην κάρτα,
// οπότε το «⋯» δούλευε μόνο όσο η κάρτα ήταν στην οθόνη (αξιολόγηση #748).
// ═══════════════════════════════════════════════════════════════════════════
import { downloadFile } from '@/lib/core/download';
import { notify, notifyError } from '@/components/Toast';

export interface E2ExportWords { exportFailed: string; nothingToExport: string; exported: (year: number, n: number) => string }

/** Κατεβάζει το Ε2 της χρονιάς από τον διακομιστή (πίσω από την πύλη πακέτου). */
export async function downloadE2(year: number, E?: E2ExportWords | null): Promise<void> {
  try {
    const res = await fetch('/api/e2/export', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ year }),
    });
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    if (!res.ok) {
      const msg = isJson ? (await res.json().catch(() => null))?.error : null;
      notifyError(E ? E.exportFailed : msg || 'Η εξαγωγή δεν ολοκληρώθηκε. Δοκίμασε ξανά.');
      return;
    }
    if (isJson) { notifyError(E ? E.nothingToExport : 'Δεν υπάρχει ακίνητο για εξαγωγή.'); return; }
    const n = Number(res.headers.get('X-Property-Count')) || 0;
    downloadFile(await res.blob(), `Έντυπο Ε2 ${year}.xlsx`);
    notify(E ? E.exported(year, n) : `Το Ε2 ${year} κατέβηκε · ${n} ${n === 1 ? 'ακίνητο' : 'ακίνητα'}`);
  } catch {
    notifyError(E ? E.exportFailed : 'Η εξαγωγή δεν ολοκληρώθηκε. Δοκίμασε ξανά.');
  }
}
