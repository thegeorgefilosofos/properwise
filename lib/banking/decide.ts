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
/** Δόση που είναι ήδη πληρωμένη, χωρίς κίνηση αυτής της τράπεζας δεμένη πάνω της. */
export interface PaidRent { id: string; tenantId: string; amount: number; rf: string; paidOn: string }
/** Ολοι οι ενοικιαστές· `rent` το συμφωνημένο ποσό όσων μένουν ακόμη. */
export interface KnownTenant { id: string; name: string; rent: number | null }

/** Πόσες ημέρες πριν και μετά από την «ημέρα πληρωμής» ψάχνεται η κίνησή της. */
const PAID_BEFORE = 10, PAID_AFTER = 5;
const DECLARED_WINDOW = 5;
const cents = (n: number) => Math.round(n * 100);
const compact = (s: string) => s.replace(/\s+/g, '').toUpperCase();

/** Οι πιστώσεις που μένουν ελεύθερες αφού πάρει η καθεμία πληρωμένη δόση τη δική της. */
export function unspent(credits: readonly StatementLine[], paid: readonly PaidRent[], tenants: readonly KnownTenant[]): StatementLine[] {
  const left = new Set(credits), done = new Set<string>();
  const nameOf = new Map(tenants.map(t => [t.id, t.name]));
  const ofOther = (tenantId: string, l: StatementLine) =>
    sharedWords(nameOf.get(tenantId) ?? '', l) < 2 && tenants.some(t => t.id !== tenantId && sharedWords(t.name, l) >= 2);
  const spend = (rents: readonly PaidRent[], amount: number) => {
    const { tenantId, paidOn } = rents[0];
    let pick: StatementLine | null = null, best = Infinity;
    for (const l of left) {
      if (cents(l.amount) !== cents(amount) || !l.date || ofOther(tenantId, l)) continue;
      const after = daysBetweenIso(paidOn, l.date);
      if (after < -PAID_BEFORE || after > PAID_AFTER) continue;
      // Η κίνηση με το όνομά του προηγείται από την ανώνυμη, μετά η πιο κοντινή.
      const score = Math.abs(after) + (sharedWords(nameOf.get(tenantId) ?? '', l) ? 0 : 100);
      if (score < best) { pick = l; best = score; }
    }
    if (pick) { left.delete(pick); rents.forEach(r => done.add(r.id)); }
  };
  for (const l of credits) {
    const hay = compact(`${l.text} ${l.payer}`), own = paid.filter(r => r.rf && hay.includes(r.rf));
    if (own.length) { left.delete(l); own.forEach(r => done.add(r.id)); }
  }
  for (const r of paid) if (!done.has(r.id)) spend([r], r.amount);
  // Δύο ή τρεις μήνες με μία κατάθεση, σημειωμένοι την ίδια ημέρα.
  const groups = new Map<string, PaidRent[]>();
  for (const r of paid) if (!done.has(r.id)) { const k = `${r.tenantId}|${r.paidOn}`; groups.set(k, [...(groups.get(k) ?? []), r]); }
  for (const g of groups.values()) if (g.length > 1) spend(g, g.reduce((s, r) => s + r.amount, 0));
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
