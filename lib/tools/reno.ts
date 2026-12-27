// ═══════════════════════════════════════════════════════════════════════════
// Η ΜΕΙΩΣΗ ΦΟΡΟΥ ΑΝΑΚΑΙΝΙΣΗΣ ΑΠΟ ΤΑ ΠΕΔΙΑ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η ανάγνωση ζούσε στο app/ypologismos-ekptosis-anakainisis/RenoCalculator.tsx.
// Τη χρειάζεται και ο διακομιστής MCP (lib/mcp/tools.ts): ο βοηθός AI δίνει
// τον αριθμό της σελίδας για τα ίδια πεδία. Η αριθμητική μένει όλη στην
// `renovationCredit` του lib/accounting/renovation39b.ts.
// ═══════════════════════════════════════════════════════════════════════════
import { parseAmount } from '@/lib/core/greek';
import { renovationCredit } from '@/lib/accounting/renovation39b';

import { TAX_KEYS } from '@/app/ypologismos-ekptosis-anakainisis/spec';

/** Τα πεδία όπως ταξιδεύουν στη διεύθυνση (app/ypologismos-ekptosis-anakainisis/spec.ts). */
export type RenoFields = Record<'ypiresies' | 'ylika' | typeof TAX_KEYS[number], string> & { pososto?: string };

const amount = (s: string): number => Math.max(0, parseAmount(s) ?? 0);
/** Κενό πεδίο σημαίνει «δεν δόθηκε», όχι μηδέν φόρο. */
const typed = (s: string): number | null => (String(s ?? '').trim() === '' ? null : Math.max(0, parseAmount(s) ?? 0));

/** Ό,τι δείχνει ο υπολογιστής: οι δαπάνες, οι φόροι όπως δόθηκαν και η μείωση. */
export function renoFromFields(v: RenoFields) {
  const services = amount(v.ypiresies);
  const materials = amount(v.ylika);
  // Κενό ποσοστό ιδιοκτησίας σημαίνει ολόκληρο το ακίνητο, όχι μηδέν.
  const ownership = Math.min(100, typed(v.pososto ?? '') || 100);
  const taxes = TAX_KEYS.map(k => typed(v[k]));
  const anyTax = taxes.some(t => t !== null);
  const r = renovationCredit({ services, materials, ownershipPct: ownership, yearTaxes: anyTax ? taxes.map(t => t ?? 0) : undefined });
  return { services, materials, ownership, taxes, anyTax, r };
}
