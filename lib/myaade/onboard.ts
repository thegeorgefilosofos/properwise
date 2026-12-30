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

/** Οι τέσσερις επιλογές, με τη σειρά της οθόνης: νοικιάζω, βραχυχρόνια, άδειο, μένω εγώ. */
export const ONBOARD_CHOICES = ['rent_long', 'rent_short', 'vacant', 'own_use'] as const satisfies readonly PropertyStatus[];
export type OnboardChoice = (typeof ONBOARD_CHOICES)[number];

/** Οι απαντήσεις, ανά `Draft.key`. */
export type OnboardPicks = Partial<Record<number, OnboardChoice>>;

/** «Πίσω» και ξανά «Συνέχεια»: η απάντηση μένει στη διεύθυνση, όχι σε ακίνητα άλλου εγγράφου. */
export const keepPicks = (source: 'e9' | 'address', picks: OnboardPicks): OnboardPicks => (source === 'address' ? picks : {});

/** Όσα θα μπουν (χωρούν στο πακέτο) και δεν έχουν ακόμη απάντηση, με τη σειρά τους. */
export function missingPicks(drafts: readonly Draft[], picks: OnboardPicks): number[] {
  return drafts.filter(d => d.include && !picks[d.key]).map(d => d.key);
}

/** Οι γραμμές της καταχώρησης: μόνο όσα μπαίνουν, το καθένα με τη δική του κατάσταση. */
export function onboardRows(drafts: readonly Draft[], picks: OnboardPicks): CommitRow[] {
  return drafts.filter(d => d.include).map(d => ({ ...commitRowOf(d), status: picks[d.key] ?? null }));
}

/**
 * ΕΝΑ ΠΑΤΗΜΑ ΓΙΑ ΟΛΑ ΟΤΑΝ ΟΛΑ ΚΑΝΟΥΝ ΤΟ ΙΔΙΟ (10/12/2026). Οσα δεν έχουν ακόμη
 * απάντηση παίρνουν την ίδια, φαίνονται επιλεγμένα στην οθόνη και αλλάζουν με
 * ένα πάτημα. Οσα απάντησε ήδη ο χρήστης δεν πειράζονται. `filled`: όσα
 * συμπληρώθηκαν τώρα, ώστε η οθόνη να το πει.
 */
export function pickAndFill(drafts: readonly Draft[], picks: OnboardPicks, key: number, choice: OnboardChoice): { picks: OnboardPicks; filled: number[] } {
  const filled = missingPicks(drafts, picks).filter(k => k !== key);
  const next: OnboardPicks = { ...picks, [key]: choice };
  for (const k of filled) next[k] = choice;
  return { picks: next, filled };
}

/**
 * ΧΩΡΙΣ Ε9: ΜΙΑ ΔΙΕΥΘΥΝΣΗ (10/12/2026). Η ίδια κάρτα της δεύτερης οθόνης, με
 * μόνο τη διεύθυνση που έγραψε ο χρήστης. Τίποτα άλλο δεν συμπληρώνεται: ούτε
 * τ.μ. ούτε όροφος ούτε ΕΝΦΙΑ, που δεν τα ξέρουμε. Το όνομα είναι η διεύθυνση.
 */
export function manualDraft(address: string): Draft {
  const a = address.trim().replace(/\s+/g, ' ').slice(0, 120);
  return {
    key: 1, include: true, match: { status: 'new' }, same: null, name: a, address: a, atak: '', sqm: '', pct: '', floor: '',
    postcode: '', yearBuilt: '', storageSqm: '', municipality: null, prefecture: null, district: null, category: null,
    right: null, kind: null, tax: null, enfia: null, check: false, overPlan: false,
  };
}
