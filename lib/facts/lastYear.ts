// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΕΛΕΥΤΑΙΟΙ 12 ΜΗΝΕΣ: ΤΙ ΜΠΗΚΕ, ΤΙ ΒΓΗΚΕ ΚΑΙ ΠΟΥ ΠΗΓΕ
// ─────────────────────────────────────────────────────────────────────────
// Η αρχική του ιδιοκτήτη έλεγε ΕΝΦΙΑ, φόρο και ενοίκια του έτους, χωρίς εικόνα
// του πώς κινήθηκαν τα χρήματα. Κυλιόμενοι 12 μήνες και όχι ημερολογιακό έτος:
// κάθε Ιανουάριο η χρονιά είναι άδεια.
//
// ΙΔΙΟΙ ΟΡΙΣΜΟΙ ΜΕ ΤΟ ΥΠΟΛΟΙΠΟ lib/facts. Δόση ενοικίου μετρά όταν εισπράχθηκε ως
// σήμερα (`rentReceivedByToday`) και ανήκει στον μήνα της· η διαμονή με το
// δηλωτέο της και το μερίδιο νυχτών κάθε έτους (`yearShare`)· η δαπάνη από το
// ενιαίο ημερολόγιο, με ημερομηνία ως σήμερα. Στο τέλος Δεκεμβρίου τα σύνολα
// είναι ίσα με του `rentIncome` και του `yearExpenses` (lastYear.test.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { declarableGrossOrTotal, type StayAmountLike } from '@/lib/clients/stayAmounts';
import { rentReceivedByToday, type IncomeRent } from '@/lib/income/propertyIncome';
import type { LedgerEntry } from '@/lib/expenses/ledger';
import { categoryLabel } from '@/lib/expenses/taxonomy';
import { roundHalfUp } from '@/lib/core/money';
import { yearShare } from './hosting';

export interface FlowMonth { key: string; year: number; /** 1–12 */ month: number; in: number; out: number }
export interface FlowCategory { /** Όπως γράφτηκε, για μετάφραση· `null` στο άθροισμα των υπολοίπων. */ raw: string | null; label: string; amount: number; /** 0–1 των εξόδων. */ share: number }
export interface LastYear {
  months: FlowMonth[];
  income: number;
  expenses: number;
  net: number;
  /** Οι μεγαλύτερες κατηγορίες, φθίνουσα σειρά, με τις υπόλοιπες μαζί στο τέλος. */
  categories: FlowCategory[];
}

const cents = (n: number) => roundHalfUp(n, 2);
const iso = (d: string | null | undefined) => (d || '').slice(0, 10);
const keyOf = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;

/** Πόσες κατηγορίες φαίνονται με το όνομά τους πριν από τις «υπόλοιπες». */
export const FLOW_CATEGORIES = 4;

export function lastYear(i: { rents: readonly IncomeRent[]; stays: readonly StayAmountLike[]; entries: readonly LedgerEntry[]; today: string }): LastYear {
  const today = iso(i.today);
  const end = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  const months: FlowMonth[] = Array.from({ length: 12 }, (_, n) => {
    const k = end - 11 + n, year = Math.floor(k / 12), month = (k % 12) + 1;
    return { key: keyOf(year, month), year, month, in: 0, out: 0 };
  });
  const at = new Map(months.map(m => [m.key, m]));

  for (const r of i.rents) {
    const y = Number(r.period_year), m = Number(r.period_month);
    const slot = at.get(y && m ? keyOf(y, m) : iso(r.due_date ?? r.paid_date).slice(0, 7));
    if (slot && rentReceivedByToday(r, slot.year, today)) slot.in += Number(r.amount) || 0;
  }
  for (const s of i.stays) {
    const arrival = iso(s.check_in || s.check_out);
    if (!arrival || arrival > today) continue;
    const y = Number(arrival.slice(0, 4));
    // Διαμονή πάνω στην αλλαγή του χρόνου: οι νύχτες του νέου έτους ανήκουν στον Ιανουάριό του.
    for (const [key, year] of [[arrival.slice(0, 7), y], [keyOf(y + 1, 1), y + 1]] as const) {
      const slot = at.get(key);
      if (slot) slot.in += declarableGrossOrTotal(s) * yearShare(s, year).share;
    }
  }
  const byLabel = new Map<string, { raw: string; amount: number }>();
  for (const e of i.entries) {
    const slot = at.get(e.date.slice(0, 7));
    if (!slot || iso(e.date) > today) continue;
    slot.out += e.amount;
    const label = categoryLabel(e.category), c = byLabel.get(label);
    if (c) c.amount += e.amount; else byLabel.set(label, { raw: e.category, amount: e.amount });
  }

  const income = cents(months.reduce((s, m) => s + m.in, 0));
  const expenses = cents(months.reduce((s, m) => s + m.out, 0));
  const all = [...byLabel].map(([label, c]) => ({ raw: c.raw as string | null, label, amount: cents(c.amount) }))
    .filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount || a.label.localeCompare(b.label, 'el'));
  // Μία κατηγορία που περισσεύει γράφεται με το όνομά της: «Υπόλοιπα» για μία σειρά δεν λέει τίποτα.
  const shown = all.length <= FLOW_CATEGORIES + 1 ? all : [
    ...all.slice(0, FLOW_CATEGORIES),
    { raw: null, label: 'Υπόλοιπα', amount: cents(all.slice(FLOW_CATEGORIES).reduce((s, c) => s + c.amount, 0)) },
  ];
  return {
    months: months.map(m => ({ ...m, in: cents(m.in), out: cents(m.out) })),
    income, expenses, net: cents(income - expenses),
    categories: shown.map(c => ({ ...c, share: expenses > 0 ? Math.min(1, c.amount / expenses) : 0 })),
  };
}
