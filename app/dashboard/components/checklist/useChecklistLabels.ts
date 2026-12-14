'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΤΙΚΕΤΕΣ ΤΗΣ ΛΙΣΤΑΣ ΣΤΑ ΑΓΓΛΙΚΑ, ΧΩΡΙΣ ΝΑ ΑΛΛΑΞΕΙ Η ΤΙΜΗ (φάση 12)
// ─────────────────────────────────────────────────────────────────────────
// Κατηγορία, προτεραιότητα, κατάσταση, επανάληψη και ετικέτα αποθηκεύονται ως
// τιμές. Εδώ μόνο φαίνονται αγγλικά. Στα ελληνικά επιστρέφεται η ίδια ετικέτα.
// ═══════════════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import { useAppEn } from '@/lib/i18n/appEn';
import { ITEM_TAGS } from './model';

type Opt = { value: string; label: string };
export function useChecklistLabels() {
  const K = useAppEn('checklist');
  return useMemo(() => ({
    cat: (c: { id: string; label: string }) => (K ? K.cats[c.id] ?? c.label : c.label),
    pri: (p: Opt) => (K ? K.pris[p.value] ?? p.label : p.label),
    status: (s: Opt) => (K ? K.statuses[s.value] ?? s.label : s.label),
    recur: (r: Opt) => (K ? K.recurs[r.value] ?? r.label : r.label),
    tag: (t: string) => (K ? K.tagNames[ITEM_TAGS.indexOf(t)] ?? t : t),
    tpl: (key: string, t: { label: string }) => (K ? K.tpls[key]?.label ?? t.label : t.label),
  }), [K]);
}
