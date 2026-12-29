// ═══════════════════════════════════════════════════════════════════════════
// ΛΟΓΑΡΙΑΣΜΟΣ ΕΙΣΠΡΑΞΗΣ ΚΑΙ ΑΝΤΙΣΤΟΙΧΙΣΕΙΣ ΤΡΑΠΕΖΑΣ: ΤΟ ΣΠΙΤΙ ΤΟΥΣ
// ─────────────────────────────────────────────────────────────────────────
// Δύο πίνακες (20261208110000): `rent_payee` (ένας IBAN και δικαιούχος ανά
// ιδιοκτήτη) και `rent_bank_matches` (ποια κίνηση του αντιγράφου εξόφλησε
// ποια δόση). Η δόση γίνεται «πληρωμένη» από το `lib/data/rent.ts`, όπως
// κάθε άλλη είσπραξη· εδώ μένει μόνο η απόδειξη της τράπεζας.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import type { RentBankMatchesRow, RentPayeeRow } from '@/lib/supabase/tables';
import type { DbError } from '@/lib/supabase/writeResult';
import { ibanCompact } from '@/lib/core/iban';
import { daysBetweenIso } from '@/lib/core/time';
import { shiftIso } from '@/lib/property/peaExpiry';

export type Db = SupabaseClient;
export type Payee = Pick<RentPayeeRow, 'iban' | 'beneficiary' | 'iris_phone'>;
export type BankMatch = Pick<RentBankMatchesRow, 'rent_payment_id' | 'booked_on' | 'amount' | 'payer' | 'reference' | 'matched_by' | 'line_key'>;

export const MATCH_COLUMNS = 'rent_payment_id,booked_on,amount,payer,reference,matched_by,line_key';

/**
 * Τα όρια των κειμένων της κίνησης που κρατιούνται, ίδια με τον έλεγχο του
 * πίνακα (`rent_bank_matches`, 20261208110000). Τα διαβάζουν και η Πολιτική
 * απορρήτου και οι Όροι, ώστε ο αριθμός να μη γράφεται δεύτερη φορά με το χέρι.
 */
export const PAYER_MAX = 140;
export const REFERENCE_MAX = 280;

/** Ο λογαριασμός είσπραξης του ιδιοκτήτη, ή `null` αν δεν έχει οριστεί. */
export async function payee(db: Db, userId: string): Promise<{ data: Payee | null; error: DbError | null }> {
  const { data, error } = await db.from('rent_payee').select('iban,beneficiary,iris_phone').eq('user_id', userId).maybeSingle();
  return { data: (data as Payee | null) ?? null, error };
}

/** Μία φορά: γράφει ή αλλάζει τον IBAN, τον δικαιούχο και το κινητό του IRIS (`null` το σβήνει). */
export async function savePayee(db: Db, userId: string, iban: string, beneficiary: string, irisPhone: string | null): Promise<{ error: DbError | null }> {
  const { error } = await db.from('rent_payee').upsert(
    { user_id: userId, iban: ibanCompact(iban), beneficiary: beneficiary.trim().slice(0, 70), iris_phone: irisPhone, updated_at: new Date().toISOString() },
    { onConflict: 'user_id' },
  );
  return { error };
}

/** Οι αποδείξεις τράπεζας για αυτές τις δόσεις. */
export async function matchesFor(db: Db, paymentIds: string[]): Promise<{ data: BankMatch[]; error: DbError | null }> {
  if (!paymentIds.length) return { data: [], error: null };
  const { data, error } = await db.from('rent_bank_matches').select(MATCH_COLUMNS).in('rent_payment_id', paymentIds);
  return { data: (data as BankMatch[] | null) ?? [], error };
}

/**
 * Ποιες από αυτές τις κινήσεις εξόφλησαν ήδη δόση. Η ίδια κατάθεση έχει άλλο
 * αποτύπωμα στο αντίγραφο (`st2|`) και άλλο στη συνδεδεμένη τράπεζα (`ob1|`): όποια
 * απόδειξη ήρθε από την άλλη πηγή αναγνωρίζεται από ποσό και ημέρα. Χωρίς αυτό, ο
 * ιδιοκτήτης που έχει και τα δύο θα εξοφλούσε με μία κατάθεση δύο μήνες.
 */
export async function spentKeys(db: Db, userId: string, lines: readonly SpendableLine[]): Promise<{ data: Set<string>; error: DbError | null }> {
  const days = lines.map(l => l.date).filter(Boolean).sort();
  if (!days.length) return { data: new Set(), error: null };
  const { data, error } = await db.from('rent_bank_matches').select('line_key,booked_on,amount')
    .eq('user_id', userId).gte('booked_on', shiftIso(days[0], -SOURCE_DAYS)).lte('booked_on', shiftIso(days[days.length - 1], SOURCE_DAYS)).not('line_key', 'is', null);
  return { data: spentAmong(lines, (data as SpentProof[] | null) ?? []), error };
}
export interface SpendableLine { key: string; date: string; amount: number }
export type SpentProof = Pick<RentBankMatchesRow, 'line_key' | 'booked_on' | 'amount'>;
/** Ημέρα συναλλαγής και ημέρα αξίας απέχουν το πολύ ένα τριήμερο. */
const SOURCE_DAYS = 3;
const sourceOf = (key: string) => key.split('|')[0];

export function spentAmong(lines: readonly SpendableLine[], proofs: readonly SpentProof[]): Set<string> {
  const out = new Set<string>(), have = new Set(lines.map(l => l.key));
  // Μία κατάθεση για δύο μήνες έχει δύο αποδείξεις με το ίδιο αποτύπωμα: μετρά μία.
  const once = new Map(proofs.map(p => [p.line_key ?? '', p]));
  for (const key of once.keys()) if (have.has(key)) out.add(key);
  for (const [key, p] of once) {
    if (!key || have.has(key)) continue;
    const near = lines.filter(l => !out.has(l.key) && l.date && sourceOf(l.key) !== sourceOf(key) && Math.abs(l.amount - Number(p.amount)) <= 0.005)
      .map(l => ({ l, gap: Math.abs(daysBetweenIso(p.booked_on, l.date)) })).filter(x => x.gap <= SOURCE_DAYS).sort((a, b) => a.gap - b.gap)[0];
    if (near) out.add(near.l.key);
  }
  return out;
}

/** Γράφει αντιστοιχίσεις· τα κείμενα κόβονται στα όρια του πίνακα. */
export async function saveMatches(db: Db, userId: string, rows: BankMatch[]): Promise<{ error: DbError | null }> {
  const { error } = await db.from('rent_bank_matches').insert(rows.map(r => ({
    ...r,
    user_id: userId,
    payer: r.payer ? r.payer.slice(0, PAYER_MAX) : null,
    reference: r.reference ? r.reference.slice(0, REFERENCE_MAX) : null,
    line_key: r.line_key ? r.line_key.slice(0, 120) : null,
  })));
  return { error };
}

// Η αναίρεση δεν σβήνει από εδώ: όταν η δόση γυρίζει στο απλήρωτο, η βάση
// παίρνει μαζί την απόδειξη και θυμάται την κίνηση (20261229130000).

/** Μία κίνηση, όσες δόσεις εξοφλεί: μία, ή δύο και τρεις μήνες με μία κατάθεση. */
export interface LineSettlement { rents: ReadonlyArray<{ id: string; amount: number }>; proof: Omit<BankMatch, 'rent_payment_id'> }
/** ΜΟΝΟ με πελάτη υπηρεσίας: όλες οι δόσεις της κίνησης με την απόδειξή τους, ή καμία. */
export async function settleLine(service: Db, userId: string, s: LineSettlement, method: string): Promise<{ done: boolean; error: string }> {
  const m = s.proof;
  const { data, error } = await service.rpc('rent_settle_from_bank', {
    p_user: userId, p_payments: s.rents.map(r => r.id), p_rent_amounts: s.rents.map(r => r.amount), p_booked_on: m.booked_on, p_amount: m.amount,
    p_payer: m.payer, p_reference: m.reference, p_by: m.matched_by, p_line_key: m.line_key, p_method: method,
  });
  return { done: data === true, error: error?.code ?? '' };
}
