// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΕΝΟΙΚΙΟ ΚΛΕΙΝΕΙ ΜΟΝΟ ΤΟΥ ΟΤΑΝ ΤΟ ΔΕΙ Η ΤΡΑΠΕΖΑ
// ─────────────────────────────────────────────────────────────────────────
// Διαβάζει τις κινήσεις των τελευταίων ημερών από τη συνδεδεμένη τράπεζα και
// εξοφλεί όσες δόσεις ταιριάζουν με βεβαιότητα, με την ΙΔΙΑ μηχανή που
// διαβάζει το αντίγραφο κίνησης (lib/rent/bankMatch.ts). Η κίνηση που εξόφλησε
// τη δόση μένει ως απόδειξη (`rent_bank_matches`)· καμία άλλη δεν γράφεται.
//
// ΠΟΤΕ ΕΞΟΦΛΕΙ ΜΟΝΟ ΤΟΥ: οι κανόνες είναι στο lib/banking/decide.ts. Το ποσό
// μόνο του δεν αρκεί ποτέ και στην αμφιβολία η δόση μένει απλήρωτη.
//
// ΠΟΤΕ ΡΩΤΑ ΤΗΝ ΤΡΑΠΕΖΑ. Πολλές τράπεζες επιτρέπουν τέσσερις αναγνώσεις την
// ημέρα χωρίς τον χρήστη μπροστά (τεκμηρίωση του παρόχου). Γι' αυτό: κάθε έξι
// ώρες το πολύ, εκτός από τη στιγμή που ο ενοικιαστής δηλώνει πληρωμή, όπου
// αρκούν δέκα λεπτά. Αν η τράπεζα αρνηθεί για το όριό της, η σύνδεση δεν χαλά.
// Την απόφαση την παίρνει η βάση (`bank_sync_begin`): δύο ταυτόχρονοι δεν περνούν.
//
// ΤΙ ΔΕΝ ΧΑΝΕΤΑΙ. Διαβάζει από την τελευταία ανάγνωση που πέτυχε, το λιγότερο
// 45 ημέρες πίσω. Αν η τράπεζα σιωπήσει δύο μήνες, η επόμενη τις καλύπτει.
//
// ΧΩΡΙΣ ΑΠΟΔΟΧΗ ΤΗΣ ΣΥΜΒΑΣΗΣ ΕΠΕΞΕΡΓΑΣΙΑΣ ΔΕΝ ΓΡΑΦΕΤΑΙ ΤΙΠΟΤΑ: ο πληρωτής
// είναι στοιχείο τρίτου, όπως και στο ανέβασμα αρχείου.
// ═══════════════════════════════════════════════════════════════════════════
import * as calendar from '@/lib/data/calendar';
import * as connections from '@/lib/data/bankConnections';
import * as bankStore from '@/lib/data/rentBank';
import * as rentStore from '@/lib/data/rent';
import * as tenantStore from '@/lib/data/tenants';
import { rentRf } from '@/lib/rent/reference';
import type { RentLineMatch } from '@/lib/rent/bankMatch';
import type { StatementLine } from '@/lib/rent/statement';
import { decide, type KnownTenant, type OpenRent, type PaidRent } from './decide';
import { apiDedupKey, BOOK_CURRENCY } from './normalize';
import type { AisProvider, AisProviderId, ProviderTxn } from './types';

export const SYNC_EVERY_MS = 6 * 3_600_000;
export const SYNC_ON_DECLARE_MS = 10 * 60_000;
/**
 * Πόσες ημέρες πίσω διαβάζει πάντα. Οχι λίγες: η κατάθεση του προηγούμενου μήνα
 * πρέπει να φαίνεται, αλλιώς μια δόση που σημειώθηκε με το χέρι θα έπαιρνε την
 * κατάθεση του επόμενου για δική της.
 */
export const LOOKBACK_DAYS = 45;
/** Ως πόσο πίσω μετά από μακρά σιωπή. */
const MAX_LOOKBACK_DAYS = 85;
/** Ως πόσο παλιές δόσεις κοιτά για κινήσεις που έχουν ήδη ξοδευτεί. */
const PAID_DUE_DAYS = 150;
/** Κάτω από τόσο χρόνο δεν αρχίζει νέα ανάγνωση: θα έκαιγε τη σειρά της σύνδεσης. */
const MIN_BUDGET_MS = 3_000;
const METHOD = 'Τραπεζική κατάθεση';
/** Κωδικοί που λένε «όχι τώρα», όχι «χάλασε». */
const RETRY_LATER = new Set(['ASPSP_RATE_LIMIT_EXCEEDED', 'ASPSP_TIMEOUT', 'ASPSP_ERROR', 'DEADLINE']);
const GONE = new Set(['EXPIRED_SESSION', 'CLOSED_SESSION', 'REVOKED_SESSION', 'SESSION_DOES_NOT_EXIST', 'WRONG_SESSION_STATUS']);

/** Οι πιστώσεις της τράπεζας ως γραμμές αντιγράφου. Μόνο ευρώ. */
export function creditLines(txns: readonly ProviderTxn[], provider: AisProviderId): StatementLine[] {
  return txns.filter(t => t.amount > 0 && t.currency === BOOK_CURRENCY).map((t, i) => ({
    date: t.date, amount: t.amount, text: t.description, payer: t.counterparty ?? '', raw: '',
    // Χωρίς τη σύνδεση μέσα: νέα συγκατάθεση στην ίδια τράπεζα δεν ξαναμετρά κινήσεις.
    key: apiDedupKey(provider, 'rent', t.providerTxnId).slice(0, 120), row: i + 1,
  }));
}

export interface Settled { month: number; year: number; amount: number }
export interface SyncResult { settled: Settled[]; read: number; skipped: 'none' | 'dpa' | 'recent' | 'no-connection' | 'nothing-open'; error?: string }

const RENT_COLUMNS = 'id,amount,due_date,period_year,period_month,tenant_id,property_id,paid,paid_date,tenant_declared,tenant_declared_at,bank_rejected';
interface RentRow {
  id: string; amount: number | null; due_date: string | null; period_year: number; period_month: number; tenant_id: string | null; property_id: string | null;
  paid: boolean | null; paid_date: string | null; tenant_declared: boolean | null; tenant_declared_at: string | null; bank_rejected: string[] | null;
}
type TenantRow = { id: string; full_name: string | null; monthly_rent: number | null; status: string | null; move_out_date: string | null };

/**
 * Ενας χρήστης, όλες οι συνδέσεις του. ΜΟΝΟ με πελάτη υπηρεσίας: διαβάζει το
 * αναγνωριστικό του παρόχου. Κάθε ανάγνωση δεμένη στο `userId`.
 */
export async function syncRent(db: connections.Db, userId: string, d: {
  provider: AisProvider; today: string; minGapMs: number; dpaAccepted: boolean;
  /** Ως πότε (ms) περιμένει ο καλών. */
  until: number;
}): Promise<SyncResult> {
  const none = (skipped: SyncResult['skipped'], error?: string): SyncResult => ({ settled: [], read: 0, skipped, ...(error ? { error } : {}) });
  const ago = (n: number) => new Date(Date.parse(`${d.today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
  if (!d.dpaAccepted) return none('dpa');
  const own = await connections.ofUser(db, userId);
  if (own.error) return none('none', 'connections');
  const active = own.connections.filter(c => c.state.usable && c.provider === d.provider.id);
  if (!active.length) return none('no-connection');

  const [unpaid, recent, people] = await Promise.all([
    rentStore.ofUserWithError<RentRow>(db, userId, RENT_COLUMNS, { unpaid: true }),
    rentStore.ofUserWithError<RentRow>(db, userId, RENT_COLUMNS, { dueFrom: ago(PAID_DUE_DAYS) }),
    tenantStore.ofUserWithError<TenantRow>(db, userId, 'id,full_name,monthly_rent,status,move_out_date'),
  ]);
  if (unpaid.error || recent.error) return none('none', 'rents');
  if (people.error) return none('none', 'tenants');
  const rows = unpaid.rows.filter(r => Number(r.amount) > 0 && r.due_date && r.tenant_id);
  if (!rows.length) return none('nothing-open');
  const paidRows = recent.rows.filter(r => r.paid === true && r.paid_date && Number(r.amount) > 0 && r.tenant_id);
  const proofs = await bankStore.matchesFor(db, paidRows.map(r => r.id));
  if (proofs.error) return none('none', 'matches');

  const tenants: KnownTenant[] = people.rows.map(t => ({ id: t.id, name: t.full_name ?? '', rent: t.monthly_rent !== null && !tenantStore.hasLeft(t) ? Number(t.monthly_rent) : null }));
  const nameOf = new Map(tenants.map(t => [t.id, t.name]));
  const open: OpenRent[] = rows.map(r => ({
    id: r.id, amount: Number(r.amount), dueDate: String(r.due_date), rf: rentRf(r.id, r.period_year, r.period_month), tenantName: nameOf.get(String(r.tenant_id)) ?? '', label: '',
    tenantId: String(r.tenant_id), declaredOn: r.tenant_declared && r.tenant_declared_at ? r.tenant_declared_at.slice(0, 10) : null,
  }));

  const read: Array<{ id: string; lines: StatementLine[] }> = [];
  let failed = '', claimed = false;
  for (const c of active) {
    if (d.until - Date.now() < MIN_BUDGET_MS) { failed = 'DEADLINE'; break; }
    const { got, error } = await connections.claim(db, userId, c.id, d.minGapMs);
    if (error) failed = error;
    if (!got) continue;
    claimed = true;
    const from = got.readThrough && got.readThrough < ago(LOOKBACK_DAYS) ? got.readThrough : ago(LOOKBACK_DAYS);
    try {
      read.push({ id: c.id, lines: creditLines(await d.provider.transactions(got.ref, from < ago(MAX_LOOKBACK_DAYS) ? ago(MAX_LOOKBACK_DAYS) : from, d.until), d.provider.id) });
      if (c.lastError) await connections.patch(db, userId, c.id, { last_error: null });
    } catch (e) {
      const code = String((e as { code?: string }).code ?? 'NETWORK');
      failed = code;
      if (GONE.has(code)) await connections.patch(db, userId, c.id, { status: 'expired', last_error: code });
      else if (!RETRY_LATER.has(code)) await connections.patch(db, userId, c.id, { last_error: code });
    }
  }
  if (!read.length) return none(failed || claimed ? 'none' : 'recent', failed || undefined);

  // Δύο συνδέσεις στον ίδιο λογαριασμό φέρνουν την ίδια κατάθεση δύο φορές.
  const lines = [...new Map(read.flatMap(x => x.lines).map(l => [l.key, l])).values()], settled: Settled[] = [];
  let unsaved = '';
  if (lines.length) {
    const seen = await bankStore.spentKeys(db, userId, lines);
    if (seen.error) return none('none', 'matches');
    // Και όσες αναίρεσε ο ιδιοκτήτης, με το αποτύπωμα ή με ημέρα και ποσό (η αναίρεση
    // μπορεί να έγινε σε ανεβασμένο αντίγραφο): το «όχι» του δεν ξαναρωτιέται.
    const refused = new Set([...unpaid.rows, ...recent.rows].flatMap(r => r.bank_rejected ?? []));
    const free = lines.filter(l => !seen.data.has(l.key) && !refused.has(l.key) && !refused.has(`${l.date}|${l.amount.toFixed(2)}`));
    // Οσες έχουν απόδειξη τράπεζας έχουν ήδη την κίνησή τους· δεν παίρνουν δεύτερη.
    const proven = new Set(proofs.data.map(m => m.rent_payment_id));
    const paid: PaidRent[] = paidRows.filter(r => !proven.has(r.id)).map(r => ({
      id: r.id, tenantId: String(r.tenant_id), amount: Number(r.amount), rf: rentRf(r.id, r.period_year, r.period_month), paidOn: String(r.paid_date), dueOn: r.due_date ?? String(r.paid_date),
    }));
    const byId = new Map(rows.map(r => [r.id, r]));
    const byLine = new Map<string, RentLineMatch[]>();
    for (const m of decide(free, open, paid, tenants)) byLine.set(m.line.key, [...(byLine.get(m.line.key) ?? []), m]);
    for (const [key, ms] of byLine) {
      const own = ms.map(m => byId.get(m.expectedId)!), l = ms[0].line;
      const w = await bankStore.settleLine(db, userId, {
        rents: own.map(r => ({ id: r.id, amount: Number(r.amount) })),
        proof: { booked_on: l.date, amount: l.amount, payer: l.payer || null, reference: l.text || null, matched_by: ms[0].by, line_key: key },
      }, METHOD);
      if (w.error) unsaved = w.error;
      if (!w.done) continue;
      for (const r of own) {
        settled.push({ month: r.period_month, year: r.period_year, amount: Number(r.amount) });
        // Η υπενθύμιση ακολουθεί· αν δεν γραφτεί, η είσπραξη έχει ήδη γίνει.
        if (r.tenant_id && r.property_id) await calendar.setRentDuePaid(db, r.tenant_id, r.property_id, r.period_year, r.period_month, true).catch(() => null);
      }
    }
  }
  // Προχωρά μόνο αν γράφτηκαν όλα: αλλιώς η επόμενη ανάγνωση τα ξαναβλέπει.
  if (!unsaved) for (const x of read) await connections.readUntil(db, userId, x.id, d.today);
  const error = unsaved || failed;
  return { settled, read: lines.length, skipped: 'none', ...(error ? { error } : {}) };
}
