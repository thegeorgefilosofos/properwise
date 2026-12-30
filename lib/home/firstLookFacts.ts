// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΟΘΕΣΜΙΑ ΚΑΙ Ο ΦΑΚΕΛΟΣ ΤΗΣ ΠΡΩΤΗΣ ΜΑΤΙΑΣ, ΜΟΝΟ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Χωριστά από το lib/home/firstLook.ts, που το φορτώνει ο περιηγητής: το
// ημερολόγιο και ο κατάλογος του φακέλου δεν χρειάζεται να ταξιδέψουν. Η
// εξήγηση για το τι μετρά το καθένα ζει εκεί.
// ═══════════════════════════════════════════════════════════════════════════
import { taxObligationsHorizon, type TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { dossierCompleteness } from '@/lib/facts/completeness';
import { incomeYearFor } from '@/lib/core/declarationYear';
import { athensToday, daysUntil } from '@/lib/core/time';
import { RENT_FIRST_YEAR } from '@/lib/tools/rentTax';
import type { FirstLookFacts, FolderState } from './firstLook';

/** Ο φάκελος ενός ακινήτου σε μακροχρόνια μίσθωση, με ή χωρίς ενοίκιο στη χρήση. */
export function firstLookFolder(rent: boolean): FolderState {
  const c = dossierCompleteness({
    form: 'individual', books: 'none',
    properties: [{ name: '', status: 'rent_long' }],
    ticked: [], data: { rent, stays: false, costs: false },
  });
  return { done: c.done, total: c.total, blocking: c.blocking.length, blockingYours: c.blocking.filter(r => r.who === 'owner').length };
}

/** Τα στοιχεία της πρώτης ματιάς για σήμερα. */
export function firstLookFacts(title: (o: TaxObligation) => string, today: string = athensToday()): FirstLookFacts {
  const next = taxObligationsHorizon(today, 'long_term').find(o => o.date >= today) ?? null;
  return {
    year: incomeYearFor('', today, RENT_FIRST_YEAR),
    deadline: next ? { date: next.date, kind: next.kind, days: daysUntil(next.date, new Date(`${today}T12:00:00+02:00`)) ?? 0, title: title(next) } : null,
    folder: { empty: firstLookFolder(false), withRent: firstLookFolder(true) },
  };
}
