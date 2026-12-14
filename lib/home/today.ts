// ═══════════════════════════════════════════════════════════════════════════
// «ΣΗΜΕΡΑ»: ΤΟ ΚΑΘΑΡΟ ΤΟΥ ΜΗΝΑ ΚΑΙ ΩΣ ΤΡΕΙΣ ΕΝΕΡΓΕΙΕΣ ΕΝΟΣ ΠΑΤΗΜΑΤΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Η κορυφή της Επισκόπησης απαντά «τι κάνω σήμερα». Τίποτα εδώ δεν είναι νέα
// πηγή: η δόση του μήνα έρχεται από το lib/home/rentTap.ts, τα ανείσπρακτα από
// το Ταμείο (lib/home/cash.ts), οι προθεσμίες από την ενιαία ατζέντα
// (lib/home/agenda.ts, που διαβάζει και το lib/tax/greekTaxCalendar) και το
// καθαρό από την πρόβλεψη των 12 μηνών (lib/home/forecast12.ts).
//
// ΜΕΤΑΚΙΝΗΣΗ, ΟΧΙ ΑΝΤΙΓΡΑΦΟ. Ό,τι ανεβαίνει εδώ φεύγει από την ατζέντα και από
// το Ταμείο της ίδιας οθόνης (OverviewTab): η ίδια δόση δεν ζητείται δύο φορές.
//
// Ο ΚΑΝΟΝΑΣ ΤΗΣ ΣΕΙΡΑΣ. Πρώτα ό,τι έχει λήξει, με τα χρήματα πρώτα (ανείσπρακτα,
// η ληγμένη δόση του μήνα, μετά η ατζέντα με τη δική της σειρά). Μετά ό,τι
// λήγει μέσα σε δύο εβδομάδες, το πιο κοντινό πρώτο· στην ίδια ημέρα το
// ενοίκιο πριν από την ατζέντα. Ως τρεις. Βήματα ρύθμισης και γραμμές χωρίς
// ενέργεια δεν είναι «σήμερα».
// ═══════════════════════════════════════════════════════════════════════════
import type { AgendaItem } from './agenda';
import type { RentTap } from './rentTap';
import { daysFromToday, type CashLine } from './cash';
import type { Forecast } from './forecast12';

/** Πόσες ενέργειες το πολύ. Οι υπόλοιπες μένουν στην ατζέντα από κάτω. */
export const TODAY_MAX = 3;
/** Ως πόσες ημέρες μπροστά μια προθεσμία είναι «σήμερα». */
export const TODAY_HORIZON_DAYS = 14;

export type TodayAction =
  /** Η δόση του μήνα: «Πληρώθηκε» σε ένα πάτημα. */
  | { kind: 'rent-tap'; key: string; tap: RentTap; daysLeft: number | null }
  /** Οι ληξιπρόθεσμες δόσεις, ως μία γραμμή: ανοίγει το παράθυρο της είσπραξης. */
  | { kind: 'rent-late'; key: 'rent:late'; count: number; total: number; daysLate: number }
  /** Γραμμή της ατζέντας: «Πληρώθηκε»/«Έγινε» ή η καρτέλα όπου γίνεται. */
  | { kind: 'agenda'; key: string; item: AgendaItem };

export interface TodayInput {
  /** Σήμερα, Αθήνα, «YYYY-MM-DD». */
  today: string;
  rentTap: RentTap | null;
  /** Οι γραμμές του «Ανείσπρακτα» του Ταμείου. */
  lateRent: readonly CashLine[];
  /** Η ατζέντα, ήδη φιλτραρισμένη και σε σειρά προτεραιότητας. */
  agenda: readonly AgendaItem[];
  /** Κλείνει η γραμμή από την οθόνη (lib/home/markDone, `doneLabel`); */
  doneable: (key: string) => boolean;
  horizonDays?: number;
  max?: number;
}

interface Ranked { a: TodayAction; overdue: boolean; days: number; money: boolean; order: number }

export function todayActions(input: TodayInput): TodayAction[] {
  const horizon = input.horizonDays ?? TODAY_HORIZON_DAYS;
  const max = input.max ?? TODAY_MAX;
  const out: Ranked[] = [];
  let order = 0;

  // Τα ανείσπρακτα: μόνο γραμμές με δόση πίσω τους (αλλιώς δεν γράφονται) που
  // έληξαν, χωρίς τη δόση του μήνα, που έχει δική της γραμμή.
  const late = input.lateRent.filter(l => l.rent !== null && l.daysLeft != null && l.daysLeft < 0 && l.rent.id !== input.rentTap?.id);
  if (late.length) {
    out.push({
      a: { kind: 'rent-late', key: 'rent:late', count: late.length, total: late.reduce((s, l) => s + l.amount, 0), daysLate: Math.max(...late.map(l => -(l.daysLeft as number))) },
      overdue: true, days: -Infinity, money: true, order: order++,
    });
  }

  const tap = input.rentTap;
  if (tap) {
    const d = daysFromToday(tap.due, input.today);
    if (d == null || d <= horizon) {
      out.push({ a: { kind: 'rent-tap', key: `rent:${tap.id}`, tap, daysLeft: d }, overdue: d != null && d < 0, days: d ?? 0, money: true, order: order++ });
    }
  }

  for (const it of input.agenda) {
    if (it.origin === 'setup') continue;
    if (!it.action && !input.doneable(it.key)) continue;
    const overdue = it.daysLeft == null ? !!it.pastDue : it.daysLeft < 0;
    if (!overdue && (it.daysLeft == null || it.daysLeft > horizon)) continue;
    out.push({ a: { kind: 'agenda', key: it.key, item: it }, overdue, days: it.daysLeft ?? -Infinity, money: false, order: order++ });
  }

  out.sort((x, y) => {
    if (x.overdue !== y.overdue) return x.overdue ? -1 : 1;
    // Στο εκπρόθεσμο δεν μετρούν οι ημέρες: τα χρήματα πρώτα, μετά η σειρά της ατζέντας.
    if (!x.overdue && x.days !== y.days) return x.days - y.days;
    if (x.money !== y.money) return x.money ? -1 : 1;
    return x.order - y.order;
  });
  return out.slice(0, max).map(r => r.a);
}

/**
 * Το καθαρό του τρέχοντος μήνα: εισροές μείον εκροές της πρώτης σειράς της
 * πρόβλεψης, βέβαιες και αναμενόμενες, με την ίδια μηχανή που ζωγραφίζει τους
 * 12 μήνες. `null` όταν δεν έχει νόημα: μήνας χωρίς καμία γραμμή (δεν είναι
 * «0,00€», είναι «δεν ξέρουμε») ή βραχυχρόνιο χωρίς ιστορικό, όπου η πρόβλεψη
 * ξέρει μόνο τις εκροές και το «καθαρό» θα ήταν οι χρεώσεις με μείον.
 */
export function monthNet(forecast: Forecast): number | null {
  if (forecast.basis === 'outflows') return null;
  const m = forecast.months[0];
  if (!m || m.lines.length === 0) return null;
  return m.net;
}
