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
import { forecast12, type ForecastInput, type RentPeriodLike } from './forecast12';

/** Πόσες ενέργειες το πολύ. Οι υπόλοιπες μένουν στην ατζέντα από κάτω. */
export const TODAY_MAX = 3;
/** Ως πόσες ημέρες μπροστά μια προθεσμία είναι «σήμερα». */
export const TODAY_HORIZON_DAYS = 14;

export type TodayAction =
  /** Η δόση του μήνα: «Πληρώθηκε» σε ένα πάτημα. */
  | { kind: 'rent-tap'; key: string; tap: RentTap; daysLeft: number | null }
  /** Οι ληξιπρόθεσμες δόσεις, ως μία γραμμή: ανοίγει το παράθυρο της είσπραξης. */
  | { kind: 'rent-late'; key: 'rent:late'; count: number; total: number; daysLate: number; since: string | null }
  /** Γραμμή της ατζέντας: «Πληρώθηκε»/«Έγινε» ή η καρτέλα όπου γίνεται. */
  | { kind: 'agenda'; key: string; item: AgendaItem; ahead?: boolean };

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

/** Ως πόσες ημέρες μπροστά ψάχνει η «Επόμενη προθεσμία». */
export const AHEAD_DAYS = 90;

/**
 * Η πιο κοντινή προθεσμία όταν δεν υπάρχει τίποτα για σήμερα. Βήματα ρύθμισης και
 * γραμμές χωρίς ημερομηνία δεν είναι προθεσμίες.
 */
export function nextAhead(agenda: readonly AgendaItem[]): TodayAction | null {
  const item = agenda
    .filter(it => it.origin !== 'setup' && it.daysLeft != null && it.daysLeft >= 0 && it.daysLeft <= AHEAD_DAYS)
    .sort((a, b) => (a.daysLeft as number) - (b.daysLeft as number))[0];
  return item ? { kind: 'agenda', key: item.key, item, ahead: true } : null;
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
      a: {
        kind: 'rent-late', key: 'rent:late', count: late.length, total: late.reduce((s, l) => s + l.amount, 0),
        daysLate: Math.max(...late.map(l => -(l.daysLeft as number))),
        // Η προθεσμία της αρχαιότερης: το «Έληξε 31/10/2026», όπως στην ατζέντα.
        since: late.map(l => l.due).filter((d): d is string => !!d).sort()[0] ?? null,
      },
      overdue: true, days: -Infinity, money: true, order: order++,
    });
  }

  const tap = input.rentTap;
  if (tap) {
    const d = daysFromToday(tap.due, input.today);
    // Δηλωμένη από τον ενοικιαστή: ανεβαίνει πάντα και μπροστά, όσο μακριά κι αν λήγει.
    if (tap.declared || d == null || d <= horizon) {
      out.push({ a: { kind: 'rent-tap', key: `rent:${tap.id}`, tap, daysLeft: d }, overdue: !!tap.declared || (d != null && d < 0), days: d ?? 0, money: true, order: tap.declared ? -1 : order++ });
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

/** Ό,τι παίρνει η πρόβλεψη, με την ημερομηνία είσπραξης όπου υπάρχει. */
export type MonthNetInput = Omit<ForecastInput, 'rentPeriods'> & { rentPeriods?: readonly (RentPeriodLike & { paid_date?: string | null })[] };

/**
 * ΤΟ ΚΑΘΑΡΟ ΟΛΟΥ ΤΟΥ ΤΡΕΧΟΝΤΟΣ ΜΗΝΑ: ό,τι μπήκε και βγήκε από την 1η ως σήμερα
 * και ό,τι αναμένεται ως το τέλος του, με την ίδια μηχανή που ζωγραφίζει τους
 * 12 μήνες (lib/home/forecast12.ts).
 *
 * ΓΙΑΤΙ ΟΧΙ ΣΚΕΤΗ Η ΠΡΩΤΗ ΣΕΙΡΑ ΤΗΣ ΠΡΟΒΛΕΨΗΣ. Εκείνη ξεκινά από σήμερα και
 * αφήνει έξω ό,τι πληρώθηκε: το ενοίκιο της 1ης δεν φαινόταν πουθενά και το
 * «Πληρώθηκε» έριχνε το καθαρό κατά μία δόση, οπότε κερδοφόρο ακίνητο έβγαινε
 * με μείον. Εδώ η πρόβλεψη τρέχει από την 1η του μήνα και ό,τι ΤΟΥ ΜΗΝΑ έχει
 * κλείσει (δόση ενοικίου, λογαριασμός, δόση ΕΝΦΙΑ) μετρά όπως πριν κλείσει: η
 * πληρωμή αλλάζει το «πότε», όχι το «πόσο» του μήνα.
 *
 * `null` όταν δεν έχει νόημα: μήνας χωρίς καμία κίνηση (δεν είναι «0,00€», είναι
 * «δεν ξέρουμε») ή βραχυχρόνιο χωρίς ιστορικό, όπου η πρόβλεψη ξέρει μόνο τις
 * εκροές και το «καθαρό» θα ήταν οι χρεώσεις με μείον.
 */
export function monthNet(input: MonthNetInput): number | null {
  const today = /^\d{4}-\d{2}-\d{2}/.test(input.today) ? input.today.slice(0, 10) : null;
  if (!today) return null;
  const ym = today.slice(0, 7);
  const start = `${ym}-01`;
  const y = +ym.slice(0, 4), m = +ym.slice(5, 7);
  const fromStart = (d: string | null | undefined) => (d && d.slice(0, 10) >= start ? d.slice(0, 10) : start);
  // Η δόση του μήνα, πληρωμένη ή όχι, ως αναμενόμενη του μήνα.
  const rentPeriods = (input.rentPeriods ?? []).map(r => (r.period_year === y && r.period_month === m
    ? { ...r, paid: false, due_date: fromStart(r.due_date ?? r.paid_date) }
    : r));
  // Ο λογαριασμός του μήνα, πληρωμένος ή όχι, ως χρέωση του μήνα. Ο μήνας είναι
  // της ΗΜΕΡΟΜΗΝΙΑΣ, όχι της λήξης: πληρωμένη γραμμή δεν κρατά λήξη στο καθολικό
  // (lib/expenses/ledger.ts), οπότε ο απλήρωτος λογαριασμός προηγούμενου μήνα που
  // λήγει τώρα μένει στον μήνα του. Αλλιώς το «Πληρώθηκε» θα τον έβγαζε από εδώ.
  const ledger = (input.ledger ?? []).filter(e => !(e.date.slice(0, 10) < start && !e.paid && e.due && e.due.slice(0, 7) === ym)).map(e => (e.date.slice(0, 7) === ym
    ? { ...e, paid: false, due: e.due && e.due.slice(0, 7) === ym ? e.due : fromStart(e.date) }
    : e));
  // Η δόση ΕΝΦΙΑ που σημειώθηκε πληρωμένη μένει χρέωση του μήνα της.
  const enfia = input.enfia ? { ...input.enfia, closedRefs: new Set<string>() } : input.enfia;
  const f = forecast12({ ...input, today: start, rentPeriods, ledger, enfia });
  if (f.basis === 'outflows') return null;
  const first = f.months[0];
  if (!first || first.lines.length === 0) return null;
  return first.net;
}
