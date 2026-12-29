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
const T1: Row = { id: 't1', user_id: 'u1', full_name: 'Νίκος Δημητρίου', monthly_rent: 650 }, T2: Row = { id: 't2', user_id: 'u1', full_name: 'Ελένη Παππά', monthly_rent: 480 };
const TX = (o: Partial<ProviderTxn> = {}): ProviderTxn => ({ providerTxnId: 'eb:1', date: '2026-12-29', amount: 650, currency: 'EUR', description: 'ΕΜΒΑΣΜΑ', counterparty: null, ...o });

function world(o: { rents?: Row[]; conn?: Row; matches?: Row[]; tenants?: Row[]; through?: string; onRead?: (t: Record<string, Row[]>) => void } = {}) {
  const t: Record<string, Row[]> = {
    bank_connections: [{ ...CONN, ...o.conn }], 
    rent_payments: (o.rents ?? [RENT]).map(r => ({ ...r })), tenants: (o.tenants ?? [T1, T2]).map(r => ({ status: 'active', move_out_date: null, ...r })),
    rent_bank_matches: (o.matches ?? []).map(r => ({ ...r })), calendar_events: [],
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
      not: (k: string, _op: string, v: unknown) => chain(r => r[k] !== v), is: () => chain(),
      in: (k: string, v: unknown[]) => chain(r => v.includes(r[k])),
      update: (p: Row) => { act = r => Object.assign(r, p); return q; },
      insert: async (rows: Row[]) => { t[name].push(...rows); return { error: null }; },
      maybeSingle: async () => ({ data: hit()[0] ?? null, error: null }),
      then: (a: (x: unknown) => unknown, b: (x: unknown) => unknown) => Promise.resolve(run()).then(a, b),
    });
    return q;
  };
  // Οι ίδιοι κανόνες με τις συναρτήσεις της βάσης· τις ίδιες τις ελέγχει το rent-bank-probe.sql.
  let through = o.through ?? null;
  const RPC: Record<string, (a: Row) => unknown> = {
    bank_sync_begin: a => {
      const c = t.bank_connections.find(x => x.id === a.p_connection && x.user_id === a.p_user && x.status === 'active');
      if (!c || (c.last_sync_at && NOW - Date.parse(String(c.last_sync_at)) < Number(a.p_gap_seconds) * 1000)) return [];
      c.last_sync_at = new Date(NOW).toISOString();
      return [{ external_ref: 's1|u1', read_through: through }];
    },
    bank_sync_done: a => { through = String(a.p_through); return true; },
    rent_settle_from_bank: a => {
      const ids = a.p_payments as string[], rs = ids.map(id => t.rent_payments.find(x => x.id === id && x.user_id === a.p_user));
      if (rs.some((r, i) => !r || r.paid || r.amount !== (a.p_rent_amounts as number[])[i])) return false;
      for (const r of rs) Object.assign(r!, { paid: true, paid_date: a.p_booked_on, method: a.p_method });
      for (const id of ids) t.rent_bank_matches.push({ user_id: a.p_user, rent_payment_id: id, booked_on: a.p_booked_on, amount: a.p_amount, matched_by: a.p_by, line_key: a.p_line_key });
      return true;
    },
  };
  const rpc = async (f: string, a: Row) => ({ data: RPC[f](a), error: null });
  return { db: { from, rpc } as unknown as Db, t, through: () => through };
}
async function run(tx: ProviderTxn[] | (() => never), o: Parameters<typeof world>[0] & { gap?: number; dpa?: boolean; budget?: number } = {}) {
  const w = world(o); let calls = 0;
  let since = '';
  const provider = { id: 'enablebanking', transactions: async (_r: string, s: string) => { calls++; since = s; o.onRead?.(w.t); return typeof tx === 'function' ? tx() : tx; } } as unknown as AisProvider;
  const r = await syncRent(w.db, 'u1', { provider, today: '2026-12-29', until: Date.now() + (o.budget ?? 20_000), minGapMs: o.gap ?? SYNC_EVERY_MS, dpaAccepted: o.dpa ?? true });
  return { r, calls, rent: w.t.rent_payments, conn: w.t.bank_connections[0], proofs: w.t.rent_bank_matches, since, through: w.through() };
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
  ok('όριο της τράπεζας: η σύνδεση μένει ενεργή', lim.conn.status === 'active' && lim.conn.last_error == null && lim.r.error === 'ASPSP_RATE_LIMIT_EXCEEDED');
  ok('ληγμένη συνεδρία: ζητά ανανέωση', (await run(boom('EXPIRED_SESSION') as () => never)).conn.status === 'expired');
  ok('δόση άλλου χρήστη δεν αγγίζεται', (await run([TX({ description: rentRf(RID, 2026, 12) })], { rents: [{ ...RENT, user_id: 'u2' }] })).rent[0].paid === false);

  // ── Οσα βρήκε η ανεξάρτητη αξιολόγηση ─────────────────────────────────────
  const NOV: Row = { ...RENT, id: RID.replace('da', 'aa'), due_date: '2026-11-30', period_month: 11 };
  const paidNov = (o: Row = {}): Row => ({ ...NOV, paid: true, paid_date: '2026-12-28', ...o });
  const NIKOS = TX({ counterparty: 'DIMITRIOU NIKOS' });
  const dec = (x: Awaited<ReturnType<typeof run>>) => x.rent.find(r => r.id === RID)!.paid;

  ok('δόση που σημειώθηκε με το χέρι κρατά την κίνησή της: ο επόμενος μήνας μένει', dec(await run([NIKOS], { rents: [RENT, paidNov()] })) === false);
  ok('δύο κινήσεις, η μία του πληρωμένου μήνα: κλείνει ο δεύτερος', dec(await run([TX({ ...NIKOS, date: '2026-12-20' }), TX({ ...NIKOS, providerTxnId: 'eb:2' })], { rents: [RENT, paidNov({ paid_date: '2026-12-20' })] })) === true);
  ok('το ίδιο από ανεβασμένο αντίγραφο', dec(await run([NIKOS], { rents: [RENT, paidNov({ paid_date: '2026-12-29' })], matches: [{ user_id: 'u1', rent_payment_id: NOV.id, booked_on: '2026-12-29', amount: 650, line_key: 'st2|x' }] })) === false);
  ok('μήνας που πληρώθηκε παλιά δεν τρώει τη νέα κίνηση', dec(await run([NIKOS], { rents: [RENT, paidNov({ paid_date: '2026-12-02' })] })) === true);
  ok('δύο μήνες με μία κατάθεση, σημειωμένοι με το χέρι: δεν κλείνουν δύο επόμενους', (await run([TX({ ...NIKOS, amount: 1300 })], {
    rents: [paidNov(), paidNov({ id: RID.replace('da', 'ab'), due_date: '2026-10-31', period_month: 10 }), RENT, { ...RENT, id: RID.replace('da', 'dc'), due_date: '2027-01-31', period_month: 1, period_year: 2027 }] })).r.settled.length === 0);
  ok('δόση που έκλεισε η τράπεζα δεν τρώει δεύτερη κίνηση', dec(await run([NIKOS], { rents: [RENT, paidNov({ paid_date: '2026-12-27' })], matches: [{ user_id: 'u1', rent_payment_id: NOV.id, booked_on: '2026-12-27', amount: 650, line_key: 'ob1|enablebanking|rent|eb:0' }] })) === true);
  ok('η αναίρεση μένει', dec(await run([NIKOS], { rents: [{ ...RENT, bank_rejected: ['ob1|enablebanking|rent|eb:1'] }] })) === false);
  ok('όσο απαντούσε η τράπεζα, τη σημείωσε ο ιδιοκτήτης: μένει η δική του ημερομηνία', await run([NIKOS], { onRead: t => { Object.assign(t.rent_payments[0], { paid: true, paid_date: '2026-12-01' }); } }).then(x => x.rent[0].paid_date === '2026-12-01' && !x.r.settled.length && !x.proofs.length));

  ok('δήλωση του ενός, κατάθεση άλλου με το ίδιο ποσό: τίποτα', dec(await run([TX({ counterparty: 'PAPPA ELENI' })], { rents: [DECL] })) === false);
  ok('δήλωση, κατάθεση από άγνωστο: τίποτα', dec(await run([TX({ counterparty: 'GEORGIOU ANNA' })], { rents: [DECL] })) === false);
  ok('δήλωση, ανώνυμη κατάθεση, άλλος με το ίδιο ενοίκιο: τίποτα', dec(await run([TX()], { rents: [DECL], tenants: [T1, { ...T2, monthly_rent: 650 }] })) === false);
  ok('όποιος έφυγε δεν μπερδεύει το ποσό', dec(await run([TX()], { rents: [DECL], tenants: [T1, { ...T2, monthly_rent: 650, status: 'past' }] })) === true);
  ok('δήλωση, κομμένο όνομα πληρωτή: πληρωμένο', dec(await run([TX({ counterparty: 'ΔΗΜΗΤΡΙΟΥ Ν. ΚΑΙ ΣΙΑ' })], { rents: [DECL] })) === true);

  // Δεύτερη αξιολόγηση
  ok('σημειώθηκε στην προθεσμία, μπήκε 23 ημέρες μετά: ο επόμενος μένει', dec(await run([TX({ ...NIKOS, date: '2026-11-28' })], { rents: [{ ...RENT, due_date: '2026-12-05' }, paidNov({ due_date: '2026-11-05', paid_date: '2026-11-05' })] })) === false);
  ok('σημειώθηκε αργά, με την κατάθεσή του ορατή: κλείνει ο επόμενος', dec(await run([TX({ ...NIKOS, date: '2026-12-03' }), TX({ ...NIKOS, providerTxnId: 'eb:2' })], { rents: [RENT, paidNov({ paid_date: '2026-12-14' })] })) === true);
  const OPEN2 = [RENT, NOV];
  ok('η ίδια κίνηση δύο φορές εξοφλεί έναν μήνα', (await run([NIKOS, NIKOS], { rents: OPEN2 })).r.settled.length === 1);
  const both = await run([TX({ ...NIKOS, amount: 1300 })], { rents: OPEN2 });
  ok('δύο μήνες με μία κατάθεση κλείνουν μαζί', both.r.settled.length === 2 && both.proofs.length === 2);
  ok('αναίρεση σε ανεβασμένο αντίγραφο: ούτε η τράπεζα την ξαναφέρνει', dec(await run([NIKOS], { rents: [{ ...RENT, bank_rejected: ['2026-12-29|650.00', 'st2|z'] }] })) === false);
  ok('καθημερινό και επίσημο όνομα', dec(await run([TX({ counterparty: 'DIMITRIOU NIKOLAOS' })])) === true);

  const ONE: Row = { ...T1, full_name: 'Νίκος' };
  ok('μόνο το μικρό όνομα και κανένας άλλος με αυτό: πληρωμένο', dec(await run([NIKOS], { tenants: [ONE, T2] })) === true);
  ok('μόνο το μικρό όνομα και δεύτερος Νίκος: τίποτα', dec(await run([TX({ counterparty: 'PAPPAS NIKOS' })], { tenants: [ONE, { ...T2, full_name: 'Νίκος Παππάς', monthly_rent: 700 }] })) === false);
  ok('ίδιο ονοματεπώνυμο σε δύο μισθώσεις με ίδιο ποσό: τίποτα', dec(await run([NIKOS], { tenants: [T1, { ...T1, id: 't3' }] })) === false);
  ok('ίδιο ονοματεπώνυμο, άλλο ποσό (θέση στάθμευσης): πληρωμένο', dec(await run([NIKOS], { tenants: [T1, { ...T1, id: 't3', monthly_rent: 80 }] })) === true);

  ok('διαβάζει 45 ημέρες πίσω', rf.since === '2026-11-14' && rf.through === '2026-12-29');
  ok('μετά από σιωπή συνεχίζει από την τελευταία επιτυχία', (await run([], { through: '2026-10-20' })).since === '2026-10-20');
  ok('αποτυχία: το «ως πότε διαβάστηκε» δεν προχωρά', lim.through === null);
  ok('χωρίς χρόνο δεν αρχίζει ανάγνωση και δεν καίει τη σειρά', await run([NIKOS], { budget: 100 }).then(x => x.calls === 0 && x.conn.last_sync_at === null && x.r.error === 'DEADLINE'));
  console.log(fail === 0 ? `✓ αυτόματη εξόφληση: ${pass} έλεγχοι` : `✗ ${fail} απέτυχαν`);
  if (fail) process.exit(1);
}
void main();
