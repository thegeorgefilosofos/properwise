// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΑ ΔΟΣΗ ΚΛΕΙΝΕΙ ΧΩΡΙΣ ΝΑ ΡΩΤΗΘΕΙ ΚΑΝΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// Η αντιστοίχιση είναι του αντιγράφου κίνησης (lib/rent/bankMatch.ts). Εκεί
// όμως κοιτά ο ιδιοκτήτης και διορθώνει. Εδώ δεν κοιτά κανείς, οπότε ισχύουν
// τρεις αυστηρότεροι κανόνες. Στην αμφιβολία η δόση μένει απλήρωτη.
//
// 1. ΚΑΘΕ ΠΛΗΡΩΜΕΝΗ ΔΟΣΗ ΤΡΩΕΙ ΠΡΩΤΑ ΤΗ ΔΙΚΗ ΤΗΣ ΚΙΝΗΣΗ. Ο ιδιοκτήτης σημείωσε
//    τον Νοέμβριο με το χέρι· η κατάθεσή του υπάρχει ακόμη στην τράπεζα και,
//    ελεύθερη, θα εξοφλούσε τον Δεκέμβριο που δεν πληρώθηκε ποτέ.
// 2. ΤΟ ΟΝΟΜΑ ΔΕΙΧΝΕΙ ΕΝΑΝ. Δύο κοινές λέξεις και κανένας άλλος ενοικιαστής με το
//    ίδιο όνομα και ποσό. Με μία κοινή λέξη («Νίκος»), μόνο αν δεν την έχει άλλος.
// 3. Η ΔΗΛΩΣΗ ΔΕΝ ΑΡΚΕΙ ΜΕ ΞΕΝΟ ΧΡΗΜΑ. Ο ενοικιαστής δήλωσε ότι πλήρωσε και
//    υπάρχει πίστωση με το ίδιο ποσό: κλείνει μόνο αν η κίνηση δεν ονομάζει άλλον,
//    αν είναι η μόνη και αν κανένας άλλος ενοικιαστής δεν πληρώνει το ίδιο ποσό.
// ═══════════════════════════════════════════════════════════════════════════
import { matchStatement, sharedWords, type ExpectedRent, type RentLineMatch } from '@/lib/rent/bankMatch';
import type { StatementLine } from '@/lib/rent/statement';
import { daysBetweenIso } from '@/lib/core/time';

export interface OpenRent extends ExpectedRent { tenantId: string; declaredOn: string | null }
/** Δόση που είναι ήδη πληρωμένη, χωρίς κίνηση τράπεζας δεμένη πάνω της. */
export interface PaidRent { id: string; tenantId: string; amount: number; rf: string; paidOn: string; dueOn: string }
/** Ολοι οι ενοικιαστές· `rent` το συμφωνημένο ποσό όσων μένουν ακόμη. */
export interface KnownTenant { id: string; name: string; rent: number | null }

/** Πόσες ημέρες πριν και μετά από την «ημέρα πληρωμής» ψάχνεται η κίνησή της. */
const PAID_BEFORE = 10, PAID_AFTER = 5;
/** Και όταν η κίνηση έχει το όνομά του. Κάτω από μήνα: η κατάθεση του επόμενου είναι δική του. */
const PAID_NAMED = 25;
const DECLARED_WINDOW = 5;
const cents = (n: number) => Math.round(n * 100);
const compact = (s: string) => s.replace(/\s+/g, '').toUpperCase();

/**
 * Οι πιστώσεις που μένουν ελεύθερες αφού πάρει η καθεμία πληρωμένη δόση τη δική της.
 * Η ημέρα που γράφτηκε με το χέρι είναι συχνά η προθεσμία ή η ημέρα της
 * καταχώρησης, όχι της κατάθεσης: μετρούν και οι δύο ημερομηνίες και, όταν η
 * κίνηση έχει το όνομά του, με μεγαλύτερο περιθώριο. Πρώτα το πιο κοντινό ζευγάρι.
 */
export function unspent(credits: readonly StatementLine[], paid: readonly PaidRent[], tenants: readonly KnownTenant[]): StatementLine[] {
  const left = new Set(credits), done = new Set<string>();
  const nameOf = new Map(tenants.map(t => [t.id, t.name]));
  for (const l of credits) {
    const hay = compact(`${l.text} ${l.payer}`), own = paid.filter(r => r.rf && hay.includes(r.rf));
    if (own.length) { left.delete(l); own.forEach(r => done.add(r.id)); }
  }
  // Δύο ή τρεις μήνες με μία κατάθεση, σημειωμένοι την ίδια ημέρα ή στη σειρά.
  const singles = paid.map(r => [r]);
  const sums = paid.flatMap(r => {
    const next = paid.filter(x => x.tenantId === r.tenantId && x.dueOn >= r.dueOn).sort((a, b) => a.dueOn.localeCompare(b.dueOn));
    return [2, 3].filter(n => next.length >= n).map(n => next.slice(0, n));
  });
  for (const sets of [singles, sums]) {
    const pairs = sets.flatMap(rents => [...left].flatMap(l => {
      if (cents(l.amount) !== cents(rents.reduce((s, r) => s + r.amount, 0)) || !l.date) return [];
      const own = sharedWords(nameOf.get(rents[0].tenantId) ?? '', l);
      if (own < 2 && tenants.some(t => t.id !== rents[0].tenantId && sharedWords(t.name, l) >= 2)) return [];
      const after = rents.flatMap(r => [daysBetweenIso(r.paidOn, l.date), daysBetweenIso(r.dueOn, l.date)])
        .filter(d => (own ? Math.abs(d) <= PAID_NAMED : d >= -PAID_BEFORE && d <= PAID_AFTER)).map(Math.abs);
      return after.length ? [{ rents, l, score: Math.min(...after) + (own ? 0 : 100) }] : [];
    })).sort((a, b) => a.score - b.score);
    for (const p of pairs) {
      if (!left.has(p.l) || p.rents.some(r => done.has(r.id))) continue;
      left.delete(p.l); p.rents.forEach(r => done.add(r.id));
    }
  }
  return credits.filter(l => left.has(l));
}

/** Οι δόσεις που κλείνουν μόνες τους, από πιστώσεις που δεν έχουν ξοδευτεί. */
export function decide(credits: readonly StatementLine[], open: readonly OpenRent[], paid: readonly PaidRent[], tenants: readonly KnownTenant[]): RentLineMatch[] {
  const free = unspent(credits, paid, tenants);
  const pays = (tenantId: string, amount: number) =>
    tenants.some(t => t.id === tenantId && t.rent !== null && cents(t.rent) === cents(amount))
    || open.some(o => o.tenantId === tenantId && cents(o.amount) === cents(amount));

  return matchStatement(free, open).matches.filter(m => {
    const e = open.find(o => o.id === m.expectedId);
    if (!e) return false;
    if (m.by === 'rf') return m.sure;
    const l = m.line, own = sharedWords(e.tenantName, l), others = tenants.filter(t => t.id !== e.tenantId);
    if (m.by === 'name') {
      return own >= 2 ? !others.some(t => sharedWords(t.name, l) >= 2 && pays(t.id, e.amount))
        : own === 1 && !others.some(t => sharedWords(t.name, l) >= 1);
    }
    if (!e.declaredOn || !l.date || Math.abs(daysBetweenIso(e.declaredOn, l.date)) > DECLARED_WINDOW) return false;
    if (l.payer.trim() && own === 0) return false;
    return !others.some(t => sharedWords(t.name, l) > 0 || pays(t.id, e.amount))
      && free.filter(x => cents(x.amount) === cents(e.amount)).length === 1;
  });
}
