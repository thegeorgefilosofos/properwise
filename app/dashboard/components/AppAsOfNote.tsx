'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΓΡΑΜΜΗ «ΠΟΤΕ ΕΛΕΓΧΘΗΚΕ · ΠΗΓΗ» ΜΕΣΑ ΣΤΗΝ ΕΦΑΡΜΟΓΗ, ΣΤΗ ΓΛΩΣΣΑ ΤΟΥ ΧΡΗΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Το components/AsOfNote.tsx μένει καθαρό στοιχείο για δημόσιες σελίδες, χωρίς
// hooks. Εδώ η εφαρμογή του δίνει τις αγγλικές λέξεις (SHELL_EN.asOf) όταν ο
// χρήστης διάλεξε English· στα ελληνικά περνά `null` και η γραμμή είναι ίδια.
// ═══════════════════════════════════════════════════════════════════════════
import type { ComponentProps } from 'react';
import { AsOfNote } from '@/components/AsOfNote';
import { asOfLine, type AsOf } from '@/lib/facts/prices';
import { useAppEn } from '@/lib/i18n/appEn';

export function AppAsOfNote(props: Omit<ComponentProps<typeof AsOfNote>, 'copy'>) {
  const S = useAppEn('shell');
  return <AsOfNote {...props} copy={S?.asOf} />;
}

/** Το `asOfLine` στη γλώσσα της εφαρμογής, για όσα σημεία γράφουν σκέτο κείμενο. */
export function useAsOfLine(): (f: AsOf) => string {
  const S = useAppEn('shell');
  return f => asOfLine(f, S?.asOf);
}
