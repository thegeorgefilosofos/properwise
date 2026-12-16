// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΥΠΟΧΡΕΩΣΗ ΜΙΑ ΦΟΡΑ ΣΤΗΝ ΕΠΙΣΚΟΠΗΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Τρεις ενότητες, από την πιο επείγουσα: «Σήμερα», η ατζέντα, η κάρτα
// «Δηλώσεις του μήνα». Η ίδια υποχρέωση γράφεται στην πρώτη που τη χωρά και
// οι από κάτω δεν την ξαναλένε. Η ταυτότητα είναι κοινή για τις τρεις:
//   - η ληγμένη δήλωση διαμονής: `str-declaration:overdue`
//   - η δήλωση με προθεσμία Δ: `str-declaration:Δ`
//   - το τέλος ανθεκτικότητας με προθεσμία Δ: `str-climate-fee:Δ`
// Οι ημερομηνίες είναι ίδιες στις δύο πλευρές: το lib/stays/declareMonth.ts τις
// παίρνει από το ίδιο ημερολόγιο με την ατζέντα.
//
// Η δήλωση είναι ΜΙΑ δουλειά στη λίστα: με ληγμένη δήλωση στο «Σήμερα», η
// επόμενη δεν μπαίνει δίπλα της στην ατζέντα (διαβαζόταν σαν η ίδια, δύο
// φορές). Αν έχει διαμονές, τη λέει η κάρτα.
// ═══════════════════════════════════════════════════════════════════════════
import type { AgendaItem } from './agenda';
import type { DeclareMonth } from '@/lib/stays/declareMonth';

const DECLARE = 'str-declaration';

/** Η ταυτότητα μιας γραμμής της ατζέντας, κοινή με την κάρτα «Δηλώσεις του μήνα». */
export function obligationId(it: Pick<AgendaItem, 'key' | 'due'>): string {
  if (it.key === 'stays:declare-overdue') return `${DECLARE}:overdue`;
  if (it.key.startsWith('tax:str-registry-')) return `${DECLARE}:${it.due}`;
  if (it.key.startsWith('tax:str-climate-fee-')) return `str-climate-fee:${it.due}`;
  return it.key;
}

/** Μία γραμμή δήλωσης διαμονής στη λίστα: η πρώτη, δηλαδή η πιο επείγουσα. */
export function onePerObligation(items: readonly AgendaItem[]): AgendaItem[] {
  let seen = false;
  return items.filter(it => {
    if (!obligationId(it).startsWith(`${DECLARE}:`)) return true;
    if (seen) return false;
    seen = true;
    return true;
  });
}

/** Οι ταυτότητες όσων φαίνονται ήδη πιο πάνω. */
export function shownIds(items: readonly AgendaItem[]): Set<string> {
  return new Set(items.map(obligationId));
}

/** Τι δείχνει η κάρτα, χωρίς όσα είπε ήδη το «Σήμερα» ή η ατζέντα. */
export function declareCardShows(m: DeclareMonth, above: ReadonlySet<string>): { late: boolean; groups: string[]; levy: boolean } {
  return {
    late: m.groups.some(g => g.overdue) && !above.has(`${DECLARE}:overdue`),
    groups: m.groups.filter(g => !g.overdue && !above.has(`${DECLARE}:${g.deadline}`)).map(g => g.deadline),
    levy: !!m.levy && !above.has(`str-climate-fee:${m.levy.deadline}`),
  };
}
