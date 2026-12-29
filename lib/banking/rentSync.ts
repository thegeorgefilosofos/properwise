// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΕΝΟΙΚΙΟ ΚΛΕΙΝΕΙ ΜΟΝΟ ΤΟΥ ΟΤΑΝ ΤΟ ΔΕΙ Η ΤΡΑΠΕΖΑ
// ─────────────────────────────────────────────────────────────────────────
// Διαβάζει τις κινήσεις των τελευταίων ημερών από τη συνδεδεμένη τράπεζα και
// εξοφλεί όσες δόσεις ταιριάζουν με βεβαιότητα, με την ΙΔΙΑ μηχανή που
// διαβάζει το αντίγραφο κίνησης (lib/rent/bankMatch.ts). Η κίνηση που εξόφλησε
// τη δόση μένει ως απόδειξη (`rent_bank_matches`)· καμία άλλη δεν γράφεται.
//
// ΠΟΤΕ ΕΞΟΦΛΕΙ ΜΟΝΟ ΤΟΥ:
//   · η αιτιολογία έχει την αναφορά RF της δόσης και το ποσό είναι ίσο·
//   · ο πληρωτής είναι ο ενοικιαστής και το ποσό είναι ίσο·
//   · ο ενοικιαστής ΔΗΛΩΣΕ ότι πλήρωσε, το ποσό είναι ίσο, η κίνηση είναι
//     κοντά στη δήλωση και δεν υπάρχει δεύτερη δόση ή δεύτερη πίστωση με το
//     ίδιο ποσό. Στο IRIS το όνομα έρχεται συχνά κομμένο.
// Το ποσό μόνο του δεν αρκεί ποτέ· μένει πρόταση στην κάρτα της τράπεζας.
//
// ΠΟΤΕ ΡΩΤΑ ΤΗΝ ΤΡΑΠΕΖΑ. Πολλές τράπεζες επιτρέπουν τέσσερις αναγνώσεις την
// ημέρα χωρίς τον χρήστη μπροστά (τεκμηρίωση του παρόχου). Γι' αυτό: κάθε έξι
// ώρες το πολύ, εκτός από τη στιγμή που ο ενοικιαστής δηλώνει πληρωμή, όπου
// αρκούν δέκα λεπτά. Αν η τράπεζα αρνηθεί για το όριό της, η σύνδεση δεν χαλά.
//
// ΧΩΡΙΣ ΑΠΟΔΟΧΗ ΤΗΣ ΣΥΜΒΑΣΗΣ ΕΠΕΞΕΡΓΑΣΙΑΣ ΔΕΝ ΓΡΑΦΕΤΑΙ ΤΙΠΟΤΑ: ο πληρωτής
// είναι στοιχείο τρίτου, όπως και στο ανέβασμα αρχείου.
// ═══════════════════════════════════════════════════════════════════════════
import * as connections from '@/lib/data/bankConnections';
import * as bankStore from '@/lib/data/rentBank';
import * as rentStore from '@/lib/data/rent';
import * as tenantStore from '@/lib/data/tenants';
import { rentRf } from '@/lib/rent/reference';
import { matchStatement, type ExpectedRent, type RentLineMatch, type StatementMatch } from '@/lib/rent/bankMatch';
import type { StatementLine } from '@/lib/rent/statement';
import { writeSettlement } from '@/lib/rent/settleFromBank';
import { daysBetweenIso } from '@/lib/core/time';
import { apiDedupKey, BOOK_CURRENCY } from './normalize';
import type { AisProvider, AisProviderId, ProviderTxn } from './types';

export const SYNC_EVERY_MS = 6 * 3_600_000;
export const SYNC_ON_DECLARE_MS = 10 * 60_000;
/** Πόσες ημέρες πίσω διαβάζει, ώστε μια καθυστερημένη καταχώρηση να μη χαθεί. */
export const LOOKBACK_DAYS = 10;
const DECLARED_WINDOW = 5;
const METHOD = 'Τραπεζική κατάθεση';
/** Κωδικοί του παρόχου που λένε «όχι τώρα», όχι «χάλασε». */
const RETRY_LATER = new Set(['ASPSP_RATE_LIMIT_EXCEEDED', 'ASPSP_TIMEOUT', 'ASPSP_ERROR']);
const GONE = new Set(['EXPIRED_SESSION', 'CLOSED_SESSION', 'REVOKED_SESSION', 'SESSION_DOES_NOT_EXIST', 'WRONG_SESSION_STATUS']);

/** Οι πιστώσεις της τράπεζας ως γραμμές αντιγράφου. Μόνο ευρώ. */
export function creditLines(txns: readonly ProviderTxn[], provider: AisProviderId): StatementLine[] {
  return txns.filter(t => t.amount > 0 && t.currency === BOOK_CURRENCY).map((t, i) => ({
    date: t.date, amount: t.amount, text: t.description, payer: t.counterparty ?? '', raw: '',
    // Χωρίς τη σύνδεση μέσα: νέα συγκατάθεση στην ίδια τράπεζα δεν ξαναμετρά κινήσεις.
    key: apiDedupKey(provider, 'rent', t.providerTxnId).slice(0, 120), row: i + 1,
  }));
}

export interface OpenRent extends ExpectedRent { declaredOn: string | null }

/** Οι βέβαιες, μαζί με όσες βεβαιώνει η δήλωση του ενοικιαστή. */
export function certain(m: StatementMatch, open: readonly OpenRent[], credits: readonly StatementLine[]): RentLineMatch[] {
  const cents = (n: number) => Math.round(n * 100);
  return m.matches.filter(x => {
    if (x.sure) return true;
    const e = open.find(o => o.id === x.expectedId);
    if (!e?.declaredOn || x.by !== 'amount' || !x.line.date) return false;
    return Math.abs(daysBetweenIso(e.declaredOn, x.line.date)) <= DECLARED_WINDOW
      && open.filter(o => cents(o.amount) === cents(e.amount)).length === 1
      && credits.filter(l => cents(l.amount) === cents(e.amount)).length === 1;
  });
}

export interface Settled { month: number; year: number; amount: number }
export interface SyncResult { settled: Settled[]; read: number; skipped: 'none' | 'dpa' | 'recent' | 'no-connection' | 'nothing-open'; error?: string }

interface RentRow { id: string; amount: number | null; due_date: string | null; period_year: number; period_month: number; tenant_id: string | null; tenant_declared: boolean | null; tenant_declared_at: string | null }

/**
 * Ενας χρήστης, όλες οι συνδέσεις του. ΜΟΝΟ με πελάτη υπηρεσίας: διαβάζει το
 * αναγνωριστικό του παρόχου. Κάθε ανάγνωση δεμένη στο `userId`.
 */
export async function syncRent(db: connections.Db, userId: string, d: {
  provider: AisProvider; now: number; today: string; minGapMs: number; dpaAccepted: boolean;
}): Promise<SyncResult> {
  const none = (skipped: SyncResult['skipped'], error?: string): SyncResult => ({ settled: [], read: 0, skipped, ...(error ? { error } : {}) });
  if (!d.dpaAccepted) return none('dpa');
  const own = await connections.ofUser(db, userId);
  if (own.error) return none('none', 'connections');
  const active = own.connections.filter(c => c.state.usable && c.provider === d.provider.id);
  if (!active.length) return none('no-connection');
  const ready = active.filter(c => !c.lastSyncAt || d.now - Date.parse(c.lastSyncAt) >= d.minGapMs);
  if (!ready.length) return none('recent');

  const rents = await rentStore.ofUserWithError<RentRow>(db, userId, 'id,amount,due_date,period_year,period_month,tenant_id,tenant_declared,tenant_declared_at', { unpaid: true });
  if (rents.error) return none('none', 'rents');
  const rows = rents.rows.filter(r => Number(r.amount) > 0 && r.due_date && r.tenant_id);
  if (!rows.length) return none('nothing-open');
  const names = await tenantStore.ofUserWithError<{ id: string; full_name: string | null }>(db, userId, tenantStore.NAME_COLUMNS);
  if (names.error) return none('none', 'tenants');
  const nameOf = new Map(names.rows.map(t => [t.id, t.full_name ?? '']));
  const open: OpenRent[] = rows.map(r => ({
    id: r.id, amount: Number(r.amount), dueDate: String(r.due_date), rf: rentRf(r.id, r.period_year, r.period_month), tenantName: nameOf.get(String(r.tenant_id)) ?? '', label: '',
    declaredOn: r.tenant_declared && r.tenant_declared_at ? r.tenant_declared_at.slice(0, 10) : null,
  }));

  const since = new Date(Date.parse(`${d.today}T00:00:00Z`) - LOOKBACK_DAYS * 86_400_000).toISOString().slice(0, 10);
  const lines: StatementLine[] = [];
  let failed = '';
  for (const c of ready) {
    const { ref, error } = await connections.refOf(db, userId, c.id);
    if (error) failed = error;
    if (!ref) continue;
    try {
      lines.push(...creditLines(await d.provider.transactions(ref, since), d.provider.id));
      await connections.patch(db, userId, c.id, { last_sync_at: new Date(d.now).toISOString(), last_error: null });
    } catch (e) {
      const code = String((e as { code?: string }).code ?? 'NETWORK');
      failed = code;
      await connections.patch(db, userId, c.id, GONE.has(code) ? { status: 'expired', last_error: code }
        // Και η αποτυχία μετρά ως ανάγνωση: αλλιώς κάθε άνοιγμα θα ξαναχτυπούσε.
        : { last_sync_at: new Date(d.now).toISOString(), last_error: RETRY_LATER.has(code) ? null : code });
    }
  }
  if (!lines.length) return { ...none('none', failed || undefined) };

  const days = lines.map(l => l.date).sort();
  const seen = await bankStore.usedLineKeys(db, userId, days[0], days[days.length - 1]);
  if (seen.error) return none('none', 'matches');
  const sure = certain(matchStatement(lines, open, seen.data), open, lines.filter(l => !seen.data.has(l.key)));
  if (!sure.length) return { settled: [], read: lines.length, skipped: 'none', ...(failed ? { error: failed } : {}) };
  const byId = new Map(rows.map(r => [r.id, r]));
  const done = await writeSettlement(db, userId, sure.map(m => ({
    payment: { id: m.expectedId, due_date: byId.get(m.expectedId)?.due_date ?? null },
    match: { rent_payment_id: m.expectedId, booked_on: m.line.date, amount: m.line.amount, payer: m.line.payer || null, reference: m.line.text || null, matched_by: m.by, line_key: m.line.key },
  })), METHOD);
  return {
    settled: done.ids.map(id => { const r = byId.get(id)!; return { month: r.period_month, year: r.period_year, amount: Number(r.amount) }; }),
    read: lines.length, skipped: 'none', ...(done.refused ? { error: done.refused } : failed ? { error: failed } : {}),
  };
}
