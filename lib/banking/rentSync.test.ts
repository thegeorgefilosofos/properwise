// npx tsx lib/banking/rentSync.test.ts
//
// ΠΟΤΕ ΤΟ ΕΝΟΙΚΙΟ ΚΛΕΙΝΕΙ ΜΟΝΟ ΤΟΥ ΚΑΙ ΠΟΤΕ ΟΧΙ. Ψεύτικη βάση στη μνήμη και
// ψεύτικη τράπεζα· η αντιστοίχιση είναι η πραγματική (lib/rent/bankMatch.ts).
import { syncRent, SYNC_EVERY_MS, SYNC_ON_DECLARE_MS } from './rentSync';
import { rentRf } from '@/lib/rent/reference';
import type { AisProvider, ProviderTxn } from './types';
import type { Db } from '@/lib/data/bankConnections';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const NOW = Date.parse('2026-12-29T12:00:00Z'), RID = 'ebebebeb-0000-4000-8000-0000000000da';
type Row = Record<string, unknown>;
const RENT: Row = { id: RID, user_id: 'u1', amount: 650, due_date: '2026-12-31', period_year: 2026, period_month: 12, tenant_id: 't1', paid: false, tenant_declared: false, tenant_declared_at: null };
const CONN: Row = { id: 'c1', user_id: 'u1', provider: 'enablebanking', institution_id: 'GR/Alpha Bank', institution_name: 'Alpha Bank', status: 'active', consent_expires_at: '2027-05-01T00:00:00Z', last_sync_at: null, created_at: '1' };
const TX = (o: Partial<ProviderTxn> = {}): ProviderTxn => ({ providerTxnId: 'eb:1', date: '2026-12-29', amount: 650, currency: 'EUR', description: 'ΕΜΒΑΣΜΑ', counterparty: null, ...o });

function world(o: { rents?: Row[]; conn?: Row; matches?: Row[] } = {}) {
  const t: Record<string, Row[]> = {
    bank_connections: [{ ...CONN, ...o.conn }], 
    rent_payments: (o.rents ?? [RENT]).map(r => ({ ...r })), tenants: [{ id: 't1', user_id: 'u1', full_name: 'Νίκος Δημητρίου' }, { id: 't2', user_id: 'u1', full_name: 'Ελένη Παππά' }],
    rent_bank_matches: o.matches ?? [],
  };
  const from = (name: string) => {
    const f: Array<(r: Row) => boolean> = []; let act: ((r: Row) => void) | null = null;
    const hit = () => t[name].filter(r => f.every(x => x(r)));
    const run = () => { const h = hit(); if (act) h.forEach(act); return { data: h, error: null }; };
    const q: Record<string, unknown> = {};
    const chain = (g?: (r: Row) => boolean) => { if (g) f.push(g); return q; };
    Object.assign(q, {
      select: () => chain(), order: () => chain(), limit: () => chain(), range: () => chain(),
      eq: (k: string, v: unknown) => chain(r => r[k] === v), neq: (k: string, v: unknown) => chain(r => r[k] !== v),
      gte: (k: string, v: string) => chain(r => String(r[k]) >= v), lte: (k: string, v: string) => chain(r => String(r[k]) <= v),
      not: (k: string, _op: string, v: unknown) => chain(r => r[k] !== v),
      update: (p: Row) => { act = r => Object.assign(r, p); return q; },
      insert: async (rows: Row[]) => { t[name].push(...rows); return { error: null }; },
      maybeSingle: async () => ({ data: hit()[0] ?? null, error: null }),
      then: (a: (x: unknown) => unknown, b: (x: unknown) => unknown) => Promise.resolve(run()).then(a, b),
    });
    return q;
  };
  const rpc = async (_f: string, a: Row) => ({ data: t.bank_connections.some(c => c.id === a.p_connection && c.user_id === a.p_user) ? 's1|u1' : null, error: null });
  return { db: { from, rpc } as unknown as Db, t };
}
async function run(tx: ProviderTxn[] | (() => never), o: Parameters<typeof world>[0] & { gap?: number; dpa?: boolean } = {}) {
  const w = world(o); let calls = 0;
  const provider = { id: 'enablebanking', transactions: async () => { calls++; return typeof tx === 'function' ? tx() : tx; } } as unknown as AisProvider;
  const r = await syncRent(w.db, 'u1', { provider, now: NOW, today: '2026-12-29', minGapMs: o.gap ?? SYNC_EVERY_MS, dpaAccepted: o.dpa ?? true });
  return { r, calls, rent: w.t.rent_payments, conn: w.t.bank_connections[0], proofs: w.t.rent_bank_matches };
}
const DECL = { ...RENT, tenant_declared: true, tenant_declared_at: '2026-12-29T11:59:00Z' };

async function main() {
  const rf = await run([TX({ description: `${rentRf(RID, 2026, 12)} ΕΝΟΙΚΙΟ` })]);
  ok('αναφορά RF και ίδιο ποσό: πληρωμένο', rf.r.settled.length === 1 && rf.rent[0].paid === true && rf.rent[0].paid_date === '2026-12-29');
  ok('η κίνηση μένει ως απόδειξη', rf.proofs.length === 1 && rf.proofs[0].matched_by === 'rf' && rf.proofs[0].user_id === 'u1');
  ok('γράφεται πότε διαβάστηκε η τράπεζα', rf.conn.last_sync_at === new Date(NOW).toISOString());
  ok('όνομα ενοικιαστή και ίδιο ποσό: πληρωμένο', (await run([TX({ counterparty: 'DIMITRIOU NIKOS' })])).rent[0].paid === true);
  ok('μόνο το ποσό: τίποτα', (await run([TX()])).rent[0].paid === false);
  ok('δήλωση ενοικιαστή και μοναδικό ίδιο ποσό: πληρωμένο', (await run([TX()], { rents: [DECL] })).rent[0].paid === true);
  ok('δήλωση, αλλά δύο πιστώσεις με το ίδιο ποσό: τίποτα', (await run([TX(), TX({ providerTxnId: 'eb:2' })], { rents: [DECL] })).rent[0].paid === false);
  ok('δήλωση, αλλά δύο ανοιχτές δόσεις με το ίδιο ποσό: τίποτα', (await run([TX()], { rents: [DECL, { ...RENT, id: RID.replace('da', 'db'), tenant_id: 't2' }] })).rent.every(r => r.paid === false));
  ok('δήλωση, αλλά η πίστωση είναι παλιά: τίποτα', (await run([TX({ date: '2026-12-20' })], { rents: [DECL] })).rent[0].paid === false);
  ok('μερική πληρωμή με RF: τίποτα', (await run([TX({ amount: 600, description: rentRf(RID, 2026, 12) })], { rents: [DECL] })).rent[0].paid === false);
  ok('χρέωση ή άλλο νόμισμα: τίποτα', (await run([TX({ amount: -650, counterparty: 'DIMITRIOU NIKOS' }), TX({ currency: 'USD', counterparty: 'DIMITRIOU NIKOS' })])).rent[0].paid === false);
  const again = await run([TX({ counterparty: 'DIMITRIOU NIKOS' })], { matches: rf.proofs.map(p => ({ ...p })) });
  ok('κίνηση που εξόφλησε ήδη δόση δεν ξαναμετρά', again.rent[0].paid === false);
  ok('χωρίς αποδοχή της σύμβασης: ούτε ανάγνωση', await run([TX()], { dpa: false }).then(x => x.calls === 0 && x.r.skipped === 'dpa'));
  const recent = { conn: { last_sync_at: new Date(NOW - 30 * 60_000).toISOString() } };
  ok('διαβάστηκε πρόσφατα: δεν ξαναρωτά', (await run([TX()], recent)).calls === 0);
  ok('με δήλωση ρωτά ξανά μετά από δέκα λεπτά', (await run([TX()], { ...recent, gap: SYNC_ON_DECLARE_MS })).calls === 1);
  ok('καμία ανοιχτή δόση: δεν ρωτά την τράπεζα', (await run([TX()], { rents: [{ ...RENT, paid: true }] })).calls === 0);
  ok('ληγμένη συγκατάθεση: δεν ρωτά', (await run([TX()], { conn: { consent_expires_at: '2026-12-01T00:00:00Z' } })).calls === 0);
  const boom = (code: string) => () => { throw Object.assign(new Error('x'), { code }); };
  const lim = await run(boom('ASPSP_RATE_LIMIT_EXCEEDED') as () => never);
  ok('όριο της τράπεζας: η σύνδεση μένει ενεργή', lim.conn.status === 'active' && lim.conn.last_error === null && lim.r.error === 'ASPSP_RATE_LIMIT_EXCEEDED');
  ok('ληγμένη συνεδρία: ζητά ανανέωση', (await run(boom('EXPIRED_SESSION') as () => never)).conn.status === 'expired');
  ok('δόση άλλου χρήστη δεν αγγίζεται', (await run([TX({ description: rentRf(RID, 2026, 12) })], { rents: [{ ...RENT, user_id: 'u2' }] })).rent[0].paid === false);
  console.log(fail === 0 ? `✓ αυτόματη εξόφληση: ${pass} έλεγχοι` : `✗ ${fail} απέτυχαν`);
  if (fail) process.exit(1);
}
void main();
