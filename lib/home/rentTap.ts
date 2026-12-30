// ═══════════════════════════════════════════════════════════════════════════
// «ΠΛΗΡΩΘΗΚΕ» ΣΕ ΕΝΑ ΠΑΤΗΜΑ: ΤΟ ΕΝΟΙΚΙΟ ΤΟΥ ΜΗΝΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης βλέπει το έμβασμα στο κινητό του. Ως τώρα: «Μπήκε το ενοίκιο»,
// παράθυρο, «Καταχώρηση». Τώρα ένα πάτημα στο «Πληρώθηκε», δίπλα στη δόση του
// μήνα, στην αρχική και στην κάρτα του ενοικιαστή. Το δεύτερο πάτημα
// («Λεπτομέρειες») ανοίγει το παράθυρο μόνο όταν το θέλει. Η αναίρεση ζει στο
// μήνυμα που ακολουθεί.
//
// ΤΙ ΓΡΑΦΕΤΑΙ. Η ΥΠΑΡΧΟΥΣΑ δόση του μήνα, όπως τη γέννησε η μίσθωση
// (rentInstalments.ts): το ποσό της, η μίσθωσή της, η προθεσμία της. Ημερομηνία
// είσπραξης σήμερα (αλλάζει μετά, στον Ενοικιαστή) και τρόπος αυτός που
// δήλωσε ο ίδιος στη μίσθωση (`tenants.e_payment`), όπως και στο παράθυρο.
//
// ΚΑΝΕΝΑ ΠΟΣΟ ΔΕΝ ΕΠΙΝΟΕΙΤΑΙ. Δόση χωρίς ποσό, χωρίς γραμμή στη βάση ή άλλου
// μήνα δεν έχει ένα πάτημα. Η τριμηνιαία δόση ζει στον πρώτο της μήνα· τους
// άλλους δύο δεν υπάρχει τίποτα να πληρωθεί.
// ═══════════════════════════════════════════════════════════════════════════
import { MONTHS_GEN } from '../core/months';
import { daysFromToday, type CashLine } from './cash';

/** Μία περίοδος από το `rent_payments`, όπως τη διαβάζουν αρχική και Ενοικιαστής. */
export interface TapPeriod {
  id: string | null;
  amount: number | string | null;
  due_date: string | null;
  paid: boolean | null;
  period_year: number | null;
  period_month: number | null;
  tenant_id?: string | null;
  /** Ο ενοικιαστής πάτησε «Πλήρωσα» στην πύλη του. */
  tenant_declared?: boolean | null;
}

/** Η δόση που γράφεται με το «Πληρώθηκε». */
export interface RentTap {
  id: string;
  amount: number;
  due: string | null;
  year: number;
  month: number;
  tenantId: string | null;
  /** «Ενοίκιο Νοεμβρίου». */
  label: string;
  /** Ο ενοικιαστής τη δήλωσε πληρωμένη και περιμένει επιβεβαίωση. */
  declared?: true;
}

const monthGen = (m: number) => (m >= 1 && m <= 12 ? MONTHS_GEN[m - 1] : '');

/**
 * Η δόση του τρέχοντος μήνα που περιμένει είσπραξη, ή `null`.
 *
 * «Του μήνα» σημαίνει προθεσμία μέσα στον μήνα· χωρίς προθεσμία, η περίοδος.
 * Με δύο μισθώσεις στο ίδιο ακίνητο, πρώτα η νωρίτερη προθεσμία.
 *
 * @param today «YYYY-MM-DD» σε ώρα Αθήνας (athensToday).
 */
export function rentDueThisMonth(periods: readonly TapPeriod[], today: string): RentTap | null {
  const ym = today.slice(0, 7);
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  const hits: RentTap[] = [];
  for (const p of periods) {
    if (p.paid === true || !p.id) continue;
    const amount = typeof p.amount === 'number' ? p.amount : Number.parseFloat(String(p.amount ?? ''));
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const mine = p.due_date ? p.due_date.slice(0, 7) === ym : p.period_year === y && p.period_month === m;
    if (!mine) continue;
    const month = p.period_month ?? m;
    hits.push({
      id: p.id, amount, due: p.due_date, year: p.period_year ?? y, month,
      tenantId: p.tenant_id ?? null,
      label: monthGen(month) ? `Ενοίκιο ${monthGen(month)}` : 'Ενοίκιο',
    });
  }
  hits.sort((a, b) => String(a.due ?? '').localeCompare(String(b.due ?? '')));
  return hits[0] ?? null;
}

/**
 * Η ΔΟΣΗ ΠΟΥ Ο ΕΝΟΙΚΙΑΣΤΗΣ ΔΗΛΩΣΕ ΠΛΗΡΩΜΕΝΗ (29/12/2026), η παλαιότερη. Ως τότε
 * η δήλωση φαινόταν μόνο μέσα στον φάκελό του, ενώ η αρχική έγραφε «Έληξε» για
 * δόση που είχε πληρωθεί. Προηγείται από κάθε άλλη: το χρήμα έχει μάλλον φύγει
 * και λείπει μόνο ένα πάτημα. Καμία δόση δεν γράφεται πληρωμένη από τη δήλωση.
 */
export function rentDeclared(periods: readonly TapPeriod[]): RentTap | null {
  let best: RentTap | null = null;
  const at = (t: RentTap) => t.year * 12 + t.month;
  for (const p of periods) {
    if (p.paid === true || p.tenant_declared !== true || !p.id) continue;
    const amount = typeof p.amount === 'number' ? p.amount : Number.parseFloat(String(p.amount ?? ''));
    const year = p.period_year ?? Number(p.due_date?.slice(0, 4)), month = p.period_month ?? Number(p.due_date?.slice(5, 7));
    if (!Number.isFinite(amount) || amount <= 0 || !year || !month) continue;
    const t: RentTap = {
      id: p.id, amount, due: p.due_date, year, month, tenantId: p.tenant_id ?? null,
      label: monthGen(month) ? `Ενοίκιο ${monthGen(month)}` : 'Ενοίκιο', declared: true,
    };
    if (!best || at(t) < at(best)) best = t;
  }
  return best;
}

/** Η παλαιότερη ληξιπρόθεσμη δόση, με τις ημέρες καθυστέρησης. */
export interface OverdueTap extends RentTap {
  /** Ημέρες από την προθεσμία ως σήμερα, πάντα ≥ 1. */
  daysLate: number;
}

/**
 * ΤΟ ΠΡΩΤΟ ΠΟΥ ΠΡΕΠΕΙ ΝΑ ΓΙΝΕΙ ΟΤΑΝ ΚΑΤΙ ΧΡΩΣΤΙΕΤΑΙ (16/12/2026). Η κάρτα του
 * ενοικιαστή έγραφε «Ληξιπρόθεσμα 1.350,00€» στη λωρίδα και από κάτω πρότεινε
 * το «Πληρώθηκε» του ΤΡΕΧΟΝΤΟΣ μήνα, όχι της δόσης που άργησε. Τώρα η ενέργεια
 * πάει στην παλαιότερη απλήρωτη δόση με προθεσμία πριν από σήμερα, με το ποσό
 * της και πόσες ημέρες άργησε. Αφού γραφτεί, έρχεται η επόμενη.
 *
 * Ίδιος κανόνας «ληξιπρόθεσμου» με τη λωρίδα (TabTenant, `overdueByTenant`):
 * απλήρωτη, με προθεσμία, προθεσμία πριν από σήμερα.
 *
 * @param today «YYYY-MM-DD».
 */
export function rentOverdueOldest(periods: readonly TapPeriod[], today: string): OverdueTap | null {
  let best: OverdueTap | null = null;
  for (const p of periods) {
    if (p.paid === true || !p.id || !p.due_date || p.due_date.slice(0, 10) >= today.slice(0, 10)) continue;
    const amount = typeof p.amount === 'number' ? p.amount : Number.parseFloat(String(p.amount ?? ''));
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const late = -(daysFromToday(p.due_date, today) ?? 0);
    if (late < 1) continue;
    if (best && String(best.due) <= p.due_date) continue;
    const month = p.period_month ?? Number(p.due_date.slice(5, 7));
    best = {
      id: p.id, amount, due: p.due_date, year: p.period_year ?? Number(p.due_date.slice(0, 4)), month,
      tenantId: p.tenant_id ?? null,
      label: monthGen(month) ? `Ενοίκιο ${monthGen(month)}` : 'Ενοίκιο',
      daysLate: late,
    };
  }
  return best;
}

/** «Καθυστέρηση 1 ημέρας», «Καθυστέρηση 45 ημερών». */
export function lateWords(days: number, fmtN: (n: number) => string = String): string {
  return `Καθυστέρηση ${fmtN(days)} ${days === 1 ? 'ημέρας' : 'ημερών'}`;
}

/** Ο τρόπος είσπραξης που δήλωσε ο ιδιοκτήτης στη μίσθωση. Ιδιος με το παράθυρο. */
export const leaseMethod = (viaBank: boolean): 'Τραπεζική κατάθεση' | 'Μετρητά' =>
  viaBank ? 'Τραπεζική κατάθεση' : 'Μετρητά';

/** Το μήνυμα μετά το πάτημα, με την αναίρεση δίπλα του. */
export function rentTapNote(t: { month: number }): string {
  const g = monthGen(t.month);
  return `Το ενοίκιο ${g ? `${g} ` : ''}καταχωρήθηκε με σημερινή ημερομηνία.`;
}

/**
 * Οι περίοδοι του μετρητή «Η χρονιά σου» με τη δόση πληρωμένη. Νέα λίστα· η
 * αρχική δεν αλλάζει. Ο μήνας φεύγει από τα βήματα αμέσως, πριν γυρίσει η βάση.
 */
export function withPaid<T extends { property_id: string | null; period_year: number | null; period_month: number | null; paid: boolean | null }>(
  rows: readonly T[], k: { propertyId: string; year: number; month: number },
): T[] {
  return rows.map(r => (r.property_id === k.propertyId && r.period_year === k.year && r.period_month === k.month ? { ...r, paid: true } : r));
}

/**
 * Η δόση ως γραμμή του παραθύρου «Είσπραξη ενοικίου», για το «Λεπτομέρειες»:
 * ίδια μορφή με τις γραμμές του Ταμείου (lib/home/cash.ts), ώστε το παράθυρο
 * να ανοίγει με αυτή τη δόση επιλεγμένη.
 */
export function tapLine(t: RentTap, today: string, propertyId: string | null = null): CashLine {
  return {
    label: `${t.label} ${t.year}`, amount: t.amount, due: t.due, daysLeft: daysFromToday(t.due, today),
    rent: { id: t.id, year: t.year, month: t.month, tenantId: t.tenantId, propertyId },
  };
}
