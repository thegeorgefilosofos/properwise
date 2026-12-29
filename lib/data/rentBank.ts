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
 * Τα αποτυπώματα των κινήσεων που εξόφλησαν ήδη δόση, μέσα σε αυτές τις
 * ημερομηνίες: ένα δεύτερο ανέβασμα του ίδιου αντιγράφου δεν τις ξαναμετρά.
 */
export async function usedLineKeys(db: Db, userId: string, from: string, to: string): Promise<{ data: Set<string>; error: DbError | null }> {
  const { data, error } = await db.from('rent_bank_matches').select('line_key')
    .eq('user_id', userId).gte('booked_on', from).lte('booked_on', to).not('line_key', 'is', null);
  return { data: new Set(((data as Array<{ line_key: string | null }> | null) ?? []).map(r => r.line_key).filter((k): k is string => !!k)), error };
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

/** ΜΟΝΟ με πελάτη υπηρεσίας: δόση και απόδειξη μαζί, ή `false` αν δεν είναι πια ανοιχτή. */
export async function settleOne(service: Db, userId: string, rentAmount: number, m: BankMatch, method: string): Promise<{ done: boolean; error: string }> {
  const { data, error } = await service.rpc('rent_settle_from_bank', {
    p_user: userId, p_payment: m.rent_payment_id, p_rent_amount: rentAmount, p_booked_on: m.booked_on, p_amount: m.amount,
    p_payer: m.payer, p_reference: m.reference, p_by: m.matched_by, p_line_key: m.line_key, p_method: method,
  });
  return { done: data === true, error: error?.code ?? '' };
}
