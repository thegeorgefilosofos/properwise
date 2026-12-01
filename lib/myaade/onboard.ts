// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ ΑΠΟ ΤΟ Ε9: «ΤΙ ΚΑΝΕΙ ΤΟ ΚΑΘΕΝΑ;»
// ─────────────────────────────────────────────────────────────────────────
// Ο νέος χρήστης ανεβάζει το Ε9 και για κάθε ακίνητο απαντά σε μία ερώτηση με
// τέσσερις επιλογές. Οι επιλογές είναι υπαρκτές καταστάσεις του
// lib/property/status.ts· τις στήλες τις γράφει το `writeStatus`, μέσα από το
// `newPropertyRow` (commit.ts). Πριν, τα ακίνητα του Ε9 έμπαιναν χωρίς
// κατάσταση και διαβάζονταν σιωπηλά «Κενό».
//
// Καθαρές συναρτήσεις: η οθόνη (app/dashboard/components/E9Onboard.tsx) κρατά
// τις απαντήσεις και δεν γράφει τίποτα πριν από το «Συνέχεια».
// ═══════════════════════════════════════════════════════════════════════════
import type { PropertyStatus } from '@/lib/property/status';
import { commitRowOf, type Draft } from './review';
import type { CommitRow } from './commit';

/** Οι τέσσερις επιλογές, με τη σειρά της οθόνης: νοικιάζω, Airbnb, άδειο, μένω εγώ. */
export const ONBOARD_CHOICES = ['rent_long', 'rent_short', 'vacant', 'own_use'] as const satisfies readonly PropertyStatus[];
export type OnboardChoice = (typeof ONBOARD_CHOICES)[number];

/** Οι απαντήσεις, ανά `Draft.key`. */
export type OnboardPicks = Partial<Record<number, OnboardChoice>>;

/** Όσα θα μπουν (χωρούν στο πακέτο) και δεν έχουν ακόμη απάντηση, με τη σειρά τους. */
export function missingPicks(drafts: readonly Draft[], picks: OnboardPicks): number[] {
  return drafts.filter(d => d.include && !picks[d.key]).map(d => d.key);
}

/** Οι γραμμές της καταχώρησης: μόνο όσα μπαίνουν, το καθένα με τη δική του κατάσταση. */
export function onboardRows(drafts: readonly Draft[], picks: OnboardPicks): CommitRow[] {
  return drafts.filter(d => d.include).map(d => ({ ...commitRowOf(d), status: picks[d.key] ?? null }));
}
