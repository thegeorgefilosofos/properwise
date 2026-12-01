'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΙΜΕΣ ΤΟΥ ΕΞΟΠΛΙΣΜΟΥ ΣΤΑ ΑΓΓΛΙΚΑ, ΧΩΡΙΣ ΝΑ ΑΛΛΑΞΕΙ Η ΤΙΜΗ (φάση 11)
// ─────────────────────────────────────────────────────────────────────────
// Κατηγορία, χώρος και κατάσταση είναι ελληνικές λέξεις που φιλτράρουν και
// αποθηκεύονται. Εδώ μόνο ΦΑΙΝΟΝΤΑΙ αγγλικά, από τις λίστες του λεξικού στην
// ίδια σειρά με τις ελληνικές. Στα ελληνικά ισχύουν οι ίδιες συναρτήσεις με
// πριν: `inventoryLabel` και `conditionLabel`.
// ═══════════════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import { useAppEn } from '@/lib/i18n/appEn';
import { INVENTORY_CATEGORIES, ROOM_PRESETS, CONDITIONS, inventoryLabel, conditionLabel } from './model';
import type { InventoryEn } from '@/lib/i18n/en/app/inventory';

/** «Ελληνική τιμή → αγγλική ονομασία». Καθαρή συνάρτηση, για τη δοκιμή. */
export function inventoryShowMap(IV: InventoryEn): Map<string, string> {
  const m = new Map<string, string>();
  INVENTORY_CATEGORIES.forEach((c, i) => m.set(c, IV.categories[i]));
  ROOM_PRESETS.forEach((r, i) => m.set(r, IV.rooms[i]));
  CONDITIONS.forEach((c, i) => m.set(c, IV.conditions[i]));
  return m;
}

/** `inv` για κατηγορία και χώρο, `cond` για κατάσταση. Ο χώρος που έγραψε ο χρήστης μένει όπως τον έγραψε. */
export function useInventoryShow(): { inv: (v?: string | null) => string; cond: (v?: string | null) => string } {
  const IV = useAppEn('inventory');
  return useMemo(() => {
    if (!IV) return { inv: inventoryLabel, cond: conditionLabel };
    const m = inventoryShowMap(IV);
    const en = (v?: string | null) => (v ? m.get(v) ?? v : '');
    return { inv: en, cond: en };
  }, [IV]);
}
