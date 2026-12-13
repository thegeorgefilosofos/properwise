// ═══════════════════════════════════════════════════════════════════════════
// myDATA ΣΤΗΝ ΕΠΙΣΚΟΠΗΣΗ: ΚΑΡΤΑ ΩΣ ΤΗ ΣΥΝΔΕΣΗ, ΜΕΤΑ ΜΙΑ ΗΣΥΧΗ ΓΡΑΜΜΗ
// ─────────────────────────────────────────────────────────────────────────
// Χωρίς δική του σύνδεση ο χρήστης βλέπει την κάρτα «Σύνδεση με την ΑΑΔΕ» με ένα
// κουμπί που ανοίγει το «Μόνος μου» (MydataConnect). Με σύνδεση η κάρτα γίνεται
// μία γραμμή: «myDATA · τελευταία άντληση <πότε> · N νέα». Ολα από την άδεια
// (`mydata_my_consent`, lib/data/mydata.ts)· κανένα νέο πεδίο.
// ═══════════════════════════════════════════════════════════════════════════
import { athensWhen } from './stateCopy';
import { autoWindowLabel } from './autoWindow';

export const OVERVIEW_TITLE = 'Σύνδεση με την ΑΑΔΕ';
export const OVERVIEW_CTA = 'Σύνδεση';
/** Η γραμμή των Ρυθμίσεων που οδηγεί στην ίδια σύνδεση. */
export const SETTINGS_CONNECTIONS = 'Συνδέσεις';
/** Οροι αναζήτησης του ⌘K, ελληνικά και λατινικά. */
export const CMDK_KEYWORDS = 'mydata aade ααδε σύνδεση παραστατικά δαπάνες';
export function overviewLead(): string {
  return `Παραστατικά εξόδων από το myDATA, αυτόματα κάθε μέρα ${autoWindowLabel()}.`;
}

/** Ό,τι χρειάζεται από την άδεια (MyConsent). */
export interface OverviewConsent {
  self?: boolean;
  lastSyncAt: string | null;
  lastAutoAt?: string | null;
  lastKind?: 'manual' | 'auto' | null;
  lastNew?: number | null;
}

export type OverviewMydata = { kind: 'card' } | { kind: 'line'; text: string };

export function overviewMydata(c: OverviewConsent | null | undefined, now: Date = new Date()): OverviewMydata {
  if (!c || c.self !== true) return { kind: 'card' };
  const at = c.lastSyncAt ?? (c.lastKind === 'auto' ? c.lastAutoAt ?? null : null);
  if (!at) return { kind: 'line', text: 'myDATA · καμία άντληση ακόμη' };
  const n = typeof c.lastNew === 'number' && Number.isFinite(c.lastNew)
    ? ` · ${c.lastNew === 1 ? '1 νέο' : `${c.lastNew.toLocaleString('el-GR')} νέα`}` : '';
  return { kind: 'line', text: `myDATA · τελευταία άντληση ${athensWhen(at, now)}${n}` };
}
